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
 * S&R CoreSync Intelligent Solutions - Connected Systems - inline script syntax checker
 * Extracts every inline <script> block from the published HTML pages and
 * parses it with the JavaScript engine, so a corrupted translation cannot
 * reach production unnoticed.
 *
 * Usage: node scripts/check_inline_scripts.mjs
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const SKIP = new Set(['.git', '_site', 'workers', 'scripts', 'dist', 'node_modules',
    '__pycache__', '.github', '.agents', '.vscode', 'api', 'config']);

function walk(dir, acc = []) {
    let entries;
    try {
        entries = readdirSync(dir);
    } catch (err) {
        // A stale cache owned by another Windows account (EPERM on .pytest_cache)
        // used to kill the whole guard. Report and keep scanning the rest.
        console.log(`  ! unreadable directory skipped: ${relative(ROOT, dir) || '.'} (${err.code})`);
        return acc;
    }
    for (const entry of entries) {
        // Dot-directories are tooling and caches (.git, .venv, .pytest_cache); none
        // of them holds a published page, and .venv alone carries 14 unrelated .html.
        if (SKIP.has(entry) || entry.startsWith('_') || entry.startsWith('.')) continue;
        const full = join(dir, entry);
        let st;
        try {
            st = statSync(full);
        } catch (err) {
            continue;
        }
        if (st.isDirectory()) walk(full, acc);
        else if (entry.endsWith('.html')) acc.push(full);
    }
    return acc;
}

const files = walk(ROOT);
let blocks = 0;
let jsonBlocks = 0;
let failures = 0;

console.log('='.repeat(72));
console.log('S&R CoreSync - Inline Script Syntax Check');
console.log('='.repeat(72));
console.log('HTML files: ' + files.length);

for (const file of files) {
    const html = readFileSync(file, 'utf8');
    const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    let m;
    let index = 0;
    while ((m = re.exec(html)) !== null) {
        const attrs = m[1] || '';
        const body = m[2] || '';
        if (/src\s*=/i.test(attrs)) continue;   // external file, checked separately
        const line = html.slice(0, m.index).split('\n').length;
        const rel = relative(ROOT, file).replace(/\\/g, '/');

        if (/type\s*=\s*["']?application\/ld\+json/i.test(attrs)) {
            jsonBlocks++;
            try {
                JSON.parse(body);
            } catch (err) {
                failures++;
                console.log(`  X ${rel}  line ${line}  ->  invalid JSON-LD: ${err.message}`);
            }
            index++;
            continue;
        }

        if (/type\s*=\s*["']?(?!javascript|module|ecmascript)/i.test(attrs)) continue; // templates
        if (!body.trim()) continue;
        blocks++;
        try {
            new vm.Script(body, { filename: `${rel}#block${index + 1}` });
        } catch (err) {
            failures++;
            console.log(`  X ${rel}  line ${line}  ->  ${err.message}`);
        }
        index++;
    }
}

// ---------------------------------------------------------------------------
// The portal and admin pages are served from JavaScript template literals, so a
// syntax error in them is invisible to the HTML walk above: no .html file exists
// to read. A broken page script would only surface in a browser, on the client's
// screen, which is the same failure the HTML check was written to prevent.
//
// Only a tag that sits alone on its own line counts as a page script. A guard
// string such as '<script' inside a media-type check would otherwise fabricate a
// giant fake block that swallows every real block after it.
const workerPages = [];
try {
    for (const worker of readdirSync(join(ROOT, 'workers'))) {
        const srcDir = join(ROOT, 'workers', worker, 'src');
        let entries;
        try {
            entries = readdirSync(srcDir);
        } catch (err) {
            continue;
        }
        for (const entry of entries) {
            if (entry.endsWith('.js')) workerPages.push(join(srcDir, entry));
        }
    }
} catch (err) {
    console.log(`  ! workers directory skipped (${err.code})`);
}

let pageBlocks = 0;
for (const file of workerPages) {
    const text = readFileSync(file, 'utf8');
    const re = /^<script\b([^>]*)>[ \t]*\r?\n([\s\S]*?)^<\/script>[ \t]*$/gm;
    let m;
    let index = 0;
    while ((m = re.exec(text)) !== null) {
        const body = m[2] || '';
        if (!body.trim()) continue;
        const line = text.slice(0, m.index).split('\n').length;
        const rel = relative(ROOT, file).replace(/\\/g, '/');
        blocks++;
        pageBlocks++;
        try {
            new vm.Script(body, { filename: `${rel}#page${index + 1}` });
        } catch (err) {
            failures++;
            console.log(`  X ${rel}  line ${line}  ->  ${err.message}`);
        }
        index++;
    }
}

console.log('-'.repeat(72));
console.log(`Inline script blocks parsed: ${blocks}`);
console.log(`JSON-LD blocks validated  : ${jsonBlocks}`);
console.log(`Worker page scripts parsed: ${pageBlocks} in ${workerPages.length} file(s)`);
if (failures) {
    console.log(`FAILED - ${failures} block(s) contain a syntax error.`);
    console.log('='.repeat(72));
    process.exit(1);
}
console.log('PASSED - every inline script and JSON-LD block is valid.');
console.log('='.repeat(72));
