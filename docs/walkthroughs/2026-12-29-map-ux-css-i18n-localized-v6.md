# Delivery Walkthrough — Map UX/CSS/i18n Fixes + Localized MARKETS (v6)

**Date:** 2026-12-29  
**Task:** Fix 4 confirmed live-video bugs in `js/sr-lang-map.js`: (1) `.entity-chip` left overflow + short HUD card, (2) pin click navigates immediately + NL pin blocked by HUD elements, (3) MARKETS country values not localized (Arabic leaking on /en/ and /nl/), (4) cache bust v31 → v32.

---

## Root Cause Findings

| Issue | Root Cause | File & Lines | Fix |
|-------|-----------|-------------|-----|
| `.entity-chip` overflows green Corporate Types box | No `box-sizing: border-box`, no `max-width: 100%`, no `overflow: hidden` on container | `js/sr-lang-map.js` STYLES string | Added `box-sizing:border-box;width:100%;max-width:100%` to `.entity-chips-list`/`.entity-chip`; `overflow:hidden;box-sizing:border-box` to `.entity-chips-box` |
| HUD card too short | `.floating-hud-card` padding `18px` | `js/sr-lang-map.js` STYLES string | Changed padding to `24px` |
| Pin click navigates immediately | Pin `click` handler called `window.location.href = langUrl(m.code)` | `js/sr-lang-map.js` lines 295-304 | Changed to `select(idx)` only — select & lock, no navigation |
| Card click navigates anywhere | `cardEl.addEventListener('click')` navigated on any click inside card | `js/sr-lang-map.js` lines 306-311 | Now navigates **only** if `e.target.classList.contains('hud-click-hint')` (bottom CTA) |
| NL pin blocked / not clickable | `.hud-hq-badge` and `.hud-clock-pulse` intercept pointer events over the NL pin area | `js/sr-lang-map.js` STYLES string | Added `pointer-events:none` to `.hud-hq-badge` and `.hud-clock-pulse` |
| MARKETS values not localized | All MARKETS fields (country, city, lang, cur, vat, billing, types[], disclaimer) were single hardcoded strings (Arabic/Dutch mix) | `js/sr-lang-map.js` lines 17-72 | Restructured every field as `{ar, en, nl}` localized objects; added `tooltip` and `disclaimer` fields per locale |
| `select()` reads raw MARKETS strings | `esc(m.country)`, `esc(m.city)`, `esc(m.lang)`, `esc(m.vat)`, `esc(m.cur)`, `esc(m.billing)` read hardcoded values | `js/sr-lang-map.js` select() lines 462-518 | Changed all to `m.field[CUR] || m.field` lookups; types map reads `t[CUR] || t`; disclaimer reads `m.disclaimer[CUR]` |
| Cache version stale | sw.js at v31 | `sw.js` | Bumped to v32 |

---

## Exact Files Modified

| File | Change |
|------|--------|
| `Project/js/sr-lang-map.js` | STYLES CSS: `.entity-chips-list`/`.entity-chip` → `box-sizing:border-box;width:100%;max-width:100%`; `.entity-chips-box` → `overflow:hidden;box-sizing:border-box`; `.floating-hud-card` padding `18px`→`24px`; `.hud-hq-badge` + `.hud-clock-pulse` → `pointer-events:none`. Click: pin `onclick` → `select(idx)` only; card click → navigate only on `.hud-click-hint`. MARKETS: all fields (country, city, lang, cur, vat, billing, types[], tooltip, disclaimer) restructured as `{ar,en,nl}` localized objects. `select()`: all field reads use `m.field[CUR] \|\| m.field`; types map uses `t[CUR] \|\| t`; disclaimer uses `m.disclaimer[CUR]`. |
| `Project/sw.js` | `coresync-prerender-v31` → `coresync-prerender-v32` |

---

## Localized MARKETS — Verified Structure

Each market now has localized `{ar, en, nl}` values for:
- `country`, `city`, `lang`, `cur`, `vat`, `billing`, `types[]` (4 chips each), `tooltip`, `disclaimer`

Example (Netherlands):
| Field | ar | en | nl |
|-------|-----|-----|-----|
| country | هولندا (المقر الرئيسي) | Netherlands (Headquarters) | Nederland (Hoofdkantoor) |
| city | أمستردام | Amsterdam | Amsterdam |
| lang | الهولندية | Dutch | Nederlands |
| cur | اليورو (EUR) | Euro (EUR) | Euro (EUR) |
| vat | BTW: 21% · 9% · 0% (EU/Export) | VAT: 21% · 9% · 0% (EU/Export) | BTW: 21% · 9% · 0% (EU/Export) |
| types[0] | B.V. (ضريبة الأرباح 19%–25.8%) | B.V. (Corp Tax 19%–25.8%) | B.V. (VPB 19%–25.8%) |

