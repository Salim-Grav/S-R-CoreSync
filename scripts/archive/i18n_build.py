#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_build.py — سكريبت البناء الآلي للترجمات من ملفات JSON المنفصلة لكل لغة

النهج: يقرأ كل لغة من ملفها الخاص في i18n/locales/<lang>.json
ويستبدل النصوص في صفحات HTML المقابلة.

يقرأ:
  - i18n/locales/<lang>.json  (مصدر الحقيقة للغة واحدة: key=nص源, value=النص المترجم)
  - <lang>/*.html             (صفحات اللغة المستهدفة)

يكتب:
  - <lang>/*.html             (محدثة بالنصوص المترجمة)

الاستخدام:
  python scripts/i18n_build.py --write   # تحديث جميع صفحات اللغات
  python scripts/i18n_build.py --check   # التحقق فقط دون تعديل
  python scripts/i18n_build.py --lang tr # لغة واحدة فقط
"""

from pathlib import Path
import json
import sys
import argparse

ROOT = Path(__file__).resolve().parent.parent
LOCALES_DIR = ROOT / "i18n" / "locales"

# اللغات الـ 29 المدعومة (من site.config.json)
LOCALES = [
    "ar", "en", "nl", "de", "fr", "tr", "es", "it", "pt",
    "bg", "cs", "da", "el", "fa", "et", "fi", "ga", "hr", "hu",
    "ku", "lt", "lv", "mt", "no", "pl", "ro", "sk", "sl", "sv", "ckb",
]


def load_locale(lang: str) -> dict:
    """تحميل ملف ترجمة لغة واحدة من i18n/locales/<lang>.json"""
    path = LOCALES_DIR / f"{lang}.json"
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8", errors="replace"))


def build_replacement_map(locale: dict, target_lang: str):
    """
    يبني خريطة استبدال: النص المصدر -> النص المترجم للغة المستهدفة
    locale = { "النص العربي": "النص المترجم", ... }
    """
    replacements = {}
    for source_text, target_text in locale.items():
        source_text = source_text.strip()
        target_text = target_text.strip()
        if not target_text:
            continue
        if source_text == target_text:
            continue
        if source_text:
            replacements[source_text] = target_text

    # ترتيب الأطوال من الأطول للأقصر لتجنب استبدال جزئي لنص طويل بنص قصير
    sorted_repls = sorted(replacements.items(), key=lambda x: -len(x[0]))
    return sorted_repls


def apply_replacements(content: str, replacements, dry_run=True):
    """
    يطبق الاستبدالات على محتوى HTML
    """
    changes = 0
    new_content = content

    for source_text, target_text in replacements:
        if source_text in new_content:
            count = new_content.count(source_text)
            if not dry_run:
                new_content = new_content.replace(source_text, target_text)
            changes += count

    if not dry_run and changes > 0:
        return new_content, changes
    return content, changes


def process_file(lang: str, dry_run=True):
    """معالجة جميع ملفات HTML في مجلد لغة واحد"""
    lang_dir = ROOT / lang
    if not lang_dir.is_dir():
        return lang, "missing", 0, []

    html_files = sorted(lang_dir.glob("*.html"))
    if not html_files:
        return lang, "missing", 0, []

    locale = load_locale(lang)
    if not locale:
        return lang, "no-locale", 0, []

    replacements = build_replacement_map(locale, lang)
    total_changes = 0
    updated_files = []

    for html_path in html_files:
        content = html_path.read_text(encoding="utf-8", errors="replace")
        new_content, changes = apply_replacements(content, replacements, dry_run)

        if not dry_run and changes > 0:
            html_path.write_text(new_content, encoding="utf-8")
            total_changes += changes
            updated_files.append(html_path.name)

    if not dry_run and total_changes > 0:
        return lang, "updated", total_changes, updated_files
    elif dry_run:
        return lang, "check", total_changes, updated_files
    else:
        return lang, "ok", total_changes, updated_files


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true", help="تحديث ملفات HTML")
    ap.add_argument("--check", action="store_true", help="التحقق فقط دون تعديل")
    ap.add_argument("--lang", help="لغة واحدة فقط (مثال: tr)")
    a = ap.parse_args()

    dry_run = not a.write

    langs = [a.lang] if a.lang else LOCALES

    print(f"{'='*70}")
    print(f"البناء الآلي للترجمات - {'وضع التعديل' if not dry_run else 'وضع الفحص'}")
    print(f"{'='*70}\n")

    total_changes = 0
    total_processed = 0

    for lang in langs:
        lang = lang.strip()
        if lang not in LOCALES:
            print(f"⚠️  لغة غير مدعومة: {lang}")
            continue
        result, state, changes, updated_files = process_file(lang, dry_run=dry_run)
        total_changes += changes
        total_processed += 1
        icon = "✅" if state in ("ok", "check") else (("🛠️" if state == "updated" else "❌"))
        files_info = f" ({', '.join(updated_files[:3])}{'...' if len(updated_files) > 3 else ''})" if updated_files else ""
        print(f"{icon} {lang}: {state} ({changes} استبدال){files_info}")

    print(f"\n{'='*70}")
    print(f"المجموع: {total_changes} استبدال عبر {total_processed} لغة")
    print(f"{'='*70}")

    if dry_run and total_changes > 0:
        print("\n💡 شغّل 'python scripts/i18n_build.py --write' لتطبيق التغييرات")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
