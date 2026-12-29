# Delivery Walkthrough — Delete Second Map System + Unify on sr-lang-map.js (v3)

**Date:** 2026-12-29  
**Task:** Permanently delete the conflicting second map system (`sr-tax-layer.js` + `sr-tax-markets.json`) so ONLY `sr-lang-map.js` controls the map, with exactly 3 countries (nl, ar/syria, en/gb), and cache-bust via Service Worker.

---

## Root Cause Findings

| Issue | File | Fix |
|-------|------|-----|
| Second map system rendering ~20+ yellow dots | `js/sr-tax-layer.js` + `js/sr-tax-markets.json` | **Deleted both files permanently** |
| Script references to deleted files | 11 HTML/template/partial files across `/`, `/ar/`, `/en/`, `/nl/`, `templates/`, `partials/` | Removed all `<script src="...sr-tax-layer.js...">` tags |
| Primary map (`sr-lang-map.js`) still had 35 markets | `js/sr-lang-map.js` MARKETS array | Filtered to 3 entries only: `nl`, `ar` (syria), `en` (uk) |
| Service Worker caching old deleted files | `sw.js` cache v28 | Bumped to v29 |

---

## Exact Files Deleted

| File | Action |
|------|--------|
| `Project/js/sr-tax-layer.js` | **Permanently deleted** |
| `Project/js/sr-tax-markets.json` | **Permanently deleted** |
| Dedicated CSS for `sr-tax-layer` | None exists (0 results — verified) |

---

## Exact Files Modified — Script Reference Removal

| File | Line | Change |
|------|------|--------|
| `Project/index.html` | 9382 | Removed `<script src="./js/sr-tax-layer.js?v=20261117b" defer></script>` |
| `Project/ar/index.html` | 12090 | Removed `<script src="./js/sr-tax-layer.js?v=20261117b" defer></script>` |
| `Project/en/index.html` | 6301 | Removed `<script src="../js/sr-tax-layer.js?v=20261117b" defer></script>` |
| `Project/nl/index.html` | 6502 | Removed `<script src="../js/sr-tax-layer.js?v=20261117b" defer></script>` |
| `Project/templates/index.html` | 9272 | Removed `<script src="./js/sr-tax-layer.js?v=20261117b" defer></script>` |
| `Project/partials/tr/07-gap.html` | 569 | Removed `<script src="../js/sr-tax-layer.js?v=20261117b" defer></script>` |
| `Project/partials/nl/99-tail.html` | 125 | Removed `<script src="../js/sr-tax-layer.js?v=20261117b" defer></script>` |
| `Project/partials/en/99-tail.html` | 122 | Removed `<script src="../js/sr-tax-layer.js?v=20261117b" defer></script>` |
| `Project/partials/99-tail.html` | 7 | Removed `<script src="./js/sr-tax-layer.js?v=20261117b" defer></script>` |
| `Project/partials/de/99-tail.html` | 126 | Removed `<script src="../js/sr-tax-layer.js?v=20261117b" defer></script>` |

## Exact Files Modified — Primary Map Filtering

| File | Change |
|------|--------|
| `Project/js/sr-lang-map.js` | MARKETS filtered from 35 entries → 3 only: `nl` (Netherlands/Amsterdam), `ar` (Syria/Damascus), `en` (UK/London) |

## Exact Files Modified — Cache Bust

| File | Change |
|------|--------|
| `Project/sw.js` | `coresync-prerender-v28` → `coresync-prerender-v29` (comment + constant) |

## Files Checked — No Action Needed

| File | Reason |
|------|--------|
| `Project/demo.html` | No `sr-tax` references |
| `Project/ar/demo.html` | No `sr-tax` references |
| `Project/sw.js` precache lists | No `sr-tax` entries in CRITICAL_ASSETS or SECONDARY_ASSETS |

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

### Zero `sr-tax` references — code-verified
- Search across all `.html`, `.js`, `.mjs`, `.json` files: **0 matches** in visible files
- Remaining matches only in hidden `.zwork/probe/` files (excluded by default — not part of live site)

### Map country count — code-verified
- `sr-lang-map.js` MARKETS array: exactly 3 entries (`nl`, `ar`, `en`)
- `nl` = Netherlands (Amsterdam, EUR, 21% BTW)
- `ar` = Syria (Damascus, SYP, no VAT)
- `en` = United Kingdom (London, GBP, 20% VAT)
- All other 32 markets removed (ckb, ku, sa, ae, de, fr, tr, es, it, us, ca, au, sg, pt, ie, dk, no, se, fi, et, lv, lt, pl, cs, sk, hu, ro, bg, hr, sl, el, mt)

### Cache bust
- Service Worker: `coresync-prerender-v29-live-content` → browser drops v28 cache immediately

### Scope Lock & Rule 5
- No other sections touched. Hero layout, Founders 3-pillar cards, Projects, Store items, original images preserved unchanged.
- Only: deleted 2 files, removed 10 script tags, filtered MARKETS in sr-lang-map.js, bumped sw.js cache.

---

## Proactive Upgrade Suggestions

1. **Verify live browser:** Open `http://localhost:3000/map-options-preview-studio.html` and confirm exactly 3 pins (Amsterdam + Damascus + London) with zero yellow dots.
2. **Clear Service Worker cache:** Cache version bumped to v29 — hard-refresh (Ctrl+F5) or unregister old SW in DevTools → Application → Service Workers to pick up changes immediately.
3. **Verify HUD card behavior:** Click each of the 3 pins confirms the Left-side HUD card updates with real data (language, VAT, currency, entity types) and locale switch buttons route to `/nl/`, `/ar/`, `/en/` with zero 404s.
4. **Confirm no right-side popup:** Verify no right-side panel appears on any pin click.
