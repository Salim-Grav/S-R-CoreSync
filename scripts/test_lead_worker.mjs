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
 * S&R CoreSync Intelligent Solutions - Connected Systems - Cloudflare Worker test harness
 * Runs the worker handler against mock Request/Response objects without
 * requiring wrangler or a network connection.
 *
 * Usage: node scripts/test_lead_worker.mjs
 */
import worker from '../workers/sr-lead-capture/src/index.js';

let passed = 0;
let failed = 0;

function assert(name, condition, detail) {
    if (condition) {
        passed++;
        console.log(`  PASS  ${name}`);
    } else {
        failed++;
        console.log(`  FAIL  ${name}${detail ? ' -> ' + detail : ''}`);
    }
}

// --- Mock KV ---------------------------------------------------------------
const kvStore = new Map();
const kv = {
    async get(key, type) {
        if (!kvStore.has(key)) return type === 'json' ? null : null;
        const v = kvStore.get(key);
        return type === 'json' ? JSON.parse(v) : v;
    },
    async put(key, value) { kvStore.set(key, value); }
};

// --- Minimal in-memory D1 ---------------------------------------------------
// Implements only the statements the identity layer issues, so the HTTP tests
// can walk the real code path (code -> session -> membership) without wrangler.
class FakeD1 {
    constructor() {
        this.principals = [];
        this.codes = [];
        this.sessions = [];
        this.projects = [];
        this.memberships = [];
        this.events = [];
        this.files = [];
    }
    prepare(sql) {
        const db = this;
        return {
            args: [],
            bind(...args) { this.args = args; return this; },
            async first() { return db.first(sql, this.args); },
            async all() { return { results: db.all(sql, this.args) }; },
            async run() { db.run(sql, this.args); return { meta: { changes: 1 } }; }
        };
    }
    first(sql, args) {
        if (sql.startsWith('SELECT principal_id FROM principals')) {
            return this.principals.find(p => p.issuer === args[0] && p.subject === args[1]) || null;
        }
        if (sql.startsWith('SELECT code_id, code_hash')) {
            return this.codes
                .filter(c => c.email === args[0] && !c.consumed_at)
                .sort((a, b) => b.created_at.localeCompare(a.created_at))[0] || null;
        }
        if (sql.startsWith('SELECT s.session_hash')) {
            const session = this.sessions.find(s => s.session_hash === args[0] && !s.revoked_at);
            if (!session) return null;
            const principal = this.principals.find(p => p.principal_id === session.principal_id);
            if (!principal) return null;
            return Object.assign({}, session, principal);
        }
        if (sql.startsWith('SELECT membership_id, role')) {
            return this.memberships.find(m => m.project_id === args[0]
                && m.principal_issuer === args[1] && m.principal_subject === args[2]
                && !m.revoked_at) || null;
        }
        if (sql.startsWith('SELECT file_id, project_id')) {
            return this.files.find(f => f.file_id === args[0]) || null;
        }
        if (sql.startsWith('SELECT file_id, project_id, scan_status')) {
            return this.files.find(f => f.file_id === args[0]) || null;
        }
        if (sql.startsWith('SELECT * FROM projects')) {
            return this.projects.find(p => p.project_id === args[0]) || null;
        }
        return null;
    }
    all(sql, args) {
        if (sql.startsWith('SELECT p.project_id')) {
            return this.projects
                .filter(project => this.memberships.some(m => m.project_id === project.project_id
                    && m.principal_issuer === args[0] && m.principal_subject === args[1] && !m.revoked_at))
                .map(project => {
                    const membership = this.memberships.find(m => m.project_id === project.project_id
                        && m.principal_issuer === args[0] && m.principal_subject === args[1] && !m.revoked_at);
                    return Object.assign({}, project, { role: membership.role });
                });
        }
        if (sql.startsWith('SELECT file_id, original_name')) {
            return this.files.filter(f => f.project_id === args[0] && f.scan_status !== args[1]);
        }
        if (sql.startsWith('SELECT consent_id')) return [];
        if (sql.startsWith('SELECT event_id')) {
            return this.events.filter(e => e.project_id === args[0]);
        }
        if (sql.startsWith('SELECT file_id, object_key')) {
            return this.files.filter(f => !f.deleted_at && f.delete_after && f.delete_after < args[0]);
        }
        return [];
    }
    run(sql, args) {
        if (sql.startsWith('INSERT INTO principals')) {
            const existing = this.principals.find(p => p.issuer === args[1] && p.subject === args[2]);
            if (existing) {
                existing.email_verified = 1;
                existing.last_seen_at = args[6];
                return;
            }
            this.principals.push({
                principal_id: args[0], issuer: args[1], subject: args[2], email: args[3],
                email_verified: 1, created_at: args[4], last_seen_at: args[5]
            });
            return;
        }
        if (sql.startsWith('INSERT INTO login_codes')) {
            this.codes.push({
                code_id: args[0], email: args[1], code_hash: args[2], attempts: 0,
                expires_at: args[3], consumed_at: null, created_at: args[4]
            });
            return;
        }
        if (sql.startsWith('UPDATE login_codes SET attempts')) {
            const code = this.codes.find(c => c.code_id === args[0]);
            if (code) code.attempts += 1;
            return;
        }
        if (sql.startsWith('UPDATE login_codes SET consumed_at')) {
            const code = this.codes.find(c => c.code_id === args[1]);
            if (code) code.consumed_at = args[0];
            return;
        }
        if (sql.startsWith('INSERT INTO sessions')) {
            this.sessions.push({
                session_hash: args[0], principal_id: args[1], created_at: args[2],
                expires_at: args[3], revoked_at: null
            });
            return;
        }
        if (sql.startsWith('UPDATE sessions SET revoked_at')) {
            const session = this.sessions.find(s => s.session_hash === args[1]);
            if (session) session.revoked_at = args[0];
            return;
        }
        if (sql.startsWith('INSERT INTO project_access_events')) {
            this.events.push({ event_id: args[0], project_id: args[1], actor_issuer: args[2], actor_subject: args[3], action: args[4], target_file_id: args[5], created_at: args[6] });
            return;
        }
        if (sql.startsWith('UPDATE project_files')) {
            const file = this.files.find(f => f.file_id === args[args.length - 1]);
            if (file) { file.scan_status = args[0]; file.deleted_at = args[1]; }
            return;
        }
    }
}

