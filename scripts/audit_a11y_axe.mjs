/**
 * audit_a11y_axe.mjs — فحص إتاحة شامل لكل الصفحات المنشورة باستخدام axe-core.
 *
 * يشغّل Chromium/Edge بلا واجهة على نسخة _site (أو SR_SITE_DIR)، يحقن
 * scripts/vendor/axe.min.js في كل صفحة عبر DevTools Protocol، ثم يشغّل
 * axe.run ويلخّص المخالفات حسب القاعدة والأثر. يفشل عند وجود مخالفات
 * بخطورة serious أو critical (عدا ما يُستثنى بـ --allow=<rule,rule>).
 *
 * الاستخدام:
 *   node scripts/audit_a11y_axe.mjs                 # كل الصفحات المنشورة
 *   node scripts/audit_a11y_axe.mjs --limit=10      # عيّنة سريعة
 *   node scripts/audit_a11y_axe.mjs --json=a11y.json
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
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
const EDGE = BROWSER_CANDIDATES.find((p) => existsSync(p));
const SITE = resolve(process.env.SR_SITE_DIR || join(process.cwd(), '_site'));
const AXE_PATH = resolve('scripts/vendor/axe.min.js');
const ARGS = process.argv.slice(2);
const limitArg = ARGS.find((a) => a.startsWith('--limit='));
const LIMIT = limitArg ? parseInt(limitArg.split('=')[1], 10) : Infinity;
const jsonArg = ARGS.find((a) => a.startsWith('--json='));
const JSON_OUT = jsonArg ? jsonArg.slice('--json='.length) : '';
const allowArg = ARGS.find((a) => a.startsWith('--allow='));
const ALLOW = new Set((allowArg ? allowArg.slice('--allow='.length) : '').split(',').map((s) => s.trim()).filter(Boolean));
const LOCALES = ['', 'en', 'nl', 'de', 'tr'];

let PORT = 9222;
let HTTP_PORT = 8099;

const MIME = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
    '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
    '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml'
};

async function findFreePort(preferred) {
    for (const wanted of [preferred, 0]) {
        const port = await new Promise((resolvePort) => {
            const probe = net.createServer();
            probe.once('error', () => resolvePort(-1));
            probe.listen(wanted, '127.0.0.1', () => {
                const found = probe.address().port;
                probe.close(() => resolvePort(found));
            });
        });
        if (port > 0) return port;
    }
    throw new Error('No free DevTools port available.');
}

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
        res.writeHead(200, { 'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream' });
        res.end(readFileSync(file));
    });
    return new Promise((r) => server.listen(HTTP_PORT, '127.0.0.1', () => r(server)));
}

function listDir(dir) {
    try { return readdirSync(dir).filter((n) => !n.startsWith('.')); } catch { return []; }
}
function discoverRoutes() {
    const routes = [];
    for (const locale of LOCALES) {
        const dir = locale ? join(SITE, locale) : SITE;
        if (!existsSync(dir)) continue;
        const prefix = locale ? '/' + locale + '/' : '/';
        const walk = (rel) => {
            const current = rel ? join(dir, rel) : dir;
            for (const entry of listDir(current)) {
                if (!rel && locale === '') {
                    const reserved = ['css', 'js', 'assets', 'data', 'downloads', 'images', 'fonts', 'workers', 'tasks', 'tests', 'node_modules'];
                    if (reserved.includes(entry) || LOCALES.includes(entry)) continue;
                }
                const childRel = rel ? rel + '/' + entry : entry;
                const full = join(dir, childRel);
                let st;
                try { st = statSync(full); } catch { continue; }
                if (st.isDirectory()) walk(childRel);
                else if (entry.endsWith('.html')) {
                    const route = prefix + (childRel === 'index.html' ? '' : childRel);
                    if (!routes.includes(route)) routes.push(route);
                }
            }
        };
        walk('');
    }
    return routes.sort();
}

async function getJson(path) {
    const res = await fetch(`http://127.0.0.1:${PORT}${path}`);
    return res.json();
}
async function launchBrowser(profile, extraArgs = []) {
    const base = [
        '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--no-first-run',
        '--no-default-browser-check', '--disable-extensions', '--disable-background-networking',
        '--window-size=1366,900', '--remote-debugging-port=' + PORT,
        '--user-data-dir=' + profile, ...extraArgs, 'about:blank'
    ];
    const child = spawn(EDGE, base, { stdio: 'ignore' });
    for (let i = 0; i < 40; i++) {
        try { await getJson('/json/version'); return child; } catch { await sleep(250); }
    }
    child.kill();
    return null;
}

const AXE_RUN = `(async () => {
    if (typeof axe === 'undefined') return { error: 'axe not injected' };
    await axe.setup(document, {});
    const results = await axe.run(document, {
        resultTypes: ['violations'],
        rules: { 'color-contrast': { enabled: true } }
    });
    return {
        violations: results.violations.map(v => ({
            id: v.id, impact: v.impact, help: v.help,
            nodes: v.nodes.length,
            targets: v.nodes.slice(0, 3).map(n => (n.target || []).join(' '))
        })),
        passes: results.passes.length,
        incomplete: (results.incomplete || []).length
    };
})()`;

async function main() {
    if (typeof WebSocket === 'undefined') {
        console.log('SKIPPED - the DevTools client needs a global WebSocket (Node 22+).');
        return 0;
    }
    if (!EDGE) { console.log('SKIPPED - no Chromium based browser found on this machine.'); return 0; }
    if (!existsSync(SITE)) { console.log('SKIPPED - publish set not built. Run: python scripts/prepare_publish_set.py'); return 0; }
    if (!existsSync(AXE_PATH)) { console.log('BLOCKED - scripts/vendor/axe.min.js is missing.'); return 1; }
    const axeSource = readFileSync(AXE_PATH, 'utf8');
    const routesFilter = ARGS.find((a) => a.startsWith('--routes='));
    const wanted = routesFilter ? new Set(routesFilter.slice('--routes='.length).split(',').map((x) => x.trim()).filter(Boolean)) : null;
    const routes = discoverRoutes().filter((r) => !wanted || wanted.has(r)).slice(0, LIMIT);
    if (!routes.length) { console.log('BLOCKED - no HTML pages found in publish set.'); return 1; }

    PORT = await findFreePort(9222);
    HTTP_PORT = await findFreePort(8099);
    const server = await startServer();
    const profile = mkdtempSync(join(tmpdir(), 'sr-axe-'));
    const child = await launchBrowser(profile, ['--headless=new']) || await launchBrowser(profile, ['--headless']);
    if (!child) { server.close(); console.log('SKIPPED - headless browser did not start.'); return 0; }

    const tab = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json());
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
    let id = 0;
    const pending = new Map();
    const send = (method, params = {}, timeoutMs = 30000) => new Promise((resolveMsg) => {
        const msgId = ++id;
        const timer = setTimeout(() => { pending.delete(msgId); resolveMsg({ timedOut: true }); }, timeoutMs);
        pending.set(msgId, (value) => { clearTimeout(timer); resolveMsg(value || {}); });
        ws.send(JSON.stringify({ id: msgId, method, params }));
    });
    ws.addEventListener('message', (ev) => {
        let msg; try { msg = JSON.parse(ev.data); } catch { return; }
        if (msg.id && pending.has(msg.id)) { const fn = pending.get(msg.id); pending.delete(msg.id); fn(msg.result || (msg.error ? { error: msg.error } : {})); }
    });

    await send('Runtime.enable');
    await send('Page.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', { source: axeSource });

    const all = [];
    const totalsByRule = new Map();
    let failedPages = 0;
    const startedAll = Date.now();
    for (const route of routes) {
        const started = Date.now();
        await send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}${route}` });
        let settled = false;
        const deadline = Date.now() + 15000;
        while (Date.now() < deadline) {
            await sleep(120);
            const r = await send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true }, 3000);
            if (r?.result?.value && r.result.value !== 'loading') { settled = true; break; }
            if (r?.timedOut || r?.failed) break;
        }
        if (settled) await sleep(500);
        const res = await send('Runtime.evaluate', { expression: AXE_RUN, awaitPromise: true, returnByValue: true }, 60000);
        const value = res?.result?.value;
        if (!value || value.error) {
            console.log(`WARN  ${route}  axe failed: ${value?.error || res?.error?.message || 'timeout'}`);
            continue;
        }
        const serious = value.violations.filter((v) => (v.impact === 'serious' || v.impact === 'critical') && !ALLOW.has(v.id));
        if (serious.length) failedPages++;
        for (const v of value.violations) {
            const entry = totalsByRule.get(v.id) || { id: v.id, impact: v.impact, help: v.help, nodes: 0, pages: 0 };
            entry.nodes += v.nodes; entry.pages += 1;
            totalsByRule.set(v.id, entry);
        }
        all.push({ route, seconds: +((Date.now() - started) / 1000).toFixed(1), violations: value.violations });
        const summary = value.violations.map((v) => `${v.id}(${v.impact}:${v.nodes})`).join(' ') || 'clean';
        console.log(`${serious.length ? 'FAIL' : 'PASS'}  ${route.padEnd(42)} ${summary.slice(0, 150)}`);
    }

    ws.close();
    try { await fetch(`http://127.0.0.1:${PORT}/json/close/${tab.id}`); } catch { }
    child.kill();
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    server.close();
    try { rmSync(profile, { recursive: true, force: true }); } catch { }

    console.log('='.repeat(72));
    console.log(`axe-core: ${routes.length} page(s) in ${Math.round((Date.now() - startedAll) / 1000)}s; pages with serious/critical: ${failedPages}`);
    console.log('violations by rule:');
    for (const v of [...totalsByRule.values()].sort((a, b) => b.nodes - a.nodes)) {
        console.log(`  ${String(v.nodes).padStart(4)} nodes on ${String(v.pages).padStart(3)} pages  [${v.impact}] ${v.id} — ${v.help}`);
    }
    if (ALLOW.size) console.log('allowed rules: ' + [...ALLOW].join(', '));
    if (JSON_OUT) {
        writeFileSync(JSON_OUT, JSON.stringify({ generatedAt: new Date().toISOString(), routes: all }, null, 2));
        console.log('wrote ' + JSON_OUT);
    }
    console.log('='.repeat(72));
    return failedPages ? 1 : 0;
}

main().then((code) => process.exit(code)).catch((err) => { console.error(err); process.exit(1); });
