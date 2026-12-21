#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_bg_batch2.py — تطبيق الترجمات البلغارية (الدفعة 2) على strings.json

يبحث عن الإدخالات حسب قيمة الحقل 'ar' ويحدث الحقل 'bg' فيها.

الاستخدام:
  python scripts/i18n_apply_bg_batch2.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات البلغارية (الدفعة 2) التي قدمها المستخدم
BG_TRANSLATIONS = {
    "info@sr-coresync.com": "info@sr-coresync.com",
    "WhatsApp Business": "WhatsApp Business",
    "LinkedIn": "LinkedIn",
    "Facebook": "Facebook",
    "Instagram": "Instagram",
    "X (Twitter)": "X (Twitter)",
    "YouTube": "YouTube",
    "TikTok": "TikTok",
    "Snapchat": "Snapchat",
    "Telegram": "Телеграм",
    "Telegram: @SRCoreSync": "Телеграм: @SRCoreSync",
    "S&R CORESYNC": "S&R CORESYNC",
    "Sovereign Language Quick Dock": "Бърз избор на език",
    "Deutsch (German)": "Немски (Немски)",
    "DE": "DE",
    "Français (French)": "Френски (Френски)",
    "FR": "FR",
    "Nederlands (Dutch)": "Холандски (Холандски)",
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
        if ar_text in BG_TRANSLATIONS:
            entry["bg"] = BG_TRANSLATIONS[ar_text]
            applied += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة بلغارية في strings.json")
    if len(BG_TRANSLATIONS) - applied > 0:
        print(f"⚠️  {len(BG_TRANSLATIONS) - applied} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
