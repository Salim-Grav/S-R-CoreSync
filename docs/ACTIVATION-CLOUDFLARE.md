# تفعيل طبقة المشاريع ومساعد الاستقبال على Cloudflare

> **الغرض:** تحويل المسارات المبنيّة (المرحلتان ٢ و٣) من معطّلة إلى عاملة، بأقل عدد خطوات،
> وبترتيب لا يترك البوابة في حالة نصف مفعّلة.
>
> **الحالة الآن:** كل المسارات الجديدة تُرجع `503` لأن `PROJECTS_ENABLED` غير مضبوط.
> الموقع العام لم يتغيّر، ولا ترحيلات مطبَّقة، ولا حاوية R2 منشأة.
>
> **الوقت المتوقع:** 15–20 دقيقة. **الصلاحية المطلوبة:** عضو في حساب Cloudflare يملك
> Workers وD1 وR2 لهذا المشروع.

---

---

## 0. أداة التنفيذ (اقرأ هذا أولاً)

لا تنفّذ الخطوات يدوياً سطراً سطراً — هناك سكربت يفحص قبل أن يكتب:

```bash
bash scripts/activate_projects.sh                    # وضع جاف: يطبع كل أمر ولن يلمس شيئاً
bash scripts/activate_projects.sh --apply --enable-flags
bash scripts/activate_projects.sh --verify-only      # الفحوص الخمسة فقط
```

يفشل عند **أول** عقبة حقيقية ولا يكمل. وهذا ليس ترفاً: أول تشغيل حقيقي كشف ثلاثة
أعطال لم تكن في هذا الدليل أصلاً.

### ما كشفه التشغيل الأول (2026-12-05)

| ما ظننّاه | ما ظهر فعلاً |
|---|---|
| `npx wrangler` يعمل | يفشل على ويندوز بخطأ مسار (`D:\I-Ai\App\wrangler\bin\wrangler.js`)، فالسكربت صار يستدعي `node node_modules/wrangler/bin/wrangler.js` |
| فحص المصادقة يكفي | كان يطبع `[ok]` لأداة **لم تعمل إطلاقاً** — إيجابية كاذبة أُصلحت |
| R2 جاهز | **R2 غير مُفعَّل على الحساب** (كود Cloudflare `10042`) |
| التوكن يملك كل شيء | يملك `d1:write` و`workers:write` و`secrets_store:write` — **ولا يملك نطاق R2** |

### الخطوة التي كانت ناقصة: تفعيل R2

R2 مفتاح مستقل عن اشتراك Workers. قبل أي حاوية:

1. افتح <https://dash.cloudflare.com/?to=/:account/r2>
2. فعّل R2 (يقبل الشروط، وقد يطلب بطاقة — الخطة المجانية تكفي للبداية).
3. أعد تسجيل الدخول ليمنح التوكن نطاق R2:
   ```bash
   node node_modules/wrangler/bin/wrangler.js login
   ```
4. تحقّق: `node node_modules/wrangler/bin/wrangler.js r2 bucket list`

بدون هذه الخطوة يفشل إنشاء الحاوية، ولن يعمل رفع الملفات ولا التسجيلات الصوتية —
لكن **النص والمشروع وبوابة العميل تعمل كلها بدونه**.

### ✅ حُلَّت [2026-12-05 14:10]: سبب الحجب كان تطبيقاً من نوع Workers

ليست المسارات ولا `/*`. التطبيق `sr-lead-capture - Cloudflare Workers` كانت وجهته
`{"type":"worker","worker_id":…}` — أي **العامل كله بلا مسارات**، ولا يمكن تضييقه.
الإصلاح: استبدال الوجهة بوجهتين عامتين `…/admin*` و`…/api/admin/*` عبر
`PUT /accounts/<acc>/access/apps/<id>` (الحقل `type` إلزامي؛ `PATCH` يرجع 405).
**بنفس التطبيق ⇒ نفس AUD ⇒ لا تغيير في `ACCESS_AUDIENCE` ولا إعادة نشر.**

كنت أظن الخطأ في إعداد `Require Access protection` — لكن ذاك يعطي صفحة `1050` لا
تحويل 302. التحويل يعني تطبيقاً مطابقاً، والـ`meta` في التحويل يحمل `aud` التطبيق،
وبه عُرف المسؤول بيقين.

