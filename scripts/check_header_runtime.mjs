/**
 * Runtime guard for the shared header/hero choreography.
 *
 * The static gate proves every locale carries #hv2-dom-order. This proves the
 * script actually applies on a real browser: brand/nav/actions order, the
 * floating rail and PWA on the reading edge, and the hero height budget.
 *
 * Usage: node scripts/check_header_runtime.mjs
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, createReadStream, mkdtempSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import http from 'node:http';
import net from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';

const SITE = resolve(process.env.SR_SITE_DIR || process.cwd(), '_site');
const LOCALES = JSON.parse(readFileSync(new URL('./runtime_locales.json', import.meta.url), 'utf8'));
const BROWSER_CANDIDATES = [
    process.env.SR_BROWSER,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
].filter(Boolean);
const BROWSER = BROWSER_CANDIDATES.find((p) => existsSync(p));
if (!BROWSER) {
    console.log('SKIPPED - no Edge/Chromium browser found');
    process.exit(0);
}

const MIME = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
    '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff': 'font/woff',
    '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

function startServer(port) {
    const server = http.createServer((req, res) => {
        let p = decodeURIComponent((req.url || '/').split('?')[0]);
        if (p.endsWith('/')) p += 'index.html';
        const file = resolve(SITE, '.' + p);
        if (!file.startsWith(SITE) || !existsSync(file)) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('not found');
            return;
        }
        res.writeHead(200, { 'Content-Type': MIME[file.slice(file.lastIndexOf('.')).toLowerCase()] || 'application/octet-stream' });
        createReadStream(file).pipe(res);
    });
    return new Promise((r) => server.listen(port, '127.0.0.1', () => r(server)));
}

async function freePort(preferred) {
    for (const p of [preferred, 0]) {
        const ok = await new Promise((r) => {
            const s = net.createServer();
            s.once('error', () => r(false));
            s.listen(p, '127.0.0.1', () => { s.close(() => r(true)); });
        });
        if (ok) return p;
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
        '--headless=new', '--remote-debugging-address=127.0.0.1', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
        '--no-first-run', '--no-default-browser-check', '--disable-extensions',
        '--disable-background-networking', `--remote-debugging-port=${PORT}`,
        `--user-data-dir=${profile}`, 'about:blank',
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

// The runner occasionally fails to bring up Chromium transiently (sandbox/shm
// contention). Retry a few times before giving up so a single blip cannot turn
// the build red; a genuine missing/broken binary still fails after N tries.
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
    let id = 0;
    const pending = new Map();
    const send = (method, params = {}) => new Promise((res) => {
        const msgId = ++id;
        pending.set(msgId, res);
        ws.send(JSON.stringify({ id: msgId, method, params }));
    });
    await new Promise((res) => ws.addEventListener('open', res, { once: true }));
    ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id && pending.has(msg.id)) {
            pending.get(msg.id)(msg.result);
            pending.delete(msg.id);
        }
    });
    await send('Runtime.enable');
    await send('Page.enable');
    const errors = [];
    ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text || 'exception');
        if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
            errors.push(msg.params.args?.map((a) => a.value || a.description).join(' ') || 'console error');
        }
    });
    await send('Page.navigate', { url });
    for (let i = 0; i < 50; i++) {
        await sleep(400);
        try {
            const r = await send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true });
            if (r?.result?.value === 'complete') break;
        } catch { /* navigating */ }
    }
    await sleep(2500);
    return { ws, send, errors };
}

async function evalJs(send, expression) {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'evaluate failed');
    return r?.result?.value;
}

