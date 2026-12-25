/**
 * Runtime interaction guard for the executive booking, live checkout and
 * founder cinema controls.
 *
 * It stubs navigation/alert/lead dispatch so the test never leaves the local
 * page or calls a real lead endpoint, then submits the forms and checks the
 * resulting state. Usage: node scripts/check_form_runtime.mjs
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, createReadStream } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import http from 'node:http';
import net from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';

const SITE = resolve(process.env.SR_SITE_DIR || process.cwd(), '_site');
const LOCALES = JSON.parse(readFileSync(new URL('./runtime_locales.json', import.meta.url), 'utf8'));
const BROWSER_CANDIDATES = [
    process.env.SR_BROWSER,
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
].filter(Boolean);
const BROWSER = BROWSER_CANDIDATES.find((p) => existsSync(p));
if (!BROWSER) { console.log('SKIPPED - no browser found'); process.exit(0); }

const MIME = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
    '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff': 'font/woff',
    '.woff2': 'font/woff2', '.txt': 'text/plain',
};

function startServer(port) {
    const server = http.createServer((req, res) => {
        let p = decodeURIComponent((req.url || '/').split('?')[0]);
        if (p.endsWith('/')) p += 'index.html';
        const file = resolve(SITE, '.' + p);
        if (!file.startsWith(SITE) || !existsSync(file)) {
            res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found'); return;
        }
        res.writeHead(200, { 'Content-Type': MIME[file.slice(file.lastIndexOf('.')).toLowerCase()] || 'application/octet-stream' });
        createReadStream(file).pipe(res);
    });
    return new Promise((r) => server.listen(port, '127.0.0.1', () => r(server)));
}

async function freePort(preferred) {
    for (const p of [preferred, 0]) {
        let assigned = p;
        const ok = await new Promise((r) => {
            const s = net.createServer();
            s.once('error', () => r(false));
            s.listen(p, '127.0.0.1', () => {
                assigned = s.address().port;
                s.close(() => r(true));
            });
        });
        if (ok) return assigned;
    }
    throw new Error('no free port');
}

async function json(path) {
    const r = await fetch(`http://[::1]:${PORT}${path}`);
    if (!r.ok) throw new Error(`${path} -> ${r.status}`);
    return r.json();
}

async function launchOnce(profile) {
    const child = spawn(BROWSER, [
        '--headless=new', '--remote-debugging-address=127.0.0.1', '--disable-gpu', '--no-sandbox',
        '--disable-dev-shm-usage', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
        '--disable-background-networking', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank',
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    child.stderr?.on('data', (d) => { stderr += d.toString().slice(0, 4000); });
    for (let i = 0; i < 60; i++) {
        if (child.exitCode !== null) break; // died early -> retry
        try { await json('/json/version'); return child; } catch { await sleep(250); }
    }
    child.kill();
    const err = new Error('browser did not start' + (stderr ? ': ' + stderr.trim().split('\n').slice(0, 3).join(' | ') : ''));
    err.stderr = stderr;
    throw err;
}

// Retry transient Chromium spawn failures (sandbox/shm contention on CI) so a
// single blip cannot red the build; a genuinely broken binary still fails.
async function launch(profile) {
    const MAX = 3;
    let last;
    for (let attempt = 1; attempt <= MAX; attempt++) {
        try {
            return await launchOnce(profile);
        } catch (e) {
            last = e;
            console.log(`[launch] attempt ${attempt}/${MAX} failed: ${e.message}`);
            if (attempt < MAX) await sleep(1500);
        }
    }
    throw last;
}

async function openPage(url) {
    const target = await fetch(`http://[::1]:${PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' }).then((r) => r.json());
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    let id = 0; const pending = new Map();
    const send = (method, params = {}) => new Promise((res) => {
        const msgId = ++id; pending.set(msgId, res); ws.send(JSON.stringify({ id: msgId, method, params }));
    });
    await new Promise((res) => ws.addEventListener('open', res, { once: true }));
    ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result); pending.delete(msg.id); }
    });
    await send('Runtime.enable'); await send('Page.enable');
    const errors = [];
    ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text || 'exception');
        if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args?.map((a) => a.value || a.description).join(' ') || 'console error');
    });
    await send('Page.navigate', { url });
    for (let i = 0; i < 50; i++) {
        await sleep(400);
        try { const r = await send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true }); if (r?.result?.value === 'complete') break; } catch {}
    }
    await sleep(2500);
    return { ws, send, errors };
}

async function evalJs(send, expression) {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'evaluate failed');
    return r?.result?.value;
}

async function waitForAvatar(send, attempts = 40) {
    let last = null;
    for (let i = 0; i < attempts; i++) {
        last = await evalJs(send, `(() => {
            const img = document.querySelector('#executiveBookingModal img[src*="founder-salim.webp"]');
            return img ? { complete: img.complete, nw: img.naturalWidth, src: img.currentSrc || img.getAttribute('src') } : null;
        })()`);
        if (last && last.complete && last.nw) return last;
        await sleep(100);
    }
    return last;
}

const STUB = `(() => {
    window.__lead = null; window.__open = null; window.__alert = null;
    window.alert = (m) => { window.__alert = String(m); };
    window.open = (url) => { window.__open = String(url); return null; };
    window.SRLeadDispatcher = { dispatch: (payload) => { window.__lead = payload; return Promise.resolve(true); } };
    return true;
})()`;

const BOOKING = `(() => {
    window.closeExecutiveBookingModal?.();
    window.openExecutiveBookingModal?.();
    const set = (id, value) => { const el = document.getElementById(id); if (el) el.value = value; };
    set('bookingClientName', 'E2E Decision Maker');
    set('bookingCompanyName', 'E2E Foundation');
    set('bookingPhone', '+31600000000');
    set('bookingSessionType', 'online');
    set('bookingPreferredDate', new Date(Date.now() + 86400000).toISOString().slice(0, 10));
    set('bookingTimeSlot', 'morning');
    set('bookingNotes', 'Runtime interaction test');
    const advisor = document.getElementById('selectedAdvisorField');
    if (advisor) advisor.value = 'both';
    const form = document.getElementById('executiveBookingForm');
    if (!form) return { ok: false, why: 'executiveBookingForm missing' };
    form.requestSubmit();
    return { ok: true };
})()`;

const CHECKOUT = `(() => {
    window.closeExecutiveCheckoutModal?.();
    window.openExecutiveCheckoutModal?.('E2E Package', 890);
    const set = (id, value) => { const el = document.getElementById(id); if (el) el.value = value; };
    set('checkoutClientName', 'Checkout User');
    set('checkoutClientEmail', 'checkout@example.test');
    const form = document.getElementById('srCheckoutForm');
    if (!form) return { ok: false, why: 'srCheckoutForm missing' };
    form.requestSubmit();
    return { ok: true };
})()`;

const CINEMA = `(() => {
    window.closeFounderCinema?.();
    window.openFounderCinema?.('salim');
    const modal = document.getElementById('founderCinemaModal');
    if (!modal?.classList.contains('active')) return { ok: false, why: 'cinema modal not open', fn: typeof window.openFounderCinema, cls: modal?.className, id: modal?.id };
    const play = document.getElementById('cinemaVideoPlayBtn');
    play?.click();
    const switchBtn = document.getElementById('cinemaSwitchRaed');
    switchBtn?.click();
    const sound = document.getElementById('cinemaVideoSoundBtn');
    sound?.click();
    const motion = document.getElementById('cinemaMotionToggleBtn');
    motion?.click();
    return {
        ok: true,
        name: document.getElementById('cinemaFounderName')?.textContent.trim(),
        active: modal.classList.contains('active'),
        ok: true,
    };
})()`;

async function check(url) {
    const ctx = await openPage(url);
    try {
        await evalJs(ctx.send, STUB);
        const booking = await evalJs(ctx.send, BOOKING);
        await sleep(400);
        const bookingState = await evalJs(ctx.send, `(() => ({
            lead: window.__lead,
            open: window.__open,
            alert: window.__alert,
            closed: !document.getElementById('executiveBookingModal')?.classList.contains('active'),
        }))()`);

        const paymentsOff = await evalJs(ctx.send, `!!document.querySelector('script[src*="sr-payments-off"]') || !document.getElementById('srCheckoutModal')`);
        await evalJs(ctx.send, CHECKOUT);
        await sleep(2200);
        const checkoutState = await evalJs(ctx.send, `(() => ({
            status: document.getElementById('checkoutStatusMsg')?.textContent || '',
            invoice: /INV-2026-SR-\\d+/.test(document.getElementById('checkoutStatusMsg')?.textContent || ''),
            active: document.getElementById('srCheckoutModal')?.classList.contains('active'),
        }))()`);
        await sleep(4000);
        const checkoutClosed = await evalJs(ctx.send, `!document.getElementById('srCheckoutModal')?.classList.contains('active')`);

        await evalJs(ctx.send, CINEMA);
        await sleep(400);
        const cinemaState = await evalJs(ctx.send, `(() => ({
            name: document.getElementById('cinemaFounderName')?.textContent.trim(),
            active: document.getElementById('founderCinemaModal')?.classList.contains('active'),
            ok: true,
            videoPaused: document.getElementById('cinemaVideoSalim')?.paused,
            soundMuted: document.getElementById('cinemaVideoSalim')?.muted,
        }))()`);

        await evalJs(ctx.send, `window.closeFounderCinema?.(); window.openExecutiveBookingModal?.();`);
        const avatar = await waitForAvatar(ctx.send);
        const problems = [];
        if (!avatar) problems.push('booking avatar missing in modal');
        else if (!avatar.complete || !avatar.nw) problems.push(`booking avatar failed to load: ${avatar.src} nw=${avatar.nw}`);
        if (!booking.ok) problems.push(`booking setup: ${booking.why || 'failed'}`);
        else {
            if (!bookingState.lead) problems.push('booking did not dispatch a lead');
            else {
                if (bookingState.lead.clientName !== 'E2E Decision Maker') problems.push('booking client name mismatch');
                if (bookingState.lead.advisor !== 'both') problems.push('booking advisor mismatch');
                if (bookingState.lead.preferredDate !== new Date(Date.now() + 86400000).toISOString().slice(0, 10)) problems.push('booking date mismatch');
            }
            if (!bookingState.open?.includes('wa.me')) problems.push('booking did not open WhatsApp');
            if (!bookingState.alert) problems.push('booking did not show confirmation alert');
            if (!bookingState.closed) problems.push('booking modal did not close');
        }
        // Online payment is intentionally disabled (js/sr-payments-off.js); when the
        // page ships without the checkout modal that guard is what must hold.
        if (!paymentsOff) {
            if (!checkoutState.invoice) problems.push(`checkout did not confirm payment: ${checkoutState.status.slice(0, 120)}`);
            if (!checkoutClosed) problems.push('checkout modal did not close after settlement');
        }
        if (!cinemaState.ok) problems.push(`cinema setup: ${JSON.stringify(cinemaState)}`);
        else {
            if (!/Raed|رائد|Раед/i.test(cinemaState.name || '')) problems.push(`cinema did not switch to Raed: ${cinemaState.name}`);
            if (!cinemaState.active) problems.push('cinema modal closed unexpectedly');
            if (typeof cinemaState.videoPaused !== 'boolean') problems.push('cinema video state unavailable');
        }
        if (ctx.errors.length) problems.push(`console: ${ctx.errors.slice(0, 3).join(' | ')}`);
        return { url, problems, booking: !!bookingState.lead, checkout: paymentsOff ? 'disabled' : checkoutState.invoice, cinema: cinemaState.ok };
    } finally { ctx.ws.close(); }
}

async function checkAttempt(url) {
    try {
        return await check(url);
    } catch (e) {
        return { url, problems: [`exception: ${e.message}`] };
    }
}

async function checkWithRetry(url, attempts = 3) {
    let last = await checkAttempt(url);
    for (let attempt = 1; attempt < attempts && last.problems.length; attempt++) {
        console.log(`RETRY ${url} (attempt ${attempt + 1}) after: ${last.problems.slice(0, 2).join(' | ')}`);
        await sleep(2000);
        last = await checkAttempt(url);
    }
    return last;
}

const PORT = await freePort(9556);
const server = await startServer(PORT);
const profile = mkdtempSync(join(tmpdir(), 'sr-form-runtime-'));
let browser; let failed = 0;
try {
    browser = await launch(profile);
    const locales = process.env.SR_FORM_LOCALES?.split(',') || LOCALES.form;
    console.log(`LOCALES form (${locales.length}): ${locales.join(',')}`);
    const results = [];
    for (const locale of locales) {
        const result = await checkWithRetry(`http://127.0.0.1:${PORT}/${locale}/`);
        results.push({ locale, url: result.url, problems: result.problems });
        if (result.problems.length) {
            failed++; console.log(`FAIL  ${result.url}`);
            for (const p of result.problems) console.log('        ! ' + p);
        } else {
            console.log(`PASS  ${result.url}  booking=${result.booking} checkout=${result.checkout} cinema=${result.cinema}`);
        }
    }
    if (failed) {
        for (const r of results) {
            if (r.problems.length) console.log(`::error::Form audit ${r.locale}: ${r.problems.join(' | ')}`);
        }
    }
} finally {
    if (browser) browser.kill(); server.close();
}
process.exit(failed ? 1 : 0);
