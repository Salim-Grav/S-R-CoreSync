#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_fa_batch3.py — تطبيق الترجمات الفارسية (الدفعة 3) على strings.json

يبحث عن الإدخالات حسب قيمة الحقل 'ar' ويحدث الحقل 'fa' فيها.

الاستخدام:
  python scripts/i18n_apply_fa_batch3.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الفارسية (الدفعة 3) التي قدمها المستخدم
FA_TRANSLATIONS = {
    "تخطَّ إلى المحتوى الرئيسي": "پرش به محتوای اصلی",
    "تابع S&R CoreSync على وسائل التواصل": "دنبال کردن S&R CoreSync در شبکه‌های اجتماعی",
    "البريد الإلكتروني الرسمي": "ایمیل رسمی",
    "info@sr-coresync.com": "info@sr-coresync.com",
    "المساعد الذكي والمحادثة المباشرة": "دستیار هوشمند و گفتگوی زنده",
    "المساعد الذكي المؤسسي | المحادثة الفورية": "دستیار هوشمند سازمانی | گفتگوی فوری",
    "WhatsApp Business": "واتس‌اپ بیزینس (WhatsApp Business)",
    "LinkedIn": "لینکدین",
    "LinkedIn: @SRCoreSync": "لینکدین: @SRCoreSync",
    "Facebook": "فیس‌بوک",
    "Facebook: @SRCoreSync": "فیس‌بوک: @SRCoreSync",
    "Instagram": "اینستاگرام",
    "Instagram: @SRCoreSync": "اینستاگرام: @SRCoreSync",
    "X (Twitter)": "ایکس (توییتر)",
    "X (Twitter): @SRCoreSync": "ایکس (توییتر): @SRCoreSync",
    "YouTube": "یوتیوب",
    "YouTube: @SRCoreSync": "یوتیوب: @SRCoreSync",
    "TikTok": "تیک‌تاک",
    "TikTok: @SRCoreSync": "تیک‌تاک: @SRCoreSync",
    "Telegram": "تلگرام (Telegram)",
    "Telegram: @SRCoreSync": "تلگرام: @SRCoreSync",
    "S&R CORESYNC": "S&R CORESYNC",
    "Sovereign Language Quick Dock": "Sovereign Language Quick Dock",
    "Deutsch (German)": "آلمانی (Deutsch)",
    "DE": "DE",
    "Français (French)": "فرانسوی (Français)",
    "FR": "FR",
    "Nederlands (Dutch)": "هلندی (Nederlands)",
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
        if ar_text in FA_TRANSLATIONS:
            entry["fa"] = FA_TRANSLATIONS[ar_text]
            applied += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة فارسية في strings.json")
    if len(FA_TRANSLATIONS) - applied > 0:
        print(f"⚠️  {len(FA_TRANSLATIONS) - applied} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
