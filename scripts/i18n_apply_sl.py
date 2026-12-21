#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_sl.py — تطبيق الترجمات السلوفينية على strings.json

يقرأ ترجمات سلوفينية من قاموس مدمج ويحدث الحقل 'sl' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_sl.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات السلوفينية التي قدمها المستخدم
SL_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1 – 5 ključnih uporabnikov",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Vrsta sistema in zahtevane rešitve:",
    "2 - 3 أسابيع": "2 – 3 tedni",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Obseg in razsežnost poslovanja:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Moduli in napredne funkcije (dodatki):",
    "4 - 6 أسابيع": "4 – 6 tednov",
    "4-5 أسابيع": "4 – 5 tednov",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Časovni okvir in izvedba:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6 – 30 uporabnikov z naprednimi dovoljenji",
    "7 - 10 أيام عمل": "7 – 10 delovnih dni",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, sl_text in SL_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["sl"] = sl_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة سلوفينية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
