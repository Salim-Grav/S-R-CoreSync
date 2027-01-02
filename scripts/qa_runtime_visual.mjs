import { chromium } from 'playwright';
import { writeFileSync } from 'fs';

const BASE = 'http://127.0.0.1:9557';
const VIEWPORT = { width: 1920, height: 1080 };
const ARABIC_RE = /[\u0600-\u06FF]+/g;

const EXCLUDE_SELECTORS = [
  'apple-launchpad-card',
  'apple-dock',
  '[data-sr-call="setLangPref"]',
  '[hreflang="ar"]',
  '[data-label="Syria"]',
];

function isExcluded(el) {
  let p = el;
  while (p) {
    for (const sel of EXCLUDE_SELECTORS) {
      try { if (p.matches(sel)) return true; } catch (_) {}
    }
    p = p.parentElement;
  }
  return false;
}

async function scanArabicLeakage(page, locale) {
  const url = locale === 'ar' ? `${BASE}/` : `${BASE}/${locale}/`;
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  const leaks = await page.evaluate(() => {
    const results = [];
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const text = node.nodeValue || '';
          if (!/[\u0600-\u06FF]+/g.test(text)) return NodeFilter.FILTER_REJECT;
          const el = node.parentElement;
          if (!el) return NodeFilter.FILTER_ACCEPT;
          const EXCLUDE = [
            'apple-launchpad-card', 'apple-dock',
            '[data-sr-call="setLangPref"]', '[hreflang="ar"]',
            '[data-label="Syria"]',
          ];
          let p = el;
          let excluded = false;
          while (p) {
            for (const sel of EXCLUDE) {
              try { if (p.matches(sel)) { excluded = true; break; } } catch (_) {}
            }
            if (excluded) break;
            p = p.parentElement;
          }
          if (excluded) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      }
    );
    let n;
    while ((n = walker.nextNode())) {
      const text = n.nodeValue.trim();
      if (!text) continue;
      const el = n.parentElement;
      const matches = text.match(/[\u0600-\u06FF]+/g);
      const className = el ? el.className : '';
      const tag = el ? el.tagName.toLowerCase() : 'body';
      const selector = tag + (className ? '.' + className.split(/\s+/).filter(Boolean).join('.') : '') + (el && el.id ? '#' + el.id : '');
      results.push({
        selector,
        snippet: text.slice(0, 120),
        match: matches ? matches[0] : '',
        tag,
        classes: className,
        id: el ? el.id : '',
      });
    }
    return results;
  });

  console.log(`\n=== ARABIC LEAKAGE: ${locale.toUpperCase()} ===`);
  console.log(`  Leaks found: ${leaks.length}`);
  for (const leak of leaks.slice(0, 20)) {
    console.log(`  [${leak.tag}#${leak.id}.${leak.classes}] "${leak.snippet}" -> Arabic: "${leak.match}"`);
  }
  if (leaks.length > 20) console.log(`  ... and ${leaks.length - 20} more`);
  return leaks;
}

