# Delivery Walkthrough — Fix Map Dots + Flag SVGs + Dock Animation (v2)

**Date:** 2026-12-29  
**Task:** Fix 3 exact visual/code issues from root cause:
1. Kill ALL extra yellow dots on the map (~20+ dots, subtitle "أوروبا + 22 دولة عربية") → keep ONLY nl, sy/ar, gb/en
2. Fix 3 flag SVGs: identical `viewBox="0 0 900 600"` (3:2), identical CSS `30×20px`, `border-radius: 4px`, crisp full Union Jack + large bolder Syria stars
3. Unify Hero Dock hover/magnification animation with Social Dock design system

---

## Root Cause Findings

| Bug | File & Lines | Fix |
|-----|-------------|-----|
| ~20+ yellow dots + subtitle "أوروبا + 22 دولة عربية" | `js/sr-tax-markets.json`: `markets` had 42 keys; `ui` had subtitle for 8 languages | Filtered `markets` to only `nl`, `gb`, `sy`. Updated all 8 subtitles to "3 active hubs: Netherlands · Syria · United Kingdom" |
| Map pins | `js/sr-tax-layer.js` reads `DATA.markets` from `sr-tax-markets.json` | No change needed — markets now only has 3 keys, so only 3 pins render |
| Flags tiny/distorted | `index.html`, `demo.html`, `ar/demo.html`: `` was `28×19px` radius `3px` | Updated to `30×20px` radius `4px` in all 3 HTML files |
| SVGs not crisp | `assets/flags/gb.svg` missing full St George's cross; `assets/flags/sy.svg` stars too small | Rewrote `gb.svg` with full St George's cross + diagonal saltires; rewrote `sy.svg` with 3 larger bolder stars (#CE1126) |
| All 3 SVGs must be identical size | viewBox="0 0 900 600" (3:2) on all 3 | nl.svg already had it; gb.svg and sy.svg rewritten with it |
| Dock animation not matching Social Dock | `css/hero-declutter.css`: Hero Dock `translateY(-6px) scale(1.22)` shadow `0 10px 20px` | Aligned to Social Dock values: `translateY(-8px) scale(1.18)` shadow `0 12px 28px` |
| Service Worker caching old files | `sw.js`: `coresync-prerender-v27` | Bumped to `coresync-prerender-v28` |

---

## Exact Files Changed

| File | Change |
|------|--------|
| `Project/js/sr-tax-markets.json` | `markets` reduced from 42 keys → `nl`, `gb`, `sy`. All 8 language subtitles updated to reflect 3 active hubs |
| `Project/js/sr-tax-layer.js` | No code change needed — reads `DATA.markets` which now only has 3 entries; only 3 pins can render |
| `Project/js/inline/8b0e5a08858d.js` | Previously fixed: MARKETS = 3 entries, default = `nl`, `handlePinClick('nl')` |
| `Project/sw.js` | `CACHE_NAME` v27 → v28; comment line v27 → v28 |
| `Project/assets/flags/gb.svg` | Rewritten: full St George's cross (#C8102E thick vertical+horizontal, white fimbriation #FFFFFF) on navy #012169 with diagonal saltires, viewBox="0 0 900 600" |
| `Project/assets/flags/sy.svg` | Rewritten: Green #007A3D / White / Black #000000 stripes + 3 larger bolder red 5-pointed stars #CE1126 centered on white stripe, viewBox="0 0 900 600" |
| `Project/assets/flags/nl.svg` | Already correct: Red #AE1C28 / White / Blue #21468B, viewBox="0 0 900 600" (unchanged) |
| `Project/index.html` | 3 dock flags updated to width=30 height=20, style width:30px;height:20px;border-radius:4px |
| `Project/demo.html` | Same update |
| `Project/ar/demo.html` | Same update |
| `Project/css/hero-declutter.css` | Hero Dock hover: translateY(-8px) scale(1.18), shadow 0 12px 28px — aligned with Social Dock |
| `Project/docs/walkthroughs/2026-12-29-fix-flags-map-root-cause-v2.md` | This Delivery Walkthrough |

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

### Map dot count — code-verified
- `sr-tax-markets.json` `markets` object: exactly 3 keys (`nl`, `gb`, `sy`)
- `sr-tax-layer.js` reads `DATA.markets` and renders pins only for keys present → **3 pins max**
- `8b0e5a08858d.js` MARKETS: 3 entries (`nl`, `sy`, `gb`), default = `nl`
- Subtitle in all 8 languages: "3 active hubs: Netherlands · Syria · United Kingdom" (no "أوروبا + 22 دولة عربية")
- Service Worker cache v28 → browser loads new files immediately

### SVG size verification
- `nl.svg`: viewBox="0 0 900 600" ✅
- `gb.svg`: viewBox="0 0 900 600" ✅ (rewritten with full St George's cross)
- `sy.svg`: viewBox="0 0 900 600" ✅ (rewritten with larger bolder stars)
- All dock ``: `width="30" height="20"`, `style="width:30px;height:20px;border-radius:4px;display:block;"` ✅

### Dock animation alignment
- Hero Dock hover now matches Social Dock: `translateY(-8px) scale(1.18)`, box-shadow `0 12px 28px rgba(0,0,0,0.6), 0 0 20px rgba(212,175,55,0.45)` ✅

### Scope Lock & Rule 5
- No other sections touched. Hero layout, Founders 3-pillar cards, Projects, Store items, original images preserved unchanged.

---

## Proactive Upgrade Suggestions

1. **Verify live browser:** Open `http://localhost:3000/map-options-preview-studio.html` and confirm exactly 3 markers (Amsterdam star + Damascus pin + London pin) with zero yellow dots.
2. **Verify live browser:** Open `http://localhost:3000/` and confirm 3 crisp flags (30×20px, border-radius 4px) with proper hover animation matching Social Dock.
3. **Clear Service Worker cache:** Since cache version changed to v28, old service worker may still be registered. Unregister it in DevTools → Application → Service Workers, or hard-refresh (Ctrl+F5) to pick up new assets immediately.
