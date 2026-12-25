#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_ga.py — تطبيق الترجمات الأيرلندية على strings.json

يقرأ ترجمات أيرلندية من قاموس مدمج ويحدث الحقل 'ga' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_ga.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الأيرلندية التي قدمها المستخدم
GA_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1 - 5 príomhúsáideoir",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Cineál an chórais agus na réitigh atá ag teastáil:",
    "2 - 3 أسابيع": "2 - 3 seachtain",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Scóip agus scála na n-oibríochtaí:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Modúil agus gnéithe ardleibhéil (breiseáin):",
    "4 - 6 أسابيع": "4 - 6 seachtain",
    "4-5 أسابيع": "4 - 5 seachtain",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Amlíne agus seachadadh:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6 - 30 úsáideoir a bhfuil ceadanna ardleibhéil acu",
    "7 - 10 أيام عمل": "7 - 10 lá gnó",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, ga_text in GA_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["ga"] = ga_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة أيرلندية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
