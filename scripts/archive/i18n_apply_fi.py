#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_fi.py — تطبيق الترجمات الفنلندية على strings.json

يقرأ ترجمات فنلندية من قاموس مدمج ويحدث الحقل 'fi' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_fi.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الفنلندية التي قدمها المستخدم
FI_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1–5 ydinkäyttäjää",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Järjestelmän tyyppi ja tarvittavat ratkaisut:",
    "2 - 3 أسابيع": "2–3 viikkoa",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Toiminnan laajuus ja mittakaava:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Moduulit ja lisäominaisuudet (lisäosat):",
    "4 - 6 أسابيع": "4–6 viikkoa",
    "4-5 أسابيع": "4–5 viikkoa",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Aikataulu ja toimitus:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6–30 käyttäjää, joilla on laajat käyttöoikeudet",
    "7 - 10 أيام عمل": "7–10 arkipäivää",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, fi_text in FI_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["fi"] = fi_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة فنلندية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
