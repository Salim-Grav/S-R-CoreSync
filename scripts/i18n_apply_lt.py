#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_lt.py — تطبيق الترجمات الليتوانية على strings.json

يقرأ ترجمات ليتوانية من قاموس مدمج ويحدث الحقل 'lt' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_lt.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الليتوانية التي قدمها المستخدم
LT_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1–5 pagrindiniai naudotojai",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Sistemos tipas ir reikalingi sprendimai:",
    "2 - 3 أسابيع": "2–3 savaitės",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Veiklos apimtis ir mastas:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Moduliai ir papildomos funkcijos (priedai):",
    "4 - 6 أسابيع": "4–6 savaitės",
    "4-5 أسابيع": "4–5 savaitės",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Terminai ir įgyvendinimas:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6–30 naudotojų su išplėstinėmis teisėmis",
    "7 - 10 أيام عمل": "7–10 darbo dienų",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, lt_text in LT_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["lt"] = lt_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة ليتوانية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
