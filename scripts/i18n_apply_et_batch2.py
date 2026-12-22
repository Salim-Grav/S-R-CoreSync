#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_et_batch2.py — تطبيق الترجمات الإستونية (الدفعة 2) على strings.json

يبحث عن الإدخالات حسب قيمة الحقل 'ar' ويحدث الحقل 'et' فيها.

الاستخدام:
  python scripts/i18n_apply_et_batch2.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الإستونية (الدفعة 2) التي قدمها المستخدم
ET_TRANSLATIONS = {
    "تخطَّ إلى المحتوى الرئيسي": "Liigu põhisisu juurde",
    "تابع S&R CoreSync على وسائل التواصل": "Jälgi S&R CoreSynci sotsiaalmeedias",
    "البريد الإلكتروني الرسمي": "Ametlik e-posti aadress",
    "info@sr-coresync.com": "info@sr-coresync.com",
    "المساعد الذكي والمحادثة المباشرة": "Nutikas abiline ja reaalajas vestlus",
    "المساعد الذكي المؤسسي | المحادثة الفورية": "Ettevõtetele mõeldud nutikas abiline | Kiirvestlus",
    "WhatsApp Business": "WhatsApp Business",
    "LinkedIn": "LinkedIn",
    "LinkedIn: @SRCoreSync": "LinkedIn: @SRCoreSync",
    "Facebook": "Facebook",
    "Facebook: @SRCoreSync": "Facebook: @SRCoreSync",
    "Instagram": "Instagram",
    "Instagram: @SRCoreSync": "Instagram: @SRCoreSync",
    "X (Twitter)": "X (Twitter)",
    "X (Twitter): @SRCoreSync": "X (Twitter): @SRCoreSync",
    "YouTube": "YouTube",
    "YouTube: @SRCoreSync": "YouTube: @SRCoreSync",
    "TikTok": "TikTok",
    "TikTok: @SRCoreSync": "TikTok: @SRCoreSync",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for entry in strings.values():
        if not isinstance(entry, dict):
            continue
        ar_text = entry.get("ar", "").strip()
        if ar_text in ET_TRANSLATIONS:
            entry["et"] = ET_TRANSLATIONS[ar_text]
            applied += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة إستونية في strings.json")
    if len(ET_TRANSLATIONS) - applied > 0:
        print(f"⚠️  {len(ET_TRANSLATIONS) - applied} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
