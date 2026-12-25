#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_bg.py — تطبيق الترجمات البلغارية على strings.json

يقرأ ترجمات بلغارية من قاموس مدمج ويحدث الحقل 'bg' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_bg.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات البلغارية التي قدمها المستخدم
BG_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1–5 основни потребители",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Тип на системата и необходими решения:",
    "2 - 3 أسابيع": "2–3 седмици",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Обхват и мащаб на дейността:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Разширени модули и функционалности (допълнения):",
    "4 - 6 أسابيع": "4–6 седмици",
    "4-5 أسابيع": "4–5 седмици",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ График и изпълнение:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6–30 потребители с разширени права за достъп",
    "7 - 10 أيام عمل": "7–10 работни дни",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, bg_text in BG_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["bg"] = bg_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة بلغارية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
