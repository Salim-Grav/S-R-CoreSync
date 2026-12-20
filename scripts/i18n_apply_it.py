#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_it.py — تطبيق الترجمات الإيطالية على strings.json

يقرأ ترجمات إيطالية من قاموس مدمج ويحدث الحقل 'it' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_it.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الإيطالية التي قدمها المستخدم
IT_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1–5 utenti principali",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Tipologia di sistema e soluzioni richieste:",
    "2 - 3 أسابيع": "2–3 settimane",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Ambito e portata delle operazioni:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Moduli e funzionalità avanzate (componenti aggiuntivi):",
    "4 - 6 أسابيع": "4–6 settimane",
    "4-5 أسابيع": "4–5 settimane",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Tempistiche e consegna:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6–30 utenti con autorizzazioni avanzate",
    "7 - 10 أيام عمل": "7–10 giorni lavorativi",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, it_text in IT_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["it"] = it_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة إيطالية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
