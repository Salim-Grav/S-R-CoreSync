#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_et.py — تطبيق الترجمات الإستونية على strings.json

يقرأ ترجمات إستونية من قاموس مدمج ويحدث الحقل 'et' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_et.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الإستونية التي قدمها المستخدم
ET_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1–5 põhikasutajat",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Süsteemi tüüp ja vajalikud lahendused:",
    "2 - 3 أسابيع": "2–3 nädalat",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Tegevuse ulatus ja mastaap:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Moodulid ja täiustatud funktsioonid (lisad):",
    "4 - 6 أسابيع": "4–6 nädalat",
    "4-5 أسابيع": "4–5 nädalat",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Ajakava ja tarnimine:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6–30 täiustatud õigustega kasutajat",
    "7 - 10 أيام عمل": "7–10 tööpäeva",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, et_text in ET_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["et"] = et_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة إستونية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
