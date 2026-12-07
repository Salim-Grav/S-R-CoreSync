# ☁️ Cloudflare Worker — التقاط العملاء (Lead Capture)

> **S&R CoreSync Intelligent Solutions - Connected Systems — Sovereign Lead Capture**
> بديل بوابة `/api/lead-capture.php` التي لم تكن قابلة للتنفيذ على GitHub Pages.

---

## 1. لماذا هذا الـ Worker؟

الموقع الإنتاجي مستضاف على **GitHub Pages** (سجلات DNS تشير إلى
`185.199.108-111.153` والخادم `GitHub.com`). GitHub Pages **استضافة ثابتة
بالكامل** ولا تُنفِّذ PHP ولا Node.

النتيجة قبل هذا الإصلاح (مُتحقَّق منها حيّاً على `https://sr-coresync.com`):

| الطلب | السلوك السابق |
|---|---|
| `GET /api/lead-capture.php` | `200` + `Content-Type: application/x-httpd-php` → **كود PHP كامل معروض للمتصفح** |
| `POST /api/lead-capture.php` | `405 Method Not Allowed` → **لم يُسجَّل أي عميل محتمل إطلاقاً** |

كما أن `.htaccess` (161 سطراً مهيّأً لـ LiteSpeed/Apache) **لا يُطبَّق إطلاقاً**
على GitHub Pages، فكانت كل رؤوس الأمان (CSP، HSTS، COOP، CORP) **مفقودة**،
كانت ملفات `config/` و`api/` **قابلة للتحميل العام**.

---

## 2. ما الذي يفعله هذا الـ Worker؟

1. يستقبل طلب `POST` مع JSON يحتوي بيانات العميل المحتمل.
2. ينظّف كل حقل (إزالة HTML، تحديد الطول القصوى).
3. يرفض حركة الروبوتات (honeypot + تحديد معدّل).
4. يحفظ في Cloudflare KV (اختياري، اسم الربط `LEADS`).
5. يخزّن تفاصيل الطلب في D1/KV. إشعارات البريد وTelegram وwebhooks تحمل رقم الطلب ووسوم التوجيه فقط، لا الاسم أو وسائل الاتصال أو الملاحظات.
6. يحمي مسارات الإدارة وفحص الإعدادات ذات البيانات التشغيلية أو الآثار الجانبية (`/admin` و`/api/admin/*` و`/digest` و`/notify/resend` و`/notify/check` و`/mail/check` و`/mail/selftest`) بـCloudflare Access JWT وتحقق إضافي من قائمة بريد المالك/الموظفين؛ تُرفض هذه المسارات إذا لم تُضبط قيم Access.
7. يعيد استجابة JSON واضحة `{status, leadId, recorded, dispatched}`.

---

## 3. المسارات المدعومة

