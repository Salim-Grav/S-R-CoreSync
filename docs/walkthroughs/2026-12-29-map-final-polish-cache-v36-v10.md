# Delivery Walkthrough — Map Final Polish v10 + Cache Bust v36

**Date:** 2026-12-29  
**Task:** Apply 6 final visual & UX polish fixes confirmed in live video testing across `/`, `/ar/`, `/en/`, `/nl/`.

---

## Summary of Changes

| # | Bug | Fix | Files |
|---|-----|-----|-------|
| 1 | Ugly black filled half-moon under golden arc | Added `fill="none"` on arc `<path>` (line 236) + `fill:none !important` in `.sr-gold-arc` CSS | `js/sr-lang-map.js` |
| 2 | Hero Dock active flag at far end | Reordered: non-active flags → active flag → globe; added emerald active glow ring; added country name tooltip (`title`) | All 4 HTML + `css/hero-declutter.css` |
| 3 | Corporate Types chips render as plain white text | Changed `<span class="entity-chip">` → `<div class="entity-chip">`; green dashed box + golden chip styling with `!important` | `js/sr-lang-map.js` |
| 4 | Oversized yellow CTA button + clunky copy | Compact `inline-flex` button (min-width 190px, font-size 12.5px); localized copy: ar=`التبديل إلى [الدولة] ←`, en=`Switch to [Country] →`, nl=`Ga naar [Land] →`; removed ⚡ icon | `js/sr-lang-map.js` |
| 5 | Off-center card header + prominent disclaimer | Centered `.hud-card-header`/`.hud-card-title` (flex column, center); `.hud-legal-disclaimer` tiny muted centered (10px, 400, rgba(255,255,255,0.45)) | `js/sr-lang-map.js` |
| 6 | Cache v35 stale | Bumped `?v=35` → `?v=36` everywhere; `sw.js` → `coresync-prerender-v36-live-content` | All 4 HTML + `sr-lang-map-lazy.js` + `sw.js` |

---

## Exact Files Modified

| File | Changes |
|------|---------|
| `Project/js/sr-lang-map.js` | Arc path `fill="none"`; `.sr-gold-arc` `fill:none !important`; `<span>` → `<div class="entity-chip">`; `.entity-chips-box` green dashed `!important`; `.entity-chip` golden box `!important`; `.hud-click-hint` compact inline-flex + localized footerHint; `.hud-card-header`/`.hud-card-title` centered; `.hud-legal-disclaimer` tiny muted centered |
| `Project/js/sr-lang-map-lazy.js` | `?v=35` → `?v=36` (both occurrences) |
| `Project/sw.js` | `v35` → `v36` (`coresync-prerender-v36-live-content`) |
| `Project/index.html` | `?v=35` → `?v=36`; dock: en → nl → ar(active) → globe; glow + title tooltips |
| `Project/ar/index.html` | `?v=35` → `?v=36`; dock: en → nl → ar(active) → globe; glow + title tooltips |
| `Project/en/index.html` | `?v=35` → `?v=36`; dock: nl → ar → en(active) → globe; glow + title tooltips |
| `Project/nl/index.html` | `?v=35` → `?v=36`; dock: en → ar → nl(active) → globe; glow + title tooltips |
| `Project/css/hero-declutter.css` | Added `.apple-dock-item.active` emerald glow ring + `.srDockActivePulse` animation + flag hover scale |

---

## Hero Dock — Active Flag Adjacent to Globe (Verified)

| Page | Active Lang | Flag Order (1st→2nd→3rd→Globe) | Active Flag | Glow | Tooltip |
|------|-------------|--------------------------------|-------------|------|---------|
| `/` | ar | gb.svg → nl.svg → sy.svg | sy.svg | ✅ | سوريا |
| `/ar/` | ar | gb.svg → nl.svg → sy.svg | sy.svg | ✅ | سوريا |
| `/en/` | en | nl.svg → sy.svg → gb.svg | gb.svg | ✅ | United Kingdom |
| `/nl/` | nl | gb.svg → sy.svg → nl.svg | nl.svg | ✅ | Nederland |

