#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_hu.py — تطبيق الترجمات المجرية على strings.json

يقرأ ترجمات مجرية من قاموس مدمج ويحدث الحقل 'hu' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_hu.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات المجرية التي قدمها المستخدم
HU_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1–5 alapfelhasználó",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ A rendszer típusa és a szükséges megoldások:",
    "2 - 3 أسابيع": "2–3 hét",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ A működés köre és léptéke:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Modulok és speciális funkciók (kiegészítők):",
    "4 - 6 أسابيع": "4–6 hét",
    "4-5 أسابيع": "4–5 hét",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Ütemterv és átadás:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6–30 felhasználó emelt szintű jogosultságokkal",
    "7 - 10 أيام عمل": "7–10 munkanap",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, hu_text in HU_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["hu"] = hu_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة مجرية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