| الطريقة | المسار | الوظيفة |
|---|---|---|
| `GET` | `/health` | فحص الحياة (JSON) |
| `POST` | `/lead` | التقاط العميل المحتمل |
| `POST` | `/v1/lead` | مرادف |
| `POST` | `/api/lead` | مرادف (يُستخدم كمسار احتياطي على نفس النطاق) |
| `GET` | `/admin` | لوحة مراجعة القيود والموافقات — تُخدَم من أصل العامل نفسه، خلف Access |
| `POST` | `/consent` | تسجيل موافقة من قائمة أغراض مغلقة، بلا بيانات شخصية إضافية |
| `GET` | `/intake` | مساعد الاستقبال: سؤال واحد في كل مرة، نصياً (من أصل العامل) |
| `POST` | `/api/intake/start` | يفتح مسودة ويكتب كوكي `__Host-sr_intake` |
| `GET` | `/api/intake/:id` | السؤال التالي والمسودة المصنّفة |
| `POST` | `/api/intake/:id/answer` | يسجّل إجابة بكلمات العميل، ويعيد حساب الاستنتاج |
| `POST` | `/api/intake/:id/confirm` | تأكيد العميل للمسودة (شرط أي تسعير) |
| `GET` | `/api/intake/voice` · `/file` | 501 صريح مع بديل نصي — غير مفعّلين بعد |
| `GET` | `/portal` | بوابة العميل: دخول برمز بريدي، مشاريعه وملفاته (من أصل العامل) |
| `POST` | `/auth/request-code` · `/auth/verify` · `/auth/logout` | دخول فردي برمز لمرة واحدة؛ الجلسة في كوكي `__Host-sr_session` |
| `GET` | `/auth/me` | هوية الجلسة الحالية |
| `GET`/`POST` | `/api/projects` | مشاريعي / إنشاء مشروع (Access فقط) |
| `GET` | `/api/projects/:id` | تفاصيل مشروع وملفاته (عضوية فقط) |
| `POST` | `/api/projects/:id/files` | رفع ملف إلى الحجر الخاص (حد 8MB) |
| `POST` | `/api/files/:id/link` | إصدار رابط تنزيل لمرة واحدة (5 دقائق) |
| `GET` | `/dl/:token` | استهلاك الرابط وتنزيل البايتات — بلا جلسة، لمرة واحدة |
| `GET`/`DELETE` | `/api/files/:id` | تنزيل مباشر/حذف ملف (عضوية + اعتماد) |
| `POST` | `/api/files/:id/approve` | اعتماد ملف بعد المراجعة (Access فقط) |
| `OPTIONS` | أي مسار | CORS preflight → `204` |

---

## 4. النشر

### 4.1 المتطلبات
- حساب Cloudflare (الطبقة المجانية تكفي).
- Node.js 20+ محلياً.

### 4.2 الخطوات

```bash
cd workers/sr-lead-capture
npm install

# 1) تسجيل الدخول
npx wrangler login

# 2) نشر الـ Worker
npx wrangler deploy
```

سيطبع Wrangler عنواناً مثل:
`https://sr-lead-capture.<subdomain>.workers.dev`

> **مهم:** هذا العنوان مؤقت. لأن رابط العملاء في `js/sr-lead-dispatcher.js`
> يشير إلى `https://api.sr-coresync.com/lead`، نضبط النطاق التالي.

### 4.3 الأسرار (Secrets)

```bash
npx wrangler secret put NOTIFY_EMAIL         # بريد استقبال التنبيهات
npx wrangler secret put RESEND_API_KEY       # تنبيه بريدي عبر Resend (اختر واحداً)
npx wrangler secret put BREVO_API_KEY        # تنبيه بريدي عبر Brevo  (اختر واحداً)
npx wrangler secret put LEAD_WEBHOOK_URLS    # اختياري: روابط Make / n8n / Sheets
npx wrangler secret put EMAIL_WEBHOOK_URL    # اختياري: endpoint يرسل البريد
npx wrangler secret put ACCESS_TEAM_ISSUER   # مثال: https://<team>.cloudflareaccess.com
npx wrangler secret put ACCESS_AUDIENCE      # AUD tags مفصولة بفواصل لكل تطبيق مسار إداري
npx wrangler secret put ACCESS_ADMIN_EMAILS  # عناوين مسموحة مفصولة بفواصل
```

أنشئ تطبيقات Cloudflare Access لمسارات الإدارة فقط، ثم خزّن قيم الجهة المصدرة
وكل قيم `AUD` مفصولة بفواصل وقائمة البريد عبر Wrangler secrets. يقبل الـWorker
أي `AUD` موجود في القائمة ويتحقق من توقيع
`Cf-Access-Jwt-Assertion` و`iss` و`aud` و`exp` و`nbf`، ثم يطابق البريد مع
القائمة الخادمية. عند غياب الإعدادات يرفض هذه المسارات بـ503. لا تضع JWT أو قيم
التهيئة في GitHub Pages أو واجهة العميل. هذه حماية لمسارات الإدارة المحددة؛
مصادقة العملاء وتفويض العضوية على مستوى كل مشروع ما زالا مطلوبين قبل إطلاق
بوابة الملفات الخاصة.

