# CSP + Security Headers — Cloudflare Transform Rules

> **حالة التنفيذ (14-12-2026):** النطاق `sr-coresync.com` غير مربوط بحساب Cloudflare المتصل
> (`Salim.grav@gmail.com` — 0 zones)، وDNS يشير إلى `ns1.upc.biz` (Ziggo). york Transform Rules
> يتطلب primeiro إضافة النطاق إلى Cloudflare (خطة Free كافية) —DAL. oeressa
> الخطوات أدناه جاهزة للتطبيق فور ربط النطاق.

## الخطوة 0 — ربط النطاق (مرة واحدة)
1. Cloudflare Dashboard → Add site → `sr-coresync.com` (plan Free).
2. استورد سجلات DNS الحالية، ثم بدّل سجلات `A` الأربعة (`185.199.108–111.153`)
   إلى **Proxied** (السحابة البرتقالية). تأكد أن `CNAME` = `salim-grav.github.io` موجود.
3. (اختياري) HSTS: لا تُضِف `includeSubDomains` قبل التأكد أن `www` و`api` على HTTPS.

## الخطوة 1 — Transform Rule: Modify Response Header
**المسار:** Rules → Transform Rules → Modify Response Header → Create rule
- **Rule name:** `sr-coresync-security-headers`
- **When:** *All incoming requests*
- **Then — Set static (بالضبط):**

| Header | Value |
|---|---|
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `geolocation=(), microphone=(), camera=(), payment=(), usb=(), browsing-topics=()` |
| `Cross-Origin-Opener-Policy` | `same-origin-allow-popups` |
| `Cross-Origin-Resource-Policy` | `cross-origin` |
| `X-XSS-Protection` | `0` |
| `Content-Security-Policy` | vedi sotto |

**CSP (المرحلة الحالية — ما زال فيها hash للـ inline scripts):**
```
default-src 'self'; script-src 'self' https://cdn.jsdelivr.net https://cdn.tailwindcss.com https://unpkg.com https://js.stripe.com <235 sha256 hashes من csp-hashes.txt>; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.tailwindcss.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https://api.qrserver.com; media-src 'self' data: blob:; connect-src 'self' https://sr-lead-capture.sr-coresync.workers.dev https://api.telegram.org https://api.mollie.com https://fonts.googleapis.com wss://api.sr-coresync.com wss://api.coresync.eu wss://api.coresync.solutions; worker-src 'self' blob:; frame-src 'self' https://js.stripe.com https://hooks.stripe.com https://www.mollie.com; object-src 'none'; base-uri 'self'; form-action 'self' https://wa.me; frame-ancestors 'self'; manifest-src 'self'; upgrade-insecure-requests
```
> الـ hashes تتجدد تلقائيًا عبر `scripts/build_csp.py` (pre-commit) —انسخ القيمة من `csp-hashes.txt`.

## الخطوة 2 — CSP صارم (بعد إزالة inline handlers)
بعد اكتمال Phase-2 (event delegation) على كل الصفحات (~10,943 onclick على الشبكة):
- استبدل `script-src` بال siguiente: `'self' https://cdn.jsdelivr.net https://cdn.tailwindcss.com https://unpkg.com https://js.stripe.com` (بلا hashes وبلا unsafe-inline).
- أضف `style-src 'self' https://fonts.googleapis.com https://cdn.tailwindcss.com` بعد تحويل `style="..."` إلى أصناف.
- راقب عبر `scripts/audit_inline_csp_readiness.py` (يُنشأ مع الدفعة القادمة).

## التحقق
```
curl -sSI https://sr-coresync.com/ | grep -iE 'strict-transport|content-security|x-frame|nosniff'
```
أو: `https://securityheaders.com/?q=sr-coresync.com` — الهدف: Grade A.

## أتمتة عبر API (اختياري، بعد ربط النطاق)
```bash
# zone id يُقرأ بعد ربط النطاق
ZONE=<zone-id>
curl -X POST "https://api.cloudflare.com/client/v4/zones/$ZONE/rulesets" \
  -H "Authorization: Bearer $CF_TOKEN" -H "Content-Type: application/json" \
  -d @ruleset-transform-headers.json   # ملف JSON: ruleset "http_response_headers_transform" phase
```
