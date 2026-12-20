#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_copy_en_to_all.py — نسخ الترجمة الإنجليزية إلى جميع اللغات غير العربية
بترجمات أولية (placeholder) يمكن تحسينها لاحقاً لكل لغة على حدة.

يقرأ:
  - i18n/strings.json (يجب أن يكون الحقل 'en' مملوءاً)

يكتب:
  - i18n/strings.json (ينتقل قيمة 'en' إلى جميع الحقول اللغوية الأخرى
    التي لا تزال تحمل النص العربي كقيمة افتراضية)

الاستخدام:
  python scripts/i18n_copy_en_to_all.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# اللغات الـ 28 غير العربية (نستثني 'ar' لأنها مصدر الحقيقة، و'ckb' تُترك كما هي)
TARGET_LOCALES = [
    "en", "nl", "de", "fr", "tr", "es", "it", "pt",
    "bg", "cs", "da", "el", "et", "fi", "ga", "hr", "hu",
    "ku", "lt", "lv", "mt", "no", "pl", "ro", "sk", "sl", "sv",
]


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    copied = 0
    skipped = 0

    for ar_text, entry in strings.items():
        if not isinstance(entry, dict) or "kind" not in entry:
            continue

        en_val = entry.get("en", "")
        if not en_val or en_val == ar_text:
            # لا توجد ترجمة إنجليزية، أو الترجمة الإنجليزية هي نفس النص العربي
            skipped += 1
            continue

        for loc in TARGET_LOCALES:
            current = entry.get(loc, "")
            if current == ar_text:
                # لا تزال تحمل النص العربي (غير مترجمة) — نسخ الإنجليزية
                entry[loc] = en_val
                copied += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم نسخ الترجمة الإنجليزية إلى {copied} حقل لغة")
    print(f"⏭️  تم تخطي {skipped} إدخال (لا توجد ترجمة إنجليزية أو غير قابلة للتطبيق)")


if __name__ == "__main__":
    main()