**لا تحمِ Worker كله خلف Access حالياً**؛ هذا سيمنع وصول العملاء إلى `POST /lead`
والمسارات العامة الأخرى. احمِ فقط هذه الأنماط في تطبيقات Access: `/admin*`,
`/api/admin/*`, `/digest*`, `/api/digest*`, `/notify/*`, `/api/notify/*`,
`/mail/*`, `/api/mail/*` على `sr-lead-capture.sr-coresync.workers.dev`. استخدم
سياسة `Allow` لبريد المالك والموظفين، ثم أضف قيمة `AUD` لكل تطبيق إلى
`ACCESS_AUDIENCE` مفصولة بفواصل. لوحة المراجعة تُفتح على
`https://sr-lead-capture.sr-coresync.workers.dev/admin` — لا توجد لها نسخة على
GitHub Pages، وطلبها بلا Access يعيد 401/503.

ترتيب إرسال البريد: `SEND_EMAIL` (Cloudflare Email Routing) ← `RESEND_API_KEY`
← `BREVO_API_KEY` ← `EMAIL_WEBHOOK_URL`. أول خيار متاح يُستخدم فقط.

**متى يعمل `SEND_EMAIL`؟** بعد نقل النطاق إلى Cloudflare وتفعيل Email Routing؛
وقتها لا تحتاج أي مزوّد خارجي ولا أي مفتاح API.

### 4.4 مساحة تخزين KV (موصى به)

```bash
npx wrangler kv namespace create LEADS
```

ثم ضع المعرّف المُعاد في `wrangler.toml`:

```toml
[[kv_namespaces]]
binding = "LEADS"
id = "<YOUR_KV_NAMESPACE_ID>"
```

### 4.5 نطاق مخصص (api.sr-coresync.com)

**الخيار (أ) — نطاق فرعي (موصى به، لا يلمس Pages):**

1. في لوحة Cloudflare ← `Workers & Pages` ← `sr-lead-capture` ← `Settings` ← `Triggers`
2. `Add Custom Domain` ← `api.sr-coresync.com`
3. فعّل Auto DNS.

**الخيار (ب) — نفس النطاق (يتطلب Cloudflare أمام Pages):**

في `wrangler.toml`:
```toml
routes = [
  { pattern = "sr-coresync.com/api/*", zone_name = "sr-coresync.com" }
]
```
> هذا الخيار يتطلّب أن يكون `sr-coresync.com` مُداراً عبر Cloudflare (برتقالي)
> مع إعادة توجيه GitHub Pages. **الأكثر تعقيداً — استخدم الخيار (أ).**

### 4.6 اختبار سريع

```bash
curl -X POST https://api.sr-coresync.com/lead \
  -H 'Content-Type: application/json' \
  -H 'Origin: https://sr-coresync.com' \
  -d '{"clientName":"Test Lead","email":"test@example.com","companyName":"QA","notes":"smoke test","language":"en"}'
```

الاستجابة المتوقعة:
```json
{ "status": "success", "leadId": "LEAD-SR-20261021-A1B2", "recorded": true, "dispatched": 1 }
```

### 4.7 إرسال العقد بالبريد (`POST /contract`)

يرسل نص العقد كاملاً في جسم الرسالة **مع ملف PDF مرفق**، ويتجنّب رابط Gmail
الطويل الذي كان يجمّد المتصفح.

```bash
curl -X POST https://sr-lead-capture.sr-coresync.workers.dev/contract \
  -H 'Content-Type: application/json' \
  -H 'Origin: https://sr-coresync.com' \
  -d '{"to":"mudar@nlbilarabi.nl","subject":"العقد OF-2026-1021","text":"<نص العقد>","contractRef":"OF-2026-1021","attach":true}'
```

