#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_copy_page.py — نسخ صفحة من الجذر إلى مجلدات اللغات وتعديل lang/dir

يستخدم لنسخ صفحات مثل estimator.html إلى كل مجلد لغة بحيث
يمكن تطبيق الترجمات منها عبر i18n_build.py.

الاستخدام:
  python scripts/i18n_copy_page.py estimator.html
"""

from pathlib import Path
import sys
import shutil
import re

ROOT = Path(__file__).resolve().parent.parent

# اللغات الـ 28 غير العربية (نستثني ar لأنها الجذر، وckb لأنها rtl مثل ar)
LOCALES = [
    "en", "nl", "de", "fr", "tr", "es", "it", "pt",
    "bg", "cs", "da", "el", "fa", "et", "fi", "ga", "hr", "hu",
    "ku", "lt", "lv", "mt", "no", "pl", "ro", "sk", "sl", "sv",
]

# اتجاه النصوص لكل لغة
DIR_MAP = {
    "ar": "rtl", "ckb": "rtl", "fa": "rtl", "ku": "rtl",
    # جميع اللغات الأخرى ltr
}

def main():
    if len(sys.argv) < 2:
        print("الاستخدام: python scripts/i18n_copy_page.py <اسم_الملف>")
        print("مثال: python scripts/i18n_copy_page.py estimator.html")
        sys.exit(1)

    src_name = sys.argv[1]
    src_path = ROOT / src_name

    if not src_path.exists():
        print(f"❌ الملف غير موجود: {src_path}")
        sys.exit(1)

    # قراءة محتوى المصدر
    content = src_path.read_text(encoding="utf-8", errors="replace")

    print(f"📄 نسخ {src_name} إلى مجلدات اللغات الـ {len(LOCALES)} غير العربية...\n")

    copied = 0
    for lang in LOCALES:
        lang_dir = ROOT / lang
        lang_dir.mkdir(exist_ok=True)

        dst_path = lang_dir / src_name
        dst_content = content

        # تغيير lang attribute
        #ماطبة <html lang="ar" ...> أو <html lang="ar" ...>
        dst_content = re.sub(
            r'<html\s+lang="ar"',
            f'<html lang="{lang}"',
            dst_content,
            count=1
        )

        # تغيير dir attribute (rtl -> ltr للغات غير العربية)
        #ماطبة dir="rtl" أو dir="ltr"
        dst_content = re.sub(
            r'\sdir="rtl"',
            f' dir="ltr"',
            dst_content,
            count=1
        )

        # إذا لم يكن هناك dir attribute، أضفه بعد lang
        if ' dir=' not in dst_content[:200]:
            dst_content = dst_content.replace(
                f'<html lang="{lang}"',
                f'<html lang="{lang}" dir="ltr"',
                1
            )

        dst_path.write_text(dst_content, encoding="utf-8")
        copied += 1
        print(f"  ✅ {lang}/{src_name}")

    print(f"\n✅ تم نسخ {copied} ملف إلى {len(LOCALES)} مجلد لغة")
    print("\n💡 بعد ذلك، شغّل: python scripts/i18n_build.py --write")
    print("   لتطبيق الترجمات من i18n/strings.json على الصفحات المنسوخة")

if __name__ == "__main__":
    main()