### (محفوظ) العقبة السابقة: Access يغطي المضيف كله

نُشر العامل فعلاً (`PROJECTS_ENABLED=1`)، لكن **كل مسار يعيد 302 إلى صفحة دخول
Access** — بما فيها بوابة العميل وروابط التنزيل:

```
/portal      -> 302   (إلى sr-coresync.cloudflareaccess.com)
/intake      -> 302
/dl/<token>  -> 302
/api/lead    -> 302
```

هذا يعني أن العميل لا يستطيع الوصول إلى بوابته، وأن رابط التنزيل المؤقت لا يعمل
عنده أصلاً — لأنه يُطلب منه تسجيل دخول فريق، لا تسجيل دخول عميل.

**الإصلاح — تعديل وجهات تطبيق واحد (Zero Trust ← Access controls ← Applications):**

تطبيق واحد يحمل حتى خمسين وجهة. احذف الوجهة ذات المسار الفارغ (`/*`)، وأضف:

| Subdomain | Domain | Path |
|---|---|---|
| `sr-lead-capture` | `sr-coresync.workers.dev` | `admin*` |
| `sr-lead-capture` | `sr-coresync.workers.dev` | `api/admin/*` |

(بلا شرطة بادئة — الواجهة تضيفها.)

فتصبح هذه **عامة** ويحميها نظام الجلسة الداخلي:

`/portal` · `/intake` · `/api/intake/*` · `/auth/*` · `/api/projects/*` · `/dl/*`

**لا يحتاج معرّف `AUD` جديداً ولا إعادة نشر:** التطبيق واحد فمعرّفه واحد.

قاعدة الحماية التي يقوم عليها التصميم: Access للفريق، وجلسة `__Host-sr_session`
للعميل. خلطهما يجعل كل عميل يرى صفحة دخول لا يملك حساباً فيها.

**بعد التعديل، أعد الفحوص:**

```bash
bash scripts/activate_projects.sh --verify-only
```

### حالة الإنتاج الحقيقية (مُتحقَّق منها 2026-12-05)

- D1 `sr-coresync`: الترحيلات **0003–0007 مطبَّقة** (15 جدولاً)، والقديمة `leads` /
  `consents` / `payments` لم تُمس (كل الترحيلات إضافية: `CREATE` فقط، بلا `ALTER` أو `DROP`).
- الحاوية `sr-coresync-project-files`: **موجودة ومربوطة** كـ`FILES` (Standard،
  بلا واجهة عامة). الصوت مُختبَر برفع حقيقي: صف `intake_voice` + كائن في R2.
- `PROJECTS_ENABLED`: **مغلق** — كل المسارات الجديدة ما زالت `503` في الإنتاج.
- أي مسار ملفات/صوت بدون الحاوية يعيد `503 no-files-binding` صراحةً، لا خطأ غامضاً.

## 0. قبل أن تبدأ

| العنصر | القيمة في هذا المستودع |
|---|---|
| اسم العامل | `sr-lead-capture` |
| مسار العامل | `workers/sr-lead-capture` |
| قاعدة D1 | `sr-coresync` — المعرّف `d37e7e82-88cd-4ba8-b207-86b94490eff8` |
| مساحة KV | `LEADS` — المعرّف `d23f177169fb4501b854056e67d21ed5` |
| رابط العامل | `https://sr-lead-capture.sr-coresync.workers.dev` |

```bash
cd workers/sr-lead-capture
npx wrangler whoami        # يجب أن يظهر الحساب الصحيح
```

**تحقّق من الحالة الحالية** (يجب أن يفشل الآن — هذا هو المتوقع):

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://sr-lead-capture.sr-coresync.workers.dev/portal
# 503
```

---

## 1. طبّق الترحيلات بالترتيب

الترتيب إلزامي: `0005` يشير إلى `project_files` من `0003`، و`0004` ينشئ جداول الهوية التي
يستعملها `0006` عبر الـAPI فقط (لا مفتاح أجنبي بينهما، لكن الترتيب يبقي الحالة مفهومة).

```bash
npx wrangler d1 execute sr-coresync --remote --file=migrations/0003_project_intake_foundation.sql
npx wrangler d1 execute sr-coresync --remote --file=migrations/0004_client_identity.sql
npx wrangler d1 execute sr-coresync --remote --file=migrations/0005_file_links.sql
npx wrangler d1 execute sr-coresync --remote --file=migrations/0006_intake_drafts.sql
npx wrangler d1 execute sr-coresync --remote --file=migrations/0007_intake_voice.sql
```

**تحقّق:**

```bash
npx wrangler d1 execute sr-coresync --remote \
  --command "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
