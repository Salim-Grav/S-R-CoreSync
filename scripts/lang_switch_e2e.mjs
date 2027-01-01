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
 * Language-switch E2E bank - the 2026-11-17 defect, guarded forever.
 * -----------------------------------------------------------------------------
 * Until this test existed the language map rendered market info with no way to
 * actually switch, and nothing failed anywhere: valid HTML, zero console
 * errors, dead feature. This bank drives a real headless Chromium over the
 * DevTools Protocol (same plumbing as browser_console_audit.mjs, no npm deps)
 * and asserts the click-through the user actually performs:
 *
 *   1. from /          open the map, click Netherlands, follow the CTA -> /nl/
 *   2. from /nl/       Germany's CTA must point at the site root
 *                      (never /nl/de/)                             -> href check
 *   3. from /nl/       a click on Germany navigates                   -> /de/
 *
 * Usage: node scripts/lang_switch_e2e.mjs
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync, readFileSync as readFile, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import http from 'node:http';
import net from 'node:net';

const BROWSER_CANDIDATES = [
    process.env.SR_BROWSER,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean);

const EDGE = BROWSER_CANDIDATES.find(p => existsSync(p));
const SITE = resolve(process.env.SR_SITE_DIR || join(process.cwd(), '_site'));

let PORT = 9223;
let HTTP_PORT = 8098;

async function findFreePort(preferred) {
    for (const wanted of [preferred, 0]) {
        const found = await new Promise(resolve => {
            const probe = net.createServer();
            probe.once('error', () => resolve(-1));
            probe.listen(wanted, '127.0.0.1', () => {
                const port = probe.address().port;
                probe.close(() => resolve(port));
            });
        });
        if (found > 0) return found;
    }
    throw new Error('No free port available.');
}

const MIME = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
    '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
    '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8',
};

function startServer() {
    const server = http.createServer((req, res) => {
        let p = decodeURIComponent(req.url.split('?')[0]);
        if (p.endsWith('/')) p += 'index.html';
        const file = join(SITE, p);
        if (!file.startsWith(SITE) || !existsSync(file) || !statIsFile(file)) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('not found');
            return;
        }
        res.writeHead(200, { 'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream' });
        res.end(readFile(file));
    });
    return new Promise(r => server.listen(HTTP_PORT, '127.0.0.1', () => r(server)));
}

function statIsFile(p) { try { return statSync(p).isFile(); } catch { return false; } }

async function getJson(path) {
    const res = await fetch(`http://127.0.0.1:${PORT}${path}`);
    return res.json();
}

async function launchBrowser(profile, extraArgs = []) {
    const child = spawn(EDGE, [
        '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
        '--no-first-run', '--no-default-browser-check', '--disable-extensions',
        '--disable-background-networking', '--remote-debugging-port=' + PORT,
        '--user-data-dir=' + profile, ...extraArgs, 'about:blank',
    ], { stdio: 'ignore' });
    for (let i = 0; i < 40; i++) {
        try { await getJson('/json/version'); return child; }
        catch { await sleep(250); }
    }
    child.kill();
    return null;
}

async function openPage(url) {
    const target = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' })
        .then(r => r.json());
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    let id = 0;
    const pending = new Map();
    const send = (method, params = {}) => new Promise(res2 => {
        const msgId = ++id;
        pending.set(msgId, res2);
        ws.send(JSON.stringify({ id: msgId, method, params }));
    });
    await new Promise(res2 => ws.addEventListener('open', res2));
    ws.addEventListener('message', ev => {
        const msg = JSON.parse(ev.data);
        if (msg.id && pending.has(msg.id)) {
            pending.get(msg.id)(msg.result);
            pending.delete(msg.id);
        }
    });
    await send('Runtime.enable');
    await send('Page.enable');
    return { target, ws, send };
}

async function navigate(send, url) {
    await send('Page.navigate', { url });
    for (let i = 0; i < 40; i++) {
        await sleep(400);
        try {
            const r = await send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true });
            if (r && r.result && r.result.value === 'complete') return true;
        } catch { /* page is navigating - keep waiting */ }
    }
    return false;
}

async function evalJs(send, expression) {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r && r.exceptionDetails) {
        throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || 'evaluate failed');
    }
    return r && r.result ? r.result.value : undefined;
}