- المستقبِل يجب أن يكون داخل `CONTRACT_RECIPIENTS` وإلا يُرفض بـ 403.
- ملف الـPDF يُقرأ من KV بالمفتاح `contract:<ref>` (Base64).
- لتوليد PDFs وتحديثها بعد أي تغيير في صفحات العقد:

```bash
node scripts/generate_contract_pdfs.mjs <outDir>
# ثم ارفع كل ملف بعد تحويله إلى Base64:
node "node_modules/wrangler/bin/wrangler.js" kv key put "contract:OF-2026-1021" \
  --path <outDir>/OF-2026-1021.b64 --namespace-id <ID> --remote
```

- يتطلب مزوّد بريد مُهيّأ (`SEND_EMAIL` أو `RESEND_API_KEY` أو `BREVO_API_KEY`)،
  وإلا يعيد `502` مع `reason: no-email-provider`.

### 4.8 سجل الموافقة (`POST /consent`)

- الغرض من قائمة مغلقة: `contact-form` · `store-intake` · `ai-transcription` ·
  `ai-translation` · `ai-summary`. أي غرض آخر يُرفض بـ422.
- يتطلب `policyVersion` (إصدار السياسة الذي رآه الزائر) و`granted` منطقياً.
- يُخزَّن في KV تحت `consent:<id>` لمدة 30 يوماً: الغرض، إصدار السياسة، القرار،
  اللغة، ورابط الصفحة فقط. **لا IP ولا User-Agent ولا نص حر.**
- إذا غاب ربط KV أو فشلت الكتابة يعيد 503 مع `recorded:false` — لا يدّعي نجاحاً
  لأن العميل سيتوقف عن إعادة المحاولة.
- نموذج التواصل يرسل الموافقة داخل طلب العميل (`consent`)، فيُخزَّن السجل مربوطاً
  بـ`leadId`، ويعيد الطلب `consentRecorded`.
- البيانات لا تُخزَّن في الصفحة: لوحة `/admin` تقرأها من المسارات المحمية.

### 4.9 مساعد الاستقبال (المرحلة 3 — الشريحة النصية)

سؤال واحد في كل مرة، بلا نموذج طويل. الأسئلة الثلاثة الأولى مشتركة (`goal`، `current`،
`deadline`)، والرابع يحدّد البطاقة من البطاقات التسع — فلا يُسأل الزائر تسعة أسئلة.

- **كلمات العميل منفصلة عن استنتاجاتنا:** كل إجابة تُخزَّن بـ`source` = `client`،
  والخدمة المستنتجة تُخزَّن بـ`source` = `inferred` وتظهر أولاً في المسودة موسومة
  «استنتاج منّا — صحّحه».
- **لا تسعير قبل التأكيد:** `POST /confirm` يرفض مسودة ناقصة بـ409 ويسمّي السؤال
  المتبقي، ويُسجّل `confirmed_at`. المسودة المؤكدة لا تقبل إجابات جديدة.
- **اللغة:** `ar` و`en` مكتوبتان يدوياً. أي لغة أخرى تحصل على الإنجليزية مع
  `languageFallback: true`، لأن سؤالاً آلي الترجمة لا يمكن أن يُبنى عليه قرار.
- **الصوت والملفات:** `501` مع `textAlternative` بدل ادّعاء قبول صوت لا نعالجه.
- **الحفظ:** D1 في `intake_drafts` و`intake_answers`؛ الوصول بكوكي `__Host-sr_intake`
  (HttpOnly/Secure/SameSite=Lax) لمدة 30 يوماً، ويُخزَّن هاش الرمز فقط.

### 4.10 بوابة العميل وطبقة المشاريع (المرحلة 2 — معطّلة افتراضياً)

لا شيء في هذا القسم يعمل حتى `PROJECTS_ENABLED=1`. الخطوات بالترتيب:

1. طبّق `migrations/0003_project_intake_foundation.sql` ثم
   `0004_client_identity.sql` على D1.
