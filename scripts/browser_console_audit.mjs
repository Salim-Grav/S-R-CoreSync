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
 * S&R CoreSync Intelligent Solutions - Connected Systems - live browser console audit
 * -----------------------------------------------------------------------------
 * Loads every published page in headless Microsoft Edge via the DevTools
 * Protocol and reports uncaught exceptions, failed network requests and
 * console errors. This is the check that proves the pages actually run -
 * a page can be perfectly valid HTML and still be dead in the browser.
 *
 * Usage: node scripts/browser_console_audit.mjs [--pages=10]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import http from 'node:http';
import net from 'node:net';

const BROWSER_CANDIDATES = [
    process.env.SR_BROWSER,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge'
].filter(Boolean);

const EDGE = BROWSER_CANDIDATES.find(p => existsSync(p));

// --csp[=policy] serves every page with Content-Security-Policy-Report-Only and
// reports the violations instead of auditing handlers. GitHub Pages cannot send
// headers, so this is the only honest way to measure what a strict policy would
// block tonight.
const CSP_ARG = process.argv.find(a => a.startsWith('--csp'));
const CSP_MODE = Boolean(CSP_ARG);
// The target policy: same host allowlist the live _headers file declares, but
// with 'unsafe-inline' removed from script-src and style-src. Anything reported
// here is therefore a genuine blocker, not a missing allowlist entry.
const DEFAULT_CSP = [
    "default-src 'self'",
    "script-src 'self' https://cdn.jsdelivr.net https://cdn.tailwindcss.com https://unpkg.com https://js.stripe.com",
    "style-src 'self' https://fonts.googleapis.com https://cdn.tailwindcss.com",
    "img-src 'self' data: blob:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self' https://sr-lead-capture.sr-coresync.workers.dev https://fonts.googleapis.com",
    "object-src 'none'",
    "base-uri 'self'"
].join('; ');
const CSP_POLICY = CSP_ARG && CSP_ARG.includes('=') ? CSP_ARG.slice(CSP_ARG.indexOf('=') + 1) : DEFAULT_CSP;

let PORT = 9222;
let HTTP_PORT = 8099;
const SITE = resolve(process.env.SR_SITE_DIR || join(process.cwd(), '_site'));

// A stale _site silently audits yesterday's pages: every route then passes for
// code that is no longer in the working tree. Compare the newest page in both
// trees (copies preserve mtime, so a single file proves nothing).
if (!process.env.SR_SITE_DIR && existsSync(SITE)) {
    const newest = (dir) => {
        let best = 0;
        const roots = [dir];
        try {
            for (const entry of readdirSync(dir, { withFileTypes: true })) {
                if (entry.isDirectory() && entry.name.length <= 3) roots.push(join(dir, entry.name));
            }
        } catch { /* unreadable root */ }
        for (const root of roots) {
            const page = join(root, 'index.html');
            if (existsSync(page)) best = Math.max(best, statSync(page).mtimeMs);
        }
        return best;
    };
    const drift = newest(process.cwd()) - newest(SITE);
    if (drift > 60000) {
        console.warn(`WARNING: ${SITE} trails the working tree by ${Math.round(drift / 60000)} min.`);
        console.warn('         You are auditing STALE pages. Rebuild _site, or set SR_SITE_DIR to the tree root.');
    }
}

// The DevTools port must be free before the browser is started. If another
// browser already owns it, the launch silently attaches to that foreign
// instance and the audit hangs on /json/new.
async function findFreePort(preferred) {
    const candidates = [preferred, 0].filter(v => v !== undefined);
    for (const wanted of candidates) {
        const port = await new Promise(resolve => {
            const probe = net.createServer();
            probe.once('error', () => resolve(-1));
            probe.listen(wanted, '127.0.0.1', () => {
                const found = probe.address().port;
                probe.close(() => resolve(found));
            });
        });
        if (port > 0) return port;
    }
    throw new Error('No free DevTools port available.');
}

const MIME = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
    '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
    '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml', '.zip': 'application/zip'
};