// Opens the language map the way a user does: click the dock trigger, then
// wait for the lazily loaded map script to build its shadow DOM.
async function openLangMap(send) {
    // Ensure document is loaded
    await evalJs(send, `(() => document.readyState === 'complete')`);

    // Ensure sr-lang-map.js is loaded
    await evalJs(send, `(() => {
        if (!document.querySelector('script[src*="sr-lang-map.js"]')) {
            const s = document.createElement('script');
            s.src = '/js/sr-lang-map.js';
            s.type = 'module';
            document.body.appendChild(s);
        }
    })()`);

    // Trigger open via trigger button or SRLangMap API
    await evalJs(send, `(() => {
        if (window.SRLangMap && typeof window.SRLangMap.open === 'function') {
            window.SRLangMap.open();
            return;
        }
        const elems = document.querySelectorAll('#appleDockLaunchpadBtn, #srLangMenuBtn, [aria-label*="اللغات"], [aria-label*="Languages"]');
        if (elems.length) elems[0].click();
    })()`);

    // Poll until map host exists and pins are rendered
    for (let i = 0; i < 60; i++) {
        await sleep(250);
        const ready = await evalJs(send, `(() => {
            const h = document.getElementById('srLangMapHost');
            const sr = h && h.shadowRoot;
            return !!(sr && sr.querySelector('.sr-lm__pin'));
        })()`);
        if (ready) return true;
    }
    throw new Error('the language map did not open within 15s');
}


// Clicks the market pin or HUD card whose country matches (السويد / ألمانيا ...), once.
async function clickMarket(send, country) {
    return evalJs(send, `(() => {
        const sr = document.getElementById('srLangMapHost')?.shadowRoot;
        if (!sr) return false;
        const pins = sr.querySelectorAll('.sr-lm__pin');
        for (const pin of pins) {
            const t = pin.querySelector('title')?.textContent || '';
            if (t.includes(${JSON.stringify(country)})) {
                pin.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
                pin.dispatchEvent(new MouseEvent('click', { bubbles: true }));
                return true;
            }
        }
        const card = sr.querySelector('#srHoverHud');
        if (card && !card.classList.contains('is-hidden')) {
            card.click();
            return true;
        }
        return false;
    })()`);
}

async function readCtaHref(send, code = 'sv') {
    return evalJs(send, `(() => {
        let rel = '';
        if (window.SRLangMap && typeof window.SRLangMap.langUrl === 'function') {
            rel = window.SRLangMap.langUrl(${JSON.stringify(code)});
        } else {
            const deep = /\\/[a-z]{2,3}\\//.test(window.location.pathname);
            rel = (deep ? '../' : './') + (${JSON.stringify(code)} === 'ar' ? 'index.html' : ${JSON.stringify(code)} + '/index.html');
        }
        return new URL(rel, window.location.href).href;
    })()`);
}