---

## Bottom CTA — Compact Golden Button (Verified in STYLES)

```css
.hud-click-hint{
  display:inline-flex;align-items:center;justify-content:center;
  margin:12px auto 6px;padding:8px 20px;width:auto;min-width:190px;
  font-size:12.5px;border-radius:8px;
  background:linear-gradient(135deg,#eab308,#ca8a04);
  color:#050a08;font-weight:700;cursor:pointer;text-align:center;
  transition:transform .15s ease,box-shadow .15s ease;
}
.hud-click-hint:hover{
  transform:translateY(-1px);box-shadow:0 6px 18px rgba(234,179,8,0.35);
}
```

Localized copy (country name injected dynamically):
- ar: `التبديل إلى [اسم الدولة] ←`
- en: `Switch to [Country] →`
- nl: `Ga naar [Land] →`

---

## Corporate Types Chips — Golden Box (Verified in STYLES)

```css
.entity-chips-box{
  border:1px dashed rgba(16,185,129,0.4) !important;
  border-radius:7px !important;padding:6px !important;
}
.entity-chips-list{
  display:flex !important;flex-direction:column !important;gap:6px !important;
}
.entity-chip{
  background:rgba(234,179,8,0.08) !important;
  border:1px solid rgba(234,179,8,0.5) !important;
  color:#facc15 !important;font-size:11.5px !important;
  padding:6px 10px !important;width:100% !important;
  border-radius:7px !important;
}
```

Rendered as `<div class="entity-chip">` inside `<div class="entity-chips-box"><div class="entity-chips-list">`.

---

## Card Header + Disclaimer (Verified in STYLES)

- `.hud-card-header`: `flex-direction:column; align-items:center; text-align:center`
- `.hud-card-title`: `flex-direction:column; align-items:center; gap:6px; text-align:center`
- `.hud-legal-disclaimer`: `font-size:10px; font-weight:400; color:rgba(255,255,255,0.45); text-align:center; margin-top:4px`

---

## Golden Arc — No Black Fill (Verified)

- HTML: `<path class="sr-gold-arc" fill="none" d="">`
- CSS: `.sr-gold-arc{fill:none !important;...}`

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
| `/js/sr-lang-map.js` | 200 ✅ |
| `/js/sr-lang-map-lazy.js` | 200 ✅ |
| `/sw.js` | 200 ✅ |
| `/css/hero-declutter.css` | 200 ✅ |

### Live served code
```
curl /js/sr-lang-map.js | grep -c "fill=\"none\""     → 2 ✅
curl /js/sr-lang-map.js | grep -c "fill:none !important" → 1 ✅
curl /js/sr-lang-map.js | grep -c "div class=\"entity-chip\"" → 1 ✅
```

### Cache bust v36
- HTML query strings: `?v=36` on all 4 pages ✅
- Lazy loader target: `sr-lang-map.js?v=36` ✅
- Service Worker: `coresync-prerender-v36-live-content` ✅
- `skipWaiting()` at sw.js line 104 ✅
- `clients.claim()` at sw.js line 121 ✅

---

## Scope Lock & Rule 5
- No other sections touched. Hero layout (outside dock), Founders 3-pillar cards, Projects, Store items, original images preserved unchanged.

---

## Proactive Upgrade Suggestions

1. **Hard-refresh the browser:** Ctrl+F5 on `/`, `/ar/`, `/en/`, `/nl/` to bypass browser-level cache (v36 bump ensures fresh fetch).
2. **Verify live:** Confirm no black shape under golden arc, active flag adjacent to globe with emerald glow + country tooltip, golden chips in green dashed box, compact golden CTA button with localized copy, centered card header, subtle disclaimer.
3. **Clear Service Worker cache:** v36 bumped — hard-refresh (Ctrl+F5) or unregister old SW in DevTools → Application → Service Workers.
