#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_ro.py — تطبيق الترجمات الرومانية على strings.json

يقرأ ترجمات رومانية من قاموس مدمج ويحدث الحقل 'ro' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_ro.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الرومانية التي قدمها المستخدم
RO_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1 - 5 utilizatori principali",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Tipul de sistem și soluțiile necesare:",
    "2 - 3 أسابيع": "2 - 3 săptămâni",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Amploarea și scara operațiunilor:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Module și funcționalități avansate (suplimente):",
    "4 - 6 أسابيع": "4 - 6 săptămâni",
    "4-5 أسابيع": "4 - 5 săptămâni",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Calendar și livrare:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6 - 30 de utilizatori cu permisiuni avansate",
    "7 - 10 أيام عمل": "7 - 10 zile lucrătoare",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, ro_text in RO_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["ro"] = ro_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة رومانية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