2. أنشئ حاوية R2 **خاصة** وضع الربط `FILES` في `wrangler.toml`.
3. `npx wrangler secret put SESSION_SECRET` بقيمة عشوائية لا تقل عن 32 حرفاً.
4. أضف `PROJECTS_ENABLED = "1"` وربط R2، وفعّل `[triggers]` اليومي.
5. أعد النشر، ثم افتح `/portal`.

النموذج:
- **العميل:** بريد + رمز لمرة واحدة (10 دقائق، 5 محاولات، 5 رموز/ساعة للبريد).
  لا كلمة مرور ولا حساب لدى مزوّد خارجي.
- **الموظف:** Cloudflare Access؛ العضوية بمفتاح `cf-access` + البريد المتحقق.
- **الجلسة:** كوكي `__Host-sr_session` (HttpOnly/Secure/SameSite=Lax) لمدة 12 ساعة،
  ويُخزَّن هاش القيمة فقط.
- **التفويض:** صف عضوية نشط لكل مشروع. غير العضو يحصل على 404 لا 403 — لا كشف
  لوجود المشروع.
- **الملفات:** R2 خاص، مفتاح عشوائي لا يحمل اسم العميل، حالة `quarantined` حتى
  اعتماد الموظف، حد 8MB وأنواع محددة (PDF/PNG/JPEG/WebP/TXT/DOCX/XLSX).
- **فحص الرفع (بنيوي، بلا مزوّد خارجي):** يطابق البايتات الأولى النوع المعلن، ويرفض
  OOXML يحمل `vbaProject.bin`، وPDF فيه `/JavaScript` أو `/Launch` أو `/OpenAction`
  أو `/EmbeddedFile`، ونصاً متنكّراً في هيئة HTML، وتوقيع EICAR. الرفض 422 مع
  `detail` عربي يشرح ما يجب فعله. ما يمرّ يبقى محجوراً — لا اعتماد آلي.
- **التنزيل برابط لمرة واحدة:** `POST /api/files/:id/link` يعيد `/dl/<64 hex>`
  صالحاً خمس دقائق ومُحرَقاً عند أول استخدام. يُخزَّن SHA-256 للرمز فقط، فالنسخة
  المسروقة من قاعدة البيانات لا تعطي رابطاً عاملاً. البايتات لا تمرّ بسجل المتصفح
  ولا بترويسة المرجع (`Referrer-Policy: no-referrer`).
- **السجل:** من رفع/فتح/نزّل/حذف/اعتمد — بلا محتوى ولا رابط كامل.
- **الاحتفاظ:** الملفات 90 يوماً، المشاريع 180 يوماً، ثم تُوسم `deletion-pending`.

**التحقق المحلي:** `node scripts/test_projects_staging.mjs` ينفّذ الترحيلات فعلياً على
SQLite في الذاكرة (محوّل D1 + حاوية R2 + بريد ملتقط) ويمرّ بالمسار كاملاً — 58 فحصاً،
منها رفض الأنواع المتنكّرة، وإحراق الرابط بعد استخدام واحد، وتحقّق أن الرفض لا يترك صفاً.
يحتاج Node 24 (أو 22 مع `--experimental-sqlite`).

**غير منفّذ بعد:** فحص برمجي حقيقي للبرمجيات الخبيثة (الفحص الحالي بنيوي)، وإلغاء
رابط صادر قبل استهلاكه، وواجهة كاملة لإدارة الأعضاء (نموذجان في `/admin`).

---

## 5. سجل المراقبة

```bash
npx wrangler tail
```

---

## 6. متغيرات البيئة

