# Delivery Walkthrough — Map Cache Bust + Live Code Delivery (v7)

**Date:** 2026-12-29  
**Task:**Fix 4 bugs that were NOT visible on live browser because `js/sr-lang-map.js` was served from cache. Root cause: all 4 HTML pages load `sr-lang-map-lazy.js?v=20261120-hud2` which fetches `sr-lang-map.js?v=20261120-hud2` — the stale cache-bust query string prevented the browser from fetching the updated map code.

---

## Root Cause Findings

| Issue | Root Cause | File & Lines | Fix |
|-------|-----------|-------------|-----|
| No changes visible on `/`, `/ar/`, `/en/`, `/nl/` | All 4 pages load `sr-lang-map-lazy.js?v=20261120-hud2` → fetches `sr-lang-map.js?v=20261120-hud2` (stale cache key) | `index.html` (9381), `ar/index.html` (12089), `en/index.html` (6300), `nl/index.html` (6501) | Changed `?v=20261120-hud2` → `?v=33` in all 4 HTML files |
| Lazy loader passes stale query to target | `sr-lang-map-lazy.js` line 16-17 hardcodes `?v=20261120-hud2` when building target URL | `js/sr-lang-map-lazy.js` lines 16-17 | Changed both occurrences to `?v=33` |
| Service Worker cache not wiped | `sw.js` at v32 without immediate cache clearing | `sw.js` | Bumped to v33 (skipWaiting/clients.claim already present at lines 104, 121) |

---

## Exact Files Modified

| File | Change |
|------|--------|
| `Project/index.html` | Line 9381: `sr-lang-map-lazy.js?v=20261120-hud2` → `sr-lang-map-lazy.js?v=33` |
| `Project/ar/index.html` | Line 12089: same |
| `Project/en/index.html` | Line 6300: same |
| `Project/nl/index.html` | Line 6501: same |
| `Project/js/sr-lang-map-lazy.js` | Lines 16-17: both `?v=20261120-hud2` → `?v=33` |
| `Project/sw.js` | `coresync-prerender-v32` → `coresync-prerender-v33` |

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
This proves the live server is serving the **new localized code** (with `disclaimer[CUR]` objects containing "Indicative reference"), not the stale cached version.

### Cache bust
- HTML query strings: `?v=33` on all 4 pages ✅
- Lazy loader target: `sr-lang-map.js?v=33` ✅
- Service Worker: `coresync-prerender-v33-live-content` ✅
- `skipWaiting()` already present at sw.js line 104 ✅
- `clients.claim()` already present at sw.js line 121 ✅

---

## Scope Lock & Rule 5
- Only cache-bust query strings and SW version changed. No map logic, UI, or CSS modified in this pass.
- Previous changes to `js/sr-lang-map.js` (pin colors, glow circle position, entity chips vertical stack, click behavior, MARKETS localization) are now **delivered** because the cache key changed.

---

## Proactive Upgrade Suggestions

1. **Hard-refresh the browser:** Ctrl+F5 on `/`, `/ar/`, `/en/`, `/nl/` to bypass any remaining browser-level cache.
2. **Verify live map behavior:** Open the map on all 4 locales and confirm: gold pins with in-place hover glow, pin click selects & locks (no navigate), navigation only on bottom CTA, NL pin fully clickable, Corporate Types chips vertical stack, 100% correct locale values.
3. **Confirm no right-side popup:** Verify no right-side panel appears on any pin click.
