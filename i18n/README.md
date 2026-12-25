# سياسة تعدد اللغات (i18n) — S&R CoreSync

هذه هي القواعد الوحيدة المعتمدة للنشر متعدد اللغات. أي سكربت أو فحص يخالفها يُعد قديمًا.

## المصدر الوحيد للحقيقة

| الملف | الدور |
|---|---|
| `i18n/site.config.json` | اللغات: المسار، الاتجاه، النشطة/المخفية. المخفية لا تُنشر إطلاقًا. |
| `i18n/published-pages.json` | الصفحات المعتمدة لكل لغة نشطة: `static` (نسخة معتمدة) و`template` (تُبنى من قالب) و`extra` (مقالات في مجلدات فرعية مثل `en/insights/`). |
| `templates/<page>.html` + `i18n/templates/<page>.<lang>.json` | قالب واحد لكل صفحة + كتالوج مفاتيح دلالية. |

اللغات النشطة الحالية: `ar` (الجذر، المصدر) و`en` و`nl` و`de` و`tr`.
بقية اللغات مخفية (`hidden: true`) ولا تدخل حزمة النشر ولا sitemap ولا hreflang.

## المولّد الرسمي الوحيد

```bash
python scripts/build_i18n_pages.py --all --langs ar,en,nl,de,tr --write   # كتابة
python scripts/build_i18n_pages.py --all --langs ar,en,nl,de,tr           # تحقق حتمي (CI)
```

- العربية في جذر الموقع ولا يُعاد توليدها إلى `ar/`.
- الصفحات المعتمدة في `template` تُبنى من القالب، وتُعاد كتابة الروابط النسبية تلقائيًا (`../css/...`)،
  وتُولَّد `canonical` و`og:url` و`hreflang` (للغات الترجمة الحقيقية فقط + `x-default`) من السياسة.
- أي صفحة أخرى في لغة نشطة تُستبدل تلقائيًا بصفحة **«غير متاحة بعد»** مترجمة، تحمل
  `noindex, follow` وروابط للرجوع للرئيسية والنسخة العربية — فلا تظهر عربية داخل لغة لاتينية
  ولا توجد روابط مكسورة.
- `scripts/sync_locales.py` أصبح شيم توافق قديم؛ `--write` يرفض العمل حتى لا يلصق الهيرو العربي مجددًا.

## الفحوص (كلها حاجزة في CI والنشر)

```bash
python scripts/check_i18n.py                 # بوابة i18n الموحدة (نصوص/SEO/حزمة النشر)
python scripts/check_hreflang.py             # canonical و hreflang للغات النشطة
python scripts/generate_i18n_sitemap.py --check
python scripts/build_i18n_pages.py --all --langs ar,en,nl,de,tr
python scripts/i18n_project_audit.py
python scripts/audit_arabic_containment.py
python scripts/audit_language_paths.py
python scripts/audit_language_purity.py
python scripts/check_language_parity.mjs
python scripts/sentinel_i18n.py --quiet
```

## حزمة النشر

`scripts/publish_set.py` يستبعد تلقائيًا:
- `templates/` و`i18n/` و`ar/` (مصادر البناء ونسخة عربية مكررة؛ `i18n/strings.json` لم يعد منشورًا).
- كل لغة مخفية، وكل صفحة غير مدرجة في `published-pages.json` داخل اللغات النشطة.
- `_redirects` يضيف إعادة توجيه `/ar/*` → `/*` واللغات المخفية → `/` لمن يستضيف Cloudflare Pages.

## إضافة لغة أو صفحة جديدة

1. أضف الترجمة الكاملة في كتالوج `template` (لا قيم فارغة، لا قيمة تساوي المفتاح، لا نص عربي في
   صفحة غير عربية، لا عناصر `{{...}}` متبقية).
2. أضف الصفحة إلى `i18n/published-pages.json` تحت اللغة.
3. أزل `hidden` عن اللغة في `site.config.json` بعد اكتمال ترجمات صفحاتها المعتمدة.
4. شغّل المولّد ثم `python scripts/check_i18n.py` ثم `python scripts/sentinel_i18n.py`.
