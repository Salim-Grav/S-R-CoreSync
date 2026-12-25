#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_fr.py — تطبيق الترجمات الفرنسية على strings.json

يقرأ ترجمات فرنسية من قاموس مدمج ويحدث الحقل 'fr' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_fr.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الفرنسية التي قدمها المستخدم
FR_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1 à 5 utilisateurs principaux",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Type de système et solutions requises :",
    "2 - 3 أسابيع": "2 à 3 semaines",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Portée et envergure des opérations (Scale) :",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Modules et fonctionnalités avancés (Add-ons) :",
    "4 - 6 أسابيع": "4 à 6 semaines",
    "4-5 أسابيع": "4 à 5 semaines",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Calendrier et livraison (Timeline) :",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6 à 30 utilisateurs avec des autorisations avancées",
    "7 - 10 أيام عمل": "7 à 10 jours ouvrables",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, fr_text in FR_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["fr"] = fr_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة فرنسية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
