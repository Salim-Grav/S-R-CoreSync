#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
إصلاح canonical URLs في جميع الصفحات المولدة للـ 5 لغات.
يجب أن يشير canonical إلى /<lang>/<page> وليس إلى /<page> أو / فقط.
"""

from pathlib import Path
import re

ROOT = Path("K:/I-Ai/App/S&R CoreSync/Project")
LANGS = ["ar", "en", "nl", "de", "tr"]

def fix_canonical_in_file(filepath: Path):
    content = filepath.read_text(encoding="utf-8", errors="replace")
    original = content
    
    # تحديد اسم الصفحة من المسار (مثل: index.html, demo.html)
    page_name = filepath.name  # مثال: index.html
    
    # تحديد اللغة من المجلد الأصل
    lang = filepath.parent.name  # مثال: en, nl, de, tr, ar
    
    # patterns للإصلاح:
    # 1. href="{{siteUrl}}/page.html" -> href="{{siteUrl}}/lang/page.html"
    # 2. href="https://sr-coresync.com/page.html" -> href="https://sr-coresync.com/lang/page.html"
    # 3. href="https://sr-coresync.com/" (لصفحة index) -> href="https://sr-coresync.com/lang/"
    
    # نمط عام: بعد domain، أضف /lang/ قبل مسار الصفحة
    # لكن نريد أن نغطي الحالتين: مع اسم الصفحة وبدونه (index)
    
    # استبدال {{siteUrl}}/X → {{siteUrl}}/lang/X
    content = re.sub(
        r'(href\s*=\s*["\']\{\{siteUrl\}\}/)([^"\']*)(["\'])',
        lambda m: f'{m.group(1)}{lang}/{m.group(2)}{m.group(3)}' if not m.group(2).startswith(lang + '/') else m.group(0),
        content
    )
    
    # استبدال https://sr-coresync.com/X → https://sr-coresync.com/lang/X
    content = re.sub(
        r'(href\s*=\s*["\']https://sr-coresync\.com/)([^"\']*)(["\'])',
        lambda m: f'{m.group(1)}{lang}/{m.group(2)}{m.group(3)}' if not m.group(2).startswith(lang + '/') else m.group(0),
        content
    )
    
    if content != original:
        filepath.write_text(content, encoding="utf-8")
        return True
    return False

def main():
    fixed = 0
    total = 0
    for lang in LANGS:
        lang_dir = ROOT / lang
        if not lang_dir.exists():
            continue
        for html_file in sorted(lang_dir.glob("*.html")):
            total += 1
            if fix_canonical_in_file(html_file):
                fixed += 1
                print(f"✅ تم إصلاح canonical في {lang}/{html_file.name}")
    
    print(f"\nتم إصلاح {fixed} من أصل {total} صفحة")

if __name__ == "__main__":
    main()