async function scanGiantImages(page, locale) {
  const url = locale === 'ar' ? `${BASE}/` : `${BASE}/${locale}/`;
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  const giants = await page.evaluate(() => {
    const results = [];
    const imgs = document.querySelectorAll('img');
    for (const img of imgs) {
      const rect = img.getBoundingClientRect();
      if (rect.height <= 0 || rect.width <= 0) continue;
      const src = img.src || '';
      const isLarge = rect.height > 600 || rect.width > 1200;
      const aspectRatio = rect.width / rect.height;
      const isBroken = aspectRatio > 3 || aspectRatio < 0.33;
      if (isLarge || isBroken) {
        const parent = img.parentElement;
        results.push({
          src: src.replace(window.location.origin, ''),
          selector: img.tagName.toLowerCase() + (img.className ? '.' + img.className.split(/\s+/).filter(Boolean).join('.') : '') + (img.id ? '#' + img.id : ''),
          renderedW: Math.round(rect.width),
          renderedH: Math.round(rect.height),
          naturalW: img.naturalWidth,
          naturalH: img.naturalHeight,
          aspectRatio: Math.round(aspectRatio * 100) / 100,
          parentClasses: parent ? parent.className : '',
          parentTag: parent ? parent.tagName : '',
          isInFooter: parent ? parent.closest('footer') !== null : false,
          isNearBottom: rect.top > window.innerHeight * 0.8,
        });
      }
    }
    return results;
  });

  console.log(`\n=== GIANT/UNSTYLED IMAGES: ${locale.toUpperCase()} ===`);
  console.log(`  Found: ${giants.length}`);
  for (const g of giants.slice(0, 20)) {
    const flags = [];
    if (g.renderedH > 600) flags.push(`H>${g.renderedH}px`);
    if (g.renderedW > 1200) flags.push(`W>${g.renderedW}px`);
    if (g.isBroken) flags.push('broken AR');
    if (g.isNearBottom) flags.push('near-bottom');
    console.log(`  [${g.selector}] ${g.src} ${g.renderedW}x${g.renderedH} (natural ${g.naturalW}x${g.naturalH}) ${flags.join(', ')}`);
    console.log(`    parent: <${g.parentTag}.${g.parentClasses}> footer=${g.isInFooter}`);
  }
  if (giants.length > 20) console.log(`  ... and ${giants.length - 20} more`);
  return giants;
}

async function scanCollapsedGrid(page) {
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  const gridInfo = await page.evaluate(() => {
    const results = [];
    const grid = document.querySelector('.pillars-showcase-grid');
    if (!grid) return { error: 'no grid found' };

    const gridRect = grid.getBoundingClientRect();
    const cs = window.getComputedStyle(grid);
    const cards = document.querySelectorAll('.pillar-showcase-card');

    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      const cardCS = window.getComputedStyle(card);
      results.push({
        title: card.querySelector('h3')?.textContent?.trim() || '(no title)',
        renderedW: Math.round(rect.width),
        renderedH: Math.round(rect.height),
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        gridW: Math.round(gridRect.width),
        gridTemplateColumns: cs.gridTemplateColumns,
        gap: cs.gap,
        cardFlex: cardCS.flex,
        cardWidth: cardCS.width,
        cardMaxWidth: cardCS.maxWidth,
        fitsGrid: Math.round(rect.right - rect.left) >= Math.round(gridRect.width * 0.45),
      });
    }

    return {
      gridRect: { w: Math.round(gridRect.width), h: Math.round(gridRect.height) },
      gridTemplateColumns: cs.gridTemplateColumns,
      gap: cs.gap,
      cards: results,
    };
  });

  console.log(`\n=== COLLAPSED GRID: AR ===`);
  console.log(`  Grid rect: ${gridInfo.gridRect?.w}x${gridInfo.gridRect?.h}`);
  console.log(`  grid-template-columns: ${gridInfo.gridTemplateColumns}`);
  console.log(`  gap: ${gridInfo.gap}`);
  console.log(`  Cards: ${gridInfo.cards?.length}`);
  for (const card of gridInfo.cards || []) {
    console.log(`  [${card.title}] W=${card.renderedW}px H=${card.renderedH}px left=${card.left} right=${card.right} fitsGrid=${card.fitsGrid}`);
    console.log(`    flex=${card.cardFlex} width=${card.cardWidth} maxWidth=${card.cardMaxWidth}`);
  }
  return gridInfo;
}

