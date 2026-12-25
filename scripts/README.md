# `scripts/` — فهرس الأدوات النشطة

هذا المجلد يحتوي **الأدوات النشطة فقط** التي يعتمدها CI أو تُشغَّل دوريًا.
كل سكربت لمرة واحدة (لقطات، إصلاحات، مولّدات قديمة، تجارب) نُقل إلى
[`archive/`](./archive) ولا يستورده أي سكربت نشط.

## 🌍 المسار الرسمي الوحيد للغات والصفحات

| الملف | الدور |
|---|---|
| `i18n/site.config.json` | اللغات النشطة (`ar,en,nl,de,tr`) و25 لغة مخفية، الاتجاه، الموقع |
| `i18n/published-pages.json` | قائمة الصفحات المنشورة: **30 صفحة عربية** (قائمة صريحة) + الصفحات المعتمدة لكل لغة + بدائل noindex المولّدة |
| `scripts/i18n_policy.py` | المصدر الوحيد لقراءة السياسة (اللغات، الصفحات المعتمدة، كشف العربي والتسريبات) |
| `scripts/build_i18n_pages.py` | المولّد الحتمي الوحيد لصفحات اللغات (قوالب + بدائل «غير متاحة») |
| `scripts/check_i18n.py` | بوابة CI: كل صفحة منشورة نظيفة ومفهرسة صحيحًا ولا مواد داخلية |
| `scripts/generate_i18n_sitemap.py` | يولّد `sitemap.xml` من الخريطة نفسها (`--check` في CI) |
| `scripts/check_hreflang.py` · `scripts/sentinel_i18n.py` | حوارس canonical/hreflang والسنتينل الموحد لكل طبقات اللغات |

> لا تُولَّد صفحات اللغات بأي أداة أخرى. أي صفحة غير مدرجة في
> `published-pages.json` تبقى في المستودع لكنها **لا تُنشر**. صفحات `insights/`
> لا تولَّد لها بدائل في `nl/de/tr` (غير مترجمة ولا روابط لها).

## 🚦 بوابات الجودة (CI)

| الأداة | الدور |
|---|---|
| `validate.js` | توازن وسوم HTML/CSS/JS في كل الصفحات |
| `check_inline_scripts.mjs` | صحة كل كتلة `<script>` مضمّنة وكل JSON-LD |
| `check_script_tags.py` | إصدار واحد لكل سكربت عبر الصفحات |
| `check_dock_handler.py` · `check_command_handlers.py` | كل معالج مُستدعى من الوسوم معرّف في الصفحة |
| `validate_publish_set.py` | لا مواد خادم أو مصادر/قوالب داخل ما سيُنشر |
| `prepare_publish_set.py` | يبني `_site/` وفق قواعد `publish_set.py` |
| `publish_set.py` | المصدر الوحيد لقواعد «ما يُنشر» (منها قائمة الـ30 صفحة) |
| `check_publish_set_integrity.py` | كل ملف منشور متعقّب في `HEAD` (يمنع نشر ملفات جديدة غير ملتزمة) |
| `build_csp.py --check` | تطابق بصمات CSP مع مجموعة النشر |
| `check_site_links.py` | كل مرجع محلي في `_site` موجود (0 مكسور) |
| `check_perf_budget.py` | ميزانية الأداء (نقل/طلبات/LCP) عبر Chromium |
| `browser_console_audit.mjs` · `lang_switch_e2e.mjs` | أخطاء المتصفح والطلبات الفاشلة والمعالجات الميتة وتبديل اللغة الفعلي |
| `check_header_runtime.mjs` · `check_form_runtime.mjs` · `check_responsive_runtime.mjs` | فحوص المتصفح للهيدر والنماذج والتجاوب |
| `check_locale_skeleton_parity.py` | تطابق معرّفات البنية بين الجذر واللغات (`--sync-manifest` عند تغيير بنية الجذر) |
| `check_locale_behavior_parity.py` · `check_content_depth_parity.py` · `check_language_parity.mjs` | تكافؤ السلوك والعمق واللغة |
| `audit_arabic_containment.py` · `audit_translation_leakage.py` · `audit_language_paths.py` | منع تسرّب العربية والترجمات والمسارات الخاطئة |
| `audit_js_identifiers.py` · `audit_language_api_parity.py` · `audit_secrets.py` | سلامة المعرّفات وتكافؤ الواجهات وسرية المستودع |
| `audit_dead_gateway.py` · `check_seo_assets.py` · `fix_og_locale.py --check` | البوابة الميتة وأصول SEO ووسم `og:locale` |
| `check_sr_args.py` · `i18n_project_audit.py` · `check_links.py` | وسائط `sr-args` وتقرير تدقيق المشروع وفحص الروابط |
| `test_lead_worker.mjs` · `test_projects_staging.mjs` | اختبارات Cloudflare Worker ومنصة المشاريع |
| `sync_consent_policy_version.py --check` · `build_email_templates.py` | توافق إصدار الموافقة وبناء رسائل المعاملات |

