#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_no.py — تطبيق الترجمات النرويجية على strings.json

يقرأ ترجمات نرويجية من قاموس مدمج ويحدث الحقل 'no' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_no.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات النرويجية التي قدمها المستخدم
NO_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1–5 kjernebrukere",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Systemtype og nødvendige løsninger:",
    "2 - 3 أسابيع": "2–3 uker",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Omfang og størrelse på virksomheten:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Moduler og avanserte funksjoner (tillegg):",
    "4 - 6 أسابيع": "4–6 uker",
    "4-5 أسابيع": "4–5 uker",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Tidsplan og levering:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6–30 brukere med avanserte tilgangsrettigheter",
    "7 - 10 أيام عمل": "7–10 virkedager",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, no_text in NO_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["no"] = no_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة نرويجية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
