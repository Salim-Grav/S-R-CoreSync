#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_fa.py — تطبيق الترجمات الفارسية على strings.json

يقرأ ترجمات فارسية من قاموس مدمج ويحدث الحقل 'fa' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_fa.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الفارسية التي قدمها المستخدم
FA_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "۱ تا ۵ کاربر اصلی",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "۱️⃣ نوع سیستم و راهکارهای مورد نیاز:",
    "2 - 3 أسابيع": "۲ تا ۳ هفته",
    "2️⃣ نطاق وحجم العمليات (Scale):": "۲️⃣ دامنه و مقیاس عملیات:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "۳️⃣ ماژول‌ها و قابلیت‌های پیشرفته (افزونه‌ها):",
    "4 - 6 أسابيع": "۴ تا ۶ هفته",
    "4-5 أسابيع": "۴ تا ۵ هفته",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "۴️⃣ زمان‌بندی و تحویل:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "۶ تا ۳۰ کاربر با دسترسی‌های پیشرفته",
    "7 - 10 أيام عمل": "۷ تا ۱۰ روز کاری",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, fa_text in FA_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["fa"] = fa_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة فارسية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