## 🎨 حزمة CSS لصفحات `index` (P2)

بدل 12–20 ورقة أنماط و13 كتلة `<style>` مضمّنة، لكل نسخة رئيسية حزمة
واحدة مُصغَّرة بـ `lightningcss`:

| المصدر (خارج النشر) | الحزمة (متعقّبة) | الصفحات |
|---|---|---|
| `src/index-css/root.css` | `css/inline-core.css` | `index.html` · `templates/index.html` |
| `src/index-css/en.css` | `css/inline-en.css` | `en/index.html` |
| `src/index-css/nl.css` | `css/inline-nl.css` | `nl/index.html` · `de/index.html` |
| `src/index-css/tr.css` | `css/inline-ltr.css` | `tr/index.html` |

- `node scripts/bundle_index_css.mjs` يكتب الحزم؛ `--check` يتحقق أن الحزم
  محدّثة وأن صفحات `index` تحمل رابط أنماط واحدًا بلا `<style>`.
- يتطلب `lightningcss` (مثبّت في `node_modules` محليًا، غير مصرّح به في
  `package.json` بعد). عند تعديل أنماط الصفحة الرئيسية: عدّل المصدر في
  `src/index-css/` ثم أعد التوليد؛ لا تُرجع كتلاً مضمّنة إلى HTML.

## ♿ الإتاحة والمراقبة الخارجية

| الأداة | الدور |
|---|---|
| `audit_a11y_axe.mjs` | فحص axe-core شامل لكل صفحات `_site` عبر Chromium؛ يلخّص المخالفات حسب القاعدة والأثر ويفشل عند `serious`/`critical` (`--limit`، `--json`، `--allow`). يعتمد `scripts/vendor/axe.min.js` |
| `crawl_live_site.py` | زاحف خارجي للموقع الحي: `sitemap.xml`، حالة كل صفحة، `lang/dir/canonical`، تسرّب العربية، اللغات المخفية، والصفحات المحذوفة. يقبل `--base-url` لفحص نسخة `_site` محليًا |

- الزاحف يعمل ضمن `.github/workflows/live-site-monitor.yml` أسبوعيًا (اثنين
  03:00 UTC) وعند الطلب، ويرفع تقرير JSON كأصل.
- `audit_a11y_axe.mjs` يُشغَّل يدويًا أو ضمن مسح مجدول؛ راجعه قبل أي إلزام.

## 🛠️ أدوات صيانة (يدوية)

| الأداة | الدور |
|---|---|
| `verify_dns_records.js` | فحص SPF/DKIM/DMARC/BIMI من DNS (`--strict`) |
| `optimize_images_webp.py` | توليد WebP للبطاقات والصور وتحويل `<img>` |
| `cleanup_test_leads.py` | تنظيف عملاء الاختبار من Worker |
| `indexnow_submit.py` | إبلاغ IndexNow بالروابط |
| `build_production.js` · `package_deployment.js` · `build.mjs` · `serve.mjs` | تجهيز/خدمة حزمة الإنتاج |
| `deploy_sovereign_multilingual.py` · `generate_international_sitemap.py` · `sync_locales.py` | أدوات توافق قديمة (الأخيرة shim لـ `generate_i18n_sitemap.py`) |

## 📦 `archive/`

~745 ملفًا (626 منها نُقلت في جولة P2) لسكربتات وبيانات قديمة: مولّدات
بوابات سابقة، `extract_inline_css.py`، `verify_live_domain.py`، إصلاحات
`fix_*`/`clean_*`، اختبارات `test_*`، لقطات `capture_*`، خرائط ترجمات.
مرجعية تاريخية فقط: لا يعتمد عليها CI ولا يستوردها أي سكربت نشط.
