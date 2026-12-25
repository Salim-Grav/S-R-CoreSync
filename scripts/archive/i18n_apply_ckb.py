#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_ckb.py — تطبيق الترجمات الكردية السورانية على strings.json

يقرأ ترجمات كردية سورانية من قاموس مدمج ويحدث الحقل 'ckb' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_ckb.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الكردية السورانية التي قدمها المستخدم
CKB_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1 - 5 بەکارهێنەری سەرەکی",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ جۆری سیستەم و چارەسەرە پێویستەکان: ١.",
    "2 - 3 أسابيع": "2 - 3 هەفتە",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ مەودا و قەبارەی کارەکان:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ مۆدیول و تایبەتمەندییە پێشکەوتووەکان (زیادکراوەکان):",
    "4 - 6 أسابيع": "4 - 6 هەفتە",
    "4-5 أسابيع": "4 - 5 هەفتە",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ هێڵی کاتی و گەیاندن:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6 - 30 بەکارهێنەر بە مۆڵەتی پێشکەوتوو",
    "7 - 10 أيام عمل": "7 - 10 ڕۆژی کارکردن",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, ckb_text in CKB_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["ckb"] = ckb_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة كردية سورانية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