```

يجب أن ترى: `intake_answers`, `intake_drafts`, `file_links`, `login_codes`, `principals`,
`project_access_events`, `project_consents`, `project_files`, `project_memberships`,
`projects`, `sessions` — إضافة إلى جداول `0001`/`0002`.

> **إذا كنت طبّقت `0003` سابقاً** بنسخة لا تحتوي إجراء `scan` أو عمود `consented_by_*`،
> فالنسخة الحالية تختلف. لا تُعد تشغيل `0003` فوق جداول موجودة (سيُخطئ على الأعمدة)؛
> استخدم `ALTER TABLE` يدوياً أو أنشئ قاعدة جديدة وأعد الترحيل بالترتيب.

---

## 2. أنشئ حاوية R2 خاصة

```bash
npx wrangler r2 bucket create sr-coresync-project-files
```

**لا** تُنشئ نطاقاً عاماً (public bucket URL) ولا قاعدة CORS: كل تنزيل يمرّ عبر العامل
برابط لمرة واحدة. أي وصول مباشر من المتصفح يجب أن يبقى مستحيلاً.

---

## 3. اضبط السرّ

```bash
# 32 بايت عشوائية على الأقل. لا تضعها في أي ملف ولا في git.
python -c "import secrets;print(secrets.token_hex(32))"
npx wrangler secret put SESSION_SECRET
```

هذا المفتاح يوقّع HMAC رموز الدخول وإجابات الاستقبال. **تغييره يُبطل كل الجلسات والمسودات
المفتوحة** — وهذا مقبول قبل الإطلاق، ومكلف بعده.

---

## 4. فعّل الأوضاع في `wrangler.toml`

افتح `workers/sr-lead-capture/wrangler.toml` وأزل التعليق عن ثلاثة أشياء فقط:

```toml
PROJECTS_ENABLED = "1"

[[r2_buckets]]
binding = "FILES"
bucket_name = "sr-coresync-project-files"

[triggers]
crons = ["0 3 * * *"]
```

`crons` يشغّل `runRetention` يومياً: يحذف الجلسات المنتهية، والرموز المنتهية، وروابط
التنزيل المنتهية، وملفات تجاوزت 90 يوماً، ويوسم المشاريع التي تجاوزت 180 يوماً.
**لا تفعّله قبل الخطوة 1** وإلا فشل التنظيف على جداول غير موجودة.

---

## 5. انشر

```bash
npx wrangler deploy
```

**تحقّق بالترتيب — كل سطر يجب أن يطابق المتوقع:**

```bash
BASE=https://sr-lead-capture.sr-coresync.workers.dev

curl -s -o /dev/null -w "portal   %{http_code}\n" $BASE/portal      # 200
curl -s -o /dev/null -w "intake   %{http_code}\n" $BASE/intake       # 200
curl -s -o /dev/null -w "projects %{http_code}\n" $BASE/api/projects # 401

curl -s -o /dev/null -w "file     %{http_code}
" $BASE/api/intake/file   # 501
curl -s -X POST $BASE/api/intake/start \
  -H 'Content-Type: application/json' -d '{"language":"ar"}' | head -c 200  # 201 + سؤال أول
