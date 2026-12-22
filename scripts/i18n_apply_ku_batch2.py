#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_ku_batch2.py — تطبيق الترجمات الكردية الكرمانجية (الدفعة 2) على strings.json

يبحث عن الإدخالات حسب قيمة الحقل 'ar' ويحدث الحقل 'ku' فيها.

الاستخدام:
  python scripts/i18n_apply_ku_batch2.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الكردية الكرمانجية (الدفعة 2) التي قدمها المستخدم
KU_TRANSLATIONS = {
    "تخطَّ إلى المحتوى الرئيسي": "Biçe naveroka sereke",
    "تابع S&R CoreSync على وسائل التواصل": "S&R CoreSync li ser medyaya civakî bişopînin",
    "البريد الإلكتروني الرسمي": "E-nameya fermî",
    "info@sr-coresync.com": "info@sr-coresync.com",
    "المساعد الذكي والمحادثة المباشرة": "Alîkarê jîr û axaftina zindî",
    "المساعد الذكي المؤسسي | المحادثة الفورية": "Alîkarê jîr ji bo karsaziyan | Axaftina demildest",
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
        if ar_text in KU_TRANSLATIONS:
            entry["ku"] = KU_TRANSLATIONS[ar_text]
            applied += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة كردية كرمانجية في strings.json")
    if len(KU_TRANSLATIONS) - applied > 0:
        print(f"⚠️  {len(KU_TRANSLATIONS) - applied} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