async function check(url) {
    const ctx = await openPage(url);
    try {
        const data = await evalJs(ctx.send, `(() => {
            const order = (sel) => {
                const el = document.querySelector(sel);
                return el ? getComputedStyle(el).order : null;
            };
            const right = (sel) => {
                const el = document.querySelector(sel);
                return el ? getComputedStyle(el).right : null;
            };
            const hero = document.getElementById('hero');
            return {
                script: !!document.getElementById('hv2-dom-order'),
                brand: order('.header-col-brand'),
                nav: order('.header-col-nav'),
                actions: order('.header-col-actions'),
                railRight: right('.floating-follow'),
                pwaRight: right('#srPwaFloatingWidget'),
                heroMin: hero ? getComputedStyle(hero).minHeight : null,
                lang: document.documentElement.lang,
                title: document.title,
                toolbar: !!document.getElementById('foundersLightboxToolbar'),
                qr: document.getElementById('foundersLbQrBtn')?.textContent.trim() || null,
                qrFn: typeof window.openQrFromFoundersLightbox,
                qrModal: !!document.getElementById('foundersQrModal'),
                cinemaModal: !!document.getElementById('founderCinemaModal'),
                bookingModal: !!document.getElementById('executiveBookingModal'),
                bookingForm: !!document.getElementById('executiveBookingForm'),
                advisorBtns: ['advisorBtnSalim', 'advisorBtnRaed', 'advisorBtnBoth'].map((id) => !!document.getElementById(id)),
                cinemaFn: typeof window.openFounderCinema,
                cinemaOpens: (() => {
                    try {
                        window.openFounderCinema?.('salim');
                        const modal = document.getElementById('founderCinemaModal');
                        const open = !!modal?.classList.contains('active');
                        window.closeFounderCinema?.();
                        return open;
                    } catch (err) { return String(err && err.message || err); }
                })(),
                bookingOpens: (() => {
                    try {
                        window.openExecutiveBookingModal?.();
                        const modal = document.getElementById('executiveBookingModal');
                        const open = !!modal?.classList.contains('active');
                        window.closeExecutiveBookingModal?.();
                        return open;
                    } catch { return false; }
                })(),
                qrOpens: (() => {
                    try {
                        window.openQrFromFoundersLightbox?.();
                        const modal = document.getElementById('foundersQrModal');
                        const open = !!modal?.classList.contains('active');
                        window.closeFoundersQrModal?.();
                        return open;
                    } catch { return false; }
                })(),
                legacyModal: !!document.getElementById('legacyBookingModal'),
                legacyForm: !!document.getElementById('legacyExecutiveBookingForm'),
                checkoutModal: !!document.getElementById('srCheckoutModal'),
                checkoutForm: !!document.getElementById('srCheckoutForm'),
                checkoutSubmit: !!document.getElementById('srLiveCheckoutSubmitBtn'),
                checkoutOpens: (() => {
                    try {
                        window.openExecutiveCheckoutModal?.('test', 890);
                        const modal = document.getElementById('srCheckoutModal');
                        const open = !!modal?.classList.contains('active');
                        window.closeExecutiveCheckoutModal?.();
                        return open;
                    } catch (err) { return String(err && err.message || err); }
                })(),
                projectKpi: !!document.getElementById('projectModalKpiBox'),
                projectTech: !!document.getElementById('projectModalTechPills'),
                projectKpiInModal: !!document.querySelector('#projectModal #projectModalKpiBox'),
                projectTechInModal: !!document.querySelector('#projectModal #projectModalTechPills'),
                complianceInAbout: !!document.querySelector('#about #srEuropeanComplianceRibbon'),
                demoBanner: !!document.getElementById('demo-sync-banner'),
                voiceStatusInModal: !!document.querySelector('#aiVoicePlannerModal #voicePlannerStatus'),
                roiDate: (() => {
                    try {
                        window.openRoiPdfModal?.();
                        const el = document.getElementById('roiPdfDate');
                        const open = !!document.getElementById('roiPdfModal')?.classList.contains('active');
                        window.closeRoiPdfModal?.();
                        return open && !!el && el.textContent.trim();
                    } catch (err) { return false; }
                })()
            };
        })()`);
        const problems = [];
        if (!data.script) problems.push('hv2-dom-order not executed');
        if (data.brand !== '1' || data.nav !== '2' || data.actions !== '3') {
            problems.push(`header order brand=${data.brand} nav=${data.nav} actions=${data.actions}`);
        }
        if (data.railRight !== '14px') problems.push(`rail right=${data.railRight}`);
        if (data.pwaRight !== '24px') problems.push(`pwa right=${data.pwaRight}`);
        if (!data.heroMin || data.heroMin === 'auto') problems.push(`hero min-height=${data.heroMin}`);
        const locale = new URL(url).pathname.split('/')[1] || 'root';
        if (!data.toolbar) problems.push('founders lightbox toolbar missing');
        if (!data.qr) problems.push('QR toolbar button missing');
        if (!data.qrOpens) problems.push('QR button/modal did not open');
        if (!data.cinemaModal) problems.push('founder cinema modal missing at runtime');
        if (data.cinemaFn !== 'function') problems.push(`openFounderCinema missing (${data.cinemaFn})`);
        if (!data.bookingModal) problems.push('executive booking modal missing at runtime');
        if (!data.bookingForm) problems.push('executive booking form missing at runtime');
        if (data.advisorBtns.some((v) => !v)) problems.push('advisor buttons missing at runtime');
        if (data.cinemaOpens !== true) problems.push(`cinema modal did not open (${data.cinemaOpens})`);
        if (!data.bookingOpens) problems.push('booking modal did not open at runtime');
        else if (locale === 'en' && data.qr !== 'Smart QR Code 📲') problems.push(`QR not English: ${data.qr}`);
        else if (locale !== 'en' && data.qr === 'Smart QR Code 📲') problems.push(`QR not localized: ${data.qr}`);
        if (!data.legacyModal) problems.push('legacy booking modal missing at runtime');
        if (!data.legacyForm) problems.push('legacy booking form missing at runtime');
        if (!data.checkoutModal) problems.push('live checkout modal missing at runtime');
        if (!data.checkoutForm) problems.push('live checkout form missing at runtime');
        if (!data.checkoutSubmit) problems.push('live checkout submit button missing at runtime');
        if (data.checkoutOpens !== true) problems.push(`live checkout modal did not open (${data.checkoutOpens})`);
        if (!data.projectKpi) problems.push('project KPI box missing at runtime');
        if (!data.projectTech) problems.push('project tech pills missing at runtime');
        if (!data.projectKpiInModal) problems.push('project KPI box outside #projectModal');
        if (!data.projectTechInModal) problems.push('project tech pills outside #projectModal');
        if (!data.complianceInAbout) problems.push('compliance ribbon missing inside #about');
        if (!data.demoBanner) problems.push('demo sync banner missing at runtime');
        if (!data.voiceStatusInModal) problems.push('voice planner status missing inside #aiVoicePlannerModal');
        if (!data.roiDate) problems.push('ROI PDF date did not populate');
        if (ctx.errors.length) problems.push(`console: ${ctx.errors.slice(0, 3).join(' | ')}`);
        return { url, data, problems };
    } finally {
        ctx.ws.close();
    }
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

const PORT = 9555;
const server = await startServer(PORT);
const profile = mkdtempSync(join(tmpdir(), 'sr-header-runtime-'));
let browser;
let failed = 0;
try {
    browser = await launch(profile);
    const locales = process.env.SR_HEADER_LOCALES?.split(',') || LOCALES.header;
    console.log(`LOCALES header (${locales.length}): ${locales.join(',')}`);
    const results = [];
    for (const locale of locales) {
        const result = await checkWithRetry(`http://127.0.0.1:${PORT}/${locale}/`);
        results.push({ locale, url: result.url, problems: result.problems });
        if (result.problems.length) {
            failed++;
            console.log(`FAIL  ${result.url}`);
            for (const p of result.problems) console.log('        ! ' + p);
        } else {
            console.log(`PASS  ${result.url}  order=${result.data.brand}/${result.data.nav}/${result.data.actions}  rail=${result.data.railRight}  pwa=${result.data.pwaRight}`);
        }
    }
    if (failed) {
        for (const r of results) {
            if (r.problems.length) console.log(`::error::Header audit ${r.locale}: ${r.problems.join(' | ')}`);
        }
    }
} finally {
    if (browser) browser.kill();
    server.close();
}
process.exit(failed ? 1 : 0);