```

`401` على `/api/projects` صحيح: لا جلسة. أي `503` يعني أن متغيّراً أو ربطاً لم يُقرأ —
راجع `npx wrangler deployments list` وسجل العامل.

---

## 6. امنح نفسك وصول الإدارة

لوحة `/admin` تعمل فقط بعد ضبط ثلاثة متغيّرات (وسرّ لا):

```bash
npx wrangler secret put ACCESS_TEAM_ISSUER   # https://<team>.cloudflareaccess.com
npx wrangler secret put ACCESS_AUDIENCE      # AUD لتطبيق Access على /admin*
npx wrangler secret put ACCESS_ADMIN_EMAILS  # بريدك، مفصولاً بفواصل
```

في لوحة Cloudflare أنشئ تطبيق Access يغطي:

```text
sr-lead-capture.sr-coresync.workers.dev/admin*
sr-lead-capture.sr-coresync.workers.dev/api/admin/*
sr-lead-capture.sr-coresync.workers.dev/digest*
```

**لا تحمِ `/*`**: سيحجب `/lead` و`/consent` و`/intake` عن العملاء.

---

## 7. أول مشروع حقيقي — بالترتيب

1. افتح `/admin` وتحقق أنك ترى القيود والموافقات.
2. أنشئ مشروعاً: اختر الخدمة وألصق `LEAD-SR-…` إن وُجد الطلب.
3. أضف العميل بعضوية `client` ببريده.
4. أرسل له `https://sr-lead-capture.sr-coresync.workers.dev/portal` — يدخل برمز بريدي.
5. اطلب منه رفع ملف تجريبي (PDF صغير). يجب أن يظهر «قيد المراجعة».
6. اعتمده من `/admin` ثم نزّله: الرابط صالح 5 دقائق ولمرة واحدة.

---

## 7.1 طابور الصوت

عندما يسجّل عميل إجابته صوتياً:

1. يصل التسجيل إلى R2 الخاص بمفتاح عشوائي، ويُسجَّل صف `pending` في `intake_voice`.
2. افتح `/admin` ثم بطاقة **«إجابات صوتية تنتظر الكتابة»**: مشغّل وصندوق نص لكل تسجيل.
3. استمع داخل البطاقة (البث من نفس الأصل المحمي بـAccess، ولا رابط عام للتسريب).
4. اكتب ما سمعته، واضغط **«حفظ النص كإجابة العميل»**. (الأمر نفسه متاح كـ
   `POST /api/admin/intake/voice/<id>/transcript` بجسم `{"text":"..."}`.)
5. يُخزَّن النص كإجابة العميل، ويقرأها ويصححها قبل التأكيد. **القراءة ليست اختيارية** — هي البديل النصي.
6. التسجيل يُحذف بعد 30 يوماً تلقائياً في تشغيل الاحتفاظ اليومي.

> **لا تعتمد على التسجيل وحده.** العميل يرى دائماً «تستطيع كتابة إجابتك الآن»، ولا شيء يتقدّم بانتظار أحد.

## 8. ما لا يفعله هذا التفعيل

| الأمر | الحال |
|---|---|
| فحص فيروسات حقيقي | **لا.** الفحص بنيوي فقط (نوع، ماكرو، سكربت PDF، HTML متنكّر). |
| تحليل صوت آلي | **لا.** التسجيل يُحفظ في R2 الخاص ويكتبه عضو من فريقك بيده. لا مزوّد نسخ خارجي، وهذا مقصود. |
| رفع ملفات من العميل | **لا.** `/api/intake/file` تُرجع 501 عمداً؛ لا مسار آمن لإعادة ملف إلى العميل بعد. |
| نسخ احتياطي تلقائي لـD1 | **لا.** يُضبط من لوحة Cloudflare (Time Travel) أو بـ`d1 export` مجدول. |
| تصدير بيانات عميل عند الطلب | **لا.** حالياً عبر الاستعلام المباشر؛ يُستحق لاحقاً. |
| مراقبة أمنية (WAF مخصّص) | **لا.** الاعتماد على حماية Cloudflare الافتراضية. |

---

## 9. التراجع (Rollback)

```bash
# أسرع تراجع: أوقف الميزة دون لمس البيانات
# احذف PROJECTS_ENABLED من wrangler.toml ثم:
npx wrangler deploy
```

المسارات تعود `503` فوراً، والبيانات تبقى. لحذف البيانات فعلياً:

```bash
npx wrangler r2 bucket delete sr-coresync-project-files   # لا رجعة
npx wrangler d1 execute sr-coresync --remote --command "DROP TABLE project_files;"
```

---

## 10. سجل ما يجب تسجيله في `worklog.md` بعد التفعيل

- تاريخ الترحيلات ومعرّف كل تنفيذ.
- تاريخ إنشاء الحاوية واسمها.
- أن `SESSION_SECRET` مضبوط (بدون قيمته).
- نتائج أوامر التحقق الخمسة في الخطوة 5.
- أول مشروع تجريبي: هل نجح الرفع والاعتماد والتنزيل؟

بهذه القائمة يعرف أي شخص بعدك ما فُعِّل فعلاً وما بقي تنظيراً.
