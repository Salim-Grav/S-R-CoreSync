#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_ckb_batch2.py — تطبيق الترجمات الكردية السورانية (الدفعة 2) على strings.json

يبحث عن الإدخالات حسب قيمة الحقل 'ar' ويحدث الحقل 'ckb' فيها.

الاستخدام:
  python scripts/i18n_apply_ckb_batch2.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الكردية السورانية (الدفعة 2) التي قدمها المستخدم
CKB_TRANSLATIONS = {
    "info@sr-coresync.com": "info@sr-coresync.com",
    "WhatsApp Business": "بزنسی واتسئەپ (WhatsApp Business)",
    "LinkedIn": "لینکیدئین (LinkedIn)",
    "Facebook": "فەیسبووک (Facebook)",
    "Instagram": "ئینستاگرام (Instagram)",
    "X (Twitter)": "X (تویتەر)",
    "YouTube": "یوتیوب (YouTube)",
    "TikTok": "تیک تۆک (TikTok)",
    "Snapchat": "سناپچات (Snapchat)",
    "Telegram": "تێلێگرام (Telegram)",
    "Telegram: @SRCoreSync": "تەلەگرام: @SRCoreSync",
    "S&R CORESYNC": "S&R CORESYNC",
    "Sovereign Language Quick Dock": "زمانی سەروەری دۆکی خێرا",
    "Deutsch (German)": "دۆیچ (ئەڵمانی)",
    "DE": "DE",
    "Français (French)": "فرانسا (فەرەنسی)",
    "FR": "FR",
    "Nederlands (Dutch)": "نێدەرلاندز (هۆڵەندی)",
    "NL": "ن.ل",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for entry in strings.values():
        if not isinstance(entry, dict):
            continue
        ar_text = entry.get("ar", "").strip()
        if ar_text in CKB_TRANSLATIONS:
            entry["ckb"] = CKB_TRANSLATIONS[ar_text]
            applied += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة كردية سورانية في strings.json")
    if len(CKB_TRANSLATIONS) - applied > 0:
        print(f"⚠️  {len(CKB_TRANSLATIONS) - applied} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
