#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_mt.py — تطبيق الترجمات المالطية على strings.json

يقرأ ترجمات مالطية من قاموس مدمج ويحدث الحقل 'mt' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_mt.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات المالطية التي قدمها المستخدم
MT_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1 - 5 utenti ewlenin",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Tip ta’ sistema u soluzzjonijiet meħtieġa:",
    "2 - 3 أسابيع": "2 - 3 ġimgħat",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Skop u skala tal-operazzjonijiet:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Moduli u karatteristiċi avvanzati (add-ons):",
    "4 - 6 أسابيع": "4 - 6 ġimgħat",
    "4-5 أسابيع": "4 - 5 ġimgħat",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Skeda ta’ żmien u twassil:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6 - 30 utent b’permessi avvanzati",
    "7 - 10 أيام عمل": "7 - 10 ijiem tax-xogħol",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, mt_text in MT_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["mt"] = mt_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة مالطية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
