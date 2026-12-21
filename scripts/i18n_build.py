#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_build.py — سكريبت البناء الآلي للترجمات من مصدر الحقيقة الموحد

النهج: بدلاً من الاعتماد على XPath المطلق (الذي يختلف بين الصفحات)،
السكريبت يبحث عن النص العربي (ar) مباشرة في صفحة اللغة المستهدفة
ويستبدله بالنص المترجم من strings.json.

يقرأ:
  - i18n/strings.json   (مصدر الحقيقة: key=XPath, value={kind, ar, en, tr, ...})
  - <lang>/index.html   (صفحات اللغات الحالية)

يكتب:
  - <lang>/index.html   (محدثة بالنصوص المترجمة)

الاستخدام:
  python scripts/i18n_build.py --write   # تحديث جميع صفحات اللغات
  python scripts/i18n_build.py --check   # التحقق فقط دون تعديل
  python scripts/i18n_build.py --lang tr # لغة واحدة فقط
"""

from pathlib import Path
import json
import sys
import argparse
import re
from lxml import html

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# اللغات الـ 29 المدعومة
LOCALES = [
    "ar", "en", "nl", "de", "fr", "tr", "es", "it", "pt",
    "bg", "cs", "da", "el", "fa", "et", "fi", "ga", "hr", "hu",
    "ku", "lt", "lv", "mt", "no", "pl", "ro", "sk", "sl", "sv", "ckb",
]


def load_strings():
    return json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))


def build_replacement_map(strings, target_lang):
    """
    يبني خريطة استبدال: النص العربي والنص الإنجليزي -> النص المترجم للغة المستهدفة
    فقط للمسارات التي لها ترجمة في اللغة المستهدفة
    """
    replacements = {}
    for xpath, entry in strings.items():
        ar_text = entry.get("ar", "").strip()
        en_text = entry.get("en", "").strip()
        target_text = entry.get(target_lang, "").strip()
        kind = entry.get("kind", "text")

        if not target_text:
            continue
        if ar_text == target_text:
            continue

        # إضافة النص العربي كمفتاح للاستبدال (إذا كان مختلفاً عن الهدف)
        if ar_text and ar_text != target_text:
            replacements[ar_text] = target_text

        # إضافة النص الإنجليزي كمفتاح للاستبدال (إذا كان مختلفاً عن الهدف)
        # هذا مهم لأن الصفحات قد تحتوي على النص الإنجليزي بعد بناء سابق
        if en_text and en_text != target_text and en_text != ar_text:
            replacements[en_text] = target_text

    # ترتيب الأطوال من الأطول للأقصر لتجنب استبدال جزئي لنص طويل بنص قصير
    sorted_repls = sorted(replacements.items(), key=lambda x: -len(x[0]))
    return sorted_repls


def apply_replacements(content, replacements, dry_run=True):
    """
    يطبق الاستبدالات على محتوى HTML
    """
    changes = 0
    new_content = content

    for ar_text, target_text in replacements:
        if ar_text in new_content:
            count = new_content.count(ar_text)
            if not dry_run:
                new_content = new_content.replace(ar_text, target_text)
            changes += count

    if not dry_run and changes > 0:
        return new_content, changes
    return content, changes


def process_file(lang, strings, dry_run=True):
    """معالجة جميع ملفات HTML في مجلد لغة واحد"""
    lang_dir = ROOT / lang
    if not lang_dir.is_dir():
        return lang, "missing", 0, []

    html_files = sorted(lang_dir.glob("*.html"))
    if not html_files:
        return lang, "missing", 0, []

    replacements = build_replacement_map(strings, lang)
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
    strings = load_strings()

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
        result, state, changes, updated_files = process_file(lang, strings, dry_run=dry_run)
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
