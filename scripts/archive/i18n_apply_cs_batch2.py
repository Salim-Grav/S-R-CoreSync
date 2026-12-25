#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_cs_batch2.py — تطبيق الترجمات التشيكية (الدفعة 2) على strings.json

يبحث عن الإدخالات حسب قيمة الحقل 'ar' ويحدث الحقل 'cs' فيها.

الاستخدام:
  python scripts/i18n_apply_cs_batch2.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات التشيكية (الدفعة 2) التي قدمها المستخدم
CS_TRANSLATIONS = {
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
    "Deutsch (German)": "Deutsch (němčina)",
    "DE": "DE",
    "Français (French)": "Français (francouzština)",
    "FR": "FR",
    "Nederlands (Dutch)": "Nederlands (nizozemština)",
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
        if ar_text in CS_TRANSLATIONS:
            entry["cs"] = CS_TRANSLATIONS[ar_text]
            applied += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة تشيكية في strings.json")
    if len(CS_TRANSLATIONS) - applied > 0:
        print(f"⚠️  {len(CS_TRANSLATIONS) - applied} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
