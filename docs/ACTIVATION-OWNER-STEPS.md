# تفعيل البوابة — خطوات المالك

> آخر تحديث: 2026-12-05 · الحالة: منشور، ومحجوب خلف Access، و R2 غير مُفعَّل.

## الصورة في ثلاث جمل

1. الكود والعامل **منشوران** على `https://sr-lead-capture.sr-coresync.workers.dev`.
2. قاعدة البيانات **جاهزة**: الترحيلات `0003`–`0007` مطبَّقة (17 جدولاً).
3. العقبتان: **Access يحمي المضيف كله** (فالعميل لا يصل بوابته)، و**R2 غير مُفعَّل**
   (فلا ملفات ولا تسجيلات صوتية).

## لماذا Access مشكلة، بالضبط

تصميم هذه البوابة يقوم على فصلين:

| من | كيف يُتحقق من هويته | أين |
|---|---|---|
| الفريق (أنت والموظفون) | Cloudflare Access، بريد في قائمة مسموحة | `/admin` و`/api/admin/*` |
| العميل | رمز لمرة واحدة إلى بريده، ثم جلسة `__Host-sr_session` | `/portal` · `/intake` · `/dl/*` |

الآن تطبيق Access يغطي `/*` — كل شيء. فالعميل الذي يفتح `/portal` يُحوَّل إلى صفحة
دخول Cloudflare يطلب حساباً لا يملكه، ورابط التنزيل المؤقت `/dl/<token>` لا يعمل
عنده أبداً.

**الحل:** Access يغطي مسارين فقط، والباقي يبقى عاماً ويحميه نظام الجلسة الداخلي.

## الحقيقة التقنية التي تسهّل الأمر

لوحة Access الحالية تسمح بـ**حتى خمسين وجهة (Destination) داخل تطبيق واحد**، لكل
وجهة مضيفها ومسارها. فالحل ليس تطبيقين ولا معرّفين:

> **عدّل وجهات التطبيق القائم: احذف الوجهة الفارغة المسار (= `/*`)، وأضف وجهتين
> لمسارات الفريق.** نفس التطبيق ⇒ نفس `AUD` ⇒ **لا تغيير في الأسرار ولا إعادة نشر.**

> ⚠️ في حقل **Path** لا تكتب شرطة في البداية: الواجهة تضيفها. اكتب `admin*` لا `/admin`.

## أ) تعديل تطبيق Access (خطوات اللوحة)

### كيف تعرف التطبيق المسؤول بيقين — لا بالاسم

طلبٌ إلى `/portal` يعيد تحويلاً يحمل معرّف التطبيق (`aud`) في وسيط `meta`. استخرجته
من الموقع الحيّ:

```
Application Audience (AUD): e320b37157cdc2055cdb94dc31b475374aea44e1aa3177e030efcabf33d55d6b
Hostname:                   sr-lead-capture.sr-coresync.workers.dev
```

1. افتح <https://one.dash.cloudflare.com> ← **Access controls** ← **Applications**.
2. افتح كل تطبيق ← تبويب **Overview** ← قارن **AUD** بالرقم أعلاه.
   التطبيق الذي يطابقه هو الذي يحجب البوابة. (غالباً هو نفسه المفتوح عندك الآن —
   لقطتك تُظهر مضيف الاختبار `-test`، فمرّر قائمة **Destinations** للأسفل.)
3. تبويب **Destinations**.
4. احذف الصف الذي **Subdomain = `sr-lead-capture`** (بلا `-test`) و**Path فيه فارغ** —
   هذا هو `/*` الذي يحجب كل شيء. لا تحذف صفوف `sr-lead-capture-test` إن كانت لاختبار
   آخر.
5. اضغط **Add destination** (أو أضف صفاً) واملأ:

| Subdomain | Domain | Path |
|---|---|---|
| `sr-lead-capture` | `sr-coresync.workers.dev` | `admin*` |
| `sr-lead-capture` | `sr-coresync.workers.dev` | `api/admin/*` |

6. **Save**.

بعد الحفظ يصبح: `/admin` و`/api/admin/*` خلف Access (للفريق)، و`/portal` و`/intake`
و`/dl/*` و`/auth/*` **عامة** ويحميها نظام الجلسة الداخلي.

7. تحقّق فوراً:

```bash
bash scripts/activate_projects.sh --verify-only
```

## ما لم يعد مطلوباً

- **لا حاجة لمعرّفَي AUD ولا لضبط `ACCESS_AUDIENCE`** — التطبيق واحد فمعرّفه واحد،
  وهو مضبوط أصلاً.
- **لا حاجة لإعادة نشر العامل.**
- لا تحذف التطبيق؛ لو حذفته لانقطع وصولك إلى `/admin` حتى تُنشئ غيره.

## ب) جمع المعرّفين (AUD)

لكل تطبيق: افتحه ← تبويب **Overview** ← انسخ **Application Audience (AUD) Tag**.
سيكون لديك معرّفان، كل واحد 64 حرفاً.

## ج) حذف التطبيق القديم الذي يغطي كل شيء

