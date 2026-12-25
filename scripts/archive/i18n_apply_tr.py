#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_tr.py — تطبيق الترجمات التركية على strings.json

يقرأ ترجمات تركية من قاموس مدمج ويحدث الحقل 'tr' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_tr.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات التركية التي قدمها المستخدم
TR_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1–5 temel kullanıcı",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Sistem türü ve gerekli çözümler:",
    "2 - 3 أسابيع": "2–3 hafta",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Operasyonların kapsamı ve ölçeği:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Gelişmiş modüller ve özellikler (Eklentiler):",
    "4 - 6 أسابيع": "4–6 hafta",
    "4-5 أسابيع": "4–5 hafta",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Zaman çizelgesi ve teslimat:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "Gelişmiş izinlere sahip 6–30 kullanıcı",
    "7 - 10 أيام عمل": "7–10 iş günü",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, tr_text in TR_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["tr"] = tr_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة تركية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
