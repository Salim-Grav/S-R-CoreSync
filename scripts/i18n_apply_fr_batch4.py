#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_fr_batch4.py — تطبيق الترجمات الفرنسية (الدفعة 4 - التصحيح) على strings.json

يصحح الترجمات التي وصلت بالألمانية ويطبق الترجمات الفرنسية الصحيحة.

الاستخدام:
  python scripts/i18n_apply_fr_batch4.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الفرنسية الصحيحة (التصحيح للدفعة السابقة)
FR_TRANSLATIONS = {
    "Sovereign Language Quick Dock": "Menu rapide pour la langue concernée",
    "Español (Spanish)": "Espagnol",
    "Türkçe (Turkish)": "Turc",
    "Open Full 29 Languages Menu": "Ouvrir le menu complet (29 langues)",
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

    print(f"✅ تم تطبيق {applied} ترجمة فرنسية (تصحيح) في strings.json")
    if len(FR_TRANSLATIONS) - applied > 0:
        print(f"⚠️  {len(FR_TRANSLATIONS) - applied} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
