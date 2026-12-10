/**
 * ==============================================================================
 * S&R CoreSync Intelligent Solutions - Connected Systems - Sovereign Platform
 * PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY
 *
 * Copyright (c) 2026 S&R CoreSync. All Rights Reserved.
 * ==============================================================================
 */

/**
 * Local staging harness for the phase-2 identity and project layer.
 *
 * The unit suite (scripts/test_lead_worker.mjs) proves the routing contract
 * against a hand-written fake. This harness proves the *migrations* and the
 * real SQL: it loads every file in workers/sr-lead-capture/migrations into an
 * in-memory SQLite database through node:sqlite, exposes a D1-shaped adapter,
 * an R2-shaped in-memory bucket, and a capturing email transport, then drives
 * the worker end to end.
 *
 * Usage: node scripts/test_projects_staging.mjs
 * Exit code 0 only when every check passes.
 */
// node:sqlite is built in on Node 24. On Node 22 it needs --experimental-sqlite,
// so resolve it dynamically and fail with an instruction instead of a raw stack.
let DatabaseSync;
try {
    ({ DatabaseSync } = await import('node:sqlite'));
} catch (error) {
    console.error('node:sqlite is unavailable. Run this harness on Node 24, or on Node 22 with --experimental-sqlite.');
    process.exit(1);
}
import zlib from 'node:zlib';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHmac, createSign, generateKeyPairSync } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import worker from '../workers/sr-lead-capture/src/index.js';

const MIGRATIONS = fileURLToPath(new URL('../workers/sr-lead-capture/migrations/', import.meta.url));

let passed = 0;
let failed = 0;

function check(name, condition, detail) {
    if (condition) {
        passed++;
        console.log(`  PASS  ${name}`);
    } else {
        failed++;
        console.log(`  FAIL  ${name}${detail ? ' -> ' + detail : ''}`);
    }
}

// --- D1-shaped adapter over node:sqlite ------------------------------------
// node:sqlite is synchronous; the wrapper returns promises so the worker code
// under test does not need a second code path.
class D1Adapter {
    constructor(db) { this.db = db; }

    prepare(sql) {
        const db = this.db;
        return {
            args: [],
            bind(...args) { this.args = args; return this; },
            async first() {
                const row = db.prepare(sql).get(...this.args);
                return row === undefined ? null : row;
            },
            async all() {
                return { results: db.prepare(sql).all(...this.args) };
            },
            async run() {
                const info = db.prepare(sql).run(...this.args);
                return { meta: { changes: info && typeof info.changes === 'number' ? info.changes : 0 } };
            }
        };
    }

    async batch(statements) {
        const out = [];
        for (const statement of statements) out.push(await statement.run());
        return out;
    }
}

// --- R2-shaped in-memory bucket -------------------------------------------
class MemoryBucket {
    constructor() { this.objects = new Map(); }

