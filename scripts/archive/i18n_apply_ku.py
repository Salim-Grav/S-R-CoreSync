#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_ku.py — تطبيق الترجمات الكردية (الكرمانجية) على strings.json

يقرأ ترجمات كردية من قاموس مدمج ويحدث الحقل 'ku' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_ku.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الكردية (الكرمانجية) التي قدمها المستخدم
KU_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1 - 5 bikarhênerên sereke",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Cureyê pergalê û çareseriyên pêwîst:",
    "2 - 3 أسابيع": "2 - 3 hefte",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Berfirehî û pîvana operasyonan:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Modul û taybetmendiyên pêşketî (zêdek):",
    "4 - 6 أسابيع": "4 - 6 hefte",
    "4-5 أسابيع": "4 - 5 hefte",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Demname û radestkirin:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6 - 30 bikarhênerên xwedî destûrên pêşketî",
    "7 - 10 أيام عمل": "7 - 10 rojên kar",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, ku_text in KU_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["ku"] = ku_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة كردية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
