#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_extract_root.py — استخراج النصوص العربية من صفحات الجذر وإضافتها إلى strings.json

يقرأ:
  - estimator.html (وأي صفحات جذر أخرى تُمرّر)
  - i18n/strings.json (مصدر الحقيقة الحالي)

يكتب:
  - i18n/strings.json (محدث بالنصوص العربية الجديدة مع النص العربي كقيمة افتراضية)

الاستخدام:
  python scripts/i18n_extract_root.py estimator.html [demo.html ...]
"""

from pathlib import Path
import json
import sys
import re
from lxml import html

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# اللغات الـ 29 المدعومة
LOCALES = [
    "ar", "en", "nl", "de", "fr", "tr", "es", "it", "pt",
    "bg", "cs", "da", "el", "et", "fi", "ga", "hr", "hu",
    "ku", "lt", "lv", "mt", "no", "pl", "ro", "sk", "sl", "sv", "ckb",
]

ARABIC_PATTERN = re.compile(r'[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]')


def load_strings():
    return json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))


def save_strings(data):
    sorted_data = dict(sorted(data.items()))
    STRINGS.write_text(
        json.dumps(sorted_data, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def extract_arabic_texts(filepath):
    """استخراج جميع النصوص العربية الفريدة من ملف HTML"""
    text = filepath.read_text(encoding="utf-8", errors="replace")
    tree = html.fromstring(text)

    unique_texts = set()
    for elem in tree.iter():
        if elem.text and ARABIC_PATTERN.search(elem.text):
            unique_texts.add(elem.text.strip())
        if elem.tail and ARABIC_PATTERN.search(elem.tail):
            unique_texts.add(elem.tail.strip())
        for attr, val in elem.attrib.items():
            if ARABIC_PATTERN.search(val):
                unique_texts.add(val.strip())

    return unique_texts


def main():
    if len(sys.argv) < 2:
        print("الاستخدام: python scripts/i18n_extract_root.py <ملف_HTML> [ملف_آخر ...]")
        print("مثال: python scripts/i18n_extract_root.py estimator.html demo.html")
        sys.exit(1)

    files = sys.argv[1:]
    strings = load_strings()

    total_new = 0
    for fname in files:
        p = ROOT / fname
        if not p.exists():
            print(f"⚠️  الملف غير موجود: {fname}")
            continue

        texts = extract_arabic_texts(p)
        print(f"📄 {fname}: {len(texts)} نص عربي فريد")

        for t in texts:
            if t not in strings:
                # إدخال جديد: النص العربي كقيمة افتراضية لجميع اللغات
                entry = {"kind": "text"}
                for loc in LOCALES:
                    entry[loc] = t  # النص العربي كترجمة افتراضية (fallback)
                strings[t] = entry
                total_new += 1

    save_strings(strings)
    print(f"\n✅ تم إضافة {total_new} نص جديد إلى i18n/strings.json")
    print(f"   إجمالي المسارات الآن: {len(strings)}")


if __name__ == "__main__":
    main()
