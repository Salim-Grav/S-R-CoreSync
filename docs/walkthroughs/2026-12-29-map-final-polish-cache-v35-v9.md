# Delivery Walkthrough — Map Final Polish + Cache Bust v35 (v9)

**Date:** 2026-12-29  
**Task:** Apply 3 final polish fixes confirmed in live video testing: (1) golden bordered chips with `!important`, (2) centered golden-yellow bottom CTA button, (3) active flag FIRST in Hero Dock on each locale, (4) cache bust v34 → v35.

---

## Root Cause Findings

| Issue | Root Cause | File & Lines | Fix |
|-------|-----------|-------------|-----|
| Corporate Types chips render as plain white text | CSS selector didn't match / was overridden; no `!important` | `js/sr-lang-map.js` STYLES string | `.entity-chip` with `!important`: border `rgba(234,179,8,0.55)`, bg `rgba(234,179,8,0.10)`, color `#facc15`, radius 8px, padding 7px 10px, font-size 12px |
| `.entity-chips-box` green dashed container | border-radius 12px, no `!important` | `js/sr-lang-map.js` STYLES string | `border:1px dashed rgba(16,185,129,0.4)!important;border-radius:10px!important;padding:10px!important` |
| `.entity-chips-list` stacking | no `!important`, could be overridden | `js/sr-lang-map.js` STYLES string | `display:flex!important;flex-direction:column!important;gap:6px!important` |
| Bottom CTA was plain green text | `.hud-click-hint` was `display:inline-block;color:#10b981` | `js/sr-lang-map.js` STYLES string | Golden-yellow button: `linear-gradient(135deg,#eab308,#ca8a04)`, centered, padding 10px 14px, radius 8px, hover glow `box-shadow:0 6px 18px rgba(234,179,8,0.35)` |
| Active flag not FIRST in Hero Dock | Flags ordered nl→gb→sy regardless of active locale | All 4 HTML docks | Reordered per locale: ar=sy→gb→nl, en=gb→nl→sy, nl=nl→gb→sy |
| Stale cache v34 | `?v=34` / `coresync-prerender-v34` | All 4 HTML, `sr-lang-map-lazy.js`, `sw.js` | Bumped to `?v=35` / `coresync-prerender-v35-live-content` |

---

## Exact Files Modified

| File | Change |
|------|--------|
| `Project/js/sr-lang-map.js` | STYLES: `.entity-chip` golden box with `!important`; `.entity-chips-box` green dashed with `!important`; `.entity-chips-list` column stack with `!important`; `.hud-click-hint` → golden-yellow centered button + hover glow |
| `Project/js/sr-lang-map-lazy.js` | `?v=34` → `?v=35` (both occurrences) |
| `Project/sw.js` | `v34` → `v35` (`coresync-prerender-v35-live-content`) |
| `Project/index.html` | `?v=34` → `?v=35`; dock reordered: sy(active)→gb→nl |
| `Project/ar/index.html` | `?v=34` → `?v=35`; dock reordered: sy(active)→gb→nl |
| `Project/en/index.html` | `?v=34` → `?v=35`; dock reordered: gb(active)→nl→sy |
| `Project/nl/index.html` | `?v=34` → `?v=35`; dock reordered: nl(active)→gb→sy |

---

## Hero Language Dock — Active Flag FIRST (Verified)

| Page | Active Lang | Order (1st→2nd→3rd) | Active Flag | Active Dot |
|------|-------------|---------------------|-------------|------------|
| `/` (index.html) | ar | sy.svg → gb.svg → nl.svg | sy.svg | under sy |
| `/ar/` | ar | sy.svg → gb.svg → nl.svg | sy.svg | under sy |
| `/en/` | en | gb.svg → nl.svg → sy.svg | gb.svg | under gb |
| `/nl/` | nl | nl.svg → gb.svg → sy.svg | nl.svg | under nl |

All flags use identical SVG images (`nl.svg`, `gb.svg`, `sy.svg`) + globe button (badge "3"). Active item gets `class="apple-dock-item active"` and `aria-current="page"`.

---

## Bottom CTA Button — Golden-Yellow (Verified in STYLES)

```css
.hud-click-hint{
  display:flex;align-items:center;justify-content:center;
  width:100%;margin:12px auto 6px;padding:10px 14px;
  background:linear-gradient(135deg,#eab308,#ca8a04);
  color:#050a08;font-weight:700;border-radius:8px;
  cursor:pointer;text-align:center;
  transition:transform .15s ease,box-shadow .15s ease;
}
.hud-click-hint:hover{
  transform:translateY(-1px);
  box-shadow:0 6px 18px rgba(234,179,8,0.35);
}
```

---

## Corporate Types Chips — Golden Box (Verified in STYLES)

```css
.entity-chips-box{
  border:1px dashed rgba(16,185,129,0.4)!important;
  border-radius:10px!important;padding:10px!important;
}
.entity-chips-list{
  display:flex!important;flex-direction:column!important;gap:6px!important;
}
.entity-chip{
  background:rgba(234,179,8,0.10)!important;
  border:1px solid rgba(234,179,8,0.55)!important;
  color:#facc15!important;font-size:12px!important;
  padding:7px 10px!important;width:100%!important;
  border-radius:8px!important;
}
```

---

## Verification Proof

### HTTP 200 (via `node server.js` on `http://localhost:3000`)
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

### Live served code
```
curl http://localhost:3000/js/sr-lang-map.js | grep -c "Indicative reference"
→ 3 matches ✅
```

### Cache bust v35
- HTML query strings: `?v=35` on all 4 pages ✅
- Lazy loader target: `sr-lang-map.js?v=35` ✅
- Service Worker: `coresync-prerender-v35-live-content` ✅
- `skipWaiting()` at sw.js line 104 ✅
- `clients.claim()` at sw.js line 121 ✅

---

## Scope Lock & Rule 5
- No other sections touched. Hero layout (outside dock), Founders 3-pillar cards, Projects, Store items, original images preserved unchanged.

---

## Proactive Upgrade Suggestions

1. **Hard-refresh the browser:** Ctrl+F5 on `/`, `/ar/`, `/en/`, `/nl/` to bypass browser-level cache (v35 bump ensures fresh fetch).
2. **Verify live:** Confirm golden chips in green dashed box, centered golden CTA button with hover glow, active flag FIRST in dock on each page, NL pin fully clickable, pin click = lock only.
3. **Clear Service Worker cache:** v35 bumped — hard-refresh (Ctrl+F5) or unregister old SW in DevTools → Application → Service Workers.
