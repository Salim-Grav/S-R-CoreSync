/**
 * Responsive overflow guard for the locale portals.
 * Checks document/body overflow at desktop widths and a phone width, and
 * reports the widest visible offenders so a layout regression is actionable.
 *
 * Usage: node scripts/check_responsive_runtime.mjs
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
        const ok = await new Promise((r) => {
            const s = net.createServer();
            s.once('error', () => r(false));
            s.listen(p, '127.0.0.1', () => s.close(() => r(true)));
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

// CLI:  node check_responsive_runtime.mjs [--locales a,b,c] [--widths 1366,390] [--full]
//   --locales  comma-separated locale list (default: all runtime_locales.json responsive set)
//   --widths   comma-separated viewport widths (default: 1366/1920/2560/390)
//   --full     force the full 28-locale x 4-width matrix (overrides --locales/--widths)
// Env overrides still work: SR_RESPONSIVE_LOCALES, SR_WIDTHS.
function parseArgs(argv) {
    const out = { locales: null, widths: null, full: false, help: false };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--full') out.full = true;
        else if (a === '--help' || a === '-h') out.help = true;
        else if (a === '--locales') out.locales = argv[++i];
        else if (a === '--widths') out.widths = argv[++i];
        else if (a.startsWith('--locales=')) out.locales = a.slice(11);
        else if (a.startsWith('--widths=')) out.widths = a.slice(9);
    }
    return out;
}
const ARGV = parseArgs(process.argv.slice(2));

if (ARGV.help) {
    console.log(`Usage: node check_responsive_runtime.mjs [--locales a,b,c] [--widths 1366,390] [--full]
  --locales  comma-separated locale list (default: all responsive locales in runtime_locales.json)
  --widths   comma-separated viewport widths (default: 1366/1920/2560/390)
  --full     force the full 28-locale x 4-width matrix
  -h, --help show this help
Env: SR_RESPONSIVE_LOCALES, SR_WIDTHS, SR_SITE_DIR`);
    process.exit(0);
}

const WIDTHS = (ARGV.widths ? ARGV.widths.split(',').map(Number).filter(Number.isFinite)
        : (process.env.SR_WIDTHS?.split(',').map(Number).filter(Number.isFinite)))
    || [1366, 1920, 2560, 390];
const MEASURE = `(() => {
    const vw = window.innerWidth;
    const doc = document.documentElement;
    const body = document.body;
    const over = [];
    const all = document.querySelectorAll('body *');
    for (const el of all) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        if (r.right > vw + 2 || r.left < -2) {
            const fixed = cs.position === 'fixed' || cs.position === 'sticky';
            if (!fixed) over.push({ tag: el.tagName?.toLowerCase(), id: el.id || '', cls: (el.className?.toString?.().slice(0, 80) || ''), right: Math.round(r.right), left: Math.round(r.left), text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50), parent: el.parentElement?.className?.toString?.().slice(0, 60) || '' });
        }
        if (over.length >= 8) break;
    }
    return {
        vw,
        docScroll: doc.scrollWidth,
        bodyScroll: body.scrollWidth,
        overflowX: doc.scrollWidth > vw + 1 || body.scrollWidth > vw + 1,
        over: over.slice(0, 8),
    };
})()`;

const DOCK_OVERLAP = `(() => {
        const dock = document.getElementById('srQuickDockContainer');
        const card = document.querySelector('.founder-editorial-card');
        if (!dock || !card) return { ok: false, why: 'dock or founders card missing' };
        const dr = dock.getBoundingClientRect();
        const cr = card.getBoundingClientRect();
        const ox = Math.max(0, Math.min(dr.right, cr.right) - Math.max(dr.left, cr.left));
        const oy = Math.max(0, Math.min(dr.bottom, cr.bottom) - Math.max(dr.top, cr.top));
        return { ok: true, overlap: ox * oy, dock: { x: Math.round(dr.x), y: Math.round(dr.y), w: Math.round(dr.width), h: Math.round(dr.height) }, card: { x: Math.round(cr.x), y: Math.round(cr.y), w: Math.round(cr.width), h: Math.round(cr.height) } };
    })()`;

async function check(url) {
    const ctx = await openPage(url);
    try {
        const problems = [];
        const seen = new Set();
        for (const width of WIDTHS) {
            await ctx.send('Emulation.setDeviceMetricsOverride', { width, height: width === 390 ? 844 : 1080, deviceScaleFactor: 1, mobile: width === 390 });
            await sleep(1200);
            await evalJs(ctx.send, 'window.scrollTo(0, 0)');
            await sleep(250);
            const m = await evalJs(ctx.send, MEASURE);
            const key = `${width}:${m.overflowX ? m.docScroll : 0}`;
            if (m.overflowX && !seen.has(key)) {
                seen.add(key);
                problems.push(`${width}px overflow doc=${m.docScroll} body=${m.bodyScroll} ${JSON.stringify(m.over.slice(0, 3))}`);
            }
            if (width > 900) {
                            await evalJs(ctx.send, 'document.fonts ? document.fonts.ready.then(() => true) : true');
                            await sleep(300);
                            await evalJs(ctx.send, `window.scrollTo(0, document.getElementById('founders-showcase')?.offsetTop || 0)`);
                            await sleep(2200);
                            const d = await evalJs(ctx.send, DOCK_OVERLAP);
                            if (d.ok && d.overlap > 0) problems.push(`${width}px dock/founder overlap=${Math.round(d.overlap)} dock=${JSON.stringify(d.dock)} card=${JSON.stringify(d.card)}`);
                            await evalJs(ctx.send, 'window.scrollTo(0, 0)');
                        }
                    }
        if (ctx.errors.length) problems.push(`console: ${ctx.errors.slice(0, 2).join(' | ')}`);
        return { url, problems };
    } finally { ctx.ws.close(); }
}

const PORT = await freePort(9557);
const server = await startServer(PORT);
const profile = mkdtempSync(join(tmpdir(), 'sr-responsive-'));
let browser; let failed = 0;
try {
    browser = await launch(profile);
    const locales = ARGV.full
            ? LOCALES.responsive
            : (ARGV.locales ? ARGV.locales.split(',') : (process.env.SR_RESPONSIVE_LOCALES?.split(',') || LOCALES.responsive));
        const all = ARGV.full || (!ARGV.locales && !process.env.SR_RESPONSIVE_LOCALES);
        if (all) console.log(`LOCALES responsive (${locales.length}): ${locales.join(',')}`);
        for (const locale of locales) {
            const result = await check(`http://127.0.0.1:${PORT}/${locale}/`);
            if (result.problems.length) {
                failed++; console.log(`FAIL  ${result.url}`);
                for (const p of result.problems) console.log('        ! ' + p);
            } else {
                console.log(`PASS  ${result.url}  widths=${WIDTHS.join('/')}`);
            }
        }
} finally {
    if (browser) browser.kill(); server.close();
}
process.exit(failed ? 1 : 0);
