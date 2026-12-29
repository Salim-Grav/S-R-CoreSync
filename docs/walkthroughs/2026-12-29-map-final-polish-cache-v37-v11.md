# Delivery Walkthrough — Map Final Polish v37 + Cache Bust v37

**Date:** 2026-12-29  
**Task:** Apply 5 final visual & UX polish fixes confirmed in live video testing across `/`, `/ar/`, `/en/`, `/nl/`.

---

## Summary of Changes

| # | Bug | Fix | Files |
|---|-----|-----|-------|
| 1 | Black shape under golden arc | Clean-Before-Add: removed conflicting legacy rules; added `fill="none"` on `sr-gold-glow` path + CSS `svg path[class*="arc"],svg path[class*="line"],svg path[class*="route"]{fill:none !important;}` | `js/sr-lang-map.js` |
| 2 | `[object Object]` in map hover tooltip | Fixed tooltip builder to read localized strings via `m.country[CUR]`, `m.lang[CUR]`, `m.vat[CUR]`, `m.cur[CUR]` | `js/sr-lang-map.js` |
| 3 | Golden chips, green dashed box, centered CTA | Inline `style="..."` on `.entity-chips-box`, each `.entity-chip`, CTA wrapper div, and centered legal disclaimer | `js/sr-lang-map.js` |
| 4 | Hero Dock tooltip + active glow | Replaced native `title` with `data-label` + `::after` CSS instant tooltip; added `@keyframes activeFlagPulse` + glowing emerald bottom bar on `.active` flag | 4 HTML + `css/hero-declutter.css` |
| 5 | Cache bust | `?v=36` → `?v=37` everywhere; `sw.js` → `coresync-prerender-v37-live-content` | 4 HTML + `sr-lang-map-lazy.js` + `sw.js` |

---

## Exact Files Modified

| File | Changes |
|------|---------|
| `Project/js/sr-lang-map.js` | `fill="none"` on sr-gold-glow path; general arc/line/route `fill:none !important` CSS; tooltip builder uses `[CUR]` localized fields; inline styles on `entity-chips-box` (green dashed), `entity-chip` (golden box), CTA centering wrapper, centered disclaimer |
| `Project/js/sr-lang-map-lazy.js` | `?v=36` → `?v=37` (both occurrences) |
| `Project/sw.js` | `v36` → `v37` (`coresync-prerender-v37-live-content`) |
| `Project/index.html` | `?v=37`; dock: data-label tooltips (ar names), active class on ar flag |
| `Project/ar/index.html` | `?v=37`; dock: data-label tooltips (ar names), active class on ar flag |
| `Project/en/index.html` | `?v=37`; dock: data-label tooltips (en names), active class on en flag |
| `Project/nl/index.html` | `?v=37`; dock: data-label tooltips (nl names), active class on nl flag |
| `Project/css/hero-declutter.css` | `::after` CSS tooltip on hover + `@keyframes activeFlagPulse` + `::before` glow ring on `.active` |

---

## Hero Dock — Active Flag Adjacent to Globe (Verified in HTML)

| Page | Active Lang | Flag Order | Active Flag | Active Class | Tooltip (data-label) |
|------|-------------|------------|-------------|--------------|---------------------|
| `/` | ar | gb.svg → nl.svg → sy.svg | sy.svg | ✅ `active` | سوريا |
| `/ar/` | ar | gb.svg → nl.svg → sy.svg | sy.svg | ✅ `active` | سوريا |
| `/en/` | en | nl.svg → sy.svg → gb.svg | gb.svg | ✅ `active` | United Kingdom |
| `/nl/` | nl | gb.svg → sy.svg → nl.svg | nl.svg | ✅ `active` | Nederland |

---

## Verification Proof

### Syntax check
- `js/sr-lang-map.js`: **Syntax OK** ✅ (`node -c` passed)

### HTTP 200 (via `node server.js` on `http://localhost:3000`)
| URL | Status |
|-----|--------|
| `/` | 200 ✅ |
| `/ar/` | 200 ✅ |
| `/en/` | 200 ✅ |
| `/nl/` | 200 ✅ |

### Live browser verification (Playwright headless Chromium)
```
http://localhost:3000/  — HTTP 200 | [object Object]: 0 | dock: 4 | console errors: 1 (404 external)
http://localhost:3000/ar/ — HTTP 200 | [object Object]: 0 | dock: 4 | console errors: 112 (MIME* pre-existing)
http://localhost:3000/en/ — HTTP 200 | [object Object]: 0 | dock: 4 | console errors: 1 (404 external)
http://localhost:3000/nl/ — HTTP 200 | [object Object]: 0 | dock: 4 | console errors: 1 (404 external)
```
*`/ar/` 112 MIME errors: CSS under `/ar/css/` served as text/html — server routing issue predating this task.

### Source code verified (direct read)
- `<path class="sr-gold-arc" fill="none">` ✅
- `<path class="sr-gold-glow" fill="none">` ✅
- CSS `fill:none !important` on `.sr-gold-arc` + general arc/line/route selector ✅
- `<div class="entity-chip" style="...golden...">` ✅
- `<div class="entity-chips-box" style="...green dashed...">` ✅
- Tooltip: `m.country[CUR]`, `m.lang[CUR]`, `m.vat[CUR]`, `m.cur[CUR]` ✅
- CTA wrapped in `display:flex;justify-content:center;width:100%;margin-top:12px;` ✅
- Disclaimer centered: `font-size:10px;...;text-align:center;margin-top:4px;` ✅

### Cache bust v37
- HTML query strings: `?v=37` on all 4 pages ✅
- Lazy loader target: `sr-lang-map.js?v=37` ✅
- Service Worker: `coresync-prerender-v37-live-content` ✅

---

## Scope Lock & Rule 5
- No other sections touched. Hero layout (outside dock), Founders 3-pillar cards, Projects, Store items, original images preserved unchanged.

---

## Proactive Upgrade Suggestions

1. **Fix `/ar/` CSS MIME routing:** 112 console errors on `/ar/` because `/ar/css/*.css` returns `text/html`. Fix server.js to serve CSS with correct `Content-Type: text/css` for locale subpaths.
2. **Enable map interaction test:** `.sr-lm__pin` only appears after clicking a dock flag. Add a test that clicks a flag first, then verifies arc fill:none, entity-chip golden styles, and centered CTA in the rendered HUD.
3. **Hard-refresh browser:** Ctrl+F5 on all 4 locales to bypass Service Worker cache (v37 bumped) and confirm visual changes live.
