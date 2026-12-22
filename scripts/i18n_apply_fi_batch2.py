#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_fi_batch2.py — تطبيق الترجمات الفنلندية (الدفعة 2) على strings.json

يبحث عن الإدخالات حسب قيمة الحقل 'ar' ويحدث الحقل 'fi' فيها.

الاستخدام:
  python scripts/i18n_apply_fi_batch2.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الفنلندية (الدفعة 2) التي قدمها المستخدم
FI_TRANSLATIONS = {
    "تخطَّ إلى المحتوى الرئيسي": "Siirry pääsisältöön",
    "تابع S&R CoreSync على وسائل التواصل": "Seuraa S&R CoreSyncia sosiaalisessa mediassa",
    "البريد الإلكتروني الرسمي": "Virallinen sähköpostiosoite",
    "info@sr-coresync.com": "info@sr-coresync.com",
    "المساعد الذكي والمحادثة المباشرة": "Älykäs avustaja ja live-chat",
    "المساعد الذكي المؤسسي | المحادثة الفورية": "Yritystason älykäs avustaja | Pikachat",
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
        if ar_text in FI_TRANSLATIONS:
            entry["fi"] = FI_TRANSLATIONS[ar_text]
            applied += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة فنلندية في strings.json")
    if len(FI_TRANSLATIONS) - applied > 0:
        print(f"⚠️  {len(FI_TRANSLATIONS) - applied} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
