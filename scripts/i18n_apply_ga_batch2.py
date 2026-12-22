#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_ga_batch2.py — تطبيق الترجمات الأيرلندية (الدفعة 2) على strings.json

يبحث عن الإدخالات حسب قيمة الحقل 'ar' ويحدث الحقل 'ga' فيها.

الاستخدام:
  python scripts/i18n_apply_ga_batch2.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الأيرلندية (الدفعة 2) التي قدمها المستخدم
GA_TRANSLATIONS = {
    "تخطَّ إلى المحتوى الرئيسي": "Léim go dtí an príomhábhar",
    "تابع S&R CoreSync على وسائل التواصل": "Lean S&R CoreSync ar na meáin shóisialta",
    "البريد الإلكتروني الرسمي": "Ríomhphost oifigiúil",
    "info@sr-coresync.com": "info@sr-coresync.com",
    "المساعد الذكي والمحادثة المباشرة": "Cúntóir Cliste agus Comhrá Beo",
    "المساعد الذكي المؤسسي | المحادثة الفورية": "Cúntóir Cliste d'Fhiontair | Comhrá Láithreach",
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
        if ar_text in GA_TRANSLATIONS:
            entry["ga"] = GA_TRANSLATIONS[ar_text]
            applied += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة أيرلندية في strings.json")
    if len(GA_TRANSLATIONS) - applied > 0:
        print(f"⚠️  {len(GA_TRANSLATIONS) - applied} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