| المتغير | النوع | الوصف |
|---|---|---|
| `ALLOWED_ORIGINS` | var | النطاقات المسموح لها بـ CORS (مفصولة بفاصلة) |
| `LEAD_WEBHOOK_URLS` | secret | روابط relay (Make / n8n / Sheets) |
| `NOTIFY_EMAIL` | secret | بريد الاستقبال |
| `MAIL_FROM` | var | مرسل البريد |
| `RESEND_API_KEY` | secret | مفتاح Resend لإرسال التنبيهات |
| `BREVO_API_KEY` | secret | مفتاح Brevo لإرسال التنبيهات |
| `EMAIL_WEBHOOK_URL` | secret | مُرحِّل بريد اختياري |
| `SEND_EMAIL` | binding | إرسال عبر Cloudflare Email Routing (بعد نقل النطاق) |
| `LEADS` | KV | تخزين العملاء المحتملين + سجل الموافقة |
| `PROJECTS_ENABLED` | var | `1` يفعّل البوابة وطبقة المشاريع؛ معطّل افتراضياً |
| `SESSION_SECRET` | secret | مفتاح HMAC للرموز والجلسات (≥32 حرفاً) |
| `FILES` | R2 | حاوية خاصة لملفات المشاريع |

---

## 7. الحماية المطبَّقة

| الحماية | التفصيل |
|---|---|
| CORS | قائمة بيضاء صريحة للنطاقات + `Vary: Origin` |
| تحديد الحجم | 16 KB كحد أقصى للـ body |
| تحديد المعدّل | 8 طلبات / 10 دقائق لكل (IP + User-Agent)، مُخزَّن في KV |
| Honeypot | الحقل `website` — يُقبل بصمت دون تخزين إن كان ممتلئاً |
| التنقية | إزالة وسوم HTML، قطع النصوص الطويلة، رفض الروابط غير http(s) |
| عدم التسريب | لا تُعاد أي بيانات مدخلات في الاستجابة |
| الموافقة | غرض مغلق + إصدار سياسة + قرار فقط؛ بلا IP أو بصمة متصفح |
| العضوية | كل مسار مشروع يتحقق من صف عضوية نشط؛ غير العضو 404 |
| الملفات | حاوية خاصة + مفتاح عشوائي + حجر قبل الاعتماد + حد حجم ونوع |
| التحقق | اسم (≥2 حرف) + قناة اتصال واحدة على الأقل (بريد أو هاتف) |

---

## 8. بنية المشروع

```
workers/
├── sr-lead-capture/          ← هذا الـ Worker
│   ├── src/index.js          ← المعالج الرئيسي
│   ├── wrangler.toml         ← إعدادات النشر
│   ├── package.json
│   └── .dev.vars.example     ← نموذج الأسرار للتطوير
├── config/                   ← إعدادات خادمية (غير منشورة)
│   ├── lead-webhook-config.json
│   ├── payment-gateways.json
│   ├── dns-records.json
│   └── BIND_ZONE_FILE.txt
├── lib/                      ← وحدات Node للجهة الخلفية (مرجعية)
│   ├── email-notification-service.js
│   └── payment-webhook-service.js
└── legacy/                   ← بوابة PHP القديمة (مرجعية، غير منشورة)
    └── lead-capture.php
```

> مجلد `workers/` بالكامل **مستبعَد من النشر** على GitHub Pages
> (انظر `.github/workflows/deploy-pages.yml`).

---

## 9. فحص كائنات R2 يدوياً — تحذير `--remote`

في Wrangler 4.152 تعمل أوامر `r2 object get|put|delete` افتراضياً على **محاكاة
محلية** (`.wrangler/state`)، لا على الحاوية الحقيقية. أي فحص بلا `--remote`
يردّ «The specified key does not exist» لكائن موجود وسليم — حدث ذلك فعلاً
[2026-12-07] فبدا التخزين معطوباً وهو سليم.

```sh
node node_modules\wrangler\bin\wrangler.js r2 object get \
  "sr-coresync-project-files/<object_key>" --file out.bin --remote
```

`r2 object list` غير موجود في هذه النسخة. لتعداد الكائنات اقرأ المفاتيح من D1
(`project_files.object_key` أو `intake_files.object_key`) ثم افحصها بالمفتاح.

---

**التاريخ:** الجمعة، 04 ديسمبر 2026 — تحديث تثبيت الأساس (احتواء التسريب + لوحة العامل)
