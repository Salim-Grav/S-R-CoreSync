#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_da.py — تطبيق الترجمات الدنماركية على strings.json

يقرأ ترجمات دنماركية من قاموس مدمج ويحدث الحقل 'da' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_da.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الدنماركية التي قدمها المستخدم
DA_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1–5 kernebrugere",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Systemtype og nødvendige løsninger:",
    "2 - 3 أسابيع": "2–3 uger",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Omfang og skala for driften:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Avancerede moduler og funktioner (tilføjelser):",
    "4 - 6 أسابيع": "4–6 uger",
    "4-5 أسابيع": "4–5 uger",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Tidsplan og levering:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6–30 brugere med avancerede rettigheder",
    "7 - 10 أيام عمل": "7–10 arbejdsdage",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, da_text in DA_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["da"] = da_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة دنماركية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
