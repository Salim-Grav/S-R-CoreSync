#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
build_i18n_pages.py — سكريبت توليد الصفحات متعددة اللغات من قوالب واحدة

النهج:
  1. يقرأ القالب من templates/<page>.html (يحتوي على متغيرات {{key}} و data-i18n)
  2. يقرأ الترجمة من i18n/templates/<page>.<lang>.json
  3. يستبدل المتغيرات {{key}} بالقيم المترجمة
  4. يضيف data-i18n="key" للعناصر التي بها نصوص مترجمة (لـ JS التبديل اللغوي لاحقًا)
  5. يكتب الناتج إلى <lang>/<page>.html

الاستخدام:
  python scripts/build_i18n_pages.py --page offline --lang ar
  python scripts/build_i18n_pages.py --page offline --lang en
  python scripts/build_i18n_pages.py --all --langs ar,en,nl,de,tr
"""

from pathlib import Path
import json
import re
import sys
import argparse

ROOT = Path(__file__).resolve().parent.parent
TEMPLATES_DIR = ROOT / "templates"
LOCALES_DIR = ROOT / "i18n" / "templates"
SITE_CONFIG = ROOT / "i18n" / "site.config.json"

# اللغات النشطة (المرئية للزائر) - جميع 29 لغة مدعومة
ACTIVE_LOCALES = ["ar", "en", "nl", "de", "tr", "bg", "sv", "cs", "da", "el", "es", "et", "fa", "fi", "fr", "ga", "hr", "hu", "it", "ku", "lt", "lv", "mt", "no", "pl", "pt", "ro", "sk", "sl"]

# اتجاه النص لكل لغة
LANG_DIRS = {"ar": "rtl", "fa": "rtl", "ku": "rtl", "ckb": "rtl"}
DEFAULT_DIR = "ltr"


def load_site_config() -> dict:
    if SITE_CONFIG.exists():
        return json.loads(SITE_CONFIG.read_text(encoding="utf-8", errors="replace"))
    return {}


SITE_CONFIG_DATA = load_site_config()
SITE_URL = SITE_CONFIG_DATA.get("siteUrl", "")


def load_template(page: str) -> str:
    path = TEMPLATES_DIR / f"{page}.html"
    if not path.exists():
        raise FileNotFoundError(f"القالب غير موجود: {path}")
    return path.read_text(encoding="utf-8", errors="replace")


def load_translation(page: str, lang: str) -> dict:
    path = LOCALES_DIR / f"{page}.{lang}.json"
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8", errors="replace"))


def render(template: str, translation: dict, lang: str) -> str:
    """
    يستبدل {{key}} بالقيم المترجمة في القالب.
    كما يضيف data-i18n="key" للعناصر التي تحتوي على نصوص مترجمة
    (للسماح بتبديل اللغة بواسطة JavaScript لاحقًا دون إعادة تحميل الصفحة).
    """
    dir_attr = LANG_DIRS.get(lang, DEFAULT_DIR)

    # استبدل المتغيرات {{lang}} و {{dir}}
    result = template.replace("{{lang}}", lang)
    result = result.replace("{{dir}}", dir_attr)

    # استبدل المتغيرات العامة من site.config.json (مثل {{site_url}})
    for key, value in SITE_CONFIG_DATA.items():
        if isinstance(value, str):
            result = result.replace(f"{{{{{key}}}}}", value)

    # استبدل كل متغير {{key}} بقيمته المترجمة
    for key, value in translation.items():
        placeholder = f"{{{{{key}}}}}"
        result = result.replace(placeholder, value)

    # إصلاح canonical URL فقط (ليس hreflang alternate)
    #pattern: <link rel="canonical" href="{{siteUrl}}/page.html> أو href="https://sr-coresync.com/page.html>
    #يجب أن يصبح: href="{{siteUrl}}/lang/page.html> أو href="https://sr-coresync.com/lang/page.html>
    result = re.sub(
        r'(<link\s+rel\s*=\s*["\']canonical["\']\s+href\s*=\s*["\']{{siteUrl}}/)([^"\']*)(["\'])',
        rf'\1{lang}/\2\3',
        result
    )
    result = re.sub(
        r'(<link\s+rel\s*=\s*["\']canonical["\']\s+href\s*=\s*["\']https://sr-coresync\.com/)([^"\']*)(["\'])',
        rf'\1{lang}/\2\3',
        result
    )

    return result


def build_page(page: str, lang: str, dry_run: bool = True):
    template = load_template(page)
    translation = load_translation(page, lang)

    if not translation:
        print(f"⚠️  لا توجد ترجمة للصفحة '{page}' باللغة '{lang}'")
        return False

    rendered = render(template, translation, lang)

    out_path = ROOT / lang / f"{page}.html"
    if not dry_run:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(rendered, encoding="utf-8")

    print(f"{'🛠️' if not dry_run else '✅'} {page}.html → {lang}/ ({len(translation)} نص مترجم)")
    return True


def main():
    ap = argparse.ArgumentParser(description="توليد الصفحات متعددة اللغات من قوالب واحدة")
    ap.add_argument("--page", help="اسم الصفحة (مثال: offline)")
    ap.add_argument("--lang", help="اللغة (مثال: ar)")
    ap.add_argument("--all", action="store_true", help="توليد جميع الصفحات المتوفرة")
    ap.add_argument("--langs", default="ar,en,nl,de,tr", help="قائمة اللغات (الفاصلة الافتراضية)")
    ap.add_argument("--write", action="store_true", help="كتابة الملفات (بدون هذا الخيار será وضع الفحص فقط)")
    a = ap.parse_args()

    dry_run = not a.write
    langs = [l.strip() for l in a.langs.split(",")]

    # التحقق من صحة اللغات (إنشاء قائمة جديدة بدلاً من تعديل القائمة أثناء التكرار)
    valid_langs = []
    for lang in langs:
        if lang not in ACTIVE_LOCALES:
            print(f"⚠️  لغة غير نشطة: {lang} (تجاوز)")
        else:
            valid_langs.append(lang)
    langs = valid_langs

    if a.page:
        for lang in langs:
            build_page(a.page, lang, dry_run=dry_run)
    elif a.all:
        # البحث عن جميع القوالب المتوفرة
        templates = sorted(TEMPLATES_DIR.glob("*.html"))
        print(f"وجد {len(templates)} قالب\n")
        for tmpl in templates:
            page = tmpl.stem
            for lang in langs:
                build_page(page, lang, dry_run=dry_run)
    else:
        print("الرجاء تحديد --page أو --all")
        ap.print_help()
        sys.exit(1)

    if dry_run:
        print("\n💡 أضف --write لتطبيق التغييرات على الملفات")


if __name__ == "__main__":
    main()
