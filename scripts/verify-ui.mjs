/**
 * Fast Live Browser Verification — one page at a time.
 * Prints detailed step logs so slowness is easy to spot.
 */
import { chromium } from 'playwright';

const BASE = 'http://localhost:3000';

async function checkOne(locale) {
  const url = BASE + locale;
  console.log(`\n═══════════════════════════════════════════════════════════════`);
  console.log(`🔎 PAGE: ${url}`);
  console.log(`═══════════════════════════════════════════════════════════════`);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  let step = (label) => { console.log(`[STEP] ${label}`); };

  try {
    step('launching browser + new page — done');
    const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 10000 });
    step(`goto done — HTTP ${res ? res.status() : '?'}`);

    // Body text + [object Object]
    const bodyText = await page.locator('body').innerText().catch(() => '');
    const oo = bodyText.match(/\[object Object\]/g) || [];
    console.log(`   [object Object] count: ${oo.length}`);

    // Screenshot (quick, viewport only)
    const slug = locale === '/' ? 'root' : locale.replace(/\//g, '');
    await page.screenshot({ path: `docs/screenshots/latest/${slug}.png` });
    step('screenshot saved');

    // Hero dock flags: count .apple-dock-item that contains an img or svg (flags), exclude globe
    const flagCount = await page.locator('.apple-dock-item img, .apple-dock-item svg').count();
    console.log(`   hero dock flag/img/svg elements: ${flagCount}`);

    // Click a pin to trigger dynamic HUD
    step('clicking first .sr-lm__pin ...');
    const pinClicked = await page.locator('.sr-lm__pin').first().click({ timeout: 5000 }).then(() => true).catch(() => false);
    console.log(`   pinClicked: ${pinClicked}`);
    if (pinClicked) {
      await page.waitForTimeout(300);
      step('HUD render wait done');
    }

    // Arc fill
    const arcFill = await page.locator('path.sr-gold-arc').evaluateAll((els) =>
      els.map((e) => getComputedStyle(e).fill)
    ).catch(() => []);
    const arcNone = arcFill.length > 0 ? arcFill.every((f) => f === 'none' || f === 'transparent') : null;
    console.log(`   arc fill values: ${arcFill.join(', ') || '(none found)'} → fill:none? ${arcNone}`);

    // Entity chips
    const chipCount = await page.locator('.entity-chip').count();
    console.log(`   .entity-chip count: ${chipCount}`);
    let chipStyle = null;
    if (chipCount > 0) {
      chipStyle = await page.locator('.entity-chip').first().evaluate((el) => {
        const s = getComputedStyle(el);
        return { border: s.borderColor, bg: s.backgroundColor };
      }).catch(() => null);
      console.log(`   .entity-chip style: ${JSON.stringify(chipStyle)}`);
    }

    // CTA
    const ctaStyle = await page.locator('.hud-click-hint').first().evaluate((el) => {
      const s = getComputedStyle(el);
      return { display: s.display, margin: s.margin, minWidth: s.minWidth };
    }).catch(() => null);
    console.log(`   .hud-click-hint style: ${JSON.stringify(ctaStyle)}`);

    // Console errors summary (first 10)
    console.log(`\n   ⚠️  console errors total: ${consoleErrors.length}`);
    consoleErrors.slice(0, 10).forEach((t, i) => console.log(`   ${i + 1}. ${t}`));

    return { url, ooCount: oo.length, arcFill, arcNone, chipCount, chipStyle, ctaStyle, flagCount, consoleErrors };
  } finally {
    await browser.close();
    step('browser closed');
  }
}

async function main() {
  for (const locale of ['/', '/ar/', '/en/', '/nl/']) {
    await checkOne(locale);
  }
}

main().catch((e) => { console.error('FATAL:', e.message); process.exit(1); });
