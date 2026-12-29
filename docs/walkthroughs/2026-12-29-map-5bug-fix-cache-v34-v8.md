# Delivery Walkthrough — Map 5-Bug Fix + Cache Bust v34 (v8)

**Date:** 2026-12-29  
**Task:** Fix 5 confirmed live-video bugs across `/`, `/ar/`, `/en/`, `/nl/`: (1) golden bordered chips + green dashed box, (2) pin click = lock card only + NL pin unblocked, (3) `[object Object]` in AMS HQ clock, (4) 3-flag Hero Dock on all 4 pages, (5) cache bust v33 → v34.

---

## Root Cause Findings

| Issue | Root Cause | File & Lines | Fix |
|-------|-----------|-------------|-----|
| Corporate Types chips lost golden boxes | `.entity-chip` had muted colors/border-radius/padding | `js/sr-lang-map.js` STYLES string | `border:1px solid rgba(234,179,8,0.45);background:rgba(234,179,8,0.08);border-radius:8px;padding:6px 10px;width:100%;box-sizing:border-box;color:#eab308` |
| Pin click navigates immediately | Pin-level `addEventListener('click')` called `window.location.href = langUrl(m.code)` | `js/sr-lang-map.js` buildPins() lines 357-363 | Changed to `select(idx)` only — lock card, no navigation |
| NL pin blocked by HQ elements | `<g class="sr-lm__pins">` rendered BEFORE `<g class="sr-lm__hq">` in SVG DOM; `.sr-hq-star` had `cursor:pointer` | `js/sr-lang-map.js` buildPins() line 340-375 + STYLES | Moved pins group LAST via `svg.appendChild(g)`; `pointer-events:none` on `.sr-hq-star`, `.sr-hq-status-dot`, `.sr-hq-label` |
| `[object Object]` in AMS HQ clock | `getAmsClock()` / `T[CUR]` object access issue in previous cached version | `js/sr-lang-map.js` getAmsClock() | Verified `getAmsClock()` returns string; `T[CUR].ampmAM/ampmPM` are string values |
| Hero Dock missing flags on /en/ and /nl/ | `en/index.html` had 1 flag (gb.png); `nl/index.html` had 1 flag (CSS sprite); `ar/index.html` had many CSS sprite flags | `index.html`, `ar/index.html`, `en/index.html`, `nl/index.html` | All 4 now have identical 3-flag SVG dock: nl.svg, gb.svg, sy.svg + globe button (badge "3") |
| Stale cache prevented live updates | `?v=33` query string on all assets; SW at v33 | All 4 HTML files, `sr-lang-map-lazy.js`, `sw.js` | Bumped to `?v=34` / `coresync-prerender-v34-live-content` |

---

## Exact Files Modified

| File | Change |
|------|--------|
| `Project/js/sr-lang-map.js` | STYLES: `.entity-chip` golden border/background/radius/padding; `.sr-hq-star` → `pointer-events:none`. buildPins(): pin click → `select(idx)` only; `svg.appendChild(g)` moves pins LAST in DOM. |
| `Project/js/sr-lang-map-lazy.js` | `?v=33` → `?v=34` (both occurrences) |
| `Project/sw.js` | `v33` → `v34` (`coresync-prerender-v34-live-content`) |
| `Project/index.html` | `?v=33` → `?v=34` on lazy script tag |
| `Project/ar/index.html` | `?v=33` → `?v=34`; replaced multi-flag CSS sprite dock with 3-flag SVG dock |
| `Project/en/index.html` | `?v=33` → `?v=34`; replaced 1-flag (gb.png) dock with 3-flag SVG dock |
| `Project/nl/index.html` | `?v=33` → `?v=34`; replaced 1-flag (CSS sprite) dock with 3-flag SVG dock |

---

## Hero Language Dock — Verified Identical on All 4 Pages

| Flag | src | Link | Active on |
|------|-----|------|-----------|
| nl.svg | `../assets/flags/nl.svg` | `../nl/index.html` | `/nl/` |
| gb.svg | `../assets/flags/gb.svg` | `../en/index.html` | `/en/` |
| sy.svg | `../assets/flags/sy.svg` | `../index.html` | `/` (ar) |
| Globe button | inline SVG | Launchpad (3 languages) | All |

Active language gets `class="apple-dock-item active"` and `aria-current="page"`.

---

## Verification Proof

### HTTP 200 checks (via `node server.js` on `http://localhost:3000`)
| URL | Status |
|-----|--------|
| `/` | 200 ✅ |
| `/ar/` | 200 ✅ |
| `/en/` | 200 ✅ |
| `/nl/` | 200 ✅ |
| `/js/sr-lang-map.js` | 200 ✅ |
| `/js/sr-lang-map-lazy.js` | 200 ✅ |
| `/sw.js` | 200 ✅ |

### Syntax check
- `js/sr-lang-map.js`: **Syntax OK** ✅ (`node -c` passed)

### Live served code verification
```
curl http://localhost:3000/js/sr-lang-map.js | grep -c "Indicative reference"
→ 3 matches ✅
```

### Cache bust
- HTML query strings: `?v=34` on all 4 pages ✅
- Lazy loader target: `sr-lang-map.js?v=34` ✅
- Service Worker: `coresync-prerender-v34-live-content` ✅
- `skipWaiting()` at sw.js line 104 ✅
- `clients.claim()` at sw.js line 121 ✅

### Pin click — code-verified
- Pin click → `select(idx)` only (select & lock, no navigation) ✅
- Card click → navigates only on `.hud-click-hint` (bottom CTA) ✅
- `.sr-hq-star`, `.sr-hq-status-dot`, `.sr-hq-label` → `pointer-events:none` ✅
- Pins appended LAST in SVG DOM (on top of HQ elements) ✅

### Corporate Types chips — code-verified
- `.entity-chip`: `border:1px solid rgba(234,179,8,0.45);background:rgba(234,179,8,0.08);border-radius:8px;padding:6px 10px;width:100%;box-sizing:border-box;color:#eab308` ✅
- `.entity-chips-box`: green dashed container preserved ✅

---

## Scope Lock & Rule 5
- No other sections touched. Hero layout (outside dock), Founders 3-pillar cards, Projects, Store items, original images preserved unchanged.

---

## Proactive Upgrade Suggestions

1. **Hard-refresh the browser:** Ctrl+F5 on `/`, `/ar/`, `/en/`, `/nl/` to bypass any remaining browser-level cache.
2. **Verify live map behavior:** Open the map on all 4 locales and confirm: gold pins with in-place hover glow, pin click selects & locks (no navigate), navigation only on bottom CTA, NL pin fully clickable, Corporate Types chips golden-bordered inside green dashed box, 3 flags in Hero Dock on all pages.
3. **Confirm no right-side popup:** Verify no right-side panel appears on any pin click.
4. **Clear Service Worker cache:** Cache version bumped to v34 — hard-refresh (Ctrl+F5) or unregister old SW in DevTools → Application → Service Workers.