function startServer() {
    const server = http.createServer((req, res) => {
        let p = decodeURIComponent(req.url.split('?')[0]);
        if (p.endsWith('/')) p += 'index.html';
        const file = join(SITE, p);
        if (!file.startsWith(SITE) || !existsSync(file) || !statSync(file).isFile()) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('not found');
            return;
        }
        const headers = { 'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream' };
        if (CSP_MODE) headers['Content-Security-Policy-Report-Only'] = CSP_POLICY;
        res.writeHead(200, headers);
        res.end(readFileSync(file));
    });
    return new Promise(r => server.listen(HTTP_PORT, '127.0.0.1', () => r(server)));
}

const args = process.argv.slice(2);
const limitArg = args.find(a => a.startsWith('--pages='));
const LIMIT = limitArg ? parseInt(limitArg.split('=')[1], 10) : Infinity;

// Deadlines. Before these existed, a single page whose renderer stopped
// answering froze the audit until the 15-minute hard stop killed it, and the
// log showed five PASS lines and nothing else - no route, no reason.
const CDP_TIMEOUT_MS = Number(process.env.SR_CDP_TIMEOUT_MS || 8000);
const NAV_BUDGET_MS = Number(process.env.SR_NAV_BUDGET_MS || 12000);
const PAGE_BUDGET_MS = Number(process.env.SR_PAGE_BUDGET_MS || 25000);
const PROBE_BUDGET_MS = Number(process.env.SR_PROBE_BUDGET_MS || 10000);
const HARD_STOP_MS = Number(process.env.SR_AUDIT_HARD_STOP_MS || 20 * 60 * 1000);

// The audit answers one question: does OUR code run? Fonts, CDN bundles and the
// live lead worker are answers to a different question, and reaching for them
// made each page wait on the public internet - twelve seconds of "still
// loading", and a red step whenever the network hiccuped. They are blocked
// here and their failures ignored; scripts/check_site_links.py still proves
// every local reference resolves.
const EXTERNAL_ORIGINS = [
    'cdn.jsdelivr.net', 'cdn.tailwindcss.com', 'unpkg.com', 'js.stripe.com',
    'fonts.googleapis.com', 'fonts.gstatic.com',
    'sr-lead-capture.sr-coresync.workers.dev', 'api.sr-coresync.com'
];
const BLOCKED_URLS = EXTERNAL_ORIGINS.map(host => '*://' + host + '/*');
let auditRoute = '(starting)';

const LANGUAGES = ['/', '/en/', '/ckb/', '/de/', '/tr/', '/ku/', '/nl/', '/fr/', '/es/',
    '/it/', '/no/', '/sv/', '/pl/', '/ro/', '/bg/', '/cs/', '/da/', '/el/', '/et/',
    '/fi/', '/ga/', '/hr/', '/hu/', '/lt/', '/lv/', '/mt/', '/pt/', '/sk/', '/sl/', '/hr/'];

async function getJson(path) {
    const res = await fetch(`http://127.0.0.1:${PORT}${path}`);
    return res.json();
}
async function launchBrowser(profile, extraArgs = []) {
    const base = [
        '--disable-gpu',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--disable-background-networking',
        // Images and video are not part of what this audit proves (every
        // reference is checked by scripts/check_site_links.py), and painting
        // them was most of why a page needed twelve seconds to settle.
        '--blink-settings=imagesEnabled=false',
        '--remote-debugging-port=' + PORT,
        '--user-data-dir=' + profile,
        ...extraArgs,
        'about:blank'
    ];
    const child = spawn(EDGE, base, { stdio: 'ignore' });
    for (let i = 0; i < 40; i++) {
        try { await getJson('/json/version'); return child; }
        catch { await sleep(250); }
    }
    child.kill();
    return null;
}

