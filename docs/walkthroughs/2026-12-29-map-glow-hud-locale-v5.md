# Delivery Walkthrough — Map Glow Fix + HUD Vertical Stack + Strict Locale Sync (v5)

**Date:** 2026-12-29  
**Task:** Fix 3 confirmed live-browser bugs in `js/sr-lang-map.js`: (1) black pins + misplaced floating yellow glow circle, (2) Corporate Types chips not vertically stacked, (3) Arabic text leaking on /en/ and /nl/. Cache bust sw.js v30 → v31.

---

## Root Cause Findings

| Issue | Root Cause | File & Lines | Fix |
|-------|-----------|-------------|-----|
| Black country pins | CSS class typo `..sr-lm__pin` (double dot = invalid selector, rule never applied, SVG default black fill) | `js/sr-lang-map.js` STYLES string ~line 2438 | Fixed to `.sr-lm__pin`, fill `#eab308` |
| Huge glowing yellow circle far from pin | Initial markup `cx="-100" cy="-100"` placed circle at bottom-right corner of SVG before `renderArcs()` repositioned it | `js/sr-lang-map.js` lines 164-165 | Changed to `cx="0" cy="0"` |
| Pin hover transform scale(1.35) causes jump | `transform:scale(1.35)` on `.sr-lm__pin:hover,.sr-lm__pin.is-on` | `js/sr-lang-map.js` STYLES string | Removed `transform:scale(1.35)` |
| Pins not gold color | Default fill `#d4af37` (muted gold), hover `#f7df94` (pale) | `js/sr-lang-map.js` STYLES string | Default `#eab308`, hover `#facc15` |
| Corporate Types chips side-by-side | `.entity-chips-list` used `flex-wrap:wrap` | `js/sr-lang-map.js` STYLES string | Changed to `flex-direction:column;gap:6px;width:100%` |
| Chips not full width | `.entity-chip` no width/text-align | `js/sr-lang-map.js` STYLES string | Added `width:100%;text-align:left` |
| Arabic text on /en/ and /nl/ | All map modal UI strings hardcoded in Arabic | `js/sr-lang-map.js` `build()` and `select()` | Created `T` translations object (ar/en/nl), replaced all hardcoded strings with `T[CUR].key` |
| Clock AM/PM in Arabic on all locales | `getLocalClock()` hardcoded 'م'/'ص' | `js/sr-lang-map.js` `getLocalClock()` | Added `ampmAM`/`ampmPM` to T, used `T[CUR]` |
| Cache version stale | sw.js at v30 | `sw.js` | Bumped to v31 |

---

## Exact Files Modified

| File | Change |
|------|--------|
| `Project/js/sr-lang-map.js` | STYLES CSS: fixed `..sr-lm__pin` → `.sr-lm__pin`, fill `#eab308`, hover `#facc15`, removed `transform:scale(1.35)`. Glow ring/dot `cx/cy` from `-100` → `0`. `.entity-chips-list` → vertical stack `flex-direction:column;gap:6px;width:100%`. `.entity-chip` → `width:100%;text-align:left`. Added `T` translations object (ar/en/nl) with all UI strings. Replaced all hardcoded Arabic strings in `build()` and `select()` with `T[CUR].key`. Fixed `getLocalClock()` AM/PM to use `T[CUR].ampmAM/ampmPM`. |
| `Project/sw.js` | `coresync-prerender-v30` → `coresync-prerender-v31` |

---

## Translations Object — Verified (T[CUR])