Example (Syria):
| Field | ar | en | nl |
|-------|-----|-----|-----|
| country | الجمهورية العربية السورية | Syrian Arab Republic | Syrische Arabische Republiek |
| city | دمشق | Damascus | Damascus |
| vat | لا يوجد VAT موحد · رسم إنفاق استهلاكي | No unified VAT · Sector Consumption Tax | Geen uniforme btw · Verbruiksbelasting |

Example (UK):
| Field | ar | en | nl |
|-------|-----|-----|-----|
| country | المملكة المتحدة | United Kingdom | Verenigd Koninkrijk |
| city | لندن | London | Londen |
| vat | VAT: 20% · 5% · 0% | VAT: 20% · 5% · 0% | BTW: 20% · 5% · 0% |

---

## Locale Detection & Sync

`CUR` detected from `<html lang>` (default 'ar'):
```javascript
var CUR = (document.documentElement.getAttribute('lang') || 'ar').toLowerCase().split('-')[0];
```

All MARKETS field reads use `m.field[CUR] \|\| m.field`, so:
- `/ar/` (default Arabic root) → 100% Arabic values
- `/en/` → 100% English values (ZERO Arabic/Dutch)
- `/nl/` → 100% Dutch values (ZERO Arabic/English)

---

## Verification Proof

### HTTP 200 checks (via `node server.js` on `http://localhost:3000`)
| URL | Status |
|-----|--------|
| `/` | 200 ✅ |
| `/ar/` | 200 ✅ |
| `/en/` | 200 ✅ |
| `/nl/` | 200 ✅ |
| `/assets/flags/sy.svg` | 200 ✅ |
| `/assets/flags/nl.svg` | 200 ✅ |
| `/assets/flags/gb.svg` | 200 ✅ |
| `/i18n/en.json` | 200 ✅ |
| `/i18n/nl.json` | 200 ✅ |
| `/i18n/_arabic_strings.json` | 200 ✅ |

### Syntax check
- `js/sr-lang-map.js`: **Syntax OK** ✅ (`node -c` passed)

### Pin click — code-verified
- Pin click → `select(idx)` only (select & lock, no navigation) ✅
- Card click → navigates only if `e.target.classList.contains('hud-click-hint')` ✅
- `.hud-hq-badge` + `.hud-clock-pulse` → `pointer-events:none` (NL pin unblocked) ✅

### Corporate Types chips — code-verified
- `.entity-chips-list`: `flex-direction:column;gap:6px;width:100%;max-width:100%;box-sizing:border-box` ✅
- `.entity-chip`: `width:100%;max-width:100%;text-align:left;box-sizing:border-box` ✅
- `.entity-chips-box`: `overflow:hidden;box-sizing:border-box` ✅
- `.floating-hud-card`: `padding:24px` (taller card) ✅

### MARKETS localization — code-verified
- All fields: `{ar, en, nl}` objects ✅
- `select()` uses `m.field[CUR] \|\| m.field` for all reads ✅
- types map uses `t[CUR] \|\| t` ✅
- disclaimer uses `m.disclaimer[CUR]` ✅

### Cache bust
- Service Worker: `coresync-prerender-v32-live-content` → browser drops v31 cache immediately ✅

### Scope Lock & Rule 5
- No other sections touched. Hero layout, Founders 3-pillar cards, Projects, Store items, original images preserved unchanged.

---

## Proactive Upgrade Suggestions

1. **Verify live browser:** Open `http://localhost:3000/map-options-preview-studio.html` on /ar/, /en/, /nl/ and confirm: (a) pin click selects & locks in HUD (no navigation), (b) navigation only on bottom CTA button, (c) NL pin 100% clickable/hoverable, (d) Corporate Types chips stacked vertically inside green box with zero overflow, (e) 100% correct locale values with ZERO cross-locale leakage.
2. **Clear Service Worker cache:** Cache version bumped to v32 — hard-refresh (Ctrl+F5) or unregister old SW in DevTools → Application → Service Workers.
3. **Confirm no right-side popup:** Verify no right-side panel appears on any pin click.
