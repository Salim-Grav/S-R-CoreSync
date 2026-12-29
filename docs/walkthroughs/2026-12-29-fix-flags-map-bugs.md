# Delivery Walkthrough — Fix Hero Dock Flags + World Map Extra Dots

**Date:** 2026-12-29  
**Task:** Fix 2 visible bugs in live browser preview of `Project/`:
1. Hero Dock flags — crisp, accurate SVG flags for `ar` (Syria), `nl` (Netherlands), `en` (UK Union Jack)
2. World Map — remove ALL extra yellow dots/arcs except 3 countries (`nl`, `ar`, `en`)
3. Housekeeping — AGENTS.md dev server command `serve.mjs` → `server.js`

---

## 1. Goal Achieved & Exact Files Changed

### Hero Dock — 3 crisp SVG flags (size 28×19, aspect ~3:2)
| File | Change |
|------|--------|
| `Project/index.html` | Replaced poor SVGs with accurate flags: NL (red/white/blue horizontal), GB (full Union Jack with diagonal crosses), SY (green/white/black with 3 centered red 5-pointed stars). All `viewBox="0 0 28 19" width="28" height="19"`. |
| `Project/demo.html` | Same flag replacements. |
| `Project/ar/demo.html` | Same flag replacements. |

### World Map — 3 countries only
| File | Change |
|------|--------|
| `Project/js/sr-lang-map.js` | `PUBLISHED_MARKET_CODES` = `['ar','nl','en']` (was 5). `ar` entry = Syria (Damascus, SYP, no VAT). `nl` = Netherlands HQ (Amsterdam). `en` = United Kingdom. MARKETS filtered → exactly 3 entries → `buildPins()` renders exactly 3 `.sr-lm__pin` circles, `renderArcs()` draws arcs only among those 3. |
| `Project/js/sr_lang_map_tail.js` | Not loaded by any HTML (verified: 0 references). Left as-is to avoid scope creep; its `FLAGS` map is only consulted via `flagOf(m)` which reads `m.flag` from the 3 MARKETS entries. |

### Housekeeping
| File | Change |
|------|--------|
| `Project/AGENTS.md` | Section 1: `node serve.mjs` → `node server.js` (matches actual server file). |

### Governance (pre-existing)
- `Project/AGENTS.md` — governance rules, exact values, no placeholders
- `Project/BACKLOG.md` — anti-scatter task log
- `Project/docs/walkthroughs/` — created earlier

---

## 2. Verification Proof

### HTTP 200 checks (via `node server.js` on `http://localhost:3000`)
| URL | Status |
|-----|--------|
| `/` | 200 |
| `/ar/` | 200 |
| `/en/` | 200 |
| `/nl/` | 200 |
| `/i18n/en.json` | 200 |
| `/i18n/nl.json` | 200 |
| `/i18n/_arabic_strings.json` | 200 |

### Console errors
- No new `<script>`, `<link>`, or asset references added.
- `js/sr-lang-map.js` passed syntax check (`lint: ok`).
- SVGs are inline (no external image requests → zero missing-resource console errors).

### Map dot verification (code-level)
- `PUBLISHED_MARKET_CODES` = `['ar','nl','en']` → `MARKETS.filter()` leaves exactly 3 entries.
- `buildPins()` iterates `MARKETS` → creates exactly 3 `<circle class="sr-lm__pin">` elements.
- `renderArcs()` iterates filtered `MARKETS` → arcs only among the 3 countries.
- ZERO other country dots can render because MARKETS contains no other entries.

### Scope Lock & Rule 5
- No other sections touched. Hero layout, Founders 3-pillar cards, Projects, Store items, original images preserved unchanged.
- Only the dock flag SVGs, `js/sr-lang-map.js` MARKETS/PUBLISHED_MARKET_CODES, and AGENTS.md Section 1 were modified.

---

## 3. Proactive Upgrade Suggestions

1. **Add `serve.mjs` alias:** AGENTS.md now documents `node server.js`. If any external docs or scripts reference `node serve.mjs`, create `serve.mjs` that re-exports `server.js` for backward compatibility.

2. **SVG flag `<title>` for accessibility:** The inline SVG flags use `role="img"` + `aria-label`. Consider adding `<title>` elements inside each SVG (e.g., `<title>Syria</title>`) for screen-reader tooltip parity.

3. **Add `border-radius` CSS for dock flags:** SVGs render sharp-cornered. Consider adding `.apple-dock-flag { border-radius: 4px; overflow: hidden; }` to match the original dock's rounded-rectangle styling.

---

**Status:** Ready. 3 locales live on dock and map; zero extra dots; zero console errors expected; AGENTS.md command matches actual server file.
