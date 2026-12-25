#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_sk.py — تطبيق الترجمات السلوفاكية على strings.json

يقرأ ترجمات سلوفاكية من قاموس مدمج ويحدث الحقل 'sk' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_sk.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات السلوفاكية التي قدمها المستخدم
SK_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1 – 5 kľúčových používateľov",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Typ systému a požadované riešenia:",
    "2 - 3 أسابيع": "2 – 3 týždne",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Rozsah a veľkosť prevádzky:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Moduly a pokročilé funkcie (doplnky):",
    "4 - 6 أسابيع": "4 – 6 týždňov",
    "4-5 أسابيع": "4 – 5 týždňov",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Časový harmonogram a dodanie:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6 – 30 používateľov s pokročilými oprávneniami",
    "7 - 10 أيام عمل": "7 – 10 pracovných dní",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, sk_text in SK_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["sk"] = sk_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة سلوفاكية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
