#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_fr_batch3.py — تطبيق الترجمات الفرنسية (الدفعة 3) على strings.json

يبحث عن الإدخالات حسب قيمة الحقل 'ar' ويحدث الحقل 'fr' فيها.

الاستخدام:
  python scripts/i18n_apply_fr_batch3.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الفرنسية (الدفعة 3) التي قدمها المستخدم
# ملاحظة: الأصناف 4, 13, 17, 19 وصلت بالألمانية وتم استبعادها بانتظار الترجمة الفرنسية الصحيحة
FR_TRANSLATIONS = {
    "Telegram": "Telegram",
    "Telegram: @SRCoreSync": "Telegram: @SRCoreSync",
    "S&R CORESYNC": "S&R CORESYNC",
    "DE": "DE",
    "FR": "FR",
    "NL": "NL",
    "English (English)": "Anglais",
    "GB": "GB",
    "ES": "ES",
    "العربية (Arabic (HQ Master))": "Arabe (HQ Master)",
    "SA": "SA",
    "TR": "TR",
    "29": "29",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for entry in strings.values():
        if not isinstance(entry, dict):
            continue
        ar_text = entry.get("ar", "").strip()
        if ar_text in FR_TRANSLATIONS:
            entry["fr"] = FR_TRANSLATIONS[ar_text]
            applied += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة فرنسية في strings.json")
    if len(FR_TRANSLATIONS) - applied > 0:
        print(f"⚠️  {len(FR_TRANSLATIONS) - applied} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
