#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_pl.py — تطبيق الترجمات البولندية على strings.json

يقرأ ترجمات بولندية من قاموس مدمج ويحدث الحقل 'pl' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_pl.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات البولندية التي قدمها المستخدم
PL_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1 – 5 głównych użytkowników",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Typ systemu i wymagane rozwiązania:",
    "2 - 3 أسابيع": "2 – 3 tygodnie",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Zakres i skala działań:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Moduły i zaawansowane funkcje (dodatki):",
    "4 - 6 أسابيع": "4 – 6 tygodni",
    "4-5 أسابيع": "4 – 5 tygodni",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Harmonogram i realizacja:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6 – 30 użytkowników z zaawansowanymi uprawnieniami",
    "7 - 10 أيام عمل": "7 – 10 dni roboczych",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, pl_text in PL_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["pl"] = pl_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة بولندية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
