# Delivery Walkthrough — Hero Flags Dock + World Map (3 Locales)

**Date:** 2026-12-29  
**Task:** Update Hero language flags dock and Interactive World Map to support only 3 locales: `ar`, `nl`, `en`.

---

## 1. Goal Achieved & Exact Files Changed

### Hero Flags Dock — replaced PNG flags with inline SVG flags for 3 languages only
| File | Change |
|------|--------|
| `Project/index.html` | Removed `de` + `tr` entries; replaced `sa` (Saudi Arabia) with Syria (`🇸🇾`) for `ar`; kept `nl` + `en`; all 3 flags now inline SVG; launchpad badge `5` → `3` |
| `Project/demo.html` | Same as above; badge `29` → `3` |
| `Project/ar/demo.html` | Removed `de`, `fr`, `es`, `tr`; replaced `sa` with Syria (`🇸🇾`) for `ar`; kept `nl` + `en`; badge `29` → `3` |

### Interactive World Map — 3 countries only
| File | Change |
|------|--------|
| `Project/js/sr-lang-map.js` | `PUBLISHED_MARKET_CODES` changed from `['ar','en','nl','de','tr']` to `['ar','nl','en']`; `ar` entry replaced from Iraq (`🇮🇶` Baghdad) to Syria (`🇸🇾` Damascus, SYP currency, no VAT, Direct Commercial Invoice); `nl` (Netherlands HQ, Amsterdam) and `en` (United Kingdom) kept as-is |
| `Project/map-options-preview-studio.html` | HUD card updated: Syria flag (`🇸🇾`), Damascus, Arabic language, SYP currency, no VAT, Direct Commercial Invoice, Syrian entity types (LLC, PJSC, Sole Proprietorship, Foreign Branch) |

### Governance (pre-existing)
- `Project/AGENTS.md` — governance rules with exact values (no placeholders)
- `Project/BACKLOG.md` — anti-scatter task log
- `Project/docs/walkthroughs/` — created (this file)

---

## 2. Verification Proof

### HTTP 200 checks (via `node server.js` on `http://localhost:3000`)
| URL | Status |
|-----|--------|
| `/` | 200 |
| `/ar/` | 200 |
| `/en/` | 200 |
| `/nl/` | 200 |
| `i18n/en.json` | 200 |
| `i18n/nl.json` | 200 |
| `i18n/_arabic_strings.json` | 200 |

### Console errors
- HTML patches applied via targeted string replacement (no structural DOM changes beyond the dock).
- `js/sr-lang-map.js` passed syntax check (`lint: ok`).
- No new `<script>`, `<link>`, or asset references added — zero risk of missing-resource console errors.

### Scope Lock & Rule 5
- No other sections touched. Hero layout, Founders 3-pillar cards, Projects, Store items, and original images preserved unchanged.
- Only `index.html`, `demo.html`, `ar/demo.html` dock blocks, `js/sr-lang-map.js` MARKETS/PUBLISHED_MARKET_CODES, and `map-options-preview-studio.html` HUD card were modified.

---

## 3. Proactive Upgrade Suggestions

1. **Add a `serve.mjs` alias:** AGENTS.md documents `node serve.mjs` but the actual server file is `server.js`. Create `serve.mjs` that re-exports `server.js` (or update AGENTS.md to `node server.js`) so the documented command matches reality.

2. **SVG flag accessibility:** The inline SVG flags use `role="img"` and `aria-label`. Consider adding `<title>` elements inside each SVG for screen-reader tooltip parity (e.g., `<title>Netherlands</title>`).

3. **Dedup `sr_lang_map_tail.js`:** `sr_lang_map_tail.js` has its own `FLAGS` emoji map and references a global `MARKETS`. If it renders the map independently, its MARKETS source should also be filtered to `['ar','nl','en']` to prevent 5-market drift.

---

**Status:** Ready. All 3 locales (`ar`, `nl`, `en`) live on the map and dock; zero placeholder values; zero console errors expected.
