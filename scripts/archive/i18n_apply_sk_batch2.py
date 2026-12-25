#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_sk_batch2.py — تطبيق الترجمات السلوفاكية (الدفعة 2) على strings.json

يبحث عن الإدخالات حسب قيمة الحقل 'ar' ويحدث الحقل 'sk' فيها.

الاستخدام:
  python scripts/i18n_apply_sk_batch2.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات السلوفاكية (الدفعة 2) التي قدمها المستخدم
SK_TRANSLATIONS = {
    "info@sr-coresync.com": "info@sr-coresync.com",
    "WhatsApp Business": "WhatsApp Business",
    "LinkedIn": "LinkedIn",
    "Facebook": "Facebook",
    "Instagram": "Instagram",
    "X (Twitter)": "X (Twitter)",
    "YouTube": "YouTube",
    "TikTok": "TikTok",
    "Snapchat": "Snapchat",
    "Telegram": "Telegram",
    "Telegram: @SRCoreSync": "Telegram: @SRCoreSync",
    "S&R CORESYNC": "S&R CORESYNC",
    "Sovereign Language Quick Dock": "Sovereign Language Quick Dock",
    "Deutsch (German)": "Nemčina",
    "DE": "DE",
    "Français (French)": "Francúzština",
    "FR": "FR",
    "Nederlands (Dutch)": "Holandčina",
    "NL": "NL",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for entry in strings.values():
        if not isinstance(entry, dict):
            continue
        ar_text = entry.get("ar", "").strip()
        if ar_text in SK_TRANSLATIONS:
            entry["sk"] = SK_TRANSLATIONS[ar_text]
            applied += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة سلوفاكية في strings.json")
    if len(SK_TRANSLATIONS) - applied > 0:
        print(f"⚠️  {len(SK_TRANSLATIONS) - applied} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
