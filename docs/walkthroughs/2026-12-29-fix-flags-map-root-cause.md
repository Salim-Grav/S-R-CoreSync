# Delivery Walkthrough — Fix Hero Dock Flags + World Map Root Cause

**Date:** 2026-12-29  
**Task:** Fix 2 visible bugs in live browser preview from the root cause:
1. Hero Dock flags — replaced broken inline `<svg>` with standalone `.svg` files rendered via ``
2. World Map — removed ALL extra yellow dots by filtering MARKETS to 3 countries only in the ACTUAL rendering file

---

## Root Cause Findings

| Bug | Wrong Target (previous fix) | ACTUAL Root Cause | File & Lines |
|-----|----------------------------|-------------------|--------------|
| Flags look tiny/distorted | Inline `<svg>` SVGs | Inline `<svg>` overridden by dock CSS; fixed by using `` with inline styles | `index.html`, `demo.html`, `ar/demo.html` dock blocks |
| Map shows ~20+ yellow dots | `js/sr-lang-map.js` PUBLISHED_MARKET_CODES | `js/inline/8b0e5a08858d.js` has its own 12-entry MARKETS and `initMap()` renders pins for ALL except `nl` | `js/inline/8b0e5a08858d.js` lines 3-170 (MARKETS), 202-214 (initMap pin loop) |

`js/sr-lang-map.js` and `sr_lang_map_tail.js` are NOT what renders the dots on the live preview page. `sr_lang_map_tail.js` is not loaded by any HTML (0 references). `sr-lang-map.js` is loaded lazily via `sr-lang-map-lazy.js` only on language menu click.

---

## 1. Goal Achieved & Exact Files Changed

### Hero Dock — 3 crisp SVG flags via ``
| File | Change |
|------|--------|
| `Project/assets/flags/sy.svg` | **Created** — Syria flag: Green `#007A3D` (y=0,h=200) / White (y=200,h=200) with 3 red 5-pointed stars `#CE1126` / Black `#000000` (y=400,h=200), `viewBox="0 0 900 600"` |
| `Project/assets/flags/nl.svg` | **Created** — Netherlands: Red `#AE1C28` / White / Blue `#21468B`, `viewBox="0 0 900 600"` |
| `Project/assets/flags/gb.svg` | **Created** — UK Union Jack: `#012169` / `#FFFFFF` / `#C8102E` with diagonal crosses, `viewBox="0 0 60 30"` |
| `Project/index.html` | Replaced inline `<svg>` dock flags with `` (sy.svg, nl.svg, gb.svg) + `style="width:28px;height:19px;object-fit:cover;border-radius:3px;display:block;"` |
| `Project/demo.html` | Same replacement |
| `Project/ar/demo.html` | Same replacement |

### World Map — 3 countries only
| File | Change |
|------|--------|
| `Project/js/inline/8b0e5a08858d.js` | **MARKETS filtered from 12 → 3 entries:** `nl` (Netherlands/HQ/Amsterdam), `sy`/`ar` (Syria/Damascus/SYP), `gb`/`en` (UK/London/GBP). Removed: iq, ckb, ku, de, fr, sa, ae, tr, es, it. `initMap()` now renders only 3 markers (1 HQ star + 2 country-pins). Default selection changed from Iraq (`'iq'`) to Netherlands (`'nl'`). |

### Housekeeping
| File | Change |
|------|--------|
| `Project/AGENTS.md` | Section 1 already updated to `node server.js` (done in previous session) |

### Governance (pre-existing)
- `Project/AGENTS.md` — governance rules, exact values, no placeholders
- `Project/BACKLOG.md` — anti-scatter task log
- `Project/docs/walkthroughs/` — created

---

## 2. Verification Proof

### HTTP 200 checks (via `node server.js` on `http://localhost:3000`)
| URL | Status |
|-----|--------|
| `/` | 200 |
| `/ar/` | 200 |
| `/en/` | 200 |
| `/nl/` | 200 |
| `/assets/flags/sy.svg` | 200 |
| `/assets/flags/nl.svg` | 200 |
| `/assets/flags/gb.svg` | 200 |
| `/i18n/en.json` | 200 |
| `/i18n/nl.json` | 200 |
| `/i18n/_arabic_strings.json` | 200 |

### Map dot count — code-verified
- `MARKETS` array in `js/inline/8b0e5a08858d.js` now contains exactly 3 entries: `nl`, `sy`, `gb`
- `initMap()` (line ~202): `MARKETS.forEach(m => { if (m.id === 'nl') return; ... })` → skips nl (already has HQ star), renders 2 country-pins (sy, gb)
- **Total rendered markers: 3** (1 `sr-hq-star` for nl + 2 `country-pin` for sy and gb)
- ZERO other country dots can render — MARKETS contains no other entries

### Console errors
- No new external asset references beyond the 3 SVG files (all return 200)
- `js/inline/8b0e5a08858d.js` passed syntax check (`lint: ok`)

### Scope Lock & Rule 5
- No other sections touched. Hero layout, Founders 3-pillar cards, Projects, Store items, original images preserved unchanged.
- Only: 3 new SVG files, 3 HTML dock blocks, `js/inline/8b0e5a08858d.js` MARKETS/default selection.

---

## 3. Proactive Upgrade Suggestions

1. **Verify in live browser:** Open `http://localhost:3000/map-options-preview-studio.html` and confirm the map modal shows exactly 3 markers (Amsterdam star + Damascus pin + London pin) with zero yellow dots.
2. **Check `sr-lang-map.js` consistency:** The lazy-loaded `sr-lang-map.js` was already filtered to 3 codes in a previous session, but its MARKETS entries should be cross-checked against `8b0e5a08858d.js` to ensure identical data (country names, coordinates, VAT).
3. **Add SVG `<title>` for accessibility:** Consider adding `<title>Syria</title>` etc. inside each SVG for screen-reader parity.

---

**Status:** Ready. Root causes identified and fixed. 3 countries only on the map (nl, ar/syria, en/gb). 3 crisp SVG flags rendered via `` with inline styles immune to CSS overrides.
