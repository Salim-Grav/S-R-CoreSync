#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_lv.py — تطبيق الترجمات اللاتتفية على strings.json

يقرأ ترجمات لاتتفية من قاموس مدمج ويحدث الحقل 'lv' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_lv.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات اللاتتفية التي قدمها المستخدم
LV_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1–5 pamatlietotāji",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Sistēmas veids un nepieciešamie risinājumi:",
    "2 - 3 أسابيع": "2–3 nedēļas",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Darbības joma un mērogs:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Moduļi un papildu funkcijas (papildinājumi):",
    "4 - 6 أسابيع": "4–6 nedēļas",
    "4-5 أسابيع": "4–5 nedēļas",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Laika grafiks un izstrādes termiņi:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6–30 lietotāji ar paplašinātām piekļuves tiesībām",
    "7 - 10 أيام عمل": "7–10 darba dienas",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, lv_text in LV_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["lv"] = lv_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة لاتتفية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