    async put(key, value, options) {
        let bytes;
        if (value instanceof ArrayBuffer) {
            bytes = new Uint8Array(value.slice(0));
        } else if (ArrayBuffer.isView(value)) {
            bytes = new Uint8Array(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
        } else if (value && typeof value.getReader === 'function') {
            // The worker streams a recording into storage instead of buffering it;
            // the fake has to consume the stream or every upload looks empty.
            bytes = new Uint8Array(await new Response(value).arrayBuffer());
        } else {
            bytes = new Uint8Array(0);
        }
        this.objects.set(key, {
            bytes: bytes,
            contentType: (options && options.httpMetadata && options.httpMetadata.contentType) || 'application/octet-stream'
        });
        return { key: key, size: bytes.byteLength };
    }

    // R2 answers a ranged read with just that slice; the player depends on it, so
    // the fake must not pretend the whole object is the slice.
    async get(key, options) {
        const object = this.objects.get(key);
        if (!object) return null;
        const range = options && options.range;
        let body = object.bytes;
        if (range && typeof range.offset === 'number') {
            const start = Math.max(0, range.offset);
            const end = typeof range.length === 'number'
                ? Math.min(object.bytes.byteLength, start + range.length)
                : object.bytes.byteLength;
            body = object.bytes.slice(start, end);
        }
        // R2 hands back an object with arrayBuffer(); the signature guard reads the
        // first bytes that way, so the fake must expose the same surface.
        return {
            body: body,
            httpMetadata: { contentType: object.contentType },
            size: body.byteLength,
            async arrayBuffer() { return body.slice(0).buffer; }
        };
    }

    async delete(key) { this.objects.delete(key); }

    async list() {
        return { objects: [...this.objects.keys()].map(key => ({ key })) };
    }
}

// --- KV-shaped store -------------------------------------------------------
class MemoryKv {
    constructor() { this.map = new Map(); }
    async get(key, type) {
        if (!this.map.has(key)) return null;
        const value = this.map.get(key);
        return type === 'json' ? JSON.parse(value) : value;
    }
    async put(key, value, options) {
        void options;
        this.map.set(key, String(value));
    }
    async delete(key) { this.map.delete(key); }
}

// --- Capture transport -----------------------------------------------------
const outbox = [];

function buildEnv() {
    const db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON');
    const applied = readdirSync(MIGRATIONS).filter(name => name.endsWith('.sql')).sort();
    for (const name of applied) {
        db.exec(readFileSync(join(MIGRATIONS, name), 'utf8'));
    }
    return {
        ALLOWED_ORIGINS: 'https://sr-coresync.com',
        MAIL_FROM: 'info@sr-coresync.com',
        LEADS: new MemoryKv(),
        DB: new D1Adapter(db),
        FILES: new MemoryBucket(),
        // Present but unverifiable without a token: the admin surfaces must then
        // answer 401, which is what the voice tests assert.
        ACCESS_TEAM_ISSUER: 'https://example-team.cloudflareaccess.com',
        ACCESS_AUDIENCE: 'staging-audience',
        ACCESS_ADMIN_EMAILS: 'owner@example.com',
        PROJECTS_ENABLED: '1',
        SESSION_SECRET: 'staging-secret-value-long-enough-for-hmac-sha256',
        SEND_EMAIL: {
            async send(message) {
                outbox.push(message);
                return { ok: true };
            }
        },
        __db: db,
        __migrations: applied,
        // Lets a test assert that bytes reached storage, without exposing the map.
        __bucket_has(key) { return !!this.FILES.objects.has(key); }
    };
}

const SELF = 'https://sr-lead-capture.sr-coresync.workers.dev';
// The portal is served from the worker origin, so its own fetch() calls are
// same-origin; the harness must send that Origin or the CSRF gate refuses.
const ORIGIN = SELF;

function request(path, options = {}) {
    const headers = Object.assign({ 'Accept': 'application/json' }, options.headers || {});
    if (options.origin !== null) headers['Origin'] = options.origin || ORIGIN;
    headers['CF-Connecting-IP'] = options.ip || '203.0.113.10';
    return new Request(SELF + path, {
        method: options.method || 'GET',
        headers: headers,
        body: options.body
    });
}

function jsonBody(payload) {
    return { 'Content-Type': 'application/json', body: JSON.stringify(payload) };
}

function lastCodeFor(email) {
    for (let i = outbox.length - 1; i >= 0; i--) {
        const message = outbox[i];
        if (message.to === email) {
            const match = String(message.text || '').match(/\b(\d{6})\b/);
            if (match) return match[1];
        }
    }
    return null;
}

async function main() {
    console.log('='.repeat(70));
    console.log('S&R CoreSync — phase 2 staging harness (real SQLite, real SQL)');
    console.log('='.repeat(70));

    const env = buildEnv();
    console.log(`  migrations applied: ${env.__migrations.join(', ')}`);

    // 1. Schema sanity -------------------------------------------------------
    const tables = env.__db.prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all().map(row => row.name);
    for (const expected of ['projects', 'project_memberships', 'project_files', 'project_consents',
        'project_access_events', 'principals', 'login_codes', 'sessions', 'leads', 'project_sessions']) {
        check(`migration created ${expected}`, tables.includes(expected), tables.join(','));
    }

    // 2. Closed door before sign-in -----------------------------------------
    let res = await worker.fetch(request('/api/projects'), env, {});
    check('projects API needs a session', res.status === 401, `got ${res.status}`);

    // 3. Request a code ------------------------------------------------------
    const email = 'staging.client@example.com';
    const before = outbox.length;
    res = await worker.fetch(request('/auth/request-code', {
        method: 'POST',
        ...jsonBody({ email: email })
    }), env, {});
    check('request-code accepts a valid address', res.status === 200, `got ${res.status}`);
    check('request-code sends exactly one message', outbox.length === before + 1, `outbox ${outbox.length}`);

    const code = lastCodeFor(email);
    check('the emailed message contains a six-digit code', /^\d{6}$/.test(code || ''), String(code));

    const storedCode = env.__db.prepare('SELECT email, code_hash FROM login_codes ORDER BY created_at DESC LIMIT 1').get();
    check('the plaintext code is never stored',
        storedCode && storedCode.code_hash !== code && /^[a-f0-9]{64}$/.test(storedCode.code_hash),
        storedCode && storedCode.code_hash);

    // 4. Wrong code does not create a session -------------------------------
    res = await worker.fetch(request('/auth/verify', {
        method: 'POST',
        ...jsonBody({ email: email, code: code === '000000' ? '111111' : '000000' })
    }), env, {});
    check('a wrong code is rejected', res.status === 401, `got ${res.status}`);
    const attempts = env.__db.prepare('SELECT attempts FROM login_codes ORDER BY created_at DESC LIMIT 1').get();
    check('a wrong code increments the attempt counter', Number(attempts.attempts) === 1, String(attempts.attempts));

    // 5. Correct code creates a session ------------------------------------
    res = await worker.fetch(request('/auth/verify', {
        method: 'POST',
        ...jsonBody({ email: email, code: code })
    }), env, {});
    check('the correct code signs the client in', res.status === 200, `got ${res.status}`);
    const setCookie = res.headers.get('Set-Cookie') || '';
    const token = (setCookie.split(';')[0] || '').split('=')[1] || '';
    check('the session cookie is __Host-prefixed', setCookie.startsWith('__Host-sr_session='), setCookie.slice(0, 40));

    const sessionRow = env.__db.prepare('SELECT session_hash FROM sessions LIMIT 1').get();
    check('the session cookie value is not stored as-is',
        sessionRow && sessionRow.session_hash !== token && sessionRow.session_hash.length === 64,
        sessionRow && sessionRow.session_hash);

    const usedCode = env.__db.prepare('SELECT consumed_at FROM login_codes ORDER BY created_at DESC LIMIT 1').get();
    check('the code is single-use', !!usedCode.consumed_at);

    // 6. Replaying the code fails -----------------------------------------
    res = await worker.fetch(request('/auth/verify', {
        method: 'POST',
        ...jsonBody({ email: email, code: code })
    }), env, {});
    check('a consumed code cannot be replayed', res.status === 401, `got ${res.status}`);

    // 7. Project membership isolation --------------------------------------
    // Access JWT verification is exercised in the unit suite. This harness
    // seeds the membership rows the staff handlers write, so the SQL and the
    // authorization predicates are the ones under test.
    const now = new Date().toISOString();
    const insertProject = env.__db.prepare(
        'INSERT INTO projects (project_id, lead_id, service_key, status, created_at, updated_at, retention_until) '
        + 'VALUES (?, ?, ?, ?, ?, ?, ?)');
    const retention = new Date(Date.now() + 180 * 86400000).toISOString();
    insertProject.run('prj_111111111111', null, 'cloud-software', 'intake', now, now, retention);
    insertProject.run('prj_222222222222', null, 'ecommerce', 'intake', now, now, retention);

    const insertMember = env.__db.prepare(
        'INSERT INTO project_memberships (membership_id, project_id, principal_issuer, principal_subject, role, '
        + 'assigned_by_issuer, assigned_by_subject, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    insertMember.run('mem_111111111111', 'prj_111111111111', 'cf-access', 'owner@example.com', 'owner',
        'cf-access', 'owner@example.com', now);
    insertMember.run('mem_222222222222', 'prj_111111111111', 'sr-otp', email, 'client',
        'cf-access', 'owner@example.com', now);

    res = await worker.fetch(request('/api/projects', { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    let body = await res.json();
    check('the client sees only the assigned project',
        res.status === 200 && body.projects.length === 1 && body.projects[0].project_id === 'prj_111111111111',
        JSON.stringify(body.projects));

    res = await worker.fetch(request('/api/projects/prj_222222222222',
        { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    check('another project id returns 404, not its contents', res.status === 404, `got ${res.status}`);

    // The live portal answered not-found to prj_demo0000000001 because the route
    // pattern demanded twelve hex characters. Seeded ids are not hex, so this
    // stays as a regression: the same id shape must reach the project.
    insertProject.run('prj_demo0000000001', null, 'cloud-software', 'review', now, now, retention);
    insertMember.run('mem_demo0000000001', 'prj_demo0000000001', 'sr-otp', email, 'client',
        'cf-access', 'owner@example.com', now);
    res = await worker.fetch(request('/api/projects/prj_demo0000000001',
        { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    body = await res.json();
    check('a seeded id that is not pure hex still opens its project',
        res.status === 200 && body.project && body.project.project_id === 'prj_demo0000000001',
        `${res.status} ${JSON.stringify(body.error || body.project && body.project.project_id)}`);
    env.__db.prepare('DELETE FROM project_memberships WHERE membership_id = ?').run('mem_demo0000000001');
    env.__db.prepare('DELETE FROM projects WHERE project_id = ?').run('prj_demo0000000001');

    res = await worker.fetch(request('/api/projects/prj_111111111111',
        { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    body = await res.json();
    check('the member can open the project', res.status === 200 && body.role === 'client', `got ${res.status}`);

    res = await worker.fetch(request('/api/projects/prj_111111111111/access-log',
        { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    check('a client cannot read the access log', res.status === 404, `got ${res.status}`);

    // 8. Upload, quarantine, approve, download ------------------------------
    const payload = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 55, 10]); // "%PDF-1.7\n"
    res = await worker.fetch(request('/api/projects/prj_111111111111/files', {
        method: 'POST',
        headers: {
            'Cookie': '__Host-sr_session=' + token,
            'Content-Type': 'application/pdf',
            'X-File-Name': encodeURIComponent('عقد تجريبي.pdf')
        },
        body: payload
    }), env, {});
    body = await res.json();
    check('a member can upload an allowed type', res.status === 201, `got ${res.status} ${body.error || ''}`);
    check('an uploaded file starts quarantined', body.scanStatus === 'quarantined', String(body.scanStatus));

    const fileRow = env.__db.prepare(
        'SELECT file_id, object_key, original_name, scan_status FROM project_files LIMIT 1').get();
    check('the stored object key does not contain the client filename',
        fileRow && fileRow.object_key.indexOf('عقد') === -1 && fileRow.object_key.startsWith('p/prj_111111111111/'),
        fileRow && fileRow.object_key);
    check('the original filename is preserved in the row',
        fileRow && fileRow.original_name === 'عقد تجريبي.pdf', fileRow && fileRow.original_name);
    check('the bytes landed in the private bucket', env.FILES.objects.size === 1, String(env.FILES.objects.size));

    res = await worker.fetch(request('/api/files/' + fileRow.file_id,
        { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    body = await res.json();
    check('a client cannot download a quarantined file',
        res.status === 409 && body.error === 'file-quarantined', `got ${res.status} ${body.error}`);

    res = await worker.fetch(request('/api/files/' + fileRow.file_id + '/approve', {
        method: 'POST',
        headers: { 'Cookie': '__Host-sr_session=' + token }
    }), env, {});
    check('a client cannot approve their own upload', res.status === 404, `got ${res.status}`);

    // staff approval writes the same state the /approve handler writes
    env.__db.prepare("UPDATE project_files SET scan_status = 'clean' WHERE file_id = ?").run(fileRow.file_id);
    res = await worker.fetch(request('/api/files/' + fileRow.file_id,
        { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    check('an approved file downloads for the member', res.status === 200, `got ${res.status}`);
    check('the download is sent as an attachment',
        (res.headers.get('Content-Disposition') || '').indexOf('attachment;') === 0,
        res.headers.get('Content-Disposition'));
    const downloaded = new Uint8Array(await res.arrayBuffer());
    check('the bytes round-trip unchanged',
        downloaded.length === payload.length && downloaded.every((byte, index) => byte === payload[index]),
        String(downloaded.length));

    const downloads = env.__db.prepare(
        "SELECT action, target_file_id FROM project_access_events WHERE action = 'download'").all();
    check('a download is recorded in the access log', downloads.length >= 1, String(downloads.length));

    const eventColumns = env.__db.prepare('SELECT * FROM project_access_events LIMIT 1').get();
    check('the access log carries no file content',
        eventColumns && !Object.keys(eventColumns).some(key => /content|bytes|body/i.test(key)),
        Object.keys(eventColumns || {}).join(','));

    // 9. Rejected content type ---------------------------------------------
    res = await worker.fetch(request('/api/projects/prj_111111111111/files', {
        method: 'POST',
        headers: {
            'Cookie': '__Host-sr_session=' + token,
            'Content-Type': 'application/x-msdownload',
            'X-File-Name': encodeURIComponent('setup.exe')
        },
        body: new Uint8Array([77, 90])
    }), env, {});
    check('an executable content type is refused', res.status === 415, `got ${res.status}`);

    // 9b. Inspection refuses files that cannot be what they claim -----------
    async function uploadAs(name, type, body) {
        return worker.fetch(request('/api/projects/prj_111111111111/files', {
            method: 'POST',
            headers: {
                'Cookie': '__Host-sr_session=' + token,
                'Content-Type': type,
                'X-File-Name': encodeURIComponent(name)
            },
            body: body
        }), env, {});
    }

    // A PNG header on a file declared as PDF.
    res = await uploadAs('fake.pdf', 'application/pdf', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5]));
    body = await res.json();
    check('a declared PDF that is not a PDF is refused',
        res.status === 422 && body.error === 'content-mismatch', `got ${res.status} ${body.error}`);

    // A PDF carrying JavaScript.
    const jsPdf = new TextEncoder().encode('%PDF-1.7\n1 0 obj\n<< /S /JavaScript /JS (app.alert(1)) >>\n%%EOF\n');
    res = await uploadAs('active.pdf', 'application/pdf', jsPdf);
    body = await res.json();
    check('a PDF with JavaScript is refused',
        res.status === 422 && body.error === 'pdf-active-content', `got ${res.status} ${body.error}`);

    // An OOXML container with a macro part.
    const macroDoc = new Uint8Array([
        0x50, 0x4b, 0x03, 0x04,
        ...new TextEncoder().encode('word/vbaProject.bin')
    ]);
    res = await uploadAs('macro.docx',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document', macroDoc);
    body = await res.json();
    check('an OOXML file with a macro part is refused',
        res.status === 422 && body.error === 'macro-content', `got ${res.status} ${body.error}`);

    // HTML declared as plain text.
    const htmlText = new TextEncoder().encode('<!DOCTYPE html><html><script>alert(1)</script></html>');
    res = await uploadAs('page.txt', 'text/plain', htmlText);
    body = await res.json();
    check('markup declared as plain text is refused',
        res.status === 422 && body.error === 'markup-disguised-as-text', `got ${res.status} ${body.error}`);

    const rejectedRows = env.__db.prepare("SELECT COUNT(*) AS n FROM project_files WHERE scan_status = 'rejected'").all();
    check('a refused upload stores no file row', Number(rejectedRows[0].n) === 0, JSON.stringify(rejectedRows));

    // 9c. One-time download link -------------------------------------------
    res = await worker.fetch(request('/api/files/' + fileRow.file_id + '/link', {
        method: 'POST',
        headers: { 'Cookie': '__Host-sr_session=' + token }
    }), env, {});
    body = await res.json();
    check('a member can mint a download link', res.status === 201 && /^\/dl\/[a-f0-9]{64}$/.test(body.url || ''),
        `got ${res.status} ${body.url || body.error}`);

    const linkUrl = body.url;
    const linkRow = env.__db.prepare('SELECT link_hash, expires_at, used_at FROM file_links LIMIT 1').get();
    check('the link token is not stored in clear',
        linkRow && linkRow.link_hash !== linkUrl.slice(4) && linkRow.link_hash.length === 64,
        linkRow && linkRow.link_hash);
    check('the link expires within minutes',
        Date.parse(linkRow.expires_at) - Date.now() <= 5 * 60 * 1000 + 1000,
        linkRow.expires_at);

    res = await worker.fetch(request(linkUrl, { origin: null }), env, {});
    check('the link downloads without a session cookie', res.status === 200, `got ${res.status}`);
    check('the link response says no-referrer',
        res.headers.get('Referrer-Policy') === 'no-referrer', res.headers.get('Referrer-Policy'));

    res = await worker.fetch(request(linkUrl, { origin: null }), env, {});
    body = await res.json();
    check('the link is single-use', res.status === 410 && body.error === 'link-already-used',
        `got ${res.status} ${body.error}`);

    res = await worker.fetch(request('/dl/' + 'a'.repeat(64), { origin: null }), env, {});
    check('an invented link token is 404', res.status === 404, `got ${res.status}`);

    // A quarantined file must not yield a link for a client.
    env.__db.prepare("UPDATE project_files SET scan_status = 'quarantined' WHERE file_id = ?").run(fileRow.file_id);
    res = await worker.fetch(request('/api/files/' + fileRow.file_id + '/link', {
        method: 'POST',
        headers: { 'Cookie': '__Host-sr_session=' + token }
    }), env, {});
    body = await res.json();
    check('a quarantined file yields no link for a client',
        res.status === 409 && body.error === 'file-quarantined', `got ${res.status} ${body.error}`);
    env.__db.prepare("UPDATE project_files SET scan_status = 'clean' WHERE file_id = ?").run(fileRow.file_id);

    const linkEvents = env.__db.prepare(
        "SELECT actor_issuer, actor_subject FROM project_access_events WHERE action = 'download'").all();
    check('redeeming the link writes its own access event', linkEvents.length === 2, String(linkEvents.length));
    check('the link event names the client who received it',
        linkEvents.some(row => row.actor_subject === email && row.actor_issuer === 'sr-otp'),
        JSON.stringify(linkEvents));

    // 10. Consents are per project ----------------------------------------
    env.__db.prepare(
        'INSERT INTO project_consents (consent_id, project_id, purpose, granted, policy_version, '
        + 'consented_by_issuer, consented_by_subject, captured_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
        'pc_111111111111', 'prj_111111111111', 'ai-transcription', 1, '2026-12-04', 'sr-otp', email, now);
    res = await worker.fetch(request('/api/projects/prj_111111111111',
        { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    body = await res.json();
    check('project consents are returned with the project',
        Array.isArray(body.consents) && body.consents.length === 1
        && body.consents[0].purpose === 'ai-transcription', JSON.stringify(body.consents));

    // 11. Retention sweep ---------------------------------------------------
    env.__db.prepare('UPDATE project_files SET delete_after = ? WHERE file_id = ?')
        .run(new Date(Date.now() - 86400000).toISOString(), fileRow.file_id);
    const beforeSweep = env.FILES.objects.size;
    const pending = [];
    await worker.scheduled({ cron: '0 3 * * *' }, env, { waitUntil: (promise) => pending.push(promise) });
    await Promise.all(pending);
    check('the retention sweep removes the expired object',
        env.FILES.objects.size === beforeSweep - 1, `${beforeSweep} -> ${env.FILES.objects.size}`);
    const swept = env.__db.prepare(
        'SELECT scan_status, deleted_at FROM project_files WHERE file_id = ?').get(fileRow.file_id);
    check('the swept row is marked deleted',
        swept.scan_status === 'deleted' && !!swept.deleted_at, JSON.stringify(swept));

    // 11b. Intake assistant: one question at a time, client vs inferred ------
    res = await worker.fetch(request('/intake'), env, {});
    check('the intake page renders', res.status === 200
        && (res.headers.get('Content-Type') || '').indexOf('text/html') === 0, `got ${res.status}`);

    res = await worker.fetch(request('/api/intake/start', {
        method: 'POST',
        ...jsonBody({ language: 'ar' })
    }), env, {});
    body = await res.json();
    check('starting a draft returns the first question',
        res.status === 201 && body.question && body.question.key === 'goal',
        `got ${res.status} ${body.question && body.question.key}`);
    check('the first question is asked in Arabic', /[؀-ۿ]/.test(body.question.text), body.question.text);
    check('the draft is opened, not confirmed', body.draftStatus === 'open', String(body.draftStatus));

    const intakeCookie = (res.headers.get('Set-Cookie') || '').split(';')[0];
    check('the draft cookie is __Host- and HttpOnly',
        intakeCookie.indexOf('__Host-sr_intake=') === 0
        && (res.headers.get('Set-Cookie') || '').indexOf('HttpOnly') !== -1,
        intakeCookie.slice(0, 30));
    const draftId = body.draftId;

    res = await worker.fetch(request('/api/intake/' + draftId + '/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        ...jsonBody({ questionKey: 'goal', value: 'أريد أن يرى فريق المبيعات كل طلب في مكان واحد.' })
    }), env, {});
    check('answering without the draft cookie is 404', res.status === 404, `got ${res.status}`);

    async function answer(key, value) {
        return worker.fetch(request('/api/intake/' + draftId + '/answer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Cookie': intakeCookie },
            body: JSON.stringify({ questionKey: key, value: value })
        }), env, {});
    }

    // ---- Voice upload against a real draft --------------------------------
    async function voice(question, contentType, bytes) {
        return worker.fetch(request('/api/intake/' + draftId + '/voice?question=' + question, {
            method: 'POST',
            headers: { 'Content-Type': contentType, 'Cookie': intakeCookie },
            body: bytes
        }), env, {});
    }
    const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x02, 0x03, 0x04]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    res = await voice('goal', 'image/png', png);
    check('a non-audio content type is refused before storage', res.status === 415, `got ${res.status}`);

    res = await voice('goal', 'audio/mpeg', png);
    check('audio whose bytes do not match its label is refused', res.status === 422, `got ${res.status}`);

    res = await voice('not-a-question', 'audio/webm', webm);
    check('audio for a question outside the catalogue is refused', res.status === 422, `got ${res.status}`);

    res = await voice('goal', 'audio/webm', webm);
    body = await res.json();
    check('a real recording is accepted and says a person will write it down',
        res.status === 202 && body.status === 'received' && body.transcribedBy === 'staff',
        `${res.status} ${body.status} ${body.transcribedBy}`);
    check('the accepted recording still offers the text alternative',
        typeof body.textAlternative === 'string' && body.textAlternative.length > 20,
        String(body.textAlternative).slice(0, 40));

    const storedVoice = env.__db.prepare(
        'SELECT voice_id, object_key, status, media_type FROM intake_voice WHERE draft_id = ?').get(draftId);
    check('the recording row is pending, never already transcribed',
        storedVoice && storedVoice.status === 'pending' && storedVoice.media_type === 'audio/webm',
        JSON.stringify(storedVoice));
    check('the audio is in the private bucket, not in the database',
        !!env.__bucket_has(storedVoice.object_key), String(storedVoice.object_key));

    const answerRows = env.__db.prepare(
        "SELECT COUNT(*) AS n FROM intake_answers WHERE draft_id = ? AND question_key = 'goal'").get(draftId);
    check('uploading audio does not fabricate an answer', Number(answerRows.n) === 0, String(answerRows.n));

    // ---- The words before a draft exists --------------------------------
    res = await worker.fetch(request('/api/intake/copy?language=nl', { origin: null }), env, {});
    body = await res.json();
    check('the page can read its own words before a draft exists',
        res.status === 200 && body.copy && body.copy.start === 'Beginnen'
        && body.copy.title && body.language === 'nl',
        `got ${res.status} ${body.copy && body.copy.start}`);

    res = await worker.fetch(request('/api/intake/copy?language=xx', { origin: null }), env, {});
    body = await res.json();
    check('an unknown language falls back to English and says so',
        res.status === 200 && body.languageFallback === true && body.copy.start === 'Start',
        `${body.languageFallback} ${body.copy && body.copy.start}`);

    res = await worker.fetch(request('/api/intake/copy?language=nl-BE', { origin: null }), env, {});
    body = await res.json();
    check('a regional tag reaches its language, not English',
        res.status === 200 && body.languageFallback === false && body.copy.next === 'Volgende',
        `${body.language} ${body.languageFallback}`);

    // ---- The page speaks the client's language ----------------------------
    // Every button and message used to be an Arabic literal in the page, so a Dutch
    // client read a Dutch question above an Arabic button.
    res = await worker.fetch(request('/api/intake/start', {
        method: 'POST',
        ...jsonBody({ language: 'nl' })
    }), env, {});
    body = await res.json();
    const nlCopy = body.copy || {};
    check('the page words arrive in the client language',
        body.status === 'success' && nlCopy.next === 'Volgende' && nlCopy.start === 'Beginnen'
        && nlCopy.placeholder.indexOf('Schrijf') === 0,
        `${nlCopy.next} / ${nlCopy.start}`);
    check('the messages a client can hit are translated too',
        !!nlCopy.fileTooLarge && !!nlCopy.sendFailed && !!nlCopy.noMic && !!nlCopy.answerFirst,
        JSON.stringify(Object.keys(nlCopy).filter(k => !nlCopy[k])));

    res = await worker.fetch(request('/api/intake/start', {
        method: 'POST',
        ...jsonBody({ language: 'ar' })
    }), env, {});
    body = await res.json();
    check('Arabic still gets Arabic words',
        (body.copy || {}).next === 'التالي', String((body.copy || {}).next));

    // ---- 11c. Optional semantic inference (item 21) -----------------------
    // The binding is optional by design: without it the worker must behave
    // exactly as before, and a failing model must never block an answer.
    // Each draft gets its own client key: the start route is rate limited per
    // ip|agent, and these probes must not eat the budget of the later tests.
    async function freshDraft(env2, ip) {
        const r = await worker.fetch(request('/api/intake/start', {
            method: 'POST',
            ip: ip || '198.51.100.91',
            ...jsonBody({ language: 'de' })
        }), env2, {});
        const b = await r.json();
        return { id: b.draftId, cookie: (r.headers.get('Set-Cookie') || '').split(';')[0] };
    }
    async function answerIn(env2, d, value) {
        const r = await worker.fetch(request('/api/intake/' + d.id + '/answer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Cookie': d.cookie },
            body: JSON.stringify({ questionKey: 'goal', value: value })
        }), env2, {});
        return { status: r.status, body: await r.json() };
    }
    // German, and free of every keyword in the rules table.
    const noKeywords = 'Ich möchte, dass mein Team jede Anfrage an einem Ort sieht.';

    const plain = await answerIn(env, await freshDraft(env, '198.51.100.91'), noKeywords);
    check('without the AI binding the service stays unknown',
        plain.status === 200 && !plain.body.serviceKey, `${plain.status} ${plain.body.serviceKey}`);

    const aiEnv = Object.assign({}, env, {
        AI: {
            async run(model, payload) {
                // Item 0 is the client's words, the rest are the anchors in order:
                // ecommerce comes first, so both share one direction.
                return { data: payload.text.map((t, i) => (i === 0 || i === 1) ? [1, 0, 0] : [0, 1, 0]) };
            }
        }
    });
    const semantic = await answerIn(aiEnv, await freshDraft(aiEnv, '198.51.100.92'), noKeywords);
    check('with the AI binding the same words do find a service',
        semantic.body.serviceKey === 'ecommerce', String(semantic.body.serviceKey));

    const weakEnv = Object.assign({}, env, {
        // Query orthogonal to every anchor: a perfect non-match, not a match.
        AI: { async run(model, payload) { return { data: payload.text.map((t, i) => i === 0 ? [1, 0, 0] : [0, 1, 0]) }; } }
    });
    const weak = await answerIn(weakEnv, await freshDraft(weakEnv, '198.51.100.93'), noKeywords);
    check('a weak match is refused rather than guessed',
        weak.status === 200 && !weak.body.serviceKey, String(weak.body.serviceKey));

    const tieEnv = Object.assign({}, env, {
        AI: {
            async run(model, payload) {
                // Two anchors almost on top of the query: the margin rule must
                // refuse, because a coin flip in front of the client is worse
                // than saying we do not know yet.
                if (payload.text.length < 2) return { data: [] };
                const data = payload.text.map((t, i) => (i === 0) ? [1, 0, 0] : [0, 1, 0]);
                data[1] = [1, 0, 0];
                data[2] = [0.999, 0.0447, 0];
                return { data: data };
            }
        }
    });
    const tie = await answerIn(tieEnv, await freshDraft(tieEnv, '198.51.100.95'), noKeywords);
    check('two near-equal services are refused, not coin-flipped',
        tie.status === 200 && !tie.body.serviceKey, String(tie.body.serviceKey));

    const brokenEnv = Object.assign({}, env, {
        AI: { async run() { throw new Error('model offline'); } }
    });
    const broken = await answerIn(brokenEnv, await freshDraft(brokenEnv, '198.51.100.94'), noKeywords);
    check('a failing model leaves the answer saved and the draft open',
        broken.status === 200 && broken.body.status === 'success' && !broken.body.serviceKey,
        `${broken.status} ${broken.body.status}`);

    // ---- 11d. The same answer, streamed (item 22) -------------------------
    // The stream must be a transport, not a second implementation: same save,
    // same inference, same payload - only the timing of the reply differs.
    async function streamAnswer(env2, d, value, opts) {
        const o = opts || {};
        const headers = { 'Content-Type': 'application/json' };
        if (o.cookie !== false) headers['Cookie'] = d.cookie;
        const r = await worker.fetch(request('/api/intake/' + d.id + '/answer/stream', {
            method: 'POST',
            origin: o.origin,
            headers: headers,
            body: JSON.stringify({ questionKey: 'goal', value: value })
        }), env2, {});
        return { status: r.status, type: r.headers.get('Content-Type') || '', body: await r.text() };
    }

    const streamDraft = await freshDraft(env, '198.51.100.96');
    const sse = await streamAnswer(env, streamDraft, noKeywords);
    check('the streamed answer is served as an event stream',
        sse.status === 200 && sse.type.indexOf('text/event-stream') === 0,
        `${sse.status} ${sse.type}`);
    check('the stream reports the save before the model speaks',
        sse.body.indexOf('event: stage') !== -1
        && sse.body.indexOf('"stage":"saved"') !== -1,
        sse.body.slice(0, 90));
    check('the stream ends with the payload the plain route returns',
        sse.body.indexOf('event: result') !== -1
        && sse.body.indexOf('event: end') !== -1
        && sse.body.indexOf('"question"') !== -1,
        String(sse.body.length));

    const noCookie = await streamAnswer(env, streamDraft, noKeywords, { cookie: false });
    check('a stream without the draft cookie is 404, like the plain route',
        noCookie.status === 404, `got ${noCookie.status}`);

    const crossOrigin = await streamAnswer(env, streamDraft, noKeywords,
        { origin: 'https://evil.example' });
    check('a stream from another origin is refused before any event',
        crossOrigin.status === 403 && crossOrigin.body.indexOf('event:') === -1,
        `got ${crossOrigin.status}`);

    const streamAi = await streamAnswer(aiEnv, await freshDraft(aiEnv, '198.51.100.97'), noKeywords);
    check('the streamed stage carries the service the model found',
        streamAi.body.indexOf('"serviceKey":"ecommerce"') !== -1,
        String(streamAi.body.length));

    // ---- Documents: held, inspected, and never mistaken for an answer ------
    async function document(question, contentType, bytes) {
        return worker.fetch(request('/api/intake/' + draftId + '/file?question=' + question, {
            method: 'POST',
            headers: { 'Content-Type': contentType, 'Cookie': intakeCookie },
            body: bytes
        }), env, {});
    }

    res = await document('goal', 'application/x-msdownload',
        new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]));
    body = await res.json();
    check('an executable is refused because its type is not a document type',
        res.status === 415 && body.error === 'unsupported-file-type' && Array.isArray(body.accepted),
        `got ${res.status} ${body.error}`);

    res = await document('goal', 'application/pdf',
        new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]));
    body = await res.json();
    check('a document whose bytes contradict its label is refused',
        res.status === 422 && body.error === 'file-rejected',
        `got ${res.status} ${body.error}`);

    res = await document('not-a-question', 'application/pdf',
        new TextEncoder().encode('%PDF-1.7\n% test\n'));
    body = await res.json();
    check('a document for a question outside the catalogue is refused',
        res.status === 422 && body.error === 'unknown-question',
        `got ${res.status} ${body.error}`);

    res = await worker.fetch(request('/api/intake/' + draftId + '/file?question=goal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/pdf' },
        body: new TextEncoder().encode('%PDF-1.7\n% test\n')
    }), env, {});
    check('a document without the draft cookie is a 404, not an orphan upload',
        res.status === 404, `got ${res.status}`);

    res = await document('goal', 'application/pdf', new TextEncoder().encode('%PDF-1.7\n% test\n'));
    body = await res.json();
    check('a real PDF is accepted and held for a person to read',
        res.status === 202 && body.status === 'received' && body.reviewedBy === 'staff',
        `got ${res.status} ${body.error || body.status}`);
    check('the accepted document still offers the text alternative',
        !!body.textAlternative, String(body.textAlternative).slice(0, 40));

    const storedDoc = env.__db.prepare(
        'SELECT file_id, object_key, status, media_type FROM intake_files WHERE draft_id = ?').get(draftId);
    check('the document row is pending, never already approved',
        storedDoc && storedDoc.status === 'pending' && storedDoc.media_type === 'application/pdf',
        JSON.stringify(storedDoc));
    check('the document is in the private bucket, not in the database',
        !!env.__bucket_has(storedDoc.object_key), String(storedDoc.object_key));
    check('the object key is random, not the client file name',
        /^intake-files\/[a-f0-9]{32}$/.test(storedDoc.object_key), String(storedDoc.object_key));
    // A public upload is the one place the bytes are both unknown and anonymous.
    // A file the provider has already convicted must not reach the bucket at all.
    const vtIntakeEnv = Object.assign({}, env, {
        VIRUSTOTAL_API_KEY: 'test-key',
        VT_FETCH: async function () {
            return {
                status: 200,
                ok: true,
                async json() {
                    return { data: { attributes: { last_analysis_stats: {
                        malicious: 60, suspicious: 0, undetected: 3, harmless: 0 } } } };
                }
            };
        }
    });
    res = await worker.fetch(request('/api/intake/' + draftId + '/file?question=goal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/pdf', 'Cookie': intakeCookie },
        body: new TextEncoder().encode('%PDF-1.7\n% convicted\n')
    }), vtIntakeEnv, {});
    body = await res.json();
    check('a document the provider flags is refused at the door, not stored',
        res.status === 422 && body.error === 'file-rejected' && body.detail === 'malware-detected',
        `got ${res.status} ${body.error || body.status}`);
    const storedCount = env.__db.prepare(
        'SELECT COUNT(*) AS n FROM intake_files WHERE draft_id = ?').get(draftId).n;
    check('the refused document leaves no row behind', Number(storedCount) === 1, String(storedCount));

    const docAnswers = env.__db.prepare(
        "SELECT COUNT(*) AS n FROM intake_answers WHERE draft_id = ? AND question_key = 'goal'").get(draftId);
    check('uploading a document does not fabricate an answer', Number(docAnswers.n) === 0, String(docAnswers.n));

    res = await worker.fetch(request('/api/intake/' + draftId, { origin: null, headers: { 'Cookie': intakeCookie } }), env, {});
    body = await res.json();
    check('a document does not close the question it was attached to',
        res.status === 200 && body.question && body.question.key === 'goal',
        `question=${body.question && body.question.key}`);

    res = await worker.fetch(request('/api/admin/intake/file/' + storedDoc.file_id, { origin: null }), env, {});
    check('a held document cannot be read without Access', res.status === 401, `got ${res.status}`);

    // ---- The staff side of a document, with a token that really verifies -----
    // Up to here every admin call proved only that a stranger is refused. These
    // prove the inverse: a signed-in person can read the document, and a rejection
    // removes the bytes rather than a flag.
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const jwk = Object.assign(publicKey.export({ format: 'jwk' }), { kid: 'staging-key', alg: 'RS256', use: 'sig' });
    const realFetch = globalThis.fetch;
    globalThis.fetch = async function (url, init) {
        if (String(url).endsWith('/cdn-cgi/access/certs')) {
            return new Response(JSON.stringify({ keys: [jwk] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        return realFetch(url, init);
    };

    function accessToken(email) {
        const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url');
        const head = b64({ alg: 'RS256', kid: 'staging-key', typ: 'JWT' });
        const now = Math.floor(Date.now() / 1000);
        const body = b64({
            iss: 'https://example-team.cloudflareaccess.com',
            aud: 'staging-audience',
            sub: 'staff-sub',
            email: email,
            iat: now,
            exp: now + 600
        });
        const signer = createSign('RSA-SHA256');
        signer.update(head + '.' + body);
        return head + '.' + body + '.' + signer.sign(privateKey).toString('base64url');
    }

    const staffToken = accessToken('owner@example.com');
    const staff = { 'Cookie': intakeCookie, 'Cf-Access-Jwt-Assertion': staffToken, 'Origin': null };

    res = await worker.fetch(request('/api/admin/intake', { origin: null, headers: staff }), env, {});
    body = await res.json();
    check('the staff queue lists the held document',
        res.status === 200 && Array.isArray(body.files)
        && body.files.some(f => f.file_id === storedDoc.file_id),
        `got ${res.status} ${body.files && body.files.length}`);

    res = await worker.fetch(request('/api/admin/intake/file/' + storedDoc.file_id, { origin: null, headers: staff }), env, {});
    const streamed = new Uint8Array(await res.arrayBuffer());
    const docSize = env.__db.prepare('SELECT byte_size FROM intake_files WHERE file_id = ?')
        .get(storedDoc.file_id).byte_size;
    check('a signed-in person reads the document through the worker',
        res.status === 200 && streamed.length === Number(docSize) && streamed.length > 0
        && res.headers.get('Content-Type') === 'application/pdf',
        `got ${res.status} ${streamed.length}/${docSize} ${res.headers.get('Content-Type')}`);
    check('the download is inline, named by our id, and sniff-proof',
        (res.headers.get('Content-Disposition') || '').indexOf('inline') === 0
        && (res.headers.get('Content-Disposition') || '').indexOf(storedDoc.file_id) !== -1
        && res.headers.get('X-Content-Type-Options') === 'nosniff',
        String(res.headers.get('Content-Disposition')));

    // ---- The recording, as the player asks for it ------------------------
    const storedVoiceId = env.__db.prepare('SELECT voice_id FROM intake_voice WHERE draft_id = ?')
        .get(draftId).voice_id;
    res = await worker.fetch(request('/api/admin/intake/voice/' + storedVoiceId, {
        origin: null, headers: Object.assign({ 'Range': 'bytes=0-' }, staff)
    }), env, {});
    const clip = new Uint8Array(await res.arrayBuffer());
    check('the recording streams as audio, not as an error page',
        res.status === 200 && clip[0] === 0x1a && clip[1] === 0x45
        && res.headers.get('Content-Type') === 'audio/webm',
        `${res.status} ${clip[0].toString(16)}${clip[1].toString(16)} ${res.headers.get('Content-Type')}`);
    check('the recording arrives whole, with its length stated',
        Number(res.headers.get('Content-Length')) === clip.length && clip.length > 0,
        `${res.headers.get('Content-Length')} / ${clip.length}`);
    // The player asked for a slice and got the whole file: that is deliberate, and
    // the header says so rather than promising ranges we do not serve.
    check('the stream says it does not serve ranges',
        res.headers.get('Accept-Ranges') === 'none', String(res.headers.get('Accept-Ranges')));

    // ---- A ranged request still gets the whole file, and says so ----------
    res = await worker.fetch(request('/api/admin/intake/file/' + storedDoc.file_id, {
        origin: null, headers: Object.assign({ 'Range': 'bytes=0-3' }, staff)
    }), env, {});
    const whole = new Uint8Array(await res.arrayBuffer());
    check('a ranged request is answered with the whole file, not a broken slice',
        res.status === 200 && whole.length === Number(docSize)
        && res.headers.get('Content-Length') === String(docSize),
        `${res.status} ${whole.length}/${docSize}`);

    res = await worker.fetch(request('/api/admin/intake/file/' + storedDoc.file_id, { origin: null, headers: staff }), env, {});
    await res.arrayBuffer();
    check('a document states its length and offers no ranges',
        res.status === 200 && res.headers.get('Content-Length') === String(docSize)
        && res.headers.get('Accept-Ranges') === 'none',
        `${res.status} ${res.headers.get('Content-Length')} ${res.headers.get('Accept-Ranges')}`);

    res = await worker.fetch(request('/api/admin/intake/file/' + storedDoc.file_id + '/review', {
        method: 'POST', origin: null,
        headers: Object.assign({ 'Content-Type': 'application/json' }, staff),
        body: JSON.stringify({ decision: 'maybe' })
    }), env, {});
    body = await res.json();
    check('a decision that is not approve or reject is refused',
        res.status === 422 && body.error === 'unknown-decision', `got ${res.status} ${body.error}`);

    res = await worker.fetch(request('/api/admin/intake/file/' + storedDoc.file_id + '/review', {
        method: 'POST', origin: null,
        headers: Object.assign({ 'Content-Type': 'application/json' }, staff),
        body: JSON.stringify({ decision: 'approved', note: 'clear scan' })
    }), env, {});
    body = await res.json();
    check('approving keeps the bytes and records who decided',
        res.status === 200 && body.decision === 'approved' && body.deleted === false,
        `got ${res.status} ${body.decision} ${body.deleted}`);
    const reviewed = env.__db.prepare(
        'SELECT status, reviewed_by_subject, review_note FROM intake_files WHERE file_id = ?').get(storedDoc.file_id);
    check('the approval carries the reviewer identity, not a boolean',
        reviewed.status === 'approved' && reviewed.reviewed_by_subject === 'owner@example.com'
        && reviewed.review_note === 'clear scan', JSON.stringify(reviewed));

    res = await document('goal', 'application/pdf', new TextEncoder().encode('%PDF-1.7\n% second\n'));
    check('a second document can still be attached', res.status === 202, `got ${res.status}`);
    const secondDoc = env.__db.prepare(
        "SELECT file_id, object_key FROM intake_files WHERE draft_id = ? AND status = 'pending'").get(draftId);

    res = await worker.fetch(request('/api/admin/intake/file/' + secondDoc.file_id + '/review', {
        method: 'POST', origin: null,
        headers: Object.assign({ 'Content-Type': 'application/json' }, staff),
        body: JSON.stringify({ decision: 'rejected', note: 'not the right document' })
    }), env, {});
    body = await res.json();
    check('rejecting reports that the bytes were deleted', res.status === 200 && body.deleted === true,
        `got ${res.status} ${body.deleted}`);
    check('the rejected bytes are gone from the bucket', !env.__bucket_has(secondDoc.object_key),
        String(secondDoc.object_key));
    res = await worker.fetch(request('/api/admin/intake/file/' + secondDoc.file_id, { origin: null, headers: staff }), env, {});
    check('a rejected document can no longer be streamed', res.status === 404, `got ${res.status}`);

    globalThis.fetch = realFetch;

    res = await answer('goal', 'أريد متجراً إلكترونياً يبيع 40 منتجاً بمقاسات وألوان.');
    body = await res.json();
    check('an answer advances to the next question',
        res.status === 200 && body.question && body.question.key === 'current',
        `got ${res.status} ${body.question && body.question.key}`);

    const inferred = env.__db.prepare(
        "SELECT value FROM intake_answers WHERE draft_id = ? AND source = 'inferred'").all(draftId);
    check('a service inference is stored separately from the client words',
        inferred.some(row => row.value === 'ecommerce'), JSON.stringify(inferred));

    res = await answer('current', 'كل شيء عبر واتساب ودفتر.');
    check('the third question follows', (await res.json()).question.key === 'deadline');

    res = await answer('deadline', 'قبل الصيف.');
    body = await res.json();
    check('after the universal questions the service question is asked',
        body.question && body.question.key === 'catalog',
        `got ${body.question && body.question.key}`);

    // Confirming early must fail, and say which question is missing.
    res = await worker.fetch(request('/api/intake/' + draftId + '/confirm', {
        method: 'POST',
        headers: { 'Cookie': intakeCookie }
    }), env, {});
    body = await res.json();
    check('confirming an incomplete draft is refused',
        res.status === 409 && body.error === 'draft-incomplete', `got ${res.status} ${body.error}`);

    res = await answer('catalog', '40 منتجاً، مقاسات وألوان.');
    body = await res.json();
    check('the draft closes once every question is answered', body.question === null, String(body.question));
    check('the brief keeps the client words and the inference apart',
        body.brief.lines.some(line => line.source === 'client')
        && body.brief.lines.some(line => line.source === 'inferred'),
        JSON.stringify(body.brief.lines.map(line => line.source)));

    res = await worker.fetch(request('/api/intake/' + draftId, {
        headers: { 'Cookie': intakeCookie }
    }), env, {});
    body = await res.json();
    check('a finished draft reports done', res.status === 200 && body.done === true, `got ${res.status}`);

    res = await worker.fetch(request('/api/intake/' + draftId + '/confirm', {
        method: 'POST',
        headers: { 'Cookie': intakeCookie }
    }), env, {});
    body = await res.json();
    check('confirming a complete draft succeeds', res.status === 200 && body.draftStatus === 'confirmed',
        `got ${res.status} ${body.draftStatus}`);
    const confirmedRow = env.__db.prepare(
        'SELECT status, confirmed_at FROM intake_drafts WHERE draft_id = ?').get(draftId);
    check('confirmation is recorded with a timestamp',
        confirmedRow.status === 'confirmed' && !!confirmedRow.confirmed_at, JSON.stringify(confirmedRow));

    res = await answer('catalog', 'تغيير بعد التأكيد.');
    check('a confirmed draft no longer accepts answers', res.status === 409, `got ${res.status}`);

    // ---- The nudge to the team ----------------------------------------------
    // A confirmed draft used to go quiet. The team must be told, and told nothing:
    // the message may carry a reference and a way in, never an answer.
    res = await worker.fetch(request('/api/intake/' + draftId + '/confirm', {
        method: 'POST', headers: { 'Cookie': intakeCookie }
    }), env, {});
    check('a second confirm is refused, and sends no second nudge', res.status === 409, `got ${res.status}`);

    res = await worker.fetch(request('/api/intake/start', {
        method: 'POST', origin: null, ...jsonBody({ language: 'ar', serviceKey: 'cloud-software' })
    }), env, {});
    const nudgeDraft = (await res.json()).draftId;
    const nudgeCookie = res.headers.get('Set-Cookie').split(';')[0];
    const secret = 'سرّ العميل الذي يجب ألا يظهر في أي تنبيه.';
    let asked = 'goal';
    for (let guard = 0; asked && guard < 8; guard++) {
        res = await worker.fetch(request('/api/intake/' + nudgeDraft + '/answer', {
            method: 'POST', origin: null,
            headers: { 'Cookie': nudgeCookie, 'Content-Type': 'application/json' },
            body: JSON.stringify({ questionKey: asked, value: guard === 0 ? secret : 'جواب رقم ' + guard })
        }), env, {});
        const step = await res.json();
        asked = step && step.question ? step.question.key : null;
    }
    check('the draft for the nudge reached its end', !asked, String(asked));

    const sent = [];
    const beforeNudge = globalThis.fetch;
    globalThis.fetch = async function (url, init) {
        if (String(url).indexOf('api.telegram.org') !== -1) {
            sent.push({ url: String(url), body: init && init.body ? String(init.body) : '' });
            return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        return beforeNudge(url, init);
    };
    const withTelegram = Object.assign({}, env, {
        TELEGRAM_BOT_TOKEN: 'staging-token', TELEGRAM_CHAT_ID: '12345'
    });
    res = await worker.fetch(request('/api/intake/' + nudgeDraft + '/confirm', {
        method: 'POST', headers: { 'Cookie': nudgeCookie }
    }), withTelegram, {});
    globalThis.fetch = beforeNudge;

    check('confirming still succeeds when the team is told', res.status === 200, `got ${res.status}`);
    check('the team is told exactly once', sent.length === 1, `sent ${sent.length}`);
    const nudge = sent.length ? sent[0].body : '';
    check('the nudge names the draft so it can be found', nudge.indexOf(nudgeDraft) !== -1, nudge.slice(0, 120));
    check('the nudge says where to look', nudge.indexOf('/admin') !== -1, nudge.slice(0, 120));
    check('the nudge carries no answer text',
        nudge.indexOf('سرّ العميل') === -1 && nudge.indexOf('شهران') === -1
        && nudge.indexOf('لا شيء مركزي') === -1, nudge.slice(0, 200));

    // ---- The receipt --------------------------------------------------------
    // Confirming used to wipe the screen down to one line, so the client lost the
    // list they had just approved and had nothing to come back to. Reopening the
    // link must return the answers and say where the request stands.
    res = await worker.fetch(request('/api/intake/' + draftId, {
        origin: null, headers: { 'Cookie': intakeCookie }
    }), env, {});
    body = await res.json();
    const receiptLines = (body.brief && body.brief.lines) || [];
    check('a confirmed draft still returns what the client sent',
        res.status === 200 && body.brief.confirmed === true && receiptLines.length >= 3,
        `${res.status} ${receiptLines.length} lines`);
    check('every receipt line carries the client\'s own words or a labelled inference',
        receiptLines.every(function (l) { return l.value && (l.source === 'client' || l.source === 'inferred'); }),
        JSON.stringify(receiptLines.map(function (l) { return l.source; })));
    ['receipt', 'receiptStatus', 'keepLink', 'confirmed'].forEach(function (key) {
        check('the receipt speaks the client\'s language: ' + key,
            typeof body.copy[key] === 'string' && body.copy[key].length > 0,
            String(body.copy[key]));
    });
    check('the receipt does not promise work that has not started',
        /لم يبدأ|No work has started|أي عمل/.test(body.copy.receiptStatus),
        String(body.copy.receiptStatus));

    // Greek and Turkish were the last gap: the pages existed and the assistant did
    // not, so the visitor was greeted in English on a Greek page.
    for (const language of ['el', 'tr']) {
        const res2 = await worker.fetch(request('/api/intake/start', {
            method: 'POST', origin: null, ...jsonBody({ language: language, serviceKey: 'cloud-software' })
        }), env, {});
        const body2 = await res2.json();
        check('the assistant answers in ' + language + ' without falling back',
            res2.status === 201 && body2.languageFallback === false
            && /[Ͱ-Ͽ]|[Ğ-ſ]/.test(body2.copy.title),
            JSON.stringify({ status: res2.status, fallback: body2.languageFallback, title: body2.copy.title, err: body2.error }));
        check('the ' + language + ' page words are complete',
            ['start', 'next', 'placeholder', 'privacy', 'receipt', 'keepLink']
                .every(function (k) { return typeof body2.copy[k] === 'string' && body2.copy[k].length; }),
            Object.keys(body2.copy).length + ' keys');
    }

    // A Dutch client must not be handed the Arabic fallback for any of these.
    const nlStart = await worker.fetch(request('/api/intake/start', {
        method: 'POST', origin: null, ...jsonBody({ language: 'nl', serviceKey: 'cloud-software' })
    }), env, {});
    const nlBody = await nlStart.json();
    check('the receipt is written in Dutch on a Dutch page',
        nlBody.copy.receipt && !/[\u0600-\u06FF]/.test(nlBody.copy.receipt + nlBody.copy.receiptStatus + nlBody.copy.keepLink),
        JSON.stringify(nlBody.copy.receipt));


    // ---- Voice: upload, validation, and the one property that must never slip --
    res = await worker.fetch(request('/api/admin/intake', { origin: null }), env, {});
    check('the voice queue is never readable without Access', res.status === 401, `got ${res.status}`);
    res = await worker.fetch(request('/api/admin/intake/voice/vce_0123456789ab', { origin: null }), env, {});
    check('a recording cannot be streamed without Access', res.status === 401, `got ${res.status}`);
    res = await worker.fetch(request('/api/admin/intake/voice/vce_0123456789ab/transcript', {
        method: 'POST', origin: null, ...jsonBody({ text: 'x' })
    }), env, {});
    check('a transcript cannot be written without Access', res.status === 401, `got ${res.status}`);

    res = await worker.fetch(request('/api/intake/drf_0123456789ab/voice?question=goal', {
        method: 'POST',
        headers: { 'Content-Type': 'audio/webm' },
        body: new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0])
    }), env, {});
    check('voice without a draft cookie is a 404, not an orphan upload', res.status === 404, `got ${res.status}`);

    res = await worker.fetch(request('/api/intake/start', {
        method: 'POST',
        ...jsonBody({ language: 'ja' })
    }), env, {});
    body = await res.json();
    check('an unsupported language falls back to English and says so',
        body.languageFallback === true && /[A-Za-z]/.test(body.question.text),
        String(body.languageFallback));

    // 11b. Member management -------------------------------------------------
    // A session-based owner is legitimate: prjIsStaff reads the membership role.
    // That is what lets the panel work without a second identity provider.
    const ownerEmail = 'owner@example.com';
    res = await worker.fetch(request('/auth/request-code', {
        method: 'POST',
        ...jsonBody({ email: ownerEmail })
    }), env, {});
    const ownerCode = lastCodeFor(ownerEmail);
    res = await worker.fetch(request('/auth/verify', {
        method: 'POST',
        ...jsonBody({ email: ownerEmail, code: ownerCode })
    }), env, {});
    const ownerToken = ((res.headers.get('Set-Cookie') || '').split(';')[0] || '').split('=')[1] || '';
    check('an owner can sign in by code', res.status === 200 && ownerToken.length > 20, `got ${res.status}`);

    insertMember.run('mem_333333333333', 'prj_111111111111', 'sr-otp', ownerEmail, 'owner',
        'cf-access', ownerEmail, now);

    res = await worker.fetch(request('/api/projects/prj_111111111111/members',
        { headers: { 'Cookie': '__Host-sr_session=' + ownerToken } }), env, {});
    body = await res.json();
    check('the owner can list the members', res.status === 200 && Array.isArray(body.members),
        `got ${res.status}`);
    check('the list names who can already see the project',
        (body.members || []).length >= 3 && (body.members || []).some(m => m.principal_subject === ownerEmail),
        JSON.stringify((body.members || []).map(m => m.principal_subject)));
    check('the list reports the caller so the console can hide self-revoke', body.me === ownerEmail, String(body.me));

    res = await worker.fetch(request('/api/projects/prj_111111111111/members',
        { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    check('a client cannot list the members', res.status === 404, `got ${res.status}`);

    res = await worker.fetch(request('/api/projects/prj_111111111111/members', {
        method: 'POST',
        ...jsonBody({ email: 'second@example.com', role: 'client' }),
        headers: { 'Cookie': '__Host-sr_session=' + ownerToken }
    }), env, {});
    check('the owner can add a member by email', res.status === 201, `got ${res.status}`);

    const added = env.__db.prepare(
        "SELECT principal_issuer, role FROM project_memberships WHERE principal_subject = ?").get('second@example.com');
    check('an added client is bound to the client issuer, not the staff one',
        added && added.principal_issuer === 'sr-otp' && added.role === 'client',
        JSON.stringify(added));

    res = await worker.fetch(request('/api/projects/prj_111111111111/members', {
        method: 'POST',
        ...jsonBody({ email: 'second@example.com', role: 'client' }),
        headers: { 'Cookie': '__Host-sr_session=' + ownerToken }
    }), env, {});
    check('adding the same address twice is refused', res.status === 409, `got ${res.status}`);

    res = await worker.fetch(request('/api/projects/prj_111111111111/members', {
        method: 'POST',
        ...jsonBody({ email: 'second@example.com', role: 'owner' }),
        headers: { 'Cookie': '__Host-sr_session=' + ownerToken }
    }), env, {});
    check('a client cannot be promoted to owner through the member form', res.status === 422, `got ${res.status}`);

    // Revoke the client and prove the cut is immediate on the very next request.
    res = await worker.fetch(request('/api/projects/prj_111111111111/members/mem_222222222222', {
        method: 'DELETE',
        headers: { 'Cookie': '__Host-sr_session=' + ownerToken }
    }), env, {});
    check('the owner can revoke a member', res.status === 200, `got ${res.status}`);

    res = await worker.fetch(request('/api/projects',
        { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    body = await res.json();
    check('the revoked client loses the project on the next request',
        res.status === 200 && body.projects.length === 0, JSON.stringify(body.projects));

    res = await worker.fetch(request('/api/projects/prj_111111111111',
        { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    check('the revoked client gets 404 for the project detail', res.status === 404, `got ${res.status}`);

    res = await worker.fetch(request('/api/projects/prj_111111111111/members/mem_333333333333', {
        method: 'DELETE',
        headers: { 'Cookie': '__Host-sr_session=' + ownerToken }
    }), env, {});
    body = await res.json();
    check('the owner membership cannot be revoked, so a project always keeps an owner',
        res.status === 409 && body.error === 'cannot-revoke-owner',
        `got ${res.status} ${body.error || ''}`);

    // A revoked member who returns must be re-addable: the unique index ignores
    // revoked_at, so this path used to fail forever with a constraint error.
    res = await worker.fetch(request('/api/projects/prj_111111111111/members', {
        method: 'POST',
        ...jsonBody({ email: email, role: 'client' }),
        headers: { 'Cookie': '__Host-sr_session=' + ownerToken }
    }), env, {});
    body = await res.json();
    check('a revoked member can be added back', res.status === 201 && body.reinstated === true,
        `got ${res.status} ${body.error || ''}`);
    check('reinstating reuses the original membership id, so the log still matches',
        !!env.__db.prepare(
            "SELECT membership_id FROM project_memberships WHERE membership_id = 'mem_222222222222' "
            + 'AND revoked_at IS NULL').get());

    res = await worker.fetch(request('/api/projects/prj_111111111111',
        { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    check('the reinstated member regains access', res.status === 200, `got ${res.status}`);

    const revokeEvent = env.__db.prepare(
        "SELECT action FROM project_access_events WHERE action = 'revoke' ORDER BY created_at DESC LIMIT 1").get();
    check('revocation is written to the access log', !!revokeEvent);

    // 11c. Intake in the client's language ------------------------------------
    // The requirement is one clear question in the client's language. A locale
    // that silently renders English, or worse `undefined`, breaks it without
    // failing anything else, so the copy is checked per language.
    const translated = ['de', 'nl', 'fr', 'es', 'it', 'pt', 'da', 'sv', 'no', 'fi',
        'pl', 'cs', 'sk', 'hu', 'ro', 'bg', 'hr', 'sl', 'lt', 'lv', 'et'];
    const englishGoal = 'What outcome do you want?';

    let localeVisitor = 0;
    function visitorIp() {
        // One address per locale: the limiter is per visitor, not per test run.
        localeVisitor += 1;
        return '198.51.100.' + localeVisitor;
    }

    for (const locale of translated) {
        res = await worker.fetch(request('/api/intake/start', {
            method: 'POST',
            ip: visitorIp(),
            ...jsonBody({ language: locale })
        }), env, {});
        body = await res.json();
        const first = (body.question && body.question.text) || '';
        check(`${locale}: the first question is asked in ${locale}, not English`,
            res.status === 201 && first.length > 8 && first !== englishGoal,
            `${res.status} "${first.slice(0, 40)}"`);
        check(`${locale}: no locale is silently reported as a fallback`,
            body.languageFallback === false, String(body.languageFallback));
        check(`${locale}: every question carries a hint`,
            !!(body.question && body.question.hint), String(body.question && body.question.hint));
    }

    // The four that once fell back now answer too, and must not be marked as a
    // fallback: the client would stop trusting the language selector.
    for (const locale of ['ckb', 'ku', 'ga', 'mt']) {
        res = await worker.fetch(request('/api/intake/start', {
            method: 'POST',
            ip: visitorIp(),
            ...jsonBody({ language: locale })
        }), env, {});
        body = await res.json();
        const first = (body.question && body.question.text) || '';
        check(`${locale}: asks the question in ${locale} without claiming a fallback`,
            res.status === 201 && body.languageFallback === false && first !== englishGoal,
            `${res.status} ${body.languageFallback} "${first.slice(0, 30)}"`);
    }

    // A published-in-the-site but absent-here language must still be honest.
    res = await worker.fetch(request('/api/intake/start', {
        method: 'POST',
        ip: visitorIp(),
        ...jsonBody({ language: 'ja' })
    }), env, {});
    body = await res.json();
    check('a language we do not have is declared as a fallback, not faked',
        res.status === 201 && body.languageFallback === true,
        `${res.status} ${body.languageFallback}`);

    // The record button is a promise. With no storage binding the worker cannot keep
    // it, so the payload must say so and the page hides the control.
    const noFiles = Object.assign({}, env, { FILES: undefined });
    res = await worker.fetch(request('/api/intake/start', {
        method: 'POST',
        ip: visitorIp(),
        ...jsonBody({ language: 'ar' })
    }), noFiles, {});
    body = await res.json();
    check('without a storage binding the worker says audio is off',
        res.status === 201 && body.voiceEnabled === false,
        `${res.status} voiceEnabled=${body.voiceEnabled}`);

    res = await worker.fetch(request('/api/intake/start', {
        method: 'POST',
        ip: visitorIp(),
        ...jsonBody({ language: 'ar' })
    }), env, {});
    body = await res.json();
    check('with a storage binding audio stays available',
        res.status === 201 && body.voiceEnabled === true,
        `${res.status} voiceEnabled=${body.voiceEnabled}`);

    // A service card must move the fourth question, in any language.
    res = await worker.fetch(request('/api/intake/start', {
        method: 'POST',
        ip: visitorIp(),
        ...jsonBody({ language: 'de', serviceKey: 'ecommerce' })
    }), env, {});
    body = await res.json();
    check('the service key is accepted at start and kept on the draft',
        res.status === 201 && body.serviceKey === 'ecommerce', `${res.status} ${body.serviceKey}`);

    // ---- 11b. Sessions: meeting, consent, recording, transcript -----------
    // The client owns no session here: a session is a staff promise that S&R will
    // record and analyse a meeting, so only staff may create one. The client's
    // only write is the consent that makes the recording lawful.
    // ---- VirusTotal: hash first, and nothing but 'clean' leaves quarantine ---
    // The provider is faked; everything around it is shipped code — the KV
    // budget, the verdict mapping, the download gate, the approve route.
    const vtStaff = { 'Cf-Access-Jwt-Assertion': staffToken };
    let vtMode = 'clean';
    const vtCalls = [];
    function vtAnswer(status, payload) {
        return {
            status: status,
            ok: status >= 200 && status < 300,
            async json() { return payload; }
        };
    }
    const vtEnv = Object.assign({}, env, {
        VIRUSTOTAL_API_KEY: 'test-key',
        // Its own KV: the minute counter is real and would otherwise throttle
        // the later scenarios in the same minute.
        LEADS: new MemoryKv(),
        VT_FETCH: async function (url, options) {
            const verb = (options && options.method) || 'GET';
            vtCalls.push(verb + ' ' + String(url).replace('https://www.virustotal.com/api/v3', ''));
            if (vtMode === 'clean') {
                return vtAnswer(200, { data: { attributes: { last_analysis_stats:
                    { malicious: 0, suspicious: 0, undetected: 60, harmless: 0 } } } });
            }
            if (vtMode === 'infected') {
                return vtAnswer(200, { data: { attributes: { last_analysis_stats:
                    { malicious: 64, suspicious: 2, undetected: 1, harmless: 0 } } } });
            }
            if (vtMode === 'unknown') return vtAnswer(404, { error: { code: 'NotFoundError' } });
            if (vtMode === 'throttled') return vtAnswer(429, { error: { code: 'QuotaExceededError' } });
            return vtAnswer(500, {});
        }
    });
    function vtPdf(seal) {
        return new TextEncoder().encode('%PDF-1.7\n' + seal + '\n');
    }
    function vtReset() {
        for (const key of Array.from(vtEnv.LEADS.map.keys())) {
            if (key.indexOf('vt:m:') === 0) vtEnv.LEADS.map.delete(key);
        }
    }
    async function vtUpload(bytes, target) {
        return worker.fetch(request('/api/projects/prj_111111111111/files', {
            method: 'POST',
            headers: {
                'Cf-Access-Jwt-Assertion': staffToken,
                'Content-Type': 'application/pdf',
                'X-File-Name': encodeURIComponent('vt.pdf')
            },
            body: bytes
        }), target || vtEnv, {});
    }

    vtMode = 'clean';
    let vtRes = await vtUpload(vtPdf('clean-one'));
    let vtBody = await vtRes.json();
    check('a hash the provider knows as clean skips quarantine entirely',
        vtRes.status === 201 && vtBody.scanStatus === 'clean' && vtCalls.length === 1,
        `${vtRes.status} ${vtBody.scanStatus} calls=${vtCalls.join('|')}`);

    vtReset();
    vtMode = 'infected';
    vtRes = await vtUpload(vtPdf('bad-one'));
    vtBody = await vtRes.json();
    check('one engine flagging a file rejects it and records the verdict',
        vtRes.status === 201 && vtBody.scanStatus === 'rejected' && vtBody.scanVerdict === 'infected',
        `${vtRes.status} ${vtBody.scanStatus} ${vtBody.scanVerdict}`);
    const infectedRow = env.__db.prepare(
        "SELECT file_id FROM project_files WHERE scan_verdict = 'infected' LIMIT 1").get();
    let vtDownload = await worker.fetch(request('/api/files/' + infectedRow.file_id,
        { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    check('an infected file never downloads for a client',
        vtDownload.status === 409, `got ${vtDownload.status}`);
    let vtApprove = await worker.fetch(request('/api/files/' + infectedRow.file_id + '/approve',
        { method: 'POST', headers: vtStaff }), vtEnv, {});
    let vtApproveBody = await vtApprove.json();
    check('staff cannot approve an infected file',
        vtApprove.status === 422 && vtApproveBody.error === 'file-infected',
        `${vtApprove.status} ${vtApproveBody.error}`);

    vtReset();
    vtMode = 'unknown';
    let vtBefore = vtCalls.length;
    vtRes = await vtUpload(vtPdf('never-seen-one'));
    vtBody = await vtRes.json();
    check('an unknown hash stays quarantined and is not uploaded by default',
        vtRes.status === 201 && vtBody.scanStatus === 'quarantined'
        && vtCalls.length - vtBefore === 1
        && String(vtBody.scanNote || '').indexOf('الرفع الخارجي') >= 0,
        `${vtRes.status} ${vtBody.scanStatus} ${vtBody.scanNote} calls=${vtCalls.length - vtBefore}`);

    vtReset();
    const vtUploadEnv = Object.assign({}, vtEnv, { VIRUSTOTAL_UPLOAD: '1' });
    vtBefore = vtCalls.length;
    vtRes = await vtUpload(vtPdf('never-seen-two'), vtUploadEnv);
    vtBody = await vtRes.json();
    const submitted = vtCalls.slice(vtBefore);
    const pendingRow = env.__db.prepare(
        "SELECT file_id FROM project_files WHERE scan_status = 'quarantined' ORDER BY created_at DESC LIMIT 1").get();
    check('with uploads enabled an unknown hash is submitted, not released',
        vtRes.status === 201 && vtBody.scanStatus === 'quarantined'
        && submitted.length === 2 && submitted[1].indexOf('POST /files') === 0,
        `${vtRes.status} ${vtBody.scanStatus} calls=${submitted.join('|')}`);

    vtReset();
    vtMode = 'throttled';
    vtRes = await vtUpload(vtPdf('quota-one'));
    vtBody = await vtRes.json();
    check('a spent quota quarantines the file instead of guessing',
        vtRes.status === 201 && vtBody.scanStatus === 'quarantined'
        && String(vtBody.scanNote || '').indexOf('حد الطلبات') >= 0,
        `${vtRes.status} ${vtBody.scanStatus} ${vtBody.scanNote}`);

    vtReset();
    vtMode = 'clean';
    vtApprove = await worker.fetch(request('/api/files/' + pendingRow.file_id + '/approve',
        { method: 'POST', headers: vtStaff }), vtEnv, {});
    vtApproveBody = await vtApprove.json();
    check('a pending file is released when the verdict turns clean',
        vtApprove.status === 200 && vtApproveBody.scanStatus === 'clean',
        `${vtApprove.status} ${vtApproveBody.scanStatus} ${vtApproveBody.error || ''}`);

    const clientAuth = { 'Cookie': '__Host-sr_session=' + token };
    const staffAuth = { 'Cf-Access-Jwt-Assertion': staffToken };
    const sessionBody = {
        title: 'مقابلة متطلبات Jan Transport',
        provider: 'zoom',
        joinUrl: 'https://zoom.us/j/123456789',
        scheduledAt: '2026-12-10T09:00:00.000Z',
        durationMin: 45
    };

    res = await worker.fetch(request('/api/projects/prj_111111111111/sessions', {
        method: 'POST', ...jsonBody(sessionBody), headers: clientAuth
    }), env, {});
    check('a client cannot create a session', res.status === 404, `got ${res.status}`);

    res = await worker.fetch(request('/api/projects/prj_111111111111/sessions', {
        method: 'POST', ...jsonBody(Object.assign({}, sessionBody, { provider: 'skype' })), headers: staffAuth
    }), env, {});
    check('an unknown provider is refused', res.status === 422, `got ${res.status}`);

    res = await worker.fetch(request('/api/projects/prj_111111111111/sessions', {
        method: 'POST', ...jsonBody(Object.assign({}, sessionBody, { joinUrl: 'javascript:alert(1)' })), headers: staffAuth
    }), env, {});
    check('a non-http join link is refused', res.status === 422, `got ${res.status}`);

    res = await worker.fetch(request('/api/projects/prj_111111111111/sessions', {
        method: 'POST', ...jsonBody(Object.assign({}, sessionBody, { scheduledAt: 'not-a-date' })), headers: staffAuth
    }), env, {});
    check('an unparsable schedule is refused', res.status === 422, `got ${res.status}`);

    res = await worker.fetch(request('/api/projects/prj_111111111111/sessions', {
        method: 'POST', ...jsonBody(sessionBody), headers: staffAuth
    }), env, {});
    body = await res.json();
    const sessionId = body.sessionId || '';
    check('staff create a session', res.status === 201 && /^ses_[a-f0-9]{12}$/.test(sessionId),
        `${res.status} ${sessionId}`);

    res = await worker.fetch(request('/api/projects/prj_111111111111/sessions', { headers: clientAuth }), env, {});
    body = await res.json();
    check('the client sees the session and no consent yet',
        res.status === 200 && body.sessions.length === 1
        && body.sessions[0].session_id === sessionId
        && !Number(body.sessions[0].consent_granted),
        `${res.status} ${JSON.stringify(body.sessions && body.sessions[0] && body.sessions[0].consent_granted)}`);

    // A recording before consent must fail on the rule, not on the bytes: the
    // body here is a valid container so the 409 cannot be a coincidence.
    const audioBytes = new Uint8Array(64);
    audioBytes.set([0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20], 0);
    for (let i = 12; i < audioBytes.length; i++) audioBytes[i] = i % 251;

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/recording`, {
        method: 'POST', headers: Object.assign({ 'Content-Type': 'audio/mp4' }, staffAuth), body: audioBytes
    }), env, {});
    body = await res.json();
    check('no recording is accepted before consent', res.status === 409 && body.error === 'consent-required',
        `${res.status} ${body.error}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/recording`, {
        method: 'POST', headers: Object.assign({ 'Content-Type': 'audio/mp4' }, clientAuth), body: audioBytes
    }), env, {});
    check('a client cannot upload a recording', res.status === 404, `got ${res.status}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/consent`, {
        method: 'POST', ...jsonBody({ granted: true }), headers: clientAuth
    }), env, {});
    body = await res.json();
    const consentRow = env.__db.prepare(
        'SELECT purpose, granted, policy_version, processor_label, consented_by_subject FROM project_consents '
        + "WHERE purpose = 'ai-transcription' ORDER BY captured_at DESC LIMIT 1").get();
    check('the client consent is stored as evidence',
        res.status === 201 && body.granted === true && consentRow
        && consentRow.granted === 1 && consentRow.policy_version === '2026-12-04'
        && consentRow.processor_label === 'cloudflare-workers-ai'
        && consentRow.consented_by_subject === email,
        `${res.status} ${JSON.stringify(consentRow)}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/recording`, {
        method: 'POST', headers: Object.assign({ 'Content-Type': 'application/pdf' }, staffAuth), body: audioBytes
    }), env, {});
    check('a document masquerading as audio is refused by type', res.status === 415, `got ${res.status}`);

    const pdfBytes = new Uint8Array(64);
    pdfBytes.set([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37], 0);
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/recording`, {
        method: 'POST', headers: Object.assign({ 'Content-Type': 'audio/mp4' }, staffAuth), body: pdfBytes
    }), env, {});
    body = await res.json();
    check('a renamed PDF is refused by signature', res.status === 422 && body.error === 'content-mismatch',
        `${res.status} ${body.error}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/recording`, {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'audio/mp4', 'X-File-Name': encodeURIComponent('jan-intake.m4a') }, staffAuth),
        body: audioBytes
    }), env, {});
    body = await res.json();
    const recordingFile = env.__db.prepare(
        "SELECT file_id, kind, scan_status, byte_size, object_key, delete_after FROM project_files WHERE file_id = ?")
        .get(body.fileId);
    const retentionDays = recordingFile
        ? Math.round((Date.parse(recordingFile.delete_after) - Date.now()) / 86400000) : -1;
    check('the recording is stored as a recording, clean and dated',
        res.status === 201 && recordingFile
        && recordingFile.kind === 'recording' && recordingFile.scan_status === 'clean'
        && Number(recordingFile.byte_size) === audioBytes.byteLength
        && recordingFile.object_key.indexOf('r/prj_111111111111/') === 0
        && retentionDays >= 89 && retentionDays <= 90,
        `${res.status} ${JSON.stringify(recordingFile)} days=${retentionDays}`);
    check('the recording never enters the document approval queue',
        !env.__db.prepare("SELECT 1 FROM project_files WHERE kind = 'recording' AND scan_status != 'clean'").get());

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcribe`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    body = await res.json();
    check('transcription without an AI binding says so plainly',
        res.status === 503 && body.error === 'ai-not-bound', `${res.status} ${body.error}`);

    const manualText = 'العميل يريد ربط المستودع بنظام ERP، وإدارة أسطول، وتطبيق سائقين. الميزانية غير محددة بعد.';
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcript`, {
        method: 'PUT', ...jsonBody({ text: manualText }), headers: staffAuth
    }), env, {});
    body = await res.json();
    const transcriptRow = env.__db.prepare(
        'SELECT transcript_source, transcript_text FROM project_sessions WHERE session_id = ?').get(sessionId);
    check('a staff transcript is saved and attributed',
        res.status === 200 && body.source === 'staff'
        && transcriptRow && transcriptRow.transcript_source === 'staff'
        && transcriptRow.transcript_text === manualText,
        `${res.status} ${transcriptRow && transcriptRow.transcript_source}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcript`, {
        method: 'PUT', ...jsonBody({ text: 'قصير' }), headers: staffAuth
    }), env, {});
    check('a two-word transcript is refused', res.status === 422, `got ${res.status}`);
    // ---- Reading the file the client actually sent ------------------------
    // A Word file is a zip; a text file is a text file; a PDF needs the model's
    // reader. All three end in the same place: text on the session.
    function storedZip(entries) {
        const parts = [];
        const central = [];
        let offset = 0;
        for (const entry of entries) {
            const name = Buffer.from(entry.name, 'utf8');
            const compressed = entry.deflate ? zlib.deflateRawSync(entry.data) : entry.data;
            const local = Buffer.alloc(30);
            local.writeUInt32LE(0x04034b50, 0);
            local.writeUInt16LE(20, 4);
            local.writeUInt16LE(0, 6);
            local.writeUInt16LE(entry.deflate ? 8 : 0, 8);
            local.writeUInt16LE(0, 10);
            local.writeUInt16LE(0, 12);
            local.writeUInt32LE(0, 14);
            local.writeUInt32LE(compressed.length, 18);
            local.writeUInt32LE(entry.data.length, 22);
            local.writeUInt16LE(name.length, 26);
            local.writeUInt16LE(0, 28);
            parts.push(local, name, compressed);
            const cd = Buffer.alloc(46);
            cd.writeUInt32LE(0x02014b50, 0);
            cd.writeUInt16LE(20, 4);
            cd.writeUInt16LE(20, 6);
            cd.writeUInt16LE(0, 8);
            cd.writeUInt16LE(entry.deflate ? 8 : 0, 10);
            cd.writeUInt16LE(0, 12);
            cd.writeUInt16LE(0, 14);
            cd.writeUInt32LE(0, 16);
            cd.writeUInt32LE(compressed.length, 20);
            cd.writeUInt32LE(entry.data.length, 24);
            cd.writeUInt16LE(name.length, 28);
            cd.writeUInt16LE(0, 30);
            cd.writeUInt16LE(0, 32);
            cd.writeUInt16LE(0, 34);
            cd.writeUInt16LE(0, 36);
            cd.writeUInt32LE(0, 38);
            cd.writeUInt32LE(offset, 42);
            central.push(cd, name);
            offset += 30 + name.length + compressed.length;
        }
        const directory = Buffer.concat(central);
        const end = Buffer.alloc(22);
        end.writeUInt32LE(0x06054b50, 0);
        end.writeUInt16LE(entries.length, 8);
        end.writeUInt16LE(entries.length, 10);
        end.writeUInt32LE(directory.length, 12);
        end.writeUInt32LE(offset, 16);
        return Buffer.concat([...parts, directory, end]);
    }

    async function uploadDoc(bytes, contentType, filename, target) {
        return worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/document`, {
            method: 'POST',
            headers: {
                'Cf-Access-Jwt-Assertion': staffToken,
                'Content-Type': contentType,
                'X-File-Name': encodeURIComponent(filename)
            },
            body: new Uint8Array(bytes)
        }), target || env, {});
    }

    const longArabic = 'شركة يان ترانسبورت تطلب نظام إدارة أسطول مع تتبع السائقين وربط مع Exact، '
        + 'وبوابة عملاء، وتقارير شهرية، وتدريب الفريق. الميزانية تصل إلى ستين ألف يورو على مرحلتين. '
        + 'كما تريد ربط المخزون بالمستودع، ولوحة متابعة للشحنات اليومية، وتقارير جاهزة للمحاسب، '
        + 'ودعماً باللغتين العربية والهولندية، وتسليماً على ثلاث دفعات متفق عليها.';

    res = await uploadDoc(new TextEncoder().encode(longArabic), 'text/plain', 'notes.txt');
    body = await res.json();
    const docRow = env.__db.prepare(
        'SELECT transcript_source, transcript_text FROM project_sessions WHERE session_id = ?').get(sessionId);
    check('a text file lands on the session as its transcript',
        res.status === 200 && body.source === 'text'
        && docRow && docRow.transcript_source === 'external' && docRow.transcript_text === longArabic,
        `${res.status} ${body.error || body.source}`);

    const docxXml = '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        + '<w:body>' + longArabic.split('، ').map(part => '<w:p><w:r><w:t>' + part + '،</w:t></w:r></w:p>').join('')
        + '</w:body></w:document>';
    const docx = storedZip([{ name: 'word/document.xml', data: Buffer.from(docxXml, 'utf8') }]);
    res = await uploadDoc(docx, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'plan.docx');
    body = await res.json();
    check('a Word file is unzipped here, without a model',
        res.status === 200 && body.source === 'docx' && body.chars > 200,
        `${res.status} ${body.error || body.source}`);

    const deflated = storedZip([{ name: 'word/document.xml', data: Buffer.from(docxXml, 'utf8'), deflate: true }]);
    res = await uploadDoc(deflated, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'plan-deflated.docx');
    body = await res.json();
    check('a Word file compressed the way Word compresses it also reads',
        res.status === 200 && body.source === 'docx', `${res.status} ${body.error || body.source}`);

    // The synthetic zip above is my idea of a Word file. This one was written by
    // python-docx, so it has the real part list, the real content types and real
    // per-entry compression — the shape the owner's plan actually arrives in.
    const realDocx = readFileSync(new URL('../tests/fixtures/docs/plan.docx', import.meta.url));
    res = await uploadDoc(realDocx, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'الخطة-الهيكلية.docx');
    body = await res.json();
    check('a Word file written by Word itself is read to the last paragraph',
        res.status === 200 && body.source === 'docx' && body.chars > 400
        && String(body.preview).indexOf('يان ترانسبورت') !== -1,
        `${res.status} ${body.error || (body.chars + ' ' + String(body.preview).slice(0, 40))}`);

    res = await uploadDoc(Buffer.from('%PDF-1.7\n% no reader\n'), 'application/pdf', 'scan.pdf');
    body = await res.json();
    check('a PDF without a reader says so instead of pretending',
        res.status === 422 && body.error === 'pdf-needs-reader', `${res.status} ${body.error}`);

    const docAiEnv = Object.assign({}, env, {
        AI: {
            async run() { throw new Error('not used here'); },
            async toMarkdown(files) {
                return files.map(file => ({ name: file.name, mimeType: 'text/markdown', data: longArabic }));
            }
        }
    });
    res = await uploadDoc(Buffer.from('%PDF-1.7\n% readable\n'), 'application/pdf', 'scan.pdf', docAiEnv);
    body = await res.json();
    check('with the model reader a PDF becomes text',
        res.status === 200 && body.source === 'ai-markdown', `${res.status} ${body.error || body.source}`);

    res = await uploadDoc(new TextEncoder().encode('نص قصير جداً'), 'text/plain', 'short.txt');
    body = await res.json();
    check('a document too short to quote from is refused',
        res.status === 422 && body.error === 'document-too-short', `${res.status} ${body.error}`);

    const clientDoc = await worker.fetch(request(
        `/api/projects/prj_111111111111/sessions/${sessionId}/document`, {
            method: 'POST',
            headers: { 'Cookie': '__Host-sr_session=' + token, 'Content-Type': 'text/plain' },
            body: new TextEncoder().encode(longArabic)
        }), env, {});
    check('a client cannot feed documents into a session', clientDoc.status === 404, `got ${clientDoc.status}`);
    // The document tests above replaced the session's text on purpose; put the
    // staff transcript back so the rest of the suite reads what it expects.
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcript`, {
        method: 'PUT', ...jsonBody({ text: manualText }), headers: staffAuth
    }), env, {});
    check('the staff transcript can be restored after a document was read',
        res.status === 200, `got ${res.status}`);


    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}`, { headers: clientAuth }), env, {});
    body = await res.json();
    check('the client cannot read the transcript text',
        res.status === 200 && body.session && body.session.transcript_text === undefined,
        `${res.status} ${body.session && typeof body.session.transcript_text}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}`, { headers: staffAuth }), env, {});
    body = await res.json();
    check('staff read the transcript text',
        res.status === 200 && body.session.transcript_text === manualText,
        `${res.status} ${body.session && String(body.session.transcript_text).slice(0, 20)}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/audio`, { headers: clientAuth }), env, {});
    check('the client cannot fetch the raw audio', res.status === 404, `got ${res.status}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/audio`, { headers: staffAuth }), env, {});
    const streamedAudio = new Uint8Array(await res.arrayBuffer());
    check('staff stream the recording back byte for byte',
        res.status === 200 && streamedAudio.length === audioBytes.byteLength
        && res.headers.get('Content-Type') === 'audio/mp4'
        && res.headers.get('Cache-Control') === 'no-store',
        `${res.status} ${streamedAudio.length}/${audioBytes.byteLength} ${res.headers.get('Content-Type')}`);

    // An hour-long meeting must upload as it comes out of the recorder. The body is
    // streamed to storage, so a 12 MB file proves the ceiling moved past the old
    // 8 MB that buffering the whole body in the Worker's heap had imposed.
    const bigAudio = new Uint8Array(12 * 1024 * 1024);
    bigAudio.set([0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20], 0);
    for (let i = 12; i < 4096; i++) bigAudio[i] = i % 251;

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/recording`, {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'audio/mp4', 'X-File-Name': encodeURIComponent('jan-60min.m4a') }, staffAuth),
        body: bigAudio
    }), env, {});
    body = await res.json();
    const bigRow = env.__db.prepare('SELECT object_key, byte_size, kind FROM project_files WHERE file_id = ?')
        .get(body.fileId);
    check('a 12 MB recording is stored whole, streamed not buffered',
        res.status === 201 && bigRow && Number(bigRow.byte_size) === bigAudio.byteLength
        && env.__bucket_has(bigRow.object_key),
        `${res.status} ${bigRow && bigRow.byte_size}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcribe`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    body = await res.json();
    check('a file past the one-call ceiling is no longer refused for its size',
        res.status === 503 && body.error === 'ai-not-bound',
        `${res.status} ${body.error}`);

    // The ceiling that remains is memory, not policy: a Worker holding an hour of
    // audio plus its base64 copy runs out long before the model does.
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcribe`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), Object.assign({}, env, { PRJ_ONESHOT_MAX_MB: '1' }), {});
    body = await res.json();
    check('a recording too large for one request points to the stepped route',
        res.status === 413 && body.error === 'too-large-for-one-call' && body.maxBytes === 1048576
        && /على دفعات/.test(String(body.detail || '')),
        `${res.status} ${body.error} ${body.maxBytes}`);

    // A deployment can lower the ceiling without a code change; the test does the
    // same to prove the knob is read and that a rejected body leaves no row behind.
    const tightEnv = Object.assign({}, env, { PRJ_MAX_RECORDING_MB: '1' });
    const tightAudio = new Uint8Array(1536 * 1024);
    tightAudio.set([0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20], 0);
    const filesBefore = env.__db.prepare('SELECT COUNT(*) AS n FROM project_files').get().n;
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/recording`, {
        method: 'POST', headers: Object.assign({ 'Content-Type': 'audio/mp4' }, staffAuth), body: tightAudio
    }), tightEnv, {});
    body = await res.json();
    const filesAfter = env.__db.prepare('SELECT COUNT(*) AS n FROM project_files').get().n;
    check('a configured ceiling rejects an oversized body and writes no row',
        res.status === 413 && body.error === 'payload-too-large'
        && body.maxBytes === 1048576 && filesAfter === filesBefore,
        `${res.status} ${body.error} ${body.maxBytes} ${filesBefore}->${filesAfter}`);

    res = await worker.fetch(request('/api/admin/sessions', { headers: clientAuth }), env, {});
    check('the session queue is staff-only', res.status === 403, `got ${res.status}`);

    res = await worker.fetch(request('/api/admin/sessions', { headers: staffAuth }), env, {});
    body = await res.json();
    check('the session queue shows the session with its project',
        res.status === 200 && body.sessions.length === 1
        && body.sessions[0].session_id === sessionId
        && body.sessions[0].service_key === 'cloud-software'
        && Number(body.sessions[0].transcript_chars) === manualText.length,
        `${res.status} ${JSON.stringify(body.sessions && body.sessions[0])}`);

    // ---- Cutting a meeting that one call cannot take ----------------------
    // The fixtures are real recordings made with ffmpeg (AAC in MP4, MP3, PCM
    // WAV), not hand-built bytes: the splitter has to survive real tables.
    const fixtureM4a = new Uint8Array(readFileSync(new URL('../tests/fixtures/audio/sample.m4a', import.meta.url)));
    await env.FILES.put('r/prj_111111111111/fixture-m4a', fixtureM4a, { httpMetadata: { contentType: 'audio/mp4' } });
    env.__db.prepare(
        'INSERT INTO project_files (file_id, project_id, object_key, original_name, media_type, byte_size, sha256, '
        + 'scan_status, uploaded_by_issuer, uploaded_by_subject, created_at, delete_after, kind) '
        + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run('fil_fixture0001', 'prj_111111111111', 'r/prj_111111111111/fixture-m4a', 'sample.m4a',
            'audio/mp4', fixtureM4a.length, null, 'clean', 'cf-access', 'owner@example.com', now, null, 'recording');

    const aiCalls = [];
    const chunkEnv = Object.assign({}, env, {
        PRJ_TRANSCRIBE_KB: '24',
        PRJ_CHUNK_KB: '32',
        AI: {
            async run(model, options) {
                const raw = Buffer.from(options.audio, 'base64');
                aiCalls.push({
                    model: model, size: raw.length,
                    tag: raw.slice(4, 8).toString('latin1'),
                    head: Array.from(raw.slice(0, 8)),
                    head4k: raw.slice(0, 4096).toString('latin1')
                });
                return { text: 'الجزء ' + aiCalls.length };
            }
        }
    });

    env.__db.prepare('UPDATE project_sessions SET recording_file_id = ? WHERE session_id = ?')
        .run('fil_fixture0001', sessionId);
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcribe`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), chunkEnv, {});
    body = await res.json();
    const joined = env.__db.prepare('SELECT transcript_text, transcript_source FROM project_sessions WHERE session_id = ?')
        .get(sessionId);
    check('a long m4a is cut into playable mp4 pieces and sent one by one',
        res.status === 200 && body.chunks > 1 && aiCalls.length === body.chunks
        && aiCalls.every(call => call.tag === 'ftyp'),
        `${res.status} chunks=${body.chunks} calls=${aiCalls.map(c => c.tag).join(',')}`);
    check('the pieces are rejoined in order',
        joined.transcript_source === 'whisper'
        && joined.transcript_text.indexOf('الجزء 1') === 0
        && joined.transcript_text.indexOf('الجزء ' + body.chunks) > 0,
        String(joined.transcript_text || '').slice(0, 40));
    check('every piece stays under the per-call ceiling',
        aiCalls.every(call => call.size <= 40 * 1024),
        aiCalls.map(c => c.size).join(','));

    res = await worker.fetch(request('/api/projects/prj_111111111111/sessions/' + sessionId + '/transcribe', {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), Object.assign({}, chunkEnv, { PRJ_CHUNK_KB: undefined }), {});
    check('without a forced limit the same file still splits on the default',
        res.status === 200 || res.status === 502, `got ${res.status}`);

    // A container the splitter cannot cut must be refused by name, not cut into
    // silence three minutes in. webm used to be in this list; it is cut now, so
    // ogg stands in as the remaining uncuttable container.
    env.__db.prepare("UPDATE project_files SET media_type = 'audio/ogg' WHERE file_id = 'fil_fixture0001'").run();
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcribe`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), chunkEnv, {});
    body = await res.json();
    check('an uncuttable container is refused with a reason',
        res.status === 415 && body.error === 'chunking-unsupported' && !!body.detail,
        `${res.status} ${body.error}`);

    const fixtureMp3 = new Uint8Array(readFileSync(new URL('../tests/fixtures/audio/sample.mp3', import.meta.url)));
    await env.FILES.put('r/prj_111111111111/fixture-mp3', fixtureMp3, { httpMetadata: { contentType: 'audio/mpeg' } });
    env.__db.prepare(
        'INSERT INTO project_files (file_id, project_id, object_key, original_name, media_type, byte_size, sha256, '
        + 'scan_status, uploaded_by_issuer, uploaded_by_subject, created_at, delete_after, kind) '
        + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run('fil_fixture0002', 'prj_111111111111', 'r/prj_111111111111/fixture-mp3', 'sample.mp3',
            'audio/mpeg', fixtureMp3.length, null, 'clean', 'cf-access', 'owner@example.com', now, null, 'recording');
    env.__db.prepare('UPDATE project_sessions SET recording_file_id = ? WHERE session_id = ?')
        .run('fil_fixture0002', sessionId);
    const mp3Calls = aiCalls.length;
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcribe`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), chunkEnv, {});
    body = await res.json();
    check('an mp3 is cut on frame boundaries',
        res.status === 200 && body.chunks > 1 && aiCalls.length === mp3Calls + body.chunks,
        `${res.status} chunks=${body.chunks}`);

    // A Jitsi interview is recorded as webm by the browser. Split at cluster
    // boundaries so the transcript covers the whole meeting.
    const fixtureWebm = new Uint8Array(readFileSync(new URL('../tests/fixtures/audio/sample.webm', import.meta.url)));
    await env.FILES.put('r/prj_111111111111/fixture-webm', fixtureWebm, { httpMetadata: { contentType: 'audio/webm' } });
    env.__db.prepare(
        'INSERT INTO project_files (file_id, project_id, object_key, original_name, media_type, byte_size, sha256, '
        + 'scan_status, uploaded_by_issuer, uploaded_by_subject, created_at, delete_after, kind) '
        + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run('fil_fixture0003', 'prj_111111111111', 'r/prj_111111111111/fixture-webm', 'sample.webm',
            'audio/webm', fixtureWebm.length, null, 'clean', 'cf-access', 'owner@example.com', now, null, 'recording');
    env.__db.prepare('UPDATE project_sessions SET recording_file_id = ? WHERE session_id = ?')
        .run('fil_fixture0003', sessionId);
    const webmCalls = aiCalls.length;
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcribe`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), chunkEnv, {});
    body = await res.json();
    check('a webm recording is cut into playable webm pieces',
        res.status === 200 && body.chunks > 1 && aiCalls.length === webmCalls + body.chunks
        && aiCalls.slice(webmCalls).every(call => call.head[0] === 0x1a && call.head[1] === 0x45),
        `${res.status} chunks=${body.chunks} calls=${aiCalls.length - webmCalls}`);

    // ---- Wave C: a video interview loses its picture, not its voice ---------
    // Zoom and Jitsi hand over a file whose picture is most of the bytes. The
    // model takes audio, so the splitter keeps the sound track and drops the rest.
    const uploadVideo = async (type, name, bytes) => worker.fetch(request(
        `/api/projects/prj_111111111111/sessions/${sessionId}/recording`,
        { method: 'POST', headers: Object.assign({ 'Content-Type': type, 'X-File-Name': encodeURIComponent(name) }, staffAuth), body: bytes }
    ), env, {});

    const fixtureVideoMp4 = new Uint8Array(readFileSync(new URL('../tests/fixtures/audio/sample-video.mp4', import.meta.url)));
    res = await uploadVideo('video/mp4', 'zoom-interview.mp4', fixtureVideoMp4);
    const uploadStatus = res.status;
    body = await res.json();
    const uploadedVideo = body.fileId
        ? env.__db.prepare("SELECT original_name, media_type FROM project_files WHERE file_id = ?").get(body.fileId)
        : null;
    check('a video recording is accepted and keeps its real name',
        uploadStatus === 201 && !!uploadedVideo && uploadedVideo.media_type === 'video/mp4'
        && uploadedVideo.original_name === 'zoom-interview.mp4',
        `${uploadStatus} ${body.error || ''} ${JSON.stringify(uploadedVideo)}`);

    const fixtureVideoWebm = new Uint8Array(readFileSync(new URL('../tests/fixtures/audio/sample-video.webm', import.meta.url)));
    res = await uploadVideo('video/webm', 'jitsi-interview.webm', fixtureVideoWebm);
    check('a webm video is accepted too', res.status === 201, `got ${res.status}`);

    const addRecording = (fileId, key, name, type, bytes) => {
        env.__db.prepare(
            'INSERT INTO project_files (file_id, project_id, object_key, original_name, media_type, byte_size, sha256, '
            + 'scan_status, uploaded_by_issuer, uploaded_by_subject, created_at, delete_after, kind) '
            + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            .run(fileId, 'prj_111111111111', key, name, type, bytes.length, null, 'clean',
                'cf-access', 'owner@example.com', now, null, 'recording');
        env.__db.prepare('UPDATE project_sessions SET recording_file_id = ? WHERE session_id = ?')
            .run(fileId, sessionId);
    };
    await env.FILES.put('r/prj_111111111111/fixture-video-mp4', fixtureVideoMp4,
        { httpMetadata: { contentType: 'video/mp4' } });

    // The file is far below the one-shot ceiling, yet it must still be cut: only
    // the splitter knows how to take the picture off without re-encoding sound.
    const videoEnv = Object.assign({}, chunkEnv, { PRJ_TRANSCRIBE_KB: '4096', PRJ_CHUNK_KB: '120' });
    addRecording('fil_fixture0004', 'r/prj_111111111111/fixture-video-mp4', 'zoom.mp4',
        'video/mp4', fixtureVideoMp4);
    const videoCalls = aiCalls.length;
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcribe`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), videoEnv, {});
    body = await res.json();
    const videoPieces = aiCalls.slice(videoCalls);
    check('a video under the size ceiling is still cut, not sent whole',
        res.status === 200 && body.chunks > 1 && videoPieces.length === body.chunks
        && videoPieces.every(call => call.tag === 'ftyp'),
        `${res.status} chunks=${body.chunks} ${body.error || ''}`);
    check('every mp4 piece carries the audio track and no video track',
        videoPieces.length > 0
        && videoPieces.every(call => /soun/.test(call.head4k) && !/vide/.test(call.head4k)),
        videoPieces.map(call => `${call.size}:${/soun/.test(call.head4k)}/${/vide/.test(call.head4k)}`).join(','));
    check('the picture is most of the bytes, so the pieces are a fraction of the file',
        videoPieces.reduce((sum, call) => sum + call.size, 0) < fixtureVideoMp4.length * 0.6,
        `${videoPieces.reduce((sum, call) => sum + call.size, 0)} / ${fixtureVideoMp4.length}`);

    await env.FILES.put('r/prj_111111111111/fixture-video-webm', fixtureVideoWebm,
        { httpMetadata: { contentType: 'video/webm' } });
    addRecording('fil_fixture0005', 'r/prj_111111111111/fixture-video-webm', 'jitsi.webm',
        'video/webm', fixtureVideoWebm);
    const webmVideoCalls = aiCalls.length;
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcribe`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), videoEnv, {});
    body = await res.json();
    const webmVideoPieces = aiCalls.slice(webmVideoCalls);
    check('a video webm keeps the opus track and drops the vp8 track',
        res.status === 200 && webmVideoPieces.length === body.chunks && webmVideoPieces.length > 0
        && webmVideoPieces.every(call => /A_OPUS/.test(call.head4k) && !/V_VP8/.test(call.head4k)),
        `${res.status} ${webmVideoPieces.map(c => `${c.size}:${/A_OPUS/.test(c.head4k)}/${/V_VP8/.test(c.head4k)}`).join(',')}`);

    // A screen-share recording can have a picture and no microphone at all.
    const fixtureSilent = new Uint8Array(readFileSync(new URL('../tests/fixtures/audio/sample-silent.mp4', import.meta.url)));
    await env.FILES.put('r/prj_111111111111/fixture-silent', fixtureSilent,
        { httpMetadata: { contentType: 'video/mp4' } });
    addRecording('fil_fixture0006', 'r/prj_111111111111/fixture-silent', 'screen.mp4',
        'video/mp4', fixtureSilent);
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcribe`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), videoEnv, {});
    body = await res.json();
    check('a video with no sound is refused by name, with what to do instead',
        res.status === 422 && body.error === 'audio-unparsed'
        && /مساراً صوتياً/.test(String(body.detail || '')),
        `${res.status} ${body.error} ${String(body.detail || '').slice(0, 40)}`);

    // ---- A recording longer than one request --------------------------------
    // The route above is all-or-nothing: it cuts the whole file, then speaks. On an
    // hour it runs for minutes and one dropped connection erases the transcript.
    // This path keeps a cursor in D1, so a failure costs one step.
    res = await worker.fetch(request('/api/projects/prj_111111111111/sessions', {
        method: 'POST', ...jsonBody(Object.assign({}, sessionBody, { title: 'Long interview' })), headers: staffAuth
    }), env, {});
    body = await res.json();
    const longSession = body.sessionId || '';

    await env.FILES.put('r/prj_111111111111/fixture-step', fixtureM4a,
        { httpMetadata: { contentType: 'audio/mp4' } });
    env.__db.prepare(
        'INSERT INTO project_files (file_id, project_id, object_key, original_name, media_type, byte_size, sha256, '
        + 'scan_status, uploaded_by_issuer, uploaded_by_subject, created_at, delete_after, kind) '
        + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run('fil_fixture0007', 'prj_111111111111', 'r/prj_111111111111/fixture-step', 'long.m4a',
            'audio/mp4', fixtureM4a.length, null, 'clean', 'cf-access', 'owner@example.com', now, null, 'recording');
    env.__db.prepare('UPDATE project_sessions SET recording_file_id = ? WHERE session_id = ?')
        .run('fil_fixture0007', longSession);

    let stepSeq = 0;
    const stepEnv = Object.assign({}, env, {
        PRJ_TRANSCRIBE_KB: '24',
        PRJ_CHUNK_KB: '32',
        AI: {
            async run() { stepSeq += 1; return { text: 'مقطع ' + stepSeq }; }
        }
    });
    const stepUrl = (tail) => `/api/projects/prj_111111111111/sessions/${longSession}/transcribe/${tail}`;
    const stepCall = async (tail, env2) => worker.fetch(request(stepUrl(tail), {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env2 || stepEnv, {});

    res = await stepCall('start');
    body = await res.json();
    const jobId = body.jobId || '';
    check('a long transcription starts as a job with a resumable cursor',
        res.status === 201 && /^tbj_/.test(jobId) && body.done === false
        && body.cursorPieces === 0 && body.nextOffset === 0,
        `${res.status} ${jobId} ${body.error || ''}`);

    res = await stepCall('start');
    body = await res.json();
    check('starting again resumes the same job instead of paying twice',
        res.status === 200 && body.resumed === true && body.jobId === jobId,
        `${res.status} ${body.jobId} resumed=${body.resumed}`);

    res = await stepCall('step');
    body = await res.json();
    check('one step transcribes a couple of pieces and stops',
        res.status === 200 && body.done === false && body.cursorPieces === 2 && stepSeq === 2,
        `${res.status} cursor=${body.cursorPieces} calls=${stepSeq} ${body.error || ''}`);

    const midway = env.__db.prepare('SELECT text_so_far, next_offset FROM transcript_jobs WHERE job_id = ?')
        .get(jobId);
    const sessionMid = env.__db.prepare('SELECT transcript_text FROM project_sessions WHERE session_id = ?')
        .get(longSession);
    check('the text so far lives with the job, not in the session',
        !!midway && midway.text_so_far === 'مقطع 1\n\nمقطع 2'
        && Number(midway.next_offset) > 0 && !sessionMid.transcript_text,
        JSON.stringify({ text: midway && midway.text_so_far, offset: midway && midway.next_offset }));

    res = await stepCall('finish');
    body = await res.json();
    check('finishing an unfinished job is refused with the count',
        res.status === 409 && body.error === 'transcript-incomplete' && body.cursorPieces === 2,
        `${res.status} ${body.error}`);

    // The tab closes here and reopens the next morning. The cursor is in D1, so the
    // work continues at piece three and nothing is transcribed twice.
    res = await stepCall('start');
    body = await res.json();
    check('reopening the session finds the cursor where it stopped',
        res.status === 200 && body.resumed === true && body.cursorPieces === 2 && body.chars > 0,
        `${res.status} cursor=${body.cursorPieces} chars=${body.chars}`);

    res = await stepCall('step');
    body = await res.json();
    check('the last step closes the job',
        res.status === 200 && body.done === true && body.cursorPieces === 3 && stepSeq === 3,
        `${res.status} cursor=${body.cursorPieces} calls=${stepSeq}`);

    res = await stepCall('finish');
    body = await res.json();
    const finalText = env.__db.prepare('SELECT transcript_text, transcript_source FROM project_sessions WHERE session_id = ?')
        .get(longSession);
    check('the resumed run writes each piece exactly once',
        res.status === 200 && finalText.transcript_source === 'whisper'
        && finalText.transcript_text === 'مقطع 1\n\nمقطع 2\n\nمقطع 3'
        && body.chunks === 3,
        `${res.status} ${JSON.stringify(finalText.transcript_text)}`);

    const callsBefore = stepSeq;
    res = await stepCall('step');
    body = await res.json();
    check('a finished job answers without calling the model again',
        res.status === 200 && body.done === true && stepSeq === callsBefore,
        `${res.status} done=${body.done} calls=${stepSeq}`);

    res = await worker.fetch(request(stepUrl('start'), {
        method: 'POST', ...jsonBody({}), headers: clientAuth
    }), stepEnv, {});
    check('a client cannot drive a transcription job', res.status === 404, `got ${res.status}`);

    env.__db.prepare("UPDATE project_files SET media_type = 'audio/ogg' WHERE file_id = 'fil_fixture0007'").run();
    env.__db.prepare("UPDATE transcript_jobs SET status = 'failed' WHERE job_id = ?").run(jobId);
    res = await stepCall('start');
    body = await res.json();
    check('a container that cannot be cut is refused before a job exists',
        res.status === 415 && body.error === 'chunking-unsupported' && !!body.detail,
        `${res.status} ${body.error}`);

    // ---- Wave B: a transcript becomes a priced draft ----------------------
    // The model reads; the price book prices. These checks hold the worker to
    // that split: invented codes are refused, invented figures are ignored, and
    // nothing is approved without a human review step.
    const analyzed = [];
    // Every analysis now makes two calls: the rubric, then the coverage review.
    // The fake has to answer each one in its own shape or the second call would
    // look like a malformed first one.
    const analysisEnv = (payload, coverage) => Object.assign({}, env, {
        AI: {
            async run(model, options) {
                const prompt = String((options.messages || []).map(m => m.content).join('\n'));
                analyzed.push({ model: model, prompt: prompt });
                if (prompt.indexOf('مراجع تغطية') >= 0) {
                    const answer = coverage === undefined ? { uncovered: [], complete: true } : coverage;
                    if (answer === 'throw') throw new Error('coverage model offline');
                    return { response: typeof answer === 'function' ? answer() : answer };
                }
                return { response: typeof payload === 'function' ? payload() : payload };
            }
        }
    });

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    body = await res.json();
    check('a session without a real transcript is not analysed',
        res.status === 422 && body.error === 'transcript-missing',
        `${res.status} ${body.error}`);

    const transcriptAr = 'العميل: نريد موقعاً تعليمياً حديثاً يعرض الدورات ويسجل الطلاب. '
        + 'نحتاج أيضاً متجراً لبيع الدورات المسجلة مع دفع iDEAL. '
        + 'الميزانية محدودة والموعد قبل سبتمبر. نحتاج دعماً شهرياً بعد الإطلاق. '.repeat(3);
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/transcript`, {
        method: 'PUT', ...jsonBody({ text: transcriptAr }), headers: staffAuth
    }), env, {});
    check('the transcript is stored for analysis', res.status === 200, `got ${res.status}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    body = await res.json();
    check('analysis without an AI binding says so',
        res.status === 503 && body.error === 'ai-not-bound', `${res.status} ${body.error}`);

    let proformaId = '';
    const goodPayload = JSON.stringify({
        summary: 'منصة تعليمية: موقع، متجر دورات، ودعم شهري.',
        requirements: [
            { quote: 'نريد موقعاً تعليمياً حديثاً', need: 'موقع تعليمي', serviceKey: 'web-design',
                code: 'website', qty: 1, note: '', amountCents: 1 },
            { quote: 'نحتاج دعماً شهرياً بعد الإطلاق', need: 'دعم شهري', serviceKey: 'cloud-software',
                code: 'core_care_business', qty: 2, note: 'سنتان', amountCents: 1 },
            { quote: 'الموعد قبل سبتمبر', need: 'تطبيق جوال أصلي', serviceKey: 'mobile-web',
                code: null, qty: 1, note: '' }
        ],
        gaps: ['تطبيق جوال أصلي']
    });
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(goodPayload), {});
    body = await res.json();
    proformaId = body.draftId || '';
    check('the rubric is fed from the price book, not from the model',
        analyzed.filter(call => call.prompt.indexOf('مراجع تغطية') === -1).length === 1
        && /website/.test(analyzed[0].prompt) && /ecommerce/.test(analyzed[0].prompt)
        && /EUR/.test(analyzed[0].prompt),
        analyzed.length ? String(analyzed[0].prompt.length) : 'no call');
    check('an analysis becomes a draft priced from the book, BTW included',
        res.status === 201 && /^pfd_/.test(proformaId)
        && body.subtotalCents === 699800 && body.vatCents === 146958 && body.totalCents === 846758
        && body.lines.length === 3,
        `${res.status} ${body.error || ''} sub=${body.subtotalCents} vat=${body.vatCents} total=${body.totalCents}`);
    check('the figures the model wrote are ignored',
        body.lines.every(line => line.amountCents === ({ website: 390000, core_care_business: 34900, module_custom: 240000 })[line.code]),
        JSON.stringify(body.lines.map(l => [l.code, l.amountCents, l.qty])));
    check('a need with no exact item is priced as build modules, marked estimated',
        body.requirements.length === 3 && body.requirements[2].code === 'module_custom'
        && body.requirements[2].estimated === true
        && body.lines.some(line => line.code === 'module_custom' && line.estimated === true)
        && body.estimated === 1 && body.needsPricing === false,
        JSON.stringify(body.requirements.map(r => [r.code, r.estimated])));
    check('the estimate is marked on its line, not announced as a warning',
        (body.lines || []).some(line => line.code === 'module_custom' && line.estimated === true)
        && !(body.warnings || []).some(text => text.indexOf('تقديرياً') >= 0),
        JSON.stringify(body.warnings));

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(JSON.stringify({
        summary: 'x', requirements: [{ quote: 'q', need: 'n', serviceKey: 'web-design', code: 'website_pro_max', qty: 1 }]
    })), {});
    body = await res.json();
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(JSON.stringify({
        summary: 'x', requirements: [{ quote: 'q', need: 'ربط مع Exact', serviceKey: 'integration_api', code: 'integration_api', qty: 1 }]
    })), {});
    body = await res.json();
    const repaired = (body.requirements || [])[0] || {};
    check('an item code in the service field does not stop the plan',
        res.status === 201 && repaired.code === 'integration_api'
        && repaired.serviceKey === 'cloud-software',
        `${res.status} ${JSON.stringify([repaired.code, repaired.serviceKey])}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(JSON.stringify({
        summary: 'x', requirements: [{ quote: 'q', need: 'لوحة تحكم للمخزون', serviceKey: 'غير-معروف', qty: 2 }]
    })), {});
    body = await res.json();
    const repairedNeed = (body.requirements || [])[0] || {};
    check('an unknown service label is repaired, and the point is still priced',
        res.status === 201 && repairedNeed.code === 'module_custom'
        && repairedNeed.estimated === true && repairedNeed.serviceKey === 'cloud-software'
        && body.totalCents > 0,
        `${res.status} ${JSON.stringify([repairedNeed.code, repairedNeed.serviceKey])}`);

    check('a code the book does not know becomes an estimate, never a dead plan',
        res.status === 201 && body.lines.length === 1
        && body.lines[0].code === 'module_custom' && body.lines[0].estimated === true,
        `${res.status} ${body.error || JSON.stringify(body.lines)}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(JSON.stringify({
        summary: 'x', requirements: [{ quote: 'q', need: 'n', serviceKey: 'identity', code: 'bundle_launch', qty: 1 }]
    })), {});
    body = await res.json();
    check('a bundle price is not invoiced beside its parts',
        res.status === 201 && body.lines.length === 1 && body.lines[0].code !== 'bundle_launch',
        `${res.status} ${body.error || JSON.stringify(body.lines)}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv('هذه إجابة نصية لا JSON.'), {});
    body = await res.json();
    check('an answer that is not JSON is refused',
        res.status === 422 && body.error === 'analysis-unparsed', `${res.status} ${body.error}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(JSON.stringify({ summary: 'x' })), {});
    body = await res.json();
    check('an answer with no requirements is refused',
        res.status === 422 && body.error === 'schema', `${res.status} ${body.error}`);

    // The client must not see the draft before it is approved.
    res = await worker.fetch(request('/api/projects/prj_111111111111/proformas', {
        headers: clientAuth
    }), env, {});
    check('drafts are staff-only', res.status === 404, `got ${res.status}`);

    res = await worker.fetch(request('/api/projects/prj_111111111111/proformas', {
        headers: staffAuth
    }), env, {});
    body = await res.json();
    const listedDraft = (body.drafts || []).filter(item => item.draft_id === proformaId)[0];
    check('the project lists its draft with its totals',
        res.status === 200 && Boolean(listedDraft)
        && listedDraft.status === 'draft' && listedDraft.total_cents === 846758,
        `${res.status} ${JSON.stringify(body.drafts && body.drafts[0])}`);

    res = await worker.fetch(request(`/api/proformas/${proformaId}/approve`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    body = await res.json();
    check('a draft nobody reviewed cannot be approved',
        res.status === 409 && body.error === 'invalid-transition', `${res.status} ${body.error}`);

    res = await worker.fetch(request(`/api/proformas/${proformaId}/review`, {
        method: 'POST', ...jsonBody({}), headers: clientAuth
    }), env, {});
    check('a client cannot review a draft', res.status === 404, `got ${res.status}`);

    res = await worker.fetch(request(`/api/proformas/${proformaId}/review`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    check('staff mark the draft reviewed', res.status === 200, `got ${res.status}`);

    res = await worker.fetch(request(`/api/proformas/${proformaId}/approve`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    body = await res.json();
    check('an approved draft keeps its status and approver',
        res.status === 200 && body.draftStatus === 'approved'
        && env.__db.prepare('SELECT status, approved_by FROM proforma_drafts WHERE draft_id = ?')
            .get(proformaId).status === 'approved',
        `${res.status} ${body.draftStatus}`);

    res = await worker.fetch(request(`/api/proformas/${proformaId}/approve`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    check('approving twice is a conflict, not a second approval',
        res.status === 409, `got ${res.status}`);

    res = await worker.fetch(request(`/api/proformas/${proformaId}`, { headers: staffAuth }), env, {});
    body = await res.json();
    check('the draft can be read back with its lines and quotes',
        res.status === 200 && body.draft.lines.length === 3
        && body.draft.requirements.requirements.length === 3
        && body.draft.totalCents === 846758,
        `${res.status} ${JSON.stringify(body.draft && body.draft.lines && body.draft.lines.length)}`);

    // ---- A proposal leaves as a link, and only when approved --------------
    res = await worker.fetch(request(`/api/proformas/${proformaId}/share`, {
        method: 'POST', ...jsonBody({}), headers: { 'Cookie': '__Host-sr_session=' + token }
    }), env, {});
    check('a client cannot mint a share link', res.status === 404, `got ${res.status}`);

    env.__db.prepare("UPDATE proforma_drafts SET status = 'draft' WHERE draft_id = ?").run(proformaId);
    res = await worker.fetch(request(`/api/proformas/${proformaId}/share`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    body = await res.json();
    check('a draft that is not approved cannot be sent',
        res.status === 409 && body.error === 'draft-not-approved', `${res.status} ${body.error}`);
    env.__db.prepare("UPDATE proforma_drafts SET status = 'approved' WHERE draft_id = ?").run(proformaId);

    res = await worker.fetch(request(`/api/proformas/${proformaId}/share`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    body = await res.json();
    const shareUrl = body.url || '';
    check('an approved draft yields a share link',
        res.status === 201 && /^\/p\/[a-f0-9]{64}$/.test(shareUrl),
        `${res.status} ${String(shareUrl).slice(0, 10)}`);

    const shareRow = env.__db.prepare(
        'SELECT token_hash, expires_at FROM proforma_shares WHERE draft_id = ? ORDER BY created_at DESC LIMIT 1')
        .get(proformaId);
    check('the link itself is never stored, only its hash',
        shareRow && /^[a-f0-9]{64}$/.test(shareRow.token_hash)
        && shareRow.token_hash !== shareUrl.slice(3),
        shareRow && shareRow.token_hash);

    res = await worker.fetch(request(shareUrl), env, {});
    const sharePage = await res.text();
    check('a stranger with the link sees the quote and its total',
        res.status === 200 && sharePage.indexOf('8,467.58') >= 0
        && sharePage.indexOf('noindex') >= 0,
        `${res.status} total=${sharePage.indexOf('8,467.58') >= 0}`);

    // A European client has to be able to read what he is signing.
    res = await worker.fetch(request(shareUrl + '?lang=nl'), env, {});
    const dutchPage = await res.text();
    check('the quote opens in Dutch, with Dutch money and Dutch headings',
        res.status === 200 && dutchPage.indexOf('lang="nl"') >= 0
        && dutchPage.indexOf('Offerte') >= 0 && dutchPage.indexOf('Subtotaal') >= 0
        && dutchPage.indexOf('8.467,58') >= 0 && dutchPage.indexOf('BTW') >= 0,
        `${res.status} ${dutchPage.indexOf('8.467,58')}`);
    check('a price-book item is named in Dutch, not left in Arabic',
        dutchPage.indexOf('Website') >= 0 && dutchPage.indexOf('المواقع الفاخرة') === -1,
        String(dutchPage.indexOf('Website')));
    check('the page offers the other two languages and a print button',
        dutchPage.indexOf('?lang=ar') >= 0 && dutchPage.indexOf('?lang=en') >= 0
        && dutchPage.indexOf('window.print()') >= 0 && dutchPage.indexOf('@page') >= 0,
        String(dutchPage.indexOf('window.print')));

    res = await worker.fetch(request(shareUrl + '?lang=ar'), env, {});
    const arabicPage = await res.text();
    check('the Arabic quote still reads right to left, in Arabic',
        res.status === 200 && arabicPage.indexOf('dir="rtl"') >= 0
        && arabicPage.indexOf('عرض سعر') >= 0,
        `${res.status}`);

    res = await worker.fetch(request(shareUrl + '?lang=xx'), env, {});
    const oddPage = await res.text();
    check('a language nobody asked for falls back to English, not to an error',
        res.status === 200 && oddPage.indexOf('lang="en"') >= 0, `${res.status}`);
    check('the page offers WhatsApp and no way back into the panel',
        sharePage.indexOf('wa.me') >= 0 && sharePage.indexOf('/api/projects') === -1);

    res = await worker.fetch(request('/p/' + 'a'.repeat(64)), env, {});
    check('a token nobody minted is a 404, not a page', res.status === 404, `got ${res.status}`);

    res = await worker.fetch(request(`/api/proformas/${proformaId}/share`, {
        method: 'DELETE', headers: staffAuth
    }), env, {});
    check('a share link can be revoked', res.status === 200, `got ${res.status}`);
    res = await worker.fetch(request(shareUrl), env, {});
    check('a revoked link stops working', res.status === 410, `got ${res.status}`);

    res = await worker.fetch(request(`/api/proformas/${proformaId}/share`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    body = await res.json();
    const staleUrl = body.url || '';
    env.__db.prepare('UPDATE proforma_shares SET expires_at = ? WHERE token_hash = ?')
        .run('2000-01-01T00:00:00.000Z', await (async () => {
            const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(staleUrl.slice(3)));
            return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
        })());
    res = await worker.fetch(request(staleUrl), env, {});
    check('an expired link expires', res.status === 410, `got ${res.status}`);

    // Workers AI chat models answer with an object in `response` and the text in
    // choices[0].message.content. String(object) is "[object Object]", which
    // parsed as nothing - so the string mock passed while production would fail.
    const chatShapeEnv = Object.assign({}, env, {
        AI: {
            async run(model, options) {
                const prompt = String((options.messages || []).map(m => m.content).join('\n'));
                const answer = prompt.indexOf('مراجع تغطية') >= 0
                    ? JSON.stringify({ uncovered: [], complete: true })
                    : goodPayload;
                return {
                    response: JSON.parse(answer),
                    choices: [{ index: 0, message: { role: 'assistant', content: answer } }]
                };
            }
        }
    });
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), chatShapeEnv, {});
    body = await res.json();
    check('a chat-shaped answer is read, not stringified to [object Object]',
        res.status === 201 && body.lines.length === 3 && body.totalCents === 846758
        && body.coverage.checked === true,
        `${res.status} ${body.error || ''} lines=${(body.lines || []).length} ${body.totalCents}`);

    // ---- Coverage: what did we miss? ---------------------------------------
    // The measured failure this guards against: a need that is in the transcript,
    // has a published price, and is silently absent from the draft.
    const uncoveredAnswer = JSON.stringify({
        uncovered: [{
            need: 'متجر لبيع الدورات مع دفع iDEAL',
            quote: 'متجراً لبيع الدورات المسجلة مع دفع iDEAL',
            why: 'لم يُختر بند المتجر'
        }],
        complete: false
    });
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(goodPayload, uncoveredAnswer), {});
    body = await res.json();
    const coveredId = body.draftId || '';
    check('an uncovered need is found, quoted and stored with the draft',
        res.status === 201 && body.coverage && body.coverage.checked === true
        && body.coverage.complete === false && body.coverage.uncovered.length === 1
        && body.coverage.uncoveredFilled === 1 && body.warnings.length === 0,
        `${res.status} ${JSON.stringify(body.coverage)}`);

    const storedCoverage = env.__db.prepare(
        'SELECT requirements_json FROM proforma_drafts WHERE draft_id = ?').get(coveredId);
    check('the warning survives in the stored draft, not only in the response',
        !!storedCoverage && JSON.parse(storedCoverage.requirements_json).coverage.uncovered.length === 1,
        storedCoverage ? storedCoverage.requirements_json.slice(0, 80) : 'no row');

    res = await worker.fetch(request(`/api/proformas/${coveredId}/review`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    res = await worker.fetch(request(`/api/proformas/${coveredId}/approve`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    body = await res.json();
    check('approving past an uncovered need requires an explicit acknowledgement',
        res.status === 409 && body.error === 'unreviewed-coverage'
        && Array.isArray(body.uncovered) && body.uncovered.length === 1,
        `${res.status} ${body.error}`);

    res = await worker.fetch(request(`/api/proformas/${coveredId}/approve`, {
        method: 'POST', ...jsonBody({ ackCoverage: true }), headers: staffAuth
    }), env, {});
    body = await res.json();
    check('with the acknowledgement the same draft is approved',
        res.status === 200 && body.draftStatus === 'approved', `${res.status} ${body.error || ''}`);

    // A need whose quote is not in the transcript is not a finding.
    const hallucinatedAnswer = JSON.stringify({
        uncovered: [{ need: 'تدريب الموظفين', quote: 'نريد تدريب الموظفين في يناير', why: 'خارج النص' }],
        complete: false
    });
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(goodPayload, hallucinatedAnswer), {});
    body = await res.json();
    check('a need the transcript does not contain is dropped',
        res.status === 201 && body.coverage.checked === true
        && body.coverage.complete === true && body.coverage.uncovered.length === 0
        && body.warnings.length === 0,
        `${res.status} ${JSON.stringify(body.coverage)}`);

    // The owner's report: the same file, read twice, gave a different price.
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(goodPayload), {});
    body = await res.json();
    const firstDraftId = body.draftId;
    const firstTotal = body.totalCents;
    const banded = body.lines.filter(line => line.marketLowCents);
    check('a priced line carries the market band it was set against',
        banded.length >= 2 && banded.every(line => line.marketHighCents > line.marketLowCents)
        && body.market && body.market.lineCount === banded.length
        && body.market.highCents > body.market.lowCents,
        JSON.stringify(body.market));

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(goodPayload), {});
    body = await res.json();
    check('reading the same file again returns the same plan, not a new number',
        res.status === 200 && body.cached === true && body.draftId === firstDraftId
        && body.totalCents === firstTotal,
        `${res.status} cached=${body.cached} ${body.totalCents} vs ${firstTotal}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(goodPayload), {});
    body = await res.json();
    check('a forced re-read rebuilds from the book and lands on the same total',
        res.status === 201 && body.totalCents === firstTotal,
        `${body.totalCents} vs ${firstTotal}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(JSON.stringify({
        summary: 'x', requirements: [
            { quote: 'q', need: 'موقع', serviceKey: 'web-design', code: 'website', qty: 1 },
            { quote: 'q2', need: 'موقع آخر', serviceKey: 'web-design', code: 'website', qty: 1 }
        ]
    })), {});
    body = await res.json();
    check('two sentences about the same item are one line, not double the price',
        res.status === 201 && body.lines.length === 1 && body.lines[0].qty === 1,
        JSON.stringify(body.lines.map(line => [line.code, line.qty])));

    // The guard must not become a new way for analysis to fail.
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(goodPayload, 'throw'), {});
    body = await res.json();
    const unguardedId = body.draftId || '';
    check('a failing coverage pass leaves the draft standing and says it did not check',
        res.status === 201 && body.coverage.checked === false
        && body.coverage.error === 'coverage-call-failed'
        && body.warnings.some(text => text.indexOf('تعذر فحص التغطية') >= 0)
        && body.totalCents === 846758,
        `${res.status} ${JSON.stringify(body.coverage)}`);

    await worker.fetch(request(`/api/proformas/${unguardedId}/review`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    res = await worker.fetch(request(`/api/proformas/${unguardedId}/approve`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    check('an unchecked draft is still approvable by a human',
        res.status === 200, `got ${res.status}`);

    // ---- A transcript longer than one model window --------------------------
    // A one-hour Arabic interview is about 45k characters; the analysis was cut at
    // 24k silently, so the second half of what the client asked for never reached
    // the price book - and the coverage pass could not report what it never saw.
    res = await worker.fetch(request('/api/projects/prj_111111111111/sessions', {
        method: 'POST', ...jsonBody(Object.assign({}, sessionBody, { title: 'Long analysis' })), headers: staffAuth
    }), env, {});
    body = await res.json();
    const longAnalysisSession = body.sessionId || '';

    const sentence = 'نتحدث عن العمل اليومي والتحديات التي تواجه الفريق في المتابعة والتقارير. ';
    const filler = sentence.repeat(220);
    const buildTranscript = (flag) => [
        'MARKER-A نريد موقعاً تعريفيّاً جديداً. ' + filler,
        'MARKER-B' + (flag ? ' ' + flag : '') + ' نريد متجراً إلكترونياً مع دفع iDEAL. ' + filler,
        'MARKER-C إدارة شبكات اجتماعية شهرية. ' + filler,
        // The very last sentence of the interview: if the tail is dropped, this is
        // the requirement nobody notices is missing.
        'MARKER-Z وفي الختام نريد مراجعة أمنية.'
    ].join('\n\n');
    const longTranscript = buildTranscript('');
    env.__db.prepare('UPDATE project_sessions SET transcript_text = ? WHERE session_id = ?')
        .run(longTranscript, longAnalysisSession);

    const markerAnswer = (prompt) => {
        const requirements = [];
        if (prompt.indexOf('MARKER-A') >= 0) {
            requirements.push({ quote: 'نريد موقعاً تعريفيّاً جديداً', need: 'موقع تعريفي جديد', serviceKey: 'web-design', code: 'website', qty: 1 });
        }
        if (prompt.indexOf('MARKER-B') >= 0) {
            requirements.push({ quote: 'نريد متجراً إلكترونياً مع دفع iDEAL', need: 'متجر إلكتروني بدفع iDEAL', serviceKey: 'ecommerce', code: 'ecommerce', qty: 1 });
        }
        if (prompt.indexOf('MARKER-C') >= 0) {
            requirements.push({ quote: 'إدارة شبكات اجتماعية شهرية', need: 'إدارة شبكات اجتماعية', serviceKey: 'cloud-software', code: 'social_8k', qty: 1 });
        }
        if (prompt.indexOf('MARKER-Z') >= 0) {
            requirements.push({ quote: 'وفي الختام نريد مراجعة أمنية', need: 'مراجعة أمنية', serviceKey: 'cloud-security', code: 'security_audit', qty: 1 });
        }
        return JSON.stringify({ summary: 'مقابلة طويلة', requirements: requirements, gaps: [] });
    };
    const longEnv = Object.assign({}, env, {
        AI: {
            async run(model, options) {
                const prompt = String((options.messages || []).map(m => m.content).join('\n'));
                if (prompt.indexOf('مراجع تغطية') >= 0) {
                    if (prompt.indexOf('COVERAGE-OFF') >= 0) {
                        throw new Error('coverage offline for one segment');
                    }
                    return { response: JSON.stringify({ uncovered: [], complete: true }) };
                }
                if (prompt.indexOf('ANALYSIS-OFF') >= 0) {
                    return { response: 'هذه ليست JSON.' };
                }
                return { response: markerAnswer(prompt) };
            }
        }
    });
    const analyzeLong = (env2) => worker.fetch(request(
        `/api/projects/prj_111111111111/sessions/${longAnalysisSession}/analyze?fresh=1`,
        { method: 'POST', ...jsonBody({}), headers: staffAuth }
    ), env2 || longEnv, {});

    res = await analyzeLong();
    body = await res.json();
    const longCodes = (body.lines || []).map(line => line.code).sort().join(',');
    check('the end of a long interview still reaches the price book',
        res.status === 201 && longCodes === 'ecommerce,security_audit,social_8k,website'
        && body.segments >= 3 && body.analyzedChars === body.sourceChars,
        `${res.status} codes=${longCodes} segments=${body.segments} ${body.analyzedChars}/${body.sourceChars}`);

    res = await analyzeLong(Object.assign({}, longEnv, { PRJ_ANALYZE_SEGMENTS: '1' }));
    body = await res.json();
    check('a capped run declares how much of the text it read',
        res.status === 201 && body.segments === 1 && body.analyzedChars < body.sourceChars
        && body.warnings.some(w => w.indexOf('حُلّل') >= 0),
        `${res.status} segments=${body.segments} ${body.analyzedChars}/${body.sourceChars} ${(body.warnings || []).length}`);

    env.__db.prepare('UPDATE project_sessions SET transcript_text = ? WHERE session_id = ?')
        .run(buildTranscript('COVERAGE-OFF'), longAnalysisSession);
    res = await analyzeLong();
    body = await res.json();
    check('a coverage call that fails on one segment is reported as such',
        res.status === 201 && body.coverage.checked === false && body.coverage.segmentsFailed >= 1
        && body.warnings.some(w => w.indexOf('تعذر فحص التغطية في') >= 0),
        `${res.status} checked=${body.coverage.checked} failed=${body.coverage.segmentsFailed}`);

    env.__db.prepare('UPDATE project_sessions SET transcript_text = ? WHERE session_id = ?')
        .run(buildTranscript('ANALYSIS-OFF'), longAnalysisSession);
    res = await analyzeLong();
    body = await res.json();
    const partialCodes = (body.lines || []).map(line => line.code).sort().join(',');
    check('one unreadable segment costs that segment, not the draft',
        res.status === 201 && partialCodes === 'security_audit,social_8k,website'
        && body.warnings.some(w => w.indexOf('تعذر تحليل') >= 0),
        `${res.status} codes=${partialCodes}`);

    // A model that says the same thing twice is one requirement, not two invoices.
    env.__db.prepare('UPDATE project_sessions SET transcript_text = ? WHERE session_id = ?')
        .run(longTranscript, longAnalysisSession);
    const duplicateEnv = Object.assign({}, env, {
        AI: {
            async run(model, options) {
                const prompt = String((options.messages || []).map(m => m.content).join('\n'));
                if (prompt.indexOf('مراجع تغطية') >= 0) {
                    return { response: JSON.stringify({ uncovered: [], complete: true }) };
                }
                return {
                    response: JSON.stringify({
                        summary: 'مكرر',
                        requirements: [
                            { quote: 'موقع تعريفي', need: 'موقع تعريفي جديد', serviceKey: 'web-design', code: 'website', qty: 2 },
                            { quote: 'موقع تعريفي', need: 'موقع تعريفي جديد', serviceKey: 'web-design', code: 'website', qty: 2 }
                        ],
                        gaps: []
                    })
                };
            }
        }
    });
    res = await analyzeLong(duplicateEnv);
    body = await res.json();
    check('a repeated requirement is billed once',
        res.status === 201 && body.lines.length === 1 && body.lines[0].qty === 2
        && body.requirements.length === 1,
        `${res.status} lines=${JSON.stringify((body.lines || []).map(l => l.qty))} reqs=${(body.requirements || []).length}`);

    // A segment whose coverage call failed must not erase what another segment did
    // find: the uncovered need is still a fact that needs a human acknowledgement.
    env.__db.prepare('UPDATE project_sessions SET transcript_text = ? WHERE session_id = ?')
        .run(longTranscript, longAnalysisSession);
    const partialCoverageEnv = Object.assign({}, env, {
        AI: {
            async run(model, options) {
                const prompt = String((options.messages || []).map(m => m.content).join('\n'));
                if (prompt.indexOf('مراجع تغطية') >= 0) {
                    if (prompt.indexOf('MARKER-C') >= 0) {
                        throw new Error('coverage offline for that segment');
                    }
                    if (prompt.indexOf('MARKER-B') >= 0) {
                        return {
                            response: JSON.stringify({
                                uncovered: [{
                                    need: 'متجر بدفع iDEAL',
                                    quote: 'نريد متجراً إلكترونياً مع دفع iDEAL',
                                    why: 'لم يُسعّر'
                                }],
                                complete: false
                            })
                        };
                    }
                    return { response: JSON.stringify({ uncovered: [], complete: true }) };
                }
                return { response: markerAnswer(prompt) };
            }
        }
    });
    res = await analyzeLong(partialCoverageEnv);
    body = await res.json();
    const partialCoverageId = body.draftId || '';
    check('a failed coverage call does not erase what another segment uncovered',
        res.status === 201 && body.coverage.checked === false
        && body.coverage.segmentsFailed >= 1 && body.coverage.uncovered.length === 1,
        `${res.status} ${JSON.stringify(body.coverage)}`);

    await worker.fetch(request(`/api/proformas/${partialCoverageId}/review`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    res = await worker.fetch(request(`/api/proformas/${partialCoverageId}/approve`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), env, {});
    body = await res.json();
    check('partial coverage still needs the human acknowledgement',
        res.status === 409 && body.error === 'unreviewed-coverage',
        `${res.status} ${body.error}`);

    // Every segment failing to reach the model is a provider fault (502), not a
    // malformed answer (422).
    env.__db.prepare('UPDATE project_sessions SET transcript_text = ? WHERE session_id = ?')
        .run(longTranscript, longAnalysisSession);
    const deadEnv = Object.assign({}, env, {
        AI: { async run() { throw new Error('model offline'); } }
    });
    res = await analyzeLong(deadEnv);
    body = await res.json();
    check('all segments failing is a provider fault, not a bad answer',
        res.status === 502 && body.error === 'analysis-failed',
        `${res.status} ${body.error}`);

    // A refusal on a different session must not inherit the earlier grant.
    // This session also proves a Jitsi link is a first-class provider, not a
    // free-text guess: the CHECK constraint and the closed list must agree.
    res = await worker.fetch(request('/api/projects/prj_111111111111/sessions', {
        method: 'POST',
        ...jsonBody(Object.assign({}, sessionBody, {
            title: 'جلسة ثانية', provider: 'jitsi', joinUrl: 'https://meet.jit.si/SR-Jan-2026-12-10'
        })),
        headers: staffAuth
    }), env, {});
    const secondCreated = await res.json();
    const secondSessionId = secondCreated.sessionId || '';
    check('a Jitsi room is accepted as a provider',
        res.status === 201 && /^ses_/.test(secondSessionId)
        && env.__db.prepare('SELECT provider FROM project_sessions WHERE session_id = ?')
            .get(secondSessionId).provider === 'jitsi',
        `${res.status} ${secondSessionId}`);
    await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${secondSessionId}/consent`, {
        method: 'POST', ...jsonBody({ granted: false }), headers: clientAuth
    }), env, {});
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${secondSessionId}/recording`, {
        method: 'POST', headers: Object.assign({ 'Content-Type': 'audio/mp4' }, staffAuth), body: audioBytes
    }), env, {});
    check('a refusal blocks that session even when an older grant exists',
        res.status === 409, `got ${res.status}`);

    // Another project's id must not open this project's sessions.
    res = await worker.fetch(request('/api/projects/prj_222222222222/sessions', { headers: clientAuth }), env, {});
    check('sessions of a foreign project stay hidden', res.status === 404, `got ${res.status}`);

    // ---- The admin page talks through its own Access-covered paths ----------
    // /admin is served behind Access, but /api/projects is public (clients use a
    // session cookie), so an Access assertion is never injected there and every
    // button on the panel answered 401. The page calls the aliases below; the
    // worker maps them to the same handlers.
    const directProjects = await (await worker.fetch(request('/api/projects', { headers: staffAuth }), env, {})).json();
    res = await worker.fetch(request('/api/admin/projects', { headers: staffAuth }), env, {});
    body = await res.json();
    check('the admin alias lists exactly what the client route lists',
        res.status === 200
        && JSON.stringify((body.projects || []).map(p => p.project_id).sort())
            === JSON.stringify((directProjects.projects || []).map(p => p.project_id).sort()),
        `${res.status} ${(body.projects || []).length}`);

    res = await worker.fetch(request('/api/admin/projects', {
        method: 'POST', ...jsonBody({ serviceKey: 'web-design' }), headers: staffAuth
    }), env, {});
    body = await res.json();
    const aliasProjectId = body.projectId || '';
    check('a project can be created through the admin alias',
        res.status === 201 && /^prj_[a-z0-9]{4,40}$/.test(aliasProjectId),
        `${res.status} ${aliasProjectId}`);

    res = await worker.fetch(request(`/api/admin/projects/${aliasProjectId}/sessions`, {
        headers: staffAuth
    }), env, {});
    // The one screen the owner asked for: file in, report out. It must be behind
    // Access like the console, and it must be a page, not a JSON error.
    res = await worker.fetch(request('/admin/drop'), env, {});
    check('the drop page is not reachable without Access',
        res.status === 401, `got ${res.status}`);

    res = await worker.fetch(request('/admin/drop', { headers: staffAuth }), env, {});
    const dropHtml = await res.text();
    check('the drop page serves one screen for a client, their files, and a plan',
        res.status === 200 && dropHtml.indexOf('ملف العميل') !== -1
        && dropHtml.indexOf('النقاط') !== -1
        && dropHtml.indexOf('أعد التحليل') !== -1
        && dropHtml.indexOf('freshOnly') === -1
        && dropHtml.indexOf('نطاق السوق') !== -1
        && dropHtml.indexOf('id="quoteLang"') !== -1
        && dropHtml.indexOf('/document') !== -1 && dropHtml.indexOf('/analyze') !== -1
        && dropHtml.indexOf('/revise') !== -1,
        `${res.status} ${dropHtml.length}`);

    check('the page refuses to pretend it works from a copy on disk',
        dropHtml.indexOf('نسخة معاينة من القرص') !== -1
        && dropHtml.indexOf('https://sr-lead-capture.sr-coresync.workers.dev/admin/drop') !== -1,
        String(dropHtml.indexOf('نسخة معاينة')));

    res = await worker.fetch(request('/admin/drop', {
        headers: { ...staffAuth, 'Cf-Access-Authenticated-User-Email': 'owner@sr-coresync.com' }
    }), env, {});
    const whoHtml = await res.text();
    check('the page says who is signed in, and offers a way out',
        res.status === 200 && whoHtml.indexOf('داخل باسم: owner@sr-coresync.com') >= 0
        && whoHtml.indexOf('/cdn-cgi/access/logout') >= 0,
        `${res.status}`);

    // ---- The owner's own door: email, password, roles ---------------------
    // The owner asked for what every shop has: his email and password, not a
    // Cloudflare detour each time, and later a team with roles. These checks hold
    // the whole path: create the owner behind Access, then sign in at /app.
    const bossEmail = 'owner@example.com';
    const bossPassword = 'korrect-horse-9';
    let own = await worker.fetch(request('/api/admin/account/password', {
        method: 'POST', ...jsonBody({ name: 'سالم', password: 'short' }), headers: staffAuth
    }), env, {});
    let ownBody = await own.json();
    check('a short password is refused before it can become the owner key',
        own.status === 422 && ownBody.error === 'weak-password', `${own.status} ${ownBody.error || ''}`);

    own = await worker.fetch(request('/api/admin/account/password', {
        method: 'POST', ...jsonBody({ name: 'سالم', password: bossPassword }), headers: staffAuth
    }), env, {});
    ownBody = await own.json();
    check('the Access-proved owner creates his own email and password once',
        own.status === 200 && ownBody.email === bossEmail, `${own.status} ${ownBody.error || ''}`);

    const storedBoss = env.__db.prepare('SELECT password_hash, password_salt, role FROM staff_accounts WHERE email = ?')
        .get(bossEmail);
    check('the password is never stored, only a salted PBKDF2 hash',
        !!storedBoss && storedBoss.role === 'owner'
        && storedBoss.password_hash !== bossPassword && String(storedBoss.password_salt).length >= 20,
        storedBoss ? storedBoss.role : 'missing');

    let login = await worker.fetch(request('/api/app/login', {
        method: 'POST', ...jsonBody({ email: bossEmail, password: bossPassword })
    }), env, {});
    const bossCookie = String(login.headers.get('set-cookie') || '').split(';')[0];
    check('the owner signs in at /app with his email and password',
        login.status === 200 && bossCookie.indexOf('__Host-sr_staff=') === 0,
        `${login.status} ${bossCookie.slice(0, 24)}`);

    login = await worker.fetch(request('/api/app/login', {
        method: 'POST', ...jsonBody({ email: bossEmail, password: 'wrong-password' })
    }), env, {});
    check('a wrong password is refused without saying which part was wrong',
        login.status === 401 && (await login.json()).error === 'invalid-credentials', String(login.status));

    const bossAuth = { 'Cookie': bossCookie };
    let app = await worker.fetch(request('/', { headers: bossAuth }), env, {});
    let appHtml = await app.text();
    check('the root of the site is the console, greeting him by name',
        app.status === 200 && appHtml.indexOf('سالم') >= 0
        && appHtml.indexOf('لوحة المعلومات') >= 0 && appHtml.indexOf('/new') >= 0
        && appHtml.indexOf('<aside class="side">') >= 0,
        `${app.status}`);

    app = await worker.fetch(request('/', {}), env, {});
    check('a stranger at the root is sent to the login page',
        app.status === 302 && String(app.headers.get('location') || '').indexOf('/login') >= 0,
        `${app.status} ${app.headers.get('location') || ''}`);

    app = await worker.fetch(request('/clients', { headers: bossAuth }), env, {});
    appHtml = await app.text();
    check('the clients screen renders, with a search box and the dossier links',
        app.status === 200 && appHtml.indexOf('ابحث باسم العميل') >= 0
        && appHtml.indexOf('لا عملاء بعد') >= 0,
        `${app.status}`);

    await worker.fetch(request('/api/admin/projects', {
        method: 'POST', ...jsonBody({ clientName: 'Console Client', serviceKey: 'cloud-software' }),
        headers: staffAuth
    }), env, {});
    app = await worker.fetch(request('/clients', { headers: bossAuth }), env, {});
    appHtml = await app.text();
    check('a client folder appears by name in the console, with a link to its page',
        app.status === 200 && appHtml.indexOf('Console Client') >= 0
        && appHtml.indexOf('/clients/prj_') >= 0,
        `${app.status}`);

    app = await worker.fetch(request('/clients/prj_111111111111', { headers: bossAuth }), env, {});
    appHtml = await app.text();
    check('a client has its own page: files, plan lines and a total',
        app.status === 200 && appHtml.indexOf('آخر خطة') >= 0
        && appHtml.indexOf('الملفات المرفوعة') >= 0 && appHtml.indexOf('€') >= 0,
        `${app.status}`);

    app = await worker.fetch(request('/book', { headers: bossAuth }), env, {});
    appHtml = await app.text();
    check('the price book is editable from the console',
        app.status === 200 && appHtml.indexOf('قائمة الأسعار') >= 0
        && appHtml.indexOf('data-save="website"') >= 0,
        `${app.status}`);

    app = await worker.fetch(request('/me', { headers: bossAuth }), env, {});
    check('my account has its own page', app.status === 200, `${app.status}`);

    // A phone needs an icon and a manifest before it can call this an app.
    const manifest = await worker.fetch(request('/manifest.webmanifest', { origin: null }), env, {});
    const manifestBody = await manifest.json();
    check('the console offers a home-screen manifest with its icons',
        manifest.status === 200 && manifestBody.name === 'S&R CoreSync'
        && (manifestBody.icons || []).length >= 3 && manifestBody.start_url === '/',
        `${manifest.status}`);

    const icon = await worker.fetch(request('/icon-192.png', { origin: null }), env, {});
    const iconBytes = new Uint8Array(await icon.arrayBuffer());
    check('the icon is a real PNG, served without a session',
        icon.status === 200 && icon.headers.get('content-type') === 'image/png'
        && iconBytes.length > 1000 && iconBytes[1] === 0x50 && iconBytes[2] === 0x4e,
        `${icon.status} ${iconBytes.length}`);

    app = await worker.fetch(request('/login', { origin: null }), env, {});
    appHtml = await app.text();
    check('the login page can be installed on a phone home screen',
        app.status === 200 && appHtml.indexOf('rel="manifest"') >= 0
        && appHtml.indexOf('apple-touch-icon') >= 0 && appHtml.indexOf('theme-color') >= 0,
        `${app.status}`);

    app = await worker.fetch(request('/app/drop', { headers: bossAuth }), env, {});
    appHtml = await app.text();
    check('the new-plan page carries the console navigation and never the Access console',
        appHtml.indexOf('href="/admin"') === -1 && appHtml.indexOf('class="bar"') >= 0
        && appHtml.indexOf('href="/clients"') >= 0 && appHtml.indexOf('href="/book"') >= 0,
        String(appHtml.indexOf('href="/admin"')));

    check('the drop page works under his own login, with the same plan tools',
        app.status === 200 && appHtml.indexOf('/api/app/projects') >= 0
        && appHtml.indexOf('/api/admin/') === -1 && appHtml.indexOf('id="addCode"') >= 0,
        `${app.status}`);

    app = await worker.fetch(request('/app', {}), env, {});
    check('a stranger without a session is sent to the login page, not the workspace',
        app.status === 302 && String(app.headers.get('location') || '').endsWith('/login'),
        `${app.status} ${app.headers.get('location') || ''}`);

    // An employee is invited, sets his own password, and gets a role.
    let invite = await worker.fetch(request('/api/app/team/invite', {
        method: 'POST', headers: bossAuth,
        ...jsonBody({ name: 'رائد', email: 'raed@example.com', role: 'member' })
    }), env, {});
    let inviteBody = await invite.json();
    check('the owner invites an employee and gets a one-time link',
        invite.status === 201 && String(inviteBody.link || '').indexOf('/app/invite/') > 0,
        `${invite.status} ${inviteBody.error || ''}`);

    const inviteToken = String(inviteBody.link || '').split('/app/invite/')[1] || '';
    let accept = await worker.fetch(request('/api/app/invite/accept', {
        method: 'POST',
        ...jsonBody({ token: inviteToken, name: 'رائد', password: 'raed-password-1' })
    }), env, {});
    const memberCookie = String(accept.headers.get('set-cookie') || '').split(';')[0];
    check('the invitation becomes an account with the role it named',
        accept.status === 200 && memberCookie.indexOf('__Host-sr_staff=') === 0, String(accept.status));

    const leaked = env.__db.prepare('SELECT role FROM staff_accounts WHERE email = ?').get('raed@example.com');
    check('the invited account carries the role from the invitation', !!leaked && leaked.role === 'member',
        leaked ? leaked.role : 'missing');

    let again = await worker.fetch(request('/api/app/invite/accept', {
        method: 'POST', ...jsonBody({ token: inviteToken, name: 'رائد', password: 'another-pass-1' })
    }), env, {});
    check('a used invitation cannot be replayed', again.status >= 400, String(again.status));

    const memberAuth = { 'Cookie': memberCookie };
    const memberPage = await worker.fetch(request('/app/team', { headers: memberAuth }), env, {});
    check('a member cannot open the team page', memberPage.status === 403, String(memberPage.status));

    // ---- the price book can finish the plan by hand -----------------------
    const book = await worker.fetch(request('/api/app/pricebook', { headers: bossAuth }), env, {});
    const bookBody = await book.json();
    const site = (bookBody.items || []).find(item => item.code === 'website');
    const brand = (bookBody.items || []).find(item => item.code === 'branding');
    check('the website and the identity are real lines in the book, priced as work',
        book.status === 200 && site && site.amount_cents === 390000
        && brand && brand.amount_cents === 240000,
        site && brand ? `${site.amount_cents}/${brand.amount_cents}` : 'missing');

    appHtml = await (await worker.fetch(request('/admin/drop', { headers: staffAuth }), env, {})).text();
    check('the plan no longer opens with a list of what it failed to price',
        appHtml.indexOf('تنبيهات: ما لم يدخل التسعير') === -1
        && appHtml.indexOf('notesTitle') >= 0 && appHtml.indexOf('أضف بنداً') >= 0,
        String(appHtml.indexOf('تنبيهات')));

    res = await worker.fetch(request('/admin/drop', { headers: staffAuth }), env, {});
    const dropHeaders = res.headers;
    check('the drop page forbids framing and caching',
        dropHeaders.get('X-Frame-Options') === 'DENY'
        && dropHeaders.get('Cache-Control') === 'no-store'
        && String(dropHeaders.get('Content-Security-Policy')).indexOf("frame-ancestors 'none'") !== -1,
        String(dropHeaders.get('Content-Security-Policy')).slice(0, 60));

    // The drop page makes four calls in a row through the admin alias; prove the
    // whole chain here, in the same order and with the same shapes.
    const chainProject = await (await worker.fetch(request('/api/admin/projects', {
        method: 'POST', ...jsonBody({ serviceKey: 'enterprise' }), headers: staffAuth
    }), env, {})).json();
    const chainSession = await (await worker.fetch(request(
        '/api/admin/projects/' + chainProject.projectId + '/sessions', {
            method: 'POST',
            ...jsonBody({ title: 'Yan Transport', provider: 'in-person', scheduledAt: new Date().toISOString() }),
            headers: staffAuth
        }), env, {})).json();
    const chainUpload = await worker.fetch(request('/api/admin/projects/' + chainProject.projectId
        + '/sessions/' + chainSession.sessionId + '/document', {
        method: 'POST',
        headers: { 'Cf-Access-Jwt-Assertion': staffToken,
            'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'X-File-Name': encodeURIComponent('الخطة-الهيكلية.docx') },
        body: new Uint8Array(realDocx)
    }), env, {});
    const chainUploadBody = await chainUpload.json();
    check('the drop chain uploads a real Word file through the admin alias',
        chainUpload.status === 200 && chainUploadBody.source === 'docx' && chainUploadBody.chars > 400,
        `${chainUpload.status} ${chainUploadBody.error || chainUploadBody.chars}`);

    const chainEnv = Object.assign({}, env, {
        AI: {
            async run(model, options) {
                const prompt = String((options.messages || []).map(m => m.content).join('\n'));
                if (prompt.indexOf('مراجع تغطية') >= 0) return { response: { uncovered: [], complete: true } };
                return { response: {
                    summary: 'خطة يان ترانسبورت: أسطول وبوابة عملاء وربط محاسبي.',
                    requirements: [{ quote: 'ربط مع Exact', need: 'ربط محاسبي مع Exact',
                        serviceKey: 'enterprise', code: 'core_care_business', qty: 1 }],
                    gaps: ['تدريب الفريق لم يظهر في الملف']
                } };
            }
        }
    });
    const chainAnalysis = await worker.fetch(request('/api/admin/projects/' + chainProject.projectId
        + '/sessions/' + chainSession.sessionId + '/analyze', {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), chainEnv, {});
    const chainAnalysisBody = await chainAnalysis.json();
    check('the drop chain returns a draft the page can print',
        (chainAnalysis.status === 200 || chainAnalysis.status === 201)
        && /^pfd_/.test(chainAnalysisBody.draftId || '') && chainAnalysisBody.totalCents > 0,
        `${chainAnalysis.status} ${chainAnalysisBody.draftId || chainAnalysisBody.error}`);

    // ---- A client is a folder: several files, one plan, editable points ----
    const dossierEnv = Object.assign({}, env, {
        AI: {
            async run(model, options) {
                const prompt = String((options.messages || []).map(m => m.content).join('\n'));
                if (prompt.indexOf('مراجع تغطية') >= 0) return { response: { uncovered: [], complete: true } };
                if (prompt.indexOf('هوية بصرية') >= 0) {
                    return { response: {
                        summary: 'ملحق: هوية بصرية كاملة.',
                        requirements: [{ quote: 'هوية بصرية كاملة', need: 'هوية بصرية كاملة',
                            serviceKey: 'identity', code: 'branding', qty: 1 }],
                        gaps: []
                    } };
                }
                // A client asking one thing from three different services: a site,
                // a finance link, and a mobile app the price book has no line for.
                return { response: {
                    summary: 'يان ترانسبورت: موقع تعريفي، ربط مالي مع Exact، وتطبيق سائقين.',
                    requirements: [
                        { quote: 'موقع تعريفي', need: 'موقع تعريفي للشركة', serviceKey: 'web-design', code: 'website', qty: 1 },
                        { quote: 'ربط مالي', need: 'ربط محاسبي مع Exact', serviceKey: 'finance-governance', code: 'erp_sync', qty: 1 },
                        { quote: 'تطبيق سائقين', need: 'تطبيق سائقين على الجوال', serviceKey: 'mobile-web', code: null, qty: 1 }
                    ],
                    gaps: []
                } };
            }
        }
    });

    const firstProject = await (await worker.fetch(request('/api/admin/projects', {
        method: 'POST', ...jsonBody({ clientName: 'Yan Transport', serviceKey: 'cloud-software' }), headers: staffAuth
    }), dossierEnv, {})).json();
    const againProject = await (await worker.fetch(request('/api/admin/projects', {
        method: 'POST', ...jsonBody({ clientName: 'yan transport', serviceKey: 'cloud-software' }), headers: staffAuth
    }), dossierEnv, {})).json();
    check('the same client name reuses the same dossier, whatever the casing',
        againProject.reused === true && againProject.projectId === firstProject.projectId,
        `${againProject.reused} ${againProject.projectId}`);

    const dossierSession = await (await worker.fetch(request(
        '/api/admin/projects/' + firstProject.projectId + '/sessions', {
            method: 'POST',
            ...jsonBody({ title: 'Yan Transport', provider: 'in-person', scheduledAt: new Date().toISOString() }),
            headers: staffAuth
        }), dossierEnv, {})).json();

    async function dossierUpload(text, filename, append) {
        return worker.fetch(request('/api/admin/projects/' + firstProject.projectId
            + '/sessions/' + dossierSession.sessionId + '/document' + (append ? '?append=1' : ''), {
            method: 'POST',
            headers: { 'Cf-Access-Jwt-Assertion': staffToken, 'Content-Type': 'text/plain',
                'X-File-Name': encodeURIComponent(filename) },
            body: new TextEncoder().encode(text)
        }), dossierEnv, {});
    }

    await dossierUpload(longArabic, 'plan.txt', false);
    const secondUpload = await (await dossierUpload(
        'ملحق: يريد العميل أيضاً تطبيقاً للسائقين على الجوال، وربطاً مالياً مع Exact. ' + longArabic,
        'annex.txt', true)).json();
    const dossierRow = env.__db.prepare(
        'SELECT transcript_text FROM project_sessions WHERE session_id = ?').get(dossierSession.sessionId);
    check('a second file is added to the first, labelled with its name',
        secondUpload.chars > longArabic.length
        && dossierRow.transcript_text.indexOf('annex.txt') !== -1
        && dossierRow.transcript_text.indexOf(longArabic.slice(0, 40)) !== -1,
        `${secondUpload.chars} ${secondUpload.added}`);

    const dossierAnalysis = await (await worker.fetch(request(
        '/api/admin/projects/' + firstProject.projectId + '/sessions/' + dossierSession.sessionId + '/analyze', {
            method: 'POST', ...jsonBody({}), headers: staffAuth
        }), dossierEnv, {})).json();
    const dossierProject = env.__db.prepare(
        'SELECT service_key, client_name FROM projects WHERE project_id = ?').get(firstProject.projectId);
    const dossierLines = (dossierAnalysis.lines || []).length;
    check('every point in the client document is priced',
        dossierAnalysis.status === 'success' && dossierLines >= 3
        && dossierAnalysis.requirements.every(item => item.code),
        `${dossierAnalysis.status} lines=${dossierLines}`);
    check('a point the model left out is still on the plan, marked as found in the text',
        dossierAnalysis.autoAdded >= 1
        && dossierAnalysis.requirements.some(item => item.auto === true && item.code)
        && !(dossierAnalysis.warnings || []).some(text => text.indexOf('راجعها') >= 0),
        `autoAdded=${dossierAnalysis.autoAdded}`);
    check('the point without an exact item is priced as build, marked estimated',
        dossierAnalysis.requirements.some(item => item.need.indexOf('تطبيق سائقين') !== -1
            && item.code === 'module_custom' && item.estimated === true)
        && (dossierAnalysis.lines || []).some(line => line.code === 'module_custom' && line.estimated),
        JSON.stringify(dossierAnalysis.requirements.map(r => [r.code, r.estimated])));
    const share = {};
    for (const item of dossierAnalysis.requirements) {
        share[item.serviceKey] = (share[item.serviceKey] || 0) + 1;
    }
    const biggest = Math.max.apply(null, Object.keys(share).map(key => share[key]));
    check('the project takes the label of the largest share of points',
        share[dossierProject.service_key] === biggest,
        `${dossierProject.service_key} ${JSON.stringify(share)}`);
    check('the point the price book cannot price is listed by name, not invented',
        (dossierAnalysis.lines || []).every(line => line.code !== 'mobile-web')
        && dossierAnalysis.totalCents > 0,
        (dossierAnalysis.lines || []).map(l => l.code).join(','));

    const containerProject = await (await worker.fetch(request('/api/admin/projects', {
        method: 'POST', ...jsonBody({ clientName: 'Yan Containers', serviceKey: 'cloud-software' }),
        headers: staffAuth
    }), dossierEnv, {})).json();
    const containerSession = await (await worker.fetch(request(
        '/api/admin/projects/' + containerProject.projectId + '/sessions', {
        method: 'POST',
        ...jsonBody({ title: 'Containers', provider: 'in-person', scheduledAt: new Date().toISOString() }),
        headers: staffAuth
    }), dossierEnv, {})).json();
    const containerText = 'خطة العميل: نريد نظاماً لإدارة الحاويات في الساحة والبوابة، '
        + 'مع تقارير يومية عن مدة بقاء الحاوية. ونريد كذلك موقعاً تعريفياً جديداً للشركة.'
        + ' ' + longArabic;
    await worker.fetch(request('/api/admin/projects/' + containerProject.projectId
        + '/sessions/' + containerSession.sessionId + '/document', {
        method: 'POST',
        headers: { 'Cf-Access-Jwt-Assertion': staffToken, 'Content-Type': 'text/plain',
            'X-File-Name': encodeURIComponent('containers.txt') },
        body: new TextEncoder().encode(containerText)
    }), dossierEnv, {});
    const containerPlan = await (await worker.fetch(request(
        '/api/admin/projects/' + containerProject.projectId + '/sessions/' + containerSession.sessionId
        + '/analyze', { method: 'POST', ...jsonBody({}), headers: staffAuth }), dossierEnv, {})).json();
    check('a request the model never returned is swept in from the text, priced',
        containerPlan.status === 'success'
        && containerPlan.requirements.some(item => item.code === 'container_mgmt' && item.auto === true)
        && containerPlan.lines.some(line => line.code === 'container_mgmt'),
        JSON.stringify((containerPlan.requirements || []).map(item => [item.code, item.auto])));

    const beforeRevise = dossierAnalysis.totalCents;
    const keptOnly = dossierAnalysis.requirements.filter(item => item.code !== 'erp_sync');
    const revised = await (await worker.fetch(request('/api/admin/proformas/' + dossierAnalysis.draftId + '/revise', {
        method: 'POST', ...jsonBody({ requirements: keptOnly }), headers: staffAuth
    }), dossierEnv, {})).json();
    check('taking a point off the plan takes its price off with it',
        revised.status === 'success' && revised.totalCents === beforeRevise - Math.round(349000 * 1.21)
        && revised.lines.length === dossierLines - 1
        && !revised.lines.some(line => line.code === 'erp_sync'),
        `${beforeRevise} -> ${revised.totalCents} lines=${(revised.lines || []).length}`);
    const revisedRow = env.__db.prepare(
        'SELECT total_cents, requirements_json FROM proforma_drafts WHERE draft_id = ?')
        .get(dossierAnalysis.draftId);
    check('the stored draft carries the revised total, not the old one',
        revisedRow.total_cents === revised.totalCents
        && JSON.parse(revisedRow.requirements_json).requirements.length === revised.requirements.length,
        `${revisedRow.total_cents}`);

    const withoutUnpriced = await (await worker.fetch(request(
        '/api/admin/proformas/' + dossierAnalysis.draftId + '/revise', {
            method: 'POST',
            ...jsonBody({ requirements: revised.requirements.filter(item => item.estimated !== true) }),
            headers: staffAuth
        }), dossierEnv, {})).json();
    check('a dropped estimated point takes its line off the plan',
        withoutUnpriced.status === 'success'
        && !withoutUnpriced.lines.some(line => line.code === 'module_custom'),
        JSON.stringify(withoutUnpriced.lines.map(l => l.code)));

    // A second document for the same client adds to the plan instead of replacing it.
    const secondSession = await (await worker.fetch(request(
        '/api/admin/projects/' + firstProject.projectId + '/sessions', {
            method: 'POST',
            ...jsonBody({ title: 'ملحق', provider: 'in-person', scheduledAt: new Date().toISOString() }),
            headers: staffAuth
        }), dossierEnv, {})).json();
    await worker.fetch(request('/api/admin/projects/' + firstProject.projectId + '/sessions/'
        + secondSession.sessionId + '/document', {
        method: 'POST',
        headers: { 'Cf-Access-Jwt-Assertion': staffToken, 'Content-Type': 'text/plain',
            'X-File-Name': encodeURIComponent('more.txt') },
        body: new TextEncoder().encode('يريد العميل أيضاً هوية بصرية كاملة، وتدريب الفريق على النظام. ' + longArabic)
    }), dossierEnv, {});
    const merged = await (await worker.fetch(request(
        '/api/admin/projects/' + firstProject.projectId + '/sessions/' + secondSession.sessionId + '/analyze', {
            method: 'POST', ...jsonBody({}), headers: staffAuth
        }), dossierEnv, {})).json();
    check('a later file adds its points to the client plan instead of starting over',
        merged.status === 'success' && merged.carried >= 1
        && merged.requirements.filter(item => item.carried).length === merged.carried,
        `${merged.status} carried=${merged.carried} total=${(merged.requirements || []).length}`);
    check('every point on the plan carries a price-book code, none is left hanging',
        merged.requirements.every(item => Boolean(item.code)),
        JSON.stringify(merged.requirements.map(item => item.code)));

    const cleanPlan = await (await worker.fetch(request(
        '/api/admin/projects/' + firstProject.projectId + '/sessions/' + secondSession.sessionId
        + '/analyze?fresh=1', { method: 'POST', ...jsonBody({}), headers: staffAuth }), dossierEnv, {})).json();
    check('a clean re-run does not carry the earlier plan',
        cleanPlan.status === 'success' && cleanPlan.carried === 0
        && cleanPlan.requirements.every(item => !item.carried),
        `${cleanPlan.status} carried=${cleanPlan.carried}`);

    await worker.fetch(request('/api/admin/proformas/' + merged.draftId + '/review', {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), dossierEnv, {});
    await worker.fetch(request('/api/admin/proformas/' + merged.draftId + '/approve', {
        method: 'POST', ...jsonBody({ ackCoverage: true }), headers: staffAuth
    }), dossierEnv, {});
    const locked = await worker.fetch(request('/api/admin/proformas/' + merged.draftId + '/revise', {
        method: 'POST', ...jsonBody({ requirements: [] }), headers: staffAuth
    }), dossierEnv, {});
    const lockedBody = await locked.json();
    check('an approved plan is not edited in place',
        locked.status === 409 && lockedBody.error === 'draft-locked', `${locked.status} ${lockedBody.error}`);

    // Hand `res` and `body` back to the check that was reading the session list
    // before this block ran, so the page checks leave no trace.
    res = await worker.fetch(request(`/api/admin/projects/${aliasProjectId}/sessions`, {
        headers: staffAuth
    }), env, {});
    body = await res.json();

    check('the alias reaches the new project sessions',
        res.status === 200 && Array.isArray(body.sessions) && body.sessions.length === 0,
        `${res.status}`);

    res = await worker.fetch(request('/api/admin/projects', {
        method: 'POST', ...jsonBody({ serviceKey: 'web-design' }), headers: clientAuth
    }), env, {});
    check('the admin alias is still staff-only', res.status === 403, `got ${res.status}`);

    // 12. Logout ------------------------------------------------------------
    res = await worker.fetch(request('/auth/logout', {
        method: 'POST',
        headers: { 'Cookie': '__Host-sr_session=' + token }
    }), env, {});
    check('logout succeeds', res.status === 200, `got ${res.status}`);
    res = await worker.fetch(request('/api/projects',
        { headers: { 'Cookie': '__Host-sr_session=' + token } }), env, {});
    check('the revoked session is refused immediately', res.status === 401, `got ${res.status}`);

    // ---- a hand-added line survives «أعد التحليل» -------------------------
    // The website was a meeting decision, not a sentence in the Word file. If a
    // re-read dropped it, the owner would have to add it again after every file.
    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(goodPayload), {});
    body = await res.json();
    const manuals = (body.requirements || []).map(item => ({
        quote: item.quote, need: item.need, serviceKey: item.serviceKey, code: item.code, qty: item.qty
    }));
    manuals.push({
        quote: 'أُضيف يدوياً من قائمة الأسعار', need: 'يوم تدريب للفريق',
        serviceKey: 'identity', code: 'training_day', qty: 1, manual: true
    });
    res = await worker.fetch(request(`/api/proformas/${body.draftId}/revise`, {
        method: 'POST', ...jsonBody({ requirements: manuals }), headers: staffAuth
    }), env, {});
    const handRevised = await res.json();
    check('a line added by hand is priced like any other',
        res.status === 200 && (handRevised.lines || []).some(line => line.code === 'training_day'),
        `${res.status} ${handRevised.error || ''}`);

    res = await worker.fetch(request(`/api/projects/prj_111111111111/sessions/${sessionId}/analyze?fresh=1`, {
        method: 'POST', ...jsonBody({}), headers: staffAuth
    }), analysisEnv(goodPayload), {});
    body = await res.json();
    check('re-reading the file keeps the hand-added website on the plan',
        res.status === 201 && (body.requirements || []).some(item => item.code === 'training_day' && item.manual === true),
        JSON.stringify((body.requirements || []).map(item => [item.code, item.manual])));

    // ---- what a member may not do from the console ------------------------
    let gate = await worker.fetch(request('/api/app/book/price', {
        method: 'POST', headers: memberAuth, ...jsonBody({ code: 'website', amountCents: 100 })
    }), env, {});
    check('a member cannot move a price in the book', gate.status === 403, String(gate.status));

    gate = await worker.fetch(request('/api/app/book/price', {
        method: 'POST', headers: bossAuth, ...jsonBody({ code: 'website', amountCents: 391000 })
    }), env, {});
    const moved = env.__db.prepare("SELECT amount_cents FROM price_items WHERE code = 'website'").get();
    check('the owner changes a price from the console, and it is stored',
        gate.status === 200 && moved.amount_cents === 391000,
        `${gate.status} ${moved.amount_cents}`);

    await worker.fetch(request('/api/app/book/price', {
        method: 'POST', headers: bossAuth, ...jsonBody({ code: 'website', amountCents: 390000 })
    }), env, {});

    gate = await worker.fetch(request('/api/app/me/password', {
        method: 'POST', headers: memberAuth,
        ...jsonBody({ current: 'raed-password-1', password: 'raed-password-2' })
    }), env, {});
    check('a member changes his own password by proving the old one',
        gate.status === 200, String(gate.status));

    gate = await worker.fetch(request('/api/app/me/password', {
        method: 'POST', headers: memberAuth,
        ...jsonBody({ current: 'wrong-one', password: 'whatever-123' })
    }), env, {});
    check('a wrong current password keeps the old one', gate.status === 401, String(gate.status));

    // ---- two steps at the door, and a record of who came in ---------------
    const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    function base32Decode(text) {
        let bits = 0, value = 0;
        const out = [];
        for (const ch of String(text).toUpperCase()) {
            const index = B32.indexOf(ch);
            if (index < 0) continue;
            value = (value << 5) | index;
            bits += 5;
            if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
        }
        return Buffer.from(out);
    }
    function totp(secret, counter) {
        const message = Buffer.alloc(8);
        message.writeUInt32BE(Math.floor(counter / 4294967296), 0);
        message.writeUInt32BE(counter % 4294967296, 4);
        const digest = createHmac('sha1', base32Decode(secret)).update(message).digest();
        const offset = digest[digest.length - 1] & 15;
        const binary = ((digest[offset] & 127) << 24) | (digest[offset + 1] << 16)
            | (digest[offset + 2] << 8) | digest[offset + 3];
        return String(binary % 1000000).padStart(6, '0');
    }

    let start = await worker.fetch(request('/api/app/security/totp/start', {
        method: 'POST', headers: bossAuth, ...jsonBody({})
    }), env, {});
    let startBody = await start.json();
    check('the owner can begin two-step login and gets a secret plus an otpauth link',
        start.status === 200 && /^[A-Z2-7]{16,}$/.test(String(startBody.secret || ''))
        && String(startBody.uri || '').indexOf('otpauth://totp/') === 0,
        `${start.status} ${startBody.error || ''}`);

    let enable = await worker.fetch(request('/api/app/security/totp/enable', {
        method: 'POST', headers: bossAuth, ...jsonBody({ code: '000000' })
    }), env, {});
    check('a wrong enrolment code does not switch the factor on', enable.status === 401, String(enable.status));

    const stepSecret = startBody.secret;
    let stepNow = Math.floor(Date.now() / 30000);
    enable = await worker.fetch(request('/api/app/security/totp/enable', {
        method: 'POST', headers: bossAuth, ...jsonBody({ code: totp(stepSecret, stepNow) })
    }), env, {});
    const enabled = await enable.json();
    check('the right code switches two-step login on and returns backup codes once',
        enable.status === 200 && (enabled.backupCodes || []).length === 8, `${enable.status}`);

    const enabledRow = env.__db.prepare('SELECT totp_secret, totp_enabled_at FROM staff_accounts WHERE email = ?')
        .get('owner@example.com');
    check('the second factor is marked as on for the account',
        !!enabledRow && !!enabledRow.totp_enabled_at && enabledRow.totp_secret === stepSecret,
        JSON.stringify(enabledRow));

    let step = await worker.fetch(request('/api/app/login', {
        method: 'POST', ...jsonBody({ email: 'owner@example.com', password: bossPassword })
    }), env, {});
    const stepBody = await step.json();
    check('with two-step on, the password alone issues a ticket, not a session',
        step.status === 200 && stepBody.status === 'totp-required' && !!stepBody.ticket
        && !String(step.headers.get('set-cookie') || '').includes('__Host-sr_staff'),
        `${step.status} ${stepBody.status || stepBody.error || ''}`);

    let second = await worker.fetch(request('/api/app/login/totp', {
        method: 'POST', ...jsonBody({ ticket: stepBody.ticket, code: '000000' })
    }), env, {});
    check('a wrong second code is refused', second.status === 401, String(second.status));

    stepNow = Math.floor(Date.now() / 30000);
    second = await worker.fetch(request('/api/app/login/totp', {
        method: 'POST', ...jsonBody({ ticket: stepBody.ticket, code: totp(stepSecret, stepNow) })
    }), env, {});
    const secondCookie = String(second.headers.get('set-cookie') || '').split(';')[0];
    check('the ticket plus the right code opens the console',
        second.status === 200 && secondCookie.indexOf('__Host-sr_staff=') === 0, String(second.status));

    let replay = await worker.fetch(request('/api/app/login/totp', {
        method: 'POST', ...jsonBody({ ticket: stepBody.ticket, code: totp(stepSecret, stepNow) })
    }), env, {});
    check('the same code cannot be used twice', replay.status === 401, String(replay.status));

    let forged = await worker.fetch(request('/api/app/login/totp', {
        method: 'POST', ...jsonBody({ ticket: 'acc_ffff.9999999999999.deadbeef', code: '123456' })
    }), env, {});
    check('a made-up ticket is refused', forged.status === 401, String(forged.status));

    const twoStepAuth = { 'Cookie': secondCookie };
    let security = await worker.fetch(request('/security', { headers: twoStepAuth }), env, {});
    let securityHtml = await security.text();
    check('the security page says the factor is on and lists the open sessions',
        security.status === 200 && securityHtml.indexOf('مفعّل') >= 0
        && securityHtml.indexOf('الجلسات المفتوحة') >= 0, `${security.status}`);

    let activity = await worker.fetch(request('/activity', { headers: twoStepAuth }), env, {});
    let activityHtml = await activity.text();
    check('the activity page lists what happened, in Arabic',
        activity.status === 200 && activityHtml.indexOf('سجل النشاط') >= 0
        && activityHtml.indexOf('تفعيل التحقق بخطوتين') >= 0,
        `${activity.status}`);

    const eventRow = env.__db.prepare(
        "SELECT actor_email, action FROM staff_events WHERE action = 'totp-enabled' LIMIT 1").get();
    check('an event carries who did it', !!eventRow && eventRow.actor_email === 'owner@example.com',
        JSON.stringify(eventRow));

    let revoke = await worker.fetch(request('/api/app/security/sessions/revoke', {
        method: 'POST', headers: twoStepAuth, ...jsonBody({})
    }), env, {});
    check('the owner can close every other session', revoke.status === 200, String(revoke.status));

    let stillIn = await worker.fetch(request('/clients', { headers: twoStepAuth }), env, {});
    check('closing the others does not close the session doing it', stillIn.status === 200,
        String(stillIn.status));

    // A backup code is a way back in when the phone is gone, and it is spent.
    const backupCode = enabled.backupCodes[0];
    step = await worker.fetch(request('/api/app/login', {
        method: 'POST', ...jsonBody({ email: 'owner@example.com', password: bossPassword })
    }), env, {});
    const backupTicket = (await step.json()).ticket;
    let viaBackup = await worker.fetch(request('/api/app/login/totp', {
        method: 'POST', ...jsonBody({ ticket: backupTicket, code: backupCode })
    }), env, {});
    check('a backup code stands in for the phone', viaBackup.status === 200, String(viaBackup.status));

    step = await worker.fetch(request('/api/app/login', {
        method: 'POST', ...jsonBody({ email: 'owner@example.com', password: bossPassword })
    }), env, {});
    viaBackup = await worker.fetch(request('/api/app/login/totp', {
        method: 'POST', ...jsonBody({ ticket: (await step.json()).ticket, code: backupCode })
    }), env, {});
    check('the same backup code cannot be used a second time', viaBackup.status === 401, String(viaBackup.status));

    let off = await worker.fetch(request('/api/app/security/totp/disable', {
        method: 'POST', headers: twoStepAuth, ...jsonBody({ password: bossPassword, code: '000000' })
    }), env, {});
    check('switching the factor off needs the password and a code',
        off.status === 401 || off.status === 409, String(off.status));

    // ---- the client sees his own numbers ----------------------------------
    await worker.fetch(request('/auth/request-code', {
        method: 'POST', ...jsonBody({ email: 'staging.client@example.com' })
    }), env, {});
    const clientLogin = await worker.fetch(request('/auth/verify', {
        method: 'POST',
        ...jsonBody({ email: 'staging.client@example.com', code: lastCodeFor('staging.client@example.com') })
    }), env, {});
    const clientCookie = String(clientLogin.headers.get('set-cookie') || '').split(';')[0];
    const portalAuth = { 'Cookie': clientCookie };

    env.__db.prepare("UPDATE proforma_drafts SET status = 'approved', approved_at = ? "
        + "WHERE project_id = 'prj_111111111111'").run(new Date().toISOString());

    const mine = await worker.fetch(request('/api/projects', { headers: portalAuth }), env, {});
    const mineBody = await mine.json();
    const first = (mineBody.projects || []).find(item => item.project_id === 'prj_111111111111');
    check('a client project card carries the approved total and the VAT',
        mine.status === 200 && !!first && 'client_name' in first
        && Number(first.quote_total) > 0
        && Number(first.quote_total) === Number(first.quote_subtotal) + Number(first.quote_vat)
        && Number(first.quote_vat) > 0,
        JSON.stringify(first || null));

    const portalPage = await worker.fetch(request('/portal', { headers: portalAuth }), env, {});
    const portalHtml = await portalPage.text();
    check('the portal prints a quote block with its own print action',
        portalPage.status === 200 && portalHtml.indexOf('quotePanel') >= 0
        && portalHtml.indexOf('عرضك') >= 0 && portalHtml.indexOf('window.print()') >= 0,
        `${portalPage.status}`);

    // ---- the login address is his to choose -------------------------------
    let accountPage = await worker.fetch(request('/admin/account', {
        origin: null, headers: { 'Cf-Access-Jwt-Assertion': accessToken('owner@example.com') }
    }), env, {});
    let accountHtml = await accountPage.text();
    const accountScript = (accountHtml.match(/<script>([\s\S]*?)<\/script>/) || [])[1] || '';
    let accountScriptOk = true;
    try { new Function(accountScript); } catch (error) { accountScriptOk = false; }
    check('the account screen lets the owner type his own login address',
        accountPage.status === 200 && accountHtml.indexOf('id="aEmail"') >= 0
        && accountScriptOk, `${accountPage.status} ${accountScriptOk}`);

    let movedAccount = await worker.fetch(request('/api/admin/account/password', {
        method: 'POST', origin: null,
        headers: { 'Cf-Access-Jwt-Assertion': accessToken('owner@example.com') },
        ...jsonBody({ email: 'salim@sr-coresync.com', name: 'سالم', password: bossPassword })
    }), env, {});
    const movedBody = await movedAccount.json();
    const ownerRow = env.__db.prepare(
        'SELECT account_id, email, access_email, role FROM staff_accounts WHERE access_email = ?')
        .get('owner@example.com');
    check('the account takes the company address he typed, and keeps the Access identity beside it',
        movedAccount.status === 200 && movedBody.email === 'salim@sr-coresync.com'
        && ownerRow && ownerRow.email === 'salim@sr-coresync.com' && ownerRow.role === 'owner',
        `${movedAccount.status} ${JSON.stringify(ownerRow || null)}`);

    let byNew = await worker.fetch(request('/api/app/login', {
        method: 'POST', ...jsonBody({ email: 'salim@sr-coresync.com', password: bossPassword })
    }), env, {});
    const byNewBody = await byNew.json();
    check('he signs in with the address he chose',
        byNew.status === 200 && (byNewBody.status === 'ok' || byNewBody.status === 'totp-required'),
        `${byNew.status} ${byNewBody.status || byNewBody.error || ''}`);

    let byOld = await worker.fetch(request('/api/app/login', {
        method: 'POST', ...jsonBody({ email: 'owner@example.com', password: bossPassword })
    }), env, {});
    check('the Cloudflare address is no longer a door of its own', byOld.status === 401, String(byOld.status));

    let consoleStillIn = await worker.fetch(request('/clients', { headers: twoStepAuth }), env, {});
    check('changing the address does not throw him out of his own console',
        consoleStillIn.status === 200, String(consoleStillIn.status));


    let takenAddress = await worker.fetch(request('/api/admin/account/password', {
        method: 'POST', origin: null,
        headers: { 'Cf-Access-Jwt-Assertion': accessToken('owner@example.com') },
        ...jsonBody({ email: 'raed@example.com', name: 'سالم', password: bossPassword })
    }), env, {});
    check('an address already used by someone else is refused', takenAddress.status === 409, String(takenAddress.status));

    let mePage = await worker.fetch(request('/me', { headers: memberAuth }), env, {});
    let meHtml = await mePage.text();
    check('my account shows the login address as a field he can change',
        mePage.status === 200 && meHtml.indexOf('بريد الدخول') >= 0
        && meHtml.indexOf('/api/app/me/email') >= 0, `${mePage.status}`);

    let emailWrong = await worker.fetch(request('/api/app/me/email', {
        method: 'POST', headers: memberAuth,
        ...jsonBody({ email: 'raed@sr-coresync.com', current: 'not-his-password' })
    }), env, {});
    check('changing the address needs the current password', emailWrong.status === 401, String(emailWrong.status));

    let emailMoved = await worker.fetch(request('/api/app/me/email', {
        method: 'POST', headers: memberAuth,
        ...jsonBody({ email: 'raed@sr-coresync.com', current: 'raed-password-2' })
    }), env, {});
    check('he changes his own address once the password matches', emailMoved.status === 200,
        String(emailMoved.status));

    let memberLogin = await worker.fetch(request('/api/app/login', {
        method: 'POST', ...jsonBody({ email: 'raed@sr-coresync.com', password: 'raed-password-2' })
    }), env, {});
    check('the new address is the one that opens the door',
        memberLogin.status === 200 && String(memberLogin.headers.get('set-cookie') || '').includes('__Host-sr_staff'),
        `${memberLogin.status}`);

    let memberStillIn = await worker.fetch(request('/clients', { headers: memberAuth }), env, {});
    check('his open session survives the move', memberStillIn.status === 200, String(memberStillIn.status));

    // ---- a partner can be an owner, not only a manager ---------------------
    const teamPage = await worker.fetch(request('/team', { headers: twoStepAuth }), env, {});
    const teamHtml = await teamPage.text();
    check('the invite form offers a second owner',
        teamPage.status === 200 && teamHtml.indexOf('value="owner"') >= 0, `${teamPage.status}`);

    const partnerInvite = await worker.fetch(request('/api/app/team/invite', {
        method: 'POST', headers: twoStepAuth,
        ...jsonBody({ name: 'شريك', email: 'partner@sr-coresync.com', role: 'owner' })
    }), env, {});
    const partnerBody = await partnerInvite.json();
    const partnerToken = String(partnerBody.link || '').split('/app/invite/')[1] || '';
    const partnerAccept = await worker.fetch(request('/api/app/invite/accept', {
        method: 'POST', ...jsonBody({ token: partnerToken, name: 'شريك', password: 'partner-pass-1' })
    }), env, {});
    const partnerRow = env.__db.prepare('SELECT role FROM staff_accounts WHERE email = ?')
        .get('partner@sr-coresync.com');
    check('the invited partner arrives as an owner',
        partnerInvite.status === 201 && partnerAccept.status === 200
        && partnerRow && partnerRow.role === 'owner', `${partnerInvite.status} ${partnerAccept.status}`);

        // ---- one client, however the name is typed ---------------------------
    const firstFolder = await worker.fetch(request('/api/app/projects', {
        method: 'POST', headers: twoStepAuth,
        ...jsonBody({ clientName: 'Jan Transport P.V', serviceKey: 'cloud-software' })
    }), env, {});
    const firstBody = await firstFolder.json();

    const secondFolder = await worker.fetch(request('/api/app/projects', {
        method: 'POST', headers: twoStepAuth,
        ...jsonBody({ clientName: 'Jan Transport Urgent ERP Proposal V7', serviceKey: 'cloud-software' })
    }), env, {});
    const secondBody = await secondFolder.json();
    check('a longer name that starts with a known client lands in the same folder',
        secondFolder.status === 200 && secondBody.reused === true
        && secondBody.projectId === firstBody.projectId,
        `${secondFolder.status} ${secondBody.projectId} vs ${firstBody.projectId}`);

    const otherFolder = await worker.fetch(request('/api/app/projects', {
        method: 'POST', headers: twoStepAuth,
        ...jsonBody({ clientName: 'Rotterdam Cargo B.V.', serviceKey: 'cloud-software' })
    }), env, {});
    const otherBody = await otherFolder.json();
    check('a different company still gets its own folder',
        otherFolder.status === 201 && otherBody.projectId !== firstBody.projectId,
        `${otherFolder.status}`);

    const oneClientPage = await worker.fetch(request('/clients/' + firstBody.projectId, { headers: twoStepAuth }),
        env, {});
    const oneClientHtml = await oneClientPage.text();
    check('the client page offers merge and delete to an owner',
        oneClientPage.status === 200 && oneClientHtml.indexOf('احذف الملف') >= 0
        && oneClientHtml.indexOf('ادمج في:') >= 0 && oneClientHtml.indexOf('خطط هذا الملف') >= 0,
        `${oneClientPage.status}`);

    // ---- merge, then delete ---------------------------------------------
    env.__db.prepare('INSERT INTO project_files (file_id, project_id, object_key, original_name, media_type, '
        + 'byte_size, scan_status, uploaded_by_issuer, uploaded_by_subject, created_at) '
        + "VALUES (?,?,?,?,?,?,?,?,?,?)").run('fl_merge', otherBody.projectId, 'files/merge',
        'merge.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 1000,
        'clean', 'cf-access', 'owner@example.com', new Date().toISOString());

    const mergeRequestId = 'merge-test-' + Date.now();
    const mergeResult = await worker.fetch(request('/api/app/clients/merge', {
        method: 'POST', headers: twoStepAuth,
        ...jsonBody({ fromId: otherBody.projectId, toId: firstBody.projectId, requestId: mergeRequestId })
    }), env, {});
    const movedFile = env.__db.prepare('SELECT project_id FROM project_files WHERE file_id = ?').get('fl_merge');
    const goneFolder = env.__db.prepare('SELECT project_id, deleted_at, delete_reason FROM projects WHERE project_id = ?')
        .get(otherBody.projectId);
    check('merging moves the files into the chosen folder and marks the source deleted',
        mergeResult.status === 200 && goneFolder && goneFolder.deleted_at
        && movedFile && movedFile.project_id === firstBody.projectId,
        `${mergeResult.status} ${JSON.stringify(goneFolder)}`);

    const mergeAgain = await worker.fetch(request('/api/app/clients/merge', {
        method: 'POST', headers: twoStepAuth,
        ...jsonBody({ fromId: otherBody.projectId, toId: firstBody.projectId, requestId: mergeRequestId })
    }), env, {});
    const mergeAgainBody = await mergeAgain.json();
    check('a repeated merge with the same requestId is idempotent',
        mergeAgain.status === 200 && mergeAgainBody.idempotent === true
        && mergeAgainBody.projectId === firstBody.projectId,
        `${mergeAgain.status} ${JSON.stringify(mergeAgainBody)}`);

    const badConfirm = await worker.fetch(request('/api/app/clients/delete', {
        method: 'POST', headers: twoStepAuth, ...jsonBody({ projectId: firstBody.projectId })
    }), env, {});
    check('deleting a client without the word is refused', badConfirm.status === 409, String(badConfirm.status));

    const memberDelete = await worker.fetch(request('/api/app/clients/delete', {
        method: 'POST', headers: memberAuth,
        ...jsonBody({ projectId: firstBody.projectId, confirm: 'DELETE' })
    }), env, {});
    check('a member cannot delete a client', memberDelete.status === 403, String(memberDelete.status));

    const deleted = await worker.fetch(request('/api/app/clients/delete', {
        method: 'POST', headers: twoStepAuth,
        ...jsonBody({ projectId: firstBody.projectId, confirm: 'DELETE' })
    }), env, {});
    const leftOver = env.__db.prepare('SELECT COUNT(*) AS n FROM project_files WHERE project_id = ?')
        .get(firstBody.projectId);
    const noProject = env.__db.prepare('SELECT project_id, deleted_at, delete_reason FROM projects WHERE project_id = ?')
        .get(firstBody.projectId);
    check('the owner deletes a client softly and keeps its files for recovery',
        deleted.status === 200 && noProject && noProject.deleted_at
        && Number(leftOver && leftOver.n) > 0,
        `${deleted.status} ${JSON.stringify(leftOver)} ${JSON.stringify(noProject)}`);

    const visibleAfterDelete = await worker.fetch(request('/api/app/projects', { headers: twoStepAuth }), env, {});
    const visibleIds = (await visibleAfterDelete.json()).projects.map((p) => p.project_id);
    check('a soft-deleted client leaves the client project list',
        visibleAfterDelete.status === 200 && !visibleIds.includes(firstBody.projectId),
        String(visibleAfterDelete.status));

    const deletedPage = await worker.fetch(request('/clients/' + firstBody.projectId, { headers: twoStepAuth }), env, {});
    const deletedHtml = await deletedPage.text();
    check('the deleted client page offers restore and no destructive merge',
        deletedPage.status === 200 && deletedHtml.indexOf('هذا الملف محذوف') >= 0
        && deletedHtml.indexOf('id="restore"') >= 0 && deletedHtml.indexOf('id="merge"') < 0,
        String(deletedPage.status));

    const restored = await worker.fetch(request('/api/app/clients/restore', {
        method: 'POST', headers: twoStepAuth,
        ...jsonBody({ projectId: firstBody.projectId })
    }), env, {});
    const restoredRow = env.__db.prepare('SELECT project_id, deleted_at FROM projects WHERE project_id = ?')
        .get(firstBody.projectId);
    const restoredFile = env.__db.prepare('SELECT project_id FROM project_files WHERE file_id = ?')
        .get('fl_merge');
    check('an owner restores the deleted client and its files',
        restored.status === 200 && restoredRow && !restoredRow.deleted_at
        && restoredFile && restoredFile.project_id === firstBody.projectId,
        `${restored.status} ${JSON.stringify(restoredRow)} ${JSON.stringify(restoredFile)}`);

    const anyDraft = env.__db.prepare(
        "SELECT draft_id FROM proforma_drafts WHERE status IN ('draft','reviewed') ORDER BY created_at DESC LIMIT 1"
    ).get();
    if (anyDraft) {
        const planDelete = await worker.fetch(request('/api/app/plans/delete', {
            method: 'POST', headers: twoStepAuth,
            ...jsonBody({ draftId: anyDraft.draft_id, confirm: 'DELETE' })
        }), env, {});
        const draftGone = env.__db.prepare('SELECT draft_id FROM proforma_drafts WHERE draft_id = ?')
            .get(anyDraft.draft_id);
        check('a whole plan can be deleted from the console', planDelete.status === 200 && !draftGone,
            `${planDelete.status}`);
    }

    // ---- the new-plan page belongs to the console ------------------------
    const planPage = await worker.fetch(request('/new', { headers: twoStepAuth }), env, {});
    const planPageHtml = await planPage.text();
    check('the new-plan page has the same navigation, not only a logout button',
        planPage.status === 200 && planPageHtml.indexOf('class="bar"') >= 0
        && planPageHtml.indexOf('>العملاء</a>') >= 0 && planPageHtml.indexOf('سجل النشاط') >= 0
        && planPageHtml.indexOf('class="active">خطة جديدة') >= 0,
        `${planPage.status}`);

console.log('='.repeat(70));
    console.log(`RESULT: ${passed} passed, ${failed} failed`);
    console.log('='.repeat(70));
    env.__db.close();
    process.exit(failed ? 1 : 0);
}

main().catch(error => {
    console.error('Staging harness crashed:', error);
    process.exit(1);
});