async function scanClippedLabels(page) {
  await page.goto(`${BASE}/en/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  const clipped = await page.evaluate(() => {
    const results = [];
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_ELEMENT,
      {
        acceptNode(node) {
          const el = node;
          const style = window.getComputedStyle(el);
          const hasOverflowHidden = style.overflow === 'hidden' || style.overflowX === 'hidden';
          const hasNegMargin = parseFloat(style.marginLeft) < 0 || parseFloat(style.marginRight) < 0;
          const isClipped = el.scrollWidth > el.clientWidth + 1;
          const text = el.textContent?.trim();
          const isLabel = text && text.length > 0 && text.length < 100 &&
            (el.tagName === 'LABEL' ||
             el.className.includes('label') ||
             el.className.includes('estimator') ||
             el.className.includes('pkg'));
          if ((hasOverflowHidden || hasNegMargin || isClipped) && isLabel && text) {
            results.push({
              selector: el.tagName.toLowerCase() + (el.className ? '.' + el.className.split(/\s+/).filter(Boolean).join('.') : '') + (el.id ? '#' + el.id : ''),
              text: text.slice(0, 80),
              scrollWidth: el.scrollWidth,
              clientWidth: el.clientWidth,
              overflow: style.overflow,
              overflowX: style.overflowX,
              marginLeft: style.marginLeft,
              marginRight: style.marginRight,
              whiteSpace: style.whiteSpace,
            });
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      }
    );
    let n;
    while ((n = walker.nextNode())) {}
    return results;
  });

  console.log(`\n=== CLIPPED LABELS: EN ===`);
  console.log(`  Found: ${clipped.length}`);
  for (const c of clipped.slice(0, 20)) {
    console.log(`  [${c.selector}] "${c.text}" scrollW=${c.scrollWidth} clientW=${c.clientWidth} overflow=${c.overflow} overflowX=${c.overflowX} ml=${c.marginLeft} mr=${c.marginRight} ws=${c.whiteSpace}`);
  }
  if (clipped.length > 20) console.log(`  ... and ${clipped.length - 20} more`);
  return clipped;
}

async function main() {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const context = await browser.newContext({ viewport: VIEWPORT });
  const page = await context.newPage();

  console.log('═'.repeat(70));
  console.log('REAL HEADLESS CHROMIUM VISUAL QA - S&R CoreSync');
  console.log(`Viewport: ${VIEWPORT.width}x${VIEWPORT.height}`);
  console.log('═'.repeat(70));

  const arLeaks = await scanArabicLeakage(page, 'ar');
  const enLeaks = await scanArabicLeakage(page, 'en');
  const nlLeaks = await scanArabicLeakage(page, 'nl');

  const arGiants = await scanGiantImages(page, 'ar');
  const enGiants = await scanGiantImages(page, 'en');
  const nlGiants = await scanGiantImages(page, 'nl');

  const gridInfo = await scanCollapsedGrid(page);
  const clippedLabels = await scanClippedLabels(page);

  await browser.close();

  console.log('\n' + '═'.repeat(70));
  console.log('ROOT-CAUSE SUMMARY');
  console.log('═'.repeat(70));
  console.log(`Arabic leakage: AR=${arLeaks.length} EN=${enLeaks.length} NL=${nlLeaks.length}`);
  console.log(`Giant images:   AR=${arGiants.length} EN=${enGiants.length} NL=${nlGiants.length}`);
  console.log(`Collapsed grid: ${gridInfo.cards ? gridInfo.cards.length : 0} cards inspected`);
  console.log(`Clipped labels: ${clippedLabels.length}`);

  const report = {
    timestamp: new Date().toISOString(),
    viewport: VIEWPORT,
    arabicLeakage: { ar: arLeaks.length, en: enLeaks.length, nl: nlLeaks.length },
    giantImages: { ar: arGiants.length, en: enGiants.length, nl: nlGiants.length },
    collapsedGrid: gridInfo,
    clippedLabels: clippedLabels.length,
  };
  writeFileSync('/tmp/qa_runtime_report.json', JSON.stringify(report, null, 2));
  console.log('\nReport saved to /tmp/qa_runtime_report.json');
}

main().catch(err => {
  console.error('QA failed:', err);
  process.exit(1);
});