1. **Access controls** ← **Applications**.
2. ابحث عن التطبيق الذي مساره `/*` (اسمه على الأغلب `sr-lead-capture` أو مشابه).
3. **لا تحذفه** أولاً — بل **عدّله**: امسح محتوى حقل **Path** واكتب `/admin`
   … وهذا سيتعارض مع التطبيق الجديد.
   **الأفضل:** احذفه (⋮ ← Delete) بعد التأكد أن التطبيقين الجديدين يعملان:
   افتح `/admin` في نافذة خاصة — يجب أن تظهر صفحة دخول Access ثم اللوحة.

## د) وضع المعرّفين في العامل

أرسل لي المعرّفين وأنا أضبطهما، أو نفّذها بنفسك:

```bash
cd "D:\I-Ai\App\S&R CoreSync\Project\workers\sr-lead-capture"
node node_modules\wrangler\bin\wrangler.js secret put ACCESS_AUDIENCE
# الصق: AUD_ADMIN,AUD_ADMIN_API   (فاصلة بلا مسافة)
```

لا حاجة لإعادة نشر: السرّ يُقرأ وقت التشغيل.

## هـ) تفعيل R2

1. <https://dash.cloudflare.com> ← **Storage & databases** ← **R2** ← **Overview**.
2. **Complete the checkout flow** — إضافة اشتراك R2 (الخطة المجانية تكفي؛ يطلب بطاقة
   حتى لو لم تتجاوز الحد المجاني).
3. أبلغني، وأنا أنشئ الحاوية وأربطها وأعيد النشر:

```bash
node node_modules\wrangler\bin\wrangler.js r2 bucket create sr-coresync-project-files
```

ثم أُعيد فتح `[[r2_buckets]]` في `wrangler.toml` وأنشر.

---

# الخيار الثاني: تعطيني صلاحية وتنفّذها أنا

## ما أحتاجه بالضبط

**Cloudflare API Token** (لا كلمة مرور الحساب، لا Global API Key):

<https://dash.cloudflare.com/profile/api-tokens> ← **Create Token** ← **Custom token**

| Scope | Permission |
|---|---|
| Account · **Access: Apps and Policies** | **Edit** |
| Account · **Workers R2 Storage** | **Edit** |
| Account · **Workers Scripts** | **Edit** |
| Account · **D1** | **Edit** |
| Account · **Account Settings** | **Read** |

**Account Resources:** حسابك فقط (`Salim.grav@gmail.com's Account`).
**TTL:** ضع تاريخ انتهاء (يوم أو يومان) — لا «بلا انتهاء».

## ما سأفعله به

1. أقرأ تطبيق Access الحالي وأضيّق مساره إلى `/admin`، وأنشئ `/api/admin/*`.
2. أقرأ معرّفي `AUD` وأضبط `ACCESS_AUDIENCE`.
3. أتحقق أن `/portal` و`/intake` و`/dl/*` صارت `200` لا `302`.
4. أنشئ الحاوية، أفتح `[[r2_buckets]]`، أنشر، وأشغّل الفحوص الخمسة.
5. أحذف التوكِن من أي مكان استُخدم فيه… لا أستطيع حذفه من حسابك — **تدوّره أنت**.

## ما لا أستطيع فعله حتى بالتوكن

- **إتمام الدفع لتفعيل R2**: الاشتراك يمرّ بـcheckout فيه بطاقة. التوكن لا يملأ نموذج
  دفع. هذا الجزء يبقى لك حتماً.
- **قراءة أسرارك الحالية**: الأسرار write-only؛ لا أرى `ACCESS_ADMIN_EMAILS` لأخبرك
  بالبُرد الموجود فيه. أستطيع أن أضبط التطبيق على بريد تحدده أنت.

## تحذير أمني صريح

توكِن يُلصق في محادثة يبقى في سجلها. لذلك:
- أنشئه بـ**TTL قصير** وبأقل الصلاحيات في الجدول أعلاه.
- بعد انتهاء العمل: **Roll / Delete** من نفس الصفحة.
- لا تشارك Global API Key إطلاقاً، ولا كلمة مرور الحساب.

---

# التحقق بعد أي من الخيارين

```bash
cd "D:\I-Ai\App\S&R CoreSync\Project"
& "C:\Program Files\Git\bin\bash.exe" scripts/activate_projects.sh --verify-only
```

النتيجة المطلوبة:

| المسار | المتوقع |
|---|---|
| `/portal` | `200` |
| `/intake` | `200` |
| `/api/projects` | `401` (بلا جلسة) |
| `/api/intake/file` | `501` (بديل نصي مقصود) |
| `POST /api/intake/start` | `201` مع `drf_…` |
| `/admin` | صفحة دخول Access |

## ما يبقى بعده

- فتح PR على GitHub (`gh auth login` ثم أنشئه) لتعمل CI كاملة على الفرع.
- مراجعة اللغات الأربع `ckb · ku · ga · mt` بناطق.
- فحص فيروسات حقيقي (الحالي بنيوي، ومعلن كذلك في صفحة الخصوصية).
