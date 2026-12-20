#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_de.py — تطبيق الترجمات الألمانية على strings.json

يقرأ ترجمات ألمانية من قاموس مدمج ويحدث الحقل 'de' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_de.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الألمانية التي قدمها المستخدم
DE_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1 – 5 Hauptnutzer",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Systemtyp und erforderliche Lösungen:",
    "2 - 3 أسابيع": "2 – 3 Wochen",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Umfang und Größe der Betriebsabläufe (Skalierung):",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Erweiterte Module und Funktionen (Add-ons):",
    "4 - 6 أسابيع": "4 – 6 Wochen",
    "4-5 أسابيع": "4 – 5 Wochen",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Zeitplan und Bereitstellung:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6 – 30 Nutzer mit erweiterten Berechtigungen",
    "7 - 10 أيام عمل": "7 – 10 Werktage",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, de_text in DE_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["de"] = de_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة ألمانية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
