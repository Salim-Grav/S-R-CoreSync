#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_sv.py — تطبيق الترجمات السويدية على strings.json

يقرأ ترجمات سويدية من قاموس مدمج ويحدث الحقل 'sv' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_sv.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات السويدية التي قدمها المستخدم
SV_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1 – 5 kärnanvändare",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Systemtyp och nödvändiga lösningar:",
    "2 - 3 أسابيع": "2 – 3 veckor",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Verksamhetens omfattning och skala:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Moduler och avancerade funktioner (tillägg):",
    "4 - 6 أسابيع": "4 – 6 veckor",
    "4-5 أسابيع": "4 – 5 veckor",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Tidsplan och leverans:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6 – 30 användare med avancerade behörigheter",
    "7 - 10 أيام عمل": "7 – 10 arbetsdagar",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, sv_text in SV_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["sv"] = sv_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة سويدية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
