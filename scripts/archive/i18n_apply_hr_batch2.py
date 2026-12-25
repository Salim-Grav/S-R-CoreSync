#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_hr_batch2.py — تطبيق الترجمات الكرواتية (الدفعة 2) على strings.json

يبحث عن الإدخالات حسب قيمة الحقل 'ar' ويحدث الحقل 'hr' فيها.

الاستخدام:
  python scripts/i18n_apply_hr_batch2.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الكرواتية (الدفعة 2) التي قدمها المستخدم
HR_TRANSLATIONS = {
    "تخطَّ إلى المحتوى الرئيسي": "Prijeđi na glavni sadržaj",
    "تابع S&R CoreSync على وسائل التواصل": "Pratite S&R CoreSync na društvenim mrežama",
    "البريد الإلكتروني الرسمي": "Službena e-adresa",
    "info@sr-coresync.com": "info@sr-coresync.com",
    "المساعد الذكي والمحادثة المباشرة": "Pametni asistent i chat uživo",
    "المساعد الذكي المؤسسي | المحادثة الفورية": "Pametni asistent za poslovne korisnike | Chat uživo",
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
        if ar_text in HR_TRANSLATIONS:
            entry["hr"] = HR_TRANSLATIONS[ar_text]
            applied += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة كرواتية في strings.json")
    if len(HR_TRANSLATIONS) - applied > 0:
        print(f"⚠️  {len(HR_TRANSLATIONS) - applied} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