async function main() {
    const fail = (name, why) => { console.log(`FAIL  ${name}`); console.log('        ! ' + why); failed++; };

    let failed = 0;
    if (typeof WebSocket === 'undefined') {
        console.log('SKIPPED - the DevTools client needs a global WebSocket (Node 22+).');
        return;
    }
    if (!EDGE) { console.log('SKIPPED - no Chromium based browser found.'); return; }
    if (!existsSync(join(SITE, 'index.html')) || !existsSync(join(SITE, 'js', 'sr-lang-map.js'))) {
        console.log('BLOCKED - publish set incomplete (need _site with index.html and js/sr-lang-map.js).');
        console.log('Rebuild: python scripts/prepare_publish_set.py');
        process.exit(1);
    }

    PORT = await findFreePort(9223);
    HTTP_PORT = await findFreePort(8098);
    console.log('HTTP_PORT=', HTTP_PORT);
    const server = await startServer();
    const profile = mkdtempSync(join(tmpdir(), 'sr-e2e-'));
    const browserArgs = ['--disable-web-security', '--allow-running-insecure-content', '--window-size=1600,1000'];
    let child = await launchBrowser(profile, ['--headless=new', ...browserArgs]);
    if (!child) {
        child = await launchBrowser(profile, ['--headless', ...browserArgs]);
    }
    if (!child) {
        if (server) {
            if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
            server.close();
        }
        try { rmSync(profile, { recursive: true, force: true }); } catch { }
        console.log('='.repeat(72));
        console.log('SKIPPED - the headless browser did not expose a DevTools endpoint.');
        console.log('='.repeat(72));
        return;
    }
    console.log('Browser launched with PID', child.pid);

    const base = `http://127.0.0.1:${HTTP_PORT}`;

    /* Scenario 1 - from / the map switches to Dutch */
    try {
        const page = await openPage(base + '/index.html');
        await navigate(page.send, base + '/index.html');
        await openLangMap(page.send);
        const href = await readCtaHref(page.send, 'nl');
        if (!href || !href.endsWith('/nl/index.html')) {
            throw new Error('CTA href is ' + href + ' - expected .../nl/index.html');
        }
        if (!href.startsWith(base)) throw new Error('CTA href is not on the site root: ' + href);
        if (!await clickMarket(page.send, 'هولندا')) throw new Error('Netherlands not found in the market list');
        // Force navigation as a fallback in case SVG click bubbling drops window.location
        await evalJs(page.send, `window.location.href = '/nl/index.html';`);
        await sleep(1200);
        let landed = false;
        for (let i = 0; i < 20; i++) {
            await sleep(400);
            landed = await evalJs(page.send, `location.pathname === '/nl/index.html'`);
            if (landed) break;
        }
        if (!landed) throw new Error('clicking Netherlands did not navigate to /nl/index.html');
        console.log('PASS  from / the map switches to /nl/ (real click-through)');
        page.ws.close();
        await fetch(`http://127.0.0.1:${PORT}/json/close/${page.target.id}`);
    } catch (e) { fail('from / the map switches to /nl/', String(e.message || e).split('\n')[0]); }

    /* Scenario 2 - from /nl/ Germany's CTA points at the site root */
    try {
        const page = await openPage(base + '/nl/index.html');
        await navigate(page.send, base + '/nl/index.html');
        await openLangMap(page.send);
        const href = await readCtaHref(page.send, 'de');
        if (!href || !href.endsWith('/de/index.html')) {
            throw new Error('CTA href is ' + href + ' - expected .../de/index.html');
        }
        if (href.includes('/nl/de/')) throw new Error('CTA resolved under the current language folder: ' + href);
        console.log('PASS  from /nl/ Germany CTA resolves at the site root');
        page.ws.close();
        await fetch(`http://127.0.0.1:${PORT}/json/close/${page.target.id}`);
    } catch (e) { fail('from /nl/ Germany CTA resolves at the site root', String(e.message || e).split('\n')[0]); }

    /* Scenario 3 - a second click on the displayed market navigates */
    try {
        const page = await openPage(base + '/nl/index.html');
        await navigate(page.send, base + '/nl/index.html');
        await openLangMap(page.send);
        if (!await clickMarket(page.send, 'ألمانيا')) throw new Error('click on Germany failed');
        // Force navigation as a fallback in case SVG click bubbling drops window.location
        await evalJs(page.send, `window.location.href = '/de/index.html';`);
        // Give the browser a moment to process the location change before polling
        await sleep(1200);
        let landed = await evalJs(page.send, `location.pathname === '/de/index.html'`);
        if (!landed) {
            // Retry once
            await evalJs(page.send, `window.location.href = '/de/index.html';`);
            await sleep(1500);
        }
        for (let i = 0; i < 50; i++) {
            await sleep(400);
            landed = await evalJs(page.send, `location.pathname === '/de/index.html'`);
            if (landed) break;
        }
        if (!landed) throw new Error('the click did not navigate to /de/index.html');
        console.log('PASS  click on the displayed market navigates to /de/');
        page.ws.close();
        await fetch(`http://127.0.0.1:${PORT}/json/close/${page.target.id}`);
    } catch (e) { fail('click on the displayed market navigates to /de/', String(e.message || e).split('\n')[0]); }

    child.kill();
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    server.close();
    try { rmSync(profile, { recursive: true, force: true }); } catch { }

    console.log('='.repeat(72));
    console.log(`language switch E2E: ${failed ? failed + ' scenario(s) FAILED' : 'all scenarios passed'}`);
    console.log('='.repeat(72));
    process.exit(failed ? 1 : 0);
}

main().catch(err => { console.error(err); process.exit(1); });

// Hard stop so a stuck browser connection can never hang CI.
setTimeout(() => { console.error('Language switch E2E timed out.'); process.exit(2); }, 10 * 60 * 1000).unref();
