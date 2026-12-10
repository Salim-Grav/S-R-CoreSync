import { INTAKE_COPY_LOCALES, INTAKE_COPY_KEYS, INTAKE_FALLBACK_LOCALES,
    INTAKE_COPY_PAGE } from './intake-copy.js';
import { planAudioChunks } from './audio-split.js';
/**
 * ==============================================================================
 * S&R CoreSync Intelligent Solutions - Connected Systems - Sovereign Platform
 * PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY
 * 
 * Copyright (c) 2026 S&R CoreSync. All Rights Reserved.
 * Unauthorized copying, decompilation, redistribution, or external model training
 * of this file, via any medium, is strictly prohibited.
 * ==============================================================================
 */

/**
 * S&R CoreSync Intelligent Solutions - Connected Systems - Sovereign Lead Capture Worker
 * -----------------------------------------------------------------------------
 * Cloudflare Worker that replaces the former `/api/lead-capture.php` endpoint.
 *
 * Why:
 *   The production site is hosted on GitHub Pages, which is STATIC ONLY and
 *   cannot execute PHP. The previous PHP gateway was served as plain source
 *   code (HTTP 200, Content-Type: application/x-httpd-php) and every POST was
 *   rejected with HTTP 405 - so no consultation lead was ever recorded.
 *
 * Responsibilities:
 *   1. Accept and validate an executive consultation / VIP booking lead.
 *   2. Sanitize every field (no HTML, bounded length).
 *   3. Reject bot traffic (honeypot + rate limiting).
 *   4. Persist to Cloudflare KV (optional, binding name: LEADS).
 *   5. Relay to the external automation webhooks (Make / n8n / Google Sheets).
 *   6. Optionally notify the executive inbox through a Cloudflare Email binding.
 *
 * Deploy:  npx wrangler deploy
 * Secrets: npx wrangler secret put LEAD_WEBHOOK_URLS
 *          npx wrangler secret put NOTIFY_EMAIL
 *          npx wrangler secret put PURELYMAIL_PASS   (send through our own mailbox)
 */

// NOTE: `connect` from 'cloudflare:sockets' is imported lazily inside
// openAuthedSmtp() below. A static top-level import crashes any plain-Node
// consumer (e.g. scripts/test_lead_worker.mjs in CI) with
// ERR_UNSUPPORTED_ESM_URL_SCHEME, because the cloudflare: scheme only exists
// inside the Workers runtime. Dynamic import resolves fine at runtime on
// Cloudflare, so behaviour in production is unchanged.

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const DEFAULT_ALLOWED_ORIGINS = [
    'https://sr-coresync.com',
    'https://www.sr-coresync.com',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
];

const MAX_BODY_BYTES = 16 * 1024;
const MAX_CONTRACT_BYTES = 96 * 1024;
const MAX_CONTRACT_TEXT = 60000;
const RATE_LIMIT_WINDOW_SEC = 600;
const RATE_LIMIT_MAX = 8;

// Consent evidence. The purpose is a closed vocabulary on purpose: a free-text
// label cannot be aggregated or audited, and it lets a caller invent a purpose
// the client never saw. Keep this list in step with the published privacy notice.
const CONSENT_PURPOSES = [
    'contact-form',
    'store-intake',
    'ai-transcription',
    'ai-translation',
    'ai-summary'
];
const CONSENT_POLICY_VERSION = '2026-12-04';
const CONSENT_TTL_SECONDS = 30 * 86400;
// A lead that never became a project is a sales record, not a client record.
// Twelve months is the disclosed ceiling; the privacy page states this number.
const LEAD_RETENTION_DAYS = 365;

let accessJwksCache = null;
let accessJwksExpiresAt = 0;

const FIELD_LIMITS = {
    clientName: 120,
    companyName: 160,
    phone: 40,
    email: 160,
    advisor: 40,
    advisorName: 120,
    sessionType: 40,
    sessionLabel: 160,
    package: 80,
    packageLabel: 160,
    preferredDate: 60,
    timeSlot: 40,
    timeSlotLabel: 120,
    notes: 1200,
    language: 8,
    channel: 60,
    sourceUrl: 600
};

const ALLOWED_FIELDS = Object.keys(FIELD_LIMITS).concat(['leadId', 'timestamp', 'website']);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function cleanText(value, maxLength) {
    if (value === null || value === undefined) return '';
    let out = String(value);
    out = out.replace(/<[^>]*>/g, '');
    out = out.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
    out = out.trim();
    if (out.length > maxLength) out = out.slice(0, maxLength);
    return out;
}

function cleanUrl(value) {
    const raw = cleanText(value, 600);
    if (!raw) return '';
    try {
        const u = new URL(raw);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
        return u.href.slice(0, 600);
    } catch (e) {
        return '';
    }
}

function normalizeConsent(raw, defaults) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const fallback = defaults || {};
    const purpose = cleanText(raw.purpose || fallback.purpose, 40).toLowerCase();
    if (!purpose) return { error: 'purpose-required' };
    if (CONSENT_PURPOSES.indexOf(purpose) === -1) return { error: 'purpose-not-allowed' };
    const policyVersion = cleanText(raw.policyVersion || fallback.policyVersion, 32);
    if (!policyVersion) return { error: 'policy-version-required' };
    return {
        purpose: purpose,
        policyVersion: policyVersion,
        granted: raw.granted === true,
        language: cleanText(raw.language || fallback.language, 8),
        sourceUrl: cleanUrl(raw.sourceUrl || fallback.sourceUrl)
    };
}

function generateConsentId() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    const dateStr = d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate());
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    return 'CONSENT-SR-' + dateStr + '-' + rand;
}

// Stores the minimum evidence needed to prove consent later: what was agreed,
// under which policy version, when, and from which page. Deliberately no IP
// address, no user agent, and no free-text note: none of them is required to
// prove the consent and all of them widen the breach surface.
async function storeConsent(record, env) {
    if (!env || !env.LEADS) return { ok: false, reason: 'no-kv-binding' };
    const consentId = generateConsentId();
    const payload = Object.assign({
        consentId: consentId,
        timestamp: new Date().toISOString(),
        version: 'v2'
    }, record);
    try {
        await env.LEADS.put('consent:' + consentId, JSON.stringify(payload), {
            expirationTtl: CONSENT_TTL_SECONDS
        });
    } catch (e) {
        return { ok: false, reason: 'consent-store-failed' };
    }
    return { ok: true, consentId: consentId, record: payload };
}

function jsonResponse(payload, status, extraHeaders) {
    const headers = Object.assign({
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
    }, extraHeaders || {});
    return new Response(JSON.stringify(payload), { status: status, headers: headers });
}

function resolveAllowedOrigins(env) {
    const raw = (env && env.ALLOWED_ORIGINS) || '';
    const list = raw.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    return list.length ? list : DEFAULT_ALLOWED_ORIGINS;
}

function decodeBase64Url(value) {
    const base64 = String(value || '').replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
}

async function loadAccessJwks(issuer) {
    if (accessJwksCache && Date.now() < accessJwksExpiresAt) return accessJwksCache;
    const response = await fetch(issuer + '/cdn-cgi/access/certs', {
        headers: { 'Accept': 'application/json' }
    });
    if (!response.ok) throw new Error('access-jwks-unavailable');
    const payload = await response.json();
    if (!payload || !Array.isArray(payload.keys)) throw new Error('access-jwks-invalid');
    accessJwksCache = payload.keys;
    accessJwksExpiresAt = Date.now() + 5 * 60 * 1000;
    return accessJwksCache;
}

// The reason stays server-side on purpose: six distinct failures share one opaque
// answer to the caller, and only the log is allowed to tell them apart.
async function verifyAdminAccess(request, env) {
    const result = await verifyAdminAccessChecked(request, env);
    if (!result || !result.ok) {
        try {
            console.warn('admin-access-denied ' + JSON.stringify({
                status: (result && result.status) || 0,
                reason: (result && result.reason) || 'unknown',
                cause: (result && result.cause) || 'none',
                hasToken: Boolean(request.headers.get('Cf-Access-Jwt-Assertion')),
                path: new URL(request.url).pathname
            }));
        } catch (error) { /* logging must never break the request */ }
    }
    return result;
}

async function verifyAdminAccessChecked(request, env) {
    const issuer = String((env && env.ACCESS_TEAM_ISSUER) || '').replace(/\/$/, '');
    const audiences = String((env && env.ACCESS_AUDIENCE) || '')
        .split(',').map(function (value) { return value.trim(); }).filter(Boolean);
    const allowedEmails = String((env && env.ACCESS_ADMIN_EMAILS) || '')
        .split(',').map(function (email) { return email.trim().toLowerCase(); }).filter(Boolean);
    if (!issuer || !audiences.length || !allowedEmails.length) {
        return { ok: false, status: 503, reason: 'access-auth-not-configured' };
    }

    const token = request.headers.get('Cf-Access-Jwt-Assertion') || '';
    if (!token) {
        // Access alone cannot seat a team without handing every employee a
        // Cloudflare account, so the owner asked for his own email and password.
        // This is that door: a 30-day HttpOnly session, issued only to an active
        // staff account. Access keeps guarding /admin at the edge; /app never
        // reaches the edge, and its API calls land on these same handlers.
        const staff = await prjStaffSession(request, env);
        if (staff) return staff;
        return { ok: false, status: 401, reason: 'unauthorized', cause: 'no-token' };
    }
    const parts = token.split('.');
    if (parts.length !== 3) return { ok: false, status: 401, reason: 'unauthorized', cause: 'malformed-token' };

    try {
        const header = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[0])));
        const claims = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[1])));
        if (header.alg !== 'RS256' || !header.kid) {
            return { ok: false, status: 401, reason: 'unauthorized', cause: 'alg-or-kid' };
        }
        if (claims.iss !== issuer) {
            return { ok: false, status: 401, reason: 'unauthorized', cause: 'issuer-mismatch' };
        }

        const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
        const now = Math.floor(Date.now() / 1000);
        if (!aud.some(function (value) { return audiences.includes(value); })) {
            return { ok: false, status: 401, reason: 'unauthorized', cause: 'audience-mismatch' };
        }
        if (!claims.sub || !claims.email) {
            return { ok: false, status: 401, reason: 'unauthorized', cause: 'missing-claims' };
        }
        if (!Number.isFinite(claims.exp) || claims.exp <= now) {
            return { ok: false, status: 401, reason: 'unauthorized', cause: 'token-expired' };
        }
        if (Number.isFinite(claims.nbf) && claims.nbf > now + 30) {
            return { ok: false, status: 401, reason: 'unauthorized', cause: 'not-yet-valid' };
        }

        const keys = await loadAccessJwks(issuer);
        const jwk = keys.find(function (key) { return key.kid === header.kid && key.kty === 'RSA'; });
        if (!jwk) return { ok: false, status: 401, reason: 'unauthorized', cause: 'signing-key-unknown' };
        const publicKey = await crypto.subtle.importKey(
            'jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
        const valid = await crypto.subtle.verify(
            'RSASSA-PKCS1-v1_5', publicKey, decodeBase64Url(parts[2]),
            new TextEncoder().encode(parts[0] + '.' + parts[1]));
        if (!valid) return { ok: false, status: 401, reason: 'unauthorized', cause: 'bad-signature' };

        if (!allowedEmails.includes(String(claims.email).toLowerCase())) {
            return { ok: false, status: 403, reason: 'forbidden', cause: 'email-not-allowed' };
        }
        return { ok: true, via: 'access', issuer: claims.iss, subject: claims.sub, email: String(claims.email).toLowerCase() };
    } catch (error) {
        return { ok: false, status: 401, reason: 'unauthorized', cause: 'token-parse-error' };
    }
}

function buildCorsHeaders(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = resolveAllowedOrigins(env);
    const headers = {
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
        'Access-Control-Max-Age': '86400',
        'Vary': 'Origin'
    };
    if (origin && allowed.indexOf(origin) !== -1) {
        headers['Access-Control-Allow-Origin'] = origin;
    }
    return headers;
}

function generateLeadId() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    const dateStr = d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate());
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    return 'LEAD-SR-' + dateStr + '-' + rand;
}

function clientKey(request) {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const agent = request.headers.get('User-Agent') || '';
    return ip + '|' + agent.slice(0, 80);
}

async function checkRateLimit(request, env, bucket) {
    // KV backed limiter when the LEADS namespace is bound, otherwise a
    // best-effort in-memory limiter scoped to the current isolate. Each route
    // family gets its own bucket so a burst of consent posts cannot exhaust the
    // allowance a real lead needs.
    const key = 'ratelimit:' + (bucket || 'lead') + ':' + clientKey(request);
    const now = Date.now();

    if (env && env.LEADS) {
        try {
            const raw = await env.LEADS.get(key, 'json');
            const hits = (raw && raw.hits) || [];
            const fresh = hits.filter(function (t) { return now - t < RATE_LIMIT_WINDOW_SEC * 1000; });
            if (fresh.length >= RATE_LIMIT_MAX) {
                return { allowed: false, retryAfter: Math.ceil((RATE_LIMIT_WINDOW_SEC * 1000 - (now - fresh[0])) / 1000) };
            }
            fresh.push(now);
            await env.LEADS.put(key, JSON.stringify({ hits: fresh }), { expirationTtl: RATE_LIMIT_WINDOW_SEC * 2 });
            return { allowed: true, retryAfter: 0 };
        } catch (e) {
            // Never block a real lead because the limiter failed.
            return { allowed: true, retryAfter: 0 };
        }
    }

    const memory = rateMemory();
    const hits = memory.get(key) || [];
    const fresh = hits.filter(function (t) { return now - t < RATE_LIMIT_WINDOW_SEC * 1000; });
    if (fresh.length >= RATE_LIMIT_MAX) {
        return { allowed: false, retryAfter: Math.ceil((RATE_LIMIT_WINDOW_SEC * 1000 - (now - fresh[0])) / 1000) };
    }
    fresh.push(now);
    memory.set(key, fresh);
    return { allowed: true, retryAfter: 0 };
}

const rateMemory = (function () {
    const store = new Map();
    return function () {
        if (store.size > 5000) store.clear();
        return store;
    };
})();

// ---------------------------------------------------------------------------
// Lead normalisation
// ---------------------------------------------------------------------------

function normalizeLead(payload) {
    const lead = {};
    const leadIdRaw = cleanText(payload.leadId, 64).replace(/[^a-zA-Z0-9_-]/g, '');
    lead.leadId = leadIdRaw || generateLeadId();

    const ts = cleanText(payload.timestamp, 40);
    lead.timestamp = ts || new Date().toISOString();

    Object.keys(FIELD_LIMITS).forEach(function (field) {
        if (field === 'sourceUrl') {
            lead.sourceUrl = cleanUrl(payload.sourceUrl);
        } else if (field === 'email') {
            lead.email = cleanText(payload.email, FIELD_LIMITS.email);
        } else {
            lead[field] = cleanText(payload[field], FIELD_LIMITS[field]);
        }
    });

    lead.receivedAt = new Date().toISOString();
    lead.source = 'cloudflare-worker';
    return lead;
}

function isValidLead(lead) {
    const hasName = !!(lead.clientName && lead.clientName.length >= 2);
    const hasContact = !!(lead.email || lead.phone);
    return hasName && hasContact;
}

// ---------------------------------------------------------------------------
// Relays
// ---------------------------------------------------------------------------

function parseWebhookUrls(env) {
    const raw = (env && env.LEAD_WEBHOOK_URLS) || '';
    return raw.split(',').map(function (s) { return s.trim(); }).filter(Boolean).filter(function (u) {
        try {
            const parsed = new URL(u);
            return parsed.protocol === 'https:';
        } catch (e) {
            return false;
        }
    });
}

async function relayToWebhooks(lead, env, ctx) {
    const urls = parseWebhookUrls(env);
    if (!urls.length) return { dispatched: 0, targets: [] };

    const targets = urls.map(function (url) { return url; });
    const body = JSON.stringify(lead);

    const work = Promise.all(urls.map(function (url) {
        return fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: body
        }).then(function (res) {
            return { url: url, status: res.status, ok: res.ok };
        }).catch(function (err) {
            return { url: url, status: 0, ok: false, error: String(err && err.message ? err.message : err) };
        });
    })).then(function (results) {
        return { dispatched: results.filter(function (r) { return r.ok; }).length, targets: results };
    });

    if (ctx && typeof ctx.waitUntil === 'function') {
        ctx.waitUntil(work);
        return { dispatched: urls.length, targets: targets.map(function (u) { return { url: u, queued: true }; }) };
    }
    return work;
}

function buildNotificationHtml(lead) {
    const rows = Object.keys(FIELD_LIMITS).map(function (field) {
        if (!lead[field]) return '';
        return '<tr><td style="padding:6px 12px;border:1px solid #d9c9a3;color:#6b5a3e;width:180px;">' +
            escapeHtml(field) + '</td><td style="padding:6px 12px;border:1px solid #d9c9a3;color:#0b1a14;">' +
            escapeHtml(lead[field]) + '</td></tr>';
    }).join('');

    return '<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8">' +
        '<title>New Consultation Lead</title></head>' +
        '<body style="font-family:Segoe UI,Arial,sans-serif;background:#f6f1e6;padding:24px;">' +
        '<div style="max-width:680px;margin:auto;background:#fff;border:1px solid #d9c9a3;border-radius:12px;overflow:hidden;">' +
        '<div style="background:#010907;color:#d4af37;padding:18px 24px;font-size:18px;">S&amp;R CoreSync Intelligent Solutions - Connected Systems — New Consultation Lead</div>' +
        '<div style="padding:20px 24px;"><p style="color:#0b1a14;">Lead ID: <strong>' + escapeHtml(lead.leadId) + '</strong></p>' +
        '<table style="border-collapse:collapse;width:100%;font-size:14px;">' + rows + '</table></div></div></body></html>';
}

// ---------------------------------------------------------------------------
// Outbound mail through our own Purelymail mailbox
// ---------------------------------------------------------------------------
// Workers cannot open port 25, but submission on 587 with STARTTLS is allowed,
// so the worker speaks SMTP to Purelymail directly. That keeps alerts on the
// mailbox the domain already pays for ($10/year, unlimited addresses) instead
// of adding another email vendor, and every message leaves DKIM-signed with the
// keys the DNS already publishes.

const SMTP_HOST = 'smtp.purelymail.com';
const SMTP_PORT = 587;

function smtpConfigured(env) {
    return !!(env && env.PURELYMAIL_USER && env.PURELYMAIL_PASS);
}

// btoa() only takes Latin-1; go through UTF-8 bytes so Arabic survives.
function b64(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
}

function buildMime(opts) {
    const boundary = 'sr-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const from = opts.fromName ? opts.fromName + ' <' + opts.from + '>' : opts.from;
    const headers = [
        'From: ' + from,
        'To: ' + opts.to,
        'Subject: =?UTF-8?B?' + b64(opts.subject) + '?=',
        'Date: ' + new Date().toUTCString().replace('GMT', '+0000'),
        'Message-ID: <' + Date.now().toString(36) + '.' + Math.random().toString(36).slice(2, 10) + '@' + opts.from.split('@')[1] + '>',
        'MIME-Version: 1.0',
        'Auto-Submitted: auto-generated'
    ];
    if (opts.replyTo) headers.push('Reply-To: ' + opts.replyTo);
    const wrap = function (value) { return value.replace(/(.{76})/g, '$1\r\n'); };

    // Text and HTML travel as alternative views; a single one needs no wrapper.
    let entityType;
    let entityBody;
    if (opts.text && opts.html) {
        entityType = 'multipart/alternative; boundary="alt-' + boundary + '"';
        entityBody = [
            '--alt-' + boundary,
            'Content-Type: text/plain; charset=UTF-8',
            'Content-Transfer-Encoding: base64',
            '',
            wrap(b64(opts.text)),
            '--alt-' + boundary,
            'Content-Type: text/html; charset=UTF-8',
            'Content-Transfer-Encoding: base64',
            '',
            wrap(b64(opts.html)),
            '--alt-' + boundary + '--'
        ].join('\r\n');
    } else if (opts.html) {
        entityType = 'text/html; charset=UTF-8';
        entityBody = wrap(b64(opts.html));
    } else {
        entityType = 'text/plain; charset=UTF-8';
        entityBody = wrap(b64(opts.text || ''));
    }

    const attachmentName = (opts.attachmentName || '').replace(/"/g, '');
    const attachmentData = opts.attachmentB64;
    if (!attachmentName || !attachmentData) {
        return headers.concat('Content-Type: ' + entityType).join('\r\n') + '\r\n\r\n' + entityBody;
    }

    // A PDF rides along: wrap the entity above into multipart/mixed.
    const mixed = [
        '--mix-' + boundary,
        'Content-Type: ' + entityType,
        '',
        entityBody,
        '--mix-' + boundary,
        'Content-Type: application/pdf; name="' + attachmentName + '"',
        'Content-Transfer-Encoding: base64',
        'Content-Disposition: attachment; filename="' + attachmentName + '"',
        '',
        wrap(String(attachmentData)),
        '--mix-' + boundary + '--'
    ].join('\r\n');
    headers.push('Content-Type: multipart/mixed; boundary="mix-' + boundary + '"');
    return headers.join('\r\n') + '\r\n\r\n' + mixed;
}

function smtpChannel(socket) {
    let active = socket;
    let writer = active.writable.getWriter();
    let reader = active.readable.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let buffer = '';

    async function readReply() {
        for (;;) {
            const lines = buffer.split('\r\n');
            for (let i = 0; i < lines.length; i++) {
                if (/^\d{3} /.test(lines[i])) {
                    const code = Number(lines[i].slice(0, 3));
                    const text = lines.slice(0, i + 1).join(' | ');
                    buffer = lines.slice(i + 1).join('\r\n');
                    return { code: code, text: text };
                }
            }
            const chunk = await reader.read();
            if (chunk.done) return { code: 0, text: buffer || 'connection closed' };
            buffer += decoder.decode(chunk.value, { stream: true });
        }
    }

    async function write(line) {
        await writer.write(encoder.encode(line + '\r\n'));
    }

    async function command(line, expect, label) {
        if (line !== null) await write(line);
        const reply = await readReply();
        if (expect && reply.code !== expect) {
            // Never echo the command itself: AUTH arguments carry the mailbox
            // password in base64, and this string reaches HTTP callers and logs.
            const shown = label || (line === null ? 'greeting' : line.split(' ')[0].split('<')[0]);
            throw new Error('SMTP ' + shown + ' rejected: ' + reply.code + ' ' + String(reply.text).slice(0, 120));
        }
        return reply;
    }

    function upgrade() {
        // STARTTLS returns a new socket. The old streams are dead, but their
        // reader/writer still hold the lock on the shared underlying stream, so
        // they must be released first — otherwise getWriter() above throws
        // "This WritableStream is currently locked to a writer".
        try { writer.releaseLock(); } catch (err) { /* already gone */ }
        try { reader.releaseLock(); } catch (err) { /* already gone */ }
        active = socket.startTls();
        writer = active.writable.getWriter();
        reader = active.readable.getReader();
        buffer = '';
        return active;
    }

    function close() {
        try { active.close(); } catch (err) { /* already closed */ }
    }

    return { readReply: readReply, write: write, command: command, upgrade: upgrade, close: close };
}

async function sendViaPurelymail(env, from, to, raw) {
    const recipients = Array.isArray(to) ? to : [to];
    const steps = [];
    const opened = await openAuthedSmtp(env, steps);
    if (!opened.ok) {
        return { ok: false, provider: 'purelymail-smtp', reason: opened.reason, steps: steps };
    }
    const smtp = opened.smtp;
    try {
        await smtp.command('MAIL FROM:<' + from + '>', 250);
        for (const rcpt of recipients) {
            await smtp.command('RCPT TO:<' + rcpt + '>', 250);
        }
        await smtp.command('DATA', 354);
        // dot-stuffing: a line starting with '.' would end the message early
        await smtp.write(raw.replace(/\r\n\./g, '\r\n..') + '\r\n.');
        await smtp.command(null, 250);
        steps.push('sent');
        await smtp.command('QUIT', null).catch(function () { return null; });
        return { ok: true, provider: 'purelymail-smtp', steps: steps };
    } catch (err) {
        return { ok: false, provider: 'purelymail-smtp', reason: String((err && err.message) || err), steps: steps };
    } finally {
        if (smtp) smtp.close();
    }
}

// Open a session and authenticate. Shared by the send path and the probe, and
// retried once on the transient failures Purelymail actually returns: a 421 at
// greeting, or a socket that dies on the way in. Those are worth one more try;
// a 535 must never be retried, because repeating a wrong password looks like an
// attack and gets the mailbox locked.
async function openAuthedSmtp(env, steps) {
    const { connect } = await import('cloudflare:sockets');
    let lastError = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
        let smtp = null;
        try {
            smtp = smtpChannel(connect(
                { hostname: SMTP_HOST, port: SMTP_PORT },
                { secureTransport: 'starttls' }));
            await smtp.command(null, 220);
            if (!steps.includes('connected')) steps.push('connected');
            await smtp.command('EHLO sr-coresync.com', 250);
            await smtp.command('STARTTLS', 220);
            smtp.upgrade();
            await smtp.command('EHLO sr-coresync.com', 250);
            if (!steps.includes('tls')) steps.push('tls');
            await smtp.command('AUTH LOGIN', 334);
            await smtp.command(b64(env.PURELYMAIL_USER), 334, 'AUTH username');
            await smtp.command(b64(env.PURELYMAIL_PASS), 235, 'AUTH password');
            if (!steps.includes('auth')) steps.push('auth');
            return { ok: true, smtp: smtp };
        } catch (err) {
            if (smtp) smtp.close();
            lastError = err;
            const message = String((err && err.message) || err);
            const transient = message.indexOf('421') !== -1
                || message.indexOf('connection closed') !== -1
                || message.indexOf('Network connection lost') !== -1;
            if (!transient || attempt === 2) {
                return { ok: false, reason: message };
            }
            // Short pause: long enough for an overloaded greeting to clear, short
            // enough to stay inside the request budget.
            await new Promise(function (resolve) { setTimeout(resolve, 1200); });
        }
    }
    return { ok: false, reason: String((lastError && lastError.message) || lastError) };
}

// Authenticate only: proves the mailbox password works without sending anything.
async function probeSmtp(env) {
    const steps = [];
    const opened = await openAuthedSmtp(env, steps);
    if (!opened.ok) {
        return { ok: false, verified: false, reason: opened.reason, steps: steps };
    }
    const smtp = opened.smtp;
    try {
        await smtp.command('QUIT', null).catch(function () { return null; });
    } finally {
        smtp.close();
    }
    return { ok: true, verified: true, steps: steps };
}

// DNS over HTTPS, so the status page can show the mail records without
// loosening the site CSP to allow browser DNS queries.
async function doh(name, type) {
    const res = await fetch('https://dns.google/resolve?name=' + encodeURIComponent(name) + '&type=' + type,
        { headers: { accept: 'application/dns-json' } });
    if (!res.ok) throw new Error('doh-' + res.status);
    const payload = await res.json();
    return (payload.Answer || []).map(function (a) { return String(a.data); });
}

async function resolveMailDns(domain) {
    if (!/^[a-z0-9.-]{4,253}$/i.test(domain)) {
        return { ok: false, reason: 'invalid-domain' };
    }
    try {
        const results = await Promise.all([
            doh(domain, 'MX').catch(function () { return []; }),
            doh(domain, 'TXT').catch(function () { return []; }),
            doh('_dmarc.' + domain, 'TXT').catch(function () { return []; }),
            doh('purelymail1._domainkey.' + domain, 'CNAME').catch(function () { return []; })
        ]);
        const mx = results[0]
            .map(function (row) {
                const parts = row.trim().split(/\s+/);
                return { priority: Number(parts[0]), host: String(parts[parts.length - 1]).replace(/\.$/, '') };
            })
            .filter(function (row) { return row.host; })
            .sort(function (a, b) { return a.priority - b.priority; });
        const spf = results[1].map(function (t) { return t.replace(/"/g, ''); })
            .find(function (t) { return t.toLowerCase().indexOf('v=spf1') === 0; }) || null;
        const dmarc = results[2].map(function (t) { return t.replace(/"/g, ''); })
            .find(function (t) { return t.toLowerCase().indexOf('v=dmarc1') === 0; }) || null;
        const dkim = results[3].length > 0 ? results[3][0].replace(/\.$/, '') : null;
        const primary = mx.length ? mx[0].host : null;
        return {
            ok: !!(primary && primary.indexOf('purelymail') !== -1 && spf && dmarc && dkim),
            domain: domain,
            mx: mx,
            primaryMx: primary,
            spf: spf,
            dmarc: dmarc,
            dkim: dkim,
            checkedAt: new Date().toISOString()
        };
    } catch (err) {
        return { ok: false, reason: String((err && err.message) || err) };
    }
}

async function deliverEmail(env, to, subject, html, text, attachment) {
    if (!env) return { ok: false, reason: 'no-env' };
    const recipients = (Array.isArray(to) ? to : [to])
        .map(function (value) { return String(value || '').trim(); })
        .filter(Boolean);
    if (!recipients.length) return { ok: false, reason: 'no-recipient' };
    // Only the SMTP path can address several mailboxes in one message. The
    // legacy providers are single-recipient, so fan out rather than drop a copy.
    if (recipients.length > 1 && !smtpConfigured(env)) {
        const results = [];
        for (const one of recipients) {
            results.push(await deliverEmail(env, one, subject, html, text, attachment));
        }
        return {
            ok: results.every(function (r) { return r && r.ok; }),
            provider: (results[0] || {}).provider || null,
            recipients: recipients,
            reason: results.map(function (r) { return (r && r.reason) || 'ok'; }).join(',')
        };
    }
    const sender = env.MAIL_FROM || 'leads@sr-coresync.com';
    const attachmentName = attachment && attachment.filename ? attachment.filename : '';
    const attachmentB64 = attachment && attachment.base64 ? attachment.base64 : '';
    const toHeader = recipients.join(', ');

    if (env.SEND_EMAIL && typeof env.SEND_EMAIL.send === 'function') {
        const message = { to: toHeader, from: sender, subject: subject, html: html, text: text };
        if (attachmentB64) {
            message.attachments = [{ filename: attachmentName, content: attachmentB64, type: 'application/pdf', disposition: 'attachment' }];
        }
        await env.SEND_EMAIL.send(message);
        return { ok: true, provider: 'cloudflare-email' };
    }

    if (smtpConfigured(env)) {
        // Our own mailbox first: no extra vendor, and DKIM comes from the keys
        // the domain already publishes.
        const from = env.PURELYMAIL_USER;
        const raw = buildMime({
            from: from,
            fromName: env.MAIL_FROM_NAME || 'S&R CoreSync Intelligent Solutions - Connected Systems',
            to: toHeader,
            subject: subject,
            html: html,
            text: text,
            replyTo: env.MAIL_REPLY_TO || from,
            attachmentName: attachmentName,
            attachmentB64: attachmentB64
        });
        return await sendViaPurelymail(env, from, recipients, raw);
    }

    if (env.RESEND_API_KEY) {
        const payload = { from: 'S&R CoreSync <' + sender + '>', to: [to], subject: subject, html: html, text: text };
        if (attachmentB64) payload.attachments = [{ filename: attachmentName, content: attachmentB64 }];
        const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + env.RESEND_API_KEY,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        if (!res.ok) {
            console.error('[LeadWorker] Resend rejected:', res.status, await res.text());
            return { ok: false, reason: 'resend-' + res.status };
        }
        return { ok: true, provider: 'resend' };
    }

    if (env.BREVO_API_KEY) {
        const payload = {
            sender: { email: sender, name: 'S&R CoreSync' },
            to: [{ email: to }],
            subject: subject,
            htmlContent: html,
            textContent: text
        };
        if (attachmentB64) payload.attachment = [{ name: attachmentName, content: attachmentB64 }];
        const res = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!res.ok) {
            console.error('[LeadWorker] Brevo rejected:', res.status, await res.text());
            return { ok: false, reason: 'brevo-' + res.status };
        }
        return { ok: true, provider: 'brevo' };
    }

    if (env.EMAIL_WEBHOOK_URL) {
        const res = await fetch(env.EMAIL_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                to: to, subject: subject, html: html, text: text,
                attachments: attachmentB64 ? [{ filename: attachmentName, content_base64: attachmentB64, mime: 'application/pdf' }] : []
            })
        });
        if (!res.ok) return { ok: false, reason: 'webhook-' + res.status };
        return { ok: true, provider: 'webhook' };
    }

    return { ok: false, reason: 'no-email-provider' };
}

async function loadContractPdf(env, ref) {
    if (!env || !env.LEADS || !ref) return null;
    const id = String(ref).replace(/[^A-Za-z0-9-]/g, '').slice(0, 40);
    if (!id) return null;
    try {
        const base64 = await env.LEADS.get('contract:' + id);
        if (!base64) return null;
        return { filename: 'S&R-CoreSync-' + id + '.pdf', base64: base64 };
    } catch (err) {
        console.error('[LeadWorker] Contract PDF lookup failed:', err);
        return null;
    }
}

function contractRecipients(env) {
    const raw = (env && env.CONTRACT_RECIPIENTS) || 'mudar@nlbilarabi.nl,info@sr-coresync.com,raed@sr-coresync.com';
    return raw.split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
}

function buildContractHtml(text) {
    const safe = escapeHtml(text).replace(/\n/g, '<br>');
    return '<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8">' +
        '<title>S&R CoreSync — Contract</title></head>' +
        '<body style="margin:0;padding:24px;background:#f6f1e6;">' +
        '<div style="max-width:720px;margin:auto;background:#fff;border:1px solid #d9c9a3;border-radius:12px;overflow:hidden;">' +
        '<div style="background:#010907;color:#d4af37;padding:18px 24px;font-size:18px;">S&amp;R CoreSync Intelligent Solutions - Connected Systems</div>' +
        '<div style="padding:24px;font-family:Segoe UI,Arial,sans-serif;font-size:14px;line-height:1.9;color:#0b1a14;">' +
        safe + '</div></div></body></html>';
}

async function sendTelegramText(text, env) {
    const token = env && env.TELEGRAM_BOT_TOKEN;
    const chatId = env && env.TELEGRAM_CHAT_ID;
    if (!token || !chatId) return { ok: false, reason: 'telegram-not-configured' };
    try {
        const res = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text: text, disable_web_page_preview: true })
        });
        if (!res.ok) {
            const detail = await res.text().catch(function () { return ''; });
            console.error('[LeadWorker] Telegram rejected:', res.status, detail.slice(0, 200));
            return { ok: false, reason: 'telegram-' + res.status };
        }
        return { ok: true, provider: 'telegram' };
    } catch (err) {
        console.error('[LeadWorker] Telegram failed:', err);
        return { ok: false, reason: 'telegram-error' };
    }
}

// A confirmed draft used to go quiet: nobody knew it was ready unless they happened
// to open the panel. This says so, and says nothing else - no answers, no names, no
// documents. The reference is enough; the panel is Access-protected and is the only
// place the content is read.
async function notifyIntakeConfirmed(env, draftId) {
    try {
        const token = env && env.TELEGRAM_BOT_TOKEN;
        const chatId = env && env.TELEGRAM_CHAT_ID;
        if (!token || !chatId) return { ok: false, reason: 'telegram-not-configured' };
        if (!/^drf_[a-f0-9]{12}$/.test(String(draftId))) return { ok: false, reason: 'bad-draft-id' };
        const text = [
            '\u{1F514} طلب جديد مؤكَّد — ' + draftId,
            'افتح اللوحة: https://sr-lead-capture.sr-coresync.workers.dev/admin',
            'لا يحتوي هذا التنبيه على أي محتوى.'
        ].join('\n');
        const res = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text: text, disable_web_page_preview: true })
        });
        return { ok: res.ok, status: res.status };
    } catch (err) {
        // A notification must never be the reason a client's confirmation fails.
        return { ok: false, reason: 'send-failed' };
    }
}

async function sendTelegram(lead, env) {
    const token = env && env.TELEGRAM_BOT_TOKEN;
    const chatId = env && env.TELEGRAM_CHAT_ID;
    if (!token || !chatId) return { ok: false, reason: 'telegram-not-configured' };

    const lines = [
        '\u{1F514} New lead \u2014 ' + (lead.leadId || ''),
        '',
        'Name    : ' + (lead.clientName || '-') + (lead.companyName ? ' (' + lead.companyName + ')' : ''),
        'Phone   : ' + (lead.phone || '-'),
        'Email   : ' + (lead.email || '-'),
        'Package : ' + (lead.packageLabel || lead.package || '-'),
        'Advisor : ' + (lead.advisorName || lead.advisor || '-'),
        'Lang    : ' + (lead.language || '-'),
        'When    : ' + (lead.preferredDate || '-') + ' ' + (lead.timeSlotLabel || lead.timeSlot || ''),
        'Source  : ' + (lead.sourceUrl || '-')
    ];
    if (lead.notes) lines.push('Notes   : ' + String(lead.notes).slice(0, 400));

    return sendTelegramText(lines.join('\n'), env);
}

// ---------------------------------------------------------------------------
// Who gets told about an enquiry
// ---------------------------------------------------------------------------
// info@ always receives every enquiry: a lead must never depend on a keyword
// guess. Department mailboxes are added on top, matched on whole words in the
// enquiry itself, and the map is overridable from wrangler.toml (LEAD_ROUTES)
// so the owner can change it without touching code.
const DEFAULT_ROUTES = {
    sales: 'sales@sr-coresync.com',
    billing: 'billing@sr-coresync.com',
    support: 'support@sr-coresync.com',
    // Big-project signals go to the two founders, not to a shared inbox.
    executive: 'raed@sr-coresync.com,salim@sr-coresync.com'
};

const ROUTE_KEYWORDS = {
    sales: ['sales', 'buy', 'order', 'purchase', 'koop', 'achat', 'kauf', 'acquisto', 'zakup', 'deal',
        'quote', 'quotation', 'offerte', 'pricing', 'price', 'prijs', 'tarief', 'proposal', 'dossier'],
    billing: ['invoice', 'factuur', 'facture', 'fattura', 'faktura', 'rechnung', 'payment', 'betaling',
        'vat', 'btw', 'contract', 'license', 'licence', 'subscription', 'abonnement'],
    support: ['support', 'problem', 'error', 'bug', 'outage', 'incident', 'maintenance', 'fix', 'help',
        'storing', 'hilfe', 'aide', 'aiuto', 'pomoc', 'destek', 'migration', 'migratie'],
    executive: ['enterprise', 'corporate', 'holding', 'group-wide', 'rfp', 'tender', 'aanbesteding',
        'partnership', 'partner', 'reseller', 'white-label', 'whitelabel', 'government', 'overheid',
        'gemeente', 'ministry', 'ministerie', 'acquisition', 'due diligence', 'multinational']
};

function routeTable(env) {
    const table = Object.assign({}, DEFAULT_ROUTES);
    String((env && env.LEAD_ROUTES) || '').split(';').forEach(function (entry) {
        const parts = entry.split('=');
        if (parts.length === 2 && parts[0].trim()) {
            // 'billing=' with an empty value switches that department off.
            table[parts[0].trim().toLowerCase()] = parts[1].trim().toLowerCase() || null;
        }
    });
    return table;
}

function departmentsFor(lead, env) {
    const haystack = [lead.package, lead.packageLabel, lead.sessionLabel, lead.channel, lead.notes, lead.sourceUrl]
        .filter(Boolean).join(' ').toLowerCase();
    if (!haystack) return [];
    const table = routeTable(env);
    return Object.keys(ROUTE_KEYWORDS).filter(function (name) {
        if (!table[name]) return false;
        return ROUTE_KEYWORDS[name].some(function (word) {
            // Word boundaries, otherwise 'vat' fires inside 'private'.
            return new RegExp('(^|[^a-z0-9])' + word + '([^a-z0-9]|$)').test(haystack);
        });
    }).map(function (name) {
        // A department may hold several mailboxes; a comma list keeps that
        // expressible without inventing a second config format.
        return {
            department: name,
            emails: String(table[name]).split(',').map(function (address) {
                return address.trim().toLowerCase();
            }).filter(Boolean)
        };
    });
}

function leadRecipients(lead, env) {
    const primary = (env && env.NOTIFY_EMAIL) || '';
    const hits = departmentsFor(lead, env);
    const list = [primary].filter(Boolean);
    hits.forEach(function (hit) { list.push.apply(list, hit.emails); });
    return { recipients: Array.from(new Set(list)), departments: hits.map(function (hit) { return hit.department; }) };
}

async function notifyByEmail(lead, env, ctx) {
    if (!env || !env.NOTIFY_EMAIL) return { sent: false, reason: 'no-recipient' };
    const routing = leadRecipients(lead, env);

    const lines = [
        'New consultation lead \u2014 ' + (lead.leadId || ''),
        '',
        'Name    : ' + (lead.clientName || '-') + (lead.companyName ? ' (' + lead.companyName + ')' : ''),
        'Phone   : ' + (lead.phone || '-'),
        'Email   : ' + (lead.email || '-'),
        'Package : ' + (lead.packageLabel || lead.package || '-'),
        'Advisor : ' + (lead.advisorName || lead.advisor || '-'),
        'Lang    : ' + (lead.language || '-'),
        'When    : ' + (lead.preferredDate || '-') + ' ' + (lead.timeSlotLabel || lead.timeSlot || ''),
        'Source  : ' + (lead.sourceUrl || '-')
    ];
    if (lead.notes) lines.push('Notes   : ' + String(lead.notes).slice(0, 400));
    if (routing.departments.length) lines.push('Route   : ' + routing.departments.join(', '));

    // One delivery path, not four: deliverEmail already knows every provider.
    const work = deliverEmail(
        env,
        routing.recipients,
        'New Consultation Lead ' + (lead.leadId || ''),
        buildNotificationHtml(lead),
        lines.join('\n')
    ).then(function (result) {
        if (!result || !result.ok) {
            console.error('[LeadWorker] Email notification failed:', (result && result.reason) || 'unknown');
        }
        return result;
    }).catch(function (err) {
        console.error('[LeadWorker] Email notification threw:', err);
        return { ok: false, reason: 'exception' };
    });

    if (ctx && typeof ctx.waitUntil === 'function') {
        ctx.waitUntil(work);
    } else {
        await work;
    }
    return { sent: true };
}

// ---------------------------------------------------------------------------
// Public, identity-free signals for the on-site notification stream.
// The previous UI invented "a client in Rotterdam downloaded the kit" events.
// These builders only ever expose aggregates and a generic label.
// ---------------------------------------------------------------------------

const PUBLIC_SOURCE_LABELS = {
    booking: 'Consultation',
    vip: 'VIP consultation',
    contact: 'Contact request',
    whatsapp: 'WhatsApp enquiry',
    quote: 'Quotation request'
};

function leadTextFromRow(row) {
    const lines = [
        '\u{1F514} Lead reminder — open the private lead console',
        'Reference: ' + (row.lead_id || '-'),
        'Received: ' + String(row.received_at || '').slice(0, 16).replace('T', ' ')
    ];
    return lines.join('\n');
}

async function buildDigest(env) {
    const stats = await buildPublicStats(env);
    var unannounced = 0;
    if (env && env.DB) {
        try {
            const bad = await env.DB.prepare(
                "SELECT COUNT(*) AS n FROM leads WHERE notify_status IS NULL "
                + "OR notify_status NOT IN ('sent','resent','sent:webhook')"
            ).first();
            unannounced = Number((bad && bad.n) || 0);
        } catch (err) {
            console.error('[LeadWorker] digest query failed:', err);
        }
    }
    return {
        week: stats.consultations7d || 0,
        month: stats.consultations30d || 0,
        total: stats.total || 0,
        unannounced: unannounced
    };
}

function digestText(digest) {
    const lines = [
        '\u{1F4CA} S&R CoreSync \u2014 weekly lead digest',
        '',
        'Last 7 days : ' + digest.week,
        'Last 30 days: ' + digest.month,
        'All time    : ' + digest.total
    ];
    if (digest.unannounced > 0) {
        lines.push('');
        lines.push('\u26A0 ' + digest.unannounced + ' lead(s) were never announced.');
    }
    return lines.join('\n');
}

async function buildPublicStats(env) {
    const empty = { available: false, consultations30d: null, updatedAt: new Date().toISOString() };
    if (!env) return empty;

    // D1 is the system of record: exact counts, including leads older than the
    // KV index window (which is capped at 500 entries).
    if (env.DB) {
        try {
            const now = Date.now();
            const iso = (days) => new Date(now - days * 86400000).toISOString();
            const row = await env.DB.prepare(
                'SELECT COUNT(*) AS total, ' +
                'SUM(CASE WHEN received_at >= ?1 THEN 1 ELSE 0 END) AS d30, ' +
                'SUM(CASE WHEN received_at >= ?2 THEN 1 ELSE 0 END) AS d7 FROM leads'
            ).bind(iso(30), iso(7)).first();
            if (row) {
                return {
                    available: true,
                    source: 'd1',
                    consultations30d: Number(row.d30 || 0),
                    consultations7d: Number(row.d7 || 0),
                    total: Number(row.total || 0),
                    updatedAt: new Date().toISOString()
                };
            }
        } catch (err) {
            console.error('[LeadWorker] D1 stats failed, falling back to KV:', err);
        }
    }

    if (!env.LEADS) return empty;
    try {
        const index = await env.LEADS.get('lead:index', 'json');
        const list = Array.isArray(index) ? index : [];
        const now = Date.now();
        const within = (days) => list.filter((entry) => {
            const t = Date.parse(entry && entry.at);
            return Number.isFinite(t) && (now - t) <= days * 86400000;
        }).length;
        return {
            available: true,
            source: 'kv',
            consultations30d: within(30),
            consultations7d: within(7),
            total: list.length,
            updatedAt: new Date().toISOString()
        };
    } catch (err) {
        console.error('[LeadWorker] stats failed:', err);
        return empty;
    }
}

async function buildRecentEvents(env, limit) {
    if (!env) return [];

    // D1 first: it is the system of record, so a deleted lead disappears from
    // the public feed immediately instead of lingering in the KV index.
    if (env.DB) {
        try {
            const rows = await env.DB.prepare(
                'SELECT received_at, channel FROM leads ORDER BY received_at DESC LIMIT ?1'
            ).bind(limit).all();
            const records = (rows && rows.results) || [];
            if (records.length) {
                return records.map(function (row) {
                    return { label: 'Consultation', at: row.received_at };
                });
            }
            return [];
        } catch (err) {
            console.error('[LeadWorker] D1 events failed, falling back to KV:', err);
        }
    }

    if (!env.LEADS) return [];
    let list = [];
    try {
        list = (await env.LEADS.get('lead:index', 'json')) || [];
    } catch (err) {
        return [];
    }
    const items = [];
    for (const entry of list.slice(0, Math.max(limit * 2, limit))) {
        if (items.length >= limit) break;
        if (!entry || !entry.id || !entry.at) continue;
        let lead = null;
        try { lead = await env.LEADS.get('lead:' + entry.id, 'json'); } catch (err) { lead = null; }
        const source = String((lead && lead.source) || '').toLowerCase();
        items.push({
            label: PUBLIC_SOURCE_LABELS[source] || 'Consultation',
            at: (lead && lead.receivedAt) || entry.at
        });
    }
    return items;
}

// ---------------------------------------------------------------------------
// Money, payment signatures and bot protection
// ---------------------------------------------------------------------------

function roundMoney(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

function calculateVat(amount, rate, mode) {
    var net, vat, gross;
    if (mode === 'inclusive') {
        gross = roundMoney(amount);
        net = roundMoney(gross / (1 + rate / 100));
        vat = roundMoney(gross - net);
    } else {
        net = roundMoney(amount);
        vat = roundMoney(net * rate / 100);
        gross = roundMoney(net + vat);
    }
    return {
        amount: roundMoney(amount), rate: rate, mode: mode,
        base_amount: net, vat_amount: vat, total_amount: gross,
        net: net, vat: vat, gross: gross, currency: 'EUR'
    };
}

async function readBodyLimited(request, limit) {
    var text;
    try { text = await request.text(); } catch (err) { return ''; }
    if (typeof text !== 'string') return '';
    if (text.length > limit) return null;
    return text;
}

function timingSafeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string') return false;
    if (a.length !== b.length) return false;
    var diff = 0;
    for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
}

async function hmacHex(secret, payload) {
    const key = await crypto.subtle.importKey(
        'raw', new TextEncoder().encode(secret),
        { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
    return Array.from(new Uint8Array(sig)).map(function (b) {
        return b.toString(16).padStart(2, '0');
    }).join('');
}

async function handleStripeWebhook(raw, header, env) {
    const secret = env && env.STRIPE_WEBHOOK_SECRET;
    if (!secret) return { ok: false, status: 503, provider: 'stripe', reason: 'stripe-not-configured' };

    var timestamp = null;
    const signatures = [];
    header.split(',').forEach(function (part) {
        const pair = part.split('=');
        const name = (pair[0] || '').trim();
        const value = (pair[1] || '').trim();
        if (name === 't') timestamp = value;
        if (name === 'v1') signatures.push(value);
    });
    if (!timestamp || !signatures.length) {
        return { ok: false, status: 400, provider: 'stripe', reason: 'malformed-signature' };
    }
    const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
    if (!Number.isFinite(age) || age > 300) {
        return { ok: false, status: 400, provider: 'stripe', reason: 'timestamp-out-of-range' };
    }

    const expected = await hmacHex(secret, timestamp + '.' + raw);
    const valid = signatures.some(function (sig) { return timingSafeEqual(sig, expected); });
    if (!valid) return { ok: false, status: 401, provider: 'stripe', reason: 'signature-mismatch' };

    var event = null;
    try { event = JSON.parse(raw); } catch (err) { event = null; }
    const id = (event && (event.id || (event.data && event.data.object && event.data.object.id))) || 'unknown';
    await recordPayment(env, 'stripe', id, {
        type: event && event.type,
        amount: event && event.data && event.data.object && event.data.object.amount_total,
        currency: event && event.data && event.data.object && event.data.object.currency
    });
    return { ok: true, provider: 'stripe', id: id };
}

async function handleMollieWebhook(raw, env) {
    const apiKey = env && env.MOLLIE_API_KEY;
    if (!apiKey) return { ok: false, status: 503, provider: 'mollie', reason: 'mollie-not-configured' };

    var id = null;
    try {
        const parsed = JSON.parse(raw);
        id = parsed && parsed.id ? String(parsed.id) : null;
    } catch (err) {
        // Mollie also posts application/x-www-form-urlencoded: id=tr_xxx
        const match = /(?:^|&)id=([^&]+)/.exec(raw);
        id = match ? decodeURIComponent(match[1]) : null;
    }
    if (!id || !/^[a-zA-Z0-9_]{4,64}$/.test(id)) {
        return { ok: false, status: 400, provider: 'mollie', reason: 'missing-payment-id' };
    }

    // The posted id is untrusted: the payment state is read back from Mollie.
    const res = await fetch('https://api.mollie.com/v2/payments/' + encodeURIComponent(id), {
        headers: { Authorization: 'Bearer ' + apiKey }
    });
    if (!res.ok) {
        return { ok: false, status: 502, provider: 'mollie', reason: 'mollie-' + res.status, id: id };
    }
    const payment = await res.json().catch(function () { return null; });
    if (!payment) return { ok: false, status: 502, provider: 'mollie', reason: 'unreadable-payment', id: id };

    await recordPayment(env, 'mollie', id, {
        status: payment.status,
        amount: payment.amount && payment.amount.value,
        currency: payment.amount && payment.amount.currency,
        method: payment.method
    });
    return { ok: true, provider: 'mollie', id: id };
}

async function recordPayment(env, provider, id, detail) {
    const record = {
        provider: provider,
        id: String(id),
        detail: detail || {},
        receivedAt: new Date().toISOString()
    };
    if (env && env.LEADS) {
        try {
            await env.LEADS.put('payment:' + provider + ':' + id, JSON.stringify(record),
                { expirationTtl: 60 * 60 * 24 * 365 });
        } catch (err) {
            console.error('[LeadWorker] payment KV write failed:', err);
        }
    }
    if (env && env.DB) {
        try {
            await env.DB.prepare(
                'INSERT OR REPLACE INTO payments (provider, payment_id, status, amount, currency, payload, received_at) ' +
                'VALUES (?, ?, ?, ?, ?, ?, ?)')
                .bind(provider, String(id), String((detail && detail.status) || 'received'),
                    detail && detail.amount !== undefined ? String(detail.amount) : null,
                    (detail && detail.currency) || null,
                    JSON.stringify(detail || {}), record.receivedAt)
                .run();
        } catch (err) {
            console.error('[LeadWorker] payment D1 write failed:', err);
        }
    }
}

async function verifyTurnstile(token, request, env) {
    const secret = env && env.TURNSTILE_SECRET;
    if (!secret) return { ok: true, skipped: true };
    if (!token) return { ok: false, reason: 'missing-token' };
    try {
        const form = new FormData();
        form.append('secret', secret);
        form.append('response', String(token));
        const ip = request.headers.get('CF-Connecting-IP');
        if (ip) form.append('remoteip', ip);
        const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST', body: form
        });
        const data = await res.json().catch(function () { return {}; });
        return { ok: !!data.success, reason: (data['error-codes'] || []).join(',') || null };
    } catch (err) {
        return { ok: false, reason: 'siteverify-failed' };
    }
}

async function markNotified(env, leadId, outcome) {
    if (!env || !env.DB || !leadId) return;
    try {
        await env.DB.prepare(
            'UPDATE leads SET notify_status = ?, notified_at = ? WHERE lead_id = ?'
        ).bind(outcome, (outcome === 'sent' || outcome === 'resent') ? new Date().toISOString() : null, leadId).run();
    } catch (err) {
        console.error('[LeadWorker] notify status write failed:', err);
    }
}

async function persistLeadD1(lead, env) {
    if (!env || !env.DB) return false;
    try {
        await env.DB.prepare(
            'INSERT OR REPLACE INTO leads (lead_id, client_name, company_name, email, phone, package, notes, language, channel, source_url, received_at) ' +
            'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            .bind(
                lead.leadId, lead.clientName || null, lead.companyName || null,
                lead.email || null, lead.phone || null, lead.package || null,
                lead.notes || null, lead.language || null, lead.channel || null,
                lead.sourceUrl || null, lead.receivedAt || new Date().toISOString())
            .run();
        await env.DB.prepare('UPDATE leads SET notify_status = ? WHERE lead_id = ?')
            .bind('pending', lead.leadId).run();
        return true;
    } catch (err) {
        console.error('[LeadWorker] D1 persistence failed:', err);
        return false;
    }
}

async function persistLead(lead, env) {
    if (!env || !env.LEADS) return { stored: false, reason: 'no-kv-binding' };
    try {
        await env.LEADS.put('lead:' + lead.leadId, JSON.stringify(lead), { expirationTtl: 60 * 60 * 24 * 90 });
        const index = await env.LEADS.get('lead:index', 'json');
        const list = Array.isArray(index) ? index : [];
        list.unshift({ id: lead.leadId, at: lead.receivedAt });
        if (list.length > 500) list.length = 500;
        await env.LEADS.put('lead:index', JSON.stringify(list), { expirationTtl: 60 * 60 * 24 * 90 });
        return { stored: true };
    } catch (err) {
        console.error('[LeadWorker] KV persistence failed:', err);
        return { stored: false, reason: String(err && err.message ? err.message : err) };
    }
}

// ---------------------------------------------------------------------------
// AI Concierge Engine (WhatsApp, Telegram & Portal Assistant)
// ---------------------------------------------------------------------------

const CONCIERGE_CATALOG = {
    starter: {
        id: 'SRC-ERP-START-2026',
        name: { ar: 'باقة Core Starter ERP Suite', en: 'Core Starter ERP Suite', nl: 'Core Starter ERP Suite' },
        price: '€1,490 / شهرياً',
        priceEur: 1490,
        badge: 'ENTERPRISE ERP CORE',
        description: {
            ar: 'نظام إدارة موارد المؤسسات السحابي السيادي مع دفتر الأستاذ التلقائي، والفوترة الضريبية المتوافقة مع BTW والأنظمة الأوروبية، وبوابات الدفع الإلكتروني.',
            en: 'Sovereign cloud ERP with automated general ledger, Dutch BTW/EU tax compliant invoicing, and Stripe/iDEAL integration.',
            nl: 'Soevereine cloud-ERP met geautomatiseerd grootboek, BTW-conforme facturatie en Stripe/iDEAL integratie.'
        },
        link: 'https://sr-coresync.com/#pricing'
    },
    pro: {
        id: 'SRC-AI-PRO-2026',
        name: { ar: 'باقة Business Pro Suite (ERP + AI)', en: 'Business Pro Suite (ERP + AI)', nl: 'Business Pro Suite (ERP + AI)' },
        price: '€2,890 / شهرياً',
        priceEur: 2890,
        badge: 'MOST POPULAR - B2B PRO',
        description: {
            ar: 'الحل الأكثر طلباً: دمج الـ ERP مع وكلاء الذكاء الاصطناعي المستقلين (Autonomous AI Agents)، وتكامل البنوك اللحظي PSD2، وأتمتة خطوط المبيعات بنسبة 99.9% SLA.',
            en: 'Our most popular tier: full ERP integrated with Autonomous AI Agents, real-time PSD2 banking, and high-availability 99.9% European SLA.',
            nl: 'Onze populairste tier: complete ERP gecombineerd met Autonome AI-agents, realtime PSD2-bankieren en 99.9% SLA.'
        },
        link: 'https://sr-coresync.com/#pricing'
    },
    enterprise: {
        id: 'SRC-SOV-ENT-2026',
        name: { ar: 'باقة Sovereign Enterprise Cloud & AI', en: 'Sovereign Enterprise Cloud & AI', nl: 'Sovereign Enterprise Cloud & AI' },
        price: '€5,400 / شهرياً',
        priceEur: 5400,
        badge: 'MISSION CRITICAL SOVEREIGN',
        description: {
            ar: 'بنية سحابية سيادية خاصة معزولة في أمستردام، نماذج ذكاء اصطناعي خاصة بالمنشأة (Proprietary LLM) لضمان الخصوصية والامتثال لـ GDPR/ISO مع كونسيرج VIP 24/7.',
            en: 'Dedicated sovereign cloud infrastructure in Amsterdam with proprietary on-premise LLMs, GDPR/ISO compliance, and 24/7 VIP concierge.',
            nl: 'Toegewijde soevereine cloud in Amsterdam met eigen LLM-modellen, GDPR/ISO-conformiteit en 24/7 VIP concierge.'
        },
        link: 'https://sr-coresync.com/#pricing'
    }
};

const CONCIERGE_FOUNDERS = {
    cto: 'م. محمد سليم عزيزة (CTO & كبير مهندسي السحابة والذكاء الاصطناعي)',
    cfo: 'أ. محمد رائد كعكة (CFO & استشاري نظم ERP والمالية)',
    phone: '+31 6 1811 1116',
    wa: 'https://wa.me/31618111116'
};

function detectConciergeLang(text) {
    if (!text) return 'ar';
    const arabicRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
    if (arabicRegex.test(text)) return 'ar';
    const dutchKeywords = ['hallo', 'wat', 'kost', 'pakket', 'prijs', 'bedrijf', 'graag', 'informatie', 'afspraak', 'soeverein'];
    const germanKeywords = ['hallo', 'preis', 'paket', 'unternehmen', 'termin', 'kosten', 'beratung'];
    const lower = text.toLowerCase();
    if (dutchKeywords.some(w => lower.includes(w))) return 'nl';
    if (germanKeywords.some(w => lower.includes(w))) return 'de';
    return 'en';
}

function classifyConciergeIntent(text) {
    const raw = String(text || '').toLowerCase();
    if (raw.includes('سليم') || raw.includes('salim') || raw.includes('رائد') || raw.includes('raed') ||
        raw.includes('اجتماع') || raw.includes('meeting') || raw.includes('appointment') || raw.includes('afspraak') ||
        raw.includes('استشارة') || raw.includes('consultation') || raw.includes('مكالمة') || raw.includes('call')) {
        return 'VIP_MEETING';
    }
    if (raw.includes('sovereign') || raw.includes('enterprise') || raw.includes('سيادي') || raw.includes('حكوم') ||
        raw.includes('مؤسسات كبرى') || raw.includes('خوادم خاصة') || raw.includes('dedicated') || raw.includes('gdpr') ||
        raw.includes('iso') || raw.includes('5400') || raw.includes('5,400')) {
        return 'SOVEREIGN_CLOUD';
    }
    if (raw.includes('ذكاء') || raw.includes('اصطناعي') || raw.includes('ai') || raw.includes('وكلاء') ||
        raw.includes('agents') || raw.includes('أتمتة') || raw.includes('automation') || raw.includes('pro') ||
        raw.includes('2890') || raw.includes('2,890')) {
        return 'AI_INQUIRY';
    }
    if (raw.includes('erp') || raw.includes('محاسب') || raw.includes('accounting') || raw.includes('فواتير') ||
        raw.includes('invoice') || raw.includes('ضرائب') || raw.includes('btw') || raw.includes('vat') ||
        raw.includes('starter') || raw.includes('1490') || raw.includes('1,490')) {
        return 'ERP_INQUIRY';
    }
    if (raw.includes('سعر') || raw.includes('أسعار') || raw.includes('price') || raw.includes('cost') ||
        raw.includes('prijs') || raw.includes('kosten') || raw.includes('كتالوج') || raw.includes('catalog') ||
        raw.includes('باقات') || raw.includes('packages')) {
        return 'PRICING_QUOTE';
    }
    return 'GENERAL_GREETING';
}

function generateConciergeReply(userMessage, preferredLang) {
    const lang = preferredLang || detectConciergeLang(userMessage);
    const intent = classifyConciergeIntent(userMessage);
    let reply = '';
    let matchedPackage = null;
    let actions = [];

    if (intent === 'VIP_MEETING') {
        if (lang === 'ar') {
            reply = '🌟 مرحباً بك في S&R CoreSync Intelligent Solutions - Connected Systems!\n\nيسعدنا تنظيم جلسة استشارية تنفيذية مباشرة مع الشركاء المؤسسين:\n• 👨‍💻 ' + CONCIERGE_FOUNDERS.cto + '\n• 💼 ' + CONCIERGE_FOUNDERS.cfo + '\n\nيمكنك حجز الموعد فوراً أو التواصل المباشر عبر:\n🌐 رابط الحجز المباشر: https://sr-coresync.com/#booking\n📞 واتساب الشركاء المباشر: ' + CONCIERGE_FOUNDERS.phone;
        } else if (lang === 'nl') {
            reply = '🌟 Welkom bij S&R CoreSync Intelligent Solutions - Connected Systems!\n\nWij plannen graag een executive adviesgesprek in met onze oprichters:\n• Eng. Mohammad Salim Aziza (CTO)\n• Mohammad Raed Kaakeh (CFO)\n\nBoek direct via:\n🌐 Direct boeken: https://sr-coresync.com/#booking\n📞 WhatsApp VIP: ' + CONCIERGE_FOUNDERS.phone;
        } else {
            reply = '🌟 Welcome to S&R CoreSync Intelligent Solutions - Connected Systems!\n\nWe would be delighted to schedule an executive consultation directly with our founders:\n• Eng. Mohammad Salim Aziza (CTO)\n• Mohammad Raed Kaakeh (CFO)\n\nBook your priority session here:\n🌐 Direct VIP Booking: https://sr-coresync.com/#booking\n📞 Direct Line: ' + CONCIERGE_FOUNDERS.phone;
        }
        actions = [
            { label: '📅 حجز استشارة VIP', url: 'https://sr-coresync.com/#booking' },
            { label: '💬 محادثة واتساب الإدارة', url: CONCIERGE_FOUNDERS.wa }
        ];
    } else if (intent === 'AI_INQUIRY') {
        matchedPackage = CONCIERGE_CATALOG.pro;
        if (lang === 'ar') {
            reply = '🤖 مرحباً بك! نبتكر في S&R CoreSync حلول الذكاء الاصطناعي السيادي والأتمتة الذاتية (Autonomous AI Agents).\n\nالباقة الموصى بها لاحتياجاتكم:\n✨ **' + matchedPackage.name.ar + '**\n💰 **الاستثمار:** ' + matchedPackage.price + '\n\n📌 **أبرز الإمكانيات:**\n' + matchedPackage.description.ar + '\n\n• أتمتة خطوط خدمة العملاء والمبيعات 24/7\n• تكامل البنوك اللحظي الأوروبي PSD2 Open Banking\n• اتفاقية مستوى خدمة سيادية 99.9% High-Availability SLA\n\n🔗 تفاصيل الباقة وتجربة العرض الحي: ' + matchedPackage.link;
        } else if (lang === 'nl') {
            reply = '🤖 Welkom! Bij S&R CoreSync bouwen we soevereine AI-systemen en Autonome AI-agents.\n\nAanbevolen pakket:\n✨ **' + matchedPackage.name.nl + '**\n💰 **Investering:** €2.890 / maand\n\n📌 **Specificaties:**\n' + matchedPackage.description.nl + '\n\n🔗 Bekijk details: ' + matchedPackage.link;
        } else {
            reply = '🤖 Welcome! S&R CoreSync engineers Sovereign AI architectures and Autonomous Enterprise AI Agents.\n\nRecommended Tier:\n✨ **' + matchedPackage.name.en + '**\n💰 **Investment:** €2,890 / month\n\n📌 **Key Capabilities:**\n' + matchedPackage.description.en + '\n\n🔗 Explore Package: ' + matchedPackage.link;
        }
        actions = [
            { label: '🚀 تجربة محاكي الذكاء الاصطناعي', url: 'https://sr-coresync.com/demo.html' },
            { label: '💳 حجز وتفعيل الباقة', url: 'https://sr-coresync.com/#pricing' }
        ];
    } else if (intent === 'ERP_INQUIRY') {
        matchedPackage = CONCIERGE_CATALOG.starter;
        if (lang === 'ar') {
            reply = '💼 أهلاً بك! نظام S&R CoreSync للـ ERP هو بيئة سحابية سيادية متكاملة صُممت وفق أعلى المعايير الأوروبية.\n\nالباقة الأساسية المعتمدة:\n✨ **' + matchedPackage.name.ar + '**\n💰 **الاستثمار:** ' + matchedPackage.price + '\n\n📌 **المميزات:**\n' + matchedPackage.description.ar + '\n\n• متوافق بالكامل مع الضرائب الهولندية BTW وقوانين الفوترة الإلكترونية 2026\n• بوابات عملاء بـ 29 لغة عالمية\n• ربط بوابات الدفع Stripe و iDEAL الفوري\n\n🔗 استعراض النظام وتجربة المحاكي: https://sr-coresync.com/demo.html';
        } else if (lang === 'nl') {
            reply = '💼 Welkom! Ons S&R CoreSync ERP-systeem is een soeverein cloudplatform conform de hoogste Europese normen.\n\nInstappakket:\n✨ **' + matchedPackage.name.nl + '**\n💰 **Investering:** €1.490 / maand\n\n📌 **Kenmerken:**\n' + matchedPackage.description.nl + '\n\n🔗 Live demo: https://sr-coresync.com/nl/demo.html';
        } else {
            reply = '💼 Welcome! S&R CoreSync ERP is a sovereign enterprise platform engineered to Dutch BTW & EU e-invoicing standards.\n\nFeatured Tier:\n✨ **' + matchedPackage.name.en + '**\n💰 **Investment:** €1,490 / month\n\n📌 **Highlights:**\n' + matchedPackage.description.en + '\n\n🔗 Live interactive demo: https://sr-coresync.com/en/demo.html';
        }
        actions = [
            { label: '🖥️ تجربة نظام الـ ERP الحي', url: 'https://sr-coresync.com/demo.html' },
            { label: '📄 طلب عرض سعر رسمي', url: 'https://sr-coresync.com/#pricing' }
        ];
    } else if (intent === 'SOVEREIGN_CLOUD') {
        matchedPackage = CONCIERGE_CATALOG.enterprise;
        if (lang === 'ar') {
            reply = '👑 أهلاً بك في خدمات البنية التحتية السيادية للمؤسسات الكبرى (Sovereign Enterprise).\n\n✨ **' + matchedPackage.name.ar + '**\n💰 **الاستثمار المؤسسي:** ' + matchedPackage.price + '\n\n📌 **المواصفات السيادية:**\n' + matchedPackage.description.ar + '\n\n• خوادم أوروبية مخصصة ومعزولة (Amsterdam HQ)\n• نماذج ذكاء اصطناعي خاصة بالمنشأة (Proprietary LLM) لضمان الخصوصية والامتثال لـ GDPR/ISO\n• مهندس حلول مخصص ودعم VIP على مدار الساعة 24/7\n\n🔗 للتفاصيل والتنسيق التنفيذي: https://sr-coresync.com/#pricing';
        } else if (lang === 'nl') {
            reply = '👑 Welkom bij Sovereign Enterprise Solutions van S&R CoreSync.\n\n✨ **' + matchedPackage.name.nl + '**\n💰 **Investering:** €5.400 / maand\n\n📌 **Specificaties:**\n' + matchedPackage.description.nl + '\n\n🔗 Details: https://sr-coresync.com/nl/#pricing';
        } else {
            reply = '👑 Welcome to Sovereign Enterprise Solutions by S&R CoreSync.\n\n✨ **' + matchedPackage.name.en + '**\n💰 **Investment:** €5,400 / month\n\n📌 **Specifications:**\n' + matchedPackage.description.en + '\n\n🔗 Details: https://sr-coresync.com/en/#pricing';
        }
        actions = [
            { label: '🛡️ ميثاق السيادة والأمان', url: 'https://sr-coresync.com/#about' },
            { label: '📞 اتصال تنفيذي مباشر', url: CONCIERGE_FOUNDERS.wa }
        ];
    } else if (intent === 'PRICING_QUOTE') {
        if (lang === 'ar') {
            reply = '📊 أهلاً بك! توفر S&R CoreSync ثلاث باقات مؤسسية معتمدة وشفافة:\n\n1️⃣ **Core Starter ERP:** €1,490/شهرياً (أنظمة المحاسبة والـ ERP الأساسية المتوافقة مع BTW)\n2️⃣ **Business Pro:** €2,890/شهرياً (ERP كامل + وكلاء ذكاء اصطناعي + بنوك PSD2)\n3️⃣ **Sovereign Enterprise:** €5,400/شهرياً (خوادم سحابية سيادية خاصة مخصصة + ذكاء اصطناعي مستقل)\n\n✨ يتوفر خصم مجمّع 20% عند الفوترة السنوية!\n🔗 مصفوفة الأسعار والكتالوج الكامل: https://sr-coresync.com/#pricing';
        } else if (lang === 'nl') {
            reply = '📊 Welkom! S&R CoreSync biedt 3 transparante zakelijke pakketten:\n\n1️⃣ **Core Starter ERP:** €1.490/mnd\n2️⃣ **Business Pro:** €2.890/mnd\n3️⃣ **Sovereign Enterprise:** €5.400/mnd\n\n✨ 20% korting bij jaarlijkse betaling.\n🔗 Bekijk prijzen: https://sr-coresync.com/nl/#pricing';
        } else {
            reply = '📊 Welcome! S&R CoreSync offers 3 transparent corporate packages:\n\n1️⃣ **Core Starter ERP:** €1,490/mo\n2️⃣ **Business Pro:** €2,890/mo (ERP + Autonomous AI + PSD2)\n3️⃣ **Sovereign Enterprise:** €5,400/mo (Dedicated Private Cloud + Proprietary AI)\n\n✨ 20% discount on annual billing.\n🔗 Full pricing matrix: https://sr-coresync.com/en/#pricing';
        }
        actions = [
            { label: '📑 فتح حاسبة الأسعار والكتالوج', url: 'https://sr-coresync.com/#pricing' },
            { label: '💬 محادثة واتساب للاستفسار', url: CONCIERGE_FOUNDERS.wa }
        ];
    } else {
        if (lang === 'ar') {
            reply = 'مرحباً بك في S&R CoreSync Intelligent Solutions - Connected Systems! 🌟\nأنا المساعد الذكي المؤسسي (AI Concierge)، متواجد لخدمتك على مدار الساعة 24/7.\n\nكيف يمكنني مساعدتك اليوم؟\n1️⃣ الاستفسار عن باقات نظام الـ ERP السحابي (€1,490)\n2️⃣ استكشاف حلول الذكاء الاصطناعي والأتمتة (€2,890)\n3️⃣ البنى التحتية السحابية السيادية للمؤسسات (€5,400)\n4️⃣ حجز استشارة تنفيذية مباشرة مع الشركاء المؤسسين\n\n🌐 الموقع الرسمي: https://sr-coresync.com\n📞 واتساب الأعمال: ' + CONCIERGE_FOUNDERS.phone;
        } else if (lang === 'nl') {
            reply = 'Welkom bij S&R CoreSync Intelligent Solutions - Connected Systems! 🌟\nIk ben de zakelijke AI Concierge, 24/7 beschikbaar.\n\nHoe kan ik u van dienst zijn?\n1️⃣ ERP-pakketten (€1.490/mnd)\n2️⃣ Autonome AI-oplossingen (€2.890/mnd)\n3️⃣ Soevereine Enterprise Cloud (€5.400/mnd)\n4️⃣ VIP adviesgesprek met de oprichters\n\n🌐 Website: https://sr-coresync.com/nl\n📞 Tel: ' + CONCIERGE_FOUNDERS.phone;
        } else {
            reply = 'Welcome to S&R CoreSync Intelligent Solutions - Connected Systems! 🌟\nI am your Enterprise AI Concierge, available 24/7.\n\nHow may I assist you today?\n1️⃣ Explore Cloud ERP Suite (€1,490/mo)\n2️⃣ Autonomous AI & Workflow Automation (€2,890/mo)\n3️⃣ Sovereign Enterprise Private Cloud (€5,400/mo)\n4️⃣ Book a direct executive meeting with our founders\n\n🌐 Portal: https://sr-coresync.com\n📞 WhatsApp VIP: ' + CONCIERGE_FOUNDERS.phone;
        }
        actions = [
            { label: '🌐 زيارة البوابة الرسمية', url: 'https://sr-coresync.com' },
            { label: '💼 استعراض باقات الأسعار', url: 'https://sr-coresync.com/#pricing' },
            { label: '📅 حجز موعد VIP', url: 'https://sr-coresync.com/#booking' }
        ];
    }

    return {
        ok: true,
        detectedLanguage: lang,
        intent: intent,
        reply: reply,
        matchedPackage: matchedPackage,
        actions: actions,
        timestamp: new Date().toISOString()
    };
}

// ---------------------------------------------------------------------------
// Request handler
// ---------------------------------------------------------------------------


// ===========================================================================
// Intake assistant (phase 3, text slice)
// ===========================================================================
// One question at a time, in the visitor's language, with the client's own
// words kept separate from anything the system derives. Nothing here prices,
// proposes, or invents scope: the draft is a transcript of what the client
// said, plus clearly marked guesses they can correct.

const INTAKE_COOKIE = '__Host-sr_intake';
// Audio, not documents: the containers a phone or a browser actually produces.
const INTAKE_AUDIO_TYPES = ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/x-m4a'];
const INTAKE_AUDIO_MAX_BYTES = 8 * 1024 * 1024;
const INTAKE_VOICE_TTL_DAYS = 30;
// Documents, not archives: these six are what a client actually sends at intake.
const INTAKE_FILE_TYPES = [
    'application/pdf', 'image/png', 'image/jpeg', 'image/webp',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
];
// 12 MB: a phone photo of a contract is routinely 6-10 MB, and the old 8 MB
// ceiling was refusing ordinary answers. Audio keeps its own, smaller limit.
const INTAKE_FILE_MAX_BYTES = 12 * 1024 * 1024;
const INTAKE_FILE_TTL_DAYS = 90;
const INTAKE_DRAFT_TTL_DAYS = 30;
const INTAKE_MAX_ANSWER = 1200;

// Question catalogue. `ar` and `en` are authored; any other locale receives the
// English wording and the response says so, rather than machine-translating a
// question a client must be able to trust.
const INTAKE_COPY = {
    ar: {
        title: 'مساعد الاستقبال',
        intro: 'سؤال واحد في كل مرة. تكتب بكلماتك، ولا نحسب سعراً قبل أن تقرأ المسودة وتصححها.',
        goal: 'ما النتيجة التي تريد الوصول إليها؟',
        goalHint: 'مثال: أريد أن يرى فريق المبيعات كل طلب في مكان واحد بدل البريد.',
        current: 'كيف يعمل هذا الأمر عندك اليوم؟',
        currentHint: 'الأدوات، الجداول، أو الخطوات اليدوية التي تستخدمها الآن.',
        deadline: 'متى تحتاج أن يعمل؟',
        deadlineHint: 'تاريخ تقريبي يكفي، أو «لا موعد محدد».',
        systems: 'ما الأنظمة التي يجب أن تتصل ببعضها؟',
        systemsHint: 'مثال: ERP، متجر، محاسبة، واتساب.',
        data: 'أي بيانات يجب أن تبقى في هولندا أو الاتحاد الأوروبي؟',
        dataHint: 'اكتب «لا أعرف» إن لم تكن متأكداً — سنسأل لاحقاً.',
        audience: 'من سيستخدمه يومياً؟',
        audienceHint: 'عدد الأشخاص وأدوارهم.',
        content: 'ما الصفحات أو الأقسام التي تحتاجها؟',
        contentHint: 'مثال: صفحة خدمات، مدونة، نموذج تواصل.',
        platforms: 'أين يجب أن يعمل التطبيق؟',
        platformsHint: 'مثال: متصفح، iOS، Android.',
        processes: 'أي عمليات تتكرر كل أسبوع وتُستهلك يدوياً؟',
        processesHint: 'مثال: إدخال فواتير، مطابقة مدفوعات.',
        reports: 'أي تقارير يحتاجها القرار الشهري؟',
        reportsHint: 'مثال: تدفق نقدي، تكلفة مشروع، أعمار الذمم.',
        risks: 'ما أكبر خطر تقني أو أمني تقلق منه الآن؟',
        risksHint: 'مثال: وصول موظفين سابقين، نسخ احتياطي غير مُختبر.',
        identities: 'من يجب أن يدخل النظام، وكيف تُلغى صلاحيته اليوم؟',
        identitiesHint: 'مثال: 12 موظفاً، حساب واحد مشترك.',
        brand: 'ما الإحساس الذي تريد أن يتركه التصميم؟',
        brandHint: 'مثال: هادئ ومهني، أو جسور وملوّن.',
        catalog: 'كم منتجاً تبيع، وهل لكل منها خيارات؟',
        catalogHint: 'مثال: 40 منتجاً، مقاسات وألوان.',
        done: 'هذه مسودتك. اقرأها وصحّح ما لم تقله.',
        confirm: 'أؤكد أن هذه المسودة تصف ما أريده',
        confirmed: 'أُكّدت المسودة. لن نبني عرضاً على غير ما أكدته.',
        clientLabel: 'بكلماتك',
        inferredLabel: 'استنتاج منّا — صحّحه',
        serviceLabel: 'الخدمة المقترحة',
        voiceNote: 'الصوت مسموح: نحفظه ونكتبه بيد أحد أعضاء فريقنا، ثم تقرأ النص وتصححه قبل التأكيد. لا يُرسل تسجيلك إلى أي خدمة نسخ خارجية.',
        notFound: 'لم أجد هذه المسودة.',
        fileLabel: 'أرفق مستنداً',
        fileNote: 'وصل المستند. سيراه أحد أعضاء الفريق، ويبقى السؤال مفتوحاً حتى تكتب إجابتك بكلماتك.'
    },
    en: {
        title: 'Intake assistant',
        intro: 'One question at a time. Your words only; nothing is priced before you read and correct the draft.',
        goal: 'What outcome do you want?',
        goalHint: 'e.g. I want sales to see every request in one place instead of email.',
        current: 'How does this work today?',
        currentHint: 'The tools, sheets or manual steps you use now.',
        deadline: 'When do you need it working?',
        deadlineHint: 'An approximate date is enough, or "no fixed date".',
        systems: 'Which systems must talk to each other?',
        systemsHint: 'e.g. ERP, store, accounting, WhatsApp.',
        data: 'Which data must stay in the Netherlands or the EU?',
        dataHint: 'Write "not sure" if you do not know; we will ask later.',
        audience: 'Who uses it every day?',
        audienceHint: 'How many people, and in which roles.',
        content: 'Which pages or sections do you need?',
        contentHint: 'e.g. services page, blog, contact form.',
        platforms: 'Where must the app run?',
        platformsHint: 'e.g. browser, iOS, Android.',
        processes: 'Which weekly tasks are manual and repetitive?',
        processesHint: 'e.g. invoice entry, payment matching.',
        reports: 'Which reports does your monthly decision need?',
        reportsHint: 'e.g. cash flow, project cost, aged receivables.',
        risks: 'What is the technical or security risk you worry about most?',
        risksHint: 'e.g. former staff access, untested backups.',
        identities: 'Who must sign in, and how is access revoked today?',
        identitiesHint: 'e.g. 12 staff, one shared account.',
        brand: 'What feeling should the design leave?',
        brandHint: 'e.g. calm and professional, or bold and colourful.',
        catalog: 'How many products do you sell, with options?',
        catalogHint: 'e.g. 40 products, sizes and colours.',
        done: 'This is your draft. Read it and correct anything you did not say.',
        confirm: 'I confirm this draft describes what I want',
        confirmed: 'Draft confirmed. We will not build a proposal on anything else.',
        clientLabel: 'Your words',
        inferredLabel: 'Our inference — correct it',
        serviceLabel: 'Suggested service',
        voiceNote: 'Audio is accepted: we keep it and a person on our team writes it down, then you read and correct that transcript before confirming. Your recording is not sent to any outside transcription service.',
        notFound: 'I could not find that draft.',
        fileLabel: 'Attach a document',
        fileNote: 'Your document arrived. A team member will read it; the question stays open until you write your answer in your own words.'
    }
};

// The translated locales live in intake-copy*.js: editorial text, not routing.
Object.keys(INTAKE_COPY_LOCALES).forEach(function (locale) {
    INTAKE_COPY[locale] = INTAKE_COPY_LOCALES[locale];
});

// Arabic and English live in this file rather than in the locale tables, so the page
// words are merged here too - otherwise those two languages alone would render a
// button with no label.
Object.keys(INTAKE_COPY).forEach(function (locale) {
    const page = INTAKE_COPY_PAGE[locale];
    if (page) Object.assign(INTAKE_COPY[locale], page);
});

// The first three questions are universal; the fourth is the one that actually
// distinguishes the nine cards, so the visitor is never asked nine questions.
const INTAKE_UNIVERSAL = ['goal', 'current', 'deadline'];
const INTAKE_SERVICE_QUESTION = {
    'cloud-software': 'systems',
    'mobile-web': 'platforms',
    'enterprise': 'systems',
    'automation-ai': 'processes',
    'finance-governance': 'reports',
    'cloud-security': 'risks',
    'identity': 'identities',
    'web-design': 'brand',
    'ecommerce': 'catalog'
};

// Container signatures, checked against the declared type. Anything that does not
// match its own label is refused before it reaches storage.
function intakeAudioMatches(bytes, declared) {
    const at = function (offset, codes) {
        if (bytes.length < offset + codes.length) return false;
        for (let i = 0; i < codes.length; i += 1) {
            if (bytes[offset + i] !== codes[i]) return false;
        }
        return true;
    };
    const ascii = function (offset, text) {
        return at(offset, Array.from(text).map(function (c) { return c.charCodeAt(0); }));
    };
    if (declared === 'audio/webm') return at(0, [0x1a, 0x45, 0xdf, 0xa3]);
    if (declared === 'audio/ogg') return ascii(0, 'OggS');
    if (declared === 'audio/mp4' || declared === 'audio/x-m4a') return ascii(4, 'ftyp');
    if (declared === 'audio/mpeg') return ascii(0, 'ID3') || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
    if (declared === 'audio/wav') return ascii(0, 'RIFF') && ascii(8, 'WAVE');
    return false;
}

// Resolve the most specific tag we have: 'nl-BE' -> 'nl', 'ckb' -> 'ckb'.
// A two-character slice turned 'ckb' into 'ck' and silently lost the language,
// which is the kind of defect that only shows up for one locale out of thirty-two.
function intakeLocaleKey(language) {
    const tag = String(language || '').toLowerCase().replace(/_/g, '-');
    if (!tag) return '';
    const parts = tag.split('-').filter(Boolean);
    for (let take = parts.length; take > 0; take -= 1) {
        const candidate = parts.slice(0, take).join('-');
        if (Object.prototype.hasOwnProperty.call(INTAKE_COPY, candidate)) return candidate;
    }
    return '';
}

function intakeCopy(language) {
    const key = intakeLocaleKey(language);
    const copy = key ? INTAKE_COPY[key] : null;
    if (copy) return { copy: copy, fallback: false };
    // Present in the site, absent here on purpose: English plus a visible notice
    // beats a machine translation of the question a client answers to start work.
    return { copy: INTAKE_COPY.en, fallback: true };
}

function intakeQuestions(language, serviceKey) {
    const resolved = intakeLocaleKey(language);
    const copy = resolved ? INTAKE_COPY[resolved] : INTAKE_COPY.en;
    const keys = INTAKE_UNIVERSAL.slice();
    const specific = INTAKE_SERVICE_QUESTION[serviceKey];
    if (specific) keys.push(specific);
    return keys.map(function (key) {
        return {
            key: key,
            text: copy[key],
            hint: copy[key + 'Hint'] || '',
            required: true
        };
    });
}

// A short, honest inference: pick the service from the words used, and say so.
async function intakeInferService(env, answers, declared) {
    if (declared && INTAKE_SERVICE_QUESTION[declared]) {
        return { serviceKey: declared, because: 'declared' };
    }
    const haystack = answers.map(function (entry) { return entry.value; }).join(' ').toLowerCase();
    const rules = [
        ['ecommerce', ['shop', 'store', 'cart', 'checkout', 'متجر', 'سلة', 'الدفع']],
        ['finance-governance', ['invoice', 'vat', 'tax', 'ledger', 'cash flow', 'فاتورة', 'ضريبة', 'محاسب']],
        ['automation-ai', ['automat', 'workflow', 'bot', 'script', 'أتمت', 'أتمتة', 'تكرار']],
        ['cloud-security', ['security', 'backup', 'penetration', 'access review', 'أمن', 'نسخ احتياطي', 'اختراق']],
        ['identity', ['login', 'sso', 'mfa', 'password', 'صلاحي', 'دخول', 'تسجيل']],
        ['mobile-web', ['ios', 'android', 'app store', 'تطبيق']],
        ['web-design', ['design', 'brand', 'landing', 'تصميم', 'هوية']],
        ['enterprise', ['erp', 'sap', 'integration', 'تكامل', 'مؤسس']],
        ['cloud-software', ['portal', 'dashboard', 'crm', 'لوحة', 'منصة']]
    ];
    for (const rule of rules) {
        for (const needle of rule[1]) {
            if (haystack.indexOf(needle) !== -1) {
                return { serviceKey: rule[0], because: 'keyword' };
            }
        }
    }
    // [2026-12-07 — البند 21] الكلمات المفتاحية عاجزة عن لغة لم تُكتب فيها، أو
    // عن صياغة لا تحمل كلمتنا. هنا تُقاس الجملة بالمعنى — لكن فقط إن كان
    // الربط موجوداً. غيابه يعني السلوك القديم حرفياً، بلا تنزيل ولا كلفة.
    const semantic = await intakeInferServiceSemantic(env, haystack);
    if (semantic) return semantic;
    return { serviceKey: null, because: 'unknown' };
}

// مرساة إنجليزية واحدة لكل خدمة: الجملة التي يقصدها الزبون، لا اسمها التجاري.
// bge-m3 متعدد اللغات، فالمقارنة تعمل من الألمانية أو التركية إلى هذه الجمل.
const INTAKE_SERVICE_ANCHORS = {
    'ecommerce': 'An online store: products, shopping cart, checkout, payments and shipping.',
    'finance-governance': 'Invoices, VAT and tax, bookkeeping, cash flow and financial reports.',
    'automation-ai': 'Repetitive manual work that should run by itself, bots and AI workflows.',
    'cloud-security': 'Security, backups, access review, penetration testing and protection.',
    'identity': 'Accounts, login, single sign-on, two-factor and staff permissions.',
    'mobile-web': 'A mobile app for iOS and Android, or a modern web application.',
    'web-design': 'Brand identity, visual design, landing pages and a new website.',
    'enterprise': 'ERP integration with an existing system such as SAP, and data moving between systems.',
    'cloud-software': 'A portal, dashboard or CRM platform built as custom cloud software.'
};
// عتبة مقيسة لا مقدَّرة [2026-12-07]. على نماذج ألمانية حقيقية: متجر 0.657
// (فارق 0.136)، أمن 0.586 (فارق 0.066)، محاسبة 0.645 (فارق 0.167). والفارق
// هو الإشارة لا الرقم: جملة بلغتين متقاربتين تُرفض حتى لو تجاوزت العتبة.
const INTAKE_SEMANTIC_FLOOR = 0.45;
const INTAKE_SEMANTIC_MARGIN = 0.05;
const INTAKE_SEMANTIC_MAX_CHARS = 700;

function intakeCosine(a, b) {
    if (!a || !b || a.length !== b.length) return 0;
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        na += a[i] * a[i];
        nb += b[i] * b[i];
    }
    if (!na || !nb) return 0;
    return dot / Math.sqrt(na * nb);
}

async function intakeInferServiceSemantic(env, text) {
    try {
        if (!env || !env.AI || typeof env.AI.run !== 'function') return null;
        const query = cleanText(text, INTAKE_SEMANTIC_MAX_CHARS);
        if (!query) return null;
        const keys = Object.keys(INTAKE_SERVICE_ANCHORS);
        const out = await env.AI.run('@cf/baai/bge-m3', {
            text: [query].concat(keys.map(function (k) { return INTAKE_SERVICE_ANCHORS[k]; }))
        });
        const vectors = out && Array.isArray(out.data) ? out.data : (Array.isArray(out) ? out : null);
        if (!vectors || vectors.length < keys.length + 1) return null;
        let best = null, bestScore = 0, second = 0;
        for (let i = 0; i < keys.length; i++) {
            const score = intakeCosine(vectors[0], vectors[i + 1]);
            if (score > bestScore) { second = bestScore; bestScore = score; best = keys[i]; }
            else if (score > second) { second = score; }
        }
        if (!best || bestScore < INTAKE_SEMANTIC_FLOOR) return null;
        // خدمتان متقاربتان تعنيان أن الجملة لا تحسم شيئاً: لا نقترح.
        if (bestScore - second < INTAKE_SEMANTIC_MARGIN) return null;
        return { serviceKey: best, because: 'semantic', score: Number(bestScore.toFixed(3)) };
    } catch (err) {
        // فشل الاستدلال لا يوقف جواب الزبون أبداً.
        return null;
    }
}

async function intakeLoad(env, draftId) {
    return prjDbFirst(env, 'SELECT * FROM intake_drafts WHERE draft_id = ? LIMIT 1', [draftId]);
}

async function intakeAnswers(env, draftId) {
    const rows = await prjDbAll(env,
        'SELECT question_key, source, value FROM intake_answers WHERE draft_id = ? ORDER BY created_at', [draftId]);
    return rows;
}

async function intakeSaveAnswer(env, draftId, questionKey, source, value) {
    return prjDbRun(env,
        'INSERT INTO intake_answers (answer_id, draft_id, question_key, source, value, created_at) '
        + 'VALUES (?, ?, ?, ?, ?, ?) '
        + 'ON CONFLICT(draft_id, question_key, source) DO UPDATE SET value = excluded.value',
        ['ans_' + prjRandomHex(6), draftId, questionKey, source, value, new Date().toISOString()]);
}

function intakeBrief(env, draft, answers, copy) {
    void env;
    const service = draft.service_key || null;
    const lines = [];
    // Order: the inference first (so a wrong guess is the first thing corrected),
    // then the universal questions, then the service-specific one.
    const keys = ['service'].concat(INTAKE_UNIVERSAL);
    const specific = INTAKE_SERVICE_QUESTION[draft.service_key];
    if (specific) keys.push(specific);
    for (const key of keys) {
        for (const answer of answers) {
            if (answer.question_key !== key) continue;
            lines.push({
                key: key,
                label: key === 'service' ? copy.serviceLabel : (copy[key] || key),
                value: answer.value,
                source: answer.source
            });
        }
    }
    return {
        serviceKey: service,
        serviceLabel: copy.serviceLabel,
        lines: lines,
        confirmed: draft.status === 'confirmed' || draft.status === 'converted'
    };
}

// The subset of the copy table the page itself renders. Defined once so the start
// response and the refresh response cannot drift apart - a drift here shows as an
// Arabic button on a Dutch page.
function intakePageCopy(copy) {
    return {
        title: copy.title, intro: copy.intro, done: copy.done,
        confirm: copy.confirm, clientLabel: copy.clientLabel,
        inferredLabel: copy.inferredLabel, voiceNote: copy.voiceNote,
        fileLabel: copy.fileLabel, fileNote: copy.fileNote,
        start: copy.start, next: copy.next, placeholder: copy.placeholder,
        privacy: copy.privacy, record: copy.record, stop: copy.stop,
        sending: copy.sending, answerFirst: copy.answerFirst, noMic: copy.noMic,
        recording: copy.recording, voiceReceived: copy.voiceReceived,
        voiceOff: copy.voiceOff, fileTooLarge: copy.fileTooLarge,
        sendFailed: copy.sendFailed, confirmed: copy.confirmed,
        receipt: copy.receipt, receiptStatus: copy.receiptStatus,
        keepLink: copy.keepLink
    };
}

function intakePublicDraft(draft, answers, copy, fallback, voiceEnabled) {
    const clientAnswered = answers.filter(function (a) { return a.source === 'client'; })
        .map(function (a) { return a.question_key; });
    const questions = intakeQuestions(draft.language, draft.service_key);
    const next = questions.filter(function (q) { return clientAnswered.indexOf(q.key) === -1; })[0] || null;
    return {
        status: 'success',
        draftId: draft.draft_id,
        language: draft.language,
        languageFallback: fallback,
        // False when the FILES binding is absent: the page must not offer a button
        // whose only outcome is a 503.
        voiceEnabled: voiceEnabled !== false,
        fileEnabled: voiceEnabled !== false,
        copy: intakePageCopy(copy),
        draftStatus: draft.status,
        serviceKey: draft.service_key,
        question: next,
        answered: questions.filter(function (q) { return clientAnswered.indexOf(q.key) !== -1; }).length,
        total: questions.length,
        brief: intakeBrief(null, draft, answers, copy)
    };
}

async function handleIntakeRoute(request, env, ctx, path, cors) {
    const isIntake = path === '/intake' || path.indexOf('/api/intake') === 0;
    if (!isIntake) return null;

    if (path === '/intake') {
        if (request.method !== 'GET') return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
        if (!prjEnabled(env)) return prjHtml(PRJ_DISABLED_HTML, 503);
        return prjHtml(INTAKE_PAGE_HTML, 200);
    }

    if (!prjEnabled(env)) return prjJson({ status: 'error', error: 'projects-not-enabled' }, 503, cors);
    if (!env || !env.DB) return prjJson({ status: 'error', error: 'no-d1-binding' }, 503, cors);
    if (!prjSecret(env)) return prjJson({ status: 'error', error: 'session-secret-not-configured' }, 503, cors);

    // ---- Start a draft ----------------------------------------------------
    if (path === '/api/intake/start') {
        if (request.method !== 'POST') return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const limit = await checkRateLimit(request, env, 'intake');
        if (!limit.allowed) {
            return prjJson({ status: 'error', error: 'rate-limited' }, 429,
                Object.assign({}, cors, { 'Retry-After': String(limit.retryAfter || 60) }));
        }
        const language = cleanText(body.payload.language, 8).toLowerCase() || 'ar';
        const declared = cleanText(body.payload.serviceKey, 40);
        const serviceKey = INTAKE_SERVICE_QUESTION[declared] ? declared : null;
        const token = prjRandomHex(32);
        const hash = await prjSha256Hex(token);
        const now = new Date().toISOString();
        const draftId = 'drf_' + prjRandomHex(6);
        const created = await prjDbRun(env,
            'INSERT INTO intake_drafts (draft_id, token_hash, language, service_key, status, created_at, updated_at) '
            + 'VALUES (?, ?, ?, ?, ?, ?, ?)',
            [draftId, hash, language, serviceKey, 'open', now, now]);
        if (!created) return prjJson({ status: 'error', error: 'draft-store-failed' }, 503, cors);

        const resolved = intakeCopy(language);
        const draft = await intakeLoad(env, draftId);
        const payload = intakePublicDraft(draft, [], resolved.copy, resolved.fallback, Boolean(env.FILES));
        // intakePublicDraft already carries the page copy. Overwriting it with two
        // fields is why the attach button had no label in any language.
        payload.done = false;
        return prjJson(payload, 201, Object.assign({}, cors, {
            'Set-Cookie': INTAKE_COOKIE + '=' + token + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='
                + (INTAKE_DRAFT_TTL_DAYS * 86400)
        }));
    }

    // ---- The page's own words, before any draft exists -------------------
    // Without this the first screen is Arabic until the first answer is sent, so a
    // Dutch visitor sees an Arabic button before anything else.
    if (path === '/api/intake/copy' && request.method === 'GET') {
        const asked = cleanText(new URL(request.url).searchParams.get('language'), 12).toLowerCase();
        const resolved = intakeCopy(asked || 'ar');
        return prjJson({
            status: 'success',
            language: asked || 'ar',
            languageFallback: resolved.fallback,
            copy: Object.assign({}, intakePageCopy(resolved.copy), {
                title: resolved.copy.title, intro: resolved.copy.intro
            })
        }, 200, cors);
    }

    // ---- Everything else needs the draft cookie --------------------------
    const match = path.match(/^\/api\/intake\/(drf_[a-f0-9]{12})(\/answer\/stream|\/answer|\/confirm|\/voice|\/file)?$/);
    if (!match) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
    const draftId = match[1];
    const action = match[2] || '';

    const token = prjReadCookie(request, INTAKE_COOKIE);
    const draft = token ? await intakeLoad(env, draftId) : null;
    const tokenHash = token ? await prjSha256Hex(token) : '';
    if (!draft || !prjConstantTimeEqual(draft.token_hash, tokenHash)) {
        return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
    }

    const resolved = intakeCopy(draft.language);
    const copy = resolved.copy;

    if (action === '' && request.method === 'GET') {
        const answers = await intakeAnswers(env, draftId);
        const payload = intakePublicDraft(draft, answers, copy, resolved.fallback, Boolean(env.FILES));
        payload.done = !payload.question;
        return prjJson(payload, 200, cors);
    }

    // ---- Voice answer: store it, and say who will write it down -----------
    if (action === '/voice' && request.method === 'POST') {
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        if (draft.status !== 'open') return prjJson({ status: 'error', error: 'draft-closed' }, 409, cors);
        if (!env.FILES) return prjJson({ status: 'error', error: 'no-files-binding' }, 503, cors);

        const questionKey = cleanText(new URL(request.url).searchParams.get('question'), 40);
        const allowed = intakeQuestions(draft.language, draft.service_key)
            .map(function (q) { return q.key; });
        if (allowed.indexOf(questionKey) === -1) {
            return prjJson({ status: 'error', error: 'unknown-question' }, 422, cors);
        }

        const declared = cleanText(request.headers.get('Content-Type'), 80).split(';')[0].trim().toLowerCase();
        if (INTAKE_AUDIO_TYPES.indexOf(declared) === -1) {
            return prjJson({ status: 'error', error: 'unsupported-audio-type' }, 415, cors);
        }

        const length = Number(request.headers.get('Content-Length') || '0');
        if (length > INTAKE_AUDIO_MAX_BYTES) {
            return prjJson({ status: 'error', error: 'audio-too-large' }, 413, cors);
        }
        const bytes = new Uint8Array(await request.arrayBuffer());
        if (!bytes.length) return prjJson({ status: 'error', error: 'empty-audio' }, 422, cors);
        if (bytes.length > INTAKE_AUDIO_MAX_BYTES) {
            return prjJson({ status: 'error', error: 'audio-too-large' }, 413, cors);
        }
        // Sniff the container rather than trusting the header: a .exe announced as
        // audio/mpeg must not reach the bucket.
        if (!intakeAudioMatches(bytes, declared)) {
            return prjJson({ status: 'error', error: 'audio-does-not-match-type' }, 422, cors);
        }

        const objectKey = 'intake-voice/' + prjRandomHex(16);
        const now = new Date();
        try {
            await env.FILES.put(objectKey, bytes, {
                httpMetadata: { contentType: declared },
                customMetadata: { draftId: draftId, questionKey: questionKey }
            });
        } catch (error) {
            return prjJson({ status: 'error', error: 'audio-store-failed' }, 503, cors);
        }
        const stored = await prjDbRun(env,
            'INSERT INTO intake_voice (voice_id, draft_id, question_key, object_key, media_type, '
            + 'byte_size, status, created_at, delete_after) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            ['vce_' + prjRandomHex(6), draftId, questionKey, objectKey, declared, bytes.length,
                'pending', now.toISOString(),
                new Date(now.getTime() + INTAKE_VOICE_TTL_DAYS * 86400000).toISOString()]);
        if (!stored) {
            try { await env.FILES.delete(objectKey); } catch (error) { /* best effort */ }
            return prjJson({ status: 'error', error: 'audio-store-failed' }, 503, cors);
        }

        // The recording is not the answer. Say so, and keep the text path open, so
        // the client is never blocked waiting for someone to listen.
        return prjJson({
            status: 'received',
            transcribedBy: 'staff',
            textAlternative: resolved.copy.voiceNote
        }, 202, cors);
    }

    // ---- Document answer: held, not read -----------------------------------
    // A file is not an answer to a question in the client's words, so it never
    // becomes one. It is stored quarantined and the question stays open until the
    // client writes something; staff can read the document to ask better questions.
    if (action === '/file' && request.method === 'POST') {
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        if (draft.status !== 'open') return prjJson({ status: 'error', error: 'draft-closed' }, 409, cors);
        if (!env.FILES) return prjJson({ status: 'error', error: 'no-files-binding' }, 503, cors);

        const questionKey = cleanText(new URL(request.url).searchParams.get('question'), 40);
        const allowed = intakeQuestions(draft.language, draft.service_key)
            .map(function (q) { return q.key; });
        if (allowed.indexOf(questionKey) === -1) {
            return prjJson({ status: 'error', error: 'unknown-question' }, 422, cors);
        }

        const declared = cleanText(request.headers.get('Content-Type'), 120).split(';')[0].trim().toLowerCase();
        if (INTAKE_FILE_TYPES.indexOf(declared) === -1) {
            return prjJson({
                status: 'error',
                error: 'unsupported-file-type',
                accepted: INTAKE_FILE_TYPES
            }, 415, cors);
        }

        const length = Number(request.headers.get('Content-Length') || '0');
        if (length > INTAKE_FILE_MAX_BYTES) {
            return prjJson({ status: 'error', error: 'file-too-large' }, 413, cors);
        }
        const bytes = new Uint8Array(await request.arrayBuffer());
        if (!bytes.length) return prjJson({ status: 'error', error: 'empty-file' }, 422, cors);
        if (bytes.length > INTAKE_FILE_MAX_BYTES) {
            return prjJson({ status: 'error', error: 'file-too-large' }, 413, cors);
        }

        // Structural inspection only: magic bytes, encysted macros, PDF JavaScript.
        // This is not antivirus and the privacy page says so.
        const inspected = prjInspectUpload(bytes, declared);
        if (!inspected.ok) {
            return prjJson({
                status: 'error',
                error: 'file-rejected',
                detail: inspected.reason
            }, 422, cors);
        }

        const objectKey = 'intake-files/' + prjRandomHex(16);
        const now = new Date();
        // A public upload is the one place where the bytes are unknown *and*
        // anonymous, so it is the place a virus scan matters most. An infected
        // file is refused at the door rather than stored-and-flagged: there is
        // no owner here to ask, and nothing about the draft needs the bytes.
        const sha256 = await prjSha256Hex(bytes);
        const scanFields = prjScanFields(prjVtConfigured(env)
            ? await prjScanDocument(env, sha256, bytes, 'document', declared)
            : { verdict: 'unavailable', reason: 'no-key' });
        if (scanFields.verdict === 'infected') {
            return prjJson({ status: 'error', error: 'file-rejected', detail: 'malware-detected' }, 422, cors);
        }
        try {
            await env.FILES.put(objectKey, bytes, {
                httpMetadata: { contentType: declared },
                customMetadata: { draftId: draftId, questionKey: questionKey }
            });
        } catch (error) {
            return prjJson({ status: 'error', error: 'file-store-failed' }, 503, cors);
        }
        const stored = await prjDbRun(env,
            'INSERT INTO intake_files (file_id, draft_id, question_key, object_key, media_type, '
            + 'byte_size, status, created_at, delete_after, sha256, scan_status, scan_verdict, scan_note) '
            + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            ['ifile_' + prjRandomHex(6), draftId, questionKey, objectKey, declared, bytes.length,
                'pending', now.toISOString(),
                new Date(now.getTime() + INTAKE_FILE_TTL_DAYS * 86400000).toISOString(),
                sha256, scanFields.status, scanFields.verdict, scanFields.note]);
        if (!stored) {
            try { await env.FILES.delete(objectKey); } catch (error) { /* best effort */ }
            return prjJson({ status: 'error', error: 'file-store-failed' }, 503, cors);
        }

        return prjJson({
            status: 'received',
            reviewedBy: 'staff',
            textAlternative: copy.fileNote || 'وصل المستند. سيراه أحد أعضاء الفريق، ويبقى السؤال مفتوحاً حتى تكتب إجابتك بكلماتك.'
        }, 202, cors);
    }

    // One body of work behind two doors: a JSON reply, and the same reply
    // streamed so the page can show that the model call is still running. The
    // answer is stored by an upsert, so a stream that dies mid-way is safe to
    // repeat: the second write replaces the first instead of duplicating it.
    async function applyAnswer(onStage) {
        if (prjCrossOrigin(request)) return { status: 403, error: 'cross-origin' };
        if (draft.status !== 'open') return { status: 409, error: 'draft-closed' };
        const body = await prjReadJson(request, 4096);
        if (body.error) return { status: 400, error: body.error };
        const questionKey = cleanText(body.payload.questionKey, 40);
        const value = cleanText(body.payload.value, INTAKE_MAX_ANSWER);
        const allowed = intakeQuestions(draft.language, draft.service_key)
            .map(function (q) { return q.key; });
        if (allowed.indexOf(questionKey) === -1) return { status: 422, error: 'unknown-question' };
        if (!value) return { status: 422, error: 'empty-answer' };

        const saved = await intakeSaveAnswer(env, draftId, questionKey, 'client', value);
        if (!saved) return { status: 503, error: 'answer-store-failed' };
        if (onStage) onStage('saved', null);

        const answers = await intakeAnswers(env, draftId);
        // The inference is recomputed from the client's words and replaced, so a
        // stale guess never sits next to a corrected answer.
        const inference = await intakeInferService(env,
            answers.filter(function (a) { return a.source === 'client'; }), draft.service_key);
        if (onStage) onStage('matched', inference);
        if (inference.serviceKey) {
            await intakeSaveAnswer(env, draftId, 'service', 'inferred', inference.serviceKey);
            await prjDbRun(env, 'UPDATE intake_drafts SET service_key = ?, updated_at = ? WHERE draft_id = ?',
                [inference.serviceKey, new Date().toISOString(), draftId]);
        }
        await prjDbRun(env, 'UPDATE intake_drafts SET updated_at = ? WHERE draft_id = ?',
            [new Date().toISOString(), draftId]);

        const fresh = await intakeLoad(env, draftId);
        const all = await intakeAnswers(env, draftId);
        const payload = intakePublicDraft(fresh, all, copy, resolved.fallback, Boolean(env.FILES));
        payload.done = !payload.question;
        return { status: 200, payload: payload };
    }

    if (action === '/answer' && request.method === 'POST') {
        const out = await applyAnswer(null);
        if (out.error) return prjJson({ status: 'error', error: out.error }, out.status, cors);
        return prjJson(out.payload, 200, cors);
    }

    // Server-sent events over the same route. EventSource cannot POST, so the
    // page reads this stream from fetch directly; the stages are real, not a
    // timer - the first one lands after the row is written, the second after the
    // model answers.
    if (action === '/answer/stream' && request.method === 'POST') {
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const encoder = new TextEncoder();
        const stream = new ReadableStream({
            start: async function (controller) {
                const emit = function (event, data) {
                    try {
                        controller.enqueue(encoder.encode(
                            'event: ' + event + '\ndata: ' + JSON.stringify(data) + '\n\n'));
                    } catch (e) { /* the reader is gone */ }
                };
                try {
                    const out = await applyAnswer(function (stage, detail) {
                        emit('stage', {
                            stage: stage,
                            serviceKey: (detail && detail.serviceKey) || null
                        });
                    });
                    if (out.error) emit('error', { error: out.error, status: out.status });
                    else emit('result', out.payload);
                } catch (err) {
                    emit('error', { error: 'stream-failed' });
                } finally {
                    emit('end', { done: true });
                    try { controller.close(); } catch (e) { /* already closed */ }
                }
            }
        });
        return new Response(stream, {
            status: 200,
            headers: Object.assign({}, cors, {
                'Content-Type': 'text/event-stream; charset=utf-8',
                'Cache-Control': 'no-store',
                'X-Accel-Buffering': 'no'
            })
        });
    }

    if (action === '/confirm' && request.method === 'POST') {
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const answers = await intakeAnswers(env, draftId);
        const payload = intakePublicDraft(draft, answers, copy, resolved.fallback, Boolean(env.FILES));
        if (payload.question) {
            return prjJson({
                status: 'error',
                error: 'draft-incomplete',
                question: payload.question
            }, 409, cors);
        }
        const saved = await prjDbRunCount(env,
            "UPDATE intake_drafts SET status = 'confirmed', confirmed_at = ?, updated_at = ? "
            + 'WHERE draft_id = ? AND status = ?',
            [new Date().toISOString(), new Date().toISOString(), draftId, 'open']);
        if (!saved.ok || saved.changes === 0) {
            // The guarded UPDATE matched nothing: the draft was already
            // confirmed, or it closed. A state conflict, not an outage.
            const current = await intakeLoad(env, draftId);
            const error = current && current.status === 'confirmed' ? 'already-confirmed' : 'draft-closed';
            return prjJson({ status: 'error', error: error }, 409, cors);
        }
        const fresh = await intakeLoad(env, draftId);
        const finalPayload = intakePublicDraft(fresh, answers, copy, resolved.fallback, Boolean(env.FILES));
        finalPayload.done = true;
        finalPayload.message = copy.confirmed;
        // Who is told waits on nothing: the client's confirmation is already stored.
        const ping = notifyIntakeConfirmed(env, draftId);
        if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(ping);
        else await ping;
        return prjJson(finalPayload, 200, cors);
    }

    return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
}

const INTAKE_PAGE_HTML = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>S&R CoreSync — مساعد الاستقبال</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:'Segoe UI',Tahoma,sans-serif;background:#06150f;color:#e2e8f0;line-height:1.8}
  .wrap{max-width:720px;margin:0 auto;padding:28px 18px 64px}
  header{border-bottom:1px solid rgba(212,175,55,.25);padding-bottom:14px;margin-bottom:26px}
  h1{font-size:1.2rem;color:#d4af37;margin:0 0 6px}
  .muted{color:#94a3b8;font-size:.82rem}
  .bar{height:4px;background:rgba(255,255,255,.08);border-radius:99px;margin:20px 0 8px;overflow:hidden}
  .bar > i{display:block;height:100%;width:0;background:linear-gradient(135deg,#fce0ad,#d4af37);transition:width .3s}
  .q{font-size:1.05rem;font-weight:600;color:#fff;margin:18px 0 6px}
  .hint{color:#94a3b8;font-size:.82rem;margin-bottom:12px}
  textarea{width:100%;min-height:110px;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:#0b1f17;color:#fff;font:inherit;resize:vertical}
  textarea:focus{outline:2px solid rgba(212,175,55,.45);border-color:transparent}
  button{background:linear-gradient(135deg,#fce0ad,#d4af37);color:#06150f;border:0;border-radius:10px;padding:10px 20px;font-weight:700;cursor:pointer;font:inherit}
  button.secondary{background:rgba(255,255,255,.06);color:#e2e8f0;border:1px solid rgba(255,255,255,.14)}
  button:disabled{opacity:.55;cursor:not-allowed}
  button.busy::after{content:"";display:inline-block;width:.62em;height:.62em;margin-left:.55em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:srspin .7s linear infinite;vertical-align:-.05em}
  @keyframes srspin{to{transform:rotate(360deg)}}
  .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:12px}
  .notice{background:rgba(248,113,113,.12);border:1px solid rgba(248,113,113,.3);color:#fca5a5;padding:10px 12px;border-radius:10px;font-size:.85rem;margin:12px 0}
  .ok{background:rgba(52,211,153,.12);border:1px solid rgba(52,211,153,.3);color:#6ee7b7;padding:10px 12px;border-radius:10px;font-size:.85rem;margin:12px 0}
  .hidden{display:none!important}
  ul.brief{list-style:none;padding:0;margin:10px 0}
  ul.brief li{border:1px solid rgba(212,175,55,.18);border-radius:12px;padding:12px 14px;margin-bottom:10px;background:rgba(255,255,255,.02)}
  ul.brief .k{font-size:.74rem;color:#94a3b8;display:block;margin-bottom:4px}
  ul.brief .v{color:#fff}
  .tag{display:inline-block;font-size:.68rem;padding:2px 8px;border-radius:20px;margin-inline-start:8px}
  .tag.client{background:rgba(52,211,153,.15);color:#34d399}
  .tag.inferred{background:rgba(251,191,36,.15);color:#fbbf24}
  .switch{display:flex;gap:8px;align-items:center;font-size:.8rem;color:#94a3b8;margin-top:10px}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1 id="title">مساعد الاستقبال</h1>
    <div class="muted" id="intro">سؤال واحد في كل مرة.</div>
  </header>

  <div id="notice" class="notice hidden"></div>

  <section id="start" class="hidden">
    <div class="row">
      <button id="startBtn" type="button">ابدأ</button>
      <span class="muted" id="privacy">بلا تسجيل. تُحفظ المسودة في مساحة خاصة على خادمنا، ولا تُبنى عليها أي خطوة قبل أنت تؤكدها.</span>
    </div>
  </section>

  <section id="step" class="hidden">
    <div class="bar"><i id="progress"></i></div>
    <div class="muted" id="counter"></div>
    <div class="q" id="question"></div>
    <div class="hint" id="hint"></div>
    <textarea id="answer" placeholder="اكتب إجابتك هنا..."></textarea>
    <div class="row">
      <button id="sendBtn" type="button">التالي</button>
      <button class="secondary" id="voiceBtn" type="button"
        title="سجّل إجابتك بصوتك، وسيكتبها أحد أعضاء الفريق">🎙 سجّل بصوتك</button>
      <button class="secondary" id="fileBtn" type="button"
        title="PDF أو صورة أو Word أو Excel، حتى 12 ميغابايت">📎 أرفق مستنداً</button>
      <input type="file" id="fileInput" class="hidden" accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.xlsx">
    </div>
    <div class="muted" id="voiceNote" style="margin-top:10px"></div>
    <audio id="voicePreview" controls style="display:none;width:100%;margin-top:8px"></audio>
  </section>

  <section id="review" class="hidden">
    <div class="q" id="reviewTitle"></div>
    <ul class="brief" id="brief"></ul>
    <div class="row">
      <button id="confirmBtn" type="button">أؤكد المسودة</button>
    </div>
  </section>

  <section id="finished" class="hidden">
    <div class="ok" id="finishedMsg"></div>
    <div class="q" id="receiptTitle" style="margin-top:20px"></div>
    <div class="muted" id="receiptStatus" style="margin-top:10px"></div>
    <ul class="brief" id="receipt"></ul>
    <div class="muted" id="keepLink" style="margin-top:14px;word-break:break-all"></div>
  </section>
</div>

<script>
var state = { draftId: null, question: null, copy: null, done: false };

function byId(id) { return document.getElementById(id); }
function show(id) { byId(id).classList.remove('hidden'); }
function hide(id) { byId(id).classList.add('hidden'); }
// Every message a client can read comes from the copy table; the Arabic here is
// only the last resort for a locale that somehow lacks the key.
function msg(key, fallback) {
  var copy = (state && state.copy) || {};
  return copy[key] || fallback;
}

function say(message, ok) {
  var box = byId('notice');
  box.textContent = message || '';
  box.className = message ? (ok ? 'ok' : 'notice') : 'notice hidden';
}
function esc(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
}
async function api(path, options) {
  var opts = options || {};
  var res = await fetch(path, {
    method: opts.method || 'GET',
    headers: Object.assign({ 'Accept': 'application/json' }, opts.headers || {}),
    body: opts.body,
    credentials: 'same-origin'
  });
  var data = null;
  try { data = await res.json(); } catch (e) { data = null; }
  if (!res.ok) {
    var reason = (data && (data.textAlternative || data.detail || data.error)) || ('HTTP ' + res.status);
    throw new Error(reason);
  }
  return data;
}
function render(data) {
  state.draftId = data.draftId;
  state.question = data.question;
  state.copy = data.copy || state.copy;
  var pct = data.total ? Math.round((data.answered / data.total) * 100) : 0;
  byId('progress').style.width = pct + '%';
  // Isolate the run: without it, bidi renders this as "4 / 0" and the progress
  // reads backwards on the only page that shows it.
  byId('counter').textContent = '\u2066' + data.answered + ' / ' + data.total + '\u2069';
  if (data.copy && data.copy.title) {
    byId('title').textContent = data.copy.title;
    document.title = data.copy.title + ' \u2014 S&R CoreSync';
  }
  if (data.copy && data.copy.intro) byId('intro').textContent = data.copy.intro;
  // The words around the question, in the client's language. Before this, a Dutch
  // question sat under an Arabic button.
  var c = data.copy || {};
  if (c.start) byId('startBtn').textContent = c.start;
  if (c.next) byId('sendBtn').textContent = c.next;
  if (c.privacy) byId('privacy').textContent = c.privacy;
  if (c.placeholder) byId('answer').setAttribute('placeholder', c.placeholder);
  if (c.record) byId('voiceBtn').textContent = '\u{1F399} ' + c.record;
  if (c.fileLabel) byId('fileBtn').textContent = '\u{1F4CE} ' + c.fileLabel;

  // Direction follows the language, not the page's default: an Arabic template
  // opened in Dutch must not keep the right-to-left layout.
  var lang = String(data.language || 'ar');
  var rtl = ['ar', 'ckb', 'he', 'fa', 'ur'].indexOf(lang) !== -1
    || ['ar', 'ckb', 'he', 'fa', 'ur'].indexOf(lang.slice(0, 2)) !== -1;
  document.documentElement.lang = lang;
  document.documentElement.dir = rtl ? 'rtl' : 'ltr';

  var canRecord = data.voiceEnabled !== false;
  byId('voiceBtn').style.display = canRecord ? '' : 'none';
  byId('fileBtn').style.display = canRecord ? '' : 'none';
  if (!canRecord) {
    byId('voiceNote').textContent = msg('voiceOff', 'التسجيل الصوتي غير متاح بعد. اكتب إجابتك نصاً.');
  } else if (data.copy && data.copy.voiceNote) {
    byId('voiceNote').textContent = data.copy.voiceNote;
  }

  if (data.question) {
    hide('review');
    hide('finished');
    show('step');
    byId('question').textContent = data.question.text;
    byId('hint').textContent = data.question.hint || '';
    byId('answer').value = '';
    byId('answer').focus();
    return;
  }
  renderReview(data);
}
function renderReview(data) {
  hide('step');
  show('review');
  byId('reviewTitle').textContent = (data.copy && data.copy.done) || 'مسودتك:';
  var list = byId('brief');
  list.innerHTML = '';
  var lines = (data.brief && data.brief.lines) || [];
  lines.forEach(function (line) {
    var li = document.createElement('li');
    var tag = line.source === 'inferred' ? 'inferred' : 'client';
    var tagText = line.source === 'inferred'
      ? ((data.copy && data.copy.inferredLabel) || 'استنتاج')
      : ((data.copy && data.copy.clientLabel) || 'بكلماتك');
    li.innerHTML = '<span class="k">' + esc(line.label) + '</span>'
      + '<span class="v">' + esc(line.value) + '</span>'
      + '<span class="tag ' + tag + '">' + esc(tagText) + '</span>';
    list.appendChild(li);
  });
  if (data.brief && data.brief.confirmed) {
    hide('review');
    show('finished');
    renderReceipt(data);
    return;
  }
  byId('confirmBtn').textContent = (data.copy && data.copy.confirm) || 'أؤكد المسودة';
}
function renderReceipt(data) {
  var copy = (data && data.copy) || {};
  byId('finishedMsg').textContent = copy.confirmed || 'أُكّدت المسودة.';
  byId('receiptStatus').textContent = copy.receiptStatus
    || 'حالة الطلب: قيد المراجعة. لم يبدأ أي عمل بعد.';
  byId('receiptTitle').textContent = copy.receipt || 'هذا ما وصلنا منك.';
  byId('keepLink').textContent = (copy.keepLink || 'احتفظ بهذا الرابط لتعود إلى طلبك.')
    + ' ' + location.href;
  var list = byId('receipt');
  list.innerHTML = '';
  var lines = (data.brief && data.brief.lines) || [];
  lines.forEach(function (line) {
    var li = document.createElement('li');
    var tag = line.source === 'inferred' ? 'inferred' : 'client';
    var tagText = line.source === 'inferred'
      ? (copy.inferredLabel || 'استنتاج')
      : (copy.clientLabel || 'بكلماتك');
    li.innerHTML = '<span class="k">' + esc(line.label) + '</span>'
      + '<span class="v">' + esc(line.value) + '</span>'
      + '<span class="tag ' + tag + '">' + esc(tagText) + '</span>';
    list.appendChild(li);
  });
}
async function start() {
  say('');
  byId('startBtn').disabled = true;
  try {
    var data = await api('/api/intake/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: document.documentElement.lang || 'ar',
        // A card can open the assistant with its own service, so the visitor is
        // not asked to describe a service they already chose.
        serviceKey: (new URLSearchParams(location.search).get('service') || '') || undefined
      })
    });
    hide('start');
    render(data);
  } catch (err) {
    say('تعذر البدء: ' + err.message);
  } finally {
    byId('startBtn').disabled = false;
  }
}
// The answer travels over a request that keeps talking: the server confirms the
// save, then says whether the model found a service, then sends the same payload
// the plain route would. EventSource cannot POST, so the stream is read straight
// from fetch. Any failure returns null and the plain route takes over - the save
// is an upsert, so repeating it cannot duplicate an answer. NL keeps newlines out
// of the page template, where a literal escape would become a real line break.
var NL = String.fromCharCode(10);
async function sendStreamed(value) {
  var res;
  try {
    res = await fetch('/api/intake/' + state.draftId + '/answer/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'text/event-stream' },
      body: JSON.stringify({ questionKey: state.question.key, value: value }),
      credentials: 'same-origin'
    });
  } catch (err) {
    return null;
  }
  if (!res.ok || !res.body) return null;
  if ((res.headers.get('Content-Type') || '').indexOf('text/event-stream') !== 0) return null;
  var reader = res.body.getReader();
  var decoder = new TextDecoder();
  var buffer = '';
  var result = null;
  while (true) {
    var chunk = await reader.read();
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });
    var blocks = buffer.split(NL + NL);
    buffer = blocks.pop();
    for (var i = 0; i < blocks.length; i++) {
      var event = 'message';
      var payload = '';
      var lines = blocks[i].split(NL);
      for (var j = 0; j < lines.length; j++) {
        if (lines[j].indexOf('event:') === 0) event = lines[j].slice(6).trim();
        else if (lines[j].indexOf('data:') === 0) payload += lines[j].slice(5).trim();
      }
      if (!payload) continue;
      var parsed = JSON.parse(payload);
      if (event === 'result') result = parsed;
      else if (event === 'error') return null;
    }
  }
  return result;
}
async function send() {
  var value = byId('answer').value.trim();
  if (!value) { say(msg('answerFirst', 'اكتب إجابة أولاً.')); return; }
  byId('sendBtn').disabled = true;
  byId('sendBtn').classList.add('busy');
  say('');
  try {
    var data = await sendStreamed(value);
    if (!data) {
      data = await api('/api/intake/' + state.draftId + '/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionKey: state.question.key, value: value })
      });
    }
    render(data);
  } catch (err) {
    say('تعذر الحفظ: ' + err.message);
  } finally {
    byId('sendBtn').classList.remove('busy');
    byId('sendBtn').disabled = false;
  }
}
async function confirmDraft() {
  byId('confirmBtn').disabled = true;
  say('');
  try {
    var data = await api('/api/intake/' + state.draftId + '/confirm', { method: 'POST' });
    say('');
    renderReview(data);
    hide('review');
    show('finished');
    renderReceipt(data);
  } catch (err) {
    say('تعذر التأكيد: ' + err.message);
  } finally {
    byId('confirmBtn').disabled = false;
  }
}
byId('startBtn').addEventListener('click', start);
byId('sendBtn').addEventListener('click', send);
byId('confirmBtn').addEventListener('click', confirmDraft);
// Recording: the clip is a convenience, never the only way in. If there is no
// microphone, no permission, or no recorder, the text box is still right there.
var recorder = null;
var chunks = [];
var recTimer = null;
byId('voiceBtn').addEventListener('click', async function () {
  var button = byId('voiceBtn');
  if (recorder && recorder.state === 'recording') {
    recorder.stop();
    return;
  }
  if (!state.question) { say(msg('answerFirst', 'أجب عن السؤال الحالي أولاً.')); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) {
    say(msg('noMic', 'متصفحك لا يدعم التسجيل. اكتب إجابتك نصاً، وسنقرأها.'));
    return;
  }
  var stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    say(msg('noMic', 'لم نصل إلى الميكروفون. اكتب إجابتك نصاً، والنتيجة نفسها.'));
    return;
  }
  var type = ['audio/webm', 'audio/ogg', 'audio/mp4'].filter(function (t) {
    return window.MediaRecorder.isTypeSupported && window.MediaRecorder.isTypeSupported(t);
  })[0];
  if (!type) {
    stream.getTracks().forEach(function (t) { t.stop(); });
    say(msg('noMic', 'صيغة التسجيل غير مدعومة هنا. اكتب إجابتك نصاً.'));
    return;
  }
  chunks = [];
  recorder = new MediaRecorder(stream, { mimeType: type });
  recorder.ondataavailable = function (event) { if (event.data && event.data.size) chunks.push(event.data); };
  recorder.onstop = async function () {
    clearInterval(recTimer);
    stream.getTracks().forEach(function (t) { t.stop(); });
    button.disabled = true;
    button.textContent = msg('sending', 'جارٍ الإرسال...');
    try {
      var blob = new Blob(chunks, { type: type });

      // Play it back locally, before anything is sent: if the microphone was muted
      // or the wrong input was chosen, this is where it shows, not at our end.
      var preview = byId('voicePreview');
      preview.src = URL.createObjectURL(blob);
      preview.style.display = '';
      preview.play().catch(function () { /* autoplay may be blocked; the control is there */ });
      await api('/api/intake/' + state.draftId + '/voice?question=' + encodeURIComponent(state.question.key), {
        method: 'POST',
        headers: { 'Content-Type': type },
        body: blob
      });
      say(msg('voiceReceived', 'وصل التسجيل. سيكتبه أحد أعضاء الفريق، وستراه هنا لتصححه.'));
    } catch (err) {
      say(msg('sendFailed', 'تعذر الإرسال. اكتب إجابتك نصاً.') + ' ' + (err && err.message ? err.message : ''));
    } finally {
      button.disabled = false;
      button.textContent = '\u{1F399} ' + msg('record', 'سجّل بصوتك');
      recorder = null;
    }
  };
  recorder.start();
  button.textContent = '\u{23F9} ' + msg('stop', 'أوقف التسجيل');

  // A number that moves is the only honest way to show that sound is being
  // captured; without it a quiet room looks exactly like a broken microphone.
  var startedAt = Date.now();
  clearInterval(recTimer);
  recTimer = setInterval(function () {
    var seconds = Math.floor((Date.now() - startedAt) / 1000);
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    say(msg('recording', 'جارٍ التسجيل… أوقف عند الانتهاء.')
      + '  ' + two(Math.floor(seconds / 60)) + ':' + two(seconds % 60));
  }, 250);
  say(msg('recording', 'جارٍ التسجيل… أوقف عند الانتهاء.') + '  00:00');
});
byId('fileBtn').addEventListener('click', function () {
  if (!state.question) { say(msg('answerFirst', 'أجب عن السؤال الحالي أولاً.')); return; }
  byId('fileInput').click();
});
byId('fileInput').addEventListener('change', async function (event) {
  var file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;
  var button = byId('fileBtn');
  var label = button.textContent;
  if (file.size > 12 * 1024 * 1024) {
    say(msg('fileTooLarge', 'المستند أكبر من 12 ميغابايت. صوّر الصفحة المهمة وحدها، أو اضغط الملف قبل إرساله.'));
    return;
  }
  button.disabled = true;
  button.textContent = 'جارٍ الإرسال...';
  try {
    var note = state.copy && state.copy.fileNote;
    await api('/api/intake/' + state.draftId + '/file?question=' + encodeURIComponent(state.question.key), {
      method: 'POST',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file
    });
    say((note || 'وصل المستند.') + ' ' + file.name);
  } catch (err) {
    say(msg('sendFailed', 'تعذر الإرسال. اكتب إجابتك نصاً.') + ' ' + (err && err.message ? err.message : ''));
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
});
// ?lang decides the page's language and direction before anything is clicked,
// then the same value is sent with the start request.
var RTL_LANGS = ['ar', 'ckb', 'he', 'fa', 'ur'];
// ?lang wins (a link can name a language), then the browser's own preference, then
// Arabic. The page template's lang attribute is Arabic and must not be the source:
// that is what made every link open in Arabic.
var askedLang = (new URLSearchParams(location.search).get('lang')
  || navigator.language || 'ar').toLowerCase();
document.documentElement.lang = askedLang;
document.documentElement.dir = (RTL_LANGS.indexOf(askedLang) !== -1
  || RTL_LANGS.indexOf(askedLang.slice(0, 2)) !== -1) ? 'rtl' : 'ltr';

async function loadPageCopy() {
  try {
    var data = await api('/api/intake/copy?language=' + encodeURIComponent(askedLang));
    var c = (data && data.copy) || {};
    state.copy = c;
    if (c.title) {
      byId('title').textContent = c.title;
      document.title = c.title + ' \u2014 S&R CoreSync';
    }
    if (c.intro) byId('intro').textContent = c.intro;
    if (c.start) byId('startBtn').textContent = c.start;
    if (c.privacy) byId('privacy').textContent = c.privacy;
    if (c.placeholder) byId('answer').setAttribute('placeholder', c.placeholder);
    if (c.next) byId('sendBtn').textContent = c.next;
    if (c.record) byId('voiceBtn').textContent = '\u{1F399} ' + c.record;
    if (c.fileLabel) byId('fileBtn').textContent = '\u{1F4CE} ' + c.fileLabel;
  } catch (err) { /* the Arabic defaults are still readable */ }
}

loadPageCopy();
show('start');
</script>
</body>
</html>`;

const PRJ_DROP_HTML = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>S&R CoreSync — ملف العميل، الخطة، والسعر</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', system-ui, sans-serif; background: #06150f; color: #e2e8f0; margin: 0; padding: 24px; }
  .container { max-width: 940px; margin: 0 auto; }
  header { border-bottom: 1px solid rgba(212,175,55,0.3); padding-bottom: 16px; margin-bottom: 22px; display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
  .bar { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; border-bottom: 1px solid rgba(212,175,55,0.18); padding-bottom: 14px; margin-bottom: 20px; }
  .bar-brand { color: #d4af37; font-size: .95rem; letter-spacing: .4px; }
  .bar-brand small { display: block; color: #64748b; font-size: .66rem; letter-spacing: 3px; margin-top: 2px; }
  .bar-nav { display: flex; gap: 4px; flex-wrap: wrap; flex: 1 1 auto; }
  .bar-nav a { padding: 7px 12px; border-radius: 9px; color: #cbd5e1; text-decoration: none; font-size: .84rem; white-space: nowrap; }
  .bar-nav a:hover { background: rgba(255,255,255,.04); }
  .bar-nav a.active { background: rgba(212,175,55,.12); color: #f3dfba; }
  .bar-who { display: flex; gap: 10px; align-items: center; font-size: .78rem; color: #94a3b8; }
  .bar-who a { color: #d4af37; text-decoration: none; }
  .bar-who span { white-space: nowrap; }
  h1 { color: #d4af37; font-size: 1.25rem; margin: 0; }
  .card { background: rgba(255,255,255,0.03); border: 1px solid rgba(212,175,55,0.2); border-radius: 16px; padding: 20px; margin-bottom: 18px; }
  .card h2 { font-size: 0.95rem; color: #fff; margin: 0 0 14px; }
  .drop { border: 2px dashed rgba(212,175,55,0.45); border-radius: 14px; padding: 30px 18px; text-align: center; cursor: pointer; transition: background .15s, border-color .15s; }
  .drop:hover, .drop.over { background: rgba(212,175,55,0.08); border-color: #d4af37; }
  .drop strong { display: block; font-size: 1rem; margin-bottom: 6px; }
  .drop span { color: #94a3b8; font-size: 0.82rem; }
  .row { display: flex; gap: 12px; margin-top: 14px; flex-wrap: wrap; }
  .row > * { flex: 1 1 240px; }
  input[type=text] { background: rgba(0,0,0,0.35); color: #e2e8f0; border: 1px solid rgba(255,255,255,0.14); border-radius: 10px; padding: 11px 12px; font-size: 0.92rem; font-family: inherit; width: 100%; }
  .btn { background: linear-gradient(135deg, #fce0ad, #d4af37); color: #06150f; border: none; padding: 11px 18px; border-radius: 10px; font-weight: 700; cursor: pointer; font-size: 0.92rem; font-family: inherit; }
  .btn.ghost { background: transparent; color: #d4af37; border: 1px solid rgba(212,175,55,0.45); }
  .btn[disabled] { opacity: .55; cursor: progress; }
  .link { color: #d4af37; text-decoration: none; font-size: 0.85rem; }
  .steps { margin-top: 14px; font-size: 0.85rem; color: #94a3b8; line-height: 1.9; }
  .steps b { color: #fce0ad; font-weight: 600; }
  .err { color: #f87171; }
  .ok { color: #34d399; }
  .files { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
  .file { display: flex; align-items: center; gap: 10px; background: rgba(0,0,0,0.25); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; padding: 9px 12px; font-size: 0.86rem; }
  .file b { font-weight: 600; }
  .file .size { color: #94a3b8; font-size: 0.78rem; margin-inline-start: auto; }
  .file button { background: none; border: none; color: #f87171; cursor: pointer; font-size: 1rem; font-family: inherit; }
  table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
  th, td { text-align: right; padding: 9px 6px; border-bottom: 1px solid rgba(255,255,255,0.07); vertical-align: top; }
  th { color: #94a3b8; font-weight: 600; font-size: 0.72rem; }
  .points { display: flex; flex-direction: column; gap: 8px; }
  .point { display: flex; gap: 10px; align-items: flex-start; background: rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.07); border-radius: 10px; padding: 10px 12px; font-size: 0.88rem; }
  .point input { margin-top: 4px; accent-color: #d4af37; width: 16px; height: 16px; }
  .point .quote { color: #94a3b8; font-size: 0.78rem; display: block; margin-top: 4px; }
  .point .tag { font-size: 0.7rem; color: #06150f; background: #d4af37; border-radius: 8px; padding: 1px 7px; margin-inline-start: 6px; }
  .totals { margin-top: 14px; font-size: 0.95rem; line-height: 2; }
  .totals div { display: flex; justify-content: space-between; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 4px; margin-top: 4px; }
  .totals div.big { font-size: 1.15rem; color: #fce0ad; font-weight: 700; }
  ul { margin: 6px 0 0; padding-inline-start: 20px; line-height: 1.9; font-size: 0.88rem; }
  .muted { color: #94a3b8; font-size: 0.8rem; }
  .hidden { display: none; }
  .share { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
  .share input { flex: 1 1 320px; direction: ltr; }
</style>
</head>
<body>
<div class="container">
  <div class="bar">
    <div class="bar-brand">S&amp;R CoreSync<small>مساحة العمل</small></div>
    <nav class="bar-nav"><!--nav--></nav>
    <div class="bar-who"><!--who--></div>
  </div>
  <header>
    <h1>ملف العميل ← الخطة والسعر</h1>
    <a class="link" href="/clients">كل العملاء ←</a>
  </header>

  <div class="card">
    <h2>١. العميل</h2>
    <input type="text" id="client" placeholder="اسم الشركة — مثال: Yan Transport">
    <div class="muted" style="margin-top:8px">كل ما ترفعه لهذا الاسم يُجمع في ملف واحد، والنقاط تُضاف إلى خطته لا تُستبدل.</div>
    <label class="muted" for="quoteLang" style="display:flex;gap:8px;align-items:center;margin-top:12px;font-size:13px">
      لغة عرض السعر:
      <select id="quoteLang" style="width:auto;padding:6px 10px;border-radius:8px">
        <option value="nl">Nederlands</option>
        <option value="en">English</option>
        <option value="ar">العربية</option>
      </select>
    </label>
  </div>

  <div class="card">
    <h2>٢. الملفات — أضف ما وصلك، واحداً أو عدة</h2>
    <div class="drop" id="drop">
      <strong>أفلت ملفات العميل هنا</strong>
      <span>أو اضغط للاختيار — Word (.docx) · PDF · Excel (.xlsx) · نص · صورة من الجوال</span>
    </div>
    <input type="file" id="file" class="hidden" multiple
      accept=".docx,.pdf,.xlsx,.txt,.md,.csv,.json,application/pdf,text/plain,image/*,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet">
    <div class="files" id="files"></div>
    <div class="row">
      <button class="btn" id="go" type="button">حلّل واعطني الخطة</button>
    </div>
    <div class="steps" id="steps"></div>
    <div class="muted" style="margin-top:10px">الصوت والفيديو: من لوحة المراجعة داخل الجلسة «فرّغ آلياً» — التسجيل يحتاج إقرار العميل أولاً.</div>
  </div>

  <div class="card hidden" id="result">
    <h2 id="resultTitle">٣. الخطة</h2>
    <div id="summary" style="line-height:1.9;font-size:0.9rem"></div>
    <div id="spread" class="muted" style="margin-top:8px"></div>

    <h2 style="margin-top:20px">النقاط — أزل ما لا تريده، السعر يتغيّر معك</h2>
    <div class="points" id="points"></div>
    <div class="row" style="margin-top:10px">
      <select id="addCode" style="flex:2 1 300px"><option value="">— أضف بنداً من قائمة الأسعار —</option></select>
      <input id="addQty" type="number" min="1" max="12" value="1" style="width:84px">
      <button class="btn ghost" id="addBtn" type="button">أضف</button>
    </div>
    <div class="muted" style="margin-top:4px">لطلب قاله العميل في الاجتماع ولم يُكتب في الملف — كالموقع أو الهوية.</div>

    <h2 style="margin-top:22px">البنود في العرض</h2>
    <table>
      <thead><tr><th>البند</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead>
      <tbody id="lines"></tbody>
    </table>
    <div class="totals" id="totals"></div>

    <h2 id="notesTitle" class="hidden" style="margin-top:22px">نقاط بلا بند في قائمة الأسعار</h2>
    <ul id="gaps"></ul>

    <div class="row">
      <button class="btn" id="approve" type="button">اعتمد الخطة وأرسلها</button>
      <button class="btn ghost" id="again" type="button">أعد التحليل</button>
    </div>
    <div class="share hidden" id="shareBox">
      <input type="text" id="shareUrl" readonly>
      <button class="btn ghost" id="copyBtn" type="button">انسخ الرابط</button>
      <a class="btn ghost" id="waBtn" target="_blank" rel="noopener noreferrer" style="text-decoration:none;text-align:center;padding:11px 18px">واتساب</a>
    </div>
    <p class="muted" id="foot"></p>
  </div>
</div>
<script>
(function () {
  var SERVICE_NAMES = {
    'cloud-software': 'البرمجيات السحابية المخصصة',
    'mobile-web': 'تطبيقات الجوال والويب',
    'enterprise': 'أنظمة المؤسسات والربط المالي',
    'automation-ai': 'أتمتة العمليات والذكاء الاصطناعي',
    'finance-governance': 'استشارات مالية وحوكمة رقمية',
    'cloud-security': 'البنية السحابية والأمن السيبراني',
    'identity': 'الهوية البصرية',
    'web-design': 'تصميم المواقع وتحسينها',
    'ecommerce': 'متجر إلكتروني'
  };
  var WA = '31618111116';
  var picked = [];
  var state = { projectId: null, sessionId: null, draftId: null, master: [], excluded: {}, summary: '',
    uploaded: {}, hasText: false, locked: false };

  var drop = document.getElementById('drop');
  var input = document.getElementById('file');
  var go = document.getElementById('go');
  var steps = document.getElementById('steps');
  var result = document.getElementById('result');

  // A copy opened from disk has no server behind it. Rather than let the button
  // fail with "Failed to fetch", say what this file is and where the real page is.
  var PAGE_URL = 'https://sr-lead-capture.sr-coresync.workers.dev/admin/drop';
  var onDisk = location.protocol !== 'http:' && location.protocol !== 'https:';
  if (onDisk) {
    var notice = document.createElement('div');
    notice.style.cssText = 'background:rgba(248,113,113,.12);border:1px solid rgba(248,113,113,.4);'
      + 'border-radius:12px;padding:14px 16px;margin-bottom:18px;font-size:.85rem;line-height:1.9';
    notice.innerHTML = '<b>هذه نسخة معاينة من القرص، لا تتصل بالخادم.</b><br>'
      + 'الصفحة الحقيقية: <span dir="ltr" style="color:#fce0ad">' + PAGE_URL + '</span>';
    document.querySelector('.container').insertBefore(notice, document.querySelector('.container').firstChild);
    go.disabled = true;
  }

  function el(id) { return document.getElementById(id); }
  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }  function money(cents) {
    return '€ ' + (Number(cents || 0) / 100).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function say(html) { steps.innerHTML = html; }
  function kb(bytes) { return Math.max(1, Math.round(bytes / 1024)) + ' كيلوبايت'; }

  function paintFiles() {
    var box = el('files');
    box.innerHTML = '';
    picked.forEach(function (item, index) {
      var row = document.createElement('div');
      row.className = 'file';
      row.innerHTML = '<b>' + esc(item.name) + '</b><span class="size">' + kb(item.size) + '</span>';
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '×';
      remove.title = 'إزالة';
      remove.addEventListener('click', function () {
        picked.splice(index, 1);
        paintFiles();
      });
      row.appendChild(remove);
      box.appendChild(row);
    });
  }

  function addFiles(list) {
    for (var i = 0; i < list.length; i++) {
      var file = list[i];
      var duplicate = picked.some(function (item) {
        return item.name === file.name && item.size === file.size;
      });
      if (!duplicate) picked.push(file);
    }
    paintFiles();
    if (!el('client').value && picked.length) {
      var base = picked[0].name;
      var dot = base.lastIndexOf('.');
      if (dot > 0) base = base.slice(0, dot);
      el('client').value = base.replace(/[_-]+/g, ' ').slice(0, 60);
    }
  }

  drop.addEventListener('click', function () { input.click(); });
  drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
  drop.addEventListener('drop', function (e) {
    e.preventDefault(); drop.classList.remove('over');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  });
  input.addEventListener('change', function () {
    if (input.files && input.files.length) addFiles(input.files);
    input.value = '';
  });

  function post(url, body) {
    return fetch(url, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        if (!res.ok) {
          var detail = (data && (data.detail || data.error)) || ('HTTP ' + res.status);
          throw new Error(detail);
        }
        return data;
      });
    });
  }

  function spreadOf(list) {
    var tally = {};
    list.forEach(function (item) {
      if (!SERVICE_NAMES[item.serviceKey]) return;
      tally[item.serviceKey] = (tally[item.serviceKey] || 0) + 1;
    });
    return Object.keys(tally).map(function (key) {
      return SERVICE_NAMES[key] + ' (' + tally[key] + ')';
    }).join(' · ');
  }

  function selectedRequirements() {
    return state.master.filter(function (item) { return !state.excluded[item.need]; })
      .map(function (item) {
        return { quote: item.quote, need: item.need, serviceKey: item.serviceKey,
          code: item.code, qty: item.qty, note: item.note };
      });
  }

  function renderPoints() {
    var box = el('points');
    box.innerHTML = '';
    state.master.forEach(function (item) {
      var row = document.createElement('label');
      row.className = 'point';
      var box2 = document.createElement('input');
      box2.type = 'checkbox';
      box2.checked = !state.excluded[item.need];
      box2.addEventListener('change', function () {
        if (state.locked) {
          box2.checked = !box2.checked;
          say('الخطة معتمدة — أعد التحليل لتصدر نسخة جديدة قابلة للتعديل.');
          return;
        }
        if (box2.checked) delete state.excluded[item.need];
        else state.excluded[item.need] = true;
        savePlan();
      });
      var text = document.createElement('div');
      text.innerHTML = esc(item.need)
        + (item.serviceKey && SERVICE_NAMES[item.serviceKey] ? '<span class="tag">' + esc(SERVICE_NAMES[item.serviceKey]) + '</span>' : '')
        + (item.auto ? '<span class="muted"> — من نص الملف</span>' : '')
        + (item.carried ? '<span class="muted"> — من ملف سابق</span>' : '')
        + (item.estimated ? '<span class="tag" style="background:#f87171;color:#1a0505">تقديري</span>' : '')
        + (item.quote ? '<span class="quote">«' + esc(item.quote) + '»</span>' : '');
      row.appendChild(box2);
      row.appendChild(text);
      box.appendChild(row);
    });
  }

  var BOOK = null;
  function loadBook() {
    if (BOOK) return Promise.resolve(BOOK);
    return fetch('/api/admin/pricebook', { credentials: 'same-origin' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        BOOK = (data && data.items) || [];
        var sel = el('addCode');
        var groups = {};
        BOOK.forEach(function (item) {
          var name = SERVICE_NAMES[item.service_key] || item.service_key || 'أخرى';
          if (!groups[name]) {
            groups[name] = document.createElement('optgroup');
            groups[name].label = name;
            sel.appendChild(groups[name]);
          }
          var option = document.createElement('option');
          option.value = item.code;
          option.textContent = item.label_ar + ' — ' + money(item.amount_cents);
          groups[name].appendChild(option);
        });
        return BOOK;
      })
      .catch(function () { return []; });
  }

  function addFromBook() {
    if (state.locked) { say('الخطة معتمدة — أعد التحليل لتصدر نسخة جديدة قابلة للتعديل.'); return; }
    var code = el('addCode').value;
    if (!code) { say('<span class="err">اختر بنداً أولاً.</span>'); return; }
    var item = (BOOK || []).filter(function (row) { return row.code === code; })[0];
    if (!item) return;
    var qty = Math.max(1, Math.min(12, Number(el('addQty').value) || 1));
    state.master.push({
      quote: 'أُضيف يدوياً من قائمة الأسعار',
      need: item.label_ar,
      serviceKey: item.service_key,
      code: item.code,
      qty: qty,
      manual: true
    });
    el('addQty').value = '1';
    el('addCode').value = '';
    renderPoints();
    savePlan();
  }

  function renderPlan(data, fresh) {
    if (fresh) {
      state.master = data.requirements || [];
      state.excluded = {};
    }
    state.summary = data.summary || state.summary;
    el('summary').textContent = state.summary || '—';
    var tbody = el('lines');
    tbody.innerHTML = '';
    (data.lines || []).forEach(function (line) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + esc(line.labelAr || line.labelEn || line.code)
          + (line.estimated ? ' <span class="muted">(تقديري)</span>' : '')
          + (line.marketLowCents && line.marketHighCents
            ? '<div class="muted" style="font-size:12px;margin-top:3px">السوق: '
              + money(line.marketLowCents) + ' – ' + money(line.marketHighCents) + '</div>'
            : '') + '</td>'
        + '<td>' + esc(line.qty) + (line.unit ? ' <span class="muted">' + esc(line.unit) + '</span>' : '') + '</td>'
        + '<td>' + (line.needsPrice ? '<span class="muted">بحاجة لتسعير</span>' : money(line.amountCents)) + '</td>'
        + '<td>' + (line.needsPrice ? '—' : money(line.lineTotalCents)) + '</td>';
      tbody.appendChild(tr);
    });
    if (!(data.lines || []).length) {
      tbody.innerHTML = '<tr><td colspan="4" class="muted">لا بنود مسعّرة بعد — راجع النقاط أدناه.</td></tr>';
    }
    var market = data.market;
    var bandLine = '';
    if (market && market.lineCount) {
      bandLine = '<div class="muted" style="margin-top:8px">نطاق السوق لهذه البنود: '
        + money(market.lowCents) + ' – ' + money(market.highCents)
        + ' · سعرنا تحت وسيط السوق في ' + market.belowMedian + ' من ' + market.lineCount + ' بنداً'
        + (market.savingCents
          ? ' · أقل من سقف السوق بـ ' + money(market.savingCents)
          : '') + '</div>';
    }
    el('totals').innerHTML =
      '<div><span>المجموع قبل الضريبة</span><span>' + money(data.subtotalCents) + '</span></div>'
      + '<div><span>ضريبة القيمة المضافة (' + (data.vatRateBp / 100).toFixed(0) + '%)</span><span>'
      + money(data.vatCents) + '</span></div>'
      + '<div class="big"><span>الإجمالي</span><span>' + money(data.totalCents) + '</span></div>'
      + bandLine;
    var gaps = el('gaps');
    gaps.innerHTML = '';
    var list = (data.gaps || []);
    list.forEach(function (gap) {
      var li = document.createElement('li'); li.textContent = gap; gaps.appendChild(li);
    });
    el('notesTitle').classList.toggle('hidden', !list.length);
    if (data.cached) {
      say('<span class="ok">نفس الملف ونفس الأسعار — هذه خطتك السابقة كما هي. '
        + 'لتغييرها اضغط «أعد التحليل».</span>');
    }
    el('spread').textContent = spreadOf(selectedRequirements()) || '';
    renderPoints();
    result.classList.remove('hidden');
  }

  var saveTimer = null;
  function savePlan() {
    if (!state.draftId) return;
    if (saveTimer) clearTimeout(saveTimer);
    say('<b>يُحسب</b> من قائمة الأسعار…');
    saveTimer = setTimeout(function () {
      post('/api/admin/proformas/' + encodeURIComponent(state.draftId) + '/revise',
        { requirements: selectedRequirements(), summary: state.summary })
        .then(function (data) {
          renderPlan(data, false);
          say('<span class="ok">حُدّثت الخطة.</span>');
        })
        .catch(function (error) {
          say('<span class="err">تعذر تحديث الخطة: ' + esc(error.message) + '</span>');
        });
    }, 250);
  }

  async function run() {
    if (!picked.length) { say('<span class="err">أضف ملفاً أولاً.</span>'); return; }
    var client = (el('client').value || '').trim();
    if (!client) { say('<span class="err">اكتب اسم العميل أولاً.</span>'); return; }
    var tooBig = picked.filter(function (item) { return item.size > 8 * 1024 * 1024; });
    if (tooBig.length) {
      say('<span class="err">هذه الملفات أكبر من 8 ميغابايت: ' + esc(tooBig.map(function (i) { return i.name; }).join('، ')) + '</span>');
      return;
    }
    go.disabled = true;
    result.classList.add('hidden');
    el('shareBox').classList.add('hidden');
    var started = Date.now();
    try {
      say('<b>١/٤</b> ملف العميل…');
      var project = await post('/api/admin/projects', { clientName: client, serviceKey: 'cloud-software' });
      state.projectId = project.projectId;
      say('<b>١/٤</b> ملف العميل… <span class="ok">' + (project.reused ? 'موجود، تُضاف إليه' : 'أُنشئ') + '</span>');
      if (!state.sessionId) {
        var session = await post('/api/admin/projects/' + encodeURIComponent(state.projectId) + '/sessions', {
          title: client, provider: 'in-person', scheduledAt: new Date().toISOString()
        });
        state.sessionId = session.sessionId;
      }
      for (var i = 0; i < picked.length; i++) {
        var file = picked[i];
        var key = file.name + ':' + file.size;
        if (state.uploaded[key]) continue;
        say('<b>٢/٤</b> قراءة الملفات… (' + (i + 1) + '/' + picked.length + ') ' + esc(file.name));
        var url = '/api/admin/projects/' + encodeURIComponent(state.projectId)
          + '/sessions/' + encodeURIComponent(state.sessionId) + '/document'
          + (state.hasText ? '?append=1' : '');
        var up = await fetch(url, {
          method: 'POST', credentials: 'same-origin',
          headers: {
            'Content-Type': file.type || 'application/octet-stream',
            'X-File-Name': encodeURIComponent(file.name)
          },
          body: file
        });
        var upData = await up.json().catch(function () { return null; });
        if (!up.ok) throw new Error((upData && (upData.detail || upData.error)) || ('HTTP ' + up.status) + ' — ' + file.name);
        state.uploaded[key] = true;
        state.hasText = true;
      }
      say('<b>٣/٤</b> قراءة الملفات… <span class="ok">تم</span><br><b>٤/٤</b> التحليل على كل الخدمات… قد يستغرق دقيقة.');
      var analysis = await post('/api/admin/projects/' + encodeURIComponent(state.projectId)
        + '/sessions/' + encodeURIComponent(state.sessionId) + '/analyze', {});
      state.draftId = analysis.draftId;
      renderPlan(analysis, true);
      picked = [];
      paintFiles();
      var seconds = Math.round((Date.now() - started) / 1000);
      say('<span class="ok">الخطة جاهزة</span> في ' + seconds + ' ثانية'
        + (analysis.cached ? ' — نفس الملف ونفس الأسعار، فهذه خطتك السابقة كما هي' : '')
        + (analysis.carried ? ' — أُضيفت ' + analysis.carried + ' نقطة من ملف سابق' : '')
        + '. أزل ما لا تريده ثم اعتمدها.');
      el('resultTitle').textContent = '٣. خطة ' + client;
      el('foot').textContent = 'مسودة ' + analysis.draftId + ' · ' + (analysis.analyzedChars || 0)
        + ' حرفاً من ' + (analysis.sourceChars || 0) + ' · النموذج ' + (analysis.model || '');
      result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      var message = error && error.message ? error.message : 'خطأ غير معروف';
      if (message === 'Failed to fetch' || message === 'Load failed' || message === 'NetworkError when attempting to fetch resource.') {
        message = 'تعذّر الوصول إلى الخادم. افتح الصفحة من رابطها الرسمي لا من نسخة على القرص، ثم أعد المحاولة.';
      }
      say('<span class="err">توقف: ' + esc(message) + '</span>'
        + '<br><span class="muted">الملفات محفوظة عند الخادم؛ اضغط «حلّل واعطني الخطة» مرة أخرى، '
        + 'أو «أعد التحليل» لقراءة النص من جديد.</span>');
    }
    go.disabled = false;
  }

  async function approveAndShare() {
    if (!state.draftId) return;
    var button = el('approve');
    button.disabled = true;
    try {
      say('<b>الاعتماد…</b>');
      await post('/api/admin/proformas/' + encodeURIComponent(state.draftId) + '/review', {});
      await post('/api/admin/proformas/' + encodeURIComponent(state.draftId) + '/approve', { ackCoverage: true });
      var shared = await post('/api/admin/proformas/' + encodeURIComponent(state.draftId) + '/share', {});
      var lang = el('quoteLang') ? el('quoteLang').value : '';
      var link = location.origin + shared.url + (lang ? '?lang=' + encodeURIComponent(lang) : '');
      el('shareUrl').value = link;
      el('shareBox').classList.remove('hidden');
      el('waBtn').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent('خطة ' + (el('client').value || '') + ': ' + link);
      el('steps').innerHTML = '<span class="ok">اعتُمدت الخطة. الرابط صالح 14 يوماً ويمكن إلغاؤه.</span>';
      state.locked = true;
    } catch (error) {
      say('<span class="err">تعذر الاعتماد: ' + esc(error.message) + '</span>');
    }
    button.disabled = false;
  }

  el('copyBtn').addEventListener('click', function () {
    var field = el('shareUrl');
    field.select();
    try { document.execCommand('copy'); } catch (error) { /* the field is selectable anyway */ }
    el('copyBtn').textContent = 'نُسخ';
  });

  el('again').addEventListener('click', async function () {
    if (!state.projectId || !state.sessionId) return;
    var button = el('again');
    button.disabled = true;
    say('<b>إعادة التحليل…</b>');
    try {
      var analysis = await post('/api/admin/projects/' + encodeURIComponent(state.projectId)
        + '/sessions/' + encodeURIComponent(state.sessionId) + '/analyze?fresh=1', {});
      state.draftId = analysis.draftId;
      state.locked = false;
      el('shareBox').classList.add('hidden');
      renderPlan(analysis, true);
      say('<span class="ok">خطة جديدة جاهزة</span> على الأسعار الحالية.');
    } catch (error) {
      say('<span class="err">تعذر التحليل: ' + esc(error.message) + '</span>');
    }
    button.disabled = false;
  });
  go.addEventListener('click', run);
  el('approve').addEventListener('click', approveAndShare);
  el('addBtn').addEventListener('click', addFromBook);
  loadBook();
})();
</script>
</body>
</html>`;


const ADMIN_PANEL_HTML = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>S&R CoreSync — لوحة المراجعة</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', system-ui, sans-serif; background: #06150f; color: #e2e8f0; margin: 0; padding: 24px; }
  .container { max-width: 1200px; margin: 0 auto; }
  header { border-bottom: 1px solid rgba(212,175,55,0.3); padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
  h1 { color: #d4af37; font-size: 1.4rem; margin: 0; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
  @media (max-width: 860px) { .grid { grid-template-columns: 1fr; } body { padding: 12px; } }
  .card { background: rgba(255,255,255,0.03); border: 1px solid rgba(212,175,55,0.2); border-radius: 16px; padding: 20px; }
  .card h2 { font-size: 1rem; color: #fff; margin: 0 0 16px; }
  table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
  th, td { text-align: right; padding: 10px 8px; border-bottom: 1px solid rgba(255,255,255,0.06); }
  th { color: #94a3b8; font-weight: 600; font-size: 0.72rem; }
  .empty { color: #94a3b8; text-align: center; padding: 28px; }
  .btn { background: linear-gradient(135deg, #fce0ad, #d4af37); color: #06150f; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 0.85rem; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 0.75rem; font-weight: 700; }
  .granted { background: rgba(52,211,153,0.15); color: #34d399; }
  .denied { background: rgba(248,113,113,0.15); color: #f87171; }
  .loading { color: #94a3b8; font-style: italic; }
  .error { color: #f87171; background: rgba(248,113,113,0.1); padding: 12px; border-radius: 8px; margin-bottom: 16px; }
  .meta { font-size: 0.75rem; color: #94a3b8; margin-top: 8px; line-height: 1.7; }
  .op-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  @media (max-width: 860px) { .op-grid { grid-template-columns: 1fr; } }
  .op-grid input, .op-grid select { width: 100%; margin: 6px 0; padding: 9px 10px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.14); background: #0b1f17; color: #fff; font-size: 0.85rem; }
  textarea { width: 100%; padding: 9px 10px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.14); background: #0b1f17; color: #fff; font: inherit; font-size: 0.85rem; resize: vertical; }
  code { font-size: 0.75rem; }
</style>
</head>
<body>
<div class="container">
  <header>
    <div>
      <h1>لوحة المراجعة السيادية</h1>
      <div class="meta">S&amp;R CoreSync — وصول محمي بـCloudflare Access</div>
    </div>
    <div style="display:flex;gap:10px;align-items:center">
      <a class="btn" href="/admin/drop" style="text-decoration:none;display:inline-block">
        ملف عميل ← خطة وسعر</a>
      <button class="btn" onclick="location.reload()">تحديث</button>
      <!--who-->
    </div>
  </header>

  <div class="grid">
    <div class="card">
      <h2>القيود الواردة</h2>
      <div id="leads-error" class="error" style="display:none"></div>
      <div id="leads-loading" class="loading">جاري التحميل...</div>
      <table id="leads-table" style="display:none">
        <thead><tr><th>المعرّف</th><th>الاسم</th><th>البريد</th><th>الهاتف</th><th>اللغة</th><th>التاريخ</th></tr></thead>
        <tbody id="leads-body"></tbody>
      </table>
      <div id="leads-empty" class="empty" style="display:none">لا توجد قيود مسجلة.</div>
    </div>

    <div class="card">
      <h2>موافقات الخصوصية</h2>
      <div id="consents-error" class="error" style="display:none"></div>
      <div id="consents-loading" class="loading">جاري التحميل...</div>
      <table id="consents-table" style="display:none">
        <thead><tr><th>المعرّف</th><th>الغرض</th><th>إصدار السياسة</th><th>الحالة</th><th>التاريخ</th></tr></thead>
        <tbody id="consents-body"></tbody>
      </table>
      <div id="consents-empty" class="empty" style="display:none">لا توجد موافقات مسجلة.</div>
    </div>
  </div>

  <div class="card" style="margin-top: 24px;">
    <h2>إجابات صوتية تنتظر الكتابة
      <button class="btn" type="button" id="refreshQueues"
        style="float:left;font-size:.8rem;padding:6px 12px">تحديث</button>
    </h2>
    <div class="meta">
      التسجيل لا يُرسل إلى أي خدمة خارجية. استمع، واكتب ما سمعه العميل بكلماته،
      ثم يقرأه ويصححه قبل التأكيد. يُحذف التسجيل بعد 30 يوماً.
    </div>
    <div id="voice-error" class="error" style="display:none"></div>
    <div id="voice-loading" class="loading">جاري التحميل...</div>
    <div id="voice-list"></div>
    <div id="voice-empty" class="empty" style="display:none">لا تسجيلات تنتظر.</div>
  </div>

  <div class="card" style="margin-top: 24px;">
    <h2>مستندات أرفقها العميل</h2>
    <div class="meta">
      الملف محفوظ بصيغته الأصلية واسمه عندنا رقم عشوائي لا اسم الملف. افتحه، ثم
      اعتمده أو ارفضه — الرفض يحذف النسخة. يُحذف كل مستند بعد 90 يوماً على أي حال.
      الفحص بنيوي أولاً (بصمة الصيغة، ماكرو، JavaScript داخل PDF)، ثم بصمة SHA-256 عند
      VirusTotal — والاعتماد لا يمرّ إلا بنتيجة نظيفة. الملف نفسه لا يُرفع إلى أي جهة في أي
      حال؛ والبصمة المجهولة تُبقي الملف محجوراً حتى يقرأه عضو من الفريق. وإن لم يُضبط مفتاح
      الفحص، بقي الفحص بنيوياً فقط ونقولها.
    </div>
    <div id="file-error" class="error" style="display:none"></div>
    <div id="file-loading" class="loading">جاري التحميل...</div>
    <div id="file-list"></div>
    <div id="file-empty" class="empty" style="display:none">لا مستندات تنتظر.</div>
  </div>

  <div class="card" style="margin-top: 24px;">
    <h2>تشغيل المشاريع</h2>
    <div class="op-grid">
      <div>
        <div class="meta">إنشاء مشروع من طلب وارد (Access)</div>
        <input id="newLeadId" placeholder="LEAD-SR-… (اختياري)">
        <select id="newService">
          <!-- The value is the key the server stores; the label is the name the site
               already publishes for that service, not a second naming. -->
          <option value="cloud-software">البرمجيات السحابية المخصصة</option>
          <option value="mobile-web">تطبيقات الجوال والويب</option>
          <option value="enterprise">حلول أنظمة المؤسسات والربط المالي</option>
          <option value="automation-ai">أتمتة العمليات والذكاء الاصطناعي</option>
          <option value="finance-governance">استشارات مالية وحوكمة رقمية</option>
          <option value="cloud-security">البنية السحابية والأمن السيبراني</option>
          <option value="identity">الهوية البصرية</option>
          <option value="web-design">تصميم المواقع وتحسينها</option>
          <option value="ecommerce">متجر إلكتروني</option>
        </select>
        <button class="btn" id="createProjectBtn" type="button">إنشاء مشروع</button>
      </div>
      <div>
        <div class="meta">إضافة عضو إلى مشروع (Access)</div>
        <input id="memberProject" placeholder="prj_…">
        <input id="memberEmail" type="email" placeholder="client@example.com">
        <select id="memberRole">
          <option value="client">عميل</option>
          <option value="staff">فريق S&amp;R</option>
        </select>
        <button class="btn" id="addMemberBtn" type="button">إضافة عضو</button>
      </div>
    </div>
    <div id="opResult" class="meta"></div>
  </div>

  <div class="card" style="margin-top: 24px;">
    <h2>الجلسات والتسجيلات</h2>
    <div class="meta">
      الجلسة موعد ورابط وإقرار. لا يُقبل رفع تسجيل بلا إقرار العميل بالتسجيل والتفريغ.
      التفريغ الآلي حتى 8 ميغابايت في الطلب الواحد، وما زاد يُقسّم آلياً ويُرسل على دفعات.
    </div>
    <div class="op-grid">
      <div>
        <div class="meta">إنشاء جلسة</div>
        <input id="sessProject" placeholder="prj_…">
        <input id="sessTitle" placeholder="عنوان الجلسة">
        <select id="sessProvider">
          <option value="zoom">Zoom</option>
          <option value="jitsi">Jitsi</option>
          <option value="teams">Teams</option>
          <option value="meet">Meet</option>
          <option value="phone">هاتف</option>
          <option value="in-person">حضوري</option>
        </select>
        <input id="sessUrl" placeholder="https://… (اختياري)">
        <input id="sessWhen" type="datetime-local">
        <input id="sessDuration" type="number" min="0" max="600" placeholder="المدة بالدقائق">
        <button class="btn" id="createSessionBtn" type="button">إنشاء جلسة</button>
      </div>
      <div>
        <div class="meta">رفع تسجيل صوتي إلى جلسة</div>
        <input id="recProject" placeholder="prj_…">
        <input id="recSession" placeholder="ses_…">
        <input id="recFile" type="file" accept="audio/*">
        <button class="btn" id="uploadRecordingBtn" type="button">رفع التسجيل</button>
        <div class="meta">mp3 · m4a · wav · webm · mp4 (جميعها تُقسَّم آلياً عند التفريغ) · تسجيلات الفيديو (Zoom/Jitsi) تُقبل ويُستخرج صوتها وحده قبل التفريغ · ogg يُقبل للتخزين والاستماع ولا يُقسَّم — حتى 100 ميغابايت.</div>
      </div>
    </div>
    <div id="sessResult" class="meta"></div>
    <div id="sessions-error" class="error" style="display:none"></div>
    <div id="sessions-loading" class="loading">جاري التحميل...</div>
    <div id="sessions-list"></div>
    <div id="sessions-empty" class="empty" style="display:none">لا جلسات بعد.</div>
  </div>

  <div class="card" style="margin-top: 24px;">
    <h2>التحليل ومسودة الفاتورة</h2>
    <div class="meta">
      التحليل يقرأ نص الجلسة ويختار بنوداً من قائمة الأسعار المنشورة فقط، ثم يحسب BTW 21% في الخادم.
      المسودة مبدئية وغير ضريبية، ولا تُرسل إلى العميل من هنا.
    </div>
    <div class="op-grid">
      <div>
        <div class="meta">جلسة ← مسودة</div>
        <input id="anaProject" placeholder="prj_…">
        <input id="anaSession" placeholder="ses_…">
        <button class="btn" id="analyzeBtn" type="button">حلّل وأصدر مسودة</button>
        <div class="meta">يحتاج نصاً لا يقل عن 200 حرف في الجلسة.</div>
      </div>
      <div>
        <div class="meta">مسودات المشروع</div>
        <input id="draftProject" placeholder="prj_…">
        <button class="btn" id="loadDraftsBtn" type="button">اعرض المسودات</button>
      </div>
    </div>
    <div id="draftResult" class="meta"></div>
    <div id="draftsList"></div>
  </div>

  <div class="meta">
    تُقرأ البيانات من مساحة KV الخاصة وتُحذف بعد 30 يوماً. لا تُسجَّل عناوين IP أو بصمات المتصفح،
    وسجل الموافقة يحمل الغرض وإصدار السياسة والقرار فقط.
  </div>
</div>

<script>
function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
}

// Access injects its assertion only on the paths its application covers
// (admin* and api/admin/*). The page's calls to the client-facing project API
// therefore go through the admin aliases, which the worker maps back.
function adminApi(path) {
  if (path === '/api/projects' || path.indexOf('/api/projects/') === 0) return '/api/admin' + path;
  if (path.indexOf('/api/proformas/') === 0) return '/api/admin' + path;
  return path;
}

async function fetchJson(path) {
  const res = await fetch(adminApi(path), { headers: { 'Accept': 'application/json' }, credentials: 'same-origin' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

function describeError(err) {
  const message = (err && err.message) || '';
  if (message === 'Failed to fetch' || message === 'Load failed') return 'تعذر الاتصال بالخادم';
  return message;
}

async function loadLeads() {
  const loading = document.getElementById('leads-loading');
  const table = document.getElementById('leads-table');
  const tbody = document.getElementById('leads-body');
  const empty = document.getElementById('leads-empty');
  const errorDiv = document.getElementById('leads-error');
  try {
    const data = await fetchJson('/api/admin/leads?limit=100');
    loading.style.display = 'none';
    if (!data.leads || !data.leads.length) { empty.style.display = 'block'; return; }
    table.style.display = 'table';
    tbody.innerHTML = data.leads.map(function (lead) {
      return '<tr>' +
        '<td><code>' + escapeHtml(lead.leadId) + '</code></td>' +
        '<td>' + escapeHtml(lead.clientName || '-') + '</td>' +
        '<td>' + escapeHtml(lead.email || '-') + '</td>' +
        '<td>' + escapeHtml(lead.phone || '-') + '</td>' +
        '<td>' + escapeHtml(lead.language || '-') + '</td>' +
        '<td>' + escapeHtml(lead.timestamp || '-') + '</td>' +
        '</tr>';
    }).join('');
  } catch (err) {
    loading.style.display = 'none';
    errorDiv.style.display = 'block';
    errorDiv.textContent = 'تعذر تحميل القيود: ' + describeError(err);
  }
}

async function loadConsents() {
  const loading = document.getElementById('consents-loading');
  const table = document.getElementById('consents-table');
  const tbody = document.getElementById('consents-body');
  const empty = document.getElementById('consents-empty');
  const errorDiv = document.getElementById('consents-error');
  try {
    const data = await fetchJson('/api/admin/consents?limit=100');
    loading.style.display = 'none';
    if (!data.consents || !data.consents.length) { empty.style.display = 'block'; return; }
    table.style.display = 'table';
    tbody.innerHTML = data.consents.map(function (consent) {
      const cls = consent.granted ? 'granted' : 'denied';
      const label = consent.granted ? 'ممنوحة' : 'مرفوضة';
      return '<tr>' +
        '<td><code>' + escapeHtml(consent.consentId) + '</code></td>' +
        '<td>' + escapeHtml(consent.purpose || '-') + '</td>' +
        '<td>' + escapeHtml(consent.policyVersion || '-') + '</td>' +
        '<td><span class="badge ' + cls + '">' + label + '</span></td>' +
        '<td>' + escapeHtml(consent.timestamp || '-') + '</td>' +
        '</tr>';
    }).join('');
  } catch (err) {
    loading.style.display = 'none';
    errorDiv.style.display = 'block';
    errorDiv.textContent = 'تعذر تحميل الموافقات: ' + describeError(err);
  }
}

async function postJson(path, payload) {
  const res = await fetch(adminApi(path), {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(payload)
  });
  let data = null;
  try { data = await res.json(); } catch (err) { data = null; }
  if (!res.ok) {
    const failure = new Error((data && (data.detail || data.error || data.message)) || ('HTTP ' + res.status));
    // The caller sometimes needs the payload, not just the sentence: a coverage
    // refusal carries the list of uncovered needs with it.
    failure.data = data;
    failure.status = res.status;
    throw failure;
  }
  return data;
}

async function createProject() {
  const out = document.getElementById('opResult');
  out.textContent = '';
  try {
    const data = await postJson('/api/projects', {
      serviceKey: document.getElementById('newService').value,
      leadId: document.getElementById('newLeadId').value.trim() || undefined
    });
    out.textContent = 'أُنشئ المشروع: ' + data.projectId + ' — أضف العميل بعضوية client.';
  } catch (err) {
    out.textContent = 'تعذر الإنشاء: ' + describeError(err);
  }
}

async function addMember() {
  const out = document.getElementById('opResult');
  out.textContent = '';
  const projectId = document.getElementById('memberProject').value.trim();
  try {
    await postJson('/api/projects/' + encodeURIComponent(projectId) + '/members', {
      email: document.getElementById('memberEmail').value.trim(),
      role: document.getElementById('memberRole').value
    });
    out.textContent = 'أُضيف العضو إلى ' + projectId + '.';
  } catch (err) {
    out.textContent = 'تعذر الإضافة: ' + describeError(err);
  }
}

async function putJson(path, payload) {
  const res = await fetch(adminApi(path), {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(payload)
  });
  let data = null;
  try { data = await res.json(); } catch (err) { data = null; }
  if (!res.ok) throw new Error((data && (data.detail || data.error || data.message)) || ('HTTP ' + res.status));
  return data;
}

async function createSession() {
  const out = document.getElementById('sessResult');
  out.textContent = '';
  const when = document.getElementById('sessWhen').value;
  try {
    const data = await postJson('/api/projects/'
      + encodeURIComponent(document.getElementById('sessProject').value.trim()) + '/sessions', {
      title: document.getElementById('sessTitle').value.trim(),
      provider: document.getElementById('sessProvider').value,
      joinUrl: document.getElementById('sessUrl').value.trim() || undefined,
      scheduledAt: when ? new Date(when).toISOString() : undefined,
      durationMin: document.getElementById('sessDuration').value || undefined
    });
    out.textContent = 'أُنشئت الجلسة: ' + data.sessionId + ' — يقرأ العميل إقرار التسجيل من بوابته قبل الرفع.';
    loadSessions();
  } catch (err) {
    out.textContent = 'تعذر الإنشاء: ' + describeError(err);
  }
}

async function uploadRecording() {
  const out = document.getElementById('sessResult');
  out.textContent = '';
  const projectId = document.getElementById('recProject').value.trim();
  const sessionId = document.getElementById('recSession').value.trim();
  const input = document.getElementById('recFile');
  if (!projectId || !sessionId) { out.textContent = 'أدخل معرّف المشروع ومعرّف الجلسة.'; return; }
  if (!input.files || !input.files.length) { out.textContent = 'اختر ملفاً صوتياً.'; return; }
  const file = input.files[0];
  if (file.size > 100 * 1024 * 1024) { out.textContent = 'الحد 100 ميغابايت. اقسم التسجيل إلى أجزاء.'; return; }
  try {
    const res = await fetch(adminApi('/api/projects/' + encodeURIComponent(projectId) + '/sessions/'
      + encodeURIComponent(sessionId) + '/recording'), {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': file.type || 'audio/mpeg', 'X-File-Name': encodeURIComponent(file.name) },
      body: file
    });
    let data = null;
    try { data = await res.json(); } catch (err) { data = null; }
    if (!res.ok) throw new Error((data && (data.detail || data.error)) || ('HTTP ' + res.status));
    out.textContent = 'رُفع التسجيل (' + Math.round(file.size / 1024) + ' كيلوبايت). شغّل التفريغ من القائمة.';
    input.value = '';
    loadSessions();
  } catch (err) {
    out.textContent = 'تعذر الرفع: ' + describeError(err);
  }
}

async function transcribeSession(projectId, sessionId, out) {
  out.textContent = 'جارٍ التفريغ… التسجيلات الطويلة تُقسَّم إلى أجزاء، فقد يستغرق دقائق.';
  try {
    const data = await postJson('/api/projects/' + encodeURIComponent(projectId) + '/sessions/'
      + encodeURIComponent(sessionId) + '/transcribe', {});
    out.textContent = 'تم التفريغ: ' + data.chars + ' حرفاً'
      + (data.chunks > 1 ? ' في ' + data.chunks + ' أجزاء.' : '.');
    loadSessions();
  } catch (err) {
    out.textContent = 'تعذر التفريغ: ' + describeError(err);
  }
}

// A long interview is transcribed a couple of pieces at a time. The loop lives in
// the page, but the progress lives on the server, so closing the tab costs nothing:
// pressing the button again continues from the same piece.
async function transcribeLongSession(projectId, sessionId, out) {
  const base = '/api/projects/' + encodeURIComponent(projectId) + '/sessions/'
    + encodeURIComponent(sessionId) + '/transcribe';
  out.textContent = 'جارٍ التجهيز…';
  let job;
  try {
    job = await postJson(base + '/start', {});
  } catch (err) {
    out.textContent = 'تعذر البدء: ' + describeError(err);
    return;
  }
  let pieces = Number(job.cursorPieces) || 0;
  if (job.done) {
    out.textContent = 'المهمة مكتملة سابقاً — جارٍ نسخ النص إلى الجلسة…';
  } else {
    out.textContent = job.resumed
      ? 'استئناف من الجزء ' + (pieces + 1) + '…'
      : 'بدأ التفريغ…';
  }
  let guard = 0;
  try {
    while (!job.done && guard < 400) {
      guard += 1;
      const step = await postJson(base + '/step', {});
      pieces = Number(step.cursorPieces) || pieces;
      out.textContent = 'فُرّغ ' + pieces + ' جزءاً' + (step.chars ? ' · ' + step.chars + ' حرفاً' : '') + '…';
      job = step;
    }
    if (!job.done) { out.textContent = 'توقف مؤقتاً — أعد الضغط للمتابعة.'; return; }
    const done = await postJson(base + '/finish', {});
    out.textContent = 'تم التفريغ: ' + done.chars + ' حرفاً في ' + done.chunks + ' أجزاء.';
    loadSessions();
  } catch (err) {
    out.textContent = 'توقف عند ' + pieces + ' جزءاً — أعد الضغط للمتابعة من حيث توقف. ('
      + describeError(err) + ')';
  }
}

async function saveTranscript(projectId, sessionId, text, out) {
  if ((text || '').trim().length < 20) { out.textContent = 'النص قصير جداً.'; return; }
  try {
    const data = await putJson('/api/projects/' + encodeURIComponent(projectId) + '/sessions/'
      + encodeURIComponent(sessionId) + '/transcript', { text: text });
    out.textContent = 'حُفظ النص (' + data.chars + ' حرفاً).';
    loadSessions();
  } catch (err) {
    out.textContent = 'تعذر الحفظ: ' + describeError(err);
  }
}

function sessionRow(s) {
  const row = document.createElement('div');
  row.style.cssText = 'border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px;margin-top:12px';
  const head = document.createElement('div');
  head.innerHTML = '<strong>' + escapeHtml(s.title) + '</strong>'
    + ' <span class="meta">' + escapeHtml(s.project_id) + ' · ' + escapeHtml(s.provider)
    + ' · ' + escapeHtml(String(s.scheduled_at || '').slice(0, 16).replace('T', ' ')) + '</span>';
  row.appendChild(head);
  const consented = Number(s.consent_granted) === 1 && !s.consent_withdrawn;
  const meta = document.createElement('div');
  meta.className = 'meta';
  meta.textContent = 'الإقرار: ' + (consented ? 'نعم' : 'لا')
    + ' · التسجيل: ' + (s.recording_file_id ? 'موجود' : 'لا')
    + ' · النص: ' + (Number(s.transcript_chars) > 0 ? Number(s.transcript_chars) + ' حرفاً' : 'لا يوجد');
  row.appendChild(meta);

  const out = document.createElement('span');
  out.className = 'meta';
  out.style.marginInlineStart = '10px';
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px';
  if (s.recording_file_id) {
    const listen = document.createElement('a');
    listen.className = 'btn';
    listen.href = adminApi('/api/projects/' + encodeURIComponent(s.project_id) + '/sessions/'
      + encodeURIComponent(s.session_id) + '/audio');
    listen.target = '_blank';
    listen.rel = 'noopener noreferrer';
    listen.style.textDecoration = 'none';
    listen.textContent = '▶ استمع';
    actions.appendChild(listen);
    const run = document.createElement('button');
    run.type = 'button';
    run.className = 'btn';
    run.textContent = 'فرّغ آلياً';
    run.addEventListener('click', function () { transcribeSession(s.project_id, s.session_id, out); });
    actions.appendChild(run);
    // For an hour-long file the one-shot route would run for minutes and lose
    // everything if it failed, so the same work also has a stepped path.
    const longRun = document.createElement('button');
    longRun.type = 'button';
    longRun.className = 'btn';
    longRun.textContent = 'فرّغ على دفعات';
    longRun.addEventListener('click', function () { transcribeLongSession(s.project_id, s.session_id, out); });
    actions.appendChild(longRun);
  }
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.className = 'btn';
  edit.textContent = 'النص';
  actions.appendChild(edit);

  // The whole point: pick the file the client actually sent. The upload reads
  // it, stores the text on the session, and runs the same analysis — one click,
  // no copy-paste, no second screen.
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = '.docx,.pdf,.txt,.md,.csv,.json,application/pdf,text/plain,'
    + 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  picker.style.display = 'none';
  const uploadDoc = document.createElement('button');
  uploadDoc.type = 'button';
  uploadDoc.className = 'btn';
  uploadDoc.textContent = 'رفع ملف';
  uploadDoc.addEventListener('click', function () { picker.click(); });
  picker.addEventListener('change', async function () {
    if (!picker.files || !picker.files.length) return;
    const file = picker.files[0];
    if (file.size > 8 * 1024 * 1024) { out.textContent = 'الحد الأقصى 8 ميغابايت.'; return; }
    uploadDoc.disabled = true;
    out.textContent = 'جارٍ قراءة الملف…';
    try {
      const res = await fetch(adminApi('/api/projects/' + encodeURIComponent(s.project_id)
        + '/sessions/' + encodeURIComponent(s.session_id) + '/document'), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': file.type || 'application/octet-stream',
          'X-File-Name': encodeURIComponent(file.name) },
        body: file
      });
      const data = await res.json().catch(function () { return null; });
      if (!res.ok) throw new Error((data && (data.detail || data.error)) || ('HTTP ' + res.status));
      out.textContent = 'قُرئ الملف (' + data.chars + ' حرفاً) — جارٍ التحليل…';
      document.getElementById('anaProject').value = s.project_id;
      document.getElementById('anaSession').value = s.session_id;
      await analyzeSession();
    } catch (err) {
      out.textContent = 'تعذر قراءة الملف: ' + describeError(err);
    }
    picker.value = '';
    uploadDoc.disabled = false;
  });
  actions.appendChild(uploadDoc);
  actions.appendChild(picker);

  actions.appendChild(out);
  row.appendChild(actions);

  const area = document.createElement('textarea');
  area.rows = 4;
  area.placeholder = 'الصق النص أو حرّره هنا ثم احفظ.';
  area.style.cssText = 'width:100%;margin-top:8px;display:none';
  row.appendChild(area);
  const save = document.createElement('button');
  save.type = 'button';
  save.className = 'btn';
  save.textContent = 'حفظ النص';
  save.style.cssText = 'margin-top:6px;display:none';
  save.addEventListener('click', function () { saveTranscript(s.project_id, s.session_id, area.value, out); });
  row.appendChild(save);
  edit.addEventListener('click', async function () {
    if (area.style.display === 'none') {
      area.style.display = 'block';
      save.style.display = 'inline-block';
      try {
        const data = await fetchJson('/api/projects/' + encodeURIComponent(s.project_id)
          + '/sessions/' + encodeURIComponent(s.session_id));
        area.value = (data.session && data.session.transcript_text) || '';
      } catch (err) { out.textContent = 'تعذر جلب النص: ' + describeError(err); }
    } else {
      area.style.display = 'none';
      save.style.display = 'none';
    }
  });
  return row;
}

async function loadSessions() {
  const loading = document.getElementById('sessions-loading');
  const errorBox = document.getElementById('sessions-error');
  const list = document.getElementById('sessions-list');
  const empty = document.getElementById('sessions-empty');
  list.innerHTML = '';
  empty.style.display = 'none';
  errorBox.style.display = 'none';
  try {
    const data = await fetchJson('/api/admin/sessions');
    loading.style.display = 'none';
    const rows = data.sessions || [];
    if (!rows.length) { empty.style.display = 'block'; return; }
    rows.forEach(function (s) { list.appendChild(sessionRow(s)); });
  } catch (err) {
    loading.style.display = 'none';
    errorBox.style.display = 'block';
    errorBox.textContent = 'تعذر تحميل الجلسات: ' + describeError(err);
  }
}

async function loadVoices() {
  const loading = document.getElementById('voice-loading');
  const errorBox = document.getElementById('voice-error');
  const list = document.getElementById('voice-list');
  const empty = document.getElementById('voice-empty');
  // Redraw, do not append: a second load used to double every card.
  list.innerHTML = '';
  empty.style.display = 'none';
  errorBox.style.display = 'none';
  try {
    const data = await fetchJson('/api/admin/intake');
    loading.style.display = 'none';
    const pending = (data.voices || []).filter(function (v) { return v.status === 'pending'; });
    if (!pending.length) { empty.style.display = 'block'; return; }
    pending.forEach(function (voice) {
      const box = document.createElement('div');
      box.style.cssText = 'border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px;margin-top:12px';
      const head = document.createElement('div');
      head.className = 'meta';
      head.textContent = voice.draft_id + ' · ' + voice.question_key + ' · '
        + voice.language + ' · ' + Math.round(Number(voice.byte_size) / 1024) + ' KB';
      box.appendChild(head);

      // The recording streams from the same Access-protected origin, so the
      // browser's own cookie authorises it; no signed URL to leak.
      // No embedded player.
      //
      // It was tried four ways - the element's own request, byte ranges, a blob read
      // through fetch, and the duration workaround - and it stayed at 0:00 on the
      // owner's machine while the same URL played when opened directly. Rather than
      // ship a control that lies, the recording opens where it demonstrably works.
      // What did get established: the stored files are valid WebM/Opus with real
      // audio (2.5 s and 19 s), so nothing is lost by the player's failure.
      const listen = document.createElement('a');
      listen.className = 'btn';
      listen.style.cssText = 'display:inline-block;margin-top:8px;text-decoration:none';
      listen.href = '/api/admin/intake/voice/' + encodeURIComponent(voice.voice_id);
      listen.target = '_blank';
      listen.rel = 'noopener noreferrer';
      listen.textContent = '▶ استمع للتسجيل';
      box.appendChild(listen);

      const hint = document.createElement('div');
      hint.className = 'meta';
      hint.style.marginTop = '6px';
      hint.textContent = 'يفتح في تبويب جديد. اتركه مفتوحاً واكتب النص هنا.';
      box.appendChild(hint);

      const area = document.createElement('textarea');
      area.rows = 3;
      area.placeholder = 'اكتب ما سمعه العميل، بكلماته لا بصياغتك.';
      area.style.cssText = 'width:100%;margin-top:8px';
      box.appendChild(area);

      const save = document.createElement('button');
      save.type = 'button';
      save.className = 'btn';
      save.textContent = 'حفظ النص كإجابة العميل';
      const out = document.createElement('span');
      out.className = 'meta';
      out.style.marginInlineStart = '10px';
      save.addEventListener('click', async function () {
        const text = area.value.trim();
        if (text.length < 3) { out.textContent = 'اكتب النص أولاً.'; return; }
        save.disabled = true;
        try {
          await postJson('/api/admin/intake/voice/' + encodeURIComponent(voice.voice_id) + '/transcript',
            { text: text });
          out.textContent = 'حُفظ. سيقرأه العميل ويصححه.';
          area.disabled = true;
          audio.remove();
          box.style.opacity = '.6';
        } catch (err) {
          out.textContent = 'تعذر الحفظ: ' + describeError(err);
          save.disabled = false;
        }
      });
      box.appendChild(save);
      box.appendChild(out);
      list.appendChild(box);
    });
  } catch (err) {
    loading.style.display = 'none';
    errorBox.style.display = 'block';
    errorBox.textContent = 'تعذر تحميل التسجيلات: ' + describeError(err);
  }
}

async function loadDocuments() {
  const loading = document.getElementById('file-loading');
  const errorBox = document.getElementById('file-error');
  const list = document.getElementById('file-list');
  const empty = document.getElementById('file-empty');
  list.innerHTML = '';
  empty.style.display = 'none';
  errorBox.style.display = 'none';
  try {
    const data = await fetchJson('/api/admin/intake');
    loading.style.display = 'none';
    const pending = (data.files || []).filter(function (f) { return f.status === 'pending'; });
    if (!pending.length) { empty.style.display = 'block'; return; }
    pending.forEach(function (doc) {
      const box = document.createElement('div');
      box.style.cssText = 'border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px;margin-top:12px';
      const head = document.createElement('div');
      head.className = 'meta';
      head.textContent = doc.file_id + ' · ' + doc.question_key + ' · ' + doc.language + ' · '
        + doc.media_type.split('/').pop() + ' · ' + Math.round(Number(doc.byte_size) / 1024) + ' KB';
      box.appendChild(head);

      // Same origin, same Access cookie: no signed URL exists to leak.
      const open = document.createElement('a');
      open.className = 'btn';
      open.style.cssText = 'display:inline-block;margin-top:8px;text-decoration:none';
      open.href = '/api/admin/intake/file/' + encodeURIComponent(doc.file_id);
      open.target = '_blank';
      open.rel = 'noopener noreferrer';
      open.textContent = 'افتح المستند';
      box.appendChild(open);

      const note = document.createElement('input');
      note.type = 'text';
      note.placeholder = 'ملاحظة داخلية (اختياري)';
      note.style.cssText = 'width:100%;margin-top:8px';
      box.appendChild(note);

      const out = document.createElement('span');
      out.className = 'meta';
      out.style.marginInlineStart = '10px';

      function decide(decision) {
        return async function () {
          out.textContent = 'جارٍ…';
          try {
            await postJson('/api/admin/intake/file/' + encodeURIComponent(doc.file_id) + '/review',
              { decision: decision, note: note.value.trim() });
            out.textContent = decision === 'approved' ? 'اعتُمد.' : 'رُفض وحُذفت النسخة.';
            note.disabled = true;
            open.remove();
            box.style.opacity = '.6';
          } catch (err) {
            out.textContent = 'تعذر الحفظ: ' + describeError(err);
          }
        };
      }

      const yes = document.createElement('button');
      yes.type = 'button';
      yes.className = 'btn';
      yes.textContent = 'اعتمد';
      yes.style.marginTop = '8px';
      yes.addEventListener('click', decide('approved'));

      const no = document.createElement('button');
      no.type = 'button';
      no.className = 'btn';
      no.style.cssText = 'margin-top:8px;margin-inline-start:8px;background:#7f1d1d';
      no.textContent = 'ارفض واحذف';
      no.addEventListener('click', decide('rejected'));

      box.appendChild(yes);
      box.appendChild(no);
      box.appendChild(out);
      list.appendChild(box);
    });
  } catch (err) {
    loading.style.display = 'none';
    errorBox.style.display = 'block';
    errorBox.textContent = 'تعذر تحميل المستندات: ' + describeError(err);
  }
}

document.getElementById('refreshQueues').addEventListener('click', function () {
  const button = document.getElementById('refreshQueues');
  button.disabled = true;
  button.textContent = 'جارٍ التحديث…';
  refreshQueues();
  setTimeout(function () {
    button.disabled = false;
    button.textContent = 'تحديث';
  }, 900);
});

function euroFromCents(cents) {
  const value = Number(cents) || 0;
  return '€' + (value / 100).toFixed(2);
}

function draftStatusLabel(status) {
  if (status === 'reviewed') return 'مراجَعة';
  if (status === 'approved') return 'معتمدة';
  if (status === 'superseded') return 'مستبدلة';
  return 'مسودة';
}

async function analyzeSession() {
  const out = document.getElementById('draftResult');
  const list = document.getElementById('draftsList');
  out.textContent = '';
  const projectId = document.getElementById('anaProject').value.trim();
  const sessionId = document.getElementById('anaSession').value.trim();
  if (!projectId || !sessionId) { out.textContent = 'أدخل معرّف المشروع ومعرّف الجلسة.'; return; }
  out.textContent = 'جارٍ التحليل… قد يستغرق نصف دقيقة.';
  try {
    const data = await postJson('/api/projects/' + encodeURIComponent(projectId) + '/sessions/'
      + encodeURIComponent(sessionId) + '/analyze', {});
    out.textContent = (data.summary || '') + ' — المجموع ' + euroFromCents(data.subtotalCents)
      + ' + BTW ' + euroFromCents(data.vatCents) + ' = ' + euroFromCents(data.totalCents)
      + ' (مبدئية — غير ضريبية).';
    if (data.needsPricing) out.textContent += ' بعض البنود تحتاج تسعيراً بشرياً.';
    if (Array.isArray(data.gaps) && data.gaps.length) {
      out.textContent += ' فجوات: ' + data.gaps.join(' · ');
    }
    const box = document.createElement('div');
    box.className = 'meta';
    box.style.marginTop = '8px';
    (data.lines || []).forEach(function (line) {
      const row = document.createElement('div');
      row.textContent = line.labelAr + ' × ' + line.qty + ' — ' + euroFromCents(line.lineTotalCents);
      box.appendChild(row);
    });
    list.textContent = '';
    list.appendChild(box);
    if (Array.isArray(data.warnings) && data.warnings.length) {
      const warn = document.createElement('div');
      warn.style.cssText = 'margin-top:8px;padding:8px;border:1px solid #7f1d1d;border-radius:8px;background:#2a1414;color:#fca5a5';
      warn.textContent = data.warnings.join(' · ');
      list.appendChild(warn);
    }
    loadDrafts(projectId);
  } catch (err) {
    out.textContent = 'تعذر التحليل: ' + describeError(err);
  }
}

async function loadDrafts(projectId) {
  const list = document.getElementById('draftsList');
  if (!projectId) { list.textContent = 'أدخل معرّف المشروع.'; return; }
  try {
    const res = await fetch(adminApi('/api/projects/' + encodeURIComponent(projectId) + '/proformas'), {
      credentials: 'same-origin'
    });
    const data = await res.json().catch(function () { return null; });
    if (!res.ok) throw new Error((data && (data.detail || data.error)) || ('HTTP ' + res.status));
    list.textContent = '';
    if (!data.drafts.length) { list.textContent = 'لا مسودات لهذا المشروع.'; return; }
    data.drafts.forEach(function (draft) {
      const row = document.createElement('div');
      row.className = 'meta';
      row.style.cssText = 'border:1px solid #2a2f3a;border-radius:8px;padding:8px;margin-top:8px';
      const title = document.createElement('div');
      title.textContent = draft.draft_id + ' — ' + draftStatusLabel(draft.status) + ' — '
        + euroFromCents(draft.total_cents) + ' — ' + (draft.created_at || '').slice(0, 10);
      row.appendChild(title);
      if (draft.status === 'draft') {
        const review = document.createElement('button');
        review.type = 'button';
        review.className = 'btn';
        review.style.marginTop = '6px';
        review.textContent = 'اعتمد كمراجَع';
        review.addEventListener('click', function () { transitionDraft(draft.draft_id, 'review', projectId, review); });
        row.appendChild(review);
      }
      if (draft.status === 'reviewed') {
        const approve = document.createElement('button');
        approve.type = 'button';
        approve.className = 'btn';
        approve.style.marginTop = '6px';
        approve.textContent = 'اعتماد نهائي';
        approve.addEventListener('click', function () { transitionDraft(draft.draft_id, 'approve', projectId, approve); });
        row.appendChild(approve);
      }
      if (draft.status === 'approved') {
        const send = document.createElement('button');
        send.type = 'button';
        send.className = 'btn';
        send.style.marginTop = '6px';
        send.textContent = 'أرسل للعميل';
        send.addEventListener('click', function () { shareDraft(draft.draft_id, projectId, row, send); });
        row.appendChild(send);
      }
      list.appendChild(row);
    });
  } catch (err) {
    list.textContent = 'تعذر تحميل المسودات: ' + describeError(err);
  }
}

// The link goes to WhatsApp, not into an attachment: the client opens the quote
// on a phone, and a correction does not leave stale copies behind.
function whatsappHref(url, validUntil) {
  const text = 'عرض السعر من S&R CoreSync'
    + (validUntil ? ' (صالح حتى ' + validUntil + ')' : '') + ': ' + url;
  return 'https://wa.me/?text=' + encodeURIComponent(text);
}

async function shareDraft(draftId, projectId, row, button) {
  button.disabled = true;
  try {
    const data = await postJson('/api/proformas/' + encodeURIComponent(draftId) + '/share', {});
    const url = location.origin + data.url;
    const validUntil = data.expiresAt ? data.expiresAt.slice(0, 10) : '';
    const box = document.createElement('div');
    box.style.cssText = 'margin-top:10px;padding:10px;border:1px solid #2a2f3a;border-radius:8px';
    const link = document.createElement('a');
    link.href = url;
    link.textContent = url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.style.cssText = 'display:block;word-break:break-all;color:#9ecbff;font-size:.8rem';
    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:8px';
    const wa = document.createElement('a');
    wa.className = 'btn';
    wa.href = whatsappHref(url, validUntil);
    wa.target = '_blank';
    wa.rel = 'noopener';
    wa.textContent = 'واتساب';
    wa.style.textDecoration = 'none';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn';
    copy.textContent = 'نسخ الرابط';
    copy.addEventListener('click', async function () {
      try { await navigator.clipboard.writeText(url); copy.textContent = 'نُسخ'; }
      catch (error) { copy.textContent = 'تعذر النسخ'; }
    });
    const revoke = document.createElement('button');
    revoke.type = 'button';
    revoke.className = 'btn';
    revoke.textContent = 'إبطال الروابط';
    revoke.addEventListener('click', async function () {
      try {
        await fetch(adminApi('/api/proformas/' + encodeURIComponent(draftId) + '/share'),
          { method: 'DELETE', credentials: 'same-origin' });
        revoke.textContent = 'أُبطلت';
      } catch (error) { revoke.textContent = 'تعذر الإبطال'; }
    });
    actions.appendChild(wa);
    actions.appendChild(copy);
    actions.appendChild(revoke);
    box.appendChild(link);
    box.appendChild(actions);
    row.appendChild(box);
    button.textContent = 'رابط جديد';
  } catch (err) {
    button.textContent = 'تعذر: ' + describeError(err);
  }
  button.disabled = false;
}

async function transitionDraft(draftId, action, projectId, button) {
  button.disabled = true;
  try {
    await postJson('/api/proformas/' + encodeURIComponent(draftId) + '/' + action, {});
    loadDrafts(projectId);
  } catch (err) {
    const payload = err && err.data;
    if (action === 'approve' && payload && payload.error === 'unreviewed-coverage') {
      renderCoverageWarning(draftId, projectId, payload.uncovered || [], button);
      return;
    }
    button.disabled = false;
    button.textContent = 'تعذر: ' + describeError(err);
  }
}

// Approval with uncovered needs is possible, but only after the person signing
// says they read them. The list is shown, not summarised.
function renderCoverageWarning(draftId, projectId, uncovered, button) {
  button.style.display = 'none';
  const box = document.createElement('div');
  box.style.cssText = 'margin-top:8px;padding:8px;border:1px solid #7f1d1d;border-radius:8px;background:#2a1414';
  const head = document.createElement('div');
  head.style.fontWeight = '700';
  head.textContent = 'حاجات طلبها العميل ولم يغطها بند ولا فراغ:';
  box.appendChild(head);
  uncovered.forEach(function (item) {
    const row = document.createElement('div');
    row.style.marginTop = '4px';
    row.textContent = '• ' + (item.need || '') + (item.quote ? ' — «' + item.quote + '»' : '');
    box.appendChild(row);
  });
  const label = document.createElement('label');
  label.style.cssText = 'display:block;margin-top:8px';
  const check = document.createElement('input');
  check.type = 'checkbox';
  label.appendChild(check);
  label.appendChild(document.createTextNode(' راجعت هذه الحاجات وأريد الاعتماد رغم ذلك'));
  box.appendChild(label);
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'btn';
  retry.style.marginTop = '6px';
  retry.textContent = 'اعتماد مع إقرار المراجعة';
  retry.disabled = true;
  check.addEventListener('change', function () { retry.disabled = !check.checked; });
  retry.addEventListener('click', async function () {
    retry.disabled = true;
    try {
      await postJson('/api/proformas/' + encodeURIComponent(draftId) + '/approve', { ackCoverage: true });
      loadDrafts(projectId);
    } catch (error) {
      retry.textContent = 'تعذر: ' + describeError(error);
    }
  });
  box.appendChild(retry);
  button.parentElement.appendChild(box);
}

document.getElementById('analyzeBtn').addEventListener('click', analyzeSession);
document.getElementById('loadDraftsBtn').addEventListener('click', function () {
  loadDrafts(document.getElementById('draftProject').value.trim());
});

document.getElementById('createProjectBtn').addEventListener('click', createProject);
document.getElementById('addMemberBtn').addEventListener('click', addMember);
document.getElementById('createSessionBtn').addEventListener('click', createSession);
document.getElementById('uploadRecordingBtn').addEventListener('click', uploadRecording);
loadLeads();
loadConsents();
loadSessions();
function refreshQueues() {
  loadVoices();
  loadDocuments();
  loadSessions();
}

// A queue that only loads on page open looks empty right after someone records.
// Refresh on a timer while the tab is visible, and never while it is in the
// background where nobody is reading it.
setInterval(function () {
  if (document.visibilityState === 'visible') refreshQueues();
}, 45000);
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'visible') refreshQueues();
});

refreshQueues();
</script>
</body>
</html>`;

// ===========================================================================
// Phase 2 — client identity, per-project authorization, private files
// ===========================================================================
// Everything in this block is dormant until PROJECTS_ENABLED=1 and the D1/R2
// bindings exist. That keeps a deploy safe before the owner applies the
// migrations and creates the private bucket: the public lead path is untouched.
//
// Identity model:
//   client  -> email one-time code, session cookie, issuer 'sr-otp'
//   staff   -> Cloudflare Access JWT, issuer 'cf-access', subject = verified email
// A membership row is the only thing that grants access to a project. Staff
// membership is keyed by email so an invite matches the Access identity; the
// Access signature, audience and server-side allowlist are still verified first.

const PRJ_SESSION_COOKIE = '__Host-sr_session';
const PRJ_SESSION_TTL_SECONDS = 12 * 60 * 60;
// The staff door is separate from the client portal on purpose: its own cookie,
// its own lifetime, its own table of accounts. A client session can never become
// a staff session by accident, and a staff sign-out cannot drop a client's links.
const PRJ_STAFF_COOKIE = '__Host-sr_staff';
const PRJ_STAFF_TTL_SECONDS = 30 * 24 * 60 * 60;
const PRJ_STAFF_ITERATIONS = 100000;   // the Worker runtime refuses more
const PRJ_STAFF_ITERATIONS_MAX = 100000;
const PRJ_STAFF_MIN_PASSWORD = 10;
const PRJ_INVITE_TTL_SECONDS = 7 * 24 * 60 * 60;
const PRJ_STAFF_ROLES = ['owner', 'manager', 'member'];
const PRJ_OTP_TTL_SECONDS = 10 * 60;
const PRJ_OTP_MAX_ATTEMPTS = 5;
const PRJ_OTP_MAX_PER_HOUR = 5;
const PRJ_MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const PRJ_LINK_TTL_SECONDS = 5 * 60;

// Upload inspection. This is a structural check, not a virus scanner: it reads
// the bytes already in memory and refuses files that cannot be what they claim
// to be, or that carry active content a client would never need to send us.
// A file that passes is still 'quarantined' until a person approves it.
const PRJ_MAGIC = {
    'application/pdf': [[0x25, 0x50, 0x44, 0x46]],
    'image/png': [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
    'image/jpeg': [[0xff, 0xd8, 0xff]],
    'image/webp': [[0x52, 0x49, 0x46, 0x46]],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [[0x50, 0x4b, 0x03, 0x04]],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': [[0x50, 0x4b, 0x03, 0x04]]
};

// A download named only `ifile_abc` is a file the staff member cannot open later,
// because the operating system decides by extension. The id stays; the extension
// follows the stored type.
const INTAKE_FILE_EXT = {
    'application/pdf': 'pdf',
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx'
};

// One response shape for every stored file: the whole object, its true length, and
// `Accept-Ranges: none` so the browser stops asking for slices.
//
// This was a Range implementation first, and it was wrong: a 206 for the player's
// `bytes=0-` left a dead control while the very same URL played as a plain link.
// Hand-rolling partial content bought nothing here - the files are minutes of audio
// and a few pages of PDF - and cost a working player. Simplicity that works beats
// correctness nobody can use.
async function streamStored(request, env, key, mediaType, size, filename) {
    const object = await env.FILES.get(key);
    if (!object) return null;

    const headers = {
        'Content-Type': mediaType || 'application/octet-stream',
        'Accept-Ranges': 'none',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer'
    };
    if (filename) headers['Content-Disposition'] = 'inline; filename="' + filename + '"';
    const total = Number(size) || Number(object.size) || 0;
    if (total > 0) headers['Content-Length'] = String(total);
    return new Response(object.body, { status: 200, headers: headers });
}

const PRJ_ISSUER_CLIENT = 'sr-otp';
const PRJ_ISSUER_STAFF = 'cf-access';

const PRJ_SERVICE_KEYS = [
    'cloud-software', 'mobile-web', 'enterprise', 'automation-ai',
    'finance-governance', 'cloud-security', 'identity', 'web-design',
    'ecommerce'
];

const PRJ_UPLOAD_TYPES = {
    'application/pdf': 'pdf',
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'text/plain': 'txt',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx'
};

// ---- Sessions: a meeting, its consent, its recording, its transcript --------
// Recordings are a separate type map on purpose: an audio file is not a document
// and must never land in the document queue that a staff member approves.
const PRJ_MAX_RECORDING_BYTES = 100 * 1024 * 1024;
// Whisper's ceiling is far below the upload ceiling. Keeping the two numbers
// apart is what lets an hour-long meeting be stored even when it cannot be
// machine transcribed in a single call; the transcript route says so plainly
// instead of failing silently after the upload succeeded.
const PRJ_MAX_TRANSCRIBE_BYTES = 8 * 1024 * 1024;
// What goes into one transcription call when the file must be cut. Six megabytes
// leaves room under the model's ceiling for the base64 envelope.
const PRJ_CHUNK_BYTES = 6 * 1024 * 1024;
const PRJ_SESSION_PROVIDERS = ['zoom', 'jitsi', 'teams', 'meet', 'phone', 'in-person'];
const PRJ_RECORDING_TYPES = {
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/mp4': 'm4a',
    'audio/x-m4a': 'm4a',
    'audio/aac': 'aac',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/ogg': 'ogg',
    'audio/webm': 'webm',
    // A Zoom or Jitsi recording is a picture plus a voice. Both are accepted and
    // the picture is dropped before transcription, never sent to the model.
    'video/mp4': 'mp4',
    'video/webm': 'webm'
};

function prjRecordingLimit(env) {
    // A deployment (or a test) may lower the ceiling without touching code.
    const mb = Number(env && env.PRJ_MAX_RECORDING_MB);
    return (isFinite(mb) && mb > 0 && mb <= 500) ? Math.round(mb * 1024 * 1024) : PRJ_MAX_RECORDING_BYTES;
}

function prjTranscribeLimit(env) {
    const kb = Number(env && env.PRJ_TRANSCRIBE_KB);
    return (isFinite(kb) && kb > 0) ? Math.round(kb * 1024) : PRJ_MAX_TRANSCRIBE_BYTES;
}

function prjChunkLimit(env) {
    const kb = Number(env && env.PRJ_CHUNK_KB);
    return (isFinite(kb) && kb > 0) ? Math.round(kb * 1024) : PRJ_CHUNK_BYTES;
}

// The single-shot route holds every piece plus its base64 copy at once. A Worker
// cannot do that for an hour of audio, so files past this ceiling are told to use
// the stepped route instead of dying halfway through the request.
const PRJ_ONESHOT_MAX_BYTES = 32 * 1024 * 1024;

function prjOneShotLimit(env) {
    const mb = Number(env && env.PRJ_ONESHOT_MAX_MB);
    return (isFinite(mb) && mb > 0) ? Math.round(mb * 1024 * 1024) : PRJ_ONESHOT_MAX_BYTES;
}

// How many pieces one step call takes. Two keeps a single request short enough to
// finish well inside the platform's limits, even when the model is slow.
function prjStepPieces(env) {
    const n = Number(env && env.PRJ_STEP_PIECES);
    if (!isFinite(n) || n < 1) return 2;
    return Math.min(4, Math.round(n));
}

async function prjWhisper(env, bytes) {
    const result = await env.AI.run('@cf/openai/whisper', { audio: prjBytesToBase64(bytes) });
    return (result && result.text ? String(result.text) : '').trim();
}

// ---------------------------------------------------------------------------
// A transcript is not an invoice. These helpers turn one into a draft: the model
// reads a rubric, every figure it returns is checked against the price book, and
// arithmetic happens here, not in the model.
const PRJ_AI_MODEL_DEFAULT = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const PRJ_PRICE_SERVICE_KEYS = ['cloud-software', 'mobile-web', 'enterprise', 'automation-ai',
    'finance-governance', 'cloud-security', 'identity', 'web-design', 'ecommerce'];
const PRJ_ANALYZE_CHARS = 24000;

function prjAiModel(env) {
    const configured = String((env && env.PRJ_AI_MODEL) || '').trim();
    return configured || PRJ_AI_MODEL_DEFAULT;
}

async function prjPriceBook(env) {
    return prjDbAll(env,
        'SELECT code, service_key, kind, label_ar, label_en, unit, amount_cents, vat_rate_bp, needs_price, match_terms, '
        + 'market_low_cents, market_high_cents, market_note '
        + 'FROM price_items WHERE active = 1 ORDER BY sort_order, code', []);
}

// The rubric is written down, not implied: quote the client's words, name the
// need, attach a service area, then either a catalog code or a gap. A model left
// to choose its own shape returns prose, and prose cannot be validated.
function prjAnalyzePrompt(transcript, context) {
    const catalog = context.catalog.map(function (item) {
        return '- ' + item.code + ' | ' + item.label_ar + ' | ' + item.unit
            + ' | ' + (item.amount_cents / 100).toFixed(2) + ' EUR';
    }).join('\n');
    return [
        'أنت محلل متطلبات في شركة S&R CoreSync. اقرأ نص مقابلة العميل واستخرج المتطلبات.',
        'أعد JSON فقط، بلا شرح ولا علامات تنسيق، بهذا الشكل:',
        '{"summary":"ملخص عربي من 2-4 أسطر","requirements":[{"quote":"جملة من النص حرفياً","need":"المتطلب بصياغة عربية","serviceKey":"أحد المفاتيح المسموحة","code":"كود من قائمة الأسعار أو null","qty":1,"note":""}],"gaps":["ما طلبه العميل وليس في القائمة"]}',
        'المفاتيح المسموحة: ' + PRJ_PRICE_SERVICE_KEYS.join(', ') + '.',
        'قواعد صارمة:',
        '1) لا تخترع كوداً. اختر أقرب بند من القائمة لكل طلب. وإن لم يوجد بند مطابق فاستخدم module_custom بكميات تقديرية (qty بين 1 و 6) واكتب في note سبب التقدير.',
        '2) qty عدد صحيح بين 1 و 20.',
        '3) quote جملة موجودة حرفياً في النص، لا تتجاوز 300 حرف.',
        '4) لا تضع أي رقم سعر في الإجابة؛ الأسعار تُقرأ من القائمة.',
        '5) المتطلبات المتكررة تُدمج في متطلب واحد بكمية أكبر.',
        '6) gaps للأشياء الخارجة عن نطاق البرمجيات فقط (شراء أجهزة، تراخيص طرف ثالث، توظيف)، وليس لعمل برمجي لم تجد له بنداً.',
        'قائمة الأسعار (code | الاسم | الوحدة | السعر):',
        catalog,
        context.projectServiceKey ? 'تصنيف المشروع الحالي: ' + context.projectServiceKey : '',
        '--- نص المقابلة ---',
        transcript
    ].filter(Boolean).join('\n');
}

function prjJsonFromModel(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    try {
        const parsed = JSON.parse(raw.slice(start, end + 1));
        return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (error) {
        return null;
    }
}

function prjClampText(value, max) {
    return cleanText(value, max);
}

// A project accumulates points across files and days. Reading a second file has
// to add to the plan, not replace it — so the points already on the client's last
// draft are carried in, unless the new text already covers the same need.
async function prjCarryForward(env, projectId, incoming) {
    const list = Array.isArray(incoming) ? incoming.slice() : [];
    // Only a client dossier accumulates. A meeting is read in isolation, as it
    // always was; a folder with a company's name is what adds up.
    const project = await prjDbFirst(env,
        'SELECT client_name FROM projects WHERE project_id = ? LIMIT 1', [projectId]);
    if (!project || !project.client_name) return { requirements: list, carried: 0 };
    const seen = new Set();
    for (const item of list) seen.add(prjNeedKey(item && item.need));
    const row = await prjDbFirst(env,
        'SELECT requirements_json FROM proforma_drafts WHERE project_id = ? ORDER BY created_at DESC LIMIT 1',
        [projectId]);
    if (!row || !row.requirements_json) return { requirements: list, carried: 0 };
    let parsed = null;
    try { parsed = JSON.parse(row.requirements_json); } catch (error) { parsed = null; }
    const older = parsed && Array.isArray(parsed.requirements) ? parsed.requirements : [];
    let carried = 0;
    for (const item of older) {
        if (!item || !item.need) continue;
        // A point the old book could not price is not carried: the catalogue can
        // price it now, and the new reading of the file will say it better.
        if (!item.code) continue;
        const key = prjNeedKey(item.need);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        list.push({
            quote: prjClampText(item.quote, 400), need: prjClampText(item.need, 300),
            serviceKey: prjClampText(item.serviceKey, 40),
            code: item.code ? prjClampText(item.code, 60) : null,
            qty: Number(item.qty) || 1, note: prjClampText(item.note, 300), carried: true
        });
        carried += 1;
    }
    return { requirements: list, carried: carried };
}

// What the plan is mostly about. The model answers per requirement; the project
// label is just the biggest share of them, never a guess made before reading.
function prjDominantService(requirements) {
    const tally = new Map();
    for (const item of requirements || []) {
        const key = item && item.serviceKey;
        if (PRJ_SERVICE_KEYS.indexOf(key) === -1) continue;
        tally.set(key, (tally.get(key) || 0) + 1);
    }
    let best = null;
    let bestCount = 0;
    for (const entry of tally) {
        if (entry[1] > bestCount) { best = entry[0]; bestCount = entry[1]; }
    }
    return best;
}

// The sentence a term sits in, so the plan can show the client's own words and
// not a snippet cut mid-thought.
function prjQuoteAround(text, term) {
    const source = String(text || '');
    const parts = source.split(/[\n\r.\u061F!\u061B]+/);
    const needle = prjFoldArabic(term);
    for (const part of parts) {
        if (!part || !part.trim()) continue;
        if (prjFoldArabic(part).indexOf(needle) !== -1) return prjClampText(part.trim(), 300);
    }
    const at = source.toLowerCase().indexOf(String(term).toLowerCase());
    return prjClampText(at >= 0 ? source.slice(Math.max(0, at - 80), at + 120) : term, 300);
}

// A model reads the document, and it also forgets lines. This sweep is
// deterministic: if the client's text names a catalogue item in one of its own
// words, the point is on the plan whether or not the model picked it up. A
// mentioned request is never absent, and never unpriced.
function prjSweepMentions(text, requirements, catalog) {
    const list = Array.isArray(requirements) ? requirements.slice() : [];
    const source = String(text || '');
    if (!source.trim()) return { requirements: list, added: 0 };
    const folded = prjFoldArabic(source);
    const covered = new Set();
    for (const item of list) if (item && item.code) covered.add(String(item.code));
    let added = 0;
    for (const item of catalog) {
        if (!item || !item.code || covered.has(item.code)) continue;
        const raw = String(item.match_terms || '').trim();
        if (!raw) continue;
        const terms = raw.split(',').map(function (t) { return t.trim(); }).filter(Boolean);
        let hit = null;
        for (const term of terms) {
            const needle = prjFoldArabic(term);
            if (!needle) continue;
            if (folded.indexOf(needle) !== -1) { hit = term; break; }
        }
        if (!hit) continue;
        list.push({
            quote: prjQuoteAround(source, hit),
            need: prjClampText(item.label_ar, 300),
            serviceKey: item.service_key,
            code: item.code,
            qty: 1,
            note: 'أُضيفت من نص الملف آلياً (' + prjClampText(hit, 60) + ') — راجعها',
            auto: true
        });
        covered.add(item.code);
        added += 1;
    }
    return { requirements: list, added: added };
}

// A finding from the coverage pass is a sentence, not a code. It is matched
// against the catalogue's own terms first; a real capability with no named item
// is priced as one build module, and a restatement of something already in the
// plan is dropped rather than double-billed.
async function prjManualCarry(env, projectId, requirements) {
    const list = Array.isArray(requirements) ? requirements.slice() : [];
    const covered = new Set();
    for (const item of list) if (item && item.code) covered.add(String(item.code));
    const previous = await prjDbFirst(env,
        'SELECT requirements_json FROM proforma_drafts WHERE project_id = ? '
        + 'ORDER BY created_at DESC LIMIT 1', [projectId]);
    if (!previous) return list;
    let stored = {};
    try { stored = JSON.parse(previous.requirements_json) || {}; } catch (error) { return list; }
    const rows = Array.isArray(stored.requirements) ? stored.requirements : [];
    for (const row of rows) {
        if (!row || row.manual !== true || !row.code || covered.has(String(row.code))) continue;
        list.push(row);
        covered.add(String(row.code));
    }
    return list;
}

function prjFillUncovered(findings, requirements, catalog) {
    const list = Array.isArray(requirements) ? requirements.slice() : [];
    const seen = new Set();
    for (const item of list) seen.add(prjFoldArabic(String((item && item.need) || '')));
    const withTerms = catalog.filter(function (item) { return item && item.match_terms; });
    const hasCustom = catalog.some(function (item) { return item && item.code === 'module_custom'; });
    let added = 0;
    for (const finding of findings || []) {
        if (added >= 3) break;
        const need = prjClampText(finding && finding.need, 200);
        if (!need) continue;
        const folded = prjFoldArabic(need);
        if (!folded || seen.has(folded)) continue;
        let code = null;
        for (const item of withTerms) {
            const terms = String(item.match_terms).split(',')
                .map(function (t) { return t.trim(); }).filter(Boolean);
            if (terms.some(function (term) { return folded.indexOf(prjFoldArabic(term)) !== -1; })) {
                code = item.code;
                break;
            }
        }
        if (!code) {
            if (!hasCustom) continue;
            code = 'module_custom';
        }
        list.push({
            quote: need, need: need, serviceKey: null, code: code, qty: 1,
            note: 'استُخرجت من فحص التغطية لتكتمل الخطة', auto: true
        });
        seen.add(folded);
        added += 1;
    }
    return { requirements: list, added: added };
}

// The same arithmetic as the draft builder, for a plan that came back from the
// store: the market position must not depend on which path produced the plan.
function prjMarketFromLines(lines) {
    const rows = Array.isArray(lines) ? lines : [];
    let low = 0;
    let high = 0;
    let count = 0;
    let below = 0;
    let subtotal = 0;
    for (const line of rows) {
        const qty = Number(line.qty) || 1;
        subtotal += Number(line.lineTotalCents) || 0;
        if (line.marketLowCents && line.marketHighCents) {
            low += line.marketLowCents * qty;
            high += line.marketHighCents * qty;
            count += 1;
            if ((Number(line.lineTotalCents) || 0) <= (line.marketLowCents + line.marketHighCents) / 2 * qty) {
                below += 1;
            }
        }
    }
    return count ? {
        lineCount: count, lowCents: low, highCents: high,
        belowMedian: below, savingCents: Math.max(0, high - subtotal)
    } : null;
}

// The model proposes codes; the book decides. A need whose code is missing, or
// names something not in the book, is priced as build modules — the owner's rule
// is that no point leaves the plan unpriced, and an estimate says so out loud.
function prjPriceEveryNeed(requirements, catalog) {
    const byCode = new Map();
    for (const item of catalog) byCode.set(item.code, item);
    const fallback = byCode.has('module_custom') && byCode.get('module_custom').kind === 'package'
        ? 'module_custom' : null;
    // The model sometimes puts an item code where the service key belongs. The
    // book knows which service an item belongs to, so the answer is repaired from
    // the catalogue instead of failing the whole plan over a label.
    function serviceOf(raw, item) {
        const given = prjClampText(raw && raw.serviceKey, 40);
        if (PRJ_PRICE_SERVICE_KEYS.indexOf(given) !== -1) return given;
        if (item && PRJ_PRICE_SERVICE_KEYS.indexOf(item.service_key) !== -1) return item.service_key;
        const byNamedCode = byCode.get(given);
        if (byNamedCode && PRJ_PRICE_SERVICE_KEYS.indexOf(byNamedCode.service_key) !== -1) {
            return byNamedCode.service_key;
        }
        return 'cloud-software';
    }
    const out = [];
    let estimated = 0;
    for (const raw of Array.isArray(requirements) ? requirements : []) {
        if (!raw || !raw.need) { out.push(raw); continue; }
        const code = raw.code ? String(raw.code) : '';
        const item = code ? byCode.get(code) : null;
        const usable = item && item.kind === 'package';
        if (usable) {
            // An item that exists only to hold an estimate is still an estimate:
            // the client reads the flag, not the code.
            const isEstimate = raw.estimated === true || code === fallback;
            out.push(Object.assign({}, raw, {
                code: code,
                serviceKey: serviceOf(raw, item),
                estimated: isEstimate || undefined
            }));
            if (isEstimate) estimated += 1;
            continue;
        }
        if (!fallback) { out.push(Object.assign({}, raw, { code: null })); continue; }
        let qty = Number(raw.qty);
        if (!isFinite(qty) || qty < 1) qty = 1;
        qty = Math.min(6, Math.round(qty));
        const why = prjClampText(raw.note, 160);
        out.push(Object.assign({}, raw, {
            code: fallback,
            qty: qty,
            serviceKey: serviceOf(raw, byCode.get(fallback)),
            estimated: true,
            note: prjClampText((why ? why + ' — ' : '') + 'تقدير: لا يوجد بند صريح لهذا الطلب', 300)
        }));
        estimated += 1;
    }
    return { requirements: out, estimated: estimated };
}

// Every number in a draft is computed here from the book. The model contributes
// requirements and codes; it never contributes a figure that reaches the client.
function prjBuildDraft(analysis, catalog) {
    const byCode = new Map();
    for (const item of catalog) byCode.set(item.code, item);
    const requirements = analysis && Array.isArray(analysis.requirements) ? analysis.requirements : null;
    if (!requirements) return { error: 'schema', detail: 'الإجابة بلا قائمة متطلبات.' };
    if (requirements.length > 120) return { error: 'schema', detail: 'عدد المتطلبات أكبر من الحد.' };

    const kept = [];
    const estimateCode = byCode.get('module_custom') ? 'module_custom' : null;
    const lines = new Map();
    for (const raw of requirements) {
        if (!raw || typeof raw !== 'object') return { error: 'schema', detail: 'متطلب بلا شكل صحيح.' };
        const need = prjClampText(raw.need, 300);
        if (!need) return { error: 'schema', detail: 'متطلب بلا وصف.' };
        const serviceKey = prjClampText(raw.serviceKey, 40);
        // A point whose service label is wrong is still a point. The book knows
        // the service of every item it prices, so the label is repaired here: the
        // plan must not fail over a name when the price is known.
        const code = raw.code === null || raw.code === undefined || raw.code === ''
            ? null : prjClampText(raw.code, 60);
        const named = code ? byCode.get(code) : null;
        let service = serviceKey;
        if (PRJ_PRICE_SERVICE_KEYS.indexOf(service) === -1) {
            if (named && PRJ_PRICE_SERVICE_KEYS.indexOf(named.service_key) !== -1) {
                service = named.service_key;
            } else if (byCode.has(serviceKey)
                && PRJ_PRICE_SERVICE_KEYS.indexOf(byCode.get(serviceKey).service_key) !== -1) {
                service = byCode.get(serviceKey).service_key;
            } else {
                service = 'cloud-software';
            }
        }
        let qty = Number(raw.qty);
        if (!isFinite(qty)) qty = 1;
        qty = Math.round(qty);
        if (qty < 1) qty = 1;
        if (qty > 20) qty = 20;
        // An item the book cannot price is not a reason to lose the plan: it is
        // kept as a point without a line, and named in the gaps.
        let item = named && named.kind === 'package' ? named : null;
        if (code && !item) {
            kept.push({
                quote: prjClampText(raw.quote, 400),
                need: need,
                serviceKey: service,
                code: null,
                qty: qty,
                note: prjClampText(raw.note, 300),
                carried: raw.carried === true || undefined,
                estimated: raw.estimated === true || undefined
            });
            continue;
        }
        kept.push({
            quote: prjClampText(raw.quote, 400),
            need: need,
            serviceKey: service,
            code: item ? code : null,
            qty: qty,
            note: prjClampText(raw.note, 300),
            // Where a point came from matters to the person reading the plan:
            // this one was carried in from an earlier file, not read today.
            carried: raw.carried === true || undefined,
            // A point the sweep found in the text, not one the model returned.
            auto: raw.auto === true || undefined,
            // A line the owner put there himself — the website he heard in the
            // meeting. It must survive a re-read of the file, so the flag travels
            // with the point all the way into the stored draft.
            manual: raw.manual === true || undefined,
            estimated: raw.estimated === true || undefined
        });
        if (item) {
            const current = lines.get(code) || { item: item, qty: 0 };
            // Re-reading a file must not double a line. Two sentences that name
            // the same item are one purchase, so the larger quantity wins — except
            // for the estimate item, where two different vague requests really are
            // two pieces of work.
            if (code === estimateCode) {
                current.qty = Math.min(6, current.qty + qty);
            } else {
                current.qty = Math.max(current.qty, qty);
            }
            if (raw.estimated === true) current.estimated = true;
            lines.set(code, current);
        }
    }

    const priced = Array.from(lines.values()).map(function (entry) {
        const amount = Number(entry.item.amount_cents) || 0;
        return {
            code: entry.item.code,
            labelAr: entry.item.label_ar,
            labelEn: entry.item.label_en,
            unit: entry.item.unit,
            qty: entry.qty,
            amountCents: amount,
            vatRateBp: Number(entry.item.vat_rate_bp) || 0,
            lineTotalCents: amount * entry.qty,
            needsPrice: Number(entry.item.needs_price) === 1,
            // What the market charges for the same deliverable: the client can see
            // whether the number is competitive instead of being told it is.
            marketLowCents: Number(entry.item.market_low_cents) || undefined,
            marketHighCents: Number(entry.item.market_high_cents) || undefined,
            marketNote: entry.item.market_note || undefined,
            // A line built on an estimate is marked so the client reads a number
            // that is honest about what it is.
            estimated: entry.estimated === true || undefined
        };
    });
    priced.sort(function (a, b) { return a.code < b.code ? -1 : (a.code > b.code ? 1 : 0); });

    let subtotal = 0;
    let vat = 0;
    const rates = new Set();
    // Where the plan sits against the market, counted per line that has a band.
    let bandLow = 0;
    let bandHigh = 0;
    let bandLines = 0;
    let belowMedian = 0;
    for (const line of priced) {
        subtotal += line.lineTotalCents;
        vat += Math.round(line.lineTotalCents * line.vatRateBp / 10000);
        rates.add(line.vatRateBp);
        if (line.marketLowCents && line.marketHighCents) {
            bandLow += line.marketLowCents * line.qty;
            bandHigh += line.marketHighCents * line.qty;
            bandLines += 1;
            if (line.lineTotalCents <= (line.marketLowCents + line.marketHighCents) / 2 * line.qty) {
                belowMedian += 1;
            }
        }
    }
    const gaps = Array.isArray(analysis.gaps)
        ? analysis.gaps.map(function (g) { return prjClampText(g, 300); }).filter(Boolean).slice(0, 30)
        : [];
    // A point the book cannot price must not disappear between the plan and the
    // client. The model usually lists it as a gap; when it does not, it is added
    // here, so every point the client asked for is visible somewhere.
    const seenGaps = new Set();
    for (const gap of gaps) {
        seenGaps.add(prjNeedKey(gap));
        // The note added below carries the need inside it; both spellings are the
        // same point, so both must count as "already said".
        const prefix = 'بلا بند في قائمة الأسعار: ';
        if (gap.indexOf(prefix) === 0) seenGaps.add(prjNeedKey(gap.slice(prefix.length)));
    }
    for (const item of kept) {
        if (!item || item.code) continue;
        const key = prjNeedKey(item.need);
        if (!item.need || seenGaps.has(key)) continue;
        seenGaps.add(key);
        gaps.push('بلا بند في قائمة الأسعار: ' + item.need);
    }

    return {
        summary: prjClampText(analysis.summary, 1200),
        requirements: kept,
        gaps: gaps,
        lines: priced,
        subtotalCents: subtotal,
        vatCents: vat,
        totalCents: subtotal + vat,
        vatRateBp: rates.size === 1 ? Array.from(rates)[0] : 2100,
        needsPricing: priced.length === 0 || priced.some(function (l) { return l.needsPrice; }),
        // A plan that cannot say where it sits against the market is a number
        // without an argument behind it.
        market: bandLines ? {
            lineCount: bandLines,
            lowCents: bandLow,
            highCents: bandHigh,
            belowMedian: belowMedian,
            savingCents: Math.max(0, bandHigh - subtotal)
        } : null
    };
}

// Workers AI answers text models as { response: "..." } and chat models as
// { response: {...}, choices: [{ message: { content: "..." } }] }. String() on
// the object yields "[object Object]", which parses as nothing — so every real
// analysis failed while the mocks (a string in response) passed. Read the text
// wherever the shape puts it, and stringify an object answer into valid JSON.
function prjAiText(result) {
    if (!result) return '';
    if (typeof result.response === 'string') return result.response;
    if (typeof result.text === 'string') return result.text;
    const choice = result.choices && result.choices[0] && result.choices[0].message;
    if (choice && typeof choice.content === 'string') return choice.content;
    if (result.response && typeof result.response === 'object') return JSON.stringify(result.response);
    return '';
}

async function prjAnalyzeTranscript(env, transcript, context) {
    const model = prjAiModel(env);
    const prompt = prjAnalyzePrompt(transcript, context);
    const result = await env.AI.run(model, {
        messages: [
            { role: 'system', content: 'تجيب بـJSON صالح فقط، دون أي نص إضافي.' },
            { role: 'user', content: prompt }
        ],
        max_tokens: 2048,
        // Zero: the same file read twice must give the same list. A creative
        // reading is a price that moves without anyone changing anything.
        temperature: 0
    });
    return { model: model, text: prjAiText(result) };
}

// A transcript that fits in one call is sent as one call. A long interview is cut
// on sentence boundaries, analysed piece by piece, and merged here — because
// analysing the first 24k characters of a 45k transcript loses the second half of
// what the client asked for, and the coverage pass cannot report what it was never
// shown.
const PRJ_SEGMENT_OVERLAP = 400;

function prjAnalyzeSegmentCap(env) {
    const n = Number(env && env.PRJ_ANALYZE_SEGMENTS);
    if (!isFinite(n) || n < 1) return 4;
    return Math.min(12, Math.round(n));
}

function prjSegments(text, size) {
    const source = String(text || '');
    if (source.length <= size) return [source];
    const out = [];
    let at = 0;
    // The loop always advances by at least 60% of the window, so it terminates
    // without an arbitrary part cap that would drop the tail silently.
    while (at < source.length) {
        let end = Math.min(source.length, at + size);
        if (end < source.length) {
            // Cut on a paragraph, then a sentence, then any space: a requirement
            // split across two calls is a requirement neither call can price.
            const floor = at + Math.floor(size * 0.6);
            let cut = -1;
            for (const mark of ['\n\n', '\n', '. ', '؟ ', '! ', '، ', ' ']) {
                const idx = source.lastIndexOf(mark, end);
                if (idx >= floor) { cut = idx + mark.length; break; }
            }
            if (cut > 0) end = cut;
        }
        out.push(source.slice(at, end));
        if (end >= source.length) break;
        const next = end - PRJ_SEGMENT_OVERLAP;
        at = next > at ? next : end;
    }
    return out;
}

function prjNeedKey(text) {
    return prjFoldArabic(text).replace(/[0-9]+/g, '#').slice(0, 160);
}

// Two segments that both hear "ربط Exact" are one requirement, not two invoices.
function prjMergeAnalyses(parts) {
    const requirements = [];
    const gaps = [];
    const seen = new Set();
    const seenGaps = new Set();
    let summary = '';
    let sawRequirements = false;
    for (const part of parts) {
        if (!part) continue;
        if (!summary && typeof part.summary === 'string') summary = part.summary;
        if (Array.isArray(part.requirements)) sawRequirements = true;
        for (const raw of Array.isArray(part.requirements) ? part.requirements : []) {
            const need = prjClampText(raw && raw.need, 300);
            if (!need) continue;
            const key = prjNeedKey(need);
            if (!key || seen.has(key)) continue;
            seen.add(key);
            requirements.push(raw);
        }
        for (const gap of Array.isArray(part.gaps) ? part.gaps : []) {
            const text = prjClampText(gap, 300);
            if (!text) continue;
            const key = prjNeedKey(text);
            if (!key || seenGaps.has(key)) continue;
            seenGaps.add(key);
            gaps.push(text);
        }
    }
    // A reply that never carried a requirements list stays invalid; an empty list
    // is a different answer and must not be turned into one.
    return { summary: prjClampText(summary, 1200), requirements: sawRequirements ? requirements : null, gaps: gaps };
}

function prjMergeCoverage(results) {
    const uncovered = [];
    const seen = new Set();
    let checkedSegments = 0;
    let failedSegments = 0;
    for (const result of results) {
        if (!result || !result.checked) { failedSegments += 1; continue; }
        checkedSegments += 1;
        for (const item of result.uncovered || []) {
            const key = prjNeedKey(item.need || item.quote || '');
            if (!key || seen.has(key)) continue;
            seen.add(key);
            uncovered.push(item);
        }
    }
    return {
        checked: failedSegments === 0 && checkedSegments > 0,
        complete: failedSegments === 0 && uncovered.length === 0,
        uncovered: uncovered,
        segmentsChecked: checkedSegments,
        segmentsFailed: failedSegments,
        error: results.length === 1 && results[0] && results[0].error ? results[0].error : undefined
    };
}

// One door for both transitions so the allowed edges are written once:
// draft → reviewed → approved. Approving straight from draft is refused; a draft
// that nobody checked is not an approved proforma.
// Arabic is written with optional diacritics and interchangeable alef/ya/ta
// forms. A quote check that ignores that is a quote check that lies.
function prjFoldArabic(text) {
    return String(text || '')
        .replace(/[\u064B-\u0652\u0640]/g, '')
        .replace(/[\u0623\u0625\u0622]/g, '\u0627')
        .replace(/\u0649/g, '\u064A')
        .replace(/\u0629/g, '\u0647')
        .replace(/[^\p{L}\p{N} ]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

// The second pass does one job: find what the client asked for that no line and
// no gap accounts for. It never prices and never picks a code, so it cannot
// disagree with the book — it can only disagree with the coverage.
function prjCoveragePrompt(transcript, draft) {
    const lines = draft.lines.length
        ? draft.lines.map(function (line) { return '- ' + line.code + ' | ' + line.labelAr + ' × ' + line.qty; }).join('\n')
        : '(لا بنود)؛';
    const gaps = draft.gaps.length
        ? draft.gaps.map(function (g) { return '- ' + g; }).join('\n')
        : '(لا فراغات)';
    return [
        'أنت مراجع تغطية. مهمتك الوحيدة: اكتشاف ما طلبه العميل ولم يُغطَّ بأي بند ولا فراغ.',
        'لا تسعّر، ولا تقترح أكواداً، ولا تعيد صياغة البنود.',
        'أعد JSON فقط: {"uncovered":[{"need":"الحاجة","quote":"جملة حرفية من النص","why":"لماذا لم يغطها بند ولا فراغ"}],"complete":true}',
        'قواعد صارمة:',
        '1) quote مقتطع حرفي من النص، وإلا تُهمل الحاجة.',
        '2) لا تكرر ما يغطيه بند أو فراغ.',
        '3) الميزانية والموعد والتفضيلات ليست خدمات — لا تذكرها.',
        '4) إن كان كل شيء مغطى: uncovered فارغة و complete = true.',
        'البنود المختارة:', lines,
        'الفراغات المسجّلة:', gaps,
        '--- نص المقابلة ---', transcript
    ].join('\n');
}

async function prjCoverageCheck(env, transcript, draft, model) {
    const folded = prjFoldArabic(transcript);
    let text = '';
    try {
        const result = await env.AI.run(model, {
            messages: [
                { role: 'system', content: 'تجيب بـJSON صالح فقط، دون أي نص إضافي.' },
                { role: 'user', content: prjCoveragePrompt(transcript, draft) }
            ],
            max_tokens: 1024,
            temperature: 0
        });
        text = prjAiText(result);
    } catch (error) {
        return { checked: false, error: 'coverage-call-failed' };
    }
    const parsed = prjJsonFromModel(text);
    if (!parsed || !Array.isArray(parsed.uncovered)) {
        return { checked: false, error: 'coverage-unparsed' };
    }
    const kept = [];
    for (const raw of parsed.uncovered.slice(0, 20)) {
        const need = prjClampText(raw && raw.need, 300);
        const quote = prjClampText(raw && raw.quote, 400);
        if (!need || !quote) continue;
        // A need the transcript does not contain is not a finding, it is noise.
        if (!folded.includes(prjFoldArabic(quote))) continue;
        kept.push({ need: need, quote: quote, why: prjClampText(raw && raw.why, 300) });
    }
    return { checked: true, complete: kept.length === 0, uncovered: kept };
}

async function prjProformaTransition(env, request, route, principal, cors, target) {
    if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
    if (target === 'approved' && !prjRoleAllows(principal.staffRole, 'money')) {
        return prjJson({
            status: 'error', error: 'forbidden',
            detail: 'دورك لا يسمح باعتماد العرض. اطلب من المالك أو المدير.'
        }, 403, cors);
    }
    const draft = await prjDbFirst(env,
        'SELECT draft_id, project_id, session_id, status, requirements_json FROM proforma_drafts '
        + 'WHERE draft_id = ? LIMIT 1',
        [route.draftId]);
    if (!draft) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
    const membership = await prjMembership(env, draft.project_id, principal);
    if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
    if (target === 'reviewed' && draft.status !== 'draft') {
        return prjJson({
            status: 'error', error: 'invalid-transition',
            detail: 'المسودة ليست في حالة تسمح بالمراجعة (الحالة: ' + draft.status + ').'
        }, 409, cors);
    }
    if (target === 'approved' && draft.status !== 'reviewed') {
        return prjJson({
            status: 'error', error: 'invalid-transition',
            detail: 'لا يُعتمد إلا مسودة راجعها إنسان أولاً (الحالة: ' + draft.status + ').'
        }, 409, cors);
    }
    // A coverage warning is not a blocker by itself; ignoring it silently is.
    // Approving a draft with uncovered needs requires the caller to say, in the
    // request, that a human read them.
    if (target === 'approved') {
        let coverage = null;
        try {
            coverage = (JSON.parse(draft.requirements_json || '{}') || {}).coverage || null;
        } catch (error) {
            coverage = null;
        }
        // Partial coverage (one segment failed) still can carry uncovered needs from
        // the segments that answered; a human must acknowledge those too.
        const uncovered = coverage && Array.isArray(coverage.uncovered)
            ? coverage.uncovered : [];
        if (uncovered.length) {
            const body = await prjReadJson(request, 2048);
            const ack = !body.error && body.payload && body.payload.ackCoverage === true;
            if (!ack) {
                return prjJson({
                    status: 'error',
                    error: 'unreviewed-coverage',
                    detail: 'المسودة فيها ' + uncovered.length + ' حاجة/حاجات طلبها العميل ولم يغطها بند ولا فراغ. '
                        + 'راجعها ثم أعد الاعتماد مع تأكيد المراجعة.',
                    uncovered: uncovered
                }, 409, cors);
            }
        }
    }
    const now = new Date().toISOString();
    const who = principal.issuer + ':' + principal.subject;
    const sql = target === 'reviewed'
        ? 'UPDATE proforma_drafts SET status = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ? '
            + "WHERE draft_id = ? AND status = 'draft'"
        : 'UPDATE proforma_drafts SET status = ?, approved_at = ?, approved_by = ?, updated_at = ? '
            + "WHERE draft_id = ? AND status = 'reviewed'";
    const done = await prjDbRunCount(env, sql, [target, now, who, now, draft.draft_id]);
    if (!done || !done.ok) return prjJson({ status: 'error', error: 'transition-failed' }, 503, cors);
    if (!done.changes) {
        return prjJson({ status: 'error', error: 'invalid-transition' }, 409, cors);
    }
    if (target === 'approved' && draft.session_id) {
        await prjDbRun(env,
            "UPDATE proforma_drafts SET status = 'superseded', updated_at = ? "
            + "WHERE session_id = ? AND draft_id <> ? AND status = 'approved'",
            [now, draft.session_id, draft.draft_id]);
    }
    await prjLog(env, draft.project_id, principal, 'view', null);
    if (principal.staffRole) {
        await prjEvent(env, { email: principal.subject, role: principal.staffRole },
            target === 'approved' ? 'approve' : 'review', draft.project_id, draft.draft_id);
    }
    return prjJson({ status: 'success', draftId: draft.draft_id, draftStatus: target }, 200, cors);
}

function prjEnabled(env) {
    return String((env && env.PROJECTS_ENABLED) || '') === '1';
}

function prjSecret(env) {
    const value = env && env.SESSION_SECRET;
    return (typeof value === 'string' && value.length >= 32) ? value : '';
}

function prjRandomHex(bytes) {
    const buffer = new Uint8Array(bytes);
    crypto.getRandomValues(buffer);
    return Array.from(buffer).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
}

async function prjSha256Hex(input) {
    const data = typeof input === 'string' ? new TextEncoder().encode(input) : input;
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
}

// ---- VirusTotal: the hash goes out, the file only when the hash is unknown ---
// A scan that is not free is a scan that gets skipped, so the shape here is
// dictated by the free tier (4 requests a minute, 500 a day): ask by SHA-256
// first — a document the provider has seen costs one request and the bytes
// never leave the bucket — and upload only when nobody has seen them before.
// Every outcome that is not "clean" leaves the file quarantined, because the
// one thing this must never do is let an unchecked file through when the
// provider is down, out of quota, or not configured.
const PRJ_VT_HOST = 'https://www.virustotal.com/api/v3';
const PRJ_VT_DAILY_LIMIT = 450;
const PRJ_VT_MINUTE_LIMIT = 4;
const PRJ_VT_CACHE_TTL = 604800;

function prjVtConfigured(env) {
    return !!(env && env.VIRUSTOTAL_API_KEY);
}

// One counter per minute and one per day, both in KV so the limit survives a
// cold start. A counter that cannot be written is treated as "allowed": the
// provider's own 429 is the backstop, and refusing to scan because KV hiccuped
// would quarantine documents for no reason.
async function prjVtBudget(env, bucket, limit, ttl) {
    if (!env.LEADS) return true;
    const key = 'vt:' + bucket;
    const used = Number(await env.LEADS.get(key)) || 0;
    if (used >= limit) return false;
    try {
        await env.LEADS.put(key, String(used + 1), { expirationTtl: ttl });
    } catch (error) { /* the provider limit still applies */ }
    return true;
}

function prjVtMinuteKey() {
    return 'm:' + Math.floor(Date.now() / 60000);
}

function prjVtDayKey() {
    return 'd:' + new Date().toISOString().slice(0, 10);
}

// A single engine flagging a file is enough for "infected": when 70 engines
// disagree with 69 of their peers, the cheap side of that bet is to stop.
function prjVtVerdict(stats) {
    const malicious = Number(stats && stats.malicious) || 0;
    const suspicious = Number(stats && stats.suspicious) || 0;
    const undetected = Number(stats && stats.undetected) || 0;
    const harmless = Number(stats && stats.harmless) || 0;
    if (malicious > 0 || suspicious >= 2) {
        return { verdict: 'infected', malicious: malicious, suspicious: suspicious };
    }
    const engines = malicious + suspicious + undetected + harmless;
    if (!engines) return { verdict: 'unknown', reason: 'no-engines' };
    return { verdict: 'clean', engines: engines };
}

// Off on purpose, and the owner confirmed it on [2026-12-08]: the provider's docs
// say a submitted sample's contents may be shared with premium customers, and a
// shared sample cannot be recalled. A client's document is not ours to hand to a
// public corpus; an unknown hash therefore waits for a person instead.
function prjVtUploadAllowed(env) {
    return String((env && env.VIRUSTOTAL_UPLOAD) || '') === '1';
}

async function prjVtLookup(env, sha256) {
    if (!prjVtConfigured(env)) return { verdict: 'unavailable', reason: 'no-key' };
    const hash = String(sha256 || '').toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(hash)) return { verdict: 'unavailable', reason: 'no-hash' };
    if (env.LEADS) {
        const cached = await env.LEADS.get('vt:hash:' + hash);
        if (cached) {
            try { return JSON.parse(cached); } catch (error) { /* stale, refetch */ }
        }
    }
    if (!(await prjVtBudget(env, prjVtMinuteKey(), PRJ_VT_MINUTE_LIMIT, 120))) {
        return { verdict: 'throttled', reason: 'minute' };
    }
    if (!(await prjVtBudget(env, prjVtDayKey(), PRJ_VT_DAILY_LIMIT, 90000))) {
        return { verdict: 'throttled', reason: 'daily' };
    }
    const doFetch = (env && env.VT_FETCH) || fetch;
    let response;
    try {
        response = await doFetch(PRJ_VT_HOST + '/files/' + hash, {
            headers: { 'x-apikey': String(env.VIRUSTOTAL_API_KEY) },
            signal: (typeof AbortSignal !== 'undefined' && AbortSignal.timeout)
                ? AbortSignal.timeout(8000) : undefined
        });
    } catch (error) {
        return { verdict: 'unavailable', reason: 'network' };
    }
    if (response.status === 404) return { verdict: 'unknown', reason: 'never-seen' };
    if (response.status === 401 || response.status === 403) {
        return { verdict: 'unavailable', reason: 'key-rejected' };
    }
    if (response.status === 429) return { verdict: 'throttled', reason: 'api' };
    if (!response.ok) return { verdict: 'unavailable', reason: 'http-' + response.status };
    const body = await response.json().catch(function () { return {}; });
    const stats = body && body.data && body.data.attributes && body.data.attributes.last_analysis_stats;
    const verdict = prjVtVerdict(stats);
    if (env.LEADS && (verdict.verdict === 'clean' || verdict.verdict === 'infected')) {
        try {
            await env.LEADS.put('vt:hash:' + hash,
                JSON.stringify(Object.assign({ at: new Date().toISOString() }, verdict)),
                { expirationTtl: PRJ_VT_CACHE_TTL });
        } catch (error) { /* a cache miss next time is not a failure */ }
    }
    return verdict;
}

// Uploading asks a second, sharper question than the hash lookup does, so it is
// attempted only when the answer was "nobody has seen this file". The reply is
// an analysis id, not a verdict: the verdict arrives later, by hash lookup, and
// until then the file stays quarantined.
async function prjVtSubmit(env, bytes, filename, mediaType) {
    if (!prjVtConfigured(env)) return { verdict: 'unavailable', reason: 'no-key' };
    if (!bytes || !bytes.byteLength) return { verdict: 'unavailable', reason: 'no-bytes' };
    if (!(await prjVtBudget(env, prjVtMinuteKey(), PRJ_VT_MINUTE_LIMIT, 120))) {
        return { verdict: 'throttled', reason: 'minute' };
    }
    if (!(await prjVtBudget(env, prjVtDayKey(), PRJ_VT_DAILY_LIMIT, 90000))) {
        return { verdict: 'throttled', reason: 'daily' };
    }
    const doFetch = (env && env.VT_FETCH) || fetch;
    let response;
    try {
        const form = new FormData();
        form.append('file', new Blob([bytes], { type: mediaType || 'application/octet-stream' }),
            filename || 'document');
        response = await doFetch(PRJ_VT_HOST + '/files', {
            method: 'POST',
            headers: { 'x-apikey': String(env.VIRUSTOTAL_API_KEY) },
            body: form,
            signal: (typeof AbortSignal !== 'undefined' && AbortSignal.timeout)
                ? AbortSignal.timeout(20000) : undefined
        });
    } catch (error) {
        return { verdict: 'unavailable', reason: 'network' };
    }
    if (response.status === 409) return { verdict: 'pending', reason: 'already-submitted' };
    if (response.status === 429) return { verdict: 'throttled', reason: 'api' };
    if (!response.ok) return { verdict: 'unavailable', reason: 'http-' + response.status };
    const body = await response.json().catch(function () { return {}; });
    return {
        verdict: 'pending',
        reason: 'submitted',
        analysisId: (body && body.data && body.data.id) || null
    };
}

// The one entry point uploads and approvals call: lookup, and submit only on a
// hash nobody has seen. Bytes are optional — the approval path passes them when
// it can read them back, the sweep never does.
async function prjScanDocument(env, sha256, bytes, filename, mediaType) {
    const lookup = await prjVtLookup(env, sha256);
    if (lookup.verdict === 'clean' || lookup.verdict === 'infected') return lookup;
    if (lookup.verdict === 'unknown' && bytes) {
        // Off by default on purpose: privacy.html promises no automatic external
        // analysis of a client's file, and that promise outranks a nicer queue.
        if (!prjVtUploadAllowed(env)) {
            return { verdict: 'unknown', reason: 'upload-disabled' };
        }
        const submitted = await prjVtSubmit(env, bytes, filename, mediaType);
        if (submitted.verdict === 'pending') return Object.assign({ sha256: sha256 }, submitted);
        return submitted;
    }
    return lookup;
}

// One mapping from verdict to (scan_status, scan_verdict, note), so the panel,
// the download gate and the log all read the same vocabulary. Only 'clean' is
// deliverable, and 'rejected' is the schema's own word for a file we refuse to
// hand over — the CHECK constraint on scan_status predates this work.
function prjScanFields(scan) {
    const verdict = (scan && scan.verdict) || 'unavailable';
    if (verdict === 'clean') {
        return {
            status: 'clean',
            verdict: 'clean',
            note: 'VirusTotal: ' + (Number(scan.engines) || 0) + ' محركاً، لا إصابة'
        };
    }
    if (verdict === 'infected') {
        return {
            status: 'rejected',
            verdict: 'infected',
            note: 'VirusTotal: ' + (Number(scan.malicious) || 0) + ' إصابة و'
                + (Number(scan.suspicious) || 0) + ' اشتباه'
        };
    }
    if (verdict === 'pending') {
        return { status: 'quarantined', verdict: 'pending', note: 'VirusTotal: أُرسل للفحص، النتيجة لم تصل بعد' };
    }
    if (scan && scan.reason === 'upload-disabled') {
        return { status: 'quarantined', verdict: 'unknown', note: 'VirusTotal: بصمة غير معروفة، والرفع الخارجي غير مفعّل' };
    }
    if (verdict === 'throttled') {
        return { status: 'quarantined', verdict: 'throttled', note: 'VirusTotal: تجاوزنا حد الطلبات، الفحص مؤجل' };
    }
    if (scan && scan.reason === 'no-key') {
        return { status: 'quarantined', verdict: 'unavailable', note: 'VirusTotal: المفتاح غير مضبوط' };
    }
    return { status: 'quarantined', verdict: 'unavailable', note: 'VirusTotal: ' + ((scan && scan.reason) || 'لا نتيجة') };
}

async function prjHmacHex(secret, message) {
    const key = await crypto.subtle.importKey(
        'raw', new TextEncoder().encode(secret),
        { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
    return Array.from(new Uint8Array(signature)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
}

function prjConstantTimeEqual(a, b) {
    const left = String(a || '');
    const right = String(b || '');
    if (left.length !== right.length) return false;
    let diff = 0;
    for (let i = 0; i < left.length; i++) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
    return diff === 0;
}

function prjNormalizeEmail(value) {
    const email = cleanText(value, 160).toLowerCase();
    if (!email) return '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return '';
    return email;
}

function prjReadCookie(request, name) {
    const raw = request.headers.get('Cookie') || '';
    const parts = raw.split(';');
    for (let i = 0; i < parts.length; i++) {
        const part = parts[i].trim();
        const eq = part.indexOf('=');
        if (eq === -1) continue;
        if (part.slice(0, eq) === name) {
            try { return decodeURIComponent(part.slice(eq + 1)); } catch (e) { return ''; }
        }
    }
    return '';
}

function prjSessionCookie(token, maxAge) {
    return PRJ_SESSION_COOKIE + '=' + token + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + maxAge;
}

function prjClearSessionCookie() {
    return PRJ_SESSION_COOKIE + '=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
}

function prjJson(payload, status, extraHeaders) {
    return jsonResponse(payload, status, extraHeaders);
}

function prjHtml(html, status) {
    return new Response(html, {
        status: status || 200,
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY',
            'Referrer-Policy': 'no-referrer',
            'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; "
                + "style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; "
                + "base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
        }
    });
}

// ---- The proposal page: the one screen a client is meant to read ------------
// It renders one frozen approved draft and nothing else. No project list, no
// other client, no navigation back into the panel: a link that leaks shows a
// quote, not a system.
const PRJ_SHARE_TTL_DAYS = 14;

function prjEsc(value) {
    return String(value === null || value === undefined ? '' : value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Dutch money for a Dutch client, in an Arabic page: the digits stay Latin and
// the separators stay what the client sees on an invoice.
function prjMoney(cents) {
    const fixed = ((Number(cents) || 0) / 100).toFixed(2);
    const parts = fixed.split('.');
    return '€ ' + parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + parts[1];
}

// The client reading a quote is not always an Arabic speaker. Dutch, English and
// Arabic cover the work S&R actually gets, and a quote the client cannot read is
// a quote they will not sign. Every string the client sees lives in one place.
const PRJ_SHARE_TEXT = {
    ar: {
        dir: 'rtl', lang: 'ar', other: 'العربية',
        quote: 'عرض سعر', reference: 'مرجع', items: 'البنود',
        item: 'البند', qty: 'الكمية', unit: 'سعر الوحدة', total: 'الإجمالي',
        subtotal: 'المجموع قبل الضريبة', grand: 'الإجمالي',
        gaps: 'غير مشمول ويحتاج اتفاقاً', empty: 'لا بنود مسعّرة في هذا العرض.',
        stamp: 'عرض مبدئي معتمد', start: 'هل نبدأ؟',
        whatsapp: 'ناقشها على واتساب', mail: 'أرسل بريداً',
        print: 'طباعة / PDF', copy: 'انسخ الرابط',
        foot: 'الأسعار باليورو. هذا عرض مبدئي بُني من ملف العميل، ويصبح ملزماً بعد تأكيد كتابي من الطرفين.',
        client: 'العميل', prepared: 'أُعدّ في',
        company: 'S&R CoreSync · برمجيات سحابية وأنظمة ERP وأمن — info@sr-coresync.com',
        waSeed: 'مرحباً S&R CoreSync، بخصوص عرض السعر ',
        waSeedEnd: ' أودّ مناقشته.',
        mailSubject: 'عرض السعر ',
        errService: ['الخدمة غير متاحة الآن', 'حاول بعد قليل.'],
        errLink: ['الرابط غير صحيح', 'هذا الرابط لا يطابق أي عرض سعر عندنا.'],
        errRevoked: ['أُبطل هذا الرابط', 'أوقفنا هذا الرابط. اطلب رابطاً جديداً وسيصلك خلال دقائق.'],
        errExpired: ['انتهت صلاحية الرابط', 'الروابط صالحة ' + PRJ_SHARE_TTL_DAYS + ' يوماً. اطلب رابطاً جديداً وسيصلك.'],
        errMissing: ['العرض غير موجود', 'لم نجد هذا العرض.'],
        errSuperseded: ['صدر عرض أحدث', 'هذا العرض استُبدل بغيره بعد تعديل. اطلب النسخة الحالية.'],
        errDraft: ['العرض غير جاهز', 'هذا العرض لم يُعتمد بعد.']
    },
    en: {
        dir: 'ltr', lang: 'en', other: 'English',
        quote: 'Quotation', reference: 'Reference', items: 'Items',
        item: 'Item', qty: 'Qty', unit: 'Unit price', total: 'Total',
        subtotal: 'Subtotal', grand: 'Total',
        gaps: 'Not included — to be agreed', empty: 'No priced items in this quotation.',
        stamp: 'Preliminary quotation, approved', start: 'Shall we start?',
        whatsapp: 'Discuss on WhatsApp', mail: 'Send an email',
        print: 'Print / PDF', copy: 'Copy link',
        foot: 'Prices in euro. This is an initial quotation built from the client file; it becomes binding after written confirmation from both parties.',
        client: 'Client', prepared: 'Prepared',
        company: 'S&R CoreSync · cloud software, ERP and security — info@sr-coresync.com',
        waSeed: 'Hello S&R CoreSync, about quotation ', waSeedEnd: ' — I would like to discuss it.',
        mailSubject: 'Quotation ',
        errService: ['Service unavailable', 'Please try again shortly.'],
        errLink: ['Invalid link', 'This link does not match any quotation of ours.'],
        errRevoked: ['This link was revoked', 'We stopped this link. Ask for a new one and it will reach you in minutes.'],
        errExpired: ['This link has expired', 'Links are valid for ' + PRJ_SHARE_TTL_DAYS + ' days. Ask for a new one.'],
        errMissing: ['Quotation not found', 'We could not find this quotation.'],
        errSuperseded: ['A newer quotation exists', 'This one was replaced after a change. Ask for the current version.'],
        errDraft: ['Quotation not ready', 'This quotation has not been approved yet.']
    },
    nl: {
        dir: 'ltr', lang: 'nl', other: 'Nederlands',
        quote: 'Offerte', reference: 'Referentie', items: 'Onderdelen',
        item: 'Onderdeel', qty: 'Aantal', unit: 'Prijs per eenheid', total: 'Totaal',
        subtotal: 'Subtotaal', grand: 'Totaal',
        gaps: 'Niet inbegrepen — apart overeen te komen', empty: 'Geen geprijsde onderdelen in deze offerte.',
        stamp: 'Voorlopige offerte, goedgekeurd', start: 'Zullen we beginnen?',
        whatsapp: 'Bespreek via WhatsApp', mail: 'Stuur een e-mail',
        print: 'Printen / PDF', copy: 'Link kopiëren',
        foot: 'Prijzen in euro. Dit is een indicatieve offerte op basis van het klantbestand; bindend na schriftelijke bevestiging door beide partijen.',
        client: 'Klant', prepared: 'Opgesteld',
        company: 'S&R CoreSync · cloudsoftware, ERP en beveiliging — info@sr-coresync.com',
        waSeed: 'Hallo S&R CoreSync, over offerte ', waSeedEnd: ' — ik wil die graag bespreken.',
        mailSubject: 'Offerte ',
        errService: ['Dienst tijdelijk niet beschikbaar', 'Probeer het zo meteen opnieuw.'],
        errLink: ['Ongeldige link', 'Deze link hoort niet bij een offerte van ons.'],
        errRevoked: ['Deze link is ingetrokken', 'We hebben deze link stopgezet. Vraag een nieuwe aan.'],
        errExpired: ['Deze link is verlopen', 'Links zijn ' + PRJ_SHARE_TTL_DAYS + ' dagen geldig. Vraag een nieuwe aan.'],
        errMissing: ['Offerte niet gevonden', 'We konden deze offerte niet vinden.'],
        errSuperseded: ['Er is een nieuwere offerte', 'Deze is na een wijziging vervangen. Vraag de actuele versie.'],
        errDraft: ['Offerte nog niet klaar', 'Deze offerte is nog niet goedgekeurd.']
    }
};

const PRJ_SHARE_LANGS = ['nl', 'en', 'ar'];

function prjShareLang(value) {
    const given = String(value || '').trim().toLowerCase();
    return PRJ_SHARE_LANGS.indexOf(given) !== -1 ? given : 'en';
}

function prjShareText(lang) {
    return PRJ_SHARE_TEXT[prjShareLang(lang)] || PRJ_SHARE_TEXT.en;
}

// 42.370,00 in Dutch and Arabic, 42,370.00 in English: the separator is not
// decoration, it is the difference between forty thousand and forty-two.
function prjMoneyIn(cents, lang) {
    const fixed = ((Number(cents) || 0) / 100).toFixed(2);
    const parts = fixed.split('.');
    const thousands = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '#');
    if (prjShareLang(lang) === 'en') {
        return '€ ' + thousands.replace(/#/g, ',') + '.' + parts[1];
    }
    return '€ ' + thousands.replace(/#/g, '.') + ',' + parts[1];
}

// The price book carries an Arabic and an English name. Dutch is added for the
// market S&R actually sells into, and the English name is the fallback rather
// than leaving a Dutch quote with Arabic lines in it.
function prjShareLabel(line, lang, dutch) {
    const wanted = prjShareLang(lang);
    if (wanted === 'ar') return line.labelAr || line.labelEn || line.code || '';
    if (wanted === 'nl') {
        return line.labelNl || (dutch && dutch[line.code]) || line.labelEn || line.code || '';
    }
    return line.labelEn || line.labelAr || line.code || '';
}

function prjShareDate(value, lang) {
    const raw = String(value || '').slice(0, 10);
    if (!raw) return '';
    const parts = raw.split('-');
    if (parts.length !== 3) return raw;
    return prjShareLang(lang) === 'en'
        ? raw
        : parts[2] + '-' + parts[1] + '-' + parts[0];
}

function prjAdminWhoBar(request) {
    let email = '';
    try {
        email = String(request.headers.get('Cf-Access-Authenticated-User-Email') || '').trim();
    } catch (error) {
        email = '';
    }
    const safe = prjEsc(email);
    return '<span class="who" style="font-size:12px;color:#94a3b8;display:inline-flex;gap:8px;align-items:center">'
        + (safe ? '<span>داخل باسم: ' + safe + '</span>' : '')
        + '<a href="/admin/account" style="color:#d4af37;text-decoration:none">حسابي</a>'
        + '<a href="/cdn-cgi/access/logout" style="color:#d4af37;text-decoration:none">خروج</a></span>';
}

function prjShareShell(title, inner, lang) {
    const t = prjShareText(lang);
    return '<!DOCTYPE html><html lang="' + t.lang + '" dir="' + t.dir + '"><head><meta charset="utf-8">'
        + '<meta name="viewport" content="width=device-width, initial-scale=1">'
        + '<meta name="robots" content="noindex,nofollow,noarchive">'
        + '<meta name="referrer" content="no-referrer">'
        + '<title>' + prjEsc(title) + '</title><style>'
        + '*{box-sizing:border-box}'
        + "body{margin:0;font-family:'Segoe UI',Tahoma,sans-serif;background:#06150f;color:#e2e8f0;line-height:1.75}"
        + '.wrap{max-width:820px;margin:0 auto;padding:26px 18px 70px}'
        + 'header{display:flex;justify-content:space-between;align-items:baseline;gap:12px;'
        + 'border-bottom:1px solid rgba(212,175,55,.28);padding-bottom:14px;margin-bottom:22px;flex-wrap:wrap}'
        + 'h1{font-size:1.15rem;color:#d4af37;margin:0;letter-spacing:.2px;max-width:100%;overflow-wrap:anywhere}'
        + '.ref{font-size:.75rem;color:#94a3b8;font-variant-numeric:tabular-nums}'
        + '.langbar{display:flex;gap:8px;align-items:center;font-size:.75rem;margin-bottom:14px}'
        + '.langbar a{color:#94a3b8;text-decoration:none;padding:4px 10px;border-radius:20px;'
        + 'border:1px solid rgba(255,255,255,.12)}'
        + '.langbar a.on{color:#062b16;background:#d4af37;border-color:#d4af37;font-weight:700}'
        + '.card{background:rgba(255,255,255,.035);border:1px solid rgba(212,175,55,.18);'
        + 'border-radius:16px;padding:20px;margin-bottom:16px}'
        + '.card h2{font-size:.95rem;margin:0 0 10px;color:#fff}'
        + '.lead{font-size:.9rem;color:#cbd5e1;margin:0}'
        + 'table{width:100%;border-collapse:collapse;font-size:.85rem}'
        + 'th,td{text-align:start;padding:9px 6px;border-bottom:1px solid rgba(255,255,255,.07)}'
        + 'th{color:#94a3b8;font-size:.72rem;font-weight:600}'
        + 'td.num{font-variant-numeric:tabular-nums;white-space:nowrap}'
        + '.totals{margin-top:14px;display:grid;gap:6px}'
        + '.totals div{display:flex;justify-content:space-between;font-size:.88rem;color:#cbd5e1}'
        + '.totals .grand{border-top:1px solid rgba(212,175,55,.35);margin-top:6px;padding-top:10px;'
        + 'font-size:1.05rem;color:#fff;font-weight:700}'
        + '.gaps{margin:8px 0 0;padding-inline-start:18px;color:#fbbf24;font-size:.85rem}'
        + '.note{font-size:.78rem;color:#94a3b8}'
        + '.meta{display:flex;gap:18px;flex-wrap:wrap;font-size:.8rem;color:#94a3b8}'
        + '.cta{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px}'
        + 'a.btn,button.btn{display:inline-block;border:0;border-radius:10px;padding:11px 18px;'
        + 'font-weight:700;font-size:.88rem;cursor:pointer;text-decoration:none}'
        + 'a.wa{background:#25d366;color:#062b16}'
        + 'a.mail{background:rgba(255,255,255,.06);color:#e2e8f0;border:1px solid rgba(255,255,255,.16)}'
        + 'button.print{background:rgba(212,175,55,.16);color:#f3dfba}'
        + '.stamp{display:inline-block;font-size:.72rem;padding:3px 10px;border-radius:20px;'
        + 'background:rgba(52,211,153,.15);color:#34d399}'
        + 'footer{margin-top:26px;font-size:.75rem;color:#64748b;text-align:center}'
        + '@media (max-width:520px){header{flex-direction:column;align-items:flex-start;gap:4px}}'
        + '@page{size:A4;margin:14mm}'
        + '@media print{'
        + 'body{background:#fff;color:#111;font-size:11pt}'
        + '.wrap{max-width:none;padding:0}'
        + '.card{border:1px solid #ddd;background:#fff;break-inside:avoid}'
        + 'header{border-color:#bbb}'
        + 'h1{color:#111}.card h2{color:#111}.ref,.note,.meta,th{color:#444}'
        + 'th,td{border-color:#e2e2e2}'
        + '.gaps{color:#8a5a00}'
        + '.totals div{color:#222}.totals .grand{color:#000;border-color:#999}'
        + '.stamp{background:#eee;color:#111}'
        + '.langbar,.cta,button.print,footer,.noprint{display:none}'
        + 'a.btn{display:none}'
        + 'a{color:#111;text-decoration:none}'
        + 'thead{display:table-header-group}'
        + 'tr{break-inside:avoid}'
        + '}'
        + '</style></head><body><div class="wrap">' + inner + '</div></body></html>';
}

function prjShareLangBar(token, lang) {
    const names = { ar: 'العربية', en: 'English', nl: 'Nederlands' };
    return '<div class="langbar noprint">'
        + PRJ_SHARE_LANGS.map(function (code) {
            return '<a href="/p/' + token + '?lang=' + code + '"'
                + (code === lang ? ' class="on"' : '') + '>' + names[code] + '</a>';
        }).join('') + '</div>';
}

function prjProposalError(status, key, lang, token) {
    const t = prjShareText(lang);
    const copy = t[key] || t.errMissing;
    const inner = prjShareLangBar(token || '', prjShareLang(lang))
        + '<header><h1>S&amp;R CoreSync</h1><span class="ref">' + prjEsc(t.quote) + '</span></header>'
        + '<div class="card"><h2>' + prjEsc(copy[0]) + '</h2><p class="lead">' + prjEsc(copy[1]) + '</p>'
        + '<p class="note" style="margin-top:14px"><a href="https://wa.me/31618111116" '
        + 'style="color:#f3dfba">WhatsApp</a> · '
        + '<a href="mailto:info@sr-coresync.com" style="color:#f3dfba">info@sr-coresync.com</a></p></div>';
    const response = prjHtml(prjShareShell(copy[0] + ' — S&R CoreSync', inner, lang), status);
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    return response;
}

async function prjProposalPage(env, token, langParam) {
    const lang = prjShareLang(langParam);
    const t = prjShareText(lang);
    if (!env || !env.DB) return prjProposalError(503, 'errService', lang, token);
    const hash = await prjSha256Hex(token);
    const share = await prjDbFirst(env,
        'SELECT share_id, draft_id, project_id, expires_at, revoked_at FROM proforma_shares '
        + 'WHERE token_hash = ? LIMIT 1', [hash]);
    if (!share) return prjProposalError(404, 'errLink', lang, token);
    if (share.revoked_at) return prjProposalError(410, 'errRevoked', lang, token);
    if (String(share.expires_at) < new Date().toISOString()) {
        return prjProposalError(410, 'errExpired', lang, token);
    }

    const draft = await prjDbFirst(env,
        'SELECT draft_id, project_id, status, currency, vat_rate_bp, subtotal_cents, vat_cents, '
        + 'total_cents, summary_ar, requirements_json, items_json, approved_at FROM proforma_drafts '
        + 'WHERE draft_id = ? LIMIT 1', [share.draft_id]);
    if (!draft) return prjProposalError(404, 'errMissing', lang, token);
    if (draft.status === 'superseded') return prjProposalError(410, 'errSuperseded', lang, token);
    if (draft.status !== 'approved') return prjProposalError(404, 'errDraft', lang, token);

    let lines = [];
    let meta = {};
    try { lines = JSON.parse(draft.items_json || '[]'); } catch (error) { lines = []; }
    try { meta = JSON.parse(draft.requirements_json || '{}'); } catch (error) { meta = {}; }
    const gaps = Array.isArray(meta.gaps) ? meta.gaps : [];

    // Dutch names are read from the book at render time, so an older draft — one
    // saved before Dutch existed — still prints a Dutch quote.
    let dutch = {};
    if (lang === 'nl') {
        const rows = await prjDbAll(env,
            'SELECT code, label_nl FROM price_items WHERE label_nl IS NOT NULL', []);
        for (const row of rows || []) dutch[row.code] = row.label_nl;
    }
    const project = await prjDbFirst(env,
        'SELECT client_name FROM projects WHERE project_id = ? LIMIT 1', [draft.project_id]);

    await prjDbRun(env,
        'UPDATE proforma_shares SET views = views + 1, last_view_at = ? WHERE share_id = ?',
        [new Date().toISOString(), share.share_id]);
    await prjLog(env, draft.project_id, {
        issuer: 'share-link', subject: 'tok_' + hash.slice(0, 12)
    }, 'view', null);

    const rows = lines.map(function (line) {
        const label = prjShareLabel(line, lang, dutch);
        return '<tr><td>' + prjEsc(label)
            + (line.note ? '<div class="note">' + prjEsc(line.note) + '</div>' : '')
            + '</td><td class="num">' + prjEsc(line.qty) + '</td>'
            + '<td class="num">' + prjMoneyIn(line.amountCents, lang) + '</td>'
            + '<td class="num">' + prjMoneyIn(line.lineTotalCents, lang) + '</td></tr>';
    }).join('');

    const rate = Number(draft.vat_rate_bp) || 0;
    const rateText = rate ? ' (' + (rate / 100).toFixed(0) + '%)' : '';
    const vatLabel = lang === 'ar'
        ? 'ضريبة القيمة المضافة' + rateText
        : ((lang === 'nl' ? 'BTW' : 'VAT') + rateText);
    const ref = String(draft.draft_id).replace(/^pfd_/, '').slice(0, 8).toUpperCase();
    const waText = encodeURIComponent(t.waSeed + ref + t.waSeedEnd);
    const mailHref = 'mailto:info@sr-coresync.com?subject=' + encodeURIComponent(t.mailSubject + ref);
    const clientName = (project && project.client_name) || '';
    const pressed = prjShareDate(draft.approved_at, lang);

    const inner = prjShareLangBar(token, lang)
        + '<header><h1>S&amp;R CoreSync</h1>'
        + '<span class="ref">' + prjEsc(t.quote) + ' · ' + prjEsc(t.reference) + ' ' + prjEsc(ref) + '</span></header>'
        + '<div class="card"><span class="stamp">' + prjEsc(t.stamp) + '</span>'
        + '<div class="meta" style="margin-top:10px">'
        + (clientName ? '<span>' + prjEsc(t.client) + ': ' + prjEsc(clientName) + '</span>' : '')
        + (pressed ? '<span>' + prjEsc(t.prepared) + ': ' + prjEsc(pressed) + '</span>' : '')
        + '</div>'
        + (draft.summary_ar && lang === 'ar'
            ? '<p class="lead" style="margin-top:12px">' + prjEsc(draft.summary_ar) + '</p>' : '')
        + '</div>'
        + '<div class="card"><h2>' + prjEsc(t.items) + '</h2>'
        + '<table><thead><tr><th>' + prjEsc(t.item) + '</th><th>' + prjEsc(t.qty) + '</th><th>'
        + prjEsc(t.unit) + '</th><th>' + prjEsc(t.total) + '</th></tr></thead>'
        + '<tbody>' + (rows || '<tr><td colspan="4" class="note">' + prjEsc(t.empty) + '</td></tr>')
        + '</tbody></table>'
        + '<div class="totals">'
        + '<div><span>' + prjEsc(t.subtotal) + '</span><span class="num">'
        + prjMoneyIn(draft.subtotal_cents, lang) + '</span></div>'
        + '<div><span>' + prjEsc(vatLabel) + '</span><span class="num">'
        + prjMoneyIn(draft.vat_cents, lang) + '</span></div>'
        + '<div class="grand"><span>' + prjEsc(t.grand) + '</span><span class="num">'
        + prjMoneyIn(draft.total_cents, lang) + '</span></div>'
        + '</div>'
        + (gaps.length && lang === 'ar'
            ? '<h2 style="margin-top:18px">' + prjEsc(t.gaps) + '</h2><ul class="gaps">'
                + gaps.slice(0, 20).map(function (gap) { return '<li>' + prjEsc(gap) + '</li>'; }).join('')
                + '</ul>'
            : '')
        + '<p class="note" style="margin-top:16px">' + prjEsc(t.foot) + '</p></div>'
        + '<div class="card noprint"><h2>' + prjEsc(t.start) + '</h2>'
        + '<div class="cta">'
        + '<a class="btn wa" href="https://wa.me/31618111116?text=' + waText + '" '
        + 'rel="noopener noreferrer">' + prjEsc(t.whatsapp) + '</a>'
        + '<a class="btn mail" href="' + mailHref + '">' + prjEsc(t.mail) + '</a>'
        + '<button class="btn print" type="button" onclick="window.print()">' + prjEsc(t.print) + '</button>'
        + '</div></div>'
        + '<footer>' + prjEsc(t.company) + '</footer>';

    const response = prjHtml(prjShareShell(t.quote + ' — S&R CoreSync', inner, lang), 200);
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    response.headers.set('Content-Language', t.lang);
    return response;
}

// ---- Reading a document the way a person would -----------------------------
// A client sends what they have: a Word file, a PDF, a text export, sometimes a
// photo of a page. The pipeline downstream only needs text, so everything here
// is one job: bytes in, plain text out, and say where the text came from.
const PRJ_DOC_MAX_BYTES = 8 * 1024 * 1024;

function prjDecodeEntities(text) {
    return text
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
        .replace(/&#(\d+);/g, function (all, code) { return String.fromCharCode(Number(code)); })
        .replace(/&amp;/g, '&');
}

// Minimal ZIP reader: a .docx is a zip, and the only entry worth reading is
// word/document.xml. Two compression methods cover every Word file in practice
// (0 = stored, 8 = deflate); anything else is reported, not guessed.
async function prjZipEntry(bytes, wanted) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const u16 = function (at) { return view.getUint16(at, true); };
    const u32 = function (at) { return view.getUint32(at, true); };
    const floor = Math.max(0, bytes.length - 65558);
    let eocd = -1;
    for (let at = bytes.length - 22; at >= floor; at--) {
        if (u32(at) === 0x06054b50) { eocd = at; break; }
    }
    if (eocd < 0) return null;
    const count = u16(eocd + 10);
    let offset = u32(eocd + 16);
    const decoder = new TextDecoder('utf-8');
    for (let index = 0; index < count && offset + 46 <= bytes.length; index++) {
        if (u32(offset) !== 0x02014b50) return null;
        const method = u16(offset + 10);
        const compressed = u32(offset + 20);
        const nameLength = u16(offset + 28);
        const extraLength = u16(offset + 30);
        const commentLength = u16(offset + 32);
        const local = u32(offset + 42);
        const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
        if (name === wanted) {
            if (u32(local) !== 0x04034b50) return null;
            const start = local + 30 + u16(local + 26) + u16(local + 28);
            const data = bytes.subarray(start, start + compressed);
            if (method === 0) return data;
            if (method === 8) {
                const stream = new Blob([data]).stream()
                    .pipeThrough(new DecompressionStream('deflate-raw'));
                return new Uint8Array(await new Response(stream).arrayBuffer());
            }
            return null;
        }
        offset += 46 + nameLength + extraLength + commentLength;
    }
    return null;
}

async function prjDocxText(bytes) {
    const xmlBytes = await prjZipEntry(bytes, 'word/document.xml');
    if (!xmlBytes) return '';
    const xml = new TextDecoder('utf-8').decode(xmlBytes);
    const broken = xml
        .replace(/<w:p[ >]/g, '\n<w:p ')
        .replace(/<w:tab\/>/g, '\t')
        .replace(/<w:br\/>/g, '\n');
    const text = broken.replace(/<[^>]+>/g, '');
    return prjDecodeEntities(text).replace(/\n{3,}/g, '\n\n').trim();
}

// Workers AI can read a PDF, a DOCX or an image straight into Markdown. It is
// the preferred path because a scanned PDF has no text layer for a parser to
// find; the local parsers below are the fallback when the binding is absent.
async function prjAiMarkdown(env, bytes, mediaType, filename) {
    if (!env || !env.AI || typeof env.AI.toMarkdown !== 'function') return '';
    try {
        const result = await env.AI.toMarkdown([{
            name: filename || 'document',
            blob: new Blob([bytes], { type: mediaType || 'application/octet-stream' })
        }]);
        const first = Array.isArray(result) ? result[0] : result;
        if (!first) return '';
        if (typeof first.data === 'string') return first.data;
        if (typeof first.text === 'string') return first.text;
        if (typeof first.content === 'string') return first.content;
        return '';
    } catch (error) {
        return '';
    }
}

// Which door the bytes came through decides nothing; the extension and the
// declared type both point at the same reader.
async function prjExtractDocument(env, bytes, mediaType, filename) {
    const type = String(mediaType || '').toLowerCase();
    const name = String(filename || '').toLowerCase();
    const isText = type.indexOf('text/') === 0
        || type === 'application/json' || type === 'text/csv'
        || /\.(txt|md|markdown|csv|tsv|json|rtf)$/.test(name);
    if (isText) {
        const raw = new TextDecoder('utf-8').decode(bytes).replace(/^\uFEFF/, '');
        return { text: raw, source: 'text' };
    }

    const isDocx = type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        || /\.docx$/.test(name);
    const isPdf = type === 'application/pdf' || /\.pdf$/.test(name);
    const isImage = type.indexOf('image/') === 0 || /\.(png|jpe?g|webp|gif|bmp)$/.test(name);
    const isSheet = type.indexOf('spreadsheetml') >= 0 || /\.(xlsx|csv)$/.test(name);

    if (isDocx || isPdf || isImage || isSheet) {
        const markdown = await prjAiMarkdown(env, bytes, mediaType, filename);
        if (markdown && markdown.trim().length >= 200) {
            return { text: markdown, source: 'ai-markdown' };
        }
        if (isDocx) {
            const text = await prjDocxText(bytes);
            if (text.length >= 200) return { text: text, source: 'docx' };
            if (!text.length) {
                return {
                    error: 'document-unreadable',
                    detail: 'تعذر قراءة ملف Word. تأكد أنه .docx وليس .doc القديم.'
                };
            }
            return { error: 'document-too-short', detail: 'النص المستخرج أقل من 200 حرف.' };
        }
        if (isPdf) {
            return {
                error: 'pdf-needs-reader',
                detail: 'تعذر استخراج نص من PDF. حوّله إلى Word (.docx) أو الصق النص.'
            };
        }
        return { error: 'document-unreadable', detail: 'تعذر قراءة هذا النوع من الملفات.' };
    }

    return {
        error: 'unsupported-document',
        detail: 'المدعوم: docx · pdf · txt · md · csv · صور. وإن كان تسجيلاً صوتياً فارفعه كتسجيل جلسة.'
    };
}

function prjStartsWith(bytes, signature) {
    if (!bytes || bytes.length < signature.length) return false;
    for (let i = 0; i < signature.length; i++) {
        if (bytes[i] !== signature[i]) return false;
    }
    return true;
}

function prjContainsAscii(bytes, needle) {
    const pattern = needle.toLowerCase();
    const limit = bytes.length - pattern.length;
    if (limit < 0) return false;
    for (let i = 0; i <= limit; i++) {
        let hit = true;
        for (let j = 0; j < pattern.length; j++) {
            let code = bytes[i + j];
            if (code >= 0x41 && code <= 0x5a) code += 32;
            if (code !== pattern.charCodeAt(j)) { hit = false; break; }
        }
        if (hit) return true;
    }
    return false;
}

function prjBytesToString(bytes, limit) {
    const size = Math.min(bytes.length, limit);
    let out = '';
    for (let i = 0; i < size; i++) out += String.fromCharCode(bytes[i]);
    return out;
}

// Returns { ok: true } or { ok: false, reason, detail }.
// Deliberately conservative: a rejection is shown to the uploader, so the
// wording must explain what to do instead.
function prjInspectUpload(bytes, mediaType) {
    if (!bytes || bytes.length < 8) {
        return { ok: false, reason: 'file-too-small', detail: 'الملف أصغر من أن يكون مستنداً صالحاً.' };
    }

    const signatures = PRJ_MAGIC[mediaType];
    if (signatures) {
        const matches = signatures.some(signature => prjStartsWith(bytes, signature));
        if (!matches) {
            return {
                ok: false,
                reason: 'content-mismatch',
                detail: 'محتوى الملف لا يطابق نوعه المعلن. أعد تصديره من التطبيق الأصلي.'
            };
        }
    }

    // A ZIP that claims to be OOXML must not be a macro container.
    if (mediaType.indexOf('openxmlformats') !== -1) {
        if (prjContainsAscii(bytes, 'vbaProject.bin') || prjContainsAscii(bytes, 'vbaData.xml')) {
            return {
                ok: false,
                reason: 'macro-content',
                detail: 'الملف يحتوي وحدات ماكرو. أعد حفظه بصيغة بلا ماكرو (docx/xlsx عادية).'
            };
        }
    }

    if (mediaType === 'application/pdf') {
        // Active content has no place in a document a client sends for review.
        const active = ['/javascript', '/js', '/launch', '/embeddedfile', '/openaction', '/aa'];
        for (const marker of active) {
            if (prjContainsAscii(bytes, marker)) {
                return {
                    ok: false,
                    reason: 'pdf-active-content',
                    detail: 'ملف PDF يحتوي عناصر نشطة (JavaScript أو تشغيل تلقائي أو مرفقات). '
                        + 'أعد تصديره كصفحات مسطّحة.'
                };
            }
        }
    }

    // A plain-text upload that is really markup would be served back as text.
    if (mediaType === 'text/plain') {
        const head = prjBytesToString(bytes, 2048).trim().toLowerCase();
        if (head.indexOf('<!doctype html') === 0 || head.indexOf('<html') === 0
            || head.indexOf('<script') !== -1 || head.indexOf('<?php') !== -1) {
            return {
                ok: false,
                reason: 'markup-disguised-as-text',
                detail: 'الملف النصي يحتوي تعليمات HTML/سكربت. أرسله بصيغة PDF أو صورة.'
            };
        }
    }

    // The standard antivirus test string: a transport that reaches this point
    // with it means the file was never checked anywhere upstream.
    if (prjContainsAscii(bytes, 'X5O!P%@AP[4\PZX54(P^)7CC)7}$EICAR')) {
        return { ok: false, reason: 'test-signature', detail: 'الملف هو توقيع اختبار مضاد للفيروسات.' };
    }

    return { ok: true };
}

function prjStartsWithAt(bytes, offset, signature) {
    if (!bytes || bytes.length < offset + signature.length) return false;
    for (let i = 0; i < signature.length; i++) {
        if (bytes[offset + i] !== signature[i]) return false;
    }
    return true;
}

// A recording is checked by container signature only. This is not a virus scan and
// is not presented as one; it stops a renamed document from being treated as audio
// and keeps the transcript route from handing a PDF to the speech model.
function prjInspectRecording(bytes, mediaType) {
    if (!bytes || bytes.length < 16) {
        return { ok: false, reason: 'recording-too-small', detail: 'التسجيل أقصر من أن يكون ملفاً صالحاً.' };
    }
    let ok = false;
    if (mediaType === 'audio/mpeg' || mediaType === 'audio/mp3') {
        ok = prjStartsWith(bytes, [0x49, 0x44, 0x33])
            || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
    } else if (mediaType === 'audio/mp4' || mediaType === 'audio/x-m4a') {
        ok = prjStartsWithAt(bytes, 4, [0x66, 0x74, 0x79, 0x70]);
    } else if (mediaType === 'video/mp4') {
        // Same container as m4a; the difference is the picture, which the splitter
        // removes later. The signature only answers "is this really an mp4".
        ok = prjStartsWithAt(bytes, 4, [0x66, 0x74, 0x79, 0x70]);
    } else if (mediaType === 'video/webm') {
        ok = prjStartsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
    } else if (mediaType === 'audio/aac') {
        ok = bytes[0] === 0xff && (bytes[1] & 0xf0) === 0xf0;
    } else if (mediaType === 'audio/wav' || mediaType === 'audio/x-wav') {
        ok = prjStartsWith(bytes, [0x52, 0x49, 0x46, 0x46])
            && prjStartsWithAt(bytes, 8, [0x57, 0x41, 0x56, 0x45]);
    } else if (mediaType === 'audio/ogg') {
        ok = prjStartsWith(bytes, [0x4f, 0x67, 0x67, 0x53]);
    } else if (mediaType === 'audio/webm') {
        ok = prjStartsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
    }
    if (!ok) {
        return {
            ok: false,
            reason: 'content-mismatch',
            detail: 'محتوى الملف لا يطابق صيغة معروفة. صدّره mp3 أو m4a أو wav أو webm أو mp4.'
        };
    }
    return { ok: true };
}

// btoa cannot take a multi-megabyte spread; chunk it or the stack dies.
function prjBytesToBase64(bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
}

async function prjDbFirst(env, sql, params) {
    try {
        const statement = env.DB.prepare(sql);
        const bound = params && params.length ? statement.bind.apply(statement, params) : statement;
        return await bound.first();
    } catch (error) {
        console.error('[LeadWorker] d1 first failed:', error && error.message);
        return null;
    }
}

async function prjDbAll(env, sql, params) {
    try {
        const statement = env.DB.prepare(sql);
        const bound = params && params.length ? statement.bind.apply(statement, params) : statement;
        const result = await bound.all();
        return (result && result.results) || [];
    } catch (error) {
        console.error('[LeadWorker] d1 all failed:', error && error.message);
        return [];
    }
}

async function prjDbRunCount(env, sql, params) {
    try {
        const statement = env.DB.prepare(sql);
        const bound = params && params.length ? statement.bind.apply(statement, params) : statement;
        const result = await bound.run();
        const changes = result && result.meta && typeof result.meta.changes === 'number'
            ? result.meta.changes
            : (result && typeof result.changes === 'number' ? result.changes : 0);
        return { ok: true, changes: changes };
    } catch (error) {
        console.error('[LeadWorker] d1 run failed:', error && error.message);
        return { ok: false, changes: 0 };
    }
}

async function prjDbRun(env, sql, params) {
    try {
        const statement = env.DB.prepare(sql);
        const bound = params && params.length ? statement.bind.apply(statement, params) : statement;
        await bound.run();
        return true;
    } catch (error) {
        console.error('[LeadWorker] d1 run failed:', error && error.message);
        return false;
    }
}

// A destructive action must be one D1 batch, not a sequence of independent
// statements: if any step fails the whole merge/delete rolls back instead of
// leaving a half-moved folder. The test adapter executes statements in order,
// so the production batch semantics are what the code relies on.
function prjStatement(env, sql, params) {
    return env.DB.prepare(sql).bind(...(params || []));
}

async function prjDbBatch(env, statements) {
    try {
        const results = await env.DB.batch(statements);
        return { ok: true, results: results || [] };
    } catch (error) {
        console.error('[LeadWorker] d1 batch failed:', error && error.message);
        return { ok: false, error: error && error.message };
    }
}

function prjChanges(result) {
    return Number(result && result.meta && typeof result.meta.changes === 'number'
        ? result.meta.changes
        : (result && typeof result.changes === 'number' ? result.changes : 0));
}

async function prjReadJson(request, maxBytes) {
    const declared = Number(request.headers.get('Content-Length') || '0');
    if (declared > maxBytes) return { error: 'payload-too-large' };
    let raw;
    try {
        raw = await request.text();
    } catch (error) {
        return { error: 'unable-to-read-body' };
    }
    if (!raw || raw.length > maxBytes) return { error: 'invalid-or-oversized-payload' };
    try {
        const payload = JSON.parse(raw);
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
            return { error: 'invalid-json-payload' };
        }
        return { payload: payload };
    } catch (error) {
        return { error: 'invalid-json-payload' };
    }
}

function prjCrossOrigin(request) {
    const origin = request.headers.get('Origin');
    if (!origin) return false;
    try {
        return new URL(origin).origin !== new URL(request.url).origin;
    } catch (error) {
        return true;
    }
}

async function prjResolvePrincipal(request, env) {
    const assertion = request.headers.get('Cf-Access-Jwt-Assertion');
    if (assertion) {
        const access = await verifyAdminAccess(request, env);
        if (!access.ok) return { ok: false, status: access.status || 401, reason: access.reason };
        return {
            ok: true,
            via: 'access',
            principal: {
                issuer: PRJ_ISSUER_STAFF,
                subject: access.email,
                email: access.email,
                staff: true
            }
        };
    }

    const staff = await prjStaffSession(request, env);
    if (staff) {
        return {
            ok: true,
            via: 'staff-session',
            principal: {
                issuer: PRJ_ISSUER_STAFF,
                subject: staff.email,
                email: staff.email,
                staff: true,
                staffRole: staff.role
            }
        };
    }

    const token = prjReadCookie(request, PRJ_SESSION_COOKIE);
    if (!token) return { ok: false, status: 401, reason: 'unauthorized' };

    const hash = await prjSha256Hex(token);
    const row = await prjDbFirst(env,
        'SELECT s.session_hash, s.expires_at, p.principal_id, p.issuer, p.subject, p.email '
        + 'FROM sessions s JOIN principals p ON p.principal_id = s.principal_id '
        + 'WHERE s.session_hash = ? AND s.revoked_at IS NULL LIMIT 1', [hash]);
    if (!row) return { ok: false, status: 401, reason: 'unauthorized' };
    if (Date.parse(row.expires_at) <= Date.now()) return { ok: false, status: 401, reason: 'session-expired' };

    return {
        ok: true,
        via: 'session',
        principal: {
            issuer: row.issuer,
            subject: row.subject,
            email: row.email,
            staff: false,
            sessionHash: hash
        }
    };
}

async function prjMembership(env, projectId, principal) {
    const row = await prjDbFirst(env,
        'SELECT membership_id, role FROM project_memberships '
        + 'WHERE project_id = ? AND principal_issuer = ? AND principal_subject = ? '
        + 'AND revoked_at IS NULL LIMIT 1',
        [projectId, principal.issuer, principal.subject]);
    // An office works one pipeline: any signed-in employee can open any dossier,
    // and the role gate — not a private row — decides who may approve or send.
    // Without this the owner would be locked out of plans his own team built.
    if (!row && principal && principal.staff) {
        return { membership_id: null, role: 'staff', virtual: true };
    }
    return row;
}

async function prjSession(env, projectId, sessionId) {
    return prjDbFirst(env,
        'SELECT * FROM project_sessions WHERE session_id = ? AND project_id = ? LIMIT 1',
        [sessionId, projectId]);
}

async function prjLog(env, projectId, principal, action, fileId) {
    if (!env || !env.DB) return;
    await prjDbRun(env,
        'INSERT INTO project_access_events '
        + '(event_id, project_id, actor_issuer, actor_subject, action, target_file_id, created_at) '
        + 'VALUES (?, ?, ?, ?, ?, ?, ?)',
        ['evt_' + prjRandomHex(8), projectId, principal.issuer, principal.subject,
            action, fileId || null, new Date().toISOString()]);
}

function prjIsStaff(membership) {
    return !!membership && (membership.role === 'owner' || membership.role === 'staff');
}

async function prjCreateSession(env, principalId) {
    const token = prjRandomHex(32);
    const hash = await prjSha256Hex(token);
    const now = new Date();
    const expires = new Date(now.getTime() + PRJ_SESSION_TTL_SECONDS * 1000);
    const stored = await prjDbRun(env,
        'INSERT INTO sessions (session_hash, principal_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
        [hash, principalId, now.toISOString(), expires.toISOString()]);
    if (!stored) return null;
    return token;
}

async function prjSendCode(env, email) {
    const code = sixDigitCode();
    const now = new Date();
    const expires = new Date(now.getTime() + PRJ_OTP_TTL_SECONDS * 1000);
    const codeHash = await prjHmacHex(prjSecret(env), email + ':' + code);
    const stored = await prjDbRun(env,
        'INSERT INTO login_codes (code_id, email, code_hash, attempts, expires_at, created_at) '
        + 'VALUES (?, ?, ?, 0, ?, ?)',
        ['otp_' + prjRandomHex(8), email, codeHash, expires.toISOString(), now.toISOString()]);
    if (!stored) return { ok: false, reason: 'code-store-failed' };

    const subject = 'S&R CoreSync — رمز الدخول';
    const text = 'رمز الدخول الخاص بك: ' + code + '\n'
        + 'صالح لمدة 10 دقائق ولمرة واحدة.\n'
        + 'إن لم تطلبه، تجاهل هذه الرسالة.';
    const html = '<div dir="rtl" style="font-family:Segoe UI,Tahoma,sans-serif;line-height:1.8">'
        + '<p>رمز الدخول الخاص بك إلى بوابة S&amp;R CoreSync:</p>'
        + '<p style="font-size:24px;font-weight:700;letter-spacing:4px">' + code + '</p>'
        + '<p>صالح لمدة 10 دقائق ولمرة واحدة. إن لم تطلبه، تجاهل هذه الرسالة.</p></div>';
    const delivered = await deliverEmail(env, email, subject, html, text);
    if (!delivered || !delivered.ok) {
        return { ok: false, reason: (delivered && delivered.reason) || 'email-failed' };
    }
    return { ok: true };
}

function sixDigitCode() {
    const buffer = new Uint32Array(1);
    crypto.getRandomValues(buffer);
    return String(100000 + (buffer[0] % 900000));
}

async function prjUpsertPrincipal(env, email, issuer) {
    const use = issuer || PRJ_ISSUER_CLIENT;
    const now = new Date().toISOString();
    const principalId = 'prn_' + prjRandomHex(8);
    const ok = await prjDbRun(env,
        'INSERT INTO principals (principal_id, issuer, subject, email, email_verified, created_at, last_seen_at) '
        + 'VALUES (?, ?, ?, ?, 1, ?, ?) '
        + 'ON CONFLICT(issuer, subject) DO UPDATE SET email_verified = 1, last_seen_at = excluded.last_seen_at',
        [principalId, use, email, email, now, now]);
    if (!ok) return null;
    const row = await prjDbFirst(env,
        'SELECT principal_id FROM principals WHERE issuer = ? AND subject = ? LIMIT 1',
        [use, email]);
    return row ? row.principal_id : null;
}

// A name typed in a hurry is not a new client. "Jan Transport P.V" and
// "Jan Transport Urgent ERP Proposal V7" are the same company; the second one is
// a file title that leaked into a text box. Comparing a normalised key, and
// treating a longer name that starts with an existing one as the same company,
// keeps one row per client without asking him to be careful.
const PRJ_COMPANY_NOISE = ['bv', 'nv', 'pv', 'ltd', 'llc', 'gmbh', 'inc', 'sa', 'sarl', 'co', 'corp',
    'plc', 'ag', 'oy', 'ab', 'as', 'kft', 'spa', 'srl', 'pte', 'pty'];
// A Dutch trade name often keeps an initial: "Jan Transport P.V" is the same
// company as "Jan Transport PV" and as plain "Jan Transport".
const PRJ_COMPANY_INITIALS = ['b', 'p', 'n', 'v'];

function prjCompanyKey(name) {
    let key = String(name || '').toLowerCase();
    key = key.replace(/[\u064B-\u0652]/g, '');
    key = key.replace(/[^\p{L}\p{N}]+/gu, ' ');
    key = key.trim().replace(/\s+/g, ' ');
    const parts = key.split(' ').filter(Boolean);
    while (parts.length > 1 && (PRJ_COMPANY_NOISE.indexOf(parts[parts.length - 1]) !== -1
        || (parts[parts.length - 1].length === 1
            && PRJ_COMPANY_INITIALS.indexOf(parts[parts.length - 1]) !== -1))) parts.pop();
    return parts.join(' ');
}

// The longest existing key that the new name starts with, so "jan transport"
// claims "jan transport urgent erp proposal v7" but "jan" does not.
async function prjFindClientFolder(env, name) {
    const key = prjCompanyKey(name);
    if (!key) return null;
    const rows = await prjDbAll(env,
        "SELECT project_id, client_name FROM projects WHERE client_name IS NOT NULL AND client_name <> '' "
        + 'AND archived_at IS NULL AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 500');
    let best = null;
    let bestLength = 0;
    for (const row of rows || []) {
        const existing = prjCompanyKey(row.client_name);
        if (!existing) continue;
        if (existing === key) return row;
        if (key.indexOf(existing + ' ') === 0 && existing.length > bestLength) {
            best = row;
            bestLength = existing.length;
        }
    }
    return best;
}

// ---- Staff accounts ------------------------------------------------------
// PBKDF2-SHA256, per-account salt, iteration count stored beside the hash so it
// can be raised later without locking anyone out. Nothing reversible is kept.
function prjB64(bytes) {
    let out = '';
    for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
    return btoa(out);
}

function prjStaffSalt() {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return prjB64(bytes);
}

async function prjDerivePassword(password, saltB64, iterations) {
    const rounds = Math.max(10000, Math.min(PRJ_STAFF_ITERATIONS_MAX, Number(iterations) || PRJ_STAFF_ITERATIONS));
    const raw = atob(saltB64);
    const salt = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) salt[i] = raw.charCodeAt(i);
    const key = await crypto.subtle.importKey(
        'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: salt, iterations: rounds, hash: 'SHA-256' }, key, 256);
    return prjB64(new Uint8Array(bits));
}

// A login address is not just a column: principals and memberships key on it.
// Moving it in one place keeps an existing session and its dossiers intact.
async function prjMoveIdentity(env, before, after) {
    if (!before || !after || before === after) return 0;
    await prjDbRun(env, 'UPDATE principals SET email = ?, subject = ? WHERE issuer = ? AND subject = ?',
        [after, after, PRJ_ISSUER_STAFF, before]);
    await prjDbRun(env,
        'UPDATE project_memberships SET principal_subject = ? WHERE principal_issuer = ? AND principal_subject = ?',
        [after, PRJ_ISSUER_STAFF, before]);
    return 1;
}

async function prjStaffByEmail(env, email) {
    return prjDbFirst(env, 'SELECT * FROM staff_accounts WHERE email = ? LIMIT 1',
        [String(email || '').toLowerCase()]);
}

// One resolver for every door: an Access assertion returns the same shape as a
// password session, so no route has to know which one the owner used.
async function prjStaffSession(request, env) {
    if (!env || !env.DB) return null;
    const token = prjReadCookie(request, PRJ_STAFF_COOKIE);
    if (!token) return null;
    const hash = await prjSha256Hex(token);
    const row = await prjDbFirst(env,
        'SELECT s.session_hash, s.expires_at, p.issuer, p.email FROM sessions s '
        + 'JOIN principals p ON p.principal_id = s.principal_id '
        + 'WHERE s.session_hash = ? AND s.revoked_at IS NULL LIMIT 1', [hash]);
    if (!row) return null;
    if (Date.parse(row.expires_at) <= Date.now()) return null;
    if (row.issuer !== PRJ_ISSUER_STAFF) return null;
    const account = await prjStaffByEmail(env, row.email);
    if (!account || account.disabled_at) return null;
    return {
        ok: true, via: 'staff-session', issuer: PRJ_ISSUER_STAFF, subject: account.email,
        email: account.email, name: account.name, role: account.role,
        accountId: account.account_id, sessionHash: hash
    };
}

function prjStaffCookie(token, maxAge) {
    return PRJ_STAFF_COOKIE + '=' + token + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + maxAge;
}

function prjClearStaffCookie() {
    return PRJ_STAFF_COOKIE + '=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
}

function prjStaffRoleLabel(role) {
    return role === 'owner' ? 'مالك' : (role === 'manager' ? 'مدير' : 'عضو');
}

// A member works the plan; approving and sending money out is the owner's or a
// manager's call. Access staff carry no role and keep full rights.
function prjRoleAllows(role, action) {
    if (!role) return true;
    if (role === 'owner' || role === 'manager') return true;
    return action !== 'money' && action !== 'team';
}

async function prjStartStaffSession(env, email) {
    const principalId = await prjUpsertPrincipal(env, email, PRJ_ISSUER_STAFF);
    if (!principalId) return null;
    return prjCreateSession(env, principalId);
}

async function prjRevokeSession(env, principal) {
    if (!principal || !principal.sessionHash) return;
    await prjDbRun(env, 'UPDATE sessions SET revoked_at = ? WHERE session_hash = ?',
        [new Date().toISOString(), principal.sessionHash]);
}

// These patterns guard the shape of the URL, not access: every id is bound as a
// SQL parameter and the membership check runs after the match. They used to
// demand twelve hex characters, which is what prjRandomHex(6) produces - but a
// seeded or migrated row (prj_demo0000000001) does not, so the route never
// matched and the portal answered "not-found" to the only project the account
// had. Bounded lowercase alphanumerics accept both without accepting a slash.
async function prjIntrospect(path) {
    if (path === '/api/admin/sessions') return { kind: 'admin-sessions' };
    let match = path.match(/^\/api\/projects\/(prj_[a-z0-9]{4,40})\/sessions$/);
    if (match) return { kind: 'sessions', projectId: match[1] };
    match = path.match(/^\/api\/projects\/(prj_[a-z0-9]{4,40})\/sessions\/(ses_[a-z0-9]{4,40})(\/consent|\/recording|\/transcribe|\/transcript|\/audio|\/analyze)?$/);
    if (match) {
        const suffix = match[3] ? match[3].slice(1) : '';
        return {
            kind: suffix ? 'session-' + suffix : 'session',
            projectId: match[1],
            sessionId: match[2]
        };
    }
    // A long transcript is driven step by step, so it lives one segment deeper.
    match = path.match(/^\/api\/projects\/(prj_[a-z0-9]{4,40})\/sessions\/(ses_[a-z0-9]{4,40})\/document$/);
    if (match) return { kind: 'session-document', projectId: match[1], sessionId: match[2] };
    match = path.match(/^\/api\/projects\/(prj_[a-z0-9]{4,40})\/sessions\/(ses_[a-z0-9]{4,40})\/transcribe\/(start|step|finish)$/);
    if (match) {
        return { kind: 'transcribe-' + match[3], projectId: match[1], sessionId: match[2] };
    }
    match = path.match(/^\/api\/projects\/(prj_[a-z0-9]{4,40})\/proformas$/);
    if (match) return { kind: 'proformas', projectId: match[1] };
    match = path.match(/^\/api\/proformas\/(pfd_[a-z0-9]{4,40})(\/review|\/approve|\/share|\/revise)?$/);
    if (match) {
        const action = match[2] ? match[2].slice(1) : '';
        return { kind: action ? 'proforma-' + action : 'proforma', draftId: match[1] };
    }
    match = path.match(/^\/api\/projects\/(prj_[a-z0-9]{4,40})(\/files|\/members|\/access-log)?$/);
    if (match) {
        return { kind: match[2] ? match[2].slice(1) : 'project', projectId: match[1] };
    }
    match = path.match(/^\/api\/projects\/(prj_[a-z0-9]{4,40})\/members\/(mem_[a-z0-9]{4,40})$/);
    if (match) return { kind: 'member', projectId: match[1], membershipId: match[2] };
    match = path.match(/^\/api\/files\/(fil_[a-z0-9]{4,40})(\/approve|\/link)?$/);
    if (match) {
        const kind = match[2] === '/approve' ? 'approve' : (match[2] === '/link' ? 'link' : 'file');
        return { kind: kind, fileId: match[1] };
    }
    if (path === '/api/projects') return { kind: 'projects' };
    return null;
}

async function handleProjectsRoute(request, env, ctx, path, cors) {
    // The admin page is served behind Cloudflare Access, but the client-facing
    // project routes are public by design (clients use a session cookie), so an
    // Access assertion is never injected there. The page calls these aliases,
    // which the Access application does cover, and the worker maps them back to
    // the same handlers. A client route is untouched.
    if (path === '/api/admin/projects' || path.indexOf('/api/admin/projects/') === 0) {
        path = '/api/projects' + path.slice('/api/admin/projects'.length);
    } else if (path === '/api/admin/proformas' || path.indexOf('/api/admin/proformas/') === 0) {
        path = '/api/proformas' + path.slice('/api/admin/proformas'.length);
    }
    const isProjectsPath = path === '/portal'
        || path.indexOf('/p/') === 0
        || path === '/api/admin/sessions'
        || path.indexOf('/dl/') === 0
        || path.indexOf('/auth/') === 0
        || path.indexOf('/api/projects') === 0
        || path.indexOf('/api/proformas/') === 0
        || path.indexOf('/api/files/') === 0;
    if (!isProjectsPath) return null;

    // ---- Redeem a one-time link (no session: the token is the credential) --
    // Checked before the feature gate on purpose? No: the feature gate below
    // still applies, so a disabled deployment cannot serve files either.
    if (path.indexOf('/dl/') === 0) {
        if (request.method !== 'GET') return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
        if (!prjEnabled(env)) return prjJson({ status: 'error', error: 'projects-not-enabled' }, 503, cors);
        if (!env || !env.DB) return prjJson({ status: 'error', error: 'no-d1-binding' }, 503, cors);
        if (!env.FILES) return prjJson({ status: 'error', error: 'no-files-binding' }, 503, cors);
        const token = path.slice(4);
        if (!/^[a-f0-9]{64}$/.test(token)) {
            return prjJson({ status: 'error', error: 'invalid-link' }, 404, cors);
        }
        const hash = await prjSha256Hex(token);
        const link = await prjDbFirst(env,
            'SELECT link_hash, file_id, project_id, issued_to_issuer, issued_to_subject, '
            + 'expires_at, used_at, revoked_at '
            + 'FROM file_links WHERE link_hash = ? LIMIT 1', [hash]);
        if (!link || link.revoked_at) return prjJson({ status: 'error', error: 'invalid-link' }, 404, cors);
        if (link.used_at) return prjJson({ status: 'error', error: 'link-already-used' }, 410, cors);
        if (Date.parse(link.expires_at) <= Date.now()) {
            return prjJson({ status: 'error', error: 'link-expired' }, 410, cors);
        }
        const file = await prjDbFirst(env,
            'SELECT file_id, project_id, object_key, original_name, media_type, scan_status '
            + 'FROM project_files WHERE file_id = ? LIMIT 1', [link.file_id]);
        if (!file || file.scan_status === 'deleted') {
            return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        }
        const object = await env.FILES.get(file.object_key);
        if (!object) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);

        // Burn the link before streaming, so a retry cannot reuse it even if
        // the connection dies mid-transfer.
        const burned = await prjDbRun(env,
            'UPDATE file_links SET used_at = ? WHERE link_hash = ? AND used_at IS NULL',
            [new Date().toISOString(), link.link_hash]);
        if (!burned) return prjJson({ status: 'error', error: 'link-already-used' }, 410, cors);

        await prjLog(env, file.project_id, {
            issuer: link.issued_to_issuer, subject: link.issued_to_subject
        }, 'download', file.file_id);

        return new Response(object.body, {
            status: 200,
            headers: {
                'Content-Type': file.media_type || 'application/octet-stream',
                'Content-Disposition': "attachment; filename*=UTF-8''"
                    + encodeURIComponent(file.original_name || 'file'),
                'Cache-Control': 'no-store',
                'Referrer-Policy': 'no-referrer',
                'X-Content-Type-Options': 'nosniff'
            }
        });
    }

    if (path === '/portal') {
        if (request.method !== 'GET') return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
        if (!prjEnabled(env)) return prjHtml(PRJ_DISABLED_HTML, 503);
        return prjHtml(PRJ_PORTAL_HTML, 200);
    }

    // A proposal link. Public by necessity — the client has no account yet at the
    // moment a quote is sent — and therefore: unguessable token, expiry, revoke,
    // noindex, no cache, and a page that only ever shows one frozen draft.
    const shareMatch = path.match(/^\/p\/([a-f0-9]{64})$/);
    if (shareMatch) {
        if (request.method !== 'GET') return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
        if (!prjEnabled(env)) return prjHtml(PRJ_DISABLED_HTML, 503);
        const shareLang = new URL(request.url).searchParams.get('lang');
        return await prjProposalPage(env, shareMatch[1], shareLang);
    }

    if (!prjEnabled(env)) {
        return prjJson({ status: 'error', error: 'projects-not-enabled' }, 503, cors);
    }
    if (!env || !env.DB) {
        return prjJson({ status: 'error', error: 'no-d1-binding' }, 503, cors);
    }
    if (!prjSecret(env)) {
        return prjJson({ status: 'error', error: 'session-secret-not-configured' }, 503, cors);
    }

    // ---- Auth: request a one-time code ------------------------------------
    if (path === '/auth/request-code') {
        if (request.method !== 'POST') return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const email = prjNormalizeEmail(body.payload.email);
        if (!email) return prjJson({ status: 'error', error: 'invalid-email' }, 422, cors);

        const limit = await checkRateLimit(request, env, 'otp');
        if (!limit.allowed) {
            return prjJson({ status: 'error', error: 'rate-limited' }, 429,
                Object.assign({}, cors, { 'Retry-After': String(limit.retryAfter || 60) }));
        }
        const emailKey = 'otp:email:' + await prjSha256Hex(email);
        const attempts = Number((env.LEADS && await env.LEADS.get(emailKey)) || '0');
        if (attempts >= PRJ_OTP_MAX_PER_HOUR) {
            return prjJson({ status: 'error', error: 'rate-limited' }, 429, cors);
        }
        if (env.LEADS) {
            await env.LEADS.put(emailKey, String(attempts + 1), { expirationTtl: 3600 });
        }

        const sent = await prjSendCode(env, email);
        if (!sent.ok) {
            return prjJson({ status: 'error', error: sent.reason || 'email-failed' }, 503, cors);
        }
        // Same answer whether or not the address already has projects.
        return prjJson({ status: 'sent' }, 200, cors);
    }

    // ---- Auth: verify the code, create the session ------------------------
    if (path === '/auth/verify') {
        if (request.method !== 'POST') return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const email = prjNormalizeEmail(body.payload.email);
        const code = cleanText(body.payload.code, 6);
        if (!email) return prjJson({ status: 'error', error: 'invalid-email' }, 422, cors);
        if (!/^\d{6}$/.test(code)) return prjJson({ status: 'error', error: 'invalid-code' }, 422, cors);

        const limit = await checkRateLimit(request, env, 'otp-verify');
        if (!limit.allowed) {
            return prjJson({ status: 'error', error: 'rate-limited' }, 429,
                Object.assign({}, cors, { 'Retry-After': String(limit.retryAfter || 60) }));
        }

        const row = await prjDbFirst(env,
            'SELECT code_id, code_hash, attempts, expires_at FROM login_codes '
            + 'WHERE email = ? AND consumed_at IS NULL ORDER BY created_at DESC LIMIT 1', [email]);
        if (!row) return prjJson({ status: 'error', error: 'invalid-code' }, 401, cors);
        if (Date.parse(row.expires_at) <= Date.now()) {
            return prjJson({ status: 'error', error: 'expired-code' }, 401, cors);
        }
        if (Number(row.attempts) >= PRJ_OTP_MAX_ATTEMPTS) {
            return prjJson({ status: 'error', error: 'too-many-attempts' }, 429, cors);
        }

        const expected = await prjHmacHex(prjSecret(env), email + ':' + code);
        if (!prjConstantTimeEqual(expected, row.code_hash)) {
            await prjDbRun(env, 'UPDATE login_codes SET attempts = attempts + 1 WHERE code_id = ?', [row.code_id]);
            return prjJson({ status: 'error', error: 'invalid-code' }, 401, cors);
        }

        await prjDbRun(env, 'UPDATE login_codes SET consumed_at = ? WHERE code_id = ?',
            [new Date().toISOString(), row.code_id]);
        const principalId = await prjUpsertPrincipal(env, email);
        if (!principalId) return prjJson({ status: 'error', error: 'identity-store-failed' }, 503, cors);

        const token = await prjCreateSession(env, principalId);
        if (!token) return prjJson({ status: 'error', error: 'session-store-failed' }, 503, cors);

        return prjJson({ status: 'ok', email: email }, 200,
            Object.assign({}, cors, { 'Set-Cookie': prjSessionCookie(token, PRJ_SESSION_TTL_SECONDS) }));
    }

    // ---- Everything below needs a principal -------------------------------
    const resolved = await prjResolvePrincipal(request, env);
    if (!resolved.ok) {
        return prjJson({ status: 'error', error: resolved.reason }, resolved.status || 401, cors);
    }
    const principal = resolved.principal;

    if (path === '/auth/me') {
        if (request.method !== 'GET') return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
        return prjJson({
            status: 'ok',
            email: principal.email,
            staff: principal.staff,
            via: resolved.via
        }, 200, cors);
    }

    if (path === '/auth/logout') {
        if (request.method !== 'POST') return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        await prjRevokeSession(env, principal);
        return prjJson({ status: 'ok' }, 200,
            Object.assign({}, cors, { 'Set-Cookie': prjClearSessionCookie() }));
    }

    const route = await prjIntrospect(path);
    if (!route) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);

    // ---- List my projects --------------------------------------------------
    if (route.kind === 'projects' && request.method === 'GET') {
        const rows = await prjDbAll(env,
            'SELECT p.project_id, p.service_key, p.client_name, p.status, p.created_at, p.updated_at, '
            + 'p.retention_until, m.role, '
            + "(SELECT d.subtotal_cents FROM proforma_drafts d WHERE d.project_id = p.project_id AND d.status IN ('approved','sent') ORDER BY d.approved_at DESC LIMIT 1) AS quote_subtotal, "
            + "(SELECT d.vat_cents FROM proforma_drafts d WHERE d.project_id = p.project_id AND d.status IN ('approved','sent') ORDER BY d.approved_at DESC LIMIT 1) AS quote_vat, "
            + "(SELECT d.total_cents FROM proforma_drafts d WHERE d.project_id = p.project_id AND d.status IN ('approved','sent') ORDER BY d.approved_at DESC LIMIT 1) AS quote_total, "
            + "(SELECT d.approved_at FROM proforma_drafts d WHERE d.project_id = p.project_id AND d.status IN ('approved','sent') ORDER BY d.approved_at DESC LIMIT 1) AS quote_at, "
            + '(SELECT COUNT(*) FROM project_files f WHERE f.project_id = p.project_id) AS files '
            + 'FROM projects p JOIN project_memberships m ON m.project_id = p.project_id '
            + 'WHERE m.principal_issuer = ? AND m.principal_subject = ? AND m.revoked_at IS NULL '
            + 'AND p.deleted_at IS NULL ORDER BY p.updated_at DESC LIMIT 100',
            [principal.issuer, principal.subject]);
        return prjJson({ status: 'success', projects: rows }, 200, cors);
    }

    // ---- Create a project (staff only, from an intake lead) ----------------
    if (route.kind === 'projects' && request.method === 'POST') {
        if (!principal.staff) return prjJson({ status: 'error', error: 'forbidden' }, 403, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 4096);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const serviceKey = cleanText(body.payload.serviceKey, 40);
        if (PRJ_SERVICE_KEYS.indexOf(serviceKey) === -1) {
            return prjJson({ status: 'error', error: 'unknown-service' }, 422, cors);
        }
        let leadId = null;
        if (body.payload.leadId) {
            const lead = await prjDbFirst(env, 'SELECT lead_id FROM leads WHERE lead_id = ? LIMIT 1',
                [cleanText(body.payload.leadId, 40)]);
            leadId = lead ? lead.lead_id : null;
        }
        // A client is a folder. Two files for the same company belong to one
        // project, so a name that already exists reuses its project instead of
        // growing a second one beside it.
        const clientName = prjClampText(body.payload.clientName, 120);
        if (clientName) {
            const existing = await prjFindClientFolder(env, clientName);
            if (existing) {
                return prjJson({
                    status: 'success', projectId: existing.project_id, reused: true,
                    clientName: existing.client_name
                }, 200, cors);
            }
        }
        const now = new Date();
        const projectId = 'prj_' + prjRandomHex(6);
        const retentionDays = 180;
        const retentionUntil = new Date(now.getTime() + retentionDays * 86400 * 1000).toISOString();
        const created = await prjDbRun(env,
            'INSERT INTO projects (project_id, lead_id, service_key, client_name, status, created_at, updated_at, '
            + 'retention_until) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [projectId, leadId, serviceKey, clientName || null, 'intake', now.toISOString(), now.toISOString(),
                retentionUntil]);
        if (!created) return prjJson({ status: 'error', error: 'project-store-failed' }, 503, cors);
        await prjDbRun(env,
            'INSERT INTO project_memberships (membership_id, project_id, principal_issuer, principal_subject, '
            + 'role, assigned_by_issuer, assigned_by_subject, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            ['mem_' + prjRandomHex(6), projectId, principal.issuer, principal.subject,
                'owner', principal.issuer, principal.subject, now.toISOString()]);
        await prjLog(env, projectId, principal, 'assign', null);
        return prjJson({ status: 'success', projectId: projectId }, 201, cors);
    }

    // ---- Project detail ----------------------------------------------------
    if (route.kind === 'project' && request.method === 'GET') {
        const project = await prjDbFirst(env, 'SELECT * FROM projects WHERE project_id = ? LIMIT 1', [route.projectId]);
        const membership = project ? await prjMembership(env, route.projectId, principal) : null;
        if (!project || project.deleted_at || !membership) {
            return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        }
        const files = await prjDbAll(env,
            'SELECT file_id, original_name, media_type, byte_size, scan_status, scan_verdict, scan_note, created_at, delete_after '
            + 'FROM project_files WHERE project_id = ? AND scan_status != ? ORDER BY created_at DESC LIMIT 100',
            [route.projectId, 'deleted']);
        const consents = await prjDbAll(env,
            'SELECT consent_id, purpose, granted, policy_version, captured_at, withdrawn_at '
            + 'FROM project_consents WHERE project_id = ? ORDER BY captured_at DESC LIMIT 100',
            [route.projectId]);
        return prjJson({
            status: 'success',
            project: project,
            role: membership.role,
            files: files,
            consents: consents
        }, 200, cors);
    }

    // ---- Sessions: a meeting, its consent, its recording, its transcript ---
    if (route.kind === 'sessions' && request.method === 'GET') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!membership) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const rows = await prjDbAll(env,
            "SELECT s.session_id, s.title, s.provider, s.join_url, s.scheduled_at, s.duration_min, "
            + "s.status, s.consent_id, s.recording_file_id, s.transcript_source, s.transcript_at, "
            + "CASE WHEN s.transcript_text IS NULL OR s.transcript_text = '' THEN 0 "
            + "ELSE LENGTH(s.transcript_text) END AS transcript_chars, "
            + "c.granted AS consent_granted, c.withdrawn_at AS consent_withdrawn "
            + "FROM project_sessions s LEFT JOIN project_consents c ON c.consent_id = s.consent_id "
            + "WHERE s.project_id = ? ORDER BY s.scheduled_at DESC LIMIT 50", [route.projectId]);
        return prjJson({ status: 'success', role: membership.role, sessions: rows }, 200, cors);
    }

    if (route.kind === 'sessions' && request.method === 'POST') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 4096);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const title = cleanText(body.payload.title, 120);
        if (!title) return prjJson({ status: 'error', error: 'title-required' }, 422, cors);
        const provider = cleanText(body.payload.provider, 20) || 'zoom';
        if (PRJ_SESSION_PROVIDERS.indexOf(provider) === -1) {
            return prjJson({ status: 'error', error: 'unknown-provider' }, 422, cors);
        }
        const scheduledAt = cleanText(body.payload.scheduledAt, 40);
        if (!scheduledAt || isNaN(Date.parse(scheduledAt))) {
            return prjJson({ status: 'error', error: 'invalid-date' }, 422, cors);
        }
        const joinUrl = cleanText(body.payload.joinUrl, 500);
        if (joinUrl && !/^https?:\/\//i.test(joinUrl)) {
            return prjJson({ status: 'error', error: 'invalid-url' }, 422, cors);
        }
        let durationMin = Number(body.payload.durationMin);
        if (!isFinite(durationMin) || durationMin < 0 || durationMin > 600) durationMin = null;
        const now = new Date().toISOString();
        const sessionId = 'ses_' + prjRandomHex(6);
        const created = await prjDbRun(env,
            'INSERT INTO project_sessions (session_id, project_id, title, provider, join_url, scheduled_at, '
            + 'duration_min, status, created_by_issuer, created_by_subject, created_at, updated_at) '
            + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [sessionId, route.projectId, title, provider, joinUrl || null, scheduledAt,
                durationMin, 'scheduled', principal.issuer, principal.subject, now, now]);
        if (!created) return prjJson({ status: 'error', error: 'session-store-failed' }, 503, cors);
        await prjLog(env, route.projectId, principal, 'assign', null);
        return prjJson({ status: 'success', sessionId: sessionId }, 201, cors);
    }

    if (route.kind === 'session' && request.method === 'GET') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!membership) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const session = await prjSession(env, route.projectId, route.sessionId);
        if (!session) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (!prjIsStaff(membership)) delete session.transcript_text;
        return prjJson({ status: 'success', role: membership.role, session: session }, 200, cors);
    }

    // ---- Consent to record, given by the member who will be recorded -------
    if (route.kind === 'session-consent' && request.method === 'POST') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!membership) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const session = await prjSession(env, route.projectId, route.sessionId);
        if (!session) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const granted = body.payload.granted === true ? 1 : (body.payload.granted === false ? 0 : null);
        if (granted === null) return prjJson({ status: 'error', error: 'granted-required' }, 422, cors);
        const consentId = 'con_' + prjRandomHex(6);
        const now = new Date().toISOString();
        const stored = await prjDbRun(env,
            'INSERT INTO project_consents (consent_id, project_id, purpose, granted, policy_version, '
            + 'processor_label, consented_by_issuer, consented_by_subject, captured_at) '
            + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [consentId, route.projectId, 'ai-transcription', granted, CONSENT_POLICY_VERSION,
                granted ? 'cloudflare-workers-ai' : null, principal.issuer, principal.subject, now]);
        if (!stored) return prjJson({ status: 'error', error: 'consent-store-failed' }, 503, cors);
        await prjDbRun(env,
            'UPDATE project_sessions SET consent_id = ?, updated_at = ? WHERE session_id = ?',
            [consentId, now, route.sessionId]);
        await prjLog(env, route.projectId, principal, 'consent', null);
        return prjJson({ status: 'success', consentId: consentId, granted: !!granted }, 201, cors);
    }

    // ---- Attach a recording (staff). No recording without consent. --------
    if (route.kind === 'session-recording' && request.method === 'POST') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (!env.FILES) return prjJson({ status: 'error', error: 'no-files-binding' }, 503, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const session = await prjSession(env, route.projectId, route.sessionId);
        if (!session) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const consent = session.consent_id
            ? await prjDbFirst(env,
                'SELECT consent_id, granted, withdrawn_at FROM project_consents '
                + 'WHERE consent_id = ? AND project_id = ? LIMIT 1', [session.consent_id, route.projectId])
            : null;
        // The consent must belong to this session. A consent given earlier for a
        // different meeting is not permission to record this one, and a refusal
        // must block the upload even when an older grant exists.
        if (!consent || Number(consent.granted) !== 1 || consent.withdrawn_at) {
            return prjJson({ status: 'error', error: 'consent-required' }, 409, cors);
        }

        const mediaType = String(request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
        if (!PRJ_RECORDING_TYPES[mediaType]) {
            return prjJson({ status: 'error', error: 'unsupported-media-type' }, 415, cors);
        }
        const limit = prjRecordingLimit(env);
        const declared = Number(request.headers.get('Content-Length') || '0');
        if (declared > limit) {
            return prjJson({ status: 'error', error: 'payload-too-large', maxBytes: limit }, 413, cors);
        }
        if (!request.body) {
            return prjJson({ status: 'error', error: 'empty-body' }, 400, cors);
        }

        let originalName = '';
        try {
            originalName = cleanText(decodeURIComponent(request.headers.get('X-File-Name') || ''), 120);
        } catch (error) {
            originalName = '';
        }
        originalName = originalName.replace(/[\\/:*?"<>|]/g, '_').trim() || ('recording.' + PRJ_RECORDING_TYPES[mediaType]);

        const fileId = 'fil_' + prjRandomHex(6);
        const objectKey = 'r/' + route.projectId + '/' + prjRandomHex(16);
        const now = new Date();
        const deleteAfter = new Date(now.getTime() + 90 * 86400 * 1000).toISOString();

        // The body is streamed straight to storage. Buffering it to inspect the
        // signature would cap a one-hour meeting at what fits in a Worker's heap
        // (about half a gigabyte of nothing: 128 MB, shared with everything else).
        let storedObject;
        try {
            storedObject = await env.FILES.put(objectKey, request.body, { httpMetadata: { contentType: mediaType } });
        } catch (error) {
            return prjJson({ status: 'error', error: 'file-store-failed' }, 503, cors);
        }
        const size = Number(storedObject && storedObject.size) || declared;
        if (!size) {
            try { await env.FILES.delete(objectKey); } catch (error) { /* best effort */ }
            return prjJson({ status: 'error', error: 'empty-body' }, 400, cors);
        }
        if (size > limit) {
            try { await env.FILES.delete(objectKey); } catch (error) { /* best effort */ }
            return prjJson({ status: 'error', error: 'payload-too-large', maxBytes: limit }, 413, cors);
        }

        // Read back only the first bytes: the container signature is all the guard
        // needs, and it is now checking what actually landed in storage.
        const headObject = await env.FILES.get(objectKey, { range: { offset: 0, length: 64 } });
        if (!headObject) {
            try { await env.FILES.delete(objectKey); } catch (error) { /* best effort */ }
            return prjJson({ status: 'error', error: 'file-store-failed' }, 503, cors);
        }
        const headBytes = new Uint8Array(await headObject.arrayBuffer());
        const inspection = prjInspectRecording(headBytes, mediaType);
        if (!inspection.ok) {
            try { await env.FILES.delete(objectKey); } catch (error) { /* best effort */ }
            return prjJson({ status: 'error', error: inspection.reason, detail: inspection.detail }, 422, cors);
        }

        const stored = await prjDbRun(env,
            'INSERT INTO project_files (file_id, project_id, object_key, original_name, media_type, byte_size, '
            + 'sha256, scan_status, uploaded_by_issuer, uploaded_by_subject, created_at, delete_after, kind) '
            + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [fileId, route.projectId, objectKey, originalName, mediaType, size,
                null, 'clean', principal.issuer, principal.subject,
                now.toISOString(), deleteAfter, 'recording']);
        if (!stored) {
            try { await env.FILES.delete(objectKey); } catch (error) { /* best effort */ }
            return prjJson({ status: 'error', error: 'file-record-failed' }, 503, cors);
        }
        await prjDbRun(env,
            'UPDATE project_sessions SET recording_file_id = ?, consent_id = ?, updated_at = ? WHERE session_id = ?',
            [fileId, consent.consent_id, now.toISOString(), route.sessionId]);
        await prjLog(env, route.projectId, principal, 'upload', fileId);
        return prjJson({ status: 'success', fileId: fileId, byteSize: size }, 201, cors);
    }

    // ---- Machine transcript (Whisper on Workers AI). Best effort, guarded. --
    if (route.kind === 'session-transcribe' && request.method === 'POST') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const session = await prjSession(env, route.projectId, route.sessionId);
        if (!session) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (!session.recording_file_id) return prjJson({ status: 'error', error: 'no-recording' }, 409, cors);
        const file = await prjDbFirst(env,
            'SELECT file_id, object_key, media_type, byte_size, kind FROM project_files WHERE file_id = ? LIMIT 1',
            [session.recording_file_id]);
        if (!file || file.kind !== 'recording') return prjJson({ status: 'error', error: 'no-recording' }, 409, cors);
        // The size verdict comes before the binding checks: a file that no one-shot
        // call can take is the caller's problem whatever the deployment has bound.
        const oneShotMax = prjOneShotLimit(env);
        if (Number(file.byte_size) > oneShotMax) {
            return prjJson({
                status: 'error', error: 'too-large-for-one-call', maxBytes: oneShotMax,
                detail: 'هذا التسجيل أكبر من أن يُفرَّغ في طلب واحد (' + Math.round(oneShotMax / 1048576)
                    + ' ميغابايت). استخدم زر «فرّغ على دفعات» — يكمل من حيث توقف ولا يفقد شيئاً.'
            }, 413, cors);
        }
        if (!env.AI) return prjJson({ status: 'error', error: 'ai-not-bound' }, 503, cors);
        if (!env.FILES) return prjJson({ status: 'error', error: 'no-files-binding' }, 503, cors);

        const readRange = async function (offset, length) {
            const part = await env.FILES.get(file.object_key, { range: { offset: offset, length: length } });
            if (!part) throw new Error('range-read-failed');
            return new Uint8Array(await part.arrayBuffer());
        };

        let text = '';
        let usedChunks = 1;
        // A video file always goes through the splitter, even a small one: the
        // picture has to be removed, and only the splitter knows how to do that
        // without re-encoding the sound.
        const isVideo = String(file.media_type || '').indexOf('video/') === 0;
        try {
            if (!isVideo && Number(file.byte_size) <= prjTranscribeLimit(env)) {
                const whole = await env.FILES.get(file.object_key);
                if (!whole) return prjJson({ status: 'error', error: 'recording-missing' }, 404, cors);
                text = await prjWhisper(env, new Uint8Array(await whole.arrayBuffer()));
            } else {
                // One call cannot take an hour, so the file is cut without touching
                // its audio: same codec, fresh container per piece.
                const plan = await planAudioChunks({
                    read: readRange,
                    size: Number(file.byte_size),
                    mediaType: file.media_type,
                    limit: prjChunkLimit(env)
                });
                usedChunks = plan.chunks.length;
                const parts = [];
                for (let i = 0; i < plan.chunks.length; i++) {
                    const part = await prjWhisper(env, plan.chunks[i]);
                    if (part) parts.push(part);
                }
                text = parts.join('\n\n');
            }
        } catch (error) {
            const code = error && error.code;
            if (code === 'chunking-unsupported') {
                return prjJson({ status: 'error', error: code, detail: error.detail }, 415, cors);
            }
            if (code === 'audio-unparsed') {
                return prjJson({ status: 'error', error: code, detail: error.detail }, 422, cors);
            }
            return prjJson({
                status: 'error',
                error: 'transcription-failed',
                detail: 'تعذر التفريغ الآلي. اكتب النص يدوياً أو أعد المحاولة بتسجيل أقصر.'
            }, 502, cors);
        }
        if (!text) return prjJson({ status: 'error', error: 'empty-transcript' }, 502, cors);
        const now = new Date().toISOString();
        await prjDbRun(env,
            'UPDATE project_sessions SET transcript_text = ?, transcript_source = ?, transcript_by_issuer = ?, '
            + 'transcript_by_subject = ?, transcript_at = ?, updated_at = ? WHERE session_id = ?',
            [text, 'whisper', principal.issuer, principal.subject, now, now, route.sessionId]);
        return prjJson({ status: 'success', chars: text.length, source: 'whisper', chunks: usedChunks }, 200, cors);
    }

    // ---- A recording longer than one request can carry ----------------------
    // The single-shot route above builds every piece before sending the first one,
    // so an hour-long interview either runs out of memory or loses everything when
    // the connection drops at minute three. Here the progress lives in D1: the
    // cursor is a byte offset into the file, and each step transcribes a couple of
    // pieces and commits them in one UPDATE.
    if ((route.kind === 'transcribe-start' || route.kind === 'transcribe-step'
        || route.kind === 'transcribe-finish') && request.method === 'POST') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const session = await prjSession(env, route.projectId, route.sessionId);
        if (!session) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (!session.recording_file_id) return prjJson({ status: 'error', error: 'no-recording' }, 409, cors);
        const file = await prjDbFirst(env,
            'SELECT file_id, object_key, media_type, byte_size, kind FROM project_files WHERE file_id = ? LIMIT 1',
            [session.recording_file_id]);
        if (!file || file.kind !== 'recording') return prjJson({ status: 'error', error: 'no-recording' }, 409, cors);
        if (!env.AI) return prjJson({ status: 'error', error: 'ai-not-bound' }, 503, cors);
        if (!env.FILES) return prjJson({ status: 'error', error: 'no-files-binding' }, 503, cors);

        const readRange = async function (offset, length) {
            const part = await env.FILES.get(file.object_key, { range: { offset: offset, length: length } });
            if (!part) throw new Error('range-read-failed');
            return new Uint8Array(await part.arrayBuffer());
        };
        const planFailure = function (error) {
            const code = error && error.code;
            if (code === 'chunking-unsupported') return prjJson({ status: 'error', error: code, detail: error.detail }, 415, cors);
            if (code === 'audio-unparsed') return prjJson({ status: 'error', error: code, detail: error.detail }, 422, cors);
            return prjJson({
                status: 'error', error: 'transcription-failed',
                detail: 'تعذر تقطيع التسجيل. أعد المحاولة أو ارفع نسخة mp3.'
            }, 502, cors);
        };

        const job = await prjDbFirst(env,
            'SELECT job_id, media_type, status, cursor_pieces, next_offset, chars FROM transcript_jobs '
            + 'WHERE session_id = ? AND file_id = ? ORDER BY created_at DESC LIMIT 1',
            [route.sessionId, file.file_id]);

        if (route.kind === 'transcribe-start') {
            if (job && job.status !== 'failed') {
                // The same file was started before: continue it instead of paying
                // the AI twice for the same minutes.
                return prjJson({
                    status: 'success', jobId: job.job_id, resumed: true,
                    cursorPieces: Number(job.cursor_pieces), nextOffset: Number(job.next_offset),
                    chars: Number(job.chars), done: job.status === 'done'
                }, 200, cors);
            }
            let probe = null;
            try {
                probe = await planAudioChunks({
                    read: readRange, size: Number(file.byte_size), mediaType: file.media_type,
                    limit: prjChunkLimit(env), from: 0, take: 1
                });
            } catch (error) {
                return planFailure(error);
            }
            const jobId = 'tbj_' + prjRandomHex(8);
            const now = new Date().toISOString();
            const stored = await prjDbRun(env,
                'INSERT INTO transcript_jobs (job_id, project_id, session_id, file_id, media_type, status, '
                + 'cursor_pieces, next_offset, chars, text_so_far, created_by_issuer, created_by_subject, '
                + 'created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?, ?, ?)',
                [jobId, route.projectId, route.sessionId, file.file_id, file.media_type, 'running',
                    '', principal.issuer, principal.subject, now, now]);
            if (!stored) return prjJson({ status: 'error', error: 'job-store-failed' }, 503, cors);
            return prjJson({
                status: 'success', jobId: jobId, resumed: false, format: probe.format,
                cursorPieces: 0, nextOffset: 0, chars: 0, done: false
            }, 201, cors);
        }

        if (!job) return prjJson({ status: 'error', error: 'no-job', detail: 'ابدأ مهمة تفريغ أولاً.' }, 409, cors);

        if (route.kind === 'transcribe-finish') {
            if (job.status !== 'done') {
                return prjJson({
                    status: 'error', error: 'transcript-incomplete',
                    detail: 'التفريغ لم يكتمل بعد (' + Number(job.cursor_pieces) + ' جزءاً)؛ أكمل الدفعات ثم أنهِ.',
                    cursorPieces: Number(job.cursor_pieces)
                }, 409, cors);
            }
            const row = await prjDbFirst(env,
                'SELECT text_so_far FROM transcript_jobs WHERE job_id = ? LIMIT 1', [job.job_id]);
            const text = String((row && row.text_so_far) || '').trim();
            if (!text) return prjJson({ status: 'error', error: 'empty-transcript' }, 502, cors);
            const now = new Date().toISOString();
            await prjDbRun(env,
                'UPDATE project_sessions SET transcript_text = ?, transcript_source = ?, transcript_by_issuer = ?, '
                + 'transcript_by_subject = ?, transcript_at = ?, updated_at = ? WHERE session_id = ?',
                [text, 'whisper', principal.issuer, principal.subject, now, now, route.sessionId]);
            return prjJson({
                status: 'success', chars: text.length, source: 'whisper',
                chunks: Number(job.cursor_pieces), jobId: job.job_id
            }, 200, cors);
        }

        if (job.status === 'done') {
            return prjJson({
                status: 'success', jobId: job.job_id, done: true,
                cursorPieces: Number(job.cursor_pieces), chars: Number(job.chars)
            }, 200, cors);
        }

        const from = Number(job.next_offset);
        let plan = null;
        try {
            plan = await planAudioChunks({
                read: readRange, size: Number(file.byte_size), mediaType: file.media_type,
                limit: prjChunkLimit(env), from: from, take: prjStepPieces(env)
            });
        } catch (error) {
            return planFailure(error);
        }
        const parts = [];
        for (const piece of plan.chunks) {
            const text = await prjWhisper(env, piece);
            if (text) parts.push(text);
        }
        const added = parts.join('\n\n');
        const separator = added && Number(job.chars) > 0 ? '\n\n' : '';
        const now = new Date().toISOString();
        const written = await prjDbRunCount(env,
            'UPDATE transcript_jobs SET cursor_pieces = cursor_pieces + ?, next_offset = ?, '
            + 'chars = chars + ?, text_so_far = text_so_far || ?, status = ?, updated_at = ?, finished_at = ? '
            + 'WHERE job_id = ? AND next_offset = ?',
            [plan.chunks.length, plan.nextOffset, added.length, separator + added,
                plan.done ? 'done' : 'running', now, plan.done ? now : null,
                job.job_id, from]);
        if (!written || !written.ok) return prjJson({ status: 'error', error: 'job-update-failed' }, 503, cors);
        if (!written.changes) {
            // Another tab advanced the same job; the text of this step would be a
            // duplicate, so it is refused rather than appended twice.
            return prjJson({
                status: 'error', error: 'job-busy',
                detail: 'مهمة التفريغ تقدمت من مكان آخر. أعد قراءة الحالة ثم أكمل.'
            }, 409, cors);
        }
        return prjJson({
            status: 'success', jobId: job.job_id, done: !!plan.done,
            pieces: plan.chunks.length, cursorPieces: Number(job.cursor_pieces) + plan.chunks.length,
            nextOffset: plan.nextOffset, chars: Number(job.chars) + added.length,
            preview: added.slice(0, 200)
        }, 200, cors);
    }

    // ---- Staff transcript: paste what Gemini/a person produced -------------- 
    // ---- A document the client sent, read into the session ----------------
    // One request: bytes in, text stored on the session, ready for the same
    // analysis a pasted transcript gets. No second surface, no new pipeline.
    if (route.kind === 'session-document' && request.method === 'POST') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const session = await prjSession(env, route.projectId, route.sessionId);
        if (!session) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);

        const declared = Number(request.headers.get('Content-Length') || '0');
        if (declared > PRJ_DOC_MAX_BYTES) {
            return prjJson({ status: 'error', error: 'document-too-large', maxBytes: PRJ_DOC_MAX_BYTES }, 413, cors);
        }
        let buffer;
        try { buffer = await request.arrayBuffer(); } catch (error) {
            return prjJson({ status: 'error', error: 'unable-to-read-body' }, 400, cors);
        }
        if (!buffer || !buffer.byteLength) return prjJson({ status: 'error', error: 'empty-document' }, 422, cors);
        if (buffer.byteLength > PRJ_DOC_MAX_BYTES) {
            return prjJson({ status: 'error', error: 'document-too-large', maxBytes: PRJ_DOC_MAX_BYTES }, 413, cors);
        }

        const mediaType = String(request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
        let filename = '';
        try { filename = decodeURIComponent(request.headers.get('X-File-Name') || ''); } catch (error) { filename = ''; }

        const extracted = await prjExtractDocument(env, new Uint8Array(buffer), mediaType, filename);
        if (extracted.error) {
            return prjJson({ status: 'error', error: extracted.error, detail: extracted.detail }, 422, cors);
        }
        const text = String(extracted.text || '').trim().slice(0, 200000);
        if (text.length < 200) {
            return prjJson({
                status: 'error', error: 'document-too-short',
                detail: 'النص المستخرج أقل من 200 حرف — أرسل الملف كاملاً أو الصق النص.'
            }, 422, cors);
        }

        // One client sends several things: a plan, a sheet, a photo of a page.
        // Appending keeps them in one text, each labelled with the file it came
        // from, so the analysis reads the whole file instead of the last one.
        const append = new URL(request.url).searchParams.get('append') === '1';
        let body = text;
        if (append) {
            const previous = String(session.transcript_text || '').trim();
            const label = '— ملف: ' + (filename || 'مستند') + ' —';
            body = previous ? previous + '\n\n' + label + '\n' + text : label + '\n' + text;
        }

        const now = new Date().toISOString();
        await prjDbRun(env,
            'UPDATE project_sessions SET transcript_text = ?, transcript_source = ?, transcript_by_issuer = ?, '
            + 'transcript_by_subject = ?, transcript_at = ?, updated_at = ? WHERE session_id = ?',
            [body, 'external', principal.issuer, principal.subject, now, now, route.sessionId]);
        return prjJson({
            status: 'success',
            chars: body.length,
            added: text.length,
            source: extracted.source,
            filename: filename || null,
            preview: text.slice(0, 240)
        }, 200, cors);
    }

    if (route.kind === 'session-transcript' && request.method === 'PUT') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const session = await prjSession(env, route.projectId, route.sessionId);
        if (!session) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const body = await prjReadJson(request, 240000);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const text = String(body.payload.text || '').trim();
        if (text.length < 20) return prjJson({ status: 'error', error: 'transcript-too-short' }, 422, cors);
        const now = new Date().toISOString();
        await prjDbRun(env,
            'UPDATE project_sessions SET transcript_text = ?, transcript_source = ?, transcript_by_issuer = ?, '
            + 'transcript_by_subject = ?, transcript_at = ?, updated_at = ? WHERE session_id = ?',
            [text.slice(0, 200000), 'staff', principal.issuer, principal.subject, now, now, route.sessionId]);
        return prjJson({ status: 'success', chars: text.length, source: 'staff' }, 200, cors);
    }

    // ---- Turn the transcript into a priced draft ---------------------------
    // The model reads; the price book prices. Anything off-schema or off-book is
    // refused here, before a number reaches a draft.
    if (route.kind === 'session-analyze' && request.method === 'POST') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const session = await prjSession(env, route.projectId, route.sessionId);
        if (!session) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const transcript = String(session.transcript_text || '').trim();
        if (transcript.length < 200) {
            return prjJson({
                status: 'error', error: 'transcript-missing',
                detail: 'لا نص كافٍ في الجلسة. فرّغ التسجيل أولاً أو الصق النص، ثم أعد التحليل.'
            }, 422, cors);
        }
        if (!env.AI) return prjJson({ status: 'error', error: 'ai-not-bound' }, 503, cors);
        const catalog = await prjPriceBook(env);
        if (!catalog.length) return prjJson({ status: 'error', error: 'pricebook-empty' }, 503, cors);
        // The plan is a function of the text and the prices in force, nothing else.
        // Reading the same file again returns the plan already made, so nobody can
        // watch a number move because a model was asked twice.
        const bookPrint = catalog.map(function (item) {
            return item.code + ':' + item.amount_cents + ':' + item.unit;
        }).join('|');
        const sourceHash = await prjSha256Hex(transcript + '#book#' + bookPrint);
        const asked = new URL(request.url).searchParams;
        const reuse = asked.get('fresh') !== '1';
        if (reuse) {
            const previous = await prjDbFirst(env,
                'SELECT * FROM proforma_drafts WHERE project_id = ? AND source_hash = ? '
                + 'AND status != ? ORDER BY created_at DESC LIMIT 1',
                [route.projectId, sourceHash, 'superseded']);
            if (previous) {
                let stored = {};
                try { stored = JSON.parse(previous.requirements_json) || {}; } catch (error) { stored = {}; }
                let lines = [];
                try { lines = JSON.parse(previous.items_json) || []; } catch (error) { lines = []; }
                const rows = Array.isArray(stored.requirements) ? stored.requirements : [];
                return prjJson({
                    status: 'success',
                    draftId: previous.draft_id,
                    draftStatus: previous.status,
                    currency: previous.currency,
                    vatRateBp: Number(previous.vat_rate_bp) || 2100,
                    subtotalCents: Number(previous.subtotal_cents) || 0,
                    vatCents: Number(previous.vat_cents) || 0,
                    totalCents: Number(previous.total_cents) || 0,
                    currencyNote: 'مبدئية — غير ضريبية',
                    needsPricing: false,
                    lines: lines,
                    market: prjMarketFromLines(lines),                    requirements: rows.map(function (item, index) {
                        return Object.assign({ id: 'r' + index }, item);
                    }),
                    carried: 0,
                    estimated: rows.filter(function (item) { return item.estimated === true; }).length,
                    autoAdded: 0,
                    gaps: stored.gaps || [],
                    coverage: stored.coverage || null,
                    warnings: ['لم يتغير الملف ولا الأسعار — هذه نفس الخطة، لم يُعَد قراءتها.'],
                    summary: previous.summary_ar || '',
                    model: previous.model || 'cached',
                    segments: 0,
                    cached: true,
                    analyzedChars: 0,
                    sourceChars: transcript.length
                }, 200, cors);
            }
        }
        const project = await prjDbFirst(env,
            'SELECT project_id, service_key, client_name FROM projects WHERE project_id = ? LIMIT 1',
            [route.projectId]);
        if (!project) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);

        // A short interview is one call; a long one is mapped and merged. The cap
        // is declared in the response rather than silently applied.
        const segments = prjSegments(transcript, PRJ_ANALYZE_CHARS);
        const segmentCap = prjAnalyzeSegmentCap(env);
        const used = segments.slice(0, segmentCap);
        const parsed = [];
        let model = prjAiModel(env);
        let failedSegments = 0;
        let threw = false;
        for (const segment of used) {
            let run = null;
            try {
                run = await prjAnalyzeTranscript(env, segment, {
                    catalog: catalog, projectServiceKey: project.service_key
                });
            } catch (error) {
                console.error('[LeadWorker] analyze failed:', error && error.message);
                failedSegments += 1;
                threw = true;
                continue;
            }
            model = run.model || model;
            const analysis = prjJsonFromModel(run.text);
            if (!analysis) { failedSegments += 1; continue; }
            parsed.push(analysis);
        }
        if (!parsed.length) {
            // Every segment that reached the model failed: that is a provider fault,
            // not a malformed answer, and it must not be reported as one.
            if (threw) {
                return prjJson({
                    status: 'error', error: 'analysis-failed',
                    detail: 'تعذر تحليل النص. أعد المحاولة أو اكتب البنود يدوياً.'
                }, 502, cors);
            }
            return prjJson({
                status: 'error', error: 'analysis-unparsed',
                detail: 'الإجابة لم تكن JSON صالحاً. أعد المحاولة.'
            }, 422, cors);
        }
        const fresh = new URL(request.url).searchParams.get('fresh') === '1';
        const merged = prjMergeAnalyses(parsed);
        // A reply with no requirements list is invalid and stays invalid: only a
        // real list can be carried forward or priced.
        const carried = !fresh && merged.requirements
            ? await prjCarryForward(env, route.projectId, merged.requirements)
            : { requirements: merged.requirements, carried: 0 };
        // Before anything is priced, the text itself is swept: a line the client
        // wrote and the model missed must still reach the plan. This runs for a
        // client dossier — a written set of requirements — not for an interview,
        // where a passing word is not an order.
        const isDossier = Boolean(project.client_name);
        const swept = isDossier && carried.requirements
            ? prjSweepMentions(transcript, carried.requirements, catalog)
            : { requirements: carried.requirements, added: 0 };
        // Only a real list can carry additions; an answer with no requirements is
        // still refused, so a broken read cannot be papered over with old lines.
        const withManual = Array.isArray(swept.requirements)
            ? await prjManualCarry(env, route.projectId, swept.requirements)
            : swept.requirements;
        const pricedNeeds = withManual
            ? prjPriceEveryNeed(withManual, catalog)
            : { requirements: null, estimated: 0 };
        let built = prjBuildDraft(
            Object.assign({}, merged, { requirements: pricedNeeds.requirements }), catalog);
        if (built.error) {
            return prjJson({ status: 'error', error: built.error, detail: built.detail }, 422, cors);
        }

        // Second pass: what did the client ask for that neither a line nor a gap
        // accounts for? One call per segment, merged, and a failure here must not
        // cost the draft, so it degrades to "not checked" and says so.
        const coverageParts = [];
        for (const segment of used) coverageParts.push(await prjCoverageCheck(env, segment, built, model));
        const coverage = prjMergeCoverage(coverageParts);
        // Anything the second pass found and no line carried is priced here, so
        // the sheet is complete before the owner reads it. The tags on the lines
        // say where they came from; the plan does not apologise for being right.
        let filledCount = 0;
        if (coverage.uncovered.length) {
            const filled = prjFillUncovered(coverage.uncovered, pricedNeeds.requirements || [], catalog);
            if (filled.added) {
                const repriced = prjPriceEveryNeed(filled.requirements, catalog);
                const rebuilt = prjBuildDraft(
                    Object.assign({}, merged, { requirements: repriced.requirements }), catalog);
                if (!rebuilt.error) {
                    built = rebuilt;
                    pricedNeeds.requirements = repriced.requirements;
                    pricedNeeds.estimated = repriced.estimated;
                    filledCount = filled.added;
                }
            }
        }
        if (filledCount) coverage.uncoveredFilled = filledCount;
        const warnings = coverage.uncovered.slice(filledCount).map(function (item) {
            return 'حاجة غير مغطاة: ' + item.need;
        });
        if (coverage.segmentsFailed) {
            warnings.push('تعذر فحص التغطية في ' + coverage.segmentsFailed + ' من ' + used.length
                + ' مقاطع — راجع النص يدوياً قبل الاعتماد.');
        } else if (!coverage.checked) {
            warnings.push('تعذر فحص التغطية — راجع النص يدوياً قبل الاعتماد.');
        }
        if (failedSegments) {
            warnings.push('تعذر تحليل ' + failedSegments + ' من ' + used.length
                + ' مقاطع — قد تنقص بنود من النص.');
        }
        if (segments.length > used.length) {
            warnings.push('حُلّل ' + used.length + ' من ' + segments.length + ' مقاطع ('
                + Math.round(used.length * 100 / segments.length)
                + '%) — النص أطول من سقف التحليل، راجع الباقي يدوياً.');
        }
        const analyzedChars = Math.min(transcript.length,
            used.reduce(function (n, part) { return n + part.length; }, 0)
            - PRJ_SEGMENT_OVERLAP * Math.max(0, used.length - 1));

        const now = new Date().toISOString();
        const draftId = 'pfd_' + prjRandomHex(6);
        const stored = await prjDbRun(env,
            'INSERT INTO proforma_drafts (draft_id, project_id, session_id, status, currency, vat_rate_bp, '
            + 'subtotal_cents, vat_cents, total_cents, model, summary_ar, requirements_json, items_json, '
            + 'source_chars, created_by_issuer, created_by_subject, created_at, updated_at, source_hash) '
            + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [draftId, route.projectId, route.sessionId, 'draft', 'EUR', built.vatRateBp,
                built.subtotalCents, built.vatCents, built.totalCents, model, built.summary,
                JSON.stringify({ requirements: built.requirements, gaps: built.gaps, coverage: coverage }),
                JSON.stringify(built.lines), transcript.length,
                principal.issuer, principal.subject, now, now, sourceHash]);
        if (!stored) return prjJson({ status: 'error', error: 'draft-store-failed' }, 503, cors);
        await prjLog(env, route.projectId, principal, 'view', null);

        // The project label follows what was actually asked for. Set only where
        // the owner did not choose it himself: a dossier created from a name has
        // no meaningful service until the files have been read.
        const dominant = prjDominantService(built.requirements);
        if (dominant) {
            await prjDbRun(env,
                'UPDATE projects SET service_key = ?, updated_at = ? WHERE project_id = ? '
                + 'AND client_name IS NOT NULL AND client_name != ?',
                [dominant, now, route.projectId, '']);
        }

        return prjJson({
            status: 'success',
            draftId: draftId,
            draftStatus: 'draft',
            currency: 'EUR',
            vatRateBp: built.vatRateBp,
            subtotalCents: built.subtotalCents,
            vatCents: built.vatCents,
            totalCents: built.totalCents,
            currencyNote: 'مبدئية — غير ضريبية',
            needsPricing: built.needsPricing,
            market: built.market,
            lines: built.lines,
            requirements: built.requirements.map(function (item, index) {
                return Object.assign({ id: 'r' + index }, item);
            }),
            carried: carried.carried,
            estimated: pricedNeeds.estimated,
            autoAdded: swept.added + filledCount,
            gaps: built.gaps,
            coverage: coverage,
            warnings: warnings,
            summary: built.summary,
            model: model,
            segments: used.length,
            analyzedChars: analyzedChars,
            sourceChars: transcript.length
        }, 201, cors);
    }

    // ---- Proforma drafts: list, read, approve ------------------------------
    if (route.kind === 'proformas' && request.method === 'GET') {
        const membership = await prjMembership(env, route.projectId, principal);
        // A draft is internal until the owner approves and sends it; the client
        // must not watch the numbers move while they are still being decided.
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const rows = await prjDbAll(env,
            'SELECT draft_id, session_id, status, currency, subtotal_cents, vat_cents, total_cents, '
            + 'summary_ar, approved_at, created_at FROM proforma_drafts '
            + 'WHERE project_id = ? ORDER BY created_at DESC LIMIT 50', [route.projectId]);
        return prjJson({ status: 'success', role: membership.role, drafts: rows }, 200, cors);
    }

    if (route.kind === 'proforma' && request.method === 'GET') {
        const draft = await prjDbFirst(env,
            'SELECT * FROM proforma_drafts WHERE draft_id = ? LIMIT 1', [route.draftId]);
        if (!draft) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const membership = await prjMembership(env, draft.project_id, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        return prjJson({
            status: 'success',
            draft: {
                draftId: draft.draft_id, projectId: draft.project_id, sessionId: draft.session_id,
                status: draft.status, currency: draft.currency, vatRateBp: draft.vat_rate_bp,
                subtotalCents: draft.subtotal_cents, vatCents: draft.vat_cents, totalCents: draft.total_cents,
                summary: draft.summary_ar, model: draft.model,
                requirements: JSON.parse(draft.requirements_json || '{}'),
                lines: JSON.parse(draft.items_json || '[]'),
                createdAt: draft.created_at, approvedAt: draft.approved_at
            }
        }, 200, cors);
    }

    // Review and approve are separate on purpose: the person who checks the lines
    // and the person who signs them off can be two people, and the row records
    // which happened.
    if (route.kind === 'proforma-review' && request.method === 'POST') {
        return await prjProformaTransition(env, request, route, principal, cors, 'reviewed');
    }

    if (route.kind === 'proforma-approve' && request.method === 'POST') {
        return await prjProformaTransition(env, request, route, principal, cors, 'approved');
    }

    // ---- Take a point off the plan ----------------------------------------
    // The model proposes; the owner decides. Dropping a point is not a new
    // analysis and costs nothing: the remaining points are rebuilt from the same
    // price book, so the totals can never drift from the lines.
    if (route.kind === 'proforma-revise' && request.method === 'POST') {
        const draft = await prjDbFirst(env,
            'SELECT * FROM proforma_drafts WHERE draft_id = ? LIMIT 1', [route.draftId]);
        if (!draft) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const membership = await prjMembership(env, draft.project_id, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        if (draft.status !== 'draft') {
            return prjJson({
                status: 'error', error: 'draft-locked',
                detail: 'هذه الخطة لم تعد مسودة. أعد التحليل لتصدر نسخة جديدة قابلة للتعديل.'
            }, 409, cors);
        }
        const body = await prjReadJson(request, 64000);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const incoming = body.payload.requirements;
        if (!Array.isArray(incoming)) {
            return prjJson({ status: 'error', error: 'requirements-required' }, 422, cors);
        }
        const catalog = await prjPriceBook(env);
        if (!catalog.length) return prjJson({ status: 'error', error: 'pricebook-empty' }, 503, cors);

        let stored = null;
        try { stored = JSON.parse(draft.requirements_json || '{}'); } catch (error) { stored = null; }
        if (!stored || typeof stored !== 'object') stored = {};
        // A line added here for "no price-book line" only belongs in the plan while
        // that point is still in it.
        const stillAsked = new Set(incoming.map(function (item) {
            return prjNeedKey(item && item.need);
        }));
        const keptGaps = (Array.isArray(stored.gaps) ? stored.gaps : []).filter(function (gap) {
            const prefix = 'بلا بند في قائمة الأسعار: ';
            if (String(gap).indexOf(prefix) !== 0) return true;
            return stillAsked.has(prjNeedKey(String(gap).slice(prefix.length)));
        });
        const pricedNeeds = prjPriceEveryNeed(incoming, catalog);
        const built = prjBuildDraft({
            summary: prjClampText(body.payload.summary, 1200) || draft.summary_ar,
            requirements: pricedNeeds.requirements,
            gaps: keptGaps
        }, catalog);
        if (built.error) {
            return prjJson({ status: 'error', error: built.error, detail: built.detail }, 422, cors);
        }

        const now = new Date().toISOString();
        stored.requirements = built.requirements;
        const updated = await prjDbRun(env,
            'UPDATE proforma_drafts SET vat_rate_bp = ?, subtotal_cents = ?, vat_cents = ?, total_cents = ?, '
            + 'summary_ar = ?, requirements_json = ?, items_json = ?, updated_at = ? WHERE draft_id = ?',
            [built.vatRateBp, built.subtotalCents, built.vatCents, built.totalCents,
                built.summary, JSON.stringify(stored), JSON.stringify(built.lines), now, route.draftId]);
        if (!updated) return prjJson({ status: 'error', error: 'draft-store-failed' }, 503, cors);
        return prjJson({
            status: 'success', draftId: route.draftId, draftStatus: 'draft', currency: 'EUR',
            vatRateBp: built.vatRateBp, subtotalCents: built.subtotalCents,
            vatCents: built.vatCents, totalCents: built.totalCents,
            needsPricing: built.needsPricing,
            estimated: pricedNeeds.estimated,
            market: built.market,
            lines: built.lines,
            requirements: built.requirements.map(function (item, index) {
                return Object.assign({ id: 'r' + index }, item);
            }),
            gaps: built.gaps, summary: built.summary
        }, 200, cors);
    }

    // ---- Share an approved draft as a link --------------------------------
    // The link is the deliverable, not a PDF: a quote that is corrected an hour
    // later must not live on in six downloaded copies. Every share is its own
    // token, revocable, expiring, and the page renders the frozen draft.
    if (route.kind === 'proforma-share') {
        if (!prjRoleAllows(principal.staffRole, 'money')) {
            return prjJson({
                status: 'error', error: 'forbidden',
                detail: 'دورك لا يسمح بإرسال العرض للعميل. اطلب من المالك أو المدير.'
            }, 403, cors);
        }
        const draft = await prjDbFirst(env,
            'SELECT draft_id, project_id, status FROM proforma_drafts WHERE draft_id = ? LIMIT 1',
            [route.draftId]);
        if (!draft) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const membership = await prjMembership(env, draft.project_id, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);

        if (request.method === 'DELETE') {
            await prjDbRun(env,
                'UPDATE proforma_shares SET revoked_at = ? WHERE draft_id = ? AND revoked_at IS NULL',
                [new Date().toISOString(), draft.draft_id]);
            // The share rows are the audit trail here. project_access_events has a
            // CHECK on its action vocabulary and none of its words mean "shared a
            // quote"; widening it would be a table rebuild for a label.
            return prjJson({ status: 'success', revoked: true }, 200, cors);
        }
        if (request.method !== 'POST') {
            return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
        }
        // Sending a draft the owner has not signed off is how a quote becomes a
        // promise at the wrong price.
        if (draft.status !== 'approved') {
            return prjJson({ status: 'error', error: 'draft-not-approved' }, 409, cors);
        }

        const token = prjRandomHex(32);
        const hash = await prjSha256Hex(token);
        const now = new Date();
        const expires = new Date(now.getTime() + PRJ_SHARE_TTL_DAYS * 86400000);
        const stored = await prjDbRun(env,
            'INSERT INTO proforma_shares (share_id, draft_id, project_id, token_hash, created_at, '
            + 'expires_at, created_by_issuer, created_by_subject) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            ['shr_' + prjRandomHex(6), draft.draft_id, draft.project_id, hash, now.toISOString(),
                expires.toISOString(), principal.issuer, principal.subject]);
        if (!stored) return prjJson({ status: 'error', error: 'share-store-failed' }, 503, cors);
        if (principal.staffRole) {
            await prjEvent(env, { email: principal.subject, role: principal.staffRole },
                'share', draft.project_id, draft.draft_id);
        }

        return prjJson({
            status: 'success',
            url: '/p/' + token,
            expiresAt: expires.toISOString()
        }, 201, cors);
    }

    if (route.kind === 'session-audio' && request.method === 'GET') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const session = await prjSession(env, route.projectId, route.sessionId);
        if (!session || !session.recording_file_id) return prjJson({ status: 'error', error: 'no-recording' }, 404, cors);
        const file = await prjDbFirst(env,
            'SELECT file_id, object_key, media_type, original_name FROM project_files WHERE file_id = ? LIMIT 1',
            [session.recording_file_id]);
        if (!file) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const object = await env.FILES.get(file.object_key);
        if (!object) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        return new Response(object.body, {
            status: 200,
            headers: {
                'Content-Type': file.media_type || 'application/octet-stream',
                'Cache-Control': 'no-store',
                'X-Content-Type-Options': 'nosniff',
                'Content-Disposition': "inline; filename*=UTF-8''" + encodeURIComponent(file.original_name || 'recording')
            }
        });
    }

    // ---- Staff queue: sessions waiting for a transcript -------------------
    if (route.kind === 'admin-sessions' && request.method === 'GET') {
        if (!principal.staff) return prjJson({ status: 'error', error: 'forbidden' }, 403, cors);
        const rows = await prjDbAll(env,
            "SELECT s.session_id, s.project_id, s.title, s.provider, s.scheduled_at, s.status, "
            + "s.recording_file_id, s.transcript_source, s.transcript_at, "
            + "CASE WHEN s.transcript_text IS NULL OR s.transcript_text = '' THEN 0 "
            + "ELSE LENGTH(s.transcript_text) END AS transcript_chars, "
            + "c.granted AS consent_granted, c.withdrawn_at AS consent_withdrawn, p.service_key "
            + "FROM project_sessions s JOIN projects p ON p.project_id = s.project_id "
            + "LEFT JOIN project_consents c ON c.consent_id = s.consent_id "
            + "ORDER BY s.scheduled_at DESC LIMIT 50");
        return prjJson({ status: 'success', sessions: rows }, 200, cors);
    }

    // ---- List members (owner/staff only) ----------------------------------
    // Without this the console had no way to show who can already see the
    // project, so revocation was a guessing game played against an email box.
    if (route.kind === 'members' && request.method === 'GET') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const rows = await prjDbAll(env,
            'SELECT membership_id, principal_subject, role, created_at, revoked_at '
            + 'FROM project_memberships WHERE project_id = ? ORDER BY created_at ASC LIMIT 200',
            [route.projectId]);
        return prjJson({ status: 'success', members: rows, me: principal.subject }, 200, cors);
    }

    // ---- Add a member (owner/staff) ---------------------------------------
    if (route.kind === 'members' && request.method === 'POST') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const email = prjNormalizeEmail(body.payload.email);
        const role = cleanText(body.payload.role, 16);
        if (!email) return prjJson({ status: 'error', error: 'invalid-email' }, 422, cors);
        if (role !== 'client' && role !== 'staff') {
            return prjJson({ status: 'error', error: 'invalid-role' }, 422, cors);
        }
        const issuer = role === 'staff' ? PRJ_ISSUER_STAFF : PRJ_ISSUER_CLIENT;
        if (role === 'client') {
            await prjUpsertPrincipal(env, email);
        }
        const now = new Date().toISOString();
        // The unique index ignores revoked_at, so a revoked member cannot be
        // re-inserted. Someone who leaves and returns is the normal case: revive
        // the row instead of failing, and keep the original membership id so the
        // access log still refers to the same person.
        const existing = await prjDbFirst(env,
            'SELECT membership_id, revoked_at FROM project_memberships '
            + 'WHERE project_id = ? AND principal_issuer = ? AND principal_subject = ? LIMIT 1',
            [route.projectId, issuer, email]);
        if (existing && !existing.revoked_at) {
            return prjJson({ status: 'error', error: 'membership-exists' }, 409, cors);
        }
        if (existing) {
            const revived = await prjDbRun(env,
                'UPDATE project_memberships SET revoked_at = NULL, role = ?, assigned_by_issuer = ?, '
                + 'assigned_by_subject = ? WHERE membership_id = ?',
                [role, principal.issuer, principal.subject, existing.membership_id]);
            if (!revived) return prjJson({ status: 'error', error: 'membership-store-failed' }, 503, cors);
            await prjLog(env, route.projectId, principal, 'assign', null);
            return prjJson({ status: 'success', reinstated: true }, 201, cors);
        }
        const added = await prjDbRun(env,
            'INSERT INTO project_memberships (membership_id, project_id, principal_issuer, principal_subject, '
            + 'role, assigned_by_issuer, assigned_by_subject, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            ['mem_' + prjRandomHex(6), route.projectId, issuer, email, role,
                principal.issuer, principal.subject, now]);
        if (!added) return prjJson({ status: 'error', error: 'membership-store-failed' }, 503, cors);
        await prjLog(env, route.projectId, principal, 'assign', null);
        return prjJson({ status: 'success' }, 201, cors);
    }

    // ---- Revoke a member ---------------------------------------------------
    if (route.kind === 'member' && request.method === 'DELETE') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!membership || membership.role !== 'owner') {
            return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        }
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        // The caller is an owner; the *target* is what must not be. Revoking the
        // owner leaves a project nobody can administer — no one could re-add a
        // member or revoke one. A different owner must be appointed first.
        const target = await prjDbFirst(env,
            'SELECT membership_id, role, revoked_at FROM project_memberships '
            + 'WHERE membership_id = ? AND project_id = ? LIMIT 1',
            [route.membershipId, route.projectId]);
        if (!target || target.revoked_at) {
            return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        }
        if (target.role === 'owner') {
            return prjJson({ status: 'error', error: 'cannot-revoke-owner' }, 409, cors);
        }
        const revoked = await prjDbRun(env,
            'UPDATE project_memberships SET revoked_at = ? WHERE membership_id = ? AND project_id = ? '
            + 'AND revoked_at IS NULL',
            [new Date().toISOString(), route.membershipId, route.projectId]);
        if (!revoked) return prjJson({ status: 'error', error: 'revoke-failed' }, 503, cors);
        await prjLog(env, route.projectId, principal, 'revoke', null);
        return prjJson({ status: 'success' }, 200, cors);
    }

    // ---- Access log (owner/staff only) ------------------------------------
    if (route.kind === 'access-log' && request.method === 'GET') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const events = await prjDbAll(env,
            'SELECT event_id, action, actor_issuer, actor_subject, target_file_id, created_at '
            + 'FROM project_access_events WHERE project_id = ? ORDER BY created_at DESC LIMIT 200',
            [route.projectId]);
        return prjJson({ status: 'success', events: events }, 200, cors);
    }

    // ---- Upload a file into a project -------------------------------------
    if (route.kind === 'files' && request.method === 'POST') {
        const membership = await prjMembership(env, route.projectId, principal);
        if (!membership) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (!env.FILES) return prjJson({ status: 'error', error: 'no-files-binding' }, 503, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);

        // Content-Length is an early rejection hint, not a requirement: a
        // chunked upload has none, and refusing it would break a legitimate
        // client. The real limit is enforced on the buffered bytes below.
        const declared = Number(request.headers.get('Content-Length') || '0');
        if (declared > PRJ_MAX_UPLOAD_BYTES) {
            return prjJson({ status: 'error', error: 'payload-too-large', maxBytes: PRJ_MAX_UPLOAD_BYTES }, 413, cors);
        }
        const mediaType = String(request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
        if (!PRJ_UPLOAD_TYPES[mediaType]) {
            return prjJson({ status: 'error', error: 'unsupported-media-type' }, 415, cors);
        }

        let buffer;
        try {
            buffer = await request.arrayBuffer();
        } catch (error) {
            return prjJson({ status: 'error', error: 'unable-to-read-body' }, 400, cors);
        }
        if (!buffer || buffer.byteLength === 0 || buffer.byteLength > PRJ_MAX_UPLOAD_BYTES) {
            return prjJson({ status: 'error', error: 'invalid-or-oversized-payload' }, 413, cors);
        }

        const bytes = new Uint8Array(buffer);
        const inspection = prjInspectUpload(bytes, mediaType);
        if (!inspection.ok) {
            return prjJson({
                status: 'error',
                error: inspection.reason,
                detail: inspection.detail
            }, 422, cors);
        }

        let originalName = '';
        try {
            originalName = cleanText(decodeURIComponent(request.headers.get('X-File-Name') || ''), 120);
        } catch (error) {
            originalName = '';
        }
        originalName = originalName.replace(/[\\/:*?"<>|]/g, '_').trim() || ('file.' + PRJ_UPLOAD_TYPES[mediaType]);

        const fileId = 'fil_' + prjRandomHex(6);
        const objectKey = 'p/' + route.projectId + '/' + prjRandomHex(16);
        const sha256 = await prjSha256Hex(buffer);
        // The bytes are in hand here, so this is the only place that can both ask
        // by hash and submit when the hash is new. The verdict decides the row's
        // first state: a known-clean file skips the queue entirely.
        const scanFields = prjScanFields(prjVtConfigured(env)
            ? await prjScanDocument(env, sha256, bytes, originalName, mediaType)
            : { verdict: 'unavailable', reason: 'no-key' });
        const now = new Date();
        const deleteAfter = new Date(now.getTime() + 90 * 86400 * 1000).toISOString();

        try {
            await env.FILES.put(objectKey, buffer, { httpMetadata: { contentType: mediaType } });
        } catch (error) {
            return prjJson({ status: 'error', error: 'file-store-failed' }, 503, cors);
        }

        const stored = await prjDbRun(env,
            'INSERT INTO project_files (file_id, project_id, object_key, original_name, media_type, byte_size, '
            + 'sha256, scan_status, uploaded_by_issuer, uploaded_by_subject, created_at, delete_after, scan_verdict) '
            + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [fileId, route.projectId, objectKey, originalName, mediaType, buffer.byteLength, sha256,
                scanFields.status, principal.issuer, principal.subject, now.toISOString(), deleteAfter,
                scanFields.verdict]);
        if (!stored) {
            try { await env.FILES.delete(objectKey); } catch (error) { /* best effort */ }
            return prjJson({ status: 'error', error: 'file-record-failed' }, 503, cors);
        }
        await prjDbRun(env, 'UPDATE project_files SET scan_note = ? WHERE file_id = ?',
            [scanFields.note, fileId]);

        await prjLog(env, route.projectId, principal, 'upload', fileId);
        return prjJson({
            status: 'success',
            fileId: fileId,
            scanStatus: scanFields.status,
            scanVerdict: scanFields.verdict,
            scanNote: scanFields.note
        }, 201, cors);
    }

    // ---- Approve a quarantined file (owner/staff) -------------------------
    // Approval now means "the provider says it is clean", not "a human glanced
    // at the name". When the key is configured, an unscannable file stays in
    // quarantine; without a key the old manual path remains, and says so.
    if (route.kind === 'approve' && request.method === 'POST') {
        const file = await prjDbFirst(env,
            'SELECT file_id, project_id, object_key, original_name, media_type, sha256, scan_status '
            + 'FROM project_files WHERE file_id = ? LIMIT 1', [route.fileId]);
        if (!file) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const membership = await prjMembership(env, file.project_id, principal);
        if (!prjIsStaff(membership)) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);

        let status = 'clean';
        let note = null;
        if (prjVtConfigured(env)) {
            let scan = await prjVtLookup(env, file.sha256);
            if (scan.verdict === 'unknown' || scan.verdict === 'throttled') {
                let bytes = null;
                try {
                    const object = env.FILES ? await env.FILES.get(file.object_key) : null;
                    if (object) bytes = new Uint8Array(await object.arrayBuffer());
                } catch (error) { /* submit without bytes fails to 'unavailable' */ }
                scan = await prjScanDocument(env, file.sha256, bytes, file.original_name, file.media_type);
            }
            const fields = prjScanFields(scan);
            status = fields.status;
            note = fields.note;
            if (status !== 'clean') {
                await prjDbRun(env, 'UPDATE project_files SET scan_status = ?, scan_note = ?, scan_verdict = ? WHERE file_id = ?',
                    [status, note, fields.verdict, file.file_id]);
                return prjJson({
                    status: 'error',
                    error: fields.verdict === 'infected' ? 'file-infected' : 'scan-pending',
                    scanStatus: status,
                    scanVerdict: fields.verdict,
                    scanNote: note
                }, fields.verdict === 'infected' ? 422 : 409, cors);
            }
            await prjDbRun(env, 'UPDATE project_files SET scan_verdict = ? WHERE file_id = ?',
                [fields.verdict, file.file_id]);
        }

        const updated = await prjDbRun(env,
            'UPDATE project_files SET scan_status = ?, scan_note = ? WHERE file_id = ? AND scan_status = ?',
            [status, note, route.fileId, 'quarantined']);
        if (!updated) return prjJson({ status: 'error', error: 'approve-failed' }, 503, cors);
        await prjLog(env, file.project_id, principal, 'scan', route.fileId);
        return prjJson({ status: 'success', scanStatus: status, scanNote: note }, 200, cors);
    }

    // ---- Issue a one-time download link -----------------------------------
    // The bytes never pass through this route's caller: the client receives a
    // short-lived same-origin URL, and the link is burned on first use. That
    // keeps the file out of browser history, chat logs and referrer headers.
    if (route.kind === 'link' && request.method === 'POST') {
        const file = await prjDbFirst(env,
            'SELECT file_id, project_id, scan_status FROM project_files WHERE file_id = ? LIMIT 1',
            [route.fileId]);
        if (!file) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const membership = await prjMembership(env, file.project_id, principal);
        if (!membership) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (!prjIsStaff(membership) && file.scan_status !== 'clean') {
            return prjJson({ status: 'error', error: 'file-quarantined' }, 409, cors);
        }
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);

        const token = prjRandomHex(32);
        const hash = await prjSha256Hex(token);
        const now = new Date();
        const expires = new Date(now.getTime() + PRJ_LINK_TTL_SECONDS * 1000);
        const stored = await prjDbRun(env,
            'INSERT INTO file_links (link_hash, file_id, project_id, issued_to_issuer, issued_to_subject, '
            + 'created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [hash, file.file_id, file.project_id, principal.issuer, principal.subject,
                now.toISOString(), expires.toISOString()]);
        if (!stored) return prjJson({ status: 'error', error: 'link-store-failed' }, 503, cors);

        await prjLog(env, file.project_id, principal, 'view', file.file_id);
        return prjJson({
            status: 'success',
            url: '/dl/' + token,
            expiresAt: expires.toISOString(),
            singleUse: true
        }, 201, cors);
    }

    // ---- Download or delete one file -------------------------------------
    if (route.kind === 'file') {
        const file = await prjDbFirst(env,
            'SELECT file_id, project_id, object_key, original_name, media_type, scan_status, '
            + 'uploaded_by_issuer, uploaded_by_subject FROM project_files WHERE file_id = ? LIMIT 1',
            [route.fileId]);
        if (!file) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const membership = await prjMembership(env, file.project_id, principal);
        if (!membership) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);

        if (request.method === 'GET') {
            if (!prjIsStaff(membership) && file.scan_status !== 'clean') {
                return prjJson({ status: 'error', error: 'file-quarantined' }, 409, cors);
            }
            if (!env.FILES) return prjJson({ status: 'error', error: 'no-files-binding' }, 503, cors);
            const object = await env.FILES.get(file.object_key);
            if (!object) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
            await prjLog(env, file.project_id, principal, 'download', file.file_id);
            const filename = encodeURIComponent(file.original_name || 'file');
            return new Response(object.body, {
                status: 200,
                headers: {
                    'Content-Type': file.media_type || 'application/octet-stream',
                    'Content-Disposition': "attachment; filename*=UTF-8''" + filename,
                    'Cache-Control': 'no-store',
                    'X-Content-Type-Options': 'nosniff'
                }
            });
        }

        if (request.method === 'DELETE') {
            const ownFile = file.uploaded_by_issuer === principal.issuer
                && file.uploaded_by_subject === principal.subject;
            if (!prjIsStaff(membership) && !ownFile) {
                return prjJson({ status: 'error', error: 'forbidden' }, 403, cors);
            }
            if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
            if (env.FILES) {
                try { await env.FILES.delete(file.object_key); } catch (error) { /* best effort */ }
            }
            const deleted = await prjDbRun(env,
                'UPDATE project_files SET scan_status = ?, deleted_at = ? WHERE file_id = ?',
                ['deleted', new Date().toISOString(), file.file_id]);
            if (!deleted) return prjJson({ status: 'error', error: 'delete-failed' }, 503, cors);
            await prjLog(env, file.project_id, principal, 'delete', file.file_id);
            return prjJson({ status: 'success' }, 200, cors);
        }

        return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
    }

    return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
}

// Quarantine is a waiting room, not a verdict: a file submitted to the provider
// at upload time needs a second look once the analysis finishes. The daily cron
// is the cheapest place for that look — no request is waiting on it — and it
// stops at the first throttle rather than burning the day's quota on 429s.
async function prjScanSweep(env) {
    if (!prjVtConfigured(env) || !env.DB) return { checked: 0, resolved: 0 };
    let checked = 0;
    let resolved = 0;
    const documents = await prjDbAll(env,
        'SELECT file_id, sha256 FROM project_files WHERE scan_status = ? AND sha256 IS NOT NULL '
        + 'ORDER BY created_at ASC LIMIT 6', ['quarantined']);
    for (const row of documents) {
        const scan = await prjVtLookup(env, row.sha256);
        checked += 1;
        if (scan.verdict === 'throttled') return { checked: checked, resolved: resolved };
        if (scan.verdict === 'unknown' || scan.verdict === 'unavailable') continue;
        const fields = prjScanFields(scan);
        await prjDbRun(env, 'UPDATE project_files SET scan_status = ?, scan_verdict = ?, scan_note = ? WHERE file_id = ?',
            [fields.status, fields.verdict, fields.note, row.file_id]);
        if (fields.status !== 'quarantined') resolved += 1;
    }
    const intake = await prjDbAll(env,
        'SELECT file_id, sha256 FROM intake_files WHERE sha256 IS NOT NULL '
        + 'AND (scan_status = ? OR scan_status = ?) ORDER BY created_at ASC LIMIT 6',
        ['quarantined', 'unscanned']);
    for (const row of intake) {
        const scan = await prjVtLookup(env, row.sha256);
        checked += 1;
        if (scan.verdict === 'throttled') return { checked: checked, resolved: resolved };
        if (scan.verdict === 'unknown' || scan.verdict === 'unavailable') continue;
        const fields = prjScanFields(scan);
        await prjDbRun(env, 'UPDATE intake_files SET scan_status = ?, scan_verdict = ?, scan_note = ? WHERE file_id = ?',
            [fields.status, fields.verdict, fields.note, row.file_id]);
        if (fields.status !== 'quarantined') resolved += 1;
    }
    return { checked: checked, resolved: resolved };
}

async function runRetention(env) {
    if (!env || !env.DB) return { ok: false, reason: 'no-d1-binding' };
    const now = new Date().toISOString();
    await prjDbRun(env, 'DELETE FROM sessions WHERE expires_at < ? OR revoked_at IS NOT NULL', [now]);
    await prjDbRun(env, 'DELETE FROM login_codes WHERE expires_at < ?', [now]);
    await prjDbRun(env, 'DELETE FROM file_links WHERE expires_at < ?', [now]);

    const files = await prjDbAll(env,
        'SELECT file_id, object_key FROM project_files WHERE deleted_at IS NULL '
        + 'AND delete_after IS NOT NULL AND delete_after < ? LIMIT 200', [now]);
    let purged = 0;
    for (const file of files) {
        if (env.FILES) {
            try { await env.FILES.delete(file.object_key); } catch (error) { /* best effort */ }
        }
        await prjDbRun(env,
            'UPDATE project_files SET scan_status = ?, deleted_at = ? WHERE file_id = ?',
            ['deleted', now, file.file_id]);
        purged++;
    }

    // Voice recordings: bytes out of the bucket first, then the row. A recording
    // that outlives its question is exactly what the privacy page says does not
    // happen, so this is not optional housekeeping.
    const expiredVoices = await prjDbAll(env,
        'SELECT voice_id, object_key FROM intake_voice WHERE delete_after < ? LIMIT 200', [now]);
    for (const voice of expiredVoices) {
        if (env.FILES) {
            try { await env.FILES.delete(voice.object_key); } catch (error) { /* best effort */ }
        }
        await prjDbRun(env, 'DELETE FROM intake_voice WHERE voice_id = ?', [voice.voice_id]);
    }

    // Attached documents follow the same rule as recordings: bytes first, row
    // after. A document that outlives its draft is a promise broken quietly.
    const expiredFiles = await prjDbAll(env,
        'SELECT file_id, object_key FROM intake_files WHERE delete_after < ? LIMIT 200', [now]);
    for (const doc of expiredFiles) {
        if (env.FILES) {
            try { await env.FILES.delete(doc.object_key); } catch (error) { /* best effort */ }
        }
        await prjDbRun(env, 'DELETE FROM intake_files WHERE file_id = ?', [doc.file_id]);
    }

    // Leads that never attached to a project: purge the D1 row. The KV copy is
    // left to its own 90-day TTL rather than deleted here, because the same
    // record can be written again by a retry; the TTL always bounds it.
    // A lead that did become a project keeps its row: the project refers to it
    // and the contractual record has its own retention.
    const leadCutoff = new Date(Date.now() - LEAD_RETENTION_DAYS * 86400 * 1000).toISOString();
    await prjDbRun(env,
        'DELETE FROM leads WHERE received_at < ? '
        + 'AND lead_id NOT IN (SELECT lead_id FROM projects WHERE lead_id IS NOT NULL)',
        [leadCutoff]);

    await prjDbRun(env,
        "UPDATE projects SET status = 'deletion-pending', updated_at = ? "
        + "WHERE retention_until IS NOT NULL AND retention_until < ? "
        + "AND status NOT IN ('closed', 'deletion-pending')", [now, now]);

    return { ok: true, purged: purged, filesChecked: files.length };
}



// ---- The owner's own door: pages -----------------------------------------
// One look for every page a staff member sees: the same dark green and gold as
// the drop page, so /app does not feel like a different product bolted on.
function prjStaffShell(title, inner, staff) {
    const who = staff
        ? '<div class="who"><strong>' + prjEsc(staff.name || staff.email) + '</strong>'
            + '<span>' + prjEsc(prjStaffRoleLabel(staff.role)) + '</span>'
            + '<a href="/app/logout">خروج</a></div>'
        : '';
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
        + '<meta name="viewport" content="width=device-width, initial-scale=1">'
        + '<meta name="robots" content="noindex,nofollow">'
        + '<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#06150f"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="CoreSync"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">'
        + '<title>' + prjEsc(title) + ' — S&R CoreSync</title><style>'
        + '*{box-sizing:border-box}'
        + "body{margin:0;font-family:'Segoe UI',Tahoma,sans-serif;background:#06150f;color:#e2e8f0;line-height:1.8}"
        + '.wrap{max-width:900px;margin:0 auto;padding:26px 18px 64px}'
        + 'header{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;'
        + 'border-bottom:1px solid rgba(212,175,55,.28);padding-bottom:14px;margin-bottom:24px}'
        + 'h1{font-size:1.15rem;color:#d4af37;margin:0}'
        + '.who{display:flex;gap:10px;align-items:center;font-size:.8rem;color:#94a3b8}'
        + '.who strong{color:#e2e8f0;font-weight:600}.who a{color:#d4af37;text-decoration:none}'
        + '.card{background:rgba(255,255,255,.03);border:1px solid rgba(212,175,55,.18);border-radius:16px;'
        + 'padding:22px;margin-bottom:18px}'
        + '.card h2{font-size:1rem;margin:0 0 12px;color:#fff}'
        + 'label{display:block;font-size:.8rem;color:#94a3b8;margin-top:12px}'
        + 'input,select{width:100%;margin-top:6px;padding:10px 12px;border-radius:10px;'
        + 'border:1px solid rgba(255,255,255,.16);background:#0b1f17;color:#fff;font:inherit;font-size:.9rem}'
        + '.btn{display:inline-block;padding:11px 18px;border-radius:10px;border:1px solid #d4af37;'
        + 'background:#d4af37;color:#0b1f17;font:inherit;font-weight:600;cursor:pointer;text-decoration:none}'
        + '.btn.ghost{background:transparent;color:#f3dfba}'
        + '.btn.small{padding:6px 12px;font-size:.78rem;font-weight:500}'
        + '.btn:disabled{opacity:.55;cursor:default}'
        + '.muted{color:#94a3b8;font-size:.82rem}.err{color:#fca5a5}.ok{color:#34d399}'
        + 'table{width:100%;border-collapse:collapse;font-size:.85rem}'
        + 'th,td{text-align:right;padding:9px 6px;border-bottom:1px solid rgba(255,255,255,.08);vertical-align:middle}'
        + 'th{color:#94a3b8;font-weight:500;font-size:.78rem}'
        + '.row{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px;align-items:center}'
        + '.link{word-break:break-all;background:#0b1f17;border:1px solid rgba(255,255,255,.12);'
        + 'border-radius:8px;padding:8px 10px;font-size:.75rem;direction:ltr;margin-top:8px;display:none}'
        + '.pill{font-size:.7rem;padding:2px 9px;border-radius:20px;background:rgba(212,175,55,.16);color:#f3dfba}'
        + '.pill.off{background:rgba(248,113,113,.16);color:#fca5a5}'
        + '.hero{font-size:1.35rem;color:#fff;margin:0 0 6px}'
        + '.hidden{display:none!important}'
        + '.pill.ok{background:rgba(52,211,153,.16);color:#6ee7b7}'
        + '@media (max-width:620px){.wrap{padding:18px 14px 48px}}'
        + '</style></head><body><div class="wrap"><header><h1>' + prjEsc(title) + '</h1>' + who
        + '</header>' + inner + '</div></body></html>';
}

function prjLoginPage(firstRun) {
    const inner = '<div class="card" style="max-width:430px;margin:8vh auto 0">'
        + '<h2 class="hero">مرحباً بعودتك</h2>'
        + '<div class="muted">بريدك وكلمة سرّك — لا حاجة لأي حساب آخر.</div>'
        + '<form id="f"><div id="step1">'
        + '<label>البريد الإلكتروني<input id="email" type="email" autocomplete="username" required></label>'
        + '<label>كلمة السر<input id="password" type="password" autocomplete="current-password" required></label>'
        + '</div>'
        + '<div id="step2" class="hidden">'
        + '<label>رمز التحقق (٦ أرقام، أو رمز احتياطي)<input id="code" type="text" '
        + 'inputmode="numeric" autocomplete="one-time-code" maxlength="12"></label>'
        + '<div class="muted" style="margin-top:6px">من تطبيق المصادقة. لتغيير الخطوة الأولى أعد تحميل الصفحة.</div>'
        + '</div>'
        + '<div class="row"><button class="btn" id="b" type="submit">دخول</button></div>'
        + '</form>'
        + '<div id="msg" class="muted" style="margin-top:12px"></div>'
        + (firstRun
            ? '<div class="muted" style="margin-top:14px">لا يوجد حساب بعد: '
                + '<a href="/admin/account" style="color:#d4af37">أنشئ حساب المالك</a> مرة واحدة من لوحة المراقبة.</div>'
            : '')
        + '</div>'
        + '<script>(function(){'
        + 'var ticket="",f=document.getElementById("f"),msg=document.getElementById("msg"),b=document.getElementById("b");'
        + 'function fail(text){b.disabled=false;msg.innerHTML=\'<span class="err">\'+text+"</span>";}'
        + 'f.addEventListener("submit",function(e){'
        + 'e.preventDefault();msg.textContent="";b.disabled=true;'
        + 'if(ticket){'
        + 'fetch("/api/app/login/totp",{method:"POST",credentials:"same-origin",'
        + 'headers:{"Content-Type":"application/json"},'
        + 'body:JSON.stringify({ticket:ticket,code:document.getElementById("code").value})})'
        + '.then(function(r){return r.json().catch(function(){return{};});}).then(function(c){'
        + 'if(c&&c.status==="ok"){location.href="/";return;}'
        + 'fail((c&&(c.detail||c.error))||"الرمز غير صحيح.");});'
        + 'return;}'
        + 'fetch("/api/app/login",{method:"POST",credentials:"same-origin",'
        + 'headers:{"Content-Type":"application/json"},'
        + 'body:JSON.stringify({email:document.getElementById("email").value,'
        + 'password:document.getElementById("password").value})})'
        + '.then(function(r){return r.json().catch(function(){return{};}).then(function(d){'
        + 'if(r.ok&&d.status==="totp-required"){'
        + 'ticket=d.ticket;'
        + 'document.getElementById("step1").classList.add("hidden");'
        + 'document.getElementById("step2").classList.remove("hidden");'
        + 'b.disabled=false;document.getElementById("code").focus();return;}'
        + 'if(r.ok){location.href="/";return;}'
        + 'var map={"invalid-credentials":"البريد أو كلمة السر غير صحيحة.",'
        + '"rate-limited":"محاولات كثيرة — انتظر قليلاً ثم أعد المحاولة.",'
        + '"locked":"الحساب مقفل مؤقتاً بعد محاولات فاشلة — انتظر 15 دقيقة.",'
        + '"account-disabled":"هذا الحساب موقوف. راجع المالك."};'
        + 'fail(map[d.error]||"تعذر الدخول.");'
        + '});});'
        + '});'
        + '})();</script>';
    return prjStaffShell('دخول الفريق', inner, null);
}

function prjEuro(cents) {
    const n = Number(cents) || 0;
    const whole = String(Math.floor(n / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const rest = String(Math.abs(n % 100)).padStart(2, '0');
    return '€ ' + whole + ',' + rest;
}

// ---- The console ---------------------------------------------------------
// One place to work: clients, plans, prices, team. The separate utility pages
// still exist, but nothing has to be remembered as a URL any more. A sidebar,
// a title, and content — the shape every European SME tool has, so it needs no
// explanation the first time it is opened.
const PRJ_CONSOLE_NAV = [
    { key: 'home', href: '/', label: 'لوحة المعلومات' },
    { key: 'clients', href: '/clients', label: 'العملاء' },
    { key: 'new', href: '/new', label: 'خطة جديدة' },
    { key: 'book', href: '/book', label: 'قائمة الأسعار' },
    { key: 'team', href: '/team', label: 'الفريق' },
    { key: 'activity', href: '/activity', label: 'سجل النشاط' },
    { key: 'security', href: '/security', label: 'الأمان' },
    { key: 'me', href: '/me', label: 'حسابي' }
];

const PRJ_SERVICE_LABEL = {
    'cloud-software': 'البرمجيات السحابية',
    'mobile-web': 'تطبيقات الجوال والويب',
    'enterprise': 'أنظمة المؤسسات والربط المالي',
    'automation-ai': 'الأتمتة والذكاء الاصطناعي',
    'finance-governance': 'المال والحوكمة',
    'cloud-security': 'السحابة والأمن',
    'identity': 'الهوية البصرية',
    'web-design': 'تصميم المواقع',
    'ecommerce': 'المتجر الإلكتروني'
};

function prjPlanPill(status) {
    if (status === 'approved') return '<span class="pill ok">معتمد</span>';
    if (status === 'sent') return '<span class="pill ok">مُرسل</span>';
    if (status === 'reviewed') return '<span class="pill warn">مراجَع</span>';
    if (status === 'draft') return '<span class="pill">مسودة</span>';
    return '<span class="pill off">بلا خطة</span>';
}

function prjConsoleNavHtml(staff, active) {
    let nav = '';
    for (const item of PRJ_CONSOLE_NAV) {
        if (item.key === 'team' && !prjRoleAllows(staff.role, 'team')) continue;
        nav += '<a href="' + item.href + '"' + (item.key === active ? ' class="active"' : '') + '>'
            + prjEsc(item.label) + '</a>';
    }
    return nav;
}

function prjConsoleShell(staff, active, title, inner, actions) {
    const nav = prjConsoleNavHtml(staff, active);
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
        + '<meta name="viewport" content="width=device-width, initial-scale=1">'
        + '<meta name="robots" content="noindex,nofollow">'
        + '<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#06150f"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="CoreSync"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">'
        + '<title>' + prjEsc(title) + ' — S&R CoreSync</title><style>'
        + '*{box-sizing:border-box}'
        + "body{margin:0;font-family:'Segoe UI',Tahoma,sans-serif;background:#06150f;color:#e2e8f0;"
        + 'line-height:1.75;display:flex;min-height:100vh}'
        + '.side{width:252px;flex:0 0 252px;border-inline-end:1px solid rgba(212,175,55,.18);'
        + 'padding:24px 16px;position:sticky;top:0;height:100vh;display:flex;flex-direction:column}'
        + '.brand{color:#d4af37;font-size:1rem;letter-spacing:.4px;padding:0 8px 18px}'
        + '.brand small{display:block;color:#64748b;font-size:.68rem;letter-spacing:3px;margin-top:2px}'
        + '.nav{display:flex;flex-direction:column;gap:3px}'
        + '.nav a{padding:10px 12px;border-radius:10px;color:#cbd5e1;text-decoration:none;font-size:.88rem;'
        + 'border-inline-start:2px solid transparent}'
        + '.nav a:hover{background:rgba(255,255,255,.04)}'
        + '.nav a.active{background:rgba(212,175,55,.12);color:#f3dfba;border-inline-start-color:#d4af37}'
        + '.sidefoot{margin-top:auto;padding:14px 10px 0;border-top:1px solid rgba(255,255,255,.07);'
        + 'font-size:.8rem;color:#94a3b8;display:flex;flex-direction:column;gap:2px}'
        + '.sidefoot strong{color:#e2e8f0;font-weight:600}'
        + '.sidefoot a{color:#d4af37;text-decoration:none;margin-top:6px}'
        + '.main{flex:1;min-width:0}'
        + '.top{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;'
        + 'padding:20px 30px;border-bottom:1px solid rgba(212,175,55,.16)}'
        + '.top h1{font-size:1.12rem;color:#fff;margin:0;letter-spacing:.2px}'
        + '.content{padding:26px 30px 80px;max-width:1180px}'
        + '.card{background:rgba(255,255,255,.03);border:1px solid rgba(212,175,55,.16);border-radius:16px;'
        + 'padding:22px;margin-bottom:18px}'
        + '.card h2{font-size:.98rem;margin:0 0 14px;color:#fff}'
        + '.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:20px}'
        + '.kpi{background:rgba(255,255,255,.03);border:1px solid rgba(212,175,55,.16);border-radius:14px;'
        + 'padding:18px}'
        + '.kpi span{display:block;color:#94a3b8;font-size:.75rem;margin-bottom:6px}'
        + '.kpi strong{font-size:1.45rem;color:#f3dfba;font-weight:600;letter-spacing:.3px}'
        + '.kpi small{display:block;color:#64748b;font-size:.72rem;margin-top:4px}'
        + 'table{width:100%;border-collapse:collapse;font-size:.86rem}'
        + 'th,td{text-align:right;padding:11px 8px;border-bottom:1px solid rgba(255,255,255,.07)}'
        + 'th{color:#94a3b8;font-weight:500;font-size:.75rem}'
        + 'td a{color:#f3dfba;text-decoration:none}td a:hover{color:#fff;text-decoration:underline}'
        + '.num{direction:ltr;text-align:left;font-variant-numeric:tabular-nums}'
        + '.pill{display:inline-block;font-size:.7rem;padding:2px 10px;border-radius:20px;'
        + 'background:rgba(212,175,55,.15);color:#f3dfba}'
        + '.pill.ok{background:rgba(52,211,153,.14);color:#6ee7b7}'
        + '.pill.warn{background:rgba(251,191,36,.14);color:#fcd34d}'
        + '.pill.off{background:rgba(148,163,184,.14);color:#cbd5e1}'
        + '.btn{display:inline-block;padding:10px 16px;border-radius:10px;border:1px solid #d4af37;'
        + 'background:#d4af37;color:#0b1f17;font:inherit;font-weight:600;cursor:pointer;text-decoration:none;'
        + 'font-size:.85rem}'
        + '.btn.ghost{background:transparent;color:#f3dfba}'
        + '.btn.small{padding:6px 12px;font-size:.76rem;font-weight:500}'
        + '.btn.danger{border-color:rgba(248,113,113,.45);color:#fca5a5;background:transparent}'
        + '.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}'
        + '.row.end{justify-content:flex-end}'
        + '.muted{color:#94a3b8;font-size:.82rem}.err{color:#fca5a5}.ok{color:#34d399}'
        + 'label{display:block;font-size:.78rem;color:#94a3b8;margin-top:12px}'
        + 'input,select{width:100%;margin-top:6px;padding:10px 12px;border-radius:10px;'
        + 'border:1px solid rgba(255,255,255,.15);background:#0b1f17;color:#fff;font:inherit;font-size:.88rem}'
        + 'input.amount{max-width:130px;margin:0;direction:ltr;text-align:left}'
        + '.grid2{display:grid;grid-template-columns:1.35fr .9fr;gap:18px}'
        + '.search{max-width:300px;margin:0}'
        + '.empty{padding:26px;text-align:center;color:#94a3b8;font-size:.85rem}'
        + '.hidden{display:none!important}'
        + '@media (max-width:980px){.kpis{grid-template-columns:repeat(2,1fr)}.grid2{grid-template-columns:1fr}}'
        + '@media (max-width:820px){body{display:block}.side{width:auto;height:auto;position:static;'
        + 'border-inline-end:0;border-bottom:1px solid rgba(212,175,55,.18);padding:16px}'
        + '.nav{flex-direction:row;flex-wrap:wrap;overflow:visible;gap:6px}.nav a{white-space:nowrap;border-inline-start:0;'
        + 'border-bottom:2px solid transparent}.nav a.active{border-bottom-color:#d4af37}'
        + '.sidefoot{margin-top:12px;flex-direction:row;gap:10px;align-items:center;flex-wrap:wrap}'
        + '.content,.top{padding-inline:16px}}'
        + '</style></head><body>'
        + '<aside class="side"><div class="brand">S&amp;R CoreSync<small>مساحة العمل</small></div>'
        + '<nav class="nav">' + nav + '</nav>'
        + '<div class="sidefoot"><strong>' + prjEsc(staff.name) + '</strong>'
        + '<span>' + prjEsc(prjStaffRoleLabel(staff.role)) + '</span>'
        + '<a href="/logout">خروج</a></div></aside>'
        + '<div class="main"><div class="top"><h1>' + prjEsc(title) + '</h1>'
        + '<div class="row">' + (actions || '') + '</div></div>'
        + '<div class="content">' + inner + '</div></div></body></html>';
}

function prjConsoleHome(staff, stats, recent) {
    let rows = '';
    for (const item of recent || []) {
        rows += '<tr><td><a href="/clients/' + prjEsc(item.project_id) + '">' + prjEsc(item.client_name) + '</a>'
            + '<div class="muted" style="font-size:.72rem">' + prjEsc(String(item.updated_at || '').slice(0, 10)) + '</div></td>'
            + '<td class="num">' + (item.total_cents ? prjEuro(item.total_cents) : '—') + '</td>'
            + '<td>' + prjPlanPill(item.draft_status) + '</td>'
            + '<td class="row end"><a class="btn ghost small" href="/clients/'
            + prjEsc(item.project_id) + '">افتح</a></td></tr>';
    }
    if (!rows) {
        rows = '<tr><td colspan="4" class="empty">لا عملاء بعد. ابدأ بأول ملف من «خطة جديدة».</td></tr>';
    }
    const inner = '<div class="kpis">'
        + '<div class="kpi"><span>العملاء</span><strong>' + Number(stats.clients || 0) + '</strong>'
        + '<small>ملفات مفتوحة</small></div>'
        + '<div class="kpi"><span>الخطط</span><strong>' + Number(stats.drafts || 0) + '</strong>'
        + '<small>مسودة ومعتمدة</small></div>'
        + '<div class="kpi"><span>قيمة معتمدة</span><strong>' + prjEuro(stats.approvedCents || 0) + '</strong>'
        + '<small>قبل الضريبة</small></div>'
        + '<div class="kpi"><span>الفريق</span><strong>' + Number(stats.team || 0) + '</strong>'
        + '<small>حسابات نشطة</small></div></div>'
        + '<div class="card"><h2>آخر الملفات</h2>'
        + '<table><thead><tr><th>العميل</th><th>آخر إجمالي</th><th>الحالة</th><th></th></tr></thead>'
        + '<tbody>' + rows + '</tbody></table></div>'
        + '<div class="card"><h2>من هنا</h2><div class="row">'
        + '<a class="btn" href="/new">ملف عميل ← خطة وسعر</a>'
        + '<a class="btn ghost" href="/clients">كل العملاء</a>'
        + (prjRoleAllows(staff.role, 'team') ? '<a class="btn ghost" href="/team">الفريق والدعوات</a>' : '')
        + '</div></div>';
    return prjConsoleShell(staff, 'home', 'لوحة المعلومات', inner,
        '<a class="btn small" href="/new">＋ خطة جديدة</a>');
}

function prjConsoleClients(staff, rows) {
    let body = '';
    for (const item of rows || []) {
        body += '<tr data-name="' + prjEsc(String(item.client_name || '').toLowerCase()) + '">'
            + '<td><a href="/clients/' + prjEsc(item.project_id) + '"><strong>' + prjEsc(item.client_name) + '</strong></a>'
            + (item.deleted_at ? ' <span class="pill off">محذوف</span>'
                : (item.archived_at ? ' <span class="pill off">مؤرشف</span>' : ''))
            + '<div class="muted" style="font-size:.72rem">'
            + prjEsc(String(item.updated_at || '').slice(0, 10)) + ' · ' + Number(item.files || 0) + ' ملف</div></td>'
            + '<td class="num">' + (item.total_cents ? prjEuro(item.total_cents) : '—') + '</td>'
            + '<td>' + prjPlanPill(item.draft_status) + '</td>'
            + '<td class="row end"><a class="btn ghost small" href="/clients/' + prjEsc(item.project_id) + '">افتح</a>'
            + (prjRoleAllows(staff.role, 'money')
                ? (item.deleted_at
                    ? '<button class="btn ghost small" data-restore="' + prjEsc(item.project_id) + '">استعادة</button>'
                    : '<button class="btn ghost small" data-archive="' + prjEsc(item.project_id) + '" '
                        + 'data-archived="' + (item.archived_at ? '1' : '0') + '">'
                        + (item.archived_at ? 'أعد' : 'أرشف') + '</button>'
                        + '<button class="btn danger small" data-delete="' + prjEsc(item.project_id) + '" '
                        + 'data-name="' + prjEsc(item.client_name) + '">حذف</button>')
                : '') + '</td></tr>';
    }
    if (!body) body = '<tr><td colspan="4" class="empty">لا عملاء بعد.</td></tr>';
    const inner = '<div class="card"><div class="row" style="justify-content:space-between">'
        + '<input class="search" id="q" type="search" placeholder="ابحث باسم العميل…">'
        + '<span class="muted">' + Number((rows || []).length) + ' ملفاً</span></div>'
        + '<table style="margin-top:14px"><thead><tr><th>العميل</th><th>آخر إجمالي</th><th>الحالة</th><th></th></tr></thead>'
        + '<tbody id="rows">' + body + '</tbody></table></div>'
        + '<div id="msg" class="muted"></div>'
        + '<script>(function(){'
        + 'var q=document.getElementById("q");'
        + 'q.addEventListener("input",function(){var v=q.value.trim().toLowerCase();'
        + 'document.querySelectorAll("#rows tr[data-name]").forEach(function(tr){'
        + 'tr.style.display=!v||tr.getAttribute("data-name").indexOf(v)>=0?"":"none";});});'
        + 'document.querySelectorAll("[data-delete]").forEach(function(btn){'
        + 'var armed=false,timer=null;'
        + 'btn.addEventListener("click",function(){'
        + 'if(!armed){armed=true;btn.textContent="تأكيد الحذف؟";btn.style.borderColor="#fca5a5";'
        + 'timer=setTimeout(function(){armed=false;btn.textContent="حذف";btn.style.borderColor="";},6000);return;}'
        + 'clearTimeout(timer);btn.disabled=true;'
        + 'fetch("/api/app/clients/delete",{method:"POST",credentials:"same-origin",'
        + 'headers:{"Content-Type":"application/json"},'
        + 'body:JSON.stringify({projectId:btn.getAttribute("data-delete"),confirm:"DELETE"})})'
        + '.then(function(r){return r.json().catch(function(){return{};});}).then(function(d){'
        + 'if(d&&d.status==="ok"){location.reload();return;}'
        + 'btn.disabled=false;btn.textContent="حذف";'
        + 'document.getElementById("msg").innerHTML=\'<span class="err">\'+(d.detail||"تعذر الحذف.")+\'</span>\';});});});'
        + 'document.querySelectorAll("[data-restore]").forEach(function(btn){'
        + 'btn.addEventListener("click",function(){btn.disabled=true;'
        + 'fetch("/api/app/clients/restore",{method:"POST",credentials:"same-origin",'
        + 'headers:{"Content-Type":"application/json"},'
        + 'body:JSON.stringify({projectId:btn.getAttribute("data-restore")})})'
        + '.then(function(r){return r.json().catch(function(){return{};}).then(function(d){'
        + 'if(r.ok){location.reload();return;}btn.disabled=false;'
        + 'document.getElementById("msg").innerHTML=\'<span class="err">\'+(d.detail||"تعذر الاستعادة.")+\'</span>\';'
        + '});});});'
        + 'document.querySelectorAll("[data-archive]").forEach(function(btn){'
        + 'btn.addEventListener("click",function(){btn.disabled=true;'
        + 'fetch("/api/app/clients/archive",{method:"POST",credentials:"same-origin",'
        + 'headers:{"Content-Type":"application/json"},'
        + 'body:JSON.stringify({projectId:btn.getAttribute("data-archive"),'
        + 'archived:btn.getAttribute("data-archived")==="0"})})'
        + '.then(function(r){return r.json().catch(function(){return{};}).then(function(d){'
        + 'if(r.ok){location.reload();return;}btn.disabled=false;'
        + 'document.getElementById("msg").innerHTML=\'<span class="err">\'+(d.detail||"تعذر الحفظ.")+\'</span>\';'
        + '});});});});'
        + '})();</script>';
    return prjConsoleShell(staff, 'clients', 'العملاء', inner,
        '<a class="btn small" href="/new">＋ ملف عميل</a>');
}

function prjConsoleClient(staff, project, files, draft, others, drafts) {
    const canAct = !project.deleted_at;
    let mergeOptions = '';
    for (const other of others || []) {
        if (other.project_id === project.project_id) continue;
        mergeOptions += '<option value="' + prjEsc(other.project_id) + '">' + prjEsc(other.client_name) + '</option>';
    }
    let fileRows = '';
    for (const file of files || []) {
        const size = Math.round((Number(file.byte_size) || 0) / 1024);
        fileRows += '<tr><td>' + prjEsc(file.original_name || 'ملف') + '</td>'
            + '<td class="muted">' + prjEsc(String(file.created_at || '').slice(0, 10)) + '</td>'
            + '<td class="num muted">' + size + ' KB</td></tr>';
    }
    if (!fileRows) fileRows = '<tr><td colspan="3" class="empty">لا ملفات بعد.</td></tr>';

    let lines = [];
    if (draft && draft.items_json) {
        try { lines = JSON.parse(draft.items_json) || []; } catch (error) { lines = []; }
    }
    let lineRows = '';
    for (const line of lines) {
        lineRows += '<tr><td>' + prjEsc(line.labelAr || line.labelEn || line.code)
            + (line.estimated ? ' <span class="pill warn">تقديري</span>' : '') + '</td>'
            + '<td class="num">' + prjEsc(line.qty) + (line.unit ? ' ' + prjEsc(line.unit) : '') + '</td>'
            + '<td class="num">' + prjEuro(line.lineTotalCents) + '</td></tr>';
    }
    if (!lineRows) lineRows = '<tr><td colspan="3" class="empty">لا خطة بعد لهذا العميل.</td></tr>';

    let planRows = '';
    for (const item of drafts || []) {
        planRows += '<tr><td class="muted">' + prjEsc(String(item.created_at || '').slice(0, 10)) + '</td>'
            + '<td class="num">' + prjEuro(item.total_cents) + '</td>'
            + '<td>' + prjPlanPill(item.status) + '</td>'
            + '<td class="row end">' + (canAct && prjRoleAllows(staff.role, 'money')
                ? '<button class="btn ghost small" data-plan="' + prjEsc(item.draft_id) + '">احذف</button>'
                : '') + '</td></tr>';
    }
    if (!planRows) planRows = '<tr><td colspan="4" class="empty">لا خطط محفوظة.</td></tr>';

    const total = draft ? prjEuro(draft.total_cents) : '—';
    const vat = draft ? prjEuro(draft.vat_cents) : '—';
    const sub = draft ? prjEuro(draft.subtotal_cents) : '—';
    const inner = (project.deleted_at
        ? '<div class="card" style="border-color:rgba(248,113,113,.45)"><h2>هذا الملف محذوف</h2>'
            + '<div class="muted">بقيت بياناته وملفاته محفوظة لحين الاستعادة أو الحذف النهائي. '
            + 'يمكن استعادتها فوراً.</div>'
            + '<div class="row" style="margin-top:12px"><button class="btn ghost small" id="restore" '
            + 'data-id="' + prjEsc(project.project_id) + '">استعادة الملف</button></div></div>'
        : '')
        + '<div class="grid2"><div class="card"><h2>آخر خطة</h2>'
        + '<table><thead><tr><th>البند</th><th>الكمية</th><th>الإجمالي</th></tr></thead>'
        + '<tbody>' + lineRows + '</tbody></table>'
        + (draft ? '<div class="muted" style="margin-top:12px">قبل الضريبة ' + sub
            + ' · الضريبة ' + vat + ' · <strong style="color:#f3dfba">الإجمالي ' + total + '</strong></div>' : '')
        + '<h2 style="margin-top:22px">خطط هذا الملف</h2>'
        + '<table><thead><tr><th>التاريخ</th><th>الإجمالي</th><th>الحالة</th><th></th></tr></thead>'
        + '<tbody>' + planRows + '</tbody></table>'
        + '</div><div class="card"><h2>الملف</h2>'
        + '<div class="muted">أُنشئ ' + prjEsc(String(project.created_at || '').slice(0, 10)) + '</div>'
        + '<div style="margin-top:8px">' + (project.archived_at ? '<span class="pill off">مؤرشف</span>'
            : prjPlanPill(draft && draft.status)) + '</div>'
        + '<h2 style="margin-top:20px">الملفات المرفوعة</h2>'
        + '<table><tbody>' + fileRows + '</tbody></table>'
        + '<div class="row" style="margin-top:16px">'
        + '<a class="btn" href="/new?client=' + encodeURIComponent(project.client_name || '') + '">أضف ملفاً / عدّل الخطة</a>'
        + '</div>'
        + (canAct && prjRoleAllows(staff.role, 'money')
            ? '<div class="row" style="margin-top:8px"><button class="btn ghost small" id="arch" '
                + 'data-archived="' + (project.archived_at ? '1' : '0') + '" data-id="'
                + prjEsc(project.project_id) + '">' + (project.archived_at ? 'أعد الملف' : 'أرشف الملف') + '</button>'
                + '<button class="btn ghost small" id="planDel" data-draft="' + prjEsc(draft ? draft.draft_id : '')
                + '"' + (draft ? '' : ' style="display:none"') + '>احذف الخطة</button>'
                + '<button class="btn danger small" id="del" data-id="' + prjEsc(project.project_id) + '">'
                + 'احذف الملف</button></div>'
                + (mergeOptions
                    ? '<div class="row" style="margin-top:10px"><span class="muted">ادمج في:</span>'
                        + '<select id="mergeTo" style="max-width:230px;margin:0">' + mergeOptions + '</select>'
                        + '<button class="btn ghost small" id="merge">ادمج</button></div>'
                        + '<div class="muted" style="font-size:.72rem;margin-top:6px">الدمج ينقل الملفات والخطط '
                        + 'إلى الملف المختار ثم يُخفي هذا الملف — لا يُحذف شيء.</div>'
                    : '')
            : '')
        + '<div id="msg" class="muted" style="margin-top:8px"></div></div></div>'
        + '<script>(function(){var msg=document.getElementById("msg");'
        + 'function act(url,body){return fetch(url,{method:"POST",credentials:"same-origin",'
        + 'headers:{"Content-Type":"application/json"},body:JSON.stringify(body||{})})'
        + '.then(function(r){return r.json().catch(function(){return{};}).then(function(d){'
        + 'if(!r.ok){throw new Error(d.detail||d.error||("HTTP "+r.status));}return d;});});}'
        + 'var md=document.getElementById("merge");'
        + 'if(md){md.addEventListener("click",function(){md.disabled=true;'
        + 'act("/api/app/clients/merge",{fromId:document.getElementById("del").getAttribute("data-id"),'
        + 'toId:document.getElementById("mergeTo").value,'
        + 'requestId:(window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ("m-" + Date.now())})'
        + '.then(function(d){location.href="/clients/"+d.projectId;})'
        + '.catch(function(e){md.disabled=false;msg.innerHTML=\'<span class="err">\'+e.message+"</span>";});});}'
        + 'var pd=document.getElementById("planDel");'
        + 'if(pd&&pd.getAttribute("data-draft")){var armedP=false;'
        + 'pd.addEventListener("click",function(){'
        + 'if(!armedP){armedP=true;pd.textContent="تأكيد حذف الخطة؟";'
        + 'setTimeout(function(){armedP=false;pd.textContent="احذف الخطة";},6000);return;}'
        + 'pd.disabled=true;act("/api/app/plans/delete",{draftId:pd.getAttribute("data-draft"),confirm:"DELETE"})'
        + '.then(function(){location.reload();})'
        + '.catch(function(e){pd.disabled=false;msg.innerHTML=\'<span class="err">\'+e.message+"</span>";});});}'
        + 'document.querySelectorAll("[data-plan]").forEach(function(pb){var armedQ=false;'
        + 'pb.addEventListener("click",function(){'
        + 'if(!armedQ){armedQ=true;pb.textContent="تأكيد؟";'
        + 'setTimeout(function(){armedQ=false;pb.textContent="احذف";},6000);return;}'
        + 'pb.disabled=true;act("/api/app/plans/delete",{draftId:pb.getAttribute("data-plan"),confirm:"DELETE"})'
        + '.then(function(){location.reload();})'
        + '.catch(function(e){pb.disabled=false;msg.innerHTML=\'<span class="err">\'+e.message+"</span>";});});});'
        + 'var dl=document.getElementById("del");'
        + 'if(dl){var armedD=false;'
        + 'dl.addEventListener("click",function(){'
        + 'if(!armedD){armedD=true;dl.textContent="تأكيد الحذف؟";'
        + 'setTimeout(function(){armedD=false;dl.textContent="احذف الملف";},6000);return;}'
        + 'dl.disabled=true;act("/api/app/clients/delete",{projectId:dl.getAttribute("data-id"),confirm:"DELETE"})'
        + '.then(function(){location.href="/clients";})'
        + '.catch(function(e){dl.disabled=false;msg.innerHTML=\'<span class="err">\'+e.message+"</span>";});});}'
        + 'var b=document.getElementById("arch");if(!b)return;'
        + 'b.addEventListener("click",function(){b.disabled=true;'
        + 'fetch("/api/app/clients/archive",{method:"POST",credentials:"same-origin",'
        + 'headers:{"Content-Type":"application/json"},'
        + 'body:JSON.stringify({projectId:b.getAttribute("data-id"),archived:b.getAttribute("data-archived")==="0"})})'
        + '.then(function(r){return r.json().catch(function(){return{};}).then(function(d){'
        + 'if(r.ok){location.reload();return;}b.disabled=false;'
        + 'document.getElementById("msg").innerHTML=\'<span class="err">\'+(d.detail||"تعذر الحفظ.")+\'</span>\';'
        + '});});});'
        + 'var rs=document.getElementById("restore");'
        + 'if(rs){rs.addEventListener("click",function(){rs.disabled=true;'
        + 'act("/api/app/clients/restore",{projectId:rs.getAttribute("data-id")})'
        + '.then(function(){location.reload();})'
        + '.catch(function(e){rs.disabled=false;'
        + 'msg.innerHTML=\'<span class="err">\'+e.message+"</span>\";});});}'
        + '})();</script>';
    return prjConsoleShell(staff, 'clients', project.client_name || 'ملف عميل', inner,
        '<a class="btn small ghost" href="/clients">رجوع</a>');
}

function prjConsoleBook(staff, items) {
    const editable = prjRoleAllows(staff.role, 'money');
    let rows = '';
    let current = null;
    for (const item of items || []) {
        if (item.service_key !== current) {
            current = item.service_key;
            rows += '<tr><th colspan="3" style="padding-top:18px;color:#f3dfba;font-size:.8rem">'
                + prjEsc(PRJ_SERVICE_LABEL[item.service_key] || item.service_key) + '</th></tr>';
        }
        rows += '<tr><td>' + prjEsc(item.label_ar)
            + '<div class="muted" style="font-size:.72rem;direction:ltr">' + prjEsc(item.label_en || item.code) + '</div></td>'
            + '<td class="muted">' + prjEsc(item.unit || '') + '</td>'
            + '<td class="row" style="justify-content:flex-end">'
            + '<input class="amount" type="number" step="0.01" min="0" data-code="' + prjEsc(item.code) + '" '
            + 'value="' + (Number(item.amount_cents) / 100).toFixed(2) + '"' + (editable ? '' : ' readonly') + '>'
            + (editable ? '<button class="btn ghost small" data-save="' + prjEsc(item.code) + '">حفظ</button>' : '')
            + '</td></tr>';
    }
    const inner = '<div class="card"><div class="row" style="justify-content:space-between">'
        + '<span class="muted">' + Number((items || []).length) + ' بنداً — باليورو، بلا ضريبة.</span>'
        + (editable ? '<span class="muted">التغيير يسري على كل خطة جديدة.</span>' : '<span class="muted">القراءة فقط.</span>')
        + '</div><table style="margin-top:12px"><tbody>' + rows + '</tbody></table></div>'
        + '<div id="msg" class="muted"></div>'
        + (editable ? '<script>(function(){'
            + 'document.querySelectorAll("[data-save]").forEach(function(btn){'
            + 'btn.addEventListener("click",function(){var code=btn.getAttribute("data-save");'
            + 'var input=document.querySelector(\'input[data-code="\'+code+\'"]\');'
            + 'var cents=Math.round(Number(input.value)*100);'
            + 'btn.disabled=true;'
            + 'fetch("/api/app/book/price",{method:"POST",credentials:"same-origin",'
            + 'headers:{"Content-Type":"application/json"},'
            + 'body:JSON.stringify({code:code,amountCents:cents})})'
            + '.then(function(r){return r.json().catch(function(){return{};});}).then(function(d){'
            + 'btn.disabled=false;var m=document.getElementById("msg");'
            + 'm.innerHTML=d.ok?\'<span class="ok">حُفظ.</span>\':\'<span class="err">\'+(d.detail||"تعذر الحفظ")+\'</span>\';'
            + '});});});})();</script>' : '');
    return prjConsoleShell(staff, 'book', 'قائمة الأسعار', inner, '');
}

function prjConsoleSecurity(staff, account, sessions) {
    const on = Boolean(account && account.totp_enabled_at);
    let rows = '';
    for (const item of sessions || []) {
        const current = item.session_hash === staff.sessionHash;
        rows += '<tr><td class="muted" style="direction:ltr;text-align:right">'
            + prjEsc(String(item.created_at || '').slice(0, 16).replace('T', ' ')) + '</td>'
            + '<td class="muted" style="direction:ltr;text-align:right">'
            + prjEsc(String(item.expires_at || '').slice(0, 16).replace('T', ' ')) + '</td>'
            + '<td>' + (current ? '<span class="pill ok">هذه الجلسة</span>' : '<span class="pill">مفتوحة</span>')
            + '</td></tr>';
    }
    if (!rows) rows = '<tr><td colspan="3" class="empty">لا جلسات.</td></tr>';

    const inner = '<div class="grid2"><div class="card"><h2>التحقق بخطوتين</h2>'
        + '<div class="muted">رمز من ستة أرقام من تطبيق المصادقة (Google Authenticator، Microsoft، 1Password…). '
        + 'بعد كلمة السر، لا يدخل أحد بغير رمزك.</div>'
        + '<div style="margin-top:14px">' + (on
            ? '<span class="pill ok">مفعّل</span>'
            : '<span class="pill off">غير مفعّل</span>') + '</div>'
        + (on
            ? '<label>كلمة السر لتأكيد الإيقاف<input id="offPass" type="password" autocomplete="current-password"></label>'
                + '<label>رمز حالي<input id="offCode" type="text" inputmode="numeric" maxlength="6"></label>'
                + '<div class="row"><button class="btn ghost" id="disable" type="button">أوقف التحقق</button></div>'
            : '<div class="row"><button class="btn" id="start" type="button">فعّل التحقق</button></div>'
                + '<div id="setup" class="hidden">'
                + '<label>السر (أضفه يدوياً إن لم يقرأ التطبيق الرمز)<input id="secret" type="text" readonly style="direction:ltr"></label>'
                + '<div class="muted" style="margin-top:6px">أو افتح الرابط في تطبيق المصادقة: '
                + '<a id="uri" href="#" style="color:#d4af37;direction:ltr">otpauth</a></div>'
                + '<label>أدخل الرمز الظاهر الآن<input id="code" type="text" inputmode="numeric" maxlength="6"></label>'
                + '<div class="row"><button class="btn" id="enable" type="button">تأكيد التفعيل</button></div>'
                + '</div>'
                + '<div id="backup" class="hidden" style="margin-top:14px">'
                + '<div class="muted">احفظ هذه الرموز الاحتياطية الآن — تُعرض مرة واحدة:</div>'
                + '<div id="backupCodes" style="direction:ltr;font-family:monospace;letter-spacing:2px;'
                + 'background:#0b1f17;border:1px solid rgba(255,255,255,.12);border-radius:10px;'
                + 'padding:12px;margin-top:8px;line-height:2"></div></div>')
        + '<div id="secMsg" class="muted" style="margin-top:10px"></div></div>'
        + '<div class="card"><h2>الجلسات المفتوحة</h2>'
        + '<table><thead><tr><th>بدأت</th><th>تنتهي</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>'
        + '<div class="row" style="margin-top:14px"><button class="btn ghost small" id="revoke" type="button">'
        + 'أنهِ الجلسات الأخرى</button></div>'
        + '<div id="sessMsg" class="muted" style="margin-top:8px"></div></div></div>'
        + '<script>(function(){'
        + 'var msg=document.getElementById("secMsg");'
        + 'function act(url,body){return fetch(url,{method:"POST",credentials:"same-origin",'
        + 'headers:{"Content-Type":"application/json"},body:JSON.stringify(body||{})})'
        + '.then(function(r){return r.json().catch(function(){return{};}).then(function(d){'
        + 'if(!r.ok){throw new Error(d.detail||d.error||("HTTP "+r.status));}return d;});});}'
        + 'var start=document.getElementById("start");'
        + 'if(start){start.addEventListener("click",function(){start.disabled=true;'
        + 'act("/api/app/security/totp/start").then(function(d){'
        + 'document.getElementById("setup").classList.remove("hidden");'
        + 'document.getElementById("secret").value=d.secret;'
        + 'document.getElementById("uri").href=d.uri;'
        + 'msg.innerHTML=\'<span class="ok">امسح السر أو أدخله، ثم اكتب الرمز.</span>\';start.disabled=false;'
        + '}).catch(function(e){msg.innerHTML=\'<span class="err">\'+e.message+"</span>";start.disabled=false;});});}'
        + 'var enable=document.getElementById("enable");'
        + 'if(enable){enable.addEventListener("click",function(){enable.disabled=true;'
        + 'act("/api/app/security/totp/enable",{code:document.getElementById("code").value})'
        + '.then(function(d){var box=document.getElementById("backup");'
        + 'box.classList.remove("hidden");'
        + 'document.getElementById("backupCodes").textContent=(d.backupCodes||[]).join("   ");'
        + 'msg.innerHTML=\'<span class="ok">فُعّل. احفظ الرموز الاحتياطية الآن.</span>\';})'
        + '.catch(function(e){msg.innerHTML=\'<span class="err">\'+e.message+"</span>";enable.disabled=false;});});}'
        + 'var disable=document.getElementById("disable");'
        + 'if(disable){disable.addEventListener("click",function(){disable.disabled=true;'
        + 'act("/api/app/security/totp/disable",{password:document.getElementById("offPass").value,'
        + 'code:document.getElementById("offCode").value})'
        + '.then(function(){location.reload();})'
        + '.catch(function(e){msg.innerHTML=\'<span class="err">\'+e.message+"</span>";disable.disabled=false;});});}'
        + 'var revoke=document.getElementById("revoke");'
        + 'revoke.addEventListener("click",function(){revoke.disabled=true;'
        + 'act("/api/app/security/sessions/revoke").then(function(){location.reload();})'
        + '.catch(function(e){document.getElementById("sessMsg").innerHTML=\'<span class="err">\'+e.message+"</span>";revoke.disabled=false;});});'
        + '})();</script>';
    return prjConsoleShell(staff, 'security', 'الأمان', inner, '');
}

function prjConsoleActivity(staff, events) {
    let rows = '';
    for (const item of events || []) {
        rows += '<tr data-action="' + prjEsc(item.action) + '">'
            + '<td class="muted" style="direction:ltr;text-align:right">'
            + prjEsc(String(item.created_at || '').slice(0, 16).replace('T', ' ')) + '</td>'
            + '<td>' + prjEsc(item.actor_email || '—') + '</td>'
            + '<td><span class="pill">' + prjEsc(PRJ_EVENT_LABEL[item.action] || item.action) + '</span></td>'
            + '<td>' + prjEsc(item.target || '') + '</td>'
            + '<td class="muted">' + prjEsc(item.detail || '') + '</td></tr>';
    }
    if (!rows) rows = '<tr><td colspan="5" class="empty">لا نشاط بعد.</td></tr>';
    const inner = '<div class="card"><div class="row" style="justify-content:space-between">'
        + '<select id="f" style="max-width:220px">'
        + '<option value="">كل الأحداث</option>'
        + Object.keys(PRJ_EVENT_LABEL).map(function (key) {
            return '<option value="' + key + '">' + prjEsc(PRJ_EVENT_LABEL[key]) + '</option>';
        }).join('')
        + '</select><span class="muted">أحدث ' + Number((events || []).length) + ' حدثاً</span></div>'
        + '<table style="margin-top:12px"><thead><tr><th>الوقت</th><th>من</th><th>الحدث</th><th>الهدف</th><th>تفصيل</th></tr></thead>'
        + '<tbody id="rows">' + rows + '</tbody></table></div>'
        + '<script>(function(){var f=document.getElementById("f");'
        + 'f.addEventListener("change",function(){var v=f.value;'
        + 'document.querySelectorAll("#rows tr[data-action]").forEach(function(tr){'
        + 'tr.style.display=!v||tr.getAttribute("data-action")===v?"":"none";});});})();</script>';
    return prjConsoleShell(staff, 'activity', 'سجل النشاط', inner, '');
}

function prjConsoleMe(staff) {
    const inner = '<div class="card" style="max-width:520px"><h2>بياناتي</h2>'
        + '<label>الاسم<input type="text" value="' + prjEsc(staff.name) + '" readonly></label>'
        + '<label>البريد<input type="email" value="' + prjEsc(staff.email) + '" readonly style="direction:ltr"></label>'
        + '<label>الدور<input type="text" value="' + prjEsc(prjStaffRoleLabel(staff.role)) + '" readonly></label>'
        + '</div>'
        + '<div class="card" style="max-width:520px"><h2>بريد الدخول</h2>'
        + '<div class="muted" style="font-size:.78rem">هو ما تكتبه في صفحة الدخول. تغييره لا يمسّ ملفاتك '
        + 'ولا جلستك الحالية.</div>'
        + '<label>البريد الجديد<input id="e1" type="email" dir="ltr" placeholder="salim@sr-coresync.com"></label>'
        + '<label>كلمة السر الحالية<input id="e0" type="password" autocomplete="current-password"></label>'
        + '<div class="row"><button class="btn ghost" id="saveEmail" type="button">غيّر البريد</button></div>'
        + '<div id="eMsg" class="muted" style="margin-top:10px"></div></div>'
        + '<div class="card" style="max-width:520px"><h2>كلمة السر</h2>'
        + '<label>الحالية<input id="p0" type="password" autocomplete="current-password"></label>'
        + '<label>الجديدة (١٠ أحرف على الأقل)<input id="p1" type="password" autocomplete="new-password"></label>'
        + '<label>أعد الجديدة<input id="p2" type="password" autocomplete="new-password"></label>'
        + '<div class="row"><button class="btn" id="save" type="button">غيّرها</button></div>'
        + '<div id="msg" class="muted" style="margin-top:10px"></div></div>'
        + '<script>(function(){var msg=document.getElementById("msg");'
        + 'document.getElementById("save").addEventListener("click",function(){'
        + 'var p1=document.getElementById("p1").value,p2=document.getElementById("p2").value;'
        + 'if(p1!==p2){msg.innerHTML=\'<span class="err">الجديدتان مختلفتان.</span>\';return;}'
        + 'fetch("/api/app/me/password",{method:"POST",credentials:"same-origin",'
        + 'headers:{"Content-Type":"application/json"},body:JSON.stringify({'
        + 'current:document.getElementById("p0").value,password:p1})})'
        + '.then(function(r){return r.json().catch(function(){return{};});}).then(function(d){'
        + 'msg.innerHTML=d.ok?\'<span class="ok">تغيّرت كلمة السر.</span>\':\'<span class="err">\'+(d.detail||"تعذر التغيير")+\'</span>\';'
        + '});});'
        + 'document.getElementById("saveEmail").addEventListener("click",function(){'
        + 'var out=document.getElementById("eMsg"),b=this;b.disabled=true;'
        + 'fetch("/api/app/me/email",{method:"POST",credentials:"same-origin",'
        + 'headers:{"Content-Type":"application/json"},body:JSON.stringify({'
        + 'email:document.getElementById("e1").value,'
        + 'current:document.getElementById("e0").value})})'
        + '.then(function(r){return r.json().catch(function(){return{};});}).then(function(d){'
        + 'b.disabled=false;'
        + 'out.innerHTML=d.ok?\'<span class="ok">صار بريد الدخول الجديد. ادخل به من المرة القادمة.</span>\''
        + ':\'<span class="err">\'+(d.detail||"تعذر التغيير")+\'</span>\';});});'
        + '})();</script>';
    return prjConsoleShell(staff, 'me', 'حسابي', inner, '');
}

function prjTeamPage(staff, accounts, invites) {
    let rows = '';
    for (const account of accounts || []) {
        const options = PRJ_STAFF_ROLES.map(function (role) {
            return '<option value="' + role + '"' + (account.role === role ? ' selected' : '')
                + '>' + prjStaffRoleLabel(role) + '</option>';
        }).join('');
        rows += '<tr><td><strong>' + prjEsc(account.name) + '</strong>'
            + '<div class="muted" style="font-size:.75rem;direction:ltr">' + prjEsc(account.email) + '</div></td>'
            + '<td><select data-role="' + prjEsc(account.account_id) + '" style="min-width:110px">' + options + '</select></td>'
            + '<td>' + (account.disabled_at
                ? '<span class="pill off">موقوف</span>'
                : '<span class="pill">نشط</span>')
            + '</td>'
            + '<td><button class="btn ghost small" data-toggle="' + prjEsc(account.account_id) + '">'
            + (account.disabled_at ? 'أعد تفعيله' : 'أوقفه') + '</button></td></tr>';
    }
    let pending = '';
    for (const invite of invites || []) {
        pending += '<tr><td>' + prjEsc(invite.name) + '<div class="muted" style="font-size:.75rem;direction:ltr">'
            + prjEsc(invite.email) + '</div></td>'
            + '<td>' + prjStaffRoleLabel(invite.role) + '</td>'
            + '<td class="muted">' + prjEsc(String(invite.expires_at || '').slice(0, 10)) + '</td></tr>';
    }
    const inner = '<div class="card"><h2 class="hero">الفريق</h2>'
        + '<div class="muted">كل واحد يدخل ببريده وكلمة سرّه. العضو يعمل الخطة، والاعتماد والإرسال للمالك والمدير.</div>'
        + '<label>اسم الموظف<input id="iName" type="text" placeholder="مثال: رائد"></label>'
        + '<label>بريده<input id="iEmail" type="email" placeholder="name@company.com" style="direction:ltr"></label>'
        + '<label>دوره<select id="iRole">'
        + '<option value="owner">مالك — كل شيء، مثلك تماماً</option>'
        + '<option value="manager">مدير — يعتمد ويرسل ويعدّل الأسعار</option>'
        + '<option value="member" selected>عضو — يرفع ويحلل ويسعّر</option>'
        + '</select></label>'
        + '<div class="row"><button class="btn" id="invite" type="button">أنشئ دعوة</button></div>'
        + '<div class="link" id="inviteLink"></div>'
        + '<div class="muted" id="teamMsg" style="margin-top:10px"></div></div>'
        + '<div class="card"><h2>الحسابات</h2>'
        + '<table><thead><tr><th>الاسم</th><th>الدور</th><th>الحالة</th><th></th></tr></thead>'
        + '<tbody>' + (rows || '<tr><td colspan="4" class="muted">لا حسابات.</td></tr>') + '</tbody></table></div>'
        + (pending ? '<div class="card"><h2>دعوات لم تُقبل بعد</h2>'
            + '<table><thead><tr><th>الاسم</th><th>الدور</th><th>تنتهي</th></tr></thead>'
            + '<tbody>' + pending + '</tbody></table></div>' : '')
        + '<script>(function(){'
        + 'var msg=document.getElementById("teamMsg");'
        + 'function act(url,body){return fetch(url,{method:"POST",credentials:"same-origin",'
        + 'headers:{"Content-Type":"application/json"},body:JSON.stringify(body||{})})'
        + '.then(function(r){return r.json().catch(function(){return{};}).then(function(d){'
        + 'if(!r.ok){throw new Error(d.detail||d.error||("HTTP "+r.status));}return d;});});}'
        + 'document.getElementById("invite").addEventListener("click",function(){'
        + 'var b=this;b.disabled=true;msg.textContent="";'
        + 'act("/api/app/team/invite",{name:document.getElementById("iName").value,'
        + 'email:document.getElementById("iEmail").value,role:document.getElementById("iRole").value})'
        + '.then(function(d){var box=document.getElementById("inviteLink");'
        + 'box.textContent=d.link;box.style.display="block";'
        + 'msg.innerHTML=\'<span class="ok">أُنشئت الدعوة — أرسل الرابط له، أو انسخه بزر.</span>\';'
        + 'b.disabled=false;})'
        + '.catch(function(e){msg.innerHTML=\'<span class="err">\'+e.message+"</span>";b.disabled=false;});});'
        + 'document.querySelectorAll("[data-role]").forEach(function(sel){'
        + 'sel.addEventListener("change",function(){'
        + 'act("/api/app/team/role",{accountId:sel.getAttribute("data-role"),role:sel.value})'
        + '.then(function(){msg.innerHTML=\'<span class="ok">تغيّر الدور.</span>\';})'
        + '.catch(function(e){msg.innerHTML=\'<span class="err">\'+e.message+"</span>";});});});'
        + 'document.querySelectorAll("[data-toggle]").forEach(function(btn){'
        + 'btn.addEventListener("click",function(){'
        + 'act("/api/app/team/toggle",{accountId:btn.getAttribute("data-toggle")})'
        + '.then(function(){location.reload();})'
        + '.catch(function(e){msg.innerHTML=\'<span class="err">\'+e.message+"</span>";});});});'
        + '})();</script>';
    return prjConsoleShell(staff, 'team', 'الفريق', inner);
}

function prjInvitePage(invite, token) {
    const inner = '<div class="card" style="max-width:460px;margin:8vh auto 0">'
        + '<h2 class="hero">انضم إلى الفريق</h2>'
        + '<div class="muted">دعوة باسم ' + prjEsc(invite.name) + ' — '
        + prjEsc(invite.email) + ' · ' + prjStaffRoleLabel(invite.role) + '</div>'
        + '<form id="f">'
        + '<label>اسمك<input id="name" type="text" value="' + prjEsc(invite.name) + '" required></label>'
        + '<label>كلمة سرّك (١٠ أحرف على الأقل)<input id="p1" type="password" autocomplete="new-password" required></label>'
        + '<label>أعد كتابتها<input id="p2" type="password" autocomplete="new-password" required></label>'
        + '<div class="row"><button class="btn" id="b" type="submit">أنشئ الحساب وادخل</button></div>'
        + '</form><div id="msg" class="muted" style="margin-top:12px"></div></div>'
        + '<script>(function(){'
        + 'var f=document.getElementById("f"),msg=document.getElementById("msg"),b=document.getElementById("b");'
        + 'f.addEventListener("submit",function(e){e.preventDefault();'
        + 'var p1=document.getElementById("p1").value,p2=document.getElementById("p2").value;'
        + 'if(p1!==p2){msg.innerHTML=\'<span class="err">الكلمتان مختلفتان.</span>\';return;}'
        + 'if(p1.length<10){msg.innerHTML=\'<span class="err">كلمة السرّ قصيرة.</span>\';return;}'
        + 'b.disabled=true;msg.textContent="";'
        + 'fetch("/api/app/invite/accept",{method:"POST",credentials:"same-origin",'
        + 'headers:{"Content-Type":"application/json"},'
        + 'body:JSON.stringify({token:' + JSON.stringify(token) + ',name:document.getElementById("name").value,password:p1})})'
        + '.then(function(r){return r.json().catch(function(){return{};}).then(function(d){'
        + 'if(r.ok){location.href="/app";return;}b.disabled=false;'
        + 'msg.innerHTML=\'<span class="err">\'+(d.detail||"تعذر إنشاء الحساب.")+"</span>";'
        + '});});'
        + '});'
        + '})();</script>';
    return prjStaffShell('دعوة', inner, null);
}

function prjAccountPage(email, accounts, mine) {
    const current = mine || null;
    let list = '';
    for (const account of accounts || []) {
        list += '<tr><td>' + prjEsc(account.name) + '<div class="muted" style="font-size:.75rem;direction:ltr">'
            + prjEsc(account.email) + '</div></td><td>' + prjStaffRoleLabel(account.role) + '</td></tr>';
    }
    const inner = '<div class="card"><h2 class="hero">حسابي</h2>'
        + '<div class="muted">هذا الحساب يدخل به على <span style="direction:ltr;display:inline-block">/app</span> '
        + 'بالبريد وكلمة السر — بلا Cloudflare في كل مرة.</div>'
        + '<div class="muted" style="font-size:.75rem">Cloudflare تحقّقت منك بهوية '
        + '<span style="direction:ltr;display:inline-block">' + prjEsc(email) + '</span> '
        + 'مرة واحدة فقط، ولن تُسأل عنها بعد اليوم. بريد الدخول تكتبه كما تريد:</div>'
        + '<label>بريد الدخول (تختاره أنت)<input id="aEmail" type="email" dir="ltr" '
        + 'value="' + prjEsc(current ? current.email : email) + '"></label>'
        + '<label>اسمي<input id="aName" type="text" placeholder="اسمك كما يظهر للفريق" '
        + 'value="' + (current ? prjEsc(current.name) : '') + '"></label>'
        + '<label>كلمة سرّ جديدة (١٠ أحرف على الأقل)<input id="aP1" type="password" autocomplete="new-password"></label>'
        + '<label>أعد كتابتها<input id="aP2" type="password" autocomplete="new-password"></label>'
        + (current
            ? '<div class="muted" style="font-size:.75rem;margin-top:8px">يوجد حساب لهذه الهوية — '
                + 'الحفظ يحدّثه ويعيد تعيين كلمة السر.</div>'
            : '')
        + '<div class="row"><button class="btn" id="aSave" type="button">احفظ</button>'
        + '<a class="btn ghost" href="/admin/drop">رجوع</a></div>'
        + '<div id="aMsg" class="muted" style="margin-top:10px"></div></div>'
        + '<div class="card"><h2>حسابات الفريق</h2>'
        + '<table><thead><tr><th>الاسم</th><th>الدور</th></tr></thead><tbody>'
        + (list || '<tr><td colspan="2" class="muted">لا حسابات بعد.</td></tr>')
        + '</tbody></table>'
        + '<div class="muted" style="margin-top:10px">الدعوات تُدار من داخل '
        + '<a href="/app/team" style="color:#d4af37">مساحة العمل</a>.</div></div>'
        + '<script>(function(){'
        + 'var msg=document.getElementById("aMsg");'
        + 'document.getElementById("aSave").addEventListener("click",function(){'
        + 'var p1=document.getElementById("aP1").value,p2=document.getElementById("aP2").value;'
        + 'if(p1!==p2){msg.innerHTML=\'<span class="err">الكلمتان مختلفتان.</span>\';return;}'
        + 'if(p1.length<10){msg.innerHTML=\'<span class="err">كلمة السرّ قصيرة.</span>\';return;}'
        + 'fetch("/api/admin/account/password",{method:"POST",credentials:"same-origin",'
        + 'headers:{"Content-Type":"application/json"},'
        + 'body:JSON.stringify({email:document.getElementById("aEmail").value,'
        + 'name:document.getElementById("aName").value,password:p1})})'
        + '.then(function(r){return r.json().catch(function(){return{};}).then(function(d){'
        + 'if(r.ok){msg.innerHTML=\'<span class="ok">حُفظ. ادخل من /app/login ببريدك وكلمة سرّك.</span>\';return;}'
        + 'msg.innerHTML=\'<span class="err">\'+(d.detail||"تعذر الحفظ.")+"</span>";'
        + '});});'
        + '});'
        + '})();</script>';
    return prjStaffShell('حسابي', inner, null);
}

// ---- Activity, so a growing office can answer "who did that?" --------------
const PRJ_EVENT_LABEL = {
    login: 'دخول',
    'login-failed': 'محاولة دخول فاشلة',
    logout: 'خروج',
    'totp-enabled': 'تفعيل التحقق بخطوتين',
    'totp-disabled': 'إيقاف التحقق بخطوتين',
    password: 'تغيير كلمة السر',
    email: 'تغيير بريد الدخول',
    invite: 'دعوة عضو',
    role: 'تغيير دور',
    toggle: 'إيقاف/تفعيل حساب',
    merge: 'دمج ملفين',
    delete: 'حذف ملف عميل',
    'plan-delete': 'حذف خطة',
    price: 'تعديل سعر',
    archive: 'أرشفة/إرجاع ملف',
    analyze: 'تحليل ملف عميل',
    approve: 'اعتماد عرض',
    share: 'إرسال عرض للعميل',
    review: 'مراجعة مسودة',
};

async function prjEvent(env, actor, action, target, detail) {
    if (!env || !env.DB) return;
    try {
        await prjDbRun(env,
            'INSERT INTO staff_events (event_id, actor_email, actor_role, action, target, detail, created_at) '
            + 'VALUES (?, ?, ?, ?, ?, ?, ?)',
            ['evt_' + prjRandomHex(8), (actor && actor.email) || null, (actor && actor.role) || null,
                action, prjClampText(target, 160) || null, prjClampText(detail, 300) || null,
                new Date().toISOString()]);
    } catch (error) { /* an audit write must never break the action it records */ }
}

// ---- TOTP, without a dependency -------------------------------------------
const PRJ_B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function prjBase32Encode(bytes) {
    let bits = 0;
    let value = 0;
    let out = '';
    for (let i = 0; i < bytes.length; i++) {
        value = (value << 8) | bytes[i];
        bits += 8;
        while (bits >= 5) {
            out += PRJ_B32[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }
    if (bits > 0) out += PRJ_B32[(value << (5 - bits)) & 31];
    return out;
}

function prjBase32Decode(text) {
    const clean = String(text || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
    let bits = 0;
    let value = 0;
    const out = [];
    for (let i = 0; i < clean.length; i++) {
        const index = PRJ_B32.indexOf(clean[i]);
        if (index < 0) continue;
        value = (value << 5) | index;
        bits += 5;
        if (bits >= 8) {
            out.push((value >>> (bits - 8)) & 255);
            bits -= 8;
        }
    }
    return new Uint8Array(out);
}

async function prjHotp(secretB32, counter) {
    const key = await crypto.subtle.importKey(
        'raw', prjBase32Decode(secretB32), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    const message = new ArrayBuffer(8);
    const view = new DataView(message);
    view.setUint32(0, Math.floor(counter / 4294967296));
    view.setUint32(4, counter % 4294967296);
    const digest = new Uint8Array(await crypto.subtle.sign('HMAC', key, message));
    const offset = digest[digest.length - 1] & 15;
    const binary = ((digest[offset] & 127) << 24) | (digest[offset + 1] << 16)
        | (digest[offset + 2] << 8) | digest[offset + 3];
    return String(binary % 1000000).padStart(6, '0');
}

async function prjTotpStep(secretB32, code, lastStep) {
    const step = Math.floor(Date.now() / 30000);
    for (const candidate of [step, step - 1, step + 1]) {
        if (lastStep && candidate <= Number(lastStep)) continue;
        if (await prjHotp(secretB32, candidate) === String(code)) return candidate;
    }
    return null;
}

function prjTotpSecret() {
    const bytes = new Uint8Array(20);
    crypto.getRandomValues(bytes);
    return prjBase32Encode(bytes);
}

// A password alone is step one; the ticket says step one succeeded and expires in
// five minutes. It is signed with the session secret, so it cannot be forged and
// carries no password anywhere.
async function prjTotpTicket(env, accountId) {
    const expires = Date.now() + 5 * 60 * 1000;
    const payload = accountId + '.' + expires;
    const signature = await prjHmacHex(prjSecret(env), 'totp:' + payload);
    return payload + '.' + signature;
}

async function prjTotpTicketValid(env, ticket) {
    const parts = String(ticket || '').split('.');
    if (parts.length !== 3) return null;
    const [accountId, expires, signature] = parts;
    if (!accountId || !Number(expires) || Number(expires) < Date.now()) return null;
    const expected = await prjHmacHex(prjSecret(env), 'totp:' + accountId + '.' + expires);
    if (!prjConstantTimeEqual(expected, signature)) return null;
    return accountId;
}

function prjOtpUri(secret, email) {
    return 'otpauth://totp/S%26R%20CoreSync:' + encodeURIComponent(email)
        + '?secret=' + secret + '&issuer=S%26R%20CoreSync&period=30&digits=6&algorithm=SHA1';
}

async function prjBackupCodes() {
    const codes = [];
    for (let i = 0; i < 8; i++) codes.push(prjRandomHex(4));
    const hashes = [];
    for (const code of codes) hashes.push(await prjSha256Hex('backup:' + code));
    return { codes: codes, hashes: hashes };
}

async function prjStaffLogin(request, env, cors) {
    if (request.method !== 'POST') {
        return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
    }
    if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
    const limit = await checkRateLimit(request, env, 'staff-login');
    if (!limit.allowed) {
        return prjJson({ status: 'error', error: 'rate-limited' }, 429,
            Object.assign({}, cors, { 'Retry-After': String(limit.retryAfter || 60) }));
    }
    const body = await prjReadJson(request, 4096);
    if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
    const email = prjNormalizeEmail(body.payload.email);
    const password = String(body.payload.password == null ? '' : body.payload.password).slice(0, 200);
    if (!email || !password) {
        return prjJson({ status: 'error', error: 'invalid-credentials' }, 401, cors);
    }

    // Five wrong answers in a quarter of an hour is not a typo. The counter lives
    // in KV so it survives the isolate; the email is hashed so the store holds no
    // address of anyone who tried and failed.
    const failKey = 'staff:fail:' + await prjSha256Hex(email);
    const fails = Number((env.LEADS && await env.LEADS.get(failKey)) || '0');
    if (fails >= 8) {
        return prjJson({ status: 'error', error: 'locked' }, 429,
            Object.assign({}, cors, { 'Retry-After': '900' }));
    }

    const account = await prjStaffByEmail(env, email);
    let okPassword = false;
    if (account) {
        const derived = await prjDerivePassword(password, account.password_salt,
            Number(account.password_iterations) || PRJ_STAFF_ITERATIONS);
        okPassword = prjConstantTimeEqual(derived, account.password_hash);
    } else {
        // Same work whether the address exists or not, so the response time does
        // not tell a stranger which of their guesses is a real account.
        await prjDerivePassword(password, 'AAAAAAAAAAAAAAAAAAAAAA==', PRJ_STAFF_ITERATIONS);
    }
    if (!account || account.disabled_at || !okPassword) {
        if (env.LEADS) await env.LEADS.put(failKey, String(fails + 1), { expirationTtl: 900 });
        await prjEvent(env, { email: email, role: null }, 'login-failed', email,
            account && account.disabled_at ? 'حساب موقوف' : 'كلمة سر خاطئة');
        return prjJson({ status: 'error', error: account && account.disabled_at ? 'account-disabled' : 'invalid-credentials' }, 401, cors);
    }

    if (env.LEADS) await env.LEADS.delete(failKey);

    // A password is step one. With TOTP on, the session is not issued here: the
    // answer carries a five-minute ticket and the code is checked next.
    if (account.totp_enabled_at) {
        return prjJson({
            status: 'totp-required',
            ticket: await prjTotpTicket(env, account.account_id)
        }, 200, cors);
    }

    const token = await prjStartStaffSession(env, account.email);
    if (!token) return prjJson({ status: 'error', error: 'session-store-failed' }, 503, cors);
    await prjDbRun(env, 'UPDATE staff_accounts SET last_login_at = ? WHERE account_id = ?',
        [new Date().toISOString(), account.account_id]);
    await prjEvent(env, { email: account.email, role: account.role }, 'login');
    return prjJson({ status: 'ok', name: account.name, role: account.role }, 200,
        Object.assign({}, cors, { 'Set-Cookie': prjStaffCookie(token, PRJ_STAFF_TTL_SECONDS) }));
}

async function prjStaffLoginTotp(request, env, cors) {
    if (request.method !== 'POST') {
        return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
    }
    if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
    const limit = await checkRateLimit(request, env, 'staff-totp');
    if (!limit.allowed) {
        return prjJson({ status: 'error', error: 'rate-limited' }, 429,
            Object.assign({}, cors, { 'Retry-After': String(limit.retryAfter || 60) }));
    }
    const body = await prjReadJson(request, 4096);
    if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
    const accountId = await prjTotpTicketValid(env, body.payload.ticket);
    if (!accountId) {
        return prjJson({ status: 'error', error: 'expired-ticket',
            detail: 'انتهت مهلة الخطوة الأولى — أعد إدخال كلمة السر.' }, 401, cors);
    }
    const account = await prjDbFirst(env,
        'SELECT * FROM staff_accounts WHERE account_id = ? LIMIT 1', [accountId]);
    if (!account || account.disabled_at || !account.totp_enabled_at) {
        return prjJson({ status: 'error', error: 'invalid-credentials' }, 401, cors);
    }
    const code = String(body.payload.code || '').replace(/\D/g, '');
    const backup = String(body.payload.code || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    let ok = false;
    if (/^\d{6}$/.test(code)) {
        const step = await prjTotpStep(account.totp_secret, code, account.totp_last_step);
        if (step) {
            await prjDbRun(env, 'UPDATE staff_accounts SET totp_last_step = ? WHERE account_id = ?',
                [step, account.account_id]);
            ok = true;
        }
    }
    if (!ok && backup) {
        // A backup code is spent on use: it is removed from the stored list.
        let list = [];
        try { list = JSON.parse(account.totp_backup || '[]') || []; } catch (error) { list = []; }
        const hash = await prjSha256Hex('backup:' + backup);
        const index = list.indexOf(hash);
        if (index !== -1) {
            list.splice(index, 1);
            await prjDbRun(env, 'UPDATE staff_accounts SET totp_backup = ? WHERE account_id = ?',
                [JSON.stringify(list), account.account_id]);
            ok = true;
        }
    }
    if (!ok) {
        await prjEvent(env, { email: account.email, role: account.role }, 'login-failed',
            account.email, 'رمز التحقق غير صحيح');
        return prjJson({ status: 'error', error: 'invalid-code', detail: 'الرمز غير صحيح.' }, 401, cors);
    }
    const token = await prjStartStaffSession(env, account.email);
    if (!token) return prjJson({ status: 'error', error: 'session-store-failed' }, 503, cors);
    await prjDbRun(env, 'UPDATE staff_accounts SET last_login_at = ? WHERE account_id = ?',
        [new Date().toISOString(), account.account_id]);
    await prjEvent(env, { email: account.email, role: account.role }, 'login', null, 'بالتحقق بخطوتين');
    return prjJson({ status: 'ok', name: account.name, role: account.role }, 200,
        Object.assign({}, cors, { 'Set-Cookie': prjStaffCookie(token, PRJ_STAFF_TTL_SECONDS) }));
}

async function prjStaffInviteAccept(request, env, cors) {
    if (request.method !== 'POST') {
        return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
    }
    if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
    const body = await prjReadJson(request, 4096);
    if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
    const token = String(body.payload.token || '').trim();
    const name = prjClampText(body.payload.name, 80);
    const password = String(body.payload.password == null ? '' : body.payload.password).slice(0, 200);
    if (!/^[a-f0-9]{32,64}$/.test(token)) {
        return prjJson({ status: 'error', error: 'invalid-invite' }, 400, cors);
    }
    if (password.length < PRJ_STAFF_MIN_PASSWORD) {
        return prjJson({ status: 'error', error: 'weak-password' }, 422, cors);
    }
    const hash = await prjSha256Hex(token);
    const invite = await prjDbFirst(env,
        'SELECT * FROM staff_invites WHERE token_hash = ? LIMIT 1', [hash]);
    if (!invite || invite.accepted_at) {
        return prjJson({ status: 'error', error: 'invalid-invite' }, 404, cors);
    }
    if (Date.parse(invite.expires_at) <= Date.now()) {
        return prjJson({ status: 'error', error: 'expired-invite' }, 410, cors);
    }
    if (await prjStaffByEmail(env, invite.email)) {
        return prjJson({ status: 'error', error: 'account-exists' }, 409, cors);
    }
    const salt = prjStaffSalt();
    const derived = await prjDerivePassword(password, salt, PRJ_STAFF_ITERATIONS);
    const now = new Date().toISOString();
    const stored = await prjDbRun(env,
        'INSERT INTO staff_accounts (account_id, email, name, role, password_hash, password_salt, '
        + 'password_iterations, invited_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        ['acc_' + prjRandomHex(8), invite.email, name || invite.name, invite.role,
            derived, salt, PRJ_STAFF_ITERATIONS, invite.created_by, now, now]);
    if (!stored) return prjJson({ status: 'error', error: 'account-store-failed' }, 503, cors);
    await prjDbRun(env, 'UPDATE staff_invites SET accepted_at = ? WHERE invite_id = ?',
        [now, invite.invite_id]);
    const session = await prjStartStaffSession(env, invite.email);
    if (!session) return prjJson({ status: 'error', error: 'session-store-failed' }, 503, cors);
    return prjJson({ status: 'ok' }, 200,
        Object.assign({}, cors, { 'Set-Cookie': prjStaffCookie(session, PRJ_STAFF_TTL_SECONDS) }));
}

async function prjStaffTeamAction(request, env, path, staff, cors) {
    if (request.method !== 'POST') {
        return prjJson({ status: 'error', error: 'method-not-allowed' }, 405, cors);
    }
    if (!prjRoleAllows(staff.role, 'team')) {
        return prjJson({ status: 'error', error: 'forbidden', detail: 'إدارة الفريق للمالك.' }, 403, cors);
    }
    if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
    const body = await prjReadJson(request, 4096);
    if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
    const payload = body.payload || {};

    if (path === '/api/app/team/invite') {
        const email = prjNormalizeEmail(payload.email);
        const name = prjClampText(payload.name, 80);
        const role = PRJ_STAFF_ROLES.indexOf(payload.role) >= 0 ? payload.role : 'member';
        if (!email) return prjJson({ status: 'error', error: 'invalid-email' }, 422, cors);
        if (!name) return prjJson({ status: 'error', error: 'invalid-name' }, 422, cors);
        if (await prjStaffByEmail(env, email)) {
            return prjJson({ status: 'error', error: 'account-exists', detail: 'لهذا البريد حساب بالفعل.' }, 409, cors);
        }
        const token = prjRandomHex(24);
        const hash = await prjSha256Hex(token);
        const now = new Date();
        const expires = new Date(now.getTime() + PRJ_INVITE_TTL_SECONDS * 1000);
        const stored = await prjDbRun(env,
            'INSERT INTO staff_invites (invite_id, email, name, role, token_hash, expires_at, created_by, created_at) '
            + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            ['inv_' + prjRandomHex(8), email, name, role, hash, expires.toISOString(), staff.email, now.toISOString()]);
        if (!stored) return prjJson({ status: 'error', error: 'invite-store-failed' }, 503, cors);
        const link = new URL(request.url).origin + '/app/invite/' + token;
        try {
            await deliverEmail(env, email, 'S&R CoreSync — دعوة إلى مساحة العمل',
                '<p>مرحباً ' + prjEsc(name) + '،</p><p>أنشئ حسابك خلال سبعة أيام:</p>'
                + '<p><a href="' + prjEsc(link) + '">' + prjEsc(link) + '</a></p>',
                'مرحباً ' + name + ',\nأنشئ حسابك خلال سبعة أيام:\n' + link + '\n');
        } catch (error) { /* the link is shown on screen either way */ }
        await prjEvent(env, staff, 'invite', email, name + ' — ' + prjStaffRoleLabel(role));
        return prjJson({ status: 'ok', link: link, expiresAt: expires.toISOString() }, 201, cors);
    }

    if (path === '/api/app/team/role') {
        const accountId = String(payload.accountId || '');
        const role = String(payload.role || '');
        if (PRJ_STAFF_ROLES.indexOf(role) < 0) {
            return prjJson({ status: 'error', error: 'invalid-role' }, 422, cors);
        }
        const target = await prjDbFirst(env,
            'SELECT account_id, email, role FROM staff_accounts WHERE account_id = ? LIMIT 1', [accountId]);
        if (!target) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (target.role === 'owner' && role !== 'owner') {
            const owners = await prjDbFirst(env,
                "SELECT COUNT(*) AS n FROM staff_accounts WHERE role = 'owner' AND disabled_at IS NULL");
            if (Number(owners && owners.n) <= 1) {
                return prjJson({ status: 'error', error: 'last-owner',
                    detail: 'لا يمكن ترك الفريق بلا مالك.' }, 409, cors);
            }
        }
        await prjDbRun(env, 'UPDATE staff_accounts SET role = ?, updated_at = ? WHERE account_id = ?',
            [role, new Date().toISOString(), accountId]);
        await prjEvent(env, staff, 'role', target.email,
            prjStaffRoleLabel(target.role) + ' → ' + prjStaffRoleLabel(role));
        return prjJson({ status: 'ok' }, 200, cors);
    }

    if (path === '/api/app/team/toggle') {
        const accountId = String(payload.accountId || '');
        const target = await prjDbFirst(env,
            'SELECT account_id, email, role, disabled_at FROM staff_accounts WHERE account_id = ? LIMIT 1',
            [accountId]);
        if (!target) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (target.email === staff.email) {
            return prjJson({ status: 'error', error: 'self', detail: 'لا يمكنك إيقاف حسابك أنت.' }, 409, cors);
        }
        if (!target.disabled_at && target.role === 'owner') {
            const owners = await prjDbFirst(env,
                "SELECT COUNT(*) AS n FROM staff_accounts WHERE role = 'owner' AND disabled_at IS NULL");
            if (Number(owners && owners.n) <= 1) {
                return prjJson({ status: 'error', error: 'last-owner' }, 409, cors);
            }
        }
        await prjDbRun(env, 'UPDATE staff_accounts SET disabled_at = ?, updated_at = ? WHERE account_id = ?',
            [target.disabled_at ? null : new Date().toISOString(), new Date().toISOString(), accountId]);
        await prjEvent(env, staff, 'toggle', target.email, target.disabled_at ? 'أُعيد تفعيله' : 'أُوقف');
        return prjJson({ status: 'ok', disabled: !target.disabled_at }, 200, cors);
    }

    return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
}

// Everything the staff door owns: /app pages and /api/app calls. Anything left
// over is rewritten onto the /admin handlers, so the plan has one implementation.
// ---- The app on a phone home screen --------------------------------------
// iOS and Android both want a PNG, a manifest and a theme colour before anyone
// has signed in. Kept inline so a deploy is atomic: no bucket object can be
// missing when a phone asks for its icon.
const PRJ_ICON_512 = 'iVBORw0KGgoAAAANSUhEUgAAAgAAAAIABAMAAAAGVsnJAAAAMFBMVEXz37rl07DJu5y6r5HUrzfPqzbBoTOumVGTgj1waDVYVStHRyQ1OR0cJhYLGREGFQ8QJFvVAAAbyElEQVR4nO1deZAU13n/9TezILz5YxZ02EpcWRYQOH8kK3SgIMfBNispFR8DtgyqpCoSli2tnAPJThCWsDeOMNHlI3EJrCNILpdlHUaTuFIRh2wqsSJhASKVxBHLatlKlR2D0e74mDJiZ6ZTPd3T06+nj/f62Jmez7+i2Onu1+/49fd97/6epoM3CMxBYA4CcxCYg8AcBOYgMAeBOQjMQWAOAnMQmIPAHATmIDAHgTkIzEFgDgJzEJiDwBwE5iAwB4E5CMxBYA4CcxCYg8AcBOYgMAeBOQjMQWAOAnMQmIPAHATmIDAHgTkIzEFgDgJzEJiDwBz55KIawdyhv5RUTJqeucInS4KWAAGVIjqE/d1AQKVjxU+EAk3PcvEToEDTM6f7ydoCivNypRvKHzMXWgwJ6IrixxUC6oXyx7FEmp5YmgnUSR1IXdMTyUFyLbPIErh/TgmoFDv17ZPOhabHTrlTxU8mI5oeM9lOFj+JvFC8NPs7XX4hByNzJAEj9q+OF9/1QSLYYsp++R3FjtAeoOjl77z4t+dEnQFSfaHSyarfFy0G0iagUuzG8jsYGEmZgGJ3lt/BQDFVAirdWv4WA5U0CagUu7b8LQZGUiSgaP3txvK3clVMjYCK9bdr6j8RTbmspEVApdjV5W8xMJISAUUrGXQt+tWVgOSDVrrYADaxX1kJSD6oRWs3l9/OXTEFAipdrwCO7FVSIKBoJtDdAmArQTFxAirmn24vfzOHlcQJKGZBARxZLCZMQMWMvPsFoKkElYQJKDb+z0L5m7ksJkpAJSsK0MpmJVECihkSADURoN4TADURoB4UACURoB4UACURoF4UABURoF4UABURIOk4syQACrkliTDFzAlAM7vFRAioZFAArPxWEiGgmEEBkBcBAnNQj2qAtA5Qj2qAtA5QrwqArAgQmIN6VQNkdYB6VgMkdYBkYsqkAEhmm0Ked3xDSGwUE5CAErIJmXxT8ONKhjXAynglFgFFZB/F2CpQQlYhkXMKfKq87LAbUYkrAf3ILCSyTuHqk10NsPIeaAQIzEG9WwnKVYQE5qCeNgESRoDAHNTTJkDCCBCYg8ICZNsEhOeferwnFFoSCnk14yYgvADU4z2h0KIQmIN63AaGloA42MCgslCP28DQIhCYgzhUAkGFoV63gWFlIDAHsagEAkpDvV4JhBWCwBwE5iAWtWBAcajna8GQUhCYg8AcxKMZ4F8e6vlmQEgxCMxBYA4CcxCPdpB/gaj320HB5SAwB4E5CMxBYA4CcxCYgwL6Dj3SFbAK4tMbIjAHgTkIzEFgDgJzEJiDwBwE5iAwB4E5CMxBYA4CcxCYg8AcBOYgMAeBOQjMQWAOAnMQmIPAHATmIDAHgTkIzJGP/urE0ZOTerm8GEMDCy8fVHpVP3x0emqmvJguXfoeZJOA+rMHTpq/JjEJPLx2yYfk3z3wzJT16gQeWfuhAjJHgL7v2Snxxv79B0bWy7184umDjqsz3zzy8eHgF14c832kFbQCDS4cGFqJuSTgzMPfbb85MfH6x2S+5fG7y+KNE1u2rkFE6DOYxgSAoaXvXTlnBIzfL37+JvYd3RFuCo7/adut+g5EZqCJycl9y65/99zUAuN3eZcfODN6LOzl03d73Kzf6xejCk7seHBOCDh9l0uEHahuDSlJ3fvlqhctytCf/8QcEFALKD9QvSv47ed9CDr1OJLAeLt+JU2Aviv4G5/+QtDT2S/6PXkqiFZ5HA9MPgkCxsPWD+8NMgMP+z6p7lbMSJTkEyCg9kBYiPr9/s9mA9jbp5YR3+RDMxiPgEPh5vp0KVIhq8lYAZwqpUlAzVeHHXjE70E9sIzPKuUkQvJJEDAuY6rO+X2D2cC3Z5NoCxjJOxvaCROgy9nYb0X6xvWktmf8Q3oEnJP7SKe9g+khn+YFJINT5dQIeFYuWN3bUlQFXvIbvvr0rpudvaeqSlYSEyVKI+YTnneFAuZ33Dw0sGTDdgcDVdUqXFUFYxMwKytb4rdu4juO39oWcwzgks85bqpZL3+cS4uAw7IBdU9RcX7gi5r93xWOjvBRdEAHSCGs/Bc64HXTKRYfbf7QNrVuTiMheAzXJEFATZ6AWY97dQcB+dZ3v9CRABKCMUSUwohQ1X2D1q4cGtBnpo8cdut8/WD7EE/dO9VcseQVIhaq6RDwunipXWNWYgNDl3/smUddYY8FE7DE8Xu4RUA5fEyR9jouZox/M9MTe9xJHQsZZnVGCGm8Kr44+ik7u7ThngCL7wHn0KFjLFO1MTwwMDA0dNnI6DfcQ5EKFSrJBxWyp926znm56nOhQqg7fhe8cxB1UOSCXYNzQIAu2MDrhPIDV4kyH2LPnCXVEB+57YHamgwBNedF3lF7NaDdLFzWg7+Bj6xHHxa78EYx+TQIqDsvrm0zVxeuCSmi80tP+qhGdHwkfQJ0x2+tfReiJk6MBdszp4lIpvLrWzOnEpD3mAFaKlwdC5SAWtmzARxnlnSdX6MrFQnIeTzvE0iZDkzJ2Vo/mAwBSyJaE5IOeTLsrWKwEFLBs53gaGBraosMglp0aRDgxGJ4QJidbTdt2rDnqM24I0QcCcgNpk1AOSzAohAzNOilA/qeYMWSR+oEhMYflv9hr9G10weTIiCi+FCkBKZDhbAeUk2cM6sJ/VFfO9Z1BIT3NwcVktLNwetxZ/tavgvXcQmolcMI8GjfiY2H42X3VKMWe5lIFOSlQy50/K6XxLa3icULC0MYwIA2UBgYaH+sDTubJ/XdtwNPTYW0rhRQTpsAcl4840XA6tXBMawXBiv3345Twpz4+UgOhRRUQJOa/wuCWMLZUk1cGCO5yk5KAlInAF+NMJXpkvFH94pTRTGdeB5Lm4CccFUNXCrkDVcf8pw4g7YMsaCnLgEkfr/Tt6nLwFrhSqwonBMEUVAVRpkG02gHDIuXPxlVmX9ooC/gw8yL1woQmyYKbUqSD+rOYXXHA4pqQAFq/inEgzAOraVCwEr3DX3vqHtEPgQf9n1iTxYmMh+YjgTk22+d2TkaMgMQNGjigBZXAH4y5ddoS5CAQY+bEztu25OADiyPaQGEThVwqUKWIA2ftvqJnaPyKxJGvG/nP4l4eFmcuB1Opzf4Hp/7E7ukbYE4eGtjQ7xuAMbF1Vu0Jh0CLvB9MrHzNrk60TV4bmGFV89CHvW9rlaZyiaIvErYNf4rBE7sOHy9zGe8JEEFmNHLenl65uTEVOAIfYI7RtYHLJHQ9x24RaI747FaVrtFQQHqPlZEwLvTGhG6JLCJXd/ps5XGgZc8llpel/RRBiomAEoE5EKyum9ryLz08c+031t+BxLGvEJqY4LXhzw/s+U51Q1DsZtA7ZDfwQhVAuaFSWt913OKu23CFtCqI6jH4REaSvhYWID6Ll8t0L0HUZTWdcpgeSFFAuaFslv33Tg2/lycFdjSUBxYIMXobwml128LXPWBlJfJW7hoOFUC8u71YO0Qx3ptCEPgKewWskCfTHlmaPlNoUGe9irqad/9MrNJrRKP1K8k5RQ2hjYzqh6tHf2RpLZ4BKPPtV4vBQLozlAGjreLgHMWWG57QSTQ5wvpT47mQhmofyFkwMJnx9yBuBWCtnF4LmaHc1vDej2NmU/5rVzNpsBTt9wvrsdVhLYx3EAlMj1Ot7bWCctVbUECYDcFalP1fVvuUxpkFLM1ummu1gdo1z60RmV7VdVFSN61sLNkr0XV9+9QGGETsOxe1/LdVN3oXLA1UAhcuyC/70p0y0e8mgLWVNHErhseU593O//Wh4bn1I8QXbtrvawO6K6m0cY1rrFBsylgb/Q4880b1DKjjdz5pFIfMBFHSotGn1wvt2vIJQ8rbgI2eTQFjkVeQq7n34tOeJI6f3TnepldQ68Ij/J/Y7TYB9ubAlPRs7W31CFXWkv9pKDurPfEOnCDYTzopramgPMVYc2hBOpR1is0EMOVlonzR69/xmtWwLFrqCoQMM+sAa4Qg3/rRmF+99KgPUMzMzNvHHHVltW7v66Y8WaEiI3zRx/ymDL5jt/2EWtMxWUGz03hDcdl4DjxwNBl12zd6aqHT8m4NkjLm9yyrdvbclz12XHa1xxScW0xKQkT3OE12lJ3g9zPQU0IEnKnd+UudyPE8dkFDbDH9S8QOdvnDOZajeKJ3F+JDZH6gx31J5hzN0NbexaE/UOaTZTLDM46d19Kze/3ucbTjx/sqENFbaNLBo55Lit1rBBwmcFHlE3zKlFOdFUHMg0k51HSPcNV9lw3vczDGrRvpBqSSpFcIvDmwc661Mzd4S0Bb/htK/FfMCPZql/uMhUPdNin6ArvPQuv+k3bucygA5KTey4z0lyDnyIB9df3P3zvLZt9nmpCJ9feUyAsiBbS9hu+kF42faV4aa3BT6UlOH1y+uTMpKmnC/wCXS7kpvnDaQNF8+4yg+pfJd/ae9/AcYn95+4oIIedByW2JeY9CXBKgNhk7HPlX33duLgAHfXH/aTTFyQZzsmsLwHCzrgmAbqTANcH+nDcBQ4XuSLcj7QIGJTZGi7sjLMJ8IvG3wwquD+4Me4kC0WRAKVWt0CA64N5m8H8cNT1121jT+lIAHxpLigS4Dbj6l30eYMxJ1lIMpyw+NS3xaU8lum5S0JleEuseoHZgykRQBEdNITBywwqrZt2V6V75oKAql8ood8nJSIeZrBvOM766xMpEZBzXvi5PRP6fZoXEW0EeJhBlWWOgOaKQBx/S1ACBp1XPokI9aOnBLTXH+1mUHH32OXxdIBkAw6G+gpzubCSk4B2M+hwsyWFeWti6QDJBhyWWNgkrIIa8moeejiMuzluVeIaiFF0S0iyAYWBat1zwZeofrbIOAkQxga8a3JlF8vu/Xa70yFgUfjCJnEK1C73YHD90bYPQ3V4ty+WDlDEfZMeo/D13d464+k5ooVz7tVTysO76+L0Byiajw7smwrxOt2qNgTr8R0JV9zHS/F04PFUCNDE5km17TPNiguDcgXPEc42+TzUXqXqXy3PnQ6QdEhXKq+5FkLV7iv7qIzYhnJ9ntMeC+hR9bqpoANTqRCw1HX9vDAAV/tb15dc4mM9ni5LHMjwWimODnj7dI1NQN51rT/5CZtp/fu3HvQVmJwgO7NO3mo+h4v4LCyX1QGfdlrc7fNr3HfGb7nvhcmyPn346R1t5644x79F67H3OX+xCTAxSjqgYEPyCqm05ba+33cMLl/w23Rc36Vbrf0T9/l/59d23xRdB7xdnMQmYKlCjoTArv2G9Z0Tlw0Nnnz9cOCKwG9eqtAr7nNt6PtWKgT0DU5FE8q8+0V/wWmh/umHBiNLZzWdvcM3yocVu3SRNobO3l+OrAPuhZkJTY1dIR/0gqgvqhxoE1AP7EmFgD75nvp6ObcBye3+ctUDP5FPBfLw3vnsBdcoh3vYKoXdX8uiDoxRKlm6Rmb4PwxKS7/d0hm4gTMyAXS7ZDj3iikZJ0nuhVGKbmXWRewQkVIqqwqRVm5IbLgErnXtoZXZJh6gA8dSISB3R5S1O1IbLvObLikGbClQ1QHpHbmkloxrYZY3rvMIFCoCGwrax53ytUx1qcO6aBPlpJYKhe+bRJ+XpZgXUhEYXjScC//UPWstizYoQIrJXBRao9HnI/hJaSyhx6o1MTxruXWglNIqsY1hrSGfnWu5ID8BtKUh8NRa/eq/hM4X6yMNCpBqMnRnsBm4zk9Elvvv6dSarNr7PlVNoEdvVXJQgJTTye0MYuA6/73LV90UTtqKdf7OZhR1QHJXOqknlN/lqwXaxoC929oN3oZNu6Fl/LRb16i0uAJ14IUUd45u8n5w/lb7ACUvaDd42QHa6IyNtgx6TJdFqgfOpLhz9AavPSK0YWfY+rZrH2oLsexekc28cf5aII++cM0ryw0KaD4nXBgN0f6gGF45cFSwMksvWyvz2fTDBxwjYdrSte09zPG7fvEvSBYBpclHjfOKK+ovnJyZ1Gd+OlAY0oaWSHqw06644iNHZo5iWhugxd5vXbL9nzF3yEd/lRS7K00sCXOifkmUOiAqCMxBYA4CcxCYg8AcBOYgMAeBOQjMQWAOAnMQmIPAHATmIDAHgTkIzEFgDgJzEJiDwBwE5iAwB4E5CMxBYA4CcxCYg8AcBOYgMAeBOQjMQWAOAnMQmIPAHATmIDAHgTkIzEFgDgJzEJiDwBwE5iAwB4E5CMxBYA5KKqIz9yykpY/Zl/pTlw0sXGq5zfq51gAtuty8sVizYW60OmQEbrz8C03TvmS+dammvcV41fTmX9O086yo964cWLQ6sZNadW+sXbt27Qd1eZwyd/1ebV3WvwzH9c9ayW0zrh3by37TuP4n8/dv6bpeLQBvb7x0DsDvG69qJ43LKjDfGXXuuwq5CygNJUNjbZW5h+5Fy9Pkt//C/PviZ10Bt3vsaj/7AfPvDz4L5DYDP2pc/RhAQxZ0cR/x98yoa3+gfiahFyiRWPD1Zrn+spGtcx9sPrjHVeC6x67orc0f203XKbWG94c9wHnmRvQjzsCz77J+nLXT6AICZu1i1Rofbaf9pN7Mr8/hk8YOT0vngdrjwNsAGN+4PmZvof6lM/Q37F+HuoiA/wHwjiNn/g6A4SK0ahx08enJib8H8ENTUhfouj49Pgics9zcWCo4BZwFtLsm3zACfxbIbzZdwJwrA5YhqTn2fNY3A/To5KFB4M1kDi3Xlc2GB4aB+TO6bnw10nX9fwG807j/BIAvNoygQYD54GTDCDYJ0HX9GPAbhnEbBvp1Xf8P0+wdBHJN+/nbLSP4cwCf0XXdsBC/0zVGsHoMuLMAaFvMYxP3ALlvGw/+qAA4fY++1cu9+JTpf1N7wnRO/g5AfxzYDFzs4RToBWD+XxuuPDa7PHlHBSURyVmAGse7zC80HK+PARc3qsXcmLiL3UitzXiXrXtD5kGdhnf9BxvOgW2XE2dbpI0Byxs/bldymqdOQAlARTaS182iA9odVz26GdWynflNwJuuwG3ucQaB1wwGfq0h5w3N/6VRCeYsy7rI4RDFOLnOdK5w0ZJ7X5LNX6MgpZSO3DRwzPaft22b6WVfs5wizTeOZGm1e2peBCwG3lzxZMuxwFVGdfBTsz4wsADY1jw+qBX1/EQUAMmowBQw4LicbbmUN1zqOhqtx9scNAO40Dgw872rX3U639s2BjS9ceTGWhVhHdCUD5NKn4CSeIpcHehz+JduKrA+/f0PNGTCwDqzK2AQNM8okf7SZVdb1sHoC/yw7DhCaJ3VNDK5bUbdTQSURcGecZyqULAs3C+NvtCqqXZH4AAZlSWg//s7LKqubZzNs8COckWjTjADKZ/J3AkCyiIBglsz7Wvtr/+hZSR+/E7zb0Mk0HK40jeI8e4mQAFXe/iZyhntOgM/NC01fUl04aqN4WwyPR9VAory8chlUFv9b163LzxheRL6M/OPcY76Akef+UNOz2A+Xl+iloN87verJOCyy4PiYYMO5za/92Lzl9UUts6lyT94qOFO5f/My7cURE+0CwDL33x0+e9PUwUKYjNDcxw11zQPC+rjw8D3fMdxrjz6cgGoTdneNZ3d5twwTttRC8e6xwclEckaWwW+box5USuX9XLziA1t2ctA/X3+kaz6T/8DjJ7AmyZ1eZvb2dVRj1tPgYBB+9DcIx9dPWXU1NanbDTXm2Zv/jDwo3YR0F+5x/QD9+vNKrMdy5sVIdmH/dVeao44pkhARTKS4WbHRH8cL93YaP5ZKnHK6S32a4D+J20vz165bbJRbmOA1IeAeQVrWChnS8lp1D4umb1KJAJKkMdK4M1y04ff5kbzzzofYLfd9DM7unaF3kLO6f3Rp5lrVIRm4EHAHHZ8zhmzBEppqsB5xnGnxo/XGscGaWPAjxqCOjvmPEE1PwacbdMBg65GmWrH2o7ktLGpqfpjFofG2Iv82awBoCQiMbovW8tA7YPAeYWGg9f6+w2NeAiAw1Oq4Teu/VjYzcB/G3T9IOC0Ufuk3/XAWYOuF8uAMTCSMgFFyVieAM6ufvWN7VZb3xjK+a+rT77+lc2tXr2Bt3kOiq4Dar/76vTed7UdZuRxDKnRRPjUYzOHPqDgfD04nB5hHK0NjkGPxnyFPc5rznLYY4KbzfE+RzHPE15+e2uMcbf562fW3Ilh+eaLURsDiFIILAkhCcyzs7Wg0e4btZ+QNetj4o62aQ7xhEljWNkbq5o/WlF/BV3UGbrNMt+aOWw/7x+9Oz+GDrziflez3Sde7C+sZg/R+GF2noGLI51boUhARTaaPqMhC2h3W0V4f3Nu8F+FYMagf3vH7q2NEWRg/osB+Rxr/vpj0/ZdFBBYpRDk+0Rt2mH5+B2FgeWPNgdytT9/fmVBW/LY91zBbmpWmALed2jlgLZo62tBPjlt15u07cnF2sKtL6v5XS2p+hQFKsVIZ3l3H4ILQsEvqxzz0a0ILgP5PlEaEeh2+BeGwByEZKqB7kUlMgEl9A5KkVWgiKwjpAQE5iBwqAb6o0tABRlHWAEIHKxgKYYNKCLbCMs/gTkozHRk3AhUwsw5gTko1HZk2wgUw6w5gTkIPW0EQk0AfiUB6GkjEGoCICEBGdYBiaxT4NOe6A8FF4IkYsiuDsgcdotA9EJ/qBSHgP5MG4HwShBy1WBWdUAm34Re14FSAhJQQSYhlW0Ked6fYR0oytTkJCVBmRSBipQOE5iD0LM6IKUBCJeArOqAnAYgnICsioCcAOBXNgA9qgOSGgAJArKpA5IaABkVyKIIyAoA5G1AtkRAOrckEcYUpEyJQEV6QItkoitlTgSK0l1ZQi+KgLwAQM4GZE0E5AUAcgRkTAQUBACStUC2REBBACBJQKZEQEUAINsOyJIIqAgAZAmwRCALDIwoTWqRbLSlrChBRW04m2TjtRjtfhEoqs1qEhRFoJgJBZCfzyDpmC1Ou1wJKqrT2iQft0Vqd4tAUXVCi6AsAsXuVwCFdQ2kEHup65Wgoj6jSQrR95cEmrsPTeFU2exHKgk0JWuku8uvtLCHlJJoilZ3moFilCl9UkqiqQRdaQibcqm225XUEmlKVxcyMBJtZRspJlPqVgZGIq5pIcV0+ruUAbv8qtu9STUlW8K6ioGRyEs7STktm+JK19SGrZzYAioNUk+uJWRdwkBLFtXLD38HCjIJRkkxcTg+QwR/DxQhRUepO68GzhxE8XehRZAAlwHspJuN+BnRIhHgqgI6RUESudCiEeCuBDthC1zaF/EraBEJ8GgGzKUcJJe6FpWArqkEY0ogRU+0i3wMxdBALboEdE9rOM6noDgJ93eFEMTLhRZHArpCCGJ+BC0mAZ2mILYMarEJ6CQFCaiglgABHaoSk2l8ackQMNckJNfy1JIjIJsgMAeBOQjMQWAOAnMQmIPAHATmIDAHgTkIzEFgDgJzEJiDwBwE5iAwB4E5CMxBYA4CcxCYg8AcBOYgMAeBOQjMQWAOAnMQmIPAHATmIDAHgTkIzEFgDgJzEJiDwBwE5iAwx68IAHNQpzPQafw/m2a31KGU0jcAAAAASUVORK5CYII=';
const PRJ_ICON_192 = 'iVBORw0KGgoAAAANSUhEUgAAAMAAAADABAMAAACg8nE0AAAAMFBMVEXz37rk0q/JvJy7r5LUrzfKqT+vl0GLfUNsZDFPTik+QCA0OBkoLxgZIxYLGRAGFQ9kHyNrAAAIyElEQVR4nO1bXWwUxx3/7659F3NSOZug5KlaQoh5aXRG4kNtlJIUJ32pummqyM1LMQgJqkglIQlx4sNJSBooSWxVbYiaNNxTofko+xIp2AL8mA8K90bONb57a4GAD5uVON/tTTWz3zOzN/exthppfw9zu7M7/9/Mb2b+89+9HQnB8kJeZvsQEwgRSyRELJEQsURCxBIJ0RV+ydDExR1MhV6Rwla0QWgNKb2lTjZatQ9hJfgtIOqE1YmHwVCduATYfivmHYqpJgmw/fBeC0NIKU4fGBqkWrcPuMxgUwRay/LYmMJlxQSD7doHmOLMHYbAAGjXPoCOiwsItDb610VKZ0SiCQxIQQdIMU2gCbQOBMJgmkARGJ0IhJHSjYYEWkcCYaSoJgQJjA4FwqCaECRoYQVoAC2UoMMhxB1IVB90rhBQNuRou5jtZj8BM83bhREqURQKQdCKHLlCENRoJSM7IyKFIDDXVrIFWkRdAIFOWMEWGFGaNTgEUc0CytIKSqRFaldjCaJw1RxT8TOaEHL0nijojeI+ECKWSIhYIiFiidp7IYUmzxXne/vW70kHsq9/WCytW/+U2jGBefQ8AMzPXzm717+OFkbLAHNzl97yGD6fcA+l3vv6qAqFdXL9pfMO0/FpL7uK7QPAd69wa4puXpgcmm6K4FTe4zrqZf/Vsg9wzas2BfNIqQmCpRO+k5prrOqtR5NhBGC+2wRB8En8jHNw3cfK1tNBoSwkQLnAac2puK9dKHxxrU8ICZaoOpy3f3GtpZ9//Dw+vhRKABeEw/QGSTfvGLjxyTl89G+7apggcQAen9Wde7ioCQlO42TjHwB6R36ApTBtApzsAIDdun3i4lgGzxo0+wGug1lSBRLhu+TD5HAPsWwNWvJyMm0X4Lyp7O3b8mdyQE8FhgB3Qbc1IxO4amARSM61cCQzvHu4BIp9vN0rQbIu2loRNhZaUwTgk+ARr4SEpb0GAJ/5KkBhoGmCqv9i2TrG7TcnoIqnyXpoHswoSpfx7LK86F2+Wf0EHlKT+//oSsdinpQXtYCMsvc9f+dgDU6qxL0qIQ9D080TmAc/ovMT5MI/cdLPt4+aI/gVSesn9xFbHiRXF/lZ4OJqiScf0wfOCJmdnXrsCf+FXztecBtnzUTzN//1KSmuiggSquOMZ69ceCHNXuh6jSrxgv+kG4TD1BMAfb3P5/kL1rF8EBrhZ2KCfl+tv/MYlrLWrxIyRu2r+8UEynO+k9qofVB/xZ5wNXYE+7CVyeHM5G3EQ9i4aq9eXzl2kX/JprH2tWYIpJce9Z19SK/mBYAqM0ssbHiPzeP5Inlkt9cPS6QXZohA9xGuHNRODr3Nuu67h95rLvACgKGTjwZX+I9wsvY4MfAZzMGNM08zhcpPthC+d4383aE4h5uBe0B6Ud5J2lTWAy772ORx0mu1bAsEAGtH/pJxl3GyMN+Tsf4nq4/ngy5bun+EjN2C3toDyANHCQNewohfehIgQQx9ifUPuASJRDPog9YIQH7TISCRAHbSB5wcsgDR63E1Lya4OXn04G+cE7Lqo5JFoHhOG5ejJvRzYXOEdnZ4RfFIVVylMuGw7pSHx6wr9LK8lqQFcQvSXijkCY3ADSU221c20BUlLTJ1IUEmEDyVHE431Oje7osg/NjlxYUNCVQn/vETSKR2VhbpZrBmBKvRNSHBGv9tJtZKToOU9ggSaX6YbmlUmxYRkM4z7eIzzh2qp+8Zywl9UeJrpIsIutJe8eohh5II9wlOCrZbNd/mazQjIrCCB3Pv34o3//E7Utn7nRjy2svFG+8/49xYGOdrVBIt+rtII81Tp5yM7a7j+eYb/41frKPir11Yf5R7tXELmLBA0fwT2AfyzOPH3dxnKIagi6pXP06kwKiU09z13Zoi1bLI2e0JXn+W/GwJcA7j9AGmJMmu50QECXKfg62WON2+TOX1x1U3xmTH0UURAQz5PPGG15lMeW9aecPzGT50ZziTmUMgH3Hjls1umCC/ZTPIQxrAPbuCotkY5jg899sWQ/M9bXx9tliU1vVt8Ue/6OOLc7d61z9FiNCRfZwIwoPPGrJxeweKELdda/FLQSFiiYSIJRIilkiIWCIhYok6kaiySTlE0iwsSpL8E5xKXbC0SRmDgR/CkjSxbjssrgJ4o3dj+Av/BmtyBkAu4lQ6vYDDgyJOFfQqTqaTaFFBag9a6EGLAPCjNtbkSj57uZ67kx8trP49JNFVpEMSoRrkspfN3NZK/p0kQAXf+E7yyv6ZNlqwoCC09dItBaHcXQtJhNJjOEUIxpE6VlcfVseQmh5f6EHqT9HiaGgLwgnyPTid7kFoUVlIov/CCYsgo7yLEJpQpCJS9z+40GPCifbCljy5lLceiCvSvYoGFUlKwZ/MA1mA3WZSBVhTwM9uDf+5k8M+gqQhHbNDuYcOozd16CFvz1atChk+3sdQ4S1QySsJ1Xq4TP4H3QLcyQZIo5dXT4Ci4uBX/m0OZOthV9gCBpvqANvyjywBnO0GuNd6LQ6wJJc37nQfMobHQVFLcDvbBkGicujbr/SEmZ3ZiQP/4TtWRbtX/+K67ga+/Qhg55G57LHwJrgdv4MeRhkAZd6eaElUgTE80WQ80eA0QuoYQup4XbUm2sP0IPolM0zZcXpnoO8QTuVRhAdoZpVFUBmQfowcAjTRg9Dh3v75sFHaiKAD3PZsBb51hKigeYfycnyBBT5jK7mi6RF+0KrzCJYHsnco8kbNw/9Z5opGFXpEnWCEf+u4zF+OpyIxD0FDgRZEo5EReDNIbw+IgEALnMmNN1i0AeoL/RX9chwimWtacKzQ2wM61shotD0AN2GwQ/saNdhpV8Hu1GkNzDYbmqDDgWQws5VxdnonIhnsPiGGINXJbNNYd8P7gKmV/ZLCnWac9UBvl2GQN1M5BCm9jV2TQMpM/Z/saoRl35cJbfXCFDc3ZNFvfd9kaqrFzbfLvrs3KsiRWQpBTCBELJEQsURCxBIJ8f2X6H+x3GD4AZD6gAAAAABJRU5ErkJggg==';
const PRJ_ICON_180 = 'iVBORw0KGgoAAAANSUhEUgAAALQAAAC0BAMAAADP4xsBAAAAMFBMVEXz37rn1bHQwqG6r5HUrzfQrDbDpkatlkOKejduZCtRUC1CQyIvNRwZJBYLGRAGFQ9/EyfjAAAIM0lEQVR4nO2bXWwUVRTH/zPborSiWwpqjMal1JJgjCtaNH6EYiyY+OAIxo8XA2gAExM/+AgIMUQkIPixvoio2L4YUIFODA/YiuyDMVrBVn0QxaarL8qHyyIuge5urzl3vu/M7Gx3Z0lK9jzM3rk785sz5557zt3ZMxJDtUSuGhk1tCA1gwhSM4ggNYNcEgap8/siq5SK6PPpl1iFYH+4N7oTY5NGtUR0VvE7Gr569JWEzipjARvwvlLQnf4j4ydZxUMZOQwyGlWPgXehs2WQNXYQOquUQ+bszgC0gsZyyKDTlKLo7Bh9wyZ9okkEtIJyyYAqqO1EZ8s1B0mjoLYcmtIQ1ZZDUxqi2nJ4SkNQ22mQxorIwul2dLZCpQE164NWKgQLDDlEe8AJkMO0BxwWkcO1B2wUOUx7wIGw0K54W55kPbVWUbmoF3lhpoRgajK2Mr6Xk3KYE8Y5aca5QaqIVkLxPdi8b5wbJHyRq8DUpYYWpGaQS/bJwj97hlJoae6M2zvZZ0eG5Vnz4hWhf1uXAXAEBx9fbHWObjlEP4W+WtNh9Iw8ZLSkppam9rkloE9wMoDCriZrlXWAyEDh9XjUdQZLp/HlDysCbV3YppMBtsNs5rvEhoj/oisQ/d2g1c53G61+8yJ+v4XZp5kANOux7/UaDas3Z7u0Q/JqADrnODOX1D4L1Nv2/nbyD73LLXsC0L87dw00+cGqaa00VAN+6HyAhxyizZRnpl95+AOy3WGtl57H1MWAKQDS9sPXkS+eTn+/k66f7CiKTlHf5hgw78bndHV1tETfRDO87ZSmppYhur3BjmIGYWTU+TFqzqADC9awE5JltE9RJO7UgosI6FHa6JOZ0IzuQtM4n9LMSW2X8JsfKDk83WFpQkcxFTjmd0bEuC9/tESblK2toSM0u3tReBvA/V5oKepGC8Mo0aZvEW9PsCaeHE+Sk5+jizrHynWyv9ZxClBvus56hDY7SOk6z7A6mglEgzvHgZfF2dxKm1O0me2pMHfS24qj5/Lt96u3OeH1hq51L3qi/6FNtDi6Vftgvavf0EeTi2RkhceinvbYaXNav9lYH9fVZV8cWWrLHM3axzW2xGMIG07302SMdBRHS4ufN5qnNg8vMdr59fwj8ppw+KZN/ijXBJhh3THbbQTQ0ddT1mT1k0eD0BGbYmyr3vhOvwYz045b6hcFoTHDlj9zGqrwltHR7x2eyJJLxR6PiPDgJssmn2lKmzEtl8SFtXu9yE8EP78GMHv3QhOVMvPlXfzcjzB0+L0nRbtI7WvNES+KRmT5dh3Okka+rN/4DHWcxCBwSkzeuMm9wvELqq3L351rJjSeLx/TZmS+e9AIByTret+j8MI+8cjzvvH6pjU8JKV1fN0iyLyjd9Ax76Tpz/Js5I5oRVKBvCyqxx2y91QjMp0kg5la80xP2+PJIHS6b8eWDXqbT1ym58tZpLlizymmTODH7QxCb9+65+ARY0e/bT4FuZ58IGkx4TxpAb+bVAA6ai0QTOFzJGoPrYI7tPGzgv7yiZETGK7lcjFtICEJIU4LeX0loJlxfRoZyZGKtRRTbx9FkqfN2VUEPd2a3Rih4ZMd6DquX0GETOD5PGClGuFMvgpn22jbTOmcUhr/+gR3scJ6EcJd58vi6Do+XLs+HGa/b04aqZTuP0c65fnVgONdXqF6JFV8saBwhT9ZOu/ZQ+Y+OQTb8VW6f60xncV5Xe9lEXE2LhTuImak4vzmx9eZwMJWgcI1OlgcPcGZsdt5n3vBlPHSKJcpipYd64zIYtetaKuneV4aCbPGFZ7utK8mZmse3GaLdMtW0iVdebDDbRF32l1lmWTqq/pBVt98hZYiV7sWOk8bUbEIGldvMnRsf9fsW6mz5q8AnuiQXnKdVe+2iPmPdKf1H2Zhz0A6I89q5RFNl1N7h1JSSzvvKrzFQ7SPmCAvdGVigsbnoxa5hnZKzSCC1AwiSM0gl7ZBRjdOvhf4tWWKin8lqTmBJkmSUsdbpqj/1QG3dUxL4J0O+t73kSKYLg88bLQ0+YkedxZiQISdATCRUfIbfgGYmI92jUgDsetZYg593+A8zwL5av3UzGOxDef+2Hu0oKKB/TwC9DB2Y/e+Xy5EXnjl78vi+AvAuT/3fn5+rPV8LNXVuvGKoYkLEE/cD7RpKVTCwCMFLNnyURswKQmkL1+Qu2usBslhmDHWfSVj3VedaWA/R8ggEbZBupexESnaw2KJOYk56iTBGqUYhEl84dQERBnOSbdcq3UvZ1/fh/pbzyrA7f1AZnIZHiLRM07gNJChXwWR/WTrPK75NvpNBomJNLDngejpUtCOWhdARhL71XgOSMTRcFS7EC0Jvx0dRJRf7fkEYnnk73ECbX+aGyb67wGnyeIzT8ZuPSvtPIqeMw1sww0s2kNW3ncCA2xwEmOxgR8x56y873PZeZ7F8UX/BEiGXzewP/kwYl+c9nX0BXC/vs4P7evXN78q363IB6Y1f0h71xX4IxBp97TJ+u8Z/htPPhCb/rEfwSpwDGnR12lixnvkU0MpxrH53kUyiFKtQrDQyiG8K+MqFp/KuJAKZrzQtrqissVeZSLUTlYovrWTavUKwRortoij6kYsga1IipTAqhWq7SxGFWons5WQhQpap0HUitQWKmjFEths+WSx7FeIfGoFaotlvwK6cYzvQdikUwxwYrxWyzVJ1jXl5OBy+JLEo/zelWUax/4Gh/7OgtjnTmB9ZbA934a4uO9woHpvnqCK78ugmm/5oIrvJoUh4305GbrI4SMNqaEFqRlEkJpBBKmiQf4HTiwzPmFeebQAAAAASUVORK5CYII=';

const PRJ_MANIFEST = JSON.stringify({
    name: 'S&R CoreSync',
    short_name: 'CoreSync',
    description: 'مساحة عمل S&R CoreSync: العملاء، الخطط، الأسعار، الفريق.',
    lang: 'ar',
    dir: 'rtl',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#06150f',
    theme_color: '#06150f',
    icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
});

function prjImage(base64Png) {
    const raw = atob(base64Png);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return new Response(bytes, {
        status: 200,
        headers: {
            'Content-Type': 'image/png',
            'Content-Length': String(bytes.length),
            'Cache-Control': 'public, max-age=604800, immutable'
        }
    });
}

function prjPwaResponse(path) {
    if (path === '/manifest.webmanifest') {
        return new Response(PRJ_MANIFEST, {
            status: 200,
            headers: {
                'Content-Type': 'application/manifest+json; charset=utf-8',
                'Cache-Control': 'public, max-age=3600'
            }
        });
    }
    if (path === '/icon-512.png') return prjImage(PRJ_ICON_512);
    if (path === '/icon-192.png' || path === '/favicon.ico') return prjImage(PRJ_ICON_192);
    if (path === '/apple-touch-icon.png' || path === '/apple-touch-icon-precomposed.png') {
        return prjImage(PRJ_ICON_180);
    }
    return null;
}

async function handleStaffAppRoute(request, env, path, url, cors) {
    if (request.method === 'GET') {
        const asset = prjPwaResponse(path);
        if (asset) return asset;
    }
    const consolePages = ['/', '/dashboard', '/login', '/logout', '/clients', '/new', '/team', '/book', '/me',
        '/security', '/activity'];
    const isConsole = consolePages.indexOf(path) !== -1 || path.indexOf('/clients/') === 0;
    const isPage = path === '/app' || path.indexOf('/app/') === 0;
    const isApi = path === '/api/app' || path.indexOf('/api/app/') === 0;
    if (!isConsole && !isPage && !isApi) return null;
    if (!env || !env.DB) {
        return prjJson({ status: 'error', error: 'no-d1-binding' }, 503, cors);
    }

    if (path === '/app/login' || path === '/login') {
        const staff = await prjStaffSession(request, env);
        if (staff) return Response.redirect(new URL('/app', request.url).toString(), 302);
        let firstRun = false;
        try {
            const row = await prjDbFirst(env, 'SELECT COUNT(*) AS n FROM staff_accounts');
            firstRun = Number(row && row.n) === 0;
        } catch (error) { firstRun = false; }
        return prjHtml(prjLoginPage(firstRun), 200);
    }

    if (path === '/api/app/login') return prjStaffLogin(request, env, cors);
    if (path === '/api/app/login/totp') return prjStaffLoginTotp(request, env, cors);

    if (path === '/app/logout' || path === '/api/app/logout' || path === '/logout') {
        const staff = await prjStaffSession(request, env);
        if (staff) {
            await prjDbRun(env, 'UPDATE sessions SET revoked_at = ? WHERE session_hash = ?',
                [new Date().toISOString(), staff.sessionHash]);
        }
        if (staff) await prjEvent(env, staff, 'logout');
        if (isApi) {
            return prjJson({ status: 'ok' }, 200,
                Object.assign({}, cors, { 'Set-Cookie': prjClearStaffCookie() }));
        }
        return new Response(null, {
            status: 302,
            headers: { 'Location': '/app/login', 'Set-Cookie': prjClearStaffCookie(), 'Cache-Control': 'no-store' }
        });
    }

    if (path.indexOf('/app/invite/') === 0) {
        const token = path.slice('/app/invite/'.length);
        if (!/^[a-f0-9]{32,64}$/.test(token)) return prjHtml(prjStaffShell('دعوة', '<div class="card">رابط غير صالح.</div>', null), 404);
        const hash = await prjSha256Hex(token);
        const invite = await prjDbFirst(env,
            'SELECT * FROM staff_invites WHERE token_hash = ? LIMIT 1', [hash]);
        if (!invite || invite.accepted_at) {
            return prjHtml(prjStaffShell('دعوة', '<div class="card">هذه الدعوة غير صالحة أو استُخدمت.</div>', null), 404);
        }
        if (Date.parse(invite.expires_at) <= Date.now()) {
            return prjHtml(prjStaffShell('دعوة', '<div class="card">انتهت صلاحية الدعوة — اطلب دعوة جديدة.</div>', null), 410);
        }
        return prjHtml(prjInvitePage(invite, token), 200);
    }
    if (path === '/api/app/invite/accept') return prjStaffInviteAccept(request, env, cors);

    const staff = await prjStaffSession(request, env);
    if (!staff) {
        if (isApi) return prjJson({ status: 'error', error: 'unauthorized' }, 401, cors);
        // The console's door is /login: short, memorable, and the same from any
        // page he lands on.
        return Response.redirect(new URL('/login', request.url).toString(), 302);
    }

    if (path === '/' || path === '/dashboard' || path === '/app') {
        const wide = prjRoleAllows(staff.role, 'team');
        const scopeSql = wide ? ''
            : ' AND EXISTS (SELECT 1 FROM project_memberships m WHERE m.project_id = p.project_id '
                + 'AND m.principal_subject = ? AND m.revoked_at IS NULL)';
        const scopeArgs = wide ? [] : [staff.email];
        const clients = await prjDbFirst(env,
            "SELECT COUNT(*) AS n FROM projects p WHERE p.client_name IS NOT NULL "
            + "AND p.client_name <> '' AND p.archived_at IS NULL" + scopeSql, scopeArgs);
        const drafts = await prjDbFirst(env,
            'SELECT COUNT(*) AS n FROM proforma_drafts WHERE project_id IN '
            + '(SELECT p.project_id FROM projects p WHERE 1 = 1' + scopeSql + ')', scopeArgs);
        const value = await prjDbFirst(env,
            "SELECT SUM(total_cents) AS n FROM proforma_drafts WHERE status IN ('approved', 'sent') "
            + 'AND project_id IN (SELECT p.project_id FROM projects p WHERE 1 = 1' + scopeSql + ')', scopeArgs);
        const team = await prjDbFirst(env,
            'SELECT COUNT(*) AS n FROM staff_accounts WHERE disabled_at IS NULL');
        const recent = await prjDbAll(env,
            'SELECT p.project_id, p.client_name, p.updated_at, '
            + '(SELECT d.total_cents FROM proforma_drafts d WHERE d.project_id = p.project_id '
            + 'ORDER BY d.created_at DESC LIMIT 1) AS total_cents, '
            + '(SELECT d.status FROM proforma_drafts d WHERE d.project_id = p.project_id '
            + 'ORDER BY d.created_at DESC LIMIT 1) AS draft_status '
            + "FROM projects p WHERE p.client_name IS NOT NULL AND p.client_name <> '' "
            + 'AND p.archived_at IS NULL' + scopeSql + ' ORDER BY p.updated_at DESC LIMIT 8', scopeArgs);
        return prjHtml(prjConsoleHome(staff, {
            clients: clients && clients.n,
            drafts: drafts && drafts.n,
            approvedCents: value && value.n,
            team: team && team.n
        }, recent), 200);
    }

    if (path === '/clients') {
        const wide = prjRoleAllows(staff.role, 'team');
        const scopeSql = wide ? ''
            : ' AND EXISTS (SELECT 1 FROM project_memberships m WHERE m.project_id = p.project_id '
                + 'AND m.principal_subject = ? AND m.revoked_at IS NULL)';
        const scopeArgs = wide ? [] : [staff.email];
        const rows = await prjDbAll(env,
            'SELECT p.project_id, p.client_name, p.updated_at, p.archived_at, p.deleted_at, '
            + '(SELECT COUNT(*) FROM project_files f WHERE f.project_id = p.project_id) AS files, '
            + '(SELECT d.total_cents FROM proforma_drafts d WHERE d.project_id = p.project_id '
            + 'ORDER BY d.created_at DESC LIMIT 1) AS total_cents, '
            + '(SELECT d.status FROM proforma_drafts d WHERE d.project_id = p.project_id '
            + 'ORDER BY d.created_at DESC LIMIT 1) AS draft_status '
            + "FROM projects p WHERE p.client_name IS NOT NULL AND p.client_name <> ''" + scopeSql
            + ' ORDER BY p.deleted_at IS NOT NULL, p.archived_at IS NOT NULL, p.updated_at DESC LIMIT 300', scopeArgs);
        return prjHtml(prjConsoleClients(staff, rows), 200);
    }

    if (path.indexOf('/clients/') === 0) {
        const projectId = path.slice('/clients/'.length).replace(/\/$/, '');
        if (!/^prj_[a-z0-9]{4,40}$/.test(projectId)) {
            return prjHtml(prjConsoleShell(staff, 'clients', 'ملف غير موجود',
                '<div class="card empty">هذا الرابط لا يشير إلى ملف.</div>', ''), 404);
        }
        const project = await prjDbFirst(env,
            'SELECT project_id, client_name, status, created_at, updated_at, archived_at, deleted_at '
            + 'FROM projects WHERE project_id = ? LIMIT 1', [projectId]);
        if (!project) {
            return prjHtml(prjConsoleShell(staff, 'clients', 'ملف غير موجود',
                '<div class="card empty">لم أجد هذا الملف.</div>', ''), 404);
        }
        const files = await prjDbAll(env,
            'SELECT original_name, byte_size, created_at FROM project_files '
            + 'WHERE project_id = ? ORDER BY created_at DESC LIMIT 50', [projectId]);
        const draft = await prjDbFirst(env,
            'SELECT draft_id, status, subtotal_cents, vat_cents, total_cents, items_json, created_at '
            + 'FROM proforma_drafts WHERE project_id = ? ORDER BY created_at DESC LIMIT 1', [projectId]);
        const others = await prjDbAll(env,
            "SELECT project_id, client_name FROM projects WHERE client_name IS NOT NULL AND client_name <> '' "
            + 'AND archived_at IS NULL AND deleted_at IS NULL ORDER BY client_name COLLATE NOCASE ASC LIMIT 200');
        const drafts = await prjDbAll(env,
            'SELECT draft_id, status, total_cents, created_at FROM proforma_drafts '
            + 'WHERE project_id = ? ORDER BY created_at DESC LIMIT 50', [projectId]);
        return prjHtml(prjConsoleClient(staff, project, files, draft, others, drafts), 200);
    }

    if (path === '/book') {
        const items = await prjDbAll(env,
            'SELECT code, label_ar, label_en, service_key, unit, amount_cents FROM price_items '
            + 'WHERE active = 1 ORDER BY service_key, sort_order');
        return prjHtml(prjConsoleBook(staff, items), 200);
    }

    if (path === '/me') {
        return prjHtml(prjConsoleMe(staff), 200);
    }

    if (path === '/new' || path === '/app/drop') {
        const prefill = (url && url.searchParams.get('client')) || '';
        const html = PRJ_DROP_HTML
            .replace(/\/api\/admin\//g, '/api/app/')
            .replace('<!--nav-->', prjConsoleNavHtml(staff, 'new'))
            .replace('<!--who-->', prjStaffWhoBar(staff))
            .replace('</body>', '<script>(function(){var c=' + JSON.stringify(prefill)
                + ';if(c){var f=document.getElementById("client");if(f)f.value=c;}})();</script></body>');
        return prjHtml(html, 200);
    }

    if (path === '/app/team' || path === '/team') {
        if (!prjRoleAllows(staff.role, 'team')) {
            return prjHtml(prjStaffShell('الفريق', '<div class="card">إدارة الفريق للمالك.</div>', staff), 403);
        }
        const accounts = await prjDbAll(env,
            'SELECT account_id, email, name, role, disabled_at, last_login_at FROM staff_accounts '
            + 'ORDER BY created_at ASC');
        const invites = await prjDbAll(env,
            'SELECT name, email, role, expires_at FROM staff_invites '
            + 'WHERE accepted_at IS NULL AND expires_at > ? ORDER BY created_at DESC LIMIT 20',
            [new Date().toISOString()]);
        return prjHtml(prjTeamPage(staff, accounts, invites), 200);
    }

if (path === '/security') {
        const account = await prjStaffByEmail(env, staff.email);
        const rows = await prjDbAll(env,
            'SELECT s.session_hash, s.created_at, s.expires_at FROM sessions s '
            + 'JOIN principals p ON p.principal_id = s.principal_id '
            + "WHERE p.issuer = 'cf-access' AND p.subject = ? AND s.revoked_at IS NULL "
            + 'AND s.expires_at > ? ORDER BY s.created_at DESC LIMIT 20',
            [staff.email, new Date().toISOString()]);
        return prjHtml(prjConsoleSecurity(staff, account, rows), 200);
    }

    if (path === '/activity') {
        const rows = await prjDbAll(env,
            'SELECT actor_email, actor_role, action, target, detail, created_at FROM staff_events '
            + 'ORDER BY created_at DESC LIMIT 200');
        return prjHtml(prjConsoleActivity(staff, rows), 200);
    }

if (path === '/api/app/clients/merge' && request.method === 'POST') {
        if (!prjRoleAllows(staff.role, 'money')) {
            return prjJson({ status: 'error', error: 'forbidden', detail: 'الدمج للمالك أو المدير.' }, 403, cors);
        }
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const fromId = prjClampText(body.payload.fromId, 40);
        const toId = prjClampText(body.payload.toId, 40);
        const requestId = prjClampText(body.payload.requestId, 120) || null;
        if (!fromId || !toId || fromId === toId) {
            return prjJson({ status: 'error', error: 'invalid-choice' }, 422, cors);
        }

        const findPrior = async () => requestId
            ? await prjDbFirst(env, 'SELECT * FROM project_merges WHERE request_id = ?', [requestId])
            : null;
        if (requestId) {
            const prior = await findPrior();
            if (prior) {
                if (prior.from_id !== fromId || prior.to_id !== toId) {
                    return prjJson({ status: 'error', error: 'idempotency-conflict' },
                        409, cors);
                }
                let result = {};
                try { result = JSON.parse(prior.result_json || '{}'); } catch (error) { result = {}; }
                return prjJson({
                    status: 'ok', projectId: prior.to_id,
                    name: result.name || prior.to_id, mergeId: prior.merge_id,
                    idempotent: true
                }, 200, cors);
            }
        }

        const from = await prjDbFirst(env,
            'SELECT project_id, client_name, deleted_at, archived_at FROM projects WHERE project_id = ?',
            [fromId]);
        const to = await prjDbFirst(env,
            'SELECT project_id, client_name, deleted_at, archived_at FROM projects WHERE project_id = ?',
            [toId]);
        if (!from || !to) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (from.deleted_at || to.deleted_at) {
            return prjJson({ status: 'error', error: 'deleted', detail: 'الملف محذوف/مؤرشف بالحذف الناعم.' }, 409, cors);
        }

        const countFrom = async (table) => {
            const row = await prjDbFirst(env,
                `SELECT COUNT(*) AS n FROM ${table} WHERE project_id = ?`, [from.project_id]);
            return Number(row && row.n) || 0;
        };
        const counts = {
            files: await countFrom('project_files'),
            drafts: await countFrom('proforma_drafts'),
            shares: await countFrom('proforma_shares'),
            sessions: await countFrom('project_sessions'),
            consents: await countFrom('project_consents'),
            accessEvents: await countFrom('project_access_events'),
            transcripts: await countFrom('transcript_jobs'),
            memberships: await countFrom('project_memberships')
        };

        const now = new Date().toISOString();
        const mergeId = 'mg_' + prjRandomHex(12);
        const result = {
            status: 'ok', projectId: to.project_id, name: to.client_name,
            mergeId, fromId: from.project_id, toId: to.project_id, counts
        };
        const statements = [
            prjStatement(env,
                'INSERT INTO project_merges (merge_id, request_id, from_id, to_id, actor_email, actor_role, created_at, counts_json, result_json) '
                + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [mergeId, requestId, from.project_id, to.project_id, staff.email, staff.role,
                    now, JSON.stringify(counts), JSON.stringify(result)]),
            ...['project_files', 'proforma_drafts', 'proforma_shares', 'project_sessions',
                'project_consents', 'project_access_events', 'transcript_jobs'].map((table) =>
                    prjStatement(env,
                        `UPDATE ${table} SET project_id = ? WHERE project_id = ?`,
                        [to.project_id, from.project_id])),
            prjStatement(env, 'DELETE FROM project_memberships WHERE project_id = ?',
                [from.project_id]),
            prjStatement(env,
                'UPDATE projects SET deleted_at = ?, delete_reason = ?, deleted_by = ?, updated_at = ? '
                + 'WHERE project_id = ? AND deleted_at IS NULL',
                [now, 'merged into ' + (to.client_name || ''), staff.email, now, from.project_id]),
            prjStatement(env, 'UPDATE projects SET updated_at = ? WHERE project_id = ?',
                [now, to.project_id]),
            prjStatement(env,
                'INSERT INTO staff_events (event_id, actor_email, actor_role, action, target, detail, created_at) '
                + 'VALUES (?, ?, ?, ?, ?, ?, ?)',
                ['evt_' + prjRandomHex(8), staff.email, staff.role, 'merge', to.project_id,
                    (from.client_name || '') + ' → ' + (to.client_name || ''), now])
        ];
        const batch = await prjDbBatch(env, statements);
        if (!batch.ok) {
            if (requestId) {
                const prior = await findPrior();
                if (prior && prior.from_id === fromId && prior.to_id === toId) {
                    let result = {};
                    try { result = JSON.parse(prior.result_json || '{}'); } catch (error) { result = {}; }
                    return prjJson({
                        status: 'ok', projectId: prior.to_id, name: result.name || prior.to_id,
                        mergeId: prior.merge_id, idempotent: true
                    }, 200, cors);
                }
            }
            return prjJson({ status: 'error', error: 'merge-failed',
                detail: 'تعذر تنفيذ الدمج كوحدة واحدة.' }, 500, cors);
        }
        return prjJson(result, 200, cors);
    }

    if (path === '/api/app/clients/delete' && request.method === 'POST') {
        if (!prjRoleAllows(staff.role, 'money')) {
            return prjJson({ status: 'error', error: 'forbidden', detail: 'الحذف للمالك أو المدير.' }, 403, cors);
        }
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const projectId = prjClampText(body.payload.projectId, 40);
        if (!projectId) return prjJson({ status: 'error', error: 'invalid-project' }, 422, cors);
        if (String(body.payload.confirm || '') !== 'DELETE') {
            return prjJson({ status: 'error', error: 'confirm-required',
                detail: 'اكتب كلمة DELETE للتأكيد.' }, 409, cors);
        }
        const project = await prjDbFirst(env,
            'SELECT project_id, client_name, deleted_at FROM projects WHERE project_id = ?',
            [projectId]);
        if (!project) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (project.deleted_at) {
            return prjJson({ status: 'error', error: 'already-deleted' },
                409, cors);
        }
        const now = new Date().toISOString();
        const reason = prjClampText(body.payload.reason, 300) || null;
        const batch = await prjDbBatch(env, [
            prjStatement(env,
                'UPDATE projects SET deleted_at = ?, delete_reason = ?, deleted_by = ?, updated_at = ? '
                + 'WHERE project_id = ? AND deleted_at IS NULL',
                [now, reason, staff.email, now, projectId]),
            prjStatement(env,
                'INSERT INTO staff_events (event_id, actor_email, actor_role, action, target, detail, created_at) '
                + 'VALUES (?, ?, ?, ?, ?, ?, ?)',
                ['evt_' + prjRandomHex(8), staff.email, staff.role, 'delete', projectId,
                    (project.client_name || '') + (reason ? ' — ' + reason : ''), now])
        ]);
        if (!batch.ok) {
            return prjJson({ status: 'error', error: 'delete-failed',
                detail: 'تعذر تنفيذ الحذف الناعم.' }, 500, cors);
        }
        if (prjChanges(batch.results[0]) !== 1) {
            return prjJson({ status: 'error', error: 'already-deleted' }, 409, cors);
        }
        return prjJson({ status: 'ok', deleted: projectId, deleted_at: now }, 200, cors);
    }

    if (path === '/api/app/clients/restore' && request.method === 'POST') {
        if (!prjRoleAllows(staff.role, 'money')) {
            return prjJson({ status: 'error', error: 'forbidden', detail: 'الاستعادة للمالك أو المدير.' }, 403, cors);
        }
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const projectId = prjClampText(body.payload.projectId, 40);
        if (!projectId) return prjJson({ status: 'error', error: 'invalid-project' }, 422, cors);
        const project = await prjDbFirst(env,
            'SELECT project_id, client_name, deleted_at FROM projects WHERE project_id = ?',
            [projectId]);
        if (!project) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (!project.deleted_at) {
            return prjJson({ status: 'error', error: 'not-deleted' }, 409, cors);
        }
        const now = new Date().toISOString();
        const batch = await prjDbBatch(env, [
            prjStatement(env,
                'UPDATE projects SET deleted_at = NULL, delete_reason = NULL, deleted_by = NULL, updated_at = ? '
                + 'WHERE project_id = ? AND deleted_at IS NOT NULL',
                [now, projectId]),
            prjStatement(env,
                'INSERT INTO staff_events (event_id, actor_email, actor_role, action, target, detail, created_at) '
                + 'VALUES (?, ?, ?, ?, ?, ?, ?)',
                ['evt_' + prjRandomHex(8), staff.email, staff.role, 'restore', projectId,
                    project.client_name || '', now])
        ]);
        if (!batch.ok) {
            return prjJson({ status: 'error', error: 'restore-failed',
                detail: 'تعذر استعادة الملف.' }, 500, cors);
        }
        if (prjChanges(batch.results[0]) !== 1) {
            return prjJson({ status: 'error', error: 'not-deleted' }, 409, cors);
        }
        return prjJson({ status: 'ok', restored: projectId, restored_at: now }, 200, cors);
    }

    if (path === '/api/app/plans/delete' && request.method === 'POST') {
        if (!prjRoleAllows(staff.role, 'money')) {
            return prjJson({ status: 'error', error: 'forbidden', detail: 'حذف الخطة للمالك أو المدير.' }, 403, cors);
        }
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const draftId = prjClampText(body.payload.draftId, 40);
        if (!draftId) return prjJson({ status: 'error', error: 'invalid-draft' }, 422, cors);
        if (String(body.payload.confirm || '') !== 'DELETE') {
            return prjJson({ status: 'error', error: 'confirm-required',
                detail: 'اكتب كلمة DELETE للتأكيد.' }, 409, cors);
        }
        const draft = await prjDbFirst(env,
            'SELECT draft_id, project_id, total_cents, status FROM proforma_drafts WHERE draft_id = ?',
            [draftId]);
        if (!draft) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        if (draft.status !== 'draft' && draft.status !== 'reviewed') {
            return prjJson({ status: 'error', error: 'plan-not-deletable',
                detail: 'لا يمكن حذف خطة معتمدة أو مُسوّاة؛ استخدم الإلغاء/التسوية.' }, 409, cors);
        }
        const now = new Date().toISOString();
        const batch = await prjDbBatch(env, [
            prjStatement(env, 'DELETE FROM proforma_shares WHERE draft_id = ?', [draftId]),
            prjStatement(env, 'DELETE FROM proforma_drafts WHERE draft_id = ?', [draftId]),
            prjStatement(env,
                'INSERT INTO staff_events (event_id, actor_email, actor_role, action, target, detail, created_at) '
                + 'VALUES (?, ?, ?, ?, ?, ?, ?)',
                ['evt_' + prjRandomHex(8), staff.email, staff.role, 'plan-delete', draft.project_id,
                    prjEuro(Number(draft.total_cents) || 0), now])
        ]);
        if (!batch.ok) {
            return prjJson({ status: 'error', error: 'plan-delete-failed',
                detail: 'تعذر تنفيذ حذف الخطة.' }, 500, cors);
        }
        if (prjChanges(batch.results[1]) !== 1) {
            return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        }
        return prjJson({ status: 'ok', deleted: draftId }, 200, cors);
    }

if (path === '/api/app/security/totp/start' && request.method === 'POST') {
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const account = await prjStaffByEmail(env, staff.email);
        if (!account) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const secret = prjTotpSecret();
        await prjDbRun(env, 'UPDATE staff_accounts SET totp_secret = ? WHERE account_id = ?',
            [secret, account.account_id]);
        return prjJson({
            status: 'ok', secret: secret, uri: prjOtpUri(secret, account.email)
        }, 200, cors);
    }

    if (path === '/api/app/security/totp/enable' && request.method === 'POST') {
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const account = await prjStaffByEmail(env, staff.email);
        if (!account || !account.totp_secret) {
            return prjJson({ status: 'error', error: 'start-first', detail: 'ابدأ التفعيل أولاً.' }, 409, cors);
        }
        const code = String(body.payload.code || '').replace(/\D/g, '');
        const step = await prjTotpStep(account.totp_secret, code, null);
        if (!step) {
            return prjJson({ status: 'error', error: 'invalid-code', detail: 'الرمز غير صحيح — تأكد من ساعة الجوال.' }, 401, cors);
        }
        const backup = await prjBackupCodes();
        await prjDbRun(env,
            'UPDATE staff_accounts SET totp_enabled_at = ?, totp_last_step = ?, totp_backup = ?, '
            + 'updated_at = ? WHERE account_id = ?',
            [new Date().toISOString(), step - 1, JSON.stringify(backup.hashes),
                new Date().toISOString(), account.account_id]);
        await prjEvent(env, staff, 'totp-enabled');
        return prjJson({ status: 'ok', backupCodes: backup.codes }, 200, cors);
    }

    if (path === '/api/app/security/totp/disable' && request.method === 'POST') {
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const account = await prjStaffByEmail(env, staff.email);
        if (!account || !account.totp_enabled_at) {
            return prjJson({ status: 'error', error: 'not-enabled' }, 409, cors);
        }
        const password = String(body.payload.password || '').slice(0, 200);
        const derived = await prjDerivePassword(password, account.password_salt,
            Number(account.password_iterations) || PRJ_STAFF_ITERATIONS);
        if (!prjConstantTimeEqual(derived, account.password_hash)) {
            return prjJson({ status: 'error', error: 'wrong-password', detail: 'كلمة السر غير صحيحة.' }, 401, cors);
        }
        const code = String(body.payload.code || '').replace(/\D/g, '');
        const step = await prjTotpStep(account.totp_secret, code, account.totp_last_step);
        if (!step) {
            return prjJson({ status: 'error', error: 'invalid-code', detail: 'الرمز غير صحيح.' }, 401, cors);
        }
        await prjDbRun(env,
            'UPDATE staff_accounts SET totp_enabled_at = NULL, totp_secret = NULL, totp_backup = NULL, '
            + 'totp_last_step = NULL, updated_at = ? WHERE account_id = ?',
            [new Date().toISOString(), account.account_id]);
        await prjEvent(env, staff, 'totp-disabled');
        return prjJson({ status: 'ok' }, 200, cors);
    }

    if (path === '/api/app/me/email' && request.method === 'POST') {
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const account = await prjStaffByEmail(env, staff.email);
        if (!account) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const wanted = prjNormalizeEmail(body.payload.email);
        if (!wanted) {
            return prjJson({ status: 'error', error: 'invalid-email', detail: 'اكتب بريداً صحيحاً.' }, 422, cors);
        }
        const derived = await prjDerivePassword(String(body.payload.current || '').slice(0, 200),
            account.password_salt, Number(account.password_iterations) || PRJ_STAFF_ITERATIONS);
        if (!prjConstantTimeEqual(derived, account.password_hash)) {
            return prjJson({ status: 'error', error: 'wrong-password', detail: 'كلمة السر غير صحيحة.' }, 401, cors);
        }
        if (wanted === String(account.email).toLowerCase()) {
            return prjJson({ status: 'ok', email: wanted, unchanged: true }, 200, cors);
        }
        const holder = await prjStaffByEmail(env, wanted);
        if (holder) {
            return prjJson({ status: 'error', error: 'email-taken',
                detail: 'هذا البريد مستخدم في حساب آخر.' }, 409, cors);
        }
        const before = String(account.email).toLowerCase();
        await prjDbRun(env, 'UPDATE staff_accounts SET email = ?, updated_at = ? WHERE account_id = ?',
            [wanted, new Date().toISOString(), account.account_id]);
        await prjMoveIdentity(env, before, wanted);
        await prjEvent(env, { email: wanted, role: account.role }, 'email', wanted, 'من ' + before);
        return prjJson({ status: 'ok', email: wanted }, 200, cors);
    }

    if (path === '/api/app/security/sessions/revoke' && request.method === 'POST') {
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const rows = await prjDbAll(env,
            'SELECT s.session_hash FROM sessions s JOIN principals p ON p.principal_id = s.principal_id '
            + "WHERE p.issuer = 'cf-access' AND p.subject = ? AND s.revoked_at IS NULL",
            [staff.email]);
        let revoked = 0;
        for (const row of rows || []) {
            if (row.session_hash === staff.sessionHash) continue;
            await prjDbRun(env, 'UPDATE sessions SET revoked_at = ? WHERE session_hash = ?',
                [new Date().toISOString(), row.session_hash]);
            revoked += 1;
        }
        return prjJson({ status: 'ok', revoked: revoked }, 200, cors);
    }

    if (path.indexOf('/api/app/team/') === 0) {
        return prjStaffTeamAction(request, env, path, staff, cors);
    }

    if (path === '/api/app/clients/archive' && request.method === 'POST') {
        if (!prjRoleAllows(staff.role, 'money')) {
            return prjJson({ status: 'error', error: 'forbidden', detail: 'الأرشفة للمالك أو المدير.' }, 403, cors);
        }
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const projectId = String(body.payload.projectId || '');
        if (!/^prj_[a-z0-9]{4,40}$/.test(projectId)) {
            return prjJson({ status: 'error', error: 'invalid-project' }, 422, cors);
        }
        const project = await prjDbFirst(env, 'SELECT project_id FROM projects WHERE project_id = ? LIMIT 1', [projectId]);
        if (!project) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        await prjDbRun(env, 'UPDATE projects SET archived_at = ?, updated_at = ? WHERE project_id = ?',
            [body.payload.archived ? new Date().toISOString() : null, new Date().toISOString(), projectId]);
        await prjEvent(env, staff, 'archive', projectId, body.payload.archived ? 'أُرشف' : 'أُعيد');
        return prjJson({ status: 'ok', archived: !!body.payload.archived }, 200, cors);
    }

    if (path === '/api/app/book/price' && request.method === 'POST') {
        if (!prjRoleAllows(staff.role, 'money')) {
            return prjJson({ status: 'error', error: 'forbidden', detail: 'تعديل الأسعار للمالك أو المدير.' }, 403, cors);
        }
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const code = prjClampText(body.payload.code, 60);
        const cents = Math.round(Number(body.payload.amountCents));
        if (!code || !isFinite(cents) || cents < 0 || cents > 10000000) {
            return prjJson({ status: 'error', error: 'invalid-amount', detail: 'السعر خارج المدى.' }, 422, cors);
        }
        const item = await prjDbFirst(env, 'SELECT code FROM price_items WHERE code = ? LIMIT 1', [code]);
        if (!item) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const before = await prjDbFirst(env, 'SELECT amount_cents FROM price_items WHERE code = ? LIMIT 1', [code]);
        await prjDbRun(env, 'UPDATE price_items SET amount_cents = ?, updated_at = ? WHERE code = ?',
            [cents, new Date().toISOString(), code]);
        await prjEvent(env, staff, 'price', code,
            (before && Number(before.amount_cents) / 100).toFixed(2) + ' → ' + (cents / 100).toFixed(2));
        return prjJson({ status: 'ok', code: code, amountCents: cents }, 200, cors);
    }

    if (path === '/api/app/me/password' && request.method === 'POST') {
        if (prjCrossOrigin(request)) return prjJson({ status: 'error', error: 'cross-origin' }, 403, cors);
        const body = await prjReadJson(request, 2048);
        if (body.error) return prjJson({ status: 'error', error: body.error }, 400, cors);
        const current = String(body.payload.current == null ? '' : body.payload.current).slice(0, 200);
        const next = String(body.payload.password == null ? '' : body.payload.password).slice(0, 200);
        if (next.length < PRJ_STAFF_MIN_PASSWORD) {
            return prjJson({ status: 'error', error: 'weak-password', detail: 'كلمة السر الجديدة ١٠ أحرف على الأقل.' }, 422, cors);
        }
        const account = await prjStaffByEmail(env, staff.email);
        if (!account) return prjJson({ status: 'error', error: 'not-found' }, 404, cors);
        const derived = await prjDerivePassword(current, account.password_salt,
            Number(account.password_iterations) || PRJ_STAFF_ITERATIONS);
        if (!prjConstantTimeEqual(derived, account.password_hash)) {
            return prjJson({ status: 'error', error: 'wrong-password', detail: 'كلمة السر الحالية غير صحيحة.' }, 401, cors);
        }
        const salt = prjStaffSalt();
        const hashed = await prjDerivePassword(next, salt, PRJ_STAFF_ITERATIONS);
        await prjDbRun(env,
            'UPDATE staff_accounts SET password_hash = ?, password_salt = ?, password_iterations = ?, '
            + 'updated_at = ? WHERE account_id = ?',
            [hashed, salt, PRJ_STAFF_ITERATIONS, new Date().toISOString(), account.account_id]);
        await prjEvent(env, staff, 'password');
        return prjJson({ status: 'ok' }, 200, cors);
    }

    return null;
}

// The bar a signed-in employee sees instead of the Access one: who he is, his
// role, and a way out. Served inside the drop page, which is otherwise identical.
function prjStaffWhoBar(staff) {
    return '<span style="font-size:12px;color:#94a3b8;display:inline-flex;gap:10px;align-items:center">'
        + '<span>' + prjEsc(staff.name) + ' · ' + prjEsc(prjStaffRoleLabel(staff.role)) + '</span>'
        + '<a href="/app/logout" style="color:#d4af37;text-decoration:none">خروج</a></span>';
}

const PRJ_DISABLED_HTML = `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>S&R CoreSync — البوابة غير مفعّلة</title>
<style>body{font-family:'Segoe UI',Tahoma,sans-serif;background:#06150f;color:#e2e8f0;padding:48px;line-height:1.9}
main{max-width:640px;margin:0 auto;border:1px solid rgba(212,175,55,.3);border-radius:16px;padding:32px}
h1{color:#d4af37;font-size:1.3rem;margin-top:0}code{color:#f3dfba}</style></head>
<body><main><h1>البوابة غير مفعّلة بعد</h1>
<p>لم يُفعّل مالك المنصة طبقة المشاريع على هذا العامل. لا توجد بيانات عملاء هنا.</p>
<p>المتطلبات: تطبيق ترحيلات D1، ربط R2 خاص، ضبط <code>SESSION_SECRET</code>، ثم <code>PROJECTS_ENABLED=1</code>.</p>
</main></body></html>`;

const PRJ_PORTAL_HTML = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>S&R CoreSync — بوابة العميل</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:'Segoe UI',Tahoma,sans-serif;background:#06150f;color:#e2e8f0;line-height:1.7}
  .wrap{max-width:1040px;margin:0 auto;padding:28px 18px 64px}
  header{display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:1px solid rgba(212,175,55,.25);padding-bottom:16px;margin-bottom:24px}
  h1{font-size:1.25rem;color:#d4af37;margin:0}
  .muted{color:#94a3b8;font-size:.8rem}
  .card{background:rgba(255,255,255,.03);border:1px solid rgba(212,175,55,.18);border-radius:16px;padding:22px;margin-bottom:18px}
  .card h2{font-size:1rem;margin:0 0 14px;color:#fff}
  label{display:block;font-size:.8rem;color:#cbd5e1;margin:12px 0 6px}
  input[type=email],input[type=text]{width:100%;padding:11px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:#0b1f17;color:#fff;font-size:.95rem}
  input:focus{outline:2px solid rgba(212,175,55,.45);border-color:transparent}
  button{background:linear-gradient(135deg,#fce0ad,#d4af37);color:#06150f;border:0;border-radius:10px;padding:10px 18px;font-weight:700;cursor:pointer;font-size:.9rem}
  button.secondary{background:rgba(255,255,255,.06);color:#e2e8f0;border:1px solid rgba(255,255,255,.14)}
  button:disabled{opacity:.55;cursor:not-allowed}
  .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
  .error{background:rgba(248,113,113,.12);border:1px solid rgba(248,113,113,.3);color:#fca5a5;padding:10px 12px;border-radius:10px;font-size:.85rem;margin-bottom:12px}
  .ok{background:rgba(52,211,153,.12);border:1px solid rgba(52,211,153,.3);color:#6ee7b7;padding:10px 12px;border-radius:10px;font-size:.85rem;margin-bottom:12px}
  .hidden{display:none!important}
  .projects{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}
  .project{border:1px solid rgba(212,175,55,.2);border-radius:14px;padding:16px;cursor:pointer;background:rgba(255,255,255,.02)}
  .project:hover{border-color:rgba(212,175,55,.55)}
  .project b{display:block;color:#fff;font-size:.95rem}
  .project .meta{color:#94a3b8;font-size:.75rem;margin-top:2px}
  .project .amount{color:#f3dfba;font-size:1.05rem;font-weight:700;margin-top:10px}
  .project .note{color:#94a3b8;font-size:.72rem}
  .quote{border:1px solid rgba(212,175,55,.28);border-radius:14px;padding:18px;margin-top:18px;background:rgba(212,175,55,.05)}
  .quote h3{margin:0 0 10px;font-size:1rem;color:#f3dfba}
  .quote .sum{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px dashed rgba(255,255,255,.1);font-size:.88rem}
  .quote .sum.total{border:0;font-size:1.15rem;font-weight:700;color:#fff;padding-top:12px}
  .quote .acts{margin-top:14px;display:flex;gap:10px;flex-wrap:wrap}
  @media print{
    body{background:#fff;color:#111}
    header,#loginCard,#notice,.quote .acts,#backBtn,.projects,input,button,.file-actions,#sessionsPanel,#membersPanel,table,#fileInput{display:none!important}
    .wrap{max-width:none;padding:0}
    .card,.quote{border:1px solid #ccc;background:#fff;color:#111}
    .quote h3,.quote .sum.total{color:#111}
  }
  .tag{display:inline-block;font-size:.7rem;padding:2px 8px;border-radius:20px;background:rgba(212,175,55,.14);color:#f3dfba;margin-top:8px}
  table{width:100%;border-collapse:collapse;font-size:.82rem}
  th,td{text-align:right;padding:9px 6px;border-bottom:1px solid rgba(255,255,255,.06);vertical-align:middle}
  th{color:#94a3b8;font-size:.72rem;font-weight:600}
  a{color:#f3dfba}
  .pill{font-size:.7rem;padding:2px 8px;border-radius:20px}
  .pill.clean{background:rgba(52,211,153,.15);color:#34d399}
  .pill.quarantined{background:rgba(251,191,36,.15);color:#fbbf24}
  .pill.other{background:rgba(148,163,184,.15);color:#cbd5e1}
  .file-actions{display:flex;gap:8px;flex-wrap:wrap}
  .file-actions button{padding:5px 10px;font-size:.75rem}
  .danger{background:rgba(248,113,113,.15)!important;color:#fca5a5!important;border:1px solid rgba(248,113,113,.3)!important}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>بوابة العميل</h1>
      <div class="muted">S&amp;R CoreSync — مساحة مشاريعك الخاصة</div>
    </div>
    <div class="row hidden" id="userBox">
      <span class="muted" id="userEmail"></span>
      <button class="secondary" id="logoutBtn" type="button">خروج</button>
    </div>
  </header>

  <div id="notice" class="error hidden"></div>

  <section class="card" id="loginCard">
    <h2>الدخول برمز على بريدك</h2>
    <p class="muted">لا كلمة مرور. نرسل رمزاً من ستة أرقام صالحاً لعشر دقائق. لا نكشف إن كان البريد مسجلاً أم لا.</p>
    <label for="email">البريد الإلكتروني</label>
    <input id="email" type="email" autocomplete="email" placeholder="you@example.com">
    <div class="row" style="margin-top:14px">
      <button id="sendBtn" type="button">أرسل الرمز</button>
    </div>
    <div id="codeBox" class="hidden">
      <label for="code">الرمز المرسل</label>
      <input id="code" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="000000">
      <div class="row" style="margin-top:14px">
        <button id="verifyBtn" type="button">تأكيد الدخول</button>
        <button class="secondary" id="resendBtn" type="button">إعادة الإرسال</button>
      </div>
    </div>
  </section>

  <section id="app" class="hidden">
    <div class="card">
      <h2>مشاريعي</h2>
      <div id="projectsEmpty" class="muted hidden">لا توجد مشاريع مرتبطة بهذا البريد بعد.</div>
      <div class="projects" id="projects"></div>
    </div>

    <div class="card hidden" id="projectCard">
      <div class="row" style="justify-content:space-between">
        <h2 id="projectTitle" style="margin:0">المشروع</h2>
        <button class="secondary" id="backBtn" type="button">رجوع</button>
      </div>
      <div class="muted" id="projectMeta" style="margin-top:6px"></div>
      <div id="quotePanel" class="quote hidden"></div>

      <div id="sessionsPanel" style="margin-top:20px;border-top:1px solid rgba(255,255,255,.08);padding-top:16px">
        <div class="row" style="justify-content:space-between;align-items:baseline">
          <h3 style="margin:0;font-size:1rem">الجلسات</h3>
          <span class="muted" style="font-size:.72rem">الموعد والرابط والإقرار بالتسجيل</span>
        </div>
        <div id="sessionsList" style="margin-top:10px"></div>
        <div id="sessionsEmpty" class="muted hidden">لا جلسات بعد. ينشئها فريق S&amp;R.</div>
        <div id="sessionsNotice" class="muted" style="font-size:.75rem;min-height:1.2em"></div>
      </div>

      <div class="row" style="margin:18px 0 8px">
        <input id="fileInput" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.docx,.xlsx">
        <button id="uploadBtn" type="button">رفع ملف</button>
      </div>
      <div class="muted" style="font-size:.75rem;line-height:1.9">
        الحد الأقصى 8 ميغابايت: PDF أو صورة أو نص أو DOCX/XLSX. يُفحص الملف بنيوياً عند الرفع
        (نوعه الحقيقي، وخلوّه من الماكرو والسكربت)، ثم يبقى في الحجر حتى يعتمده فريق S&amp;R.
        لا يُرسل إلى أي خدمة تحليل خارجية، والتنزيل برابط لمرة واحدة صالح خمس دقائق.
      </div>

      <table style="margin-top:14px">
        <thead><tr><th>الملف</th><th>الحجم</th><th>الحالة</th><th>إجراءات</th></tr></thead>
        <tbody id="filesBody"></tbody>
      </table>
      <div id="filesEmpty" class="muted hidden" style="margin-top:10px">لا ملفات بعد.</div>

      <div id="membersPanel" class="hidden" style="margin-top:26px;border-top:1px solid rgba(255,255,255,.08);padding-top:18px">
        <div class="row" style="justify-content:space-between;align-items:baseline">
          <h3 style="margin:0;font-size:1rem">الأعضاء</h3>
          <span class="muted" style="font-size:.72rem">لا يرى المشروع إلا من في هذه القائمة</span>
        </div>
        <table style="margin-top:10px">
          <thead><tr><th>العضو</th><th>الدور</th><th>أُضيف</th><th>إجراء</th></tr></thead>
          <tbody id="membersBody"></tbody>
        </table>
        <div id="membersEmpty" class="muted hidden" style="margin-top:8px">لا أعضاء بعد.</div>
        <div class="row" style="margin-top:12px;flex-wrap:wrap;gap:8px">
          <input id="memberEmail" type="email" placeholder="بريد العضو" autocomplete="off"
            style="flex:1 1 220px;min-width:180px">
          <select id="memberRole" style="padding:9px 10px;border-radius:8px;
            background:#0b1f17;color:#e6edf3;border:1px solid rgba(255,255,255,.15)">
            <option value="client">عميل</option>
            <option value="staff">فريق S&amp;R</option>
          </select>
          <button id="addMemberBtn" type="button">إضافة عضو</button>
        </div>
        <div class="muted" style="font-size:.72rem;line-height:1.9;margin-top:8px">
          كل عضو يدخل بحسابه الخاص برمز بريدي. سحب العضوية يقطع وصوله من الطلب التالي مباشرة،
          ولا يحذف ما رفعه. لا يمكن سحب عضوية المالك.
        </div>
        <div id="membersNotice" class="muted" style="font-size:.75rem;min-height:1.2em"></div>
      </div>
    </div>
  </section>
</div>

<script>
var state = { email: '', projects: [], current: null, role: '' };

function byId(id) { return document.getElementById(id); }
function show(id) { byId(id).classList.remove('hidden'); }
function hide(id) { byId(id).classList.add('hidden'); }
function notice(message, ok) {
  var box = byId('notice');
  box.textContent = message || '';
  box.className = message ? (ok ? 'ok' : 'error') : 'error hidden';
}
function escapeHtml(value) {
  return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
}

function describeError(err) {
  var message = (err && err.message) || '';
  if (message === 'Failed to fetch' || message === 'Load failed') return 'تعذر الاتصال بالخادم';
  return message;
}
async function api(path, options) {
  var opts = options || {};
  var headers = Object.assign({ 'Accept': 'application/json' }, opts.headers || {});
  var res = await fetch(path, {
    method: opts.method || 'GET',
    headers: headers,
    body: opts.body,
    credentials: 'same-origin'
  });
  var data = null;
  try { data = await res.json(); } catch (e) { data = null; }
  if (!res.ok) {
    throw new Error((data && (data.detail || data.error || data.message)) || ('HTTP ' + res.status));
  }
  return data;
}
async function sendCode() {
  var email = byId('email').value.trim();
  if (!email) { notice('أدخل بريدك الإلكتروني أولاً.'); return; }
  byId('sendBtn').disabled = true;
  notice('');
  try {
    await api('/auth/request-code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email }) });
    state.email = email;
    show('codeBox');
    notice('أُرسل الرمز. تحقق من بريدك خلال دقائق.', true);
  } catch (err) {
    notice('تعذر إرسال الرمز: ' + describeError(err));
  } finally {
    byId('sendBtn').disabled = false;
  }
}
async function verifyCode() {
  var code = byId('code').value.trim();
  if (!/^[0-9]{6}$/.test(code)) { notice('الرمز يجب أن يكون ستة أرقام.'); return; }
  byId('verifyBtn').disabled = true;
  notice('');
  try {
    await api('/auth/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: state.email, code: code }) });
    await enterApp();
  } catch (err) {
    notice('تعذر الدخول: ' + describeError(err));
  } finally {
    byId('verifyBtn').disabled = false;
  }
}
async function enterApp() {
  var me = await api('/auth/me');
  state.email = me.email;
  byId('userEmail').textContent = me.email;
  show('userBox');
  hide('loginCard');
  show('app');
  await loadProjects();
}
async function logout() {
  try { await api('/auth/logout', { method: 'POST' }); } catch (e) { /* ignore */ }
  state = { email: '', projects: [], current: null, role: '' };
  hide('app');
  hide('userBox');
  show('loginCard');
  hide('codeBox');
  byId('code').value = '';
  notice('');
}
async function loadProjects() {
  var data = await api('/api/projects');
  state.projects = data.projects || [];
  var list = byId('projects');
  list.innerHTML = '';
  if (!state.projects.length) { show('projectsEmpty'); return; }
  hide('projectsEmpty');
  state.projects.forEach(function (project) {
    var card = document.createElement('div');
    card.className = 'project';
    var title = project.client_name || serviceLabel(project.service_key);
    var bits = [serviceLabel(project.service_key)];
    var files = Number(project.files) || 0;
    if (files) bits.push(files + (files === 1 ? ' ملف' : ' ملفات'));
    card.innerHTML = '<b>' + escapeHtml(title) + '</b>'
      + '<div class="meta">' + escapeHtml(bits.join(' · ')) + '</div>'
      + (project.quote_total
        ? '<div class="amount">' + money(project.quote_total) + '</div>'
          + '<div class="note">' + (project.status === 'sent' ? 'عرض مُرسل' : 'عرض معتمد')
          + (project.quote_at ? ' · ' + escapeHtml(String(project.quote_at).slice(0, 10)) : '') + '</div>'
        : '<div class="note">لا عرض معتمد بعد</div>')
      + '<span class="tag">' + escapeHtml(project.role === 'owner' ? 'مسؤول' : (project.role === 'staff' ? 'فريق S&amp;R' : 'مشارك')) + '</span>';
    card.addEventListener('click', function () { openProject(project.project_id); });
    list.appendChild(card);
  });
}
var SERVICES = {
  'cloud-software': 'برمجيات سحابية', 'website': 'موقع إلكتروني', 'branding': 'هوية بصرية',
  'data-ai': 'بيانات وذكاء اصطناعي', 'automation': 'أتمتة', 'integration': 'تكامل أنظمة',
  'security': 'أمن معلومات', 'erp': 'ERP', 'crm': 'CRM', 'support': 'دعم وصيانة',
  'training': 'تدريب', 'consulting': 'استشارات'
};
function serviceLabel(key) { return SERVICES[key] || key || 'مشروع'; }
function money(cents) {
  var n = Number(cents) || 0;
  var whole = String(Math.floor(Math.abs(n) / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (n < 0 ? '-' : '') + '€ ' + whole + ',' + String(Math.abs(n) % 100).padStart(2, '0');
}
function renderQuote(project) {
  var box = byId('quotePanel');
  if (!project.quote_total) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  var subtotal = Number(project.quote_subtotal) || 0;
  var vat = Number(project.quote_vat) || 0;
  box.innerHTML = '<h3>عرضك' + (project.status === 'sent' ? ' المُرسل' : ' المعتمد') + '</h3>'
    + '<div class="sum"><span>الأعمال</span><span>' + money(subtotal) + '</span></div>'
    + '<div class="sum"><span>ضريبة القيمة المضافة</span><span>' + money(vat) + '</span></div>'
    + '<div class="sum total"><span>الإجمالي</span><span>' + money(project.quote_total) + '</span></div>'
    + (project.quote_at ? '<div class="muted" style="font-size:.75rem;margin-top:8px">الاعتماد: '
      + escapeHtml(String(project.quote_at).slice(0, 10)) + '</div>' : '')
    + '<div class="acts"><button type="button" onclick="window.print()">طباعة</button>'
    + '<span class="muted" style="font-size:.75rem;align-self:center">التفاصيل الكاملة في الرابط الذي أرسلناه إلى بريدك.</span></div>';
}
async function openProject(projectId) {
  notice('');
  try {
    var data = await api('/api/projects/' + projectId);
    state.current = data.project;
    state.role = data.role;
    show('projectCard');
    byId('projectTitle').textContent = data.project.service_key;
    byId('projectTitle').textContent = data.project.client_name || serviceLabel(data.project.service_key);
    byId('projectMeta').textContent = serviceLabel(data.project.service_key) + ' — رقم المشروع: ' + data.project.project_id;
    var listed = null;
    for (var i = 0; i < state.projects.length; i++) {
      if (state.projects[i].project_id === data.project.project_id) listed = state.projects[i];
    }
    renderQuote(listed || data.project);
    renderFiles(data.files || []);
    loadSessions(data.project.project_id);
    if (state.role === 'owner' || state.role === 'staff') {
      show('membersPanel');
      loadMembers(data.project.project_id);
    } else {
      hide('membersPanel');
    }
  } catch (err) {
    notice('تعذر فتح المشروع: ' + describeError(err));
  }
}
function sessionNotice(text, ok) {
  var box = byId('sessionsNotice');
  box.textContent = text || '';
  box.style.color = ok ? '#6ee7b7' : '#fda4af';
}
async function loadSessions(projectId) {
  var box = byId('sessionsList');
  box.innerHTML = '';
  try {
    var data = await api('/api/projects/' + projectId + '/sessions');
    var list = data.sessions || [];
    if (!list.length) { show('sessionsEmpty'); return; }
    hide('sessionsEmpty');
    list.forEach(function (s) { box.appendChild(sessionCard(s)); });
  } catch (err) {
    sessionNotice('تعذر تحميل الجلسات: ' + describeError(err));
  }
}
function providerLabel(value) {
  var map = { zoom: 'Zoom', jitsi: 'Jitsi', teams: 'Teams', meet: 'Google Meet', phone: 'هاتف', 'in-person': 'حضوري' };
  return map[value] || String(value || '');
}
function sessionCard(s) {
  var consented = Number(s.consent_granted) === 1 && !s.consent_withdrawn;
  var card = document.createElement('div');
  card.style.cssText = 'border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:12px;margin-top:10px';
  var head = document.createElement('div');
  head.innerHTML = '<strong>' + escapeHtml(s.title) + '</strong>'
    + ' <span class="muted" style="font-size:.75rem">' + escapeHtml(providerLabel(s.provider))
    + ' · ' + escapeHtml(String(s.scheduled_at || '').slice(0, 16).replace('T', ' ')) + '</span>';
  card.appendChild(head);
  var meta = document.createElement('div');
  meta.className = 'muted';
  meta.style.cssText = 'font-size:.75rem;margin-top:4px';
  meta.textContent = 'الحالة: ' + (s.status === 'scheduled' ? 'مجدولة' : (s.status === 'held' ? 'انعقدت' : 'ملغاة'))
    + ' · التسجيل: ' + (consented ? 'مُقرّ به' : 'غير مُقرّ')
    + (s.recording_file_id ? ' · يوجد تسجيل' : '')
    + (Number(s.transcript_chars) > 0 ? ' · النص جاهز' : '');
  card.appendChild(meta);
  var row = document.createElement('div');
  row.className = 'row';
  row.style.cssText = 'margin-top:8px;gap:8px;flex-wrap:wrap';
  if (s.join_url) {
    var link = document.createElement('a');
    link.href = s.join_url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'انضم إلى الجلسة';
    link.style.cssText = 'padding:8px 12px;border-radius:8px;background:rgba(255,255,255,.08);color:#e6edf3;text-decoration:none;font-size:.8rem';
    row.appendChild(link);
  }
  if (!consented) {
    var yes = document.createElement('button');
    yes.type = 'button';
    yes.textContent = 'أقرّ بتسجيل الجلسة وتفريغها';
    yes.addEventListener('click', function () { consentSession(s.session_id, true); });
    row.appendChild(yes);
    var no = document.createElement('button');
    no.type = 'button';
    no.className = 'secondary';
    no.textContent = 'أرفض';
    no.addEventListener('click', function () { consentSession(s.session_id, false); });
    row.appendChild(no);
  }
  card.appendChild(row);
  return card;
}
async function consentSession(sessionId, granted) {
  sessionNotice('');
  try {
    await api('/api/projects/' + state.current.project_id + '/sessions/' + sessionId + '/consent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ granted: granted })
    });
    sessionNotice(granted ? 'سُجّل إقرارك بالتسجيل.' : 'سُجّل رفضك للتسجيل.', granted);
    loadSessions(state.current.project_id);
  } catch (err) {
    sessionNotice('تعذر تسجيل الإقرار: ' + describeError(err));
  }
}
function memberNotice(text, ok) {
  var box = byId('membersNotice');
  box.textContent = text || '';
  box.style.color = ok ? '#6ee7b7' : '#fda4af';
}
async function loadMembers(projectId) {
  var body = byId('membersBody');
  body.innerHTML = '';
  try {
    var data = await api('/api/projects/' + projectId + '/members');
    var members = data.members || [];
    var empty = byId('membersEmpty');
    if (!members.length) { show('membersEmpty'); } else { hide('membersEmpty'); }
    members.forEach(function (member) {
      var live = !member.revoked_at;
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + escapeHtml(member.principal_subject) + '</td>'
        + '<td><span class="tag">' + escapeHtml(member.role === 'owner' ? 'مالك' : (member.role === 'staff' ? 'فريق' : 'عميل')) + '</span></td>'
        + '<td class="muted">' + escapeHtml((member.created_at || '').slice(0, 10)) + '</td>'
        + '<td class="file-actions"></td>';
      var actions = tr.querySelector('.file-actions');
      if (live && member.role !== 'owner' && member.principal_subject !== data.me) {
        var revoke = document.createElement('button');
        revoke.type = 'button';
        revoke.className = 'danger';
        revoke.textContent = 'سحب';
        revoke.addEventListener('click', function () { revokeMember(projectId, member.membership_id); });
        actions.appendChild(revoke);
      } else {
        actions.appendChild(document.createTextNode(live ? '—' : 'مسحوب'));
      }
      body.appendChild(tr);
    });
  } catch (err) {
    memberNotice('تعذر تحميل الأعضاء: ' + describeError(err));
  }
}
async function addMember(projectId) {
  var email = byId('memberEmail').value.trim();
  var role = byId('memberRole').value;
  if (!email) { memberNotice('أدخل بريد العضو أولاً.'); return; }
  var button = byId('addMemberBtn');
  button.disabled = true;
  try {
    await api('/api/projects/' + projectId + '/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, role: role })
    });
    byId('memberEmail').value = '';
    memberNotice('أُضيف ' + email + '.', true);
    loadMembers(projectId);
  } catch (err) {
    var reason = (err && err.message) || '';
    if (reason === 'membership-exists-or-store-failed') reason = 'هذا البريد عضو بالفعل في المشروع.';
    else if (reason === 'invalid-role') reason = 'الدور غير صالح.';
    else if (reason === 'invalid-email') reason = 'البريد غير صالح.';
    memberNotice('تعذر الإضافة: ' + reason);
  } finally {
    button.disabled = false;
  }
}
async function revokeMember(projectId, membershipId) {
  if (!window.confirm('سحب العضوية يقطع وصول هذا العضو فوراً. متابعة؟')) return;
  try {
    await api('/api/projects/' + projectId + '/members/' + membershipId, { method: 'DELETE' });
    memberNotice('سُحبت العضوية.', true);
    loadMembers(projectId);
  } catch (err) {
    memberNotice('تعذر السحب: ' + describeError(err));
  }
}
function fmtSize(bytes) {
  var n = Number(bytes) || 0;
  if (n < 1024) return n + ' B';
  if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
  return (n / 1048576).toFixed(1) + ' MB';
}
function renderFiles(files) {
  var body = byId('filesBody');
  body.innerHTML = '';
  if (!files.length) { show('filesEmpty'); return; }
  hide('filesEmpty');
  var staff = state.role === 'owner' || state.role === 'staff';
  files.forEach(function (file) {
    var tr = document.createElement('tr');
    var statusClass = file.scan_status === 'clean' ? 'clean' : (file.scan_status === 'quarantined' ? 'quarantined' : 'other');
    var label = file.scan_status === 'clean' ? 'معتمد'
      : (file.scan_verdict === 'infected' ? 'موقوف: فحص إيجابي'
        : (file.scan_status === 'quarantined' ? 'قيد المراجعة' : (file.scan_status === 'rejected' ? 'مرفوض' : file.scan_status)));
    tr.title = file.scan_note || '';
    tr.innerHTML = '<td>' + escapeHtml(file.original_name) + '</td>'
      + '<td>' + fmtSize(file.byte_size) + '</td>'
      + '<td><span class="pill ' + statusClass + '">' + escapeHtml(label) + '</span></td>'
      + '<td class="file-actions"></td>';
    var actions = tr.querySelector('.file-actions');
    if (staff || file.scan_status === 'clean') {
      var download = document.createElement('button');
      download.type = 'button';
      download.textContent = 'تنزيل';
      download.addEventListener('click', function () { downloadViaLink(file.file_id); });
      actions.appendChild(download);
    }
    if (staff && file.scan_status === 'quarantined') {
      var approve = document.createElement('button');
      approve.type = 'button';
      approve.textContent = 'افحص واعتمد';
      approve.addEventListener('click', function () { approveFile(file.file_id); });
      actions.appendChild(approve);
    }
    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'danger';
    remove.textContent = 'حذف';
    remove.addEventListener('click', function () { deleteFile(file.file_id); });
    actions.appendChild(remove);
    body.appendChild(tr);
  });
}
async function uploadFile() {
  var input = byId('fileInput');
  if (!input.files || !input.files.length) { notice('اختر ملفاً أولاً.'); return; }
  var file = input.files[0];
  if (file.size > 8 * 1024 * 1024) { notice('الحد الأقصى 8 ميغابايت.'); return; }
  byId('uploadBtn').disabled = true;
  notice('');
  try {
    await api('/api/projects/' + state.current.project_id + '/files', {
      method: 'POST',
      headers: { 'Content-Type': file.type || 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name) },
      body: file
    });
    input.value = '';
    await openProject(state.current.project_id);
    notice('رُفع الملف وبقي في الحجر حتى الاعتماد.', true);
  } catch (err) {
    notice('تعذر رفع الملف: ' + describeError(err));
  } finally {
    byId('uploadBtn').disabled = false;
  }
}
async function downloadViaLink(fileId) {
  notice('');
  try {
    var data = await api('/api/files/' + encodeURIComponent(fileId) + '/link', { method: 'POST' });
    // Single-use and short-lived: navigating now is the only use it will get.
    window.location.href = data.url;
  } catch (err) {
    notice('تعذر تجهيز التنزيل: ' + describeError(err));
  }
}

async function approveFile(fileId) {
  try {
    var data = await api('/api/files/' + fileId + '/approve', { method: 'POST' });
    await openProject(state.current.project_id);
    notice(data && data.scanNote ? 'اعتُمد الملف — ' + data.scanNote : 'اعتُمد الملف.', true);
  } catch (err) {
    notice('تعذر الاعتماد: ' + describeError(err));
  }
}
async function deleteFile(fileId) {
  if (!confirm('حذف الملف نهائياً؟')) return;
  try {
    await api('/api/files/' + fileId, { method: 'DELETE' });
    await openProject(state.current.project_id);
    notice('حُذف الملف.', true);
  } catch (err) {
    notice('تعذر الحذف: ' + describeError(err));
  }
}
byId('sendBtn').addEventListener('click', sendCode);
byId('resendBtn').addEventListener('click', sendCode);
byId('verifyBtn').addEventListener('click', verifyCode);
byId('logoutBtn').addEventListener('click', logout);
byId('uploadBtn').addEventListener('click', uploadFile);
byId('backBtn').addEventListener('click', function () { hide('projectCard'); });
byId('addMemberBtn').addEventListener('click', function () {
  if (state.current) addMember(state.current.project_id);
});
byId('memberEmail').addEventListener('keydown', function (event) {
  if (event.key === 'Enter' && state.current) { event.preventDefault(); addMember(state.current.project_id); }
});
api('/auth/me').then(enterApp).catch(function () { /* not signed in */ });
</script>
</body>
</html>`;

export default {
    async scheduled(event, env, ctx) {
        ctx.waitUntil(runRetention(env).then(function () { return prjScanSweep(env); }));
    },

    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        const cors = buildCorsHeaders(request, env);
        let path = url.pathname.replace(/\/+$/, '') || '/';

        // The staff door is served outside Cloudflare Access (a team cannot each
        // hold a Cloudflare account). Its API calls are rewritten onto the /admin
        // handlers after the session is checked, so nothing is implemented twice.
        const appResponse = await handleStaffAppRoute(request, env, path, url, cors);
        if (appResponse) return appResponse;
        if (path.indexOf('/api/app/') === 0) {
            path = '/api/admin' + path.slice('/api/app'.length);
        }

        // ---- Health probe -------------------------------------------------
        if (request.method === 'GET' && (path === '/health' || path === '/healthz')) {
            // Deep mode costs one Telegram round-trip; the default stays free.
            let telegramVerified = null;
            if (url.searchParams.get('deep') === '1' && env && env.TELEGRAM_BOT_TOKEN) {
                try {
                    const res = await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/getMe');
                    const payload = await res.json().catch(function () { return {}; });
                    telegramVerified = !!payload.ok;
                } catch (err) {
                    telegramVerified = false;
                }
            }
            return jsonResponse({
                status: 'ok',
                service: 'sr-lead-capture',
                version: '1.0.0',
                time: new Date().toISOString(),
                kv: !!(env && env.LEADS),
                webhooks: parseWebhookUrls(env).length,
                email: !!(env && (env.SEND_EMAIL || env.RESEND_API_KEY || env.BREVO_API_KEY || env.EMAIL_WEBHOOK_URL || smtpConfigured(env))),
                emailChannel: !env ? 'none'
                    : (env.SEND_EMAIL ? 'cloudflare-email'
                        : (smtpConfigured(env) ? 'purelymail-smtp'
                        : (env.RESEND_API_KEY ? 'resend'
                            : (env.BREVO_API_KEY ? 'brevo'
                                : (env.EMAIL_WEBHOOK_URL ? 'webhook' : 'none'))))),
                mailFrom: (env && (env.PURELYMAIL_USER || env.MAIL_FROM)) || null,
                // Presence only; /mail/check?deep=1 is what proves the password.
                purelymail: smtpConfigured(env) ? 'on' : 'off',
                leadRoutes: Object.keys(routeTable(env)),
                d1: !!(env && env.DB),
                turnstile: (env && env.TURNSTILE_SECRET)
                    ? (String(env.TURNSTILE_ENFORCE || '') === '1' ? 'enforcing' : 'soft') : 'off',
                eventsPublic: String((env && env.EVENTS_PUBLIC) || '') === '1',
                virusScan: prjVtConfigured(env) ? 'on' : 'off',
                virusScanUpload: prjVtUploadAllowed(env) ? 'on' : 'off',
                // 'on' means the secrets exist, nothing more. Validity is a
                // different question - ask /notify/check, or /health?deep=1.
                telegram: (env && env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) ? 'on' : 'off',
                telegramVerified: telegramVerified
            }, 200, cors);
        }

        // ---- CORS preflight ------------------------------------------------
        if (request.method === 'OPTIONS') {
            return new Response(null, { status: 204, headers: cors });
        }

        // ---- VAT / BTW calculation --------------------------------------------
        // Replaces api.coresync.eu, which never resolved. Pure arithmetic, no PII.
        if (path === '/tax' || path === '/api/tax') {
            if (request.method !== 'POST') {
                return jsonResponse({ status: 'error', message: 'Method not allowed. Use POST.' }, 405, cors);
            }
            let body;
            try { body = await request.json(); } catch (err) {
                return jsonResponse({ status: 'error', message: 'Invalid JSON payload' }, 400, cors);
            }
            const amount = Number(body && (body.amount !== undefined ? body.amount : body.base_amount));
            let rate = body && body.rate !== undefined ? Number(body.rate) : null;
            if (rate === null || rate === undefined || Number.isNaN(rate)) {
                // Legacy shape used by the public SDK snippets: { base_amount, vat_regime }
                const regimes = { STANDARD_21: 21, REDUCED_9: 9, ZERO_0: 0, STANDARD: 21, REDUCED: 9, ZERO: 0 };
                const regime = body && body.vat_regime ? String(body.vat_regime).toUpperCase() : '';
                rate = regimes[regime] !== undefined ? regimes[regime] : 21;
            }
            const mode = (body && (body.mode === 'inclusive' || body.amount_type === 'inclusive')) ? 'inclusive' : 'exclusive';
            if (!Number.isFinite(amount) || amount < 0 || amount > 1e9) {
                return jsonResponse({ status: 'error', message: 'amount must be a number between 0 and 1e9' }, 422, cors);
            }
            if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
                return jsonResponse({ status: 'error', message: 'rate must be between 0 and 100' }, 422, cors);
            }
            return jsonResponse(calculateVat(amount, rate, mode), 200,
                Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
        }

        // ---- AI Concierge Direct Route (Portal / Simulator API) -------------
        if (path === '/ai/concierge' || path === '/api/ai/concierge' || path === '/api/ai-concierge') {
            if (request.method !== 'POST') {
                return jsonResponse({ status: 'error', message: 'Method not allowed. Use POST.' }, 405, cors);
            }
            let body;
            try { body = await request.json(); } catch (err) {
                return jsonResponse({ status: 'error', message: 'Invalid JSON payload' }, 400, cors);
            }
            if (!body || !body.message) {
                return jsonResponse({ status: 'error', message: 'Missing "message" in request body.' }, 422, cors);
            }
            const replyData = generateConciergeReply(body.message, body.language);
            return jsonResponse(replyData, 200, Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
        }

        // ---- WhatsApp Cloud API Webhook ---------------------------------------
        if (path === '/whatsapp/webhook' || path === '/api/whatsapp/webhook' || path === '/api/whatsapp') {
            // GET: Meta verification challenge
            if (request.method === 'GET') {
                const mode = url.searchParams.get('hub.mode');
                const token = url.searchParams.get('hub.verify_token');
                const challenge = url.searchParams.get('hub.challenge');
                const expectedToken = (env && env.WHATSAPP_VERIFY_TOKEN) || 'sr_coresync_vip_2026';
                if (mode === 'subscribe' && token === expectedToken) {
                    return new Response(challenge || 'ok', { status: 200, headers: { 'Content-Type': 'text/plain' } });
                }
                return new Response('Forbidden', { status: 403 });
            }
            // POST: Incoming user message from WhatsApp
            if (request.method === 'POST') {
                let body;
                try { body = await request.json(); } catch (err) {
                    return jsonResponse({ status: 'error', message: 'Invalid JSON payload' }, 400, cors);
                }
                let incomingText = '';
                let fromPhone = '';
                try {
                    const entry = body && body.entry && body.entry[0];
                    const change = entry && entry.changes && entry.changes[0];
                    const value = change && change.value;
                    const message = value && value.messages && value.messages[0];
                    if (message) {
                        incomingText = message.text && message.text.body ? message.text.body : '';
                        fromPhone = message.from || '';
                    }
                } catch (e) {}

                const replyData = generateConciergeReply(incomingText || 'hello');

                if (env && env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_ID && fromPhone) {
                    try {
                        await fetch('https://graph.facebook.com/v21.0/' + env.WHATSAPP_PHONE_ID + '/messages', {
                            method: 'POST',
                            headers: {
                                'Authorization': 'Bearer ' + env.WHATSAPP_ACCESS_TOKEN,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                messaging_product: 'whatsapp',
                                to: fromPhone,
                                text: { body: replyData.reply }
                            })
                        });
                    } catch (err) {
                        console.error('[LeadWorker] WhatsApp reply dispatch error:', err);
                    }
                }

                return jsonResponse({
                    received: true,
                    channel: 'whatsapp',
                    from: fromPhone,
                    intent: replyData.intent,
                    reply: replyData.reply,
                    actions: replyData.actions
                }, 200, cors);
            }
        }

        // ---- Telegram Bot Webhook --------------------------------------------
        if (path === '/telegram/webhook' || path === '/api/telegram/webhook' || path === '/api/telegram') {
            if (request.method !== 'POST') {
                return jsonResponse({ status: 'error', message: 'Method not allowed. Use POST.' }, 405, cors);
            }
            let body;
            try { body = await request.json(); } catch (err) {
                return jsonResponse({ status: 'error', message: 'Invalid JSON payload' }, 400, cors);
            }
            const msg = body && (body.message || body.channel_post);
            const chatId = msg && msg.chat && msg.chat.id;
            const text = msg && msg.text ? msg.text : '';

            const replyData = generateConciergeReply(text || 'مرحبا');

            if (env && env.TELEGRAM_BOT_TOKEN && chatId) {
                try {
                    await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/sendMessage', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            chat_id: chatId,
                            text: replyData.reply,
                            disable_web_page_preview: true
                        })
                    });
                } catch (err) {
                    console.error('[LeadWorker] Telegram concierge reply error:', err);
                }
            }

            return jsonResponse({
                received: true,
                channel: 'telegram',
                chatId: chatId,
                intent: replyData.intent,
                reply: replyData.reply
            }, 200, cors);
        }

        // ---- Payment webhook ---------------------------------------------------
        // Stripe: HMAC-SHA256 over "timestamp.payload". Mollie: no signature, so the
        // payment is fetched from the API with the secret key and trusted from there.
        if (path === '/pay/webhook' || path === '/api/pay/webhook') {
            if (request.method !== 'POST') {
                return jsonResponse({ status: 'error', message: 'Method not allowed. Use POST.' }, 405, cors);
            }
            const raw = await readBodyLimited(request, MAX_BODY_BYTES);
            if (raw === null) {
                return jsonResponse({ status: 'error', message: 'Payload too large' }, 413, cors);
            }
            const stripeSignature = request.headers.get('stripe-signature');
            const outcome = stripeSignature
                ? await handleStripeWebhook(raw, stripeSignature, env)
                : await handleMollieWebhook(raw, env);
            const status = outcome.ok ? 200 : (outcome.status || 400);
            console.log('[LeadWorker] payment webhook', outcome.provider || 'unknown',
                outcome.id || '-', 'ok=' + outcome.ok, outcome.reason || '');
            return jsonResponse({
                received: outcome.ok,
                provider: outcome.provider || null,
                reason: outcome.reason || null
            }, status, cors);
        }

        // ---- Weekly digest to Telegram ---------------------------------------
        // Private operation. A scheduled caller must send the server-side token.
        if (request.method === 'GET' && (path === '/digest' || path === '/api/digest')) {
            const admin = await verifyAdminAccess(request, env);
            if (!admin.ok) return jsonResponse({ sent: false, reason: admin.reason }, admin.status, cors);
            if (!env || !env.LEADS) {
                return jsonResponse({ sent: false, reason: 'no-kv-binding' }, 503, cors);
            }
            const last = await env.LEADS.get('digest:last');
            const now = Date.now();
            if (last && (now - Number(last)) < 6 * 3600 * 1000) {
                return jsonResponse({ sent: false, reason: 'throttled' }, 200,
                    Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
            }
            const digest = await buildDigest(env);
            const result = await sendTelegramText(digestText(digest), env);
            if (result.ok) {
                await env.LEADS.put('digest:last', String(now), { expirationTtl: 7 * 86400 });
            }
            return jsonResponse({
                sent: !!result.ok,
                reason: result.reason || null,
                digest: digest
            }, 200, Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
        }

        // ---- Re-announce leads whose alert never left -------------------------
        // Requires server-side authorization. The alert itself carries only a
        // reference; personal data remains in the private lead store.
        if (request.method === 'GET' && (path === '/notify/resend' || path === '/api/notify/resend')) {
            const admin = await verifyAdminAccess(request, env);
            if (!admin.ok) return jsonResponse({ resent: 0, reason: admin.reason }, admin.status, cors);
            if (!env || !env.DB) {
                return jsonResponse({ resent: 0, reason: 'no-d1-binding' }, 503, cors);
            }
            const lastKey = 'resend:last';
            const last = env.LEADS ? await env.LEADS.get(lastKey) : null;
            const now = Date.now();
            if (last && (now - Number(last)) < 3600 * 1000) {
                return jsonResponse({ resent: 0, reason: 'throttled' }, 200,
                    Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
            }

            const rows = await env.DB.prepare(
                "SELECT lead_id, received_at FROM leads WHERE notify_status IS NULL "
                + "OR notify_status NOT IN ('sent','resent','sent:webhook') ORDER BY received_at ASC LIMIT 20"
            ).all();
            const pending = (rows && rows.results) || [];
            let resent = 0;
            for (const row of pending) {
                const result = await sendTelegramText(leadTextFromRow(row), env);
                if (!result.ok) {
                    return jsonResponse({ resent: resent, reason: result.reason, remaining: pending.length - resent },
                        200, Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
                }
                await markNotified(env, row.lead_id, 'resent');
                resent++;
            }
            if (env.LEADS && resent > 0) {
                await env.LEADS.put(lastKey, String(now), { expirationTtl: 7 * 86400 });
            }
            return jsonResponse({ resent: resent, remaining: pending.length - resent }, 200,
                Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
        }

        // ---- Telegram self-check ---------------------------------------------
        // Presence of a secret is not validity: after a /revoke the stored token
        // answers 401 and every notification is lost. This route asks Telegram.
        // It is operational metadata and must only be available to Access admins.
        if (request.method === 'GET' && (path === '/notify/check' || path === '/api/notify/check')) {
            const admin = await verifyAdminAccess(request, env);
            if (!admin.ok) return jsonResponse({ configured: false, ok: false, reason: admin.reason }, admin.status, cors);
            const token = env && env.TELEGRAM_BOT_TOKEN;
            const chat = env && env.TELEGRAM_CHAT_ID;
            if (!token || !chat) {
                return jsonResponse({ configured: false, ok: false, reason: 'telegram-not-configured' },
                    200, Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
            }
            try {
                const res = await fetch('https://api.telegram.org/bot' + token + '/getMe');
                const payload = await res.json().catch(function () { return {}; });
                return jsonResponse({
                    configured: true,
                    ok: !!payload.ok,
                    status: res.status,
                    bot: payload.ok && payload.result ? '@' + payload.result.username : null,
                    reason: payload.ok ? null : (payload.description || 'telegram-' + res.status)
                }, 200, Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
            } catch (err) {
                return jsonResponse({ configured: true, ok: false, reason: 'telegram-unreachable' },
                    200, Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
            }
        }

        // ---- Mail self-check -------------------------------------------------
        // Same rule as Telegram: two stored variables are not proof. With ?deep=1
        // the worker opens a real STARTTLS session and authenticates, so the
        // answer is "the mailbox works" rather than "the secrets exist". This
        // endpoint exposes mailbox metadata and therefore requires Access admin.
        if (request.method === 'GET' && (path === '/mail/check' || path === '/api/mail/check')) {
            const admin = await verifyAdminAccess(request, env);
            if (!admin.ok) return jsonResponse({ ok: false, reason: admin.reason }, admin.status,
                Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
            const headers = Object.assign({}, cors, { 'Cache-Control': 'no-store' });
            const configured = smtpConfigured(env);
            const body = {
                configured: configured,
                channel: configured ? 'purelymail-smtp' : 'none',
                user: (env && env.PURELYMAIL_USER) || null,
                recipient: (env && env.NOTIFY_EMAIL) || null,
                smtp: SMTP_HOST + ':' + SMTP_PORT
            };
            if (!configured) {
                return jsonResponse(Object.assign(body, { ok: false, reason: 'purelymail-not-configured' }), 200, headers);
            }
            if (url.searchParams.get('deep') !== '1') {
                return jsonResponse(Object.assign(body, {
                    ok: true, verified: false, hint: 'add ?deep=1 to authenticate for real'
                }), 200, headers);
            }
            const key = 'mailcheck:last';
            const last = env.LEADS ? await env.LEADS.get(key) : null;
            const now = Date.now();
            if (last && (now - Number(last)) < 5 * 60 * 1000) {
                return jsonResponse(Object.assign(body, {
                    ok: true,
                    verified: false,
                    reason: 'throttled',
                    retryInSeconds: Math.ceil((5 * 60 * 1000 - (now - Number(last))) / 1000)
                }), 200, headers);
            }
            const probe = await probeSmtp(env);
            if (probe.ok && env.LEADS) {
                await env.LEADS.put(key, String(now), { expirationTtl: 3600 });
            }
            return jsonResponse(Object.assign(body, probe), probe.ok ? 200 : 502, headers);
        }

        // ---- One real message, to prove the mailbox sends ---------------------
        // /mail/check authenticates; this actually delivers. Throttled ten
        // minutes in KV so a crawler cannot turn it into a mail bomb, and it only
        // ever posts to the address the owner configured. Require Access admin
        // because this route has a real outbound-email side effect.
        if (request.method === 'GET' && (path === '/mail/selftest' || path === '/api/mail/selftest')) {
            const admin = await verifyAdminAccess(request, env);
            if (!admin.ok) return jsonResponse({ ok: false, reason: admin.reason }, admin.status,
                Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
            const headers = Object.assign({}, cors, { 'Cache-Control': 'no-store' });
            if (!smtpConfigured(env) || !env.NOTIFY_EMAIL) {
                return jsonResponse({ ok: false, reason: 'mail-not-configured' }, 200, headers);
            }
            const key = 'mailselftest:last';
            const last = env.LEADS ? await env.LEADS.get(key) : null;
            const now = Date.now();
            if (last && (now - Number(last)) < 10 * 60 * 1000) {
                return jsonResponse({ ok: false, reason: 'throttled', retryInSeconds: Math.ceil((10 * 60 * 1000 - (now - Number(last))) / 1000) }, 200, headers);
            }
            const stamp = new Date().toISOString();
            const result = await deliverEmail(
                env,
                env.NOTIFY_EMAIL,
                'S&R CoreSync — SMTP self-test ' + stamp.slice(0, 16).replace('T', ' '),
                '<p dir="rtl">هذه رسالة اختبار من منصة S&amp;R CoreSync Intelligent Solutions - Connected Systems.</p>'
                + '<p>Sent at <strong>' + stamp + '</strong> from <strong>' + env.PURELYMAIL_USER + '</strong>.</p>'
                + '<p>If SPF, DKIM and DMARC show PASS in the headers, the mail path is healthy.</p>',
                'S&R CoreSync SMTP self-test\nSent: ' + stamp + '\nFrom: ' + env.PURELYMAIL_USER
            );
            if (result.ok && env.LEADS) {
                await env.LEADS.put(key, String(now), { expirationTtl: 3600 });
            }
            return jsonResponse({
                ok: !!result.ok,
                to: env.NOTIFY_EMAIL,
                provider: result.provider || null,
                steps: result.steps || [],
                reason: result.reason || null,
                sentAt: stamp
            }, result.ok ? 200 : 502, headers);
        }

        // ---- Mail DNS, resolved server-side ----------------------------------
        if (request.method === 'GET' && (path === '/mail/dns' || path === '/api/mail/dns')) {
            const summary = await resolveMailDns(url.searchParams.get('domain') || 'sr-coresync.com');
            // A failed lookup must never be cached: a single slow DoH call would
            // otherwise show as a ten-minute outage on the status page.
            return jsonResponse(summary, summary.ok ? 200 : 503, Object.assign({}, cors, {
                'Cache-Control': summary.ok ? 'public, max-age=180, stale-while-revalidate=600' : 'no-store'
            }));
        }

        // ---- Public trust statistics ----------------------------------------
        // Aggregates only: counts derived from the KV index timestamps. No name,
        // e-mail, phone or city ever leaves this worker through these routes.
        if (request.method === 'GET' && (path === '/stats' || path === '/api/stats')) {
            const stats = await buildPublicStats(env);
            return jsonResponse(stats, 200, Object.assign({}, cors, {
                'Cache-Control': 'public, max-age=900, stale-while-revalidate=3600'
            }));
        }

        // ---- Sanitised recent activity (opt-in, identity-free) ----------------
        if (request.method === 'GET' && (path === '/events/recent' || path === '/api/events/recent')) {
            if (String(env.EVENTS_PUBLIC || '') !== '1') {
                return jsonResponse({ enabled: false, items: [] }, 200, Object.assign({}, cors, {
                    'Cache-Control': 'public, max-age=300'
                }));
            }
            const items = await buildRecentEvents(env, 3);
            return jsonResponse({ enabled: true, items }, 200, Object.assign({}, cors, {
                'Cache-Control': 'public, max-age=300, stale-while-revalidate=900'
            }));
        }

        // ---- Voice queue: staff transcribe what a client spoke ----------------
        if (path === '/api/admin/intake' || path === '/api/admin/intake/voice') {
            const access = await verifyAdminAccess(request, env);
            if (!access.ok) {
                return jsonResponse({ status: 'error', error: access.reason }, access.status || 401, cors);
            }
            if (!prjEnabled(env)) return jsonResponse({ status: 'error', error: 'projects-not-enabled' }, 503, cors);
            if (request.method !== 'GET') {
                return jsonResponse({ status: 'error', error: 'method-not-allowed' }, 405, cors);
            }
            const rows = await prjDbAll(env,
                'SELECT v.voice_id, v.draft_id, v.question_key, v.media_type, v.byte_size, '
                + 'v.status, v.created_at, d.language, d.service_key '
                + 'FROM intake_voice v JOIN intake_drafts d ON d.draft_id = v.draft_id '
                + 'ORDER BY v.created_at ASC LIMIT 100');
            const documents = await prjDbAll(env,
                'SELECT f.file_id, f.draft_id, f.question_key, f.media_type, f.byte_size, '
                + 'f.status, f.scan_status, f.scan_verdict, f.scan_note, f.created_at, d.language, d.service_key '
                + 'FROM intake_files f JOIN intake_drafts d ON d.draft_id = f.draft_id '
                + 'ORDER BY f.created_at ASC LIMIT 100');
            return jsonResponse({ status: 'success', voices: rows, files: documents }, 200,
                Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
        }

        let fileRoute = path.match(/^\/api\/admin\/intake\/file\/(ifile_[a-f0-9]{12})(\/review)?$/);
        if (fileRoute) {
            const access = await verifyAdminAccess(request, env);
            if (!access.ok) {
                return jsonResponse({ status: 'error', error: access.reason }, access.status || 401, cors);
            }
            if (!prjEnabled(env)) return jsonResponse({ status: 'error', error: 'projects-not-enabled' }, 503, cors);
            if (!env.FILES) return jsonResponse({ status: 'error', error: 'no-files-binding' }, 503, cors);
            const doc = await prjDbFirst(env,
                'SELECT file_id, draft_id, question_key, object_key, media_type, byte_size, status, '
                + 'sha256, scan_status, scan_verdict, scan_note FROM intake_files WHERE file_id = ? LIMIT 1', [fileRoute[1]]);
            if (!doc) return jsonResponse({ status: 'error', error: 'not-found' }, 404, cors);

            if (fileRoute[2] && request.method === 'POST') {
                const body = await prjReadJson(request, 2048);
                if (body.error) return jsonResponse({ status: 'error', error: body.error }, 400, cors);
                const decision = cleanText(body.payload.decision, 20);
                if (decision !== 'approved' && decision !== 'rejected') {
                    return jsonResponse({ status: 'error', error: 'unknown-decision' }, 422, cors);
                }
                const note = cleanText(body.payload.note, 300);
                // Approval means "seen and found safe". A verdict that arrived after
                // upload is picked up here, so a file submitted at the door and
                // cleared a minute later does not need re-uploading to be released.
                let scanStatus = doc.scan_status || 'unscanned';
                let scanVerdict = doc.scan_verdict || null;
                let scanNote = doc.scan_note || null;
                if (decision === 'approved' && scanStatus !== 'clean' && prjVtConfigured(env)) {
                    let scan = await prjVtLookup(env, doc.sha256);
                    if (scan.verdict === 'unknown' || scan.verdict === 'throttled') {
                        let bytes = null;
                        try {
                            const object = await env.FILES.get(doc.object_key);
                            if (object) bytes = new Uint8Array(await object.arrayBuffer());
                        } catch (error) { /* falls through to unavailable */ }
                        scan = await prjScanDocument(env, doc.sha256, bytes, 'document', doc.media_type);
                    }
                    const fields = prjScanFields(scan);
                    scanStatus = fields.status;
                    scanVerdict = fields.verdict;
                    scanNote = fields.note;
                    await prjDbRun(env,
                        'UPDATE intake_files SET scan_status = ?, scan_verdict = ?, scan_note = ? WHERE file_id = ?',
                        [scanStatus, scanVerdict, scanNote, doc.file_id]);
                    if (scanStatus !== 'clean') {
                        return jsonResponse({
                            status: 'error',
                            error: scanVerdict === 'infected' ? 'file-infected' : 'scan-pending',
                            scanStatus: scanStatus,
                            scanVerdict: scanVerdict,
                            scanNote: scanNote
                        }, 409, cors);
                    }
                }
                if (decision === 'approved' && scanVerdict === 'infected') {
                    return jsonResponse({ status: 'error', error: 'file-infected' }, 409, cors);
                }
                // Rejecting means the bytes leave the bucket, not that a flag changes.
                // The row stays so the log can still answer "what did we do with it".
                let deleted = false;
                if (decision === 'rejected') {
                    try {
                        await env.FILES.delete(doc.object_key);
                        deleted = true;
                    } catch (error) { /* the retention sweep collects it later */ }
                }
                await prjDbRun(env,
                    'UPDATE intake_files SET status = ?, reviewed_at = ?, reviewed_by_issuer = ?, '
                    + 'reviewed_by_subject = ?, review_note = ? WHERE file_id = ? AND status = ?',
                    [decision, new Date().toISOString(), 'cf-access', access.email, note || null,
                        doc.file_id, 'pending']);
                return jsonResponse({ status: 'success', decision: decision, deleted: deleted }, 200, cors);
            }

            if (request.method !== 'GET') {
                return jsonResponse({ status: 'error', error: 'method-not-allowed' }, 405, cors);
            }

            // inline so a PDF or image opens in the tab; the name is ours, never the
            // client's filename, which can carry anything.
            const streamed = await streamStored(request, env, doc.object_key, doc.media_type,
                doc.byte_size, doc.file_id + '.' + (INTAKE_FILE_EXT[doc.media_type] || 'bin'));
            if (!streamed) return jsonResponse({ status: 'error', error: 'not-found' }, 404, cors);
            return streamed;
        }

        let voiceRoute = path.match(/^\/api\/admin\/intake\/voice\/(vce_[a-f0-9]{12})(\/transcript)?$/);
        if (voiceRoute) {
            const access = await verifyAdminAccess(request, env);
            if (!access.ok) {
                return jsonResponse({ status: 'error', error: access.reason }, access.status || 401, cors);
            }
            if (!prjEnabled(env)) return jsonResponse({ status: 'error', error: 'projects-not-enabled' }, 503, cors);
            if (!env.FILES) return jsonResponse({ status: 'error', error: 'no-files-binding' }, 503, cors);
            const voice = await prjDbFirst(env,
                'SELECT voice_id, draft_id, question_key, object_key, media_type, byte_size, status '
                + 'FROM intake_voice WHERE voice_id = ? LIMIT 1', [voiceRoute[1]]);
            if (!voice) return jsonResponse({ status: 'error', error: 'not-found' }, 404, cors);

            // Write the transcript: this becomes the client's answer, attributed.
            if (voiceRoute[2] && request.method === 'POST') {
                if (voice.status !== 'pending') {
                    return jsonResponse({ status: 'error', error: 'already-transcribed' }, 409, cors);
                }
                const body = await prjReadJson(request, 4096);
                if (body.error) return jsonResponse({ status: 'error', error: body.error }, 400, cors);
                const spoken = cleanText(body.payload.text, INTAKE_MAX_ANSWER);
                if (!spoken) return jsonResponse({ status: 'error', error: 'empty-transcript' }, 422, cors);

                const saved = await intakeSaveAnswer(env, voice.draft_id, voice.question_key, 'client', spoken);
                if (!saved) return jsonResponse({ status: 'error', error: 'answer-store-failed' }, 503, cors);
                await prjDbRun(env,
                    'UPDATE intake_voice SET status = ?, transcribed_at = ?, transcribed_by_issuer = ?, '
                    + 'transcribed_by_subject = ? WHERE voice_id = ? AND status = ?',
                    ['transcribed', new Date().toISOString(), 'cf-access', access.email,
                        voice.voice_id, 'pending']);
                await prjDbRun(env, 'UPDATE intake_drafts SET updated_at = ? WHERE draft_id = ?',
                    [new Date().toISOString(), voice.draft_id]);
                return jsonResponse({ status: 'success' }, 200, cors);
            }

            // Stream the recording to staff only; Access protects this path.
            if (request.method === 'GET') {
                const streamed = await streamStored(request, env, voice.object_key,
                    voice.media_type, voice.byte_size, null);
                if (!streamed) return jsonResponse({ status: 'error', error: 'not-found' }, 404, cors);
                return streamed;
            }
            return jsonResponse({ status: 'error', error: 'method-not-allowed' }, 405, cors);
        }

        // ---- Admin console (served from this origin, Access-protected) --------
        // The console used to be a public page on GitHub Pages that called this
        // worker cross-origin with credentials. Browsers block that: a
        // credentialed cross-origin response needs Access-Control-Allow-Credentials,
        // and the Access cookie lives on the worker domain anyway. Serving the
        // console here makes every request same-origin, keeps the shell private,
        // and removes the public hint that an admin surface exists.
        // One screen for the owner: drop the file the client sent, get the
        // report and the cost. The multi-step project console still exists for
        // everything else; this is the short road.
        // The first account is created here, where Cloudflare Access has already
        // proved who is asking. After that he signs in at /app with his password.
        if (request.method === 'GET' && (path === '/admin/account' || path === '/admin/account/')) {
            const access = await verifyAdminAccess(request, env);
            if (!access.ok) {
                return jsonResponse({ status: 'error', error: access.reason }, access.status || 401, cors);
            }
            const accounts = await prjDbAll(env,
                'SELECT name, email, role FROM staff_accounts ORDER BY created_at ASC');
            const accessEmail = String(access.email || '').toLowerCase();
            const mine = accessEmail
                ? await prjDbFirst(env,
                    'SELECT account_id, name, email, role FROM staff_accounts '
                    + 'WHERE access_email = ? OR email = ? LIMIT 1', [accessEmail, accessEmail])
                : null;
            return prjHtml(prjAccountPage(access.email, accounts, mine), 200);
        }

        if (request.method === 'POST' && path === '/api/admin/account/password') {
            const access = await verifyAdminAccess(request, env);
            if (!access.ok) {
                return jsonResponse({ status: 'error', error: access.reason }, access.status || 401, cors);
            }
            // A password session may not mint or overwrite an account: only the
            // Access-proved owner can, which is the point of having two doors.
            if (access.via !== 'access') {
                return jsonResponse({ status: 'error', error: 'forbidden' }, 403, cors);
            }
            if (prjCrossOrigin(request)) {
                return jsonResponse({ status: 'error', error: 'cross-origin' }, 403, cors);
            }
            const body = await prjReadJson(request, 4096);
            if (body.error) return jsonResponse({ status: 'error', error: body.error }, 400, cors);
            const password = String(body.payload.password == null ? '' : body.payload.password).slice(0, 200);
            const name = prjClampText(body.payload.name, 80);
            if (password.length < PRJ_STAFF_MIN_PASSWORD) {
                return jsonResponse({ status: 'error', error: 'weak-password',
                    detail: 'كلمة السرّ ١٠ أحرف على الأقل.' }, 422, cors);
            }
            const accessEmail = prjNormalizeEmail(access.email);
            const wanted = prjNormalizeEmail(body.payload.email) || accessEmail;
            if (!wanted) {
                return jsonResponse({ status: 'error', error: 'invalid-email',
                    detail: 'اكتب بريداً صحيحاً.' }, 422, cors);
            }
            // The account this Access identity owns, whichever address it uses now.
            const mine = await prjDbFirst(env,
                'SELECT * FROM staff_accounts WHERE access_email = ? OR email = ? LIMIT 1',
                [accessEmail, accessEmail]);
            const holder = await prjStaffByEmail(env, wanted);
            if (holder) {
                if (!mine || holder.account_id !== mine.account_id) {
                    return jsonResponse({ status: 'error', error: 'email-taken',
                        detail: 'هذا البريد مستخدم في حساب آخر.' }, 409, cors);
                }
            }
            const salt = prjStaffSalt();
            const derived = await prjDerivePassword(password, salt, PRJ_STAFF_ITERATIONS);
            const now = new Date().toISOString();
            if (mine) {
                const before = String(mine.email).toLowerCase();
                await prjDbRun(env,
                    'UPDATE staff_accounts SET email = ?, access_email = ?, password_hash = ?, password_salt = ?, '
                    + 'password_iterations = ?, name = ?, updated_at = ? WHERE account_id = ?',
                    [wanted, accessEmail, derived, salt, PRJ_STAFF_ITERATIONS, name || mine.name, now,
                        mine.account_id]);
                if (wanted !== before) await prjMoveIdentity(env, before, wanted);
            } else {
                const stored = await prjDbRun(env,
                    'INSERT INTO staff_accounts (account_id, email, access_email, name, role, password_hash, '
                    + 'password_salt, password_iterations, created_at, updated_at) '
                    + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    ['acc_' + prjRandomHex(8), wanted, accessEmail, name || 'المالك', 'owner', derived, salt,
                        PRJ_STAFF_ITERATIONS, now, now]);
                if (!stored) {
                    return jsonResponse({ status: 'error', error: 'account-store-failed' }, 503, cors);
                }
            }
            return jsonResponse({ status: 'ok', email: wanted }, 200, cors);
        }

        if (request.method === 'GET' && (path === '/admin/drop' || path === '/admin/drop/')) {
            const dropAccess = await verifyAdminAccess(request, env);
            if (!dropAccess.ok) {
                return jsonResponse({ status: 'error', error: dropAccess.reason }, dropAccess.status || 401, cors);
            }
            return new Response(PRJ_DROP_HTML.replace('<!--who-->', prjAdminWhoBar(request)), {
                status: 200,
                headers: {
                    'Content-Type': 'text/html; charset=utf-8',
                    'Cache-Control': 'no-store',
                    'X-Content-Type-Options': 'nosniff',
                    'X-Frame-Options': 'DENY',
                    'Referrer-Policy': 'no-referrer',
                    'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; "
                        + "style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; "
                        + "base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
                }
            });
        }

        if (request.method === 'GET' && (path === '/admin' || path === '/admin/')) {
            const access = await verifyAdminAccess(request, env);
            if (!access.ok) {
                return jsonResponse({ status: 'error', error: access.reason }, access.status || 401, cors);
            }
            return new Response(ADMIN_PANEL_HTML.replace('<!--who-->', prjAdminWhoBar(request)), {
                status: 200,
                headers: {
                    'Content-Type': 'text/html; charset=utf-8',
                    'Cache-Control': 'no-store',
                    'X-Content-Type-Options': 'nosniff',
                    'X-Frame-Options': 'DENY',
                    'Referrer-Policy': 'no-referrer',
                    'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; "
                        + "style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; "
                        + "base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
                }
            });
        }

        // ---- Admin: list recent leads (Access-protected) -----------------------
        // What the plan can be completed from: the active price book, in order.
        if (request.method === 'GET' && (path === '/admin/pricebook' || path === '/api/admin/pricebook')) {
            const access = await verifyAdminAccess(request, env);
            if (!access.ok) {
                return jsonResponse({ status: 'error', error: access.reason }, access.status || 401, cors);
            }
            const rows = await prjDbAll(env,
                'SELECT code, service_key, label_ar, label_en, unit, amount_cents '
                + 'FROM price_items WHERE active = 1 ORDER BY sort_order');
            return jsonResponse({ status: 'success', items: rows }, 200, cors);
        }

        if (request.method === 'GET' && (path === '/admin/leads' || path === '/api/admin/leads')) {
            const access = await verifyAdminAccess(request, env);
            if (!access.ok) {
                return jsonResponse({ status: 'error', error: access.reason }, access.status || 401, cors);
            }
            const limit = Number((new URL(request.url)).searchParams.get('limit') || '50');
            const safeLimit = Math.min(Math.max(limit, 1), 200);
            const items = [];
            if (env && env.LEADS) {
                try {
                    const list = await env.LEADS.list({ prefix: 'lead:', limit: safeLimit });
                    for (const key of list.keys) {
                        if (!key.name.startsWith('lead:')) continue;
                        const val = await env.LEADS.get(key.name, 'json');
                        if (val) {
                            items.push({
                                leadId: val.leadId,
                                timestamp: val.timestamp || val.receivedAt,
                                clientName: val.clientName,
                                email: val.email,
                                phone: val.phone,
                                language: val.language,
                                source: val.source,
                                recorded: true
                            });
                        }
                    }
                } catch (e) {
                    return jsonResponse({ status: 'error', error: 'kv-list-failed' }, 500, cors);
                }
            }
            items.sort(function (a, b) {
                return (b.timestamp || '').localeCompare(a.timestamp || '');
            });
            return jsonResponse({ status: 'success', count: items.length, leads: items.slice(0, safeLimit) }, 200, cors);
        }

        // ---- Admin: list recent consents (Access-protected) --------------------
        if (request.method === 'GET' && (path === '/admin/consents' || path === '/api/admin/consents')) {
            const access = await verifyAdminAccess(request, env);
            if (!access.ok) {
                return jsonResponse({ status: 'error', error: access.reason }, access.status || 401, cors);
            }
            const limit = Number((new URL(request.url)).searchParams.get('limit') || '50');
            const safeLimit = Math.min(Math.max(limit, 1), 200);
            const items = [];
            if (env && env.LEADS) {
                try {
                    const list = await env.LEADS.list({ prefix: 'consent:', limit: safeLimit });
                    for (const key of list.keys) {
                        if (!key.name.startsWith('consent:')) continue;
                        const val = await env.LEADS.get(key.name, 'json');
                        if (val) {
                            items.push({
                                consentId: val.consentId,
                                timestamp: val.timestamp,
                                purpose: val.purpose,
                                policyVersion: val.policyVersion,
                                granted: val.granted,
                                language: val.language
                            });
                        }
                    }
                } catch (e) {
                    return jsonResponse({ status: 'error', error: 'kv-list-failed' }, 500, cors);
                }
            }
            items.sort(function (a, b) {
                return (b.timestamp || '').localeCompare(a.timestamp || '');
            });
            return jsonResponse({ status: 'success', count: items.length, consents: items.slice(0, safeLimit) }, 200, cors);
        }

        // ---- Contract delivery: full template text in the email body -------
        if (path === '/contract') {
            if (request.method !== 'POST') {
                return jsonResponse({ status: 'error', message: 'Method not allowed. Use POST.' }, 405, cors);
            }
            const origin = request.headers.get('Origin') || '';
            if (resolveAllowedOrigins(env).indexOf(origin) === -1) {
                return jsonResponse({ status: 'error', message: 'Origin not allowed' }, 403, cors);
            }
            if (Number(request.headers.get('Content-Length') || '0') > MAX_CONTRACT_BYTES) {
                return jsonResponse({ status: 'error', message: 'Payload too large' }, 413, cors);
            }
            let contractRaw;
            try { contractRaw = await request.text(); } catch (e) { contractRaw = ''; }
            if (!contractRaw || contractRaw.length > MAX_CONTRACT_BYTES) {
                return jsonResponse({ status: 'error', message: 'Invalid or oversized payload' }, 400, cors);
            }
            let body;
            try { body = JSON.parse(contractRaw); } catch (e) { return jsonResponse({ status: 'error', message: 'Invalid JSON payload' }, 400, cors); }
            if (!body || typeof body !== 'object' || Array.isArray(body)) {
                return jsonResponse({ status: 'error', message: 'Invalid JSON payload' }, 400, cors);
            }

            const to = cleanText(body.to, 160).toLowerCase();
            if (!to || contractRecipients(env).indexOf(to) === -1) {
                return jsonResponse({ status: 'error', message: 'Recipient not allowed' }, 403, cors);
            }

            const subject = cleanText(body.subject, 160) || 'S&R CoreSync — Official Contract';
            const text = String(body.text || '')
                .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
                .trim()
                .slice(0, MAX_CONTRACT_TEXT);
            if (text.length < 40) {
                return jsonResponse({ status: 'error', message: 'Contract text is too short' }, 422, cors);
            }

            const limit = await checkRateLimit(request, env);
            if (!limit.allowed) {
                return jsonResponse({ status: 'error', message: 'Too many requests. Please try again later.' },
                    429, Object.assign({}, cors, { 'Retry-After': String(limit.retryAfter || 60) }));
            }

            const attachPdf = body.attach !== false;
            const pdf = attachPdf ? await loadContractPdf(env, body.contractRef || to) : null;
            const delivered = await deliverEmail(env, to, subject, buildContractHtml(text), text, pdf);
            // No address in the log. `to` is allowlisted, so this was never a
            // client address, but logs should carry references, not identities:
            // the recipient is recoverable from the stored record.
            console.log('[LeadWorker] Contract delivery', cleanText(body.contractRef, 60) || 'no-ref',
                'ok=' + delivered.ok, delivered.provider || delivered.reason, 'pdf=' + !!pdf);
            if (!delivered.ok) {
                return jsonResponse({ status: 'error', message: 'Email provider unavailable', reason: delivered.reason }, 502, cors);
            }
            return jsonResponse({
                status: 'success',
                provider: delivered.provider,
                to: to,
                chars: text.length,
                attached: pdf ? pdf.filename : null
            }, 200, cors);
        }

        // ---- Intake assistant (phase 3) ---------------------------------------
        const intakeResponse = await handleIntakeRoute(request, env, ctx, path, cors);
        if (intakeResponse) return intakeResponse;

        // ---- Projects, client auth and private files (phase 2) ----------------
        const projectsResponse = await handleProjectsRoute(request, env, ctx, path, cors);
        if (projectsResponse) return projectsResponse;

        // ---- Consent logging endpoint (GDPR / AVG privacy consent) -----------
        // Minimum evidence only: purpose from a closed list, the policy version
        // the visitor saw, the decision, the page language and URL. No IP, no
        // user agent, no free text. `recorded` must reflect the write: a caller
        // that receives true will not retry, so claiming success without a
        // stored record would silently destroy the evidence.
        if (path === '/consent' || path === '/v1/consent' || path === '/api/consent') {
            if (request.method !== 'POST') {
                return jsonResponse({ status: 'error', error: 'method-not-allowed' }, 405, cors);
            }
            const limit = await checkRateLimit(request, env, 'consent');
            if (!limit.allowed) {
                return jsonResponse({ status: 'error', error: 'rate-limited' }, 429,
                    Object.assign({}, cors, { 'Retry-After': String(limit.retryAfter || 60) }));
            }
            const declaredLength = Number(request.headers.get('Content-Length') || '0');
            if (declaredLength > 8 * 1024) {
                return jsonResponse({ status: 'error', error: 'payload-too-large' }, 413, cors);
            }
            let raw;
            try {
                raw = await request.text();
            } catch (err) {
                return jsonResponse({ status: 'error', error: 'unable-to-read-body' }, 400, cors);
            }
            if (!raw || raw.length > 8 * 1024) {
                return jsonResponse({ status: 'error', error: 'invalid-or-oversized-payload' }, 400, cors);
            }
            let payload;
            try {
                payload = JSON.parse(raw);
            } catch (err) {
                return jsonResponse({ status: 'error', error: 'invalid-json-payload' }, 400, cors);
            }
            if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
                return jsonResponse({ status: 'error', error: 'invalid-json-payload' }, 400, cors);
            }

            const consent = normalizeConsent(payload, {
                language: payload.language,
                sourceUrl: payload.sourceUrl
            });
            if (!consent || consent.error) {
                return jsonResponse({ status: 'error', error: (consent && consent.error) || 'invalid-consent' },
                    422, cors);
            }

            const stored = await storeConsent(consent, env);
            if (!stored.ok) {
                return jsonResponse({ status: 'error', error: stored.reason, recorded: false }, 503, cors);
            }
            return jsonResponse({ status: 'success', consentId: stored.consentId, recorded: true }, 200, cors);
        }

        // ---- Only POST is accepted on the capture routes -------------------
        const captureRoutes = ['/lead', '/v1/lead', '/api/lead', '/v1/leads'];
        if (captureRoutes.indexOf(path) === -1) {
            return jsonResponse({ status: 'error', message: 'Not found' }, 404, cors);
        }

        if (request.method !== 'POST') {
            return jsonResponse({ status: 'error', message: 'Method not allowed. Use POST.' }, 405, cors);
        }

        // ---- Body size guard ------------------------------------------------
        const declaredLength = Number(request.headers.get('Content-Length') || '0');
        if (declaredLength > MAX_BODY_BYTES) {
            return jsonResponse({ status: 'error', message: 'Payload too large' }, 413, cors);
        }

        let raw;
        try {
            raw = await request.text();
        } catch (err) {
            return jsonResponse({ status: 'error', message: 'Unable to read request body' }, 400, cors);
        }
        if (!raw || raw.length > MAX_BODY_BYTES) {
            return jsonResponse({ status: 'error', message: 'Invalid or oversized payload' }, 400, cors);
        }

        let payload;
        try {
            payload = JSON.parse(raw);
        } catch (err) {
            return jsonResponse({ status: 'error', message: 'Invalid JSON payload' }, 400, cors);
        }
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
            return jsonResponse({ status: 'error', message: 'Invalid JSON payload' }, 400, cors);
        }

        // ---- Honeypot: bots fill hidden fields. Accept silently, store nothing.
        if (payload.website) {
            return jsonResponse({ status: 'success', leadId: 'LEAD-SR-RECEIVED', recorded: false }, 200, cors);
        }

        // ---- Bot protection (Cloudflare Turnstile, optional) ------------------
        // Soft-fail by default so the form keeps working before the site sends a
        // token; set TURNSTILE_ENFORCE=1 once the widget is live.
        const turnstile = await verifyTurnstile(
            payload.turnstileToken || payload['cf-turnstile-response'], request, env);
        if (!turnstile.ok) {
            if (String(env.TURNSTILE_ENFORCE || '') === '1') {
                return jsonResponse({
                    status: 'error',
                    message: 'Bot verification failed. Please reload and try again.',
                    reason: turnstile.reason
                }, 403, cors);
            }
            console.warn('[LeadWorker] turnstile soft-fail:', turnstile.reason);
        }

        // ---- Rate limiting ---------------------------------------------------
        const limit = await checkRateLimit(request, env);
        if (!limit.allowed) {
            return jsonResponse({
                status: 'error',
                message: 'Too many requests. Please try again later.'
            }, 429, Object.assign({}, cors, { 'Retry-After': String(limit.retryAfter || 60) }));
        }

        // ---- Normalise + validate ---------------------------------------------
        const lead = normalizeLead(payload);
        if (!isValidLead(lead)) {
            return jsonResponse({
                status: 'error',
                message: 'A name and at least one contact channel (email or phone) are required.'
            }, 422, cors);
        }

        // ---- Consent evidence attached to this request ------------------------
        // Invalid consent fails the request instead of being silently dropped:
        // the client asked us to rely on it. A storage failure does not lose the
        // lead; the response reports consentRecorded:false so the console can
        // follow up, and the lead itself is still durable.
        let consentStored = null;
        if (payload.consent !== undefined && payload.consent !== null) {
            const consent = normalizeConsent(payload.consent, {
                purpose: 'contact-form',
                policyVersion: CONSENT_POLICY_VERSION,
                language: lead.language,
                sourceUrl: lead.sourceUrl
            });
            if (!consent || consent.error) {
                return jsonResponse({ status: 'error', error: (consent && consent.error) || 'invalid-consent' },
                    422, cors);
            }
            consentStored = await storeConsent(Object.assign({ leadId: lead.leadId }, consent), env);
        }

        // ---- Persist + relay ---------------------------------------------------
        const persistedD1 = await persistLeadD1(lead, env);
        const stored = await persistLead(lead, env);
        // External notification channels receive only a non-sensitive reference
        // and routing labels. Names, contact details, notes and source URLs stay
        // in D1/KV and are not copied to email, Telegram, or automation relays.
        const notice = {
            leadId: lead.leadId,
            package: lead.package,
            language: lead.language,
            channel: lead.channel
        };
        const relayed = await relayToWebhooks(notice, env, ctx);
        const telegram = await sendTelegram(notice, env);
        // The webhook relay is the independent second channel: if Telegram is
        // down but the relay delivered, the lead did reach a human.
        const announce = (telegram && telegram.ok) ? 'sent'
            : ((relayed && relayed.dispatched > 0) ? 'sent:webhook'
                : ('failed:' + ((telegram && telegram.reason) || 'unknown')));
        await markNotified(env, lead.leadId, announce);
        await notifyByEmail(notice, env, ctx);
        if (consentStored && !consentStored.ok) {
            console.warn('[LeadWorker] consent not stored', lead.leadId, consentStored.reason);
        }

        console.log('[LeadWorker] Lead captured', lead.leadId, 'stored=' + stored.stored,
            'd1=' + persistedD1, 'dispatched=' + relayed.dispatched,
            'telegram=' + (telegram && telegram.ok ? 'sent' : (telegram && telegram.reason) || 'no'));

        return jsonResponse({
            status: 'success',
            leadId: lead.leadId,
            recorded: stored.stored || persistedD1,
            stored: stored.stored,
            durable: persistedD1,
            dispatched: relayed.dispatched,
            announced: announce,
            consentRecorded: !!(consentStored && consentStored.ok),
            timestamp: lead.receivedAt
        }, 200, cors);
    }
};