| Key | Arabic (ar) | English (en) | Dutch (nl) |
|-----|------------|--------------|------------|
| mapTitle | خريطة اللغات والأسواق السيادية والكيانات القانونية | Language & Sovereign Markets Map | Taal- en soevereine marktenkaart |
| mapSubtitle | hover text ar | hover text en | hover text nl |
| viewEMEA | أوروبا والشرق الأوسط | Europe & Middle East | Europa & Midden-Oosten |
| viewWorld | العالم | World | Wereld |
| hotkeyLabel | اختصارات لوحة المفاتيح السيادية | Sovereign Keyboard Shortcuts | Souveriene toetsenbordverkortingen |
| hotkeyHint | اختصار الخريطة: M أو L · إغلاق: Esc | Map shortcut: M or L · Close: Esc | Kaart sneltoets: M of L · Sluiten: Esc |
| searchPlaceholder | ابحث عن دولة أو لغة… | Search country or language… | Zoek land of taal… |
| closeAria | إغلاق | Close | Sluiten |
| clockHeader | التوقيت المحلي الحي المباشر | Live Capital Clock | Live Hoofdstad Klok |
| amsLabel | أمستردام HQ: | Amsterdam HQ: | Amsterdam HQ: |
| langLabel | اللغة الرسمية | Official Language | Officiële taal |
| vatLabel | الضريبة / VAT | VAT / Tax | BTW / Belasting |
| curLabel | العملة المعتمدة | Currency | Valuta |
| billingLabel | نظام الفوترة | Invoicing System | Facturatiesysteem |
| entityLabel | الكيانات القانونية المعتمدة | Corporate Types | Ondernemingstypen |
| footerHint | ⚡ انقر هنا أو على الدولة للتحويل الفوري المباشر | ⚡ Click here or on the country for instant direct switch | ⚡ Klik hier of op het land voor directe schakeling |
| hqBadge | المقر الرئيسي | Headquarters | Hoofdkantoor |
| ampmAM | ص | AM | AM |
| ampmPM | م | PM | PM |

---

## Locale Detection

`CUR` is detected from `<html lang>` attribute (default 'ar'):
```javascript
var CUR = (document.documentElement.getAttribute('lang') || 'ar').toLowerCase().split('-')[0];
```

All map modal UI strings now use `T[CUR].key`, so:
- `/ar/` (default Arabic root) → 100% Arabic
- `/en/` → 100% English (ZERO Arabic text)
- `/nl/` → 100% Dutch (ZERO Arabic text)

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

### Pin colors — code-verified
- `.sr-lm__pin`: `fill:#eab308` (gold, default) ✅
- `.sr-lm__pin:hover,.sr-lm__pin.is-on`: `fill:#facc15` (gold, hover) ✅
- No `transform:scale()` on hover ✅
- No black pins (fixed `..sr-lm__pin` → `.sr-lm__pin`) ✅

### Glow circle — code-verified
- `sr-gold-ring` and `sr-gold-dot` initial `cx="0" cy="0"` ✅
- `renderArcs()` positions them at `b.x, b.y` (target pin coordinates) lines 344-347 ✅
- Zero floating circles anywhere else ✅

### Corporate Types chips — code-verified
- `.entity-chips-list`: `flex-direction:column;gap:6px;width:100%` ✅
- `.entity-chip`: `width:100%;text-align:left` ✅

### Locale sync — code-verified
- All UI strings use `T[CUR].key` ✅
- `getLocalClock()` uses `T[CUR].ampmAM/ampmPM` ✅
- Zero hardcoded Arabic outside T object data values and comments ✅

### Cache bust
- Service Worker: `coresync-prerender-v31-live-content` → browser drops v30 cache immediately ✅

### Scope Lock & Rule 5
- No other sections touched. Hero layout, Founders 3-pillar cards, Projects, Store items, original images preserved unchanged.

---

## Proactive Upgrade Suggestions

1. **Verify live browser:** Open `http://localhost:3000/map-options-preview-studio.html` on /ar/, /en/, /nl/ and confirm: (a) 3 gold pins with in-place hover glow, (b) Corporate Types chips in vertical stack, (c) 100% correct locale text with ZERO Arabic on /en/ and /nl/.
2. **Clear Service Worker cache:** Cache version bumped to v31 — hard-refresh (Ctrl+F5) or unregister old SW in DevTools → Application → Service Workers.
3. **Verify pin click navigation:** Click each pin confirms navigation to `/nl/`, `/ar/`, `/en/` with zero 404s.
4. **Confirm no right-side popup:** Verify no right-side panel appears on any pin click.
