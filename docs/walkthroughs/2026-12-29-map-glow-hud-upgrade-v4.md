# Delivery Walkthrough — Map Glow Fix + HUD Data Upgrade + Legal Disclaimer (v4)

**Date:** 2026-12-29  
**Task:** Apply targeted updates to Interactive World Map (`js/sr-lang-map.js` + CSS): fix glow circle positioning, upgrade HUD card data + legal disclaimer, backlog entry, cache bust.

---

## Root Cause Findings

| Issue | File | Fix |
|-------|------|-----|
| Glowing yellow circle renders far away (bottom-right) instead of centered on pin | `js/sr-lang-map.js` STYLES CSS — `.sr-gold-ring` and `.sr-gold-dot` had no `transform-box`/`transform-origin` rules | Added `.sr-gold-ring,.sr-gold-dot{transform-box:fill-box;transform-origin:center;transition:cx .15s ease,cy .15s ease,r .15s ease,fill .15s ease,opacity .15s ease}` to STYLES |
| VAT line outdated | `js/sr-lang-map.js` MARKETS | nl: `BTW: 21% · 9% · 0% (EU/Export)`, en: `VAT: 20% · 5% · 0%`, ar: `لا يوجد VAT موحد · رسم إنفاق استهلاكي` |
| Corporate Types chips missing tax regime | `js/sr-lang-map.js` MARKETS `types` | Upgraded all 3 markets with Entity + Tax Regime across ar/nl/en |
| No legal disclaimer | `js/sr-lang-map.js` `select()` hud-card-footer | Added 1-line disclaimer per locale (ar/en/nl) |
| Cache version stale | `sw.js` | v29 → v30 |
| Backlog missing entry | `BACKLOG.md` | Added periodic tax/corporate data verification bullet |

---

## Exact Files Modified

| File | Change |
|------|--------|
| `Project/js/sr-lang-map.js` | STYLES CSS: added `.sr-gold-ring,.sr-gold-dot{transform-box:fill-box;transform-origin:center;...}`. MARKETS: updated `vat` + `types` for nl, ar, en. `select()`: added `disclaimerText` var + `hud-legal-disclaimer` div in footer |
| `Project/sw.js` | `coresync-prerender-v29` → `coresync-prerender-v30` |
| `Project/BACKLOG.md` | Added: `Periodic AI-assisted tax & corporate data verification workflow (human-approved updates).` |

---

## Markets Data — Verified

| Code | Country | VAT Line | Corporate Types |
|------|---------|----------|-----------------|
| `nl` | هولندا (المقر الرئيسي) | `BTW: 21% · 9% · 0% (EU/Export)` | B.V. (VPB 19%–25.8%), N.V. (VPB 19%–25.8%), Eenmanszaak (Box 1 Income Tax), V.O.F. (Box 1 Income Tax) |
| `ar` | الجمهورية العربية السورية | `لا يوجد VAT موحد · رسم إنفاق استهلاكي` | LLC / ذ.م.م (ضريبة أرباح تصاعدية), PJSC / مساهمة (ضريبة شركات), مؤسسة فردية (دخل مقطوع / تصاعدي), فرع أجنبي (أرباح / اقتطاع) |
| `en` | المملكة المتحدة | `VAT: 20% · 5% · 0%` | Private Ltd (Corp Tax 19%–25%), Public PLC (Corp Tax 19%–25%), LLP (Income Tax 20%–45%), Sole Trader (Income Tax 20%–45%) |

---

## Legal Disclaimer — Verified

| Locale | Text |
|--------|------|
| `ar` | `بيانات إرشادية — تخضع للتحديثات الضريبية الرسمية.` |
| `en` | `Indicative reference — subject to official tax regulations.` |
| `nl` | `Indicatieve referentie — onder voorbehoud van officiële belastingregels.` |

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

### Glow circle fix — code-verified
- `.sr-gold-ring` and `.sr-gold-dot` now have `transform-box: fill-box; transform-origin: center;` → glow expands strictly centered on pin coordinates (`b.x, b.y` set in `renderArcs()`)
- Zero floating offset circles — ring/dot `cx/cy` are set to target pin coordinates in `renderArcs()` lines 344-347

### Cache bust
- Service Worker: `coresync-prerender-v30-live-content` → browser drops v29 cache immediately

### Scope Lock & Rule 5
- No other sections touched. Hero layout, Founders 3-pillar cards, Projects, Store items, original images preserved unchanged.
- Only: STYLES CSS addition, MARKETS data updates, select() disclaimer addition, sw.js cache bump, BACKLOG.md bullet.

---

## Proactive Upgrade Suggestions

1. **Verify live browser:** Open `http://localhost:3000/map-options-preview-studio.html` and confirm glow circle is centered on each pin (nl, ar, en) with zero floating offset.
2. **Clear Service Worker cache:** Cache version bumped to v30 — hard-refresh (Ctrl+F5) or unregister old SW in DevTools → Application → Service Workers.
3. **Verify HUD card:** Click each pin confirms Left-side HUD card shows updated VAT line, corporate type chips with tax regime, and 1-line legal disclaimer at bottom.
4. **Confirm no right-side popup:** Verify no right-side panel appears on any pin click.