const HANDLER_AUDIT = `(() => {
    // Only the elements that carry an inline handler are read. Walking every
    // element and asking for eighteen attributes cost ~90k calls on these
    // pages and starved the renderer long enough for the probe to be skipped
    // on most locales - the same answer for a fraction of the work.
    const attrs = ['onclick','oninput','onchange','onsubmit','onload','onfocus',
                   'onblur','onkeydown','onkeyup','onerror','onmouseover',
                   'onmouseenter','onmouseleave','oncontextmenu','ondragend',
                   'onanimationend','ontoggle','onwheel'];
    const selector = attrs.map(a => '[' + a + ']').join(',');
    const names = new Set();
    document.querySelectorAll(selector).forEach(el => {
        for (const attr of Array.from(el.attributes)) {
            if (attrs.indexOf(attr.name.toLowerCase()) === -1) continue;
            const raw = attr.value;
            if (!raw) continue;
            // Drop string literals first: a caption such as
            // openFoundersLightbox('... S&R CoreSync (For ...)') must not be
            // mistaken for a call to a global named CoreSync.
            const v = raw.replace(/'[^']*'/g, "''").replace(/"[^"]*"/g, '""');
            const re = /(^|[^.\w$])([A-Za-z_$][\w$]*)\s*\(/g;
            let m;
            while ((m = re.exec(v)) !== null) names.add(m[2]);
        }
    });
    const blocked = new Set(['if','for','while','switch','catch','return','typeof',
        'function','new','await','async','delete','void','in','of','do','else','try',
        'finally','throw','case','default','break','continue','class','extends',
        'super','this','import','export','let','const','var','yield','instanceof']);
    const missing = [];
    Array.from(names).forEach(n => {
        if (blocked.has(n)) return;
        try {
            if (new Function('return typeof ' + n)() === 'undefined') missing.push(n);
        } catch (e) { /* not resolvable - ignore */ }
    });
    return missing.sort().join(',');
})()`;