// --- Mock webhook target ---------------------------------------------------
const relayed = [];
globalThis.fetch = async (url, init) => {
    if (typeof url === 'string' && url.includes('hook.example.com')) {
        relayed.push({ url, body: init && init.body });
        return new Response('ok', { status: 200 });
    }
    return new Response('unexpected', { status: 500 });
};

const env = {
    ALLOWED_ORIGINS: 'https://sr-coresync.com,https://www.sr-coresync.com',
    LEAD_WEBHOOK_URLS: 'https://hook.example.com/leads',
    NOTIFY_EMAIL: 'info@sr-coresync.com',
    LEADS: kv
};

const ORIGIN = 'https://sr-coresync.com';

function req(path, options = {}) {
    return new Request(`https://api.sr-coresync.com${path}`, {
        method: options.method || 'GET',
        headers: Object.assign(
            { 'Origin': ORIGIN, 'CF-Connecting-IP': options.ip || '1.2.3.4' },
            options.headers || {}
        ),
        body: options.body
    });
}

async function run() {
    console.log('='.repeat(64));
    console.log('S&R Lead Capture Worker - Test Suite');
    console.log('='.repeat(64));

    // 1. Health probe ---------------------------------------------------------
    let res = await worker.fetch(req('/health'), env, {});
    let body = await res.json();
    assert('GET /health returns 200', res.status === 200, `got ${res.status}`);
    assert('GET /health reports service name', body.service === 'sr-lead-capture');
    assert('GET /health reports kv binding', body.kv === true);

    // 2. CORS preflight --------------------------------------------------------
    res = await worker.fetch(req('/lead', { method: 'OPTIONS' }), env, {});
    assert('OPTIONS returns 204', res.status === 204, `got ${res.status}`);
    assert('OPTIONS echoes the allowed origin',
        res.headers.get('Access-Control-Allow-Origin') === ORIGIN);

    // 3. Valid lead -----------------------------------------------------------
    const validLead = {
        clientName: 'Ahmed Al Mansouri',
        companyName: 'Delta Trading BV',
        email: 'ahmed@delta.example',
        phone: '+31612345678',
        advisor: 'salim',
        notes: 'ERP migration inquiry',
        language: 'en',
        sourceUrl: 'https://sr-coresync.com/en/index.html'
    };
    res = await worker.fetch(req('/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validLead)
    }), env, {});
    body = await res.json();
    assert('POST valid lead returns 200', res.status === 200, `got ${res.status}`);
    assert('POST valid lead reports success', body.status === 'success');
    assert('POST valid lead returns a leadId', /^LEAD-SR-\d{8}-[A-Z0-9]{4}$/.test(body.leadId || ''), body.leadId);
    assert('POST valid lead is persisted in KV', body.recorded === true);
    assert('POST valid lead is relayed to the webhook', body.dispatched === 1, `got ${body.dispatched}`);
    assert('a relayed lead counts as announced without telegram',
        body.announced === 'sent:webhook', String(body.announced));
    assert('Webhook received the sanitized payload', relayed.length === 1 && typeof relayed[0].body === 'string' && relayed[0].body.length > 0);

    // 3b. Consent attached to the lead (the contact form checkbox) ------------
    res = await worker.fetch(req('/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({}, validLead, {
            email: 'consent@delta.example',
            consent: { granted: true, policyVersion: '2026-12-04' }
        }))
    }), env, {});
    body = await res.json();
    assert('Lead with consent is accepted', res.status === 200, `got ${res.status}`);
    assert('Lead response reports the stored consent', body.consentRecorded === true);
    const leadConsent = [...kvStore.keys()]
        .filter(k => k.startsWith('consent:'))
        .map(k => JSON.parse(kvStore.get(k)))
        .find(c => c.leadId === body.leadId);
    assert('Consent record links the lead', !!leadConsent);
    assert('Lead consent defaults to the contact-form purpose',
        leadConsent && leadConsent.purpose === 'contact-form');

    // A lead asking us to rely on consent we cannot describe must fail, not pass silently.
    res = await worker.fetch(req('/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({}, validLead, {
            email: 'badconsent@delta.example',
            consent: { granted: true, purpose: 'made-up', policyVersion: '2026-12-04' }
        }))
    }), env, {});
    assert('Lead with an invalid consent purpose returns 422', res.status === 422, `got ${res.status}`);

    // 4. Consent logging ---------------------------------------------------------
    const consentPayload = {
        purpose: 'contact-form',
        granted: true,
        policyVersion: '2026-12-04',
        language: 'ar',
        sourceUrl: 'https://sr-coresync.com/ar/index.html'
    };
    res = await worker.fetch(req('/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(consentPayload)
    }), env, {});
    body = await res.json();
    assert('POST consent returns 200', res.status === 200, `got ${res.status}`);
    assert('POST consent reports success', body.status === 'success');
    assert('POST consent returns a consentId', /^CONSENT-SR-/.test(body.consentId || ''), body.consentId);
    assert('POST consent reports recorded', body.recorded === true);

    const storedConsent = kvStore.has('consent:' + body.consentId)
        ? JSON.parse(kvStore.get('consent:' + body.consentId))
        : null;
    assert('Consent record is stored', !!storedConsent);
    assert('Consent record keeps the policy version',
        storedConsent && storedConsent.policyVersion === '2026-12-04');
    assert('Consent record keeps the purpose', storedConsent && storedConsent.purpose === 'contact-form');
    assert('Consent record stores no IP address', storedConsent && !('ip' in storedConsent));
    assert('Consent record stores no user agent', storedConsent && !('ua' in storedConsent));

    // A free-text purpose is refused: the vocabulary is closed.
    res = await worker.fetch(req('/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purpose: 'anything-i-like', granted: true, policyVersion: '2026-12-04' })
    }), env, {});
    body = await res.json();
    assert('POST consent with an unknown purpose returns 422',
        res.status === 422 && body.error === 'purpose-not-allowed', `got ${res.status} ${body.error}`);

    // The policy version is part of the evidence; without it the record is useless.
    res = await worker.fetch(req('/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purpose: 'contact-form', granted: true })
    }), env, {});
    body = await res.json();
    assert('POST consent without a policy version returns 422',
        res.status === 422 && body.error === 'policy-version-required', `got ${res.status} ${body.error}`);

    // Consent without a KV binding must not claim success: the caller would stop retrying.
    res = await worker.fetch(req('/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(consentPayload)
    }), Object.assign({}, env, { LEADS: null }), {});
    body = await res.json();
    assert('POST consent without KV returns 503', res.status === 503, `got ${res.status}`);
    assert('POST consent without KV reports recorded=false', body.recorded === false);

    // Consent without purpose should fail
    res = await worker.fetch(req('/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ granted: true })
    }), env, {});
    assert('POST consent without purpose returns 422', res.status === 422, `got ${res.status}`);

    // Consent GET should fail
    res = await worker.fetch(req('/consent', { method: 'GET' }), env, {});
    assert('GET /consent returns 405', res.status === 405, `got ${res.status}`);

    // The admin console is served by the worker itself, behind Access.
    res = await worker.fetch(req('/admin'), env, {});
    assert('GET /admin is gated by Access when unconfigured', res.status === 503, `got ${res.status}`);
    body = await res.json();
    assert('GET /admin explains the missing Access config',
        body.error === 'access-auth-not-configured', body.error);

    const accessConfigured = Object.assign({}, env, {
        ACCESS_TEAM_ISSUER: 'https://team.cloudflareaccess.com',
        ACCESS_AUDIENCE: 'aud-tag',
        ACCESS_ADMIN_EMAILS: 'owner@example.com'
    });
    res = await worker.fetch(req('/admin'), accessConfigured, {});
    assert('GET /admin requires the Access assertion', res.status === 401, `got ${res.status}`);

    // 4b. Stored payload must not carry HTML -----------------------------------
    res = await worker.fetch(req('/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientName: '<script>alert(1)</script>Bob', email: 'b@example.com' })
    }), env, { });
    await res.json();
    const stored = JSON.parse(kvStore.get('lead:' + [...kvStore.keys()].find(k => k.startsWith('lead:LEAD')).split('lead:')[1]));
    assert('HTML is stripped from the stored name', !stored.clientName.includes('<script>'),
        stored.clientName);

    // 5. Invalid JSON ---------------------------------------------------------
    res = await worker.fetch(req('/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{not json'
    }), env, {});
    assert('POST invalid JSON returns 400', res.status === 400, `got ${res.status}`);

    // 6. Missing contact channel ----------------------------------------------
    res = await worker.fetch(req('/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientName: 'No Contact' })
    }), env, {});
    assert('POST lead without contact returns 422', res.status === 422, `got ${res.status}`);

    // 7. Short name ------------------------------------------------------------
    res = await worker.fetch(req('/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientName: 'A', email: 'a@example.com' })
    }), env, {});
    assert('POST lead with a 1-char name returns 422', res.status === 422, `got ${res.status}`);

    // 8. Honeypot --------------------------------------------------------------
    const before = kvStore.size;
    res = await worker.fetch(req('/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientName: 'Bot', email: 'bot@spam.example', website: 'http://spam' })
    }), env, {});
    body = await res.json();
    assert('Honeypot lead returns 200 (silent accept)', res.status === 200);
    assert('Honeypot lead is NOT persisted', body.recorded === false);
    assert('Honeypot lead does not grow the KV store', kvStore.size === before);

    // 9. Wrong method ----------------------------------------------------------
    res = await worker.fetch(req('/lead', { method: 'GET' }), env, {});
    assert('GET /lead returns 405', res.status === 405, `got ${res.status}`);

    // 10. Unknown route ---------------------------------------------------------
    res = await worker.fetch(req('/nope', { method: 'POST' }), env, {});
    assert('POST unknown route returns 404', res.status === 404, `got ${res.status}`);

    // 11. Oversized body --------------------------------------------------------
    res = await worker.fetch(req('/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientName: 'X', email: 'x@example.com', notes: 'A'.repeat(20000) })
    }), env, {});
    assert('Oversized payload is rejected', res.status === 413 || res.status === 400, `got ${res.status}`);

    // 12. Rate limiting ----------------------------------------------------------
    let limited = false;
    for (let i = 0; i < 12; i++) {
        const r = await worker.fetch(req('/lead', {
            method: 'POST',
            ip: '9.9.9.9',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ clientName: 'Rate Test ' + i, email: 'r@example.com' })
        }), env, {});
        if (r.status === 429) { limited = true; break; }
    }
    assert('Rate limiter blocks after 8 attempts', limited);

    // 13. Disallowed origin -------------------------------------------------------
    res = await worker.fetch(new Request('https://api.sr-coresync.com/lead', {
        method: 'OPTIONS',
        headers: { 'Origin': 'https://evil.example.com' }
    }), env, {});
    assert('Disallowed origin receives no CORS grant',
        res.headers.get('Access-Control-Allow-Origin') === null);

    // 13b. Health must report the mail channel honestly ---------------------------
    body = await (await worker.fetch(req('/health'), env, {})).json();
    assert('health reports no mail channel when unconfigured',
        body.emailChannel === 'none' && body.email === false,
        JSON.stringify({ channel: body.emailChannel, email: body.email }));
    assert('health reports the D1 binding state', body.d1 === false);
    assert('health reports the Turnstile state', body.turnstile === 'off');

    body = await (await worker.fetch(req('/health'),
        Object.assign({}, env, { RESEND_API_KEY: 're_test' }), {})).json();
    assert('health reports resend once the key exists',
        body.emailChannel === 'resend' && body.email === true, body.emailChannel);

    body = await (await worker.fetch(req('/health'),
        Object.assign({}, env, { BREVO_API_KEY: 'x', RESEND_API_KEY: 're_test' }), {})).json();
    assert('health prefers resend when both keys exist', body.emailChannel === 'resend', body.emailChannel);

    body = await (await worker.fetch(req('/health'),
        Object.assign({}, env, { BREVO_API_KEY: 'x' }), {})).json();
    assert('health falls back to brevo alone', body.emailChannel === 'brevo', body.emailChannel);

    // 13c. Telegram notifier (zero-DNS notification path) -------------------------
    let telegramCalls = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, init) => {
        if (typeof url === 'string' && url.includes('api.telegram.org')) {
            telegramCalls.push({ url, body: init && init.body });
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }
        return originalFetch(url, init);
    };

    body = await (await worker.fetch(req('/health'), env, {})).json();
    assert('health reports telegram=off without secrets', body.telegram === 'off', body.telegram);
    assert('health leaves verification null unless asked', body.telegramVerified === null);

    const tgEnv = Object.assign({}, env, {
        TELEGRAM_BOT_TOKEN: '123:TEST',
        TELEGRAM_CHAT_ID: '-100123'
    });
    body = await (await worker.fetch(req('/health'), tgEnv, {})).json();
    assert('health reports telegram=on with secrets', body.telegram === 'on', body.telegram);
    assert('on is not a validity claim', body.telegramVerified === null);

    body = await (await worker.fetch(req('/health?deep=1'), tgEnv, {})).json();
    assert('deep mode fills telegramVerified', typeof body.telegramVerified === 'boolean',
        String(body.telegramVerified));

    body = await (await worker.fetch(req('/notify/check'), tgEnv, {})).json();
    assert('/notify/check is gated by Cloudflare Access when unconfigured',
        body.reason === 'access-auth-not-configured' || (body.configured === true && typeof body.ok === 'boolean'));

    telegramCalls = [];
    res = await worker.fetch(req('/lead', {
        method: 'POST',
        ip: '7.7.7.7',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            clientName: 'Telegram Probe',
            phone: '+31600000001',
            notes: 'ping'
        })
    }), tgEnv, {});
    assert('lead accepted with telegram configured', res.status === 200, `got ${res.status}`);
    assert('telegram was called exactly once', telegramCalls.length === 1, `calls=${telegramCalls.length}`);
    assert('telegram payload is redacted and non-empty',
        (telegramCalls[0] || {}).body && !telegramCalls[0].body.includes('+31600000001'));
    assert('telegram payload never leaks the token in the body',
        (telegramCalls[0] || {}).body && !telegramCalls[0].body.includes('123:TEST'));

    globalThis.fetch = originalFetch;

    // 13d. Weekly digest -------------------------------------------------------
    res = await worker.fetch(req('/digest'), { ALLOWED_ORIGINS: env.ALLOWED_ORIGINS }, {});
    assert('/digest without KV returns 503', res.status === 503, `got ${res.status}`);

    res = await worker.fetch(req('/digest'), env, {});
    body = await res.json();
    assert('/digest without Access config reports access-auth-not-configured',
        body.sent === false && (body.reason === 'access-auth-not-configured' || body.reason === 'telegram-not-configured'), JSON.stringify(body));
    if (body.digest) {
        assert('/digest returns the counts even when it cannot send',
            typeof body.digest.week === 'number' && typeof body.digest.total === 'number');
    }

    telegramCalls = [];
    globalThis.fetch = async (url, init) => {
        if (typeof url === 'string' && url.includes('api.telegram.org')) {
            telegramCalls.push({ url, body: init && init.body });
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }
        return originalFetch(url, init);
    };
    res = await worker.fetch(req('/digest'), Object.assign({}, env, {
        TELEGRAM_BOT_TOKEN: '123:TEST', TELEGRAM_CHAT_ID: '-100123'
    }), {});
    body = await res.json();
    assert('/digest is gated by Access when unconfigured', body.sent === false && body.reason === 'access-auth-not-configured', JSON.stringify(body));

    res = await worker.fetch(req('/digest'), Object.assign({}, env, {
        TELEGRAM_BOT_TOKEN: '123:TEST', TELEGRAM_CHAT_ID: '-100123'
    }), {});
    body = await res.json();
    assert('/digest remains gated on repeat call without Access',
        body.sent === false && body.reason === 'access-auth-not-configured', JSON.stringify(body));
    globalThis.fetch = originalFetch;

    // 14. VAT calculator (replaces the dead api.coresync.eu) ----------------------
    res = await worker.fetch(req('/tax', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: 100, rate: 21 })
    }), env, {});
    body = await res.json();
    assert('POST /tax exclusive returns 200', res.status === 200, `got ${res.status}`);
    assert('exclusive: net 100 -> vat 21 -> gross 121',
        body.net === 100 && body.vat === 21 && body.gross === 121,
        JSON.stringify(body));

    res = await worker.fetch(req('/tax', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: 121, rate: 21, mode: 'inclusive' })
    }), env, {});
    body = await res.json();
    assert('inclusive: gross 121 -> net 100 / vat 21',
        body.net === 100 && body.vat === 21 && body.gross === 121,
        JSON.stringify(body));

    res = await worker.fetch(req('/tax', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: 1234.56, rate: 9 })
    }), env, {});
    body = await res.json();
    assert('9% rate rounds to cents (1234.56 -> 111.11 vat)',
        body.vat === 111.11 && body.gross === 1345.67, JSON.stringify(body));

    res = await worker.fetch(req('/tax', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: -5 })
    }), env, {});
    assert('negative amount is rejected with 422', res.status === 422, `got ${res.status}`);

    res = await worker.fetch(req('/tax', { method: 'GET' }), env, {});
    assert('GET /tax returns 405', res.status === 405, `got ${res.status}`);

    // 15. Payment webhook ---------------------------------------------------------
    res = await worker.fetch(req('/pay/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: 'tr_123456' })
    }), env, {});
    assert('Mollie webhook without a key returns 503', res.status === 503, `got ${res.status}`);

    const stripeEnv = Object.assign({}, env, { STRIPE_WEBHOOK_SECRET: 'whsec_test_secret' });
    const goodPayload = JSON.stringify({ id: 'evt_1', type: 'payment_intent.succeeded',
        data: { object: { id: 'pi_1', amount_total: 5455, currency: 'eur' } } });
    const ts = Math.floor(Date.now() / 1000);
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('whsec_test_secret'),
        { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(ts + '.' + goodPayload));
    const sig = Array.from(new Uint8Array(mac)).map(b => b.toString(16).padStart(2, '0')).join('');

    res = await worker.fetch(req('/pay/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Stripe-Signature': `t=${ts},v1=deadbeef` },
        body: goodPayload
    }), stripeEnv, {});
    assert('Stripe webhook with a bad signature returns 401', res.status === 401, `got ${res.status}`);

    res = await worker.fetch(req('/pay/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Stripe-Signature': `t=${ts},v1=${sig}` },
        body: goodPayload
    }), stripeEnv, {});
    body = await res.json();
    assert('Stripe webhook with a valid signature returns 200', res.status === 200, `got ${res.status}`);
    assert('valid Stripe event is recorded in KV',
        [...kvStore.keys()].some(k => k === 'payment:stripe:evt_1'));

    const staleTs = ts - 900;
    const staleMac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(staleTs + '.' + goodPayload));
    const staleSig = Array.from(new Uint8Array(staleMac)).map(b => b.toString(16).padStart(2, '0')).join('');
    res = await worker.fetch(req('/pay/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Stripe-Signature': `t=${staleTs},v1=${staleSig}` },
        body: goodPayload
    }), stripeEnv, {});
    assert('replayed Stripe event (>5 min) is rejected', res.status === 400, `got ${res.status}`);

    // 15. Phase 2 gates ----------------------------------------------------------
    res = await worker.fetch(req('/portal'), env, {});
    assert('portal is 503 while PROJECTS_ENABLED is off', res.status === 503, `got ${res.status}`);

    res = await worker.fetch(req('/api/projects'), env, {});
    body = await res.json();
    assert('projects API is disabled by default',
        res.status === 503 && body.error === 'projects-not-enabled', `got ${res.status} ${body.error}`);

    res = await worker.fetch(req('/auth/request-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'client@example.com' })
    }), env, {});
    assert('auth API is disabled by default', res.status === 503, `got ${res.status}`);

    const projectsEnv = Object.assign({}, env, { PROJECTS_ENABLED: '1' });
    res = await worker.fetch(req('/portal'), projectsEnv, {});
    assert('portal renders when the feature is enabled', res.status === 200
        && (res.headers.get('Content-Type') || '').indexOf('text/html') === 0,
        `got ${res.status}`);

    res = await worker.fetch(req('/api/projects'), projectsEnv, {});
    body = await res.json();
    assert('projects API needs a D1 binding',
        res.status === 503 && body.error === 'no-d1-binding', `got ${res.status} ${body.error}`);

    const projectsDb = Object.assign({}, projectsEnv, {
        DB: {},
        SESSION_SECRET: 'test-secret-that-is-long-enough-for-hmac'
    });
    res = await worker.fetch(req('/api/projects'), projectsDb, {});
    assert('projects API without a session is 401', res.status === 401, `got ${res.status}`);

    res = await worker.fetch(req('/api/files/fil_0123456789ab'), projectsDb, {});
    assert('file route without a session is 401', res.status === 401, `got ${res.status}`);

    res = await worker.fetch(req('/auth/request-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Origin': 'https://api.sr-coresync.com' },
        body: JSON.stringify({ email: 'not-an-email' })
    }), projectsDb, {});
    assert('request-code rejects a malformed email', res.status === 422, `got ${res.status}`);

    res = await worker.fetch(req('/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Origin': 'https://api.sr-coresync.com' },
        body: JSON.stringify({ email: 'client@example.com', code: '12' })
    }), projectsDb, {});
    assert('verify rejects a malformed code', res.status === 422, `got ${res.status}`);

    res = await worker.fetch(req('/auth/me'), projectsDb, {});
    assert('auth/me without a session is 401', res.status === 401, `got ${res.status}`);

    // 16. Client identity: code -> session -> membership ---------------------
    const secret = 'test-secret-that-is-long-enough-for-hmac';
    const db = new FakeD1();
    const idEnv = Object.assign({}, env, { PROJECTS_ENABLED: '1', DB: db, SESSION_SECRET: secret });
    const email = 'client@example.com';
    const code = '123456';

    async function hmacHex(key, message) {
        const imported = await crypto.subtle.importKey(
            'raw', new TextEncoder().encode(key),
            { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const sig = await crypto.subtle.sign('HMAC', imported, new TextEncoder().encode(message));
        return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
    }

    const now = new Date();
    db.codes.push({
        code_id: 'otp_test',
        email: email,
        code_hash: await hmacHex(secret, email + ':' + code),
        attempts: 0,
        expires_at: new Date(now.getTime() + 600000).toISOString(),
        consumed_at: null,
        created_at: now.toISOString()
    });

    res = await worker.fetch(req('/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Origin': 'https://api.sr-coresync.com' },
        body: JSON.stringify({ email: email, code: code })
    }), idEnv, {});
    body = await res.json();
    assert('verify accepts the issued code', res.status === 200 && body.status === 'ok', `got ${res.status} ${body.error}`);
    const setCookie = res.headers.get('Set-Cookie') || '';
    assert('session cookie is HttpOnly, Secure and SameSite=Lax',
        setCookie.indexOf('__Host-sr_session=') === 0
        && setCookie.indexOf('HttpOnly') !== -1
        && setCookie.indexOf('Secure') !== -1
        && setCookie.indexOf('SameSite=Lax') !== -1, setCookie);
    const sessionToken = setCookie.split(';')[0].split('=')[1];
    assert('session token is long', sessionToken && sessionToken.length === 64, sessionToken && sessionToken.length);

    res = await worker.fetch(req('/api/projects', { headers: { 'Cookie': '__Host-sr_session=' + sessionToken } }), idEnv, {});
    body = await res.json();
    assert('a fresh client sees no projects', res.status === 200 && body.projects.length === 0,
        `got ${res.status}`);

    db.projects.push({
        project_id: 'prj_aaaaaaaaaaaa', lead_id: null, service_key: 'cloud-software',
        status: 'intake', created_at: now.toISOString(), updated_at: now.toISOString(), retention_until: null
    });
    db.memberships.push({
        membership_id: 'mem_aaaaaaaaaaaa', project_id: 'prj_aaaaaaaaaaaa',
        principal_issuer: 'sr-otp', principal_subject: email, role: 'client',
        assigned_by_issuer: 'cf-access', assigned_by_subject: 'owner@example.com',
        created_at: now.toISOString(), revoked_at: null
    });
    db.projects.push({
        project_id: 'prj_bbbbbbbbbbbb', lead_id: null, service_key: 'ecommerce',
        status: 'intake', created_at: now.toISOString(), updated_at: now.toISOString(), retention_until: null
    });

    res = await worker.fetch(req('/api/projects', { headers: { 'Cookie': '__Host-sr_session=' + sessionToken } }), idEnv, {});
    body = await res.json();
    assert('a client sees exactly the assigned project', body.projects.length === 1
        && body.projects[0].project_id === 'prj_aaaaaaaaaaaa', JSON.stringify(body.projects));

    res = await worker.fetch(req('/api/projects/prj_aaaaaaaaaaaa', { headers: { 'Cookie': '__Host-sr_session=' + sessionToken } }), idEnv, {});
    assert('a member can open the project', res.status === 200, `got ${res.status}`);

    res = await worker.fetch(req('/api/projects/prj_bbbbbbbbbbbb', { headers: { 'Cookie': '__Host-sr_session=' + sessionToken } }), idEnv, {});
    assert('changing the project id does not grant access', res.status === 404, `got ${res.status}`);

    res = await worker.fetch(req('/auth/me', { headers: { 'Cookie': '__Host-sr_session=' + sessionToken } }), idEnv, {});
    body = await res.json();
    assert('auth/me returns the signed-in client', body.email === email && body.staff === false);

    res = await worker.fetch(req('/auth/logout', {
        method: 'POST',
        headers: { 'Cookie': '__Host-sr_session=' + sessionToken, 'Origin': 'https://api.sr-coresync.com' }
    }), idEnv, {});
    assert('logout clears the cookie', res.status === 200
        && (res.headers.get('Set-Cookie') || '').indexOf('Max-Age=0') !== -1);

    res = await worker.fetch(req('/api/projects', { headers: { 'Cookie': '__Host-sr_session=' + sessionToken } }), idEnv, {});
    assert('a revoked session is rejected', res.status === 401, `got ${res.status}`);

    console.log('='.repeat(64));
    console.log(`RESULT: ${passed} passed, ${failed} failed`);
    console.log('='.repeat(64));
    process.exit(failed ? 1 : 0);
}

run().catch(err => {
    console.error('Test harness crashed:', err);
    process.exit(1);
});
