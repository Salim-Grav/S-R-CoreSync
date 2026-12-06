#!/usr/bin/env node
/**
 * ==============================================================================
 * S&R CoreSync Intelligent Solutions - Connected Systems - Sovereign Platform
 * PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY
 *
 * Copyright (c) 2026 S&R CoreSync. All Rights Reserved.
 * ==============================================================================
 */

/**
 * Language parity across the four places a language has to exist.
 *
 * A language is not "added" by publishing a page. It has to appear in:
 *
 *   1. the page tree          /nl/index.html
 *   2. the page's hreflang    <link rel="alternate" hreflang="nl">
 *   3. the intake copy table  so the assistant answers in that language
 *   4. the links into it      ?lang=nl on every card
 *
 * They drifted exactly once: the site published 29 languages and the assistant
 * answered in 27, so a visitor read a Greek page and was greeted in English. This
 * check exists so that can never be a silent difference again.
 *
 * Usage: node scripts/check_language_parity.mjs
 * Exit 0 = the four lists agree.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'workers/sr-lead-capture/src');
const SKIP = new Set(['js', 'css', 'src', 'sdk', 'web', 'dist', 'docs', 'build', '_site', 'partials', 'insights', 'downloads', 'assets', 'templates', 'scratch', 'node_modules']);

const problems = [];

// ---- 1. the page tree ------------------------------------------------------
const pages = new Set(['ar']);
for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (!entry.isDirectory() || SKIP.has(entry.name)) continue;
    if (!/^[a-z]{2,3}$/.test(entry.name)) continue;
    if (!fs.existsSync(path.join(ROOT, entry.name, 'index.html'))) continue;
    pages.add(entry.name);
}

// ---- 2. hreflang on the master page ---------------------------------------
const master = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const hreflang = new Set();
for (const m of master.matchAll(/hreflang="([a-z]{2,3})"/g)) hreflang.add(m[1]);

// ---- 3. the intake copy ---------------------------------------------------
const copyMod = await import('file://' + path.join(SRC, 'intake-copy.js').split(path.sep).join('/'));
const intake = new Set([...Object.keys(copyMod.INTAKE_COPY_LOCALES), 'ar', 'en']);
const required = [...copyMod.INTAKE_COPY_KEYS, 'receipt', 'receiptStatus', 'keepLink'];

// ---- 4. the links into it -------------------------------------------------
// Every page carries its own links, so the whole tree is scanned: the band, and the
// nine card links, each naming the language of the page it sits on.
const linkLangs = new Set();
for (const locale of pages) {
    const file = locale === 'ar' ? path.join(ROOT, 'index.html') : path.join(ROOT, locale, 'index.html');
    const html = fs.readFileSync(file, 'utf8');
    for (const m of html.matchAll(/intake\?lang=([a-z]{2,3})/g)) linkLangs.add(m[1]);
}

// ---- compare ---------------------------------------------------------------
const diff = (a, b, left, right) => {
    const onlyLeft = [...a].filter((x) => !b.has(x));
    const onlyRight = [...b].filter((x) => !a.has(x));
    if (onlyLeft.length) problems.push(`${left} but not in ${right}: ${onlyLeft.join(', ')}`);
    if (onlyRight.length) problems.push(`${right} but not in ${left}: ${onlyRight.join(', ')}`);
};

diff(pages, hreflang, 'a page exists', 'hreflang');
diff(pages, intake, 'a page exists', 'the intake table');
diff(pages, linkLangs, 'a page exists', 'the intake links');

// Every locale must carry every string, or one language renders `undefined`.
for (const locale of intake) {
    if (locale === 'ar' || locale === 'en') continue; // both live inline in the worker
    const entry = copyMod.INTAKE_COPY_LOCALES[locale];
    if (!entry) continue;
    const missing = required.filter((key) => typeof entry[key] !== 'string' || !entry[key].length);
    if (missing.length) problems.push(`${locale} is missing: ${missing.join(', ')}`);
}

if (problems.length) {
    console.error('LANGUAGE PARITY FAILED');
    for (const p of problems) console.error('  - ' + p);
    process.exit(1);
}
console.log(`LANGUAGE PARITY PASSED: ${pages.size} languages in the pages, in hreflang, in the intake and in the links.`);