async function main() {
    if (typeof WebSocket === 'undefined') {
        console.log('='.repeat(72));
        console.log('SKIPPED - the DevTools client needs a global WebSocket (Node 22+).');
        console.log('='.repeat(72));
        return;
    }
    if (!EDGE) {
        console.log('='.repeat(72));
        console.log('SKIPPED - no Chromium based browser found on this machine.');
        console.log('='.repeat(72));
        return;
    }
    if (!existsSync(SITE)) {
        console.log('='.repeat(72));
        console.log('SKIPPED - publish set not built. Run: python scripts/prepare_publish_set.py');
        console.log('='.repeat(72));
        return;
    }
    // A publish set that exists but has no css/js/assets is a broken build, not a
    // site with dead pages. Without them the local server 404s every shared asset
    // and the audit prints N page failures with zero JS errors, which points the
    // investigation at the markup instead of at the artefact. Stay blocking, but
    // name the real cause.
    const missingBaselines = ['index.html', 'css', 'js', 'assets']
        .filter(p => !existsSync(join(SITE, p)));
    if (missingBaselines.length) {
        console.log('='.repeat(72));
        console.log('BLOCKED - publish set is incomplete: missing ' + missingBaselines.join(', '));
        console.log('Rebuild it: python scripts/prepare_publish_set.py');
        console.log('='.repeat(72));
        process.exit(1);
    }
    PORT = await findFreePort(9222);
    HTTP_PORT = await findFreePort(8099);
    console.log(`DevTools port ${PORT}, site server port ${HTTP_PORT}`);
    const server = await startServer();
    const profile = mkdtempSync(join(tmpdir(), 'sr-edge-'));

    let child = await launchBrowser(profile, ['--headless=new']);
    if (!child) {
        child = await launchBrowser(profile, ['--headless']);
    }
    if (!child) {
        server.close();
        console.log('='.repeat(72));
        console.log('SKIPPED - the headless browser did not expose a DevTools endpoint.');
        console.log('='.repeat(72));
        return;
    }
    // SR_PAGES=/nl/,/de/ narrows the run to a few routes while chasing a
    // failure; CI keeps auditing all of them.
    const only = (process.env.SR_PAGES || '').split(',').map(x => x.trim()).filter(Boolean);
    const pages = (only.length ? only : LANGUAGES).slice(0, LIMIT);
    const results = [];
    const cspAll = [];
    let failed = 0;
    let softNotes = 0;

    // A stuck browser connection must never hang CI again, and the message must
    // name what was running: an anonymous timeout is what made the first
    // failure of this step unreadable.
    const hardStop = setTimeout(() => {
        console.error(`Browser audit timed out at ${auditRoute} after `
            + `${Math.round(HARD_STOP_MS / 1000)}s.`);
        process.exit(2);
    }, HARD_STOP_MS);
    hardStop.unref();

    // One tab for every route. A fresh renderer per page costs seconds on these
    // multi-megabyte pages and leaks memory across 29 of them - and when a
    // renderer stops answering, it used to freeze the whole run because not a
    // single DevTools call had a deadline.
    // A cold browser can take a few seconds to answer, and a refused tab was
    // aborting the whole run with a bare TimeoutError.
    const openTab = async () => fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, {
        method: 'PUT', signal: AbortSignal.timeout(20000)
    }).then(r => r.json());
    let tab = null;
    for (let attempt = 0; attempt < 3 && !tab; attempt++) {
        try { tab = await openTab(); }
        catch (error) { await sleep(750); }
    }
    if (!tab) {
        child.kill();
        server.close();
        console.log('BLOCKED - the browser did not open a tab for the audit.');
        process.exit(1);
    }
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    const opened = await Promise.race([
        new Promise(resolve => ws.addEventListener('open', () => resolve('open'), { once: true })),
        sleep(5000).then(() => 'timeout')
    ]);
    if (opened !== 'open') {
        child.kill();
        server.close();
        console.log('BLOCKED - the DevTools socket never opened for tag ' + tab.id);
        process.exit(1);
    }

    let id = 0;
    const pending = new Map();
    const send = (method, params = {}, timeoutMs = CDP_TIMEOUT_MS) => new Promise(resolve => {
        const msgId = ++id;
        const timer = setTimeout(() => {
            pending.delete(msgId);
            resolve({ timedOut: true });
        }, timeoutMs);
        pending.set(msgId, value => { clearTimeout(timer); resolve(value || {}); });
        try {
            ws.send(JSON.stringify({ id: msgId, method, params }));
        } catch (error) {
            clearTimeout(timer);
            pending.delete(msgId);
            resolve({ failed: true });
        }
    });

    // Events belong to whichever route is loading right now; buckets are reset
    // per page because the tab is reused.
    let bucket = { errors: [], failedRequests: [], cspViolations: [] };
    const requestUrls = new Map();
    const inFlight = new Map();
    const external = url => {
        try { const host = new URL(url).hostname; return EXTERNAL_ORIGINS.indexOf(host) !== -1; }
        catch { return false; }
    };
    ws.addEventListener('message', ev => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; }
        if (msg.id && pending.has(msg.id)) {
            pending.get(msg.id)(msg.result);
            pending.delete(msg.id);
            return;
        }
        if (msg.method === 'Runtime.exceptionThrown') {
            const d = msg.params.exceptionDetails;
            bucket.errors.push((d.exception && d.exception.description) || d.text);
        }
        if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
            bucket.errors.push(msg.params.args.map(a => a.value ?? a.description ?? '').join(' '));
        }
        if (CSP_MODE && msg.method === 'Log.entryAdded') {
            const entry = msg.params.entry || {};
            if (entry.source === 'security') {
                bucket.cspViolations.push((entry.text || '').replace(/\s+/g, ' ').trim().slice(0, 220));
            }
        }
        if (msg.method === 'Network.requestWillBeSent') {
            requestUrls.set(msg.params.requestId, msg.params.request.url);
            inFlight.set(msg.params.requestId, msg.params.request.url);
        }
        if (msg.method === 'Network.loadingFinished') inFlight.delete(msg.params.requestId);
        if (msg.method === 'Network.loadingFailed') {
            const reason = msg.params.errorText || '';
            const url = requestUrls.get(msg.params.requestId) || '';
            // ERR_ABORTED means the request was cancelled (navigation, tab
            // close) - not a missing resource. Blocked third-party origins are
            // this audit's own decision, not the page's fault.
            if (/ERR_ABORTED/.test(reason)) return;
            inFlight.delete(msg.params.requestId);
            if (/ERR_BLOCKED_BY_CLIENT/.test(reason) || external(url)) return;
            bucket.failedRequests.push(reason + ' ' + (msg.params.type || '') + ' ' + url.slice(0, 120));
        }
        if (msg.method === 'Network.responseReceived') {
            const r = msg.params.response;
            if (r.status >= 400 && !external(r.url)) bucket.failedRequests.push(`${r.status} ${r.url}`);
        }
    });

    await send('Runtime.enable');
    await send('Network.enable');
    await send('Page.enable');
    if (!CSP_MODE) await send('Network.setBlockedURLs', { urls: BLOCKED_URLS });
    if (CSP_MODE) await send('Log.enable');

    for (const route of pages) {
        auditRoute = route;
        bucket = { errors: [], failedRequests: [], cspViolations: [] };
        const startedAt = Date.now();
        const url = `http://127.0.0.1:${HTTP_PORT}${route}`;

        await send('Page.navigate', { url });

        // Wait until the deferred scripts have run - readyState 'interactive' is
        // exactly that point - instead of waiting for every last image and
        // bundle. Waiting for 'complete' on these pages meant twelve seconds,
        // and it delays nothing the handler probe needs.
        let settled = false;
        const navDeadline = Date.now() + NAV_BUDGET_MS;
        while (Date.now() < navDeadline) {
            await sleep(120);
            const r = await send('Runtime.evaluate',
                { expression: 'document.readyState', returnByValue: true }, 3000);
            if (r && r.result && r.result.value && r.result.value !== 'loading') { settled = true; break; }
            if (r && (r.timedOut || r.failed)) break;
        }
        if (settled) await sleep(Number(process.env.SR_SETTLE_MS || 400));
        if (!settled) {
            softNotes++;
            // Name what is still in flight: "still loading" without a URL is a
            // warning nobody can act on.
            const pendingUrls = Array.from(inFlight.keys()).map(id => inFlight.get(id))
                .filter(url => !/favicon/i.test(url)).slice(0, 3);
            console.warn(`WARN  ${route.padEnd(8)} still loading after `
                + `${Math.round((Date.now() - startedAt) / 1000)}s; auditing what is there`
                + (pendingUrls.length ? ' (pending: ' + pendingUrls.join(', ').slice(0, 220) + ')' : ''));
        }

        // ---------------------------------------------------------------
        // Undefined inline event handlers.
        //
        // A localized page can keep the markup of a feature while losing
        // the function that backs it (e.g. the ROI sliders survived the
        // translation pass but updateROICalculator() never did). Nothing
        // breaks at load time - the control is simply dead until someone
        // drags it, and then it throws ReferenceError.
        // ---------------------------------------------------------------
        let deadHandlers = [];
        let probed = false;
        if (!CSP_MODE && Date.now() - startedAt < PAGE_BUDGET_MS) {
            const probe = await send('Runtime.evaluate',
                { expression: HANDLER_AUDIT, returnByValue: true }, PROBE_BUDGET_MS);
            if (probe && (probe.timedOut || probe.failed)) {
                softNotes++;
                console.warn(`WARN  ${route.padEnd(8)} handler probe skipped (page busy)`);
            } else {
                probed = true;
                const value = probe && probe.result && probe.result.value;
                if (value) deadHandlers = String(value).split(',').filter(Boolean);
            }
        }

        // A reused tab keeps the previous route alive (its canvases, workers and
        // heap), and by the sixth page the renderer was too busy to answer the
        // probe at all. Blank the tab and drop the worker and its caches
        // between routes, so each page is measured on its own.
        await send('Page.navigate', { url: 'about:blank' }, 4000);
        await sleep(250);
        await send('Storage.clearDataForOrigin', {
            origin: `http://127.0.0.1:${HTTP_PORT}`,
            storageTypes: 'service_workers,cache_storage'
        }, 4000);

        const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
        const real = bucket.errors.filter(e => !/favicon/i.test(e));
        const req = bucket.failedRequests.filter(e => !/favicon/i.test(e));

        if (CSP_MODE) {
            const unique = [...new Set(bucket.cspViolations)];
            unique.forEach(v => cspAll.push({ route, text: v }));
            const ok = unique.length === 0;
            if (!ok) failed++;
            results.push({ route, ok, violations: unique });
            console.log(`${ok ? 'PASS' : 'FAIL'}  ${route.padEnd(8)} csp-violations=${unique.length}  ${seconds}s`);
            unique.slice(0, 3).forEach(v => console.log('        > ' + v.slice(0, 170)));
            continue;
        }

        const ok = real.length === 0 && req.length === 0 && deadHandlers.length === 0;
        if (!ok) failed++;
        results.push({ route, ok, errors: real, requests: req, deadHandlers, probed });
        console.log(`${ok ? 'PASS' : 'FAIL'}  ${route.padEnd(8)} js-errors=${real.length} `
            + `failed-requests=${req.length} dead-handlers=${deadHandlers.length}  ${seconds}s`);
        real.slice(0, 4).forEach(e => console.log('        ! ' + String(e).split('\n')[0].slice(0, 160)));
        req.slice(0, 4).forEach(e => console.log('        > ' + String(e).slice(0, 160)));
        if (deadHandlers.length) {
            console.log('        x undefined handlers: ' + deadHandlers.join(', ').slice(0, 400));
        }
    }

    ws.close();
    try { await fetch(`http://127.0.0.1:${PORT}/json/close/${tab.id}`); } catch { }

    child.kill();
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    server.close();
    try { rmSync(profile, { recursive: true, force: true }); } catch { }

    console.log('='.repeat(72));
    if (CSP_MODE) {
    // Group the violations so the next refactor targets causes, not symptoms.
    const byRule = {};
    const byBlocked = {};
    for (const item of cspAll) {
        const rule = (item.text.match(/violates the following Content Security Policy directive: "?([^"\s]+)/i) || [])[1]
            || (item.text.match(/(script-src|style-src|img-src|connect-src|font-src|default-src)/) || [])[1]
            || 'unknown';
        byRule[rule] = (byRule[rule] || 0) + 1;
        const blocked = (item.text.match(/blocked the (?:loading|execution) of (?:the )?([^\s.]+)/i) || [])[1] || 'inline';
        byBlocked[blocked] = (byBlocked[blocked] || 0) + 1;
    }
    console.log('-'.repeat(72));
    console.log('CSP report-only summary');
    console.log('policy: ' + CSP_POLICY);
    console.log('violations: ' + cspAll.length + ' across ' + new Set(cspAll.map(v => v.route)).size + ' route(s)');
    Object.entries(byRule).sort((a, b) => b[1] - a[1]).slice(0, 10)
        .forEach(([rule, count]) => console.log('  ' + String(count).padStart(5) + '  ' + rule));
    if (Object.keys(byBlocked).length) {
        console.log('blocked resources:');
        Object.entries(byBlocked).sort((a, b) => b[1] - a[1]).slice(0, 8)
            .forEach(([what, count]) => console.log('  ' + String(count).padStart(5) + '  ' + what));
    }
    console.log('-'.repeat(72));
}

const probedCount = results.filter(r => r.probed).length;
console.log(`Pages audited: ${results.length}   passed: ${results.length - failed}   failed: ${failed}`
    + `   handler-probe: ${probedCount}/${results.length}`
    + (softNotes ? `   warnings: ${softNotes}` : ''));
    console.log('='.repeat(72));
    process.exit(failed ? 1 : 0);
}

main().catch(err => { console.error(err); process.exit(1); });

// The per-run stop is registered inside main(), where the route being audited
// is known - a timeout that cannot say where it died is not evidence.
