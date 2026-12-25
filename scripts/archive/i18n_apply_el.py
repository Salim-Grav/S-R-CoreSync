#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_el.py — تطبيق الترجمات اليونانية على strings.json

يقرأ ترجمات يونانية من قاموس مدمج ويحدث الحقل 'el' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_el.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات اليونانية التي قدمها المستخدم
EL_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1–5 βασικοί χρήστες",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Τύπος συστήματος και απαιτούμενες λύσεις:",
    "2 - 3 أسابيع": "2–3 εβδομάδες",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Εύρος και κλίμακα λειτουργιών:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Προηγμένες ενότητες και δυνατότητες (Πρόσθετα):",
    "4 - 6 أسابيع": "4–6 εβδομάδες",
    "4-5 أسابيع": "4–5 εβδομάδες",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Χρονοδιάγραμμα και παράδοση:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6–30 χρήστες με προηγμένα δικαιώματα",
    "7 - 10 أيام عمل": "7–10 εργάσιμες ημέρες",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, el_text in EL_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["el"] = el_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة يونانية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
