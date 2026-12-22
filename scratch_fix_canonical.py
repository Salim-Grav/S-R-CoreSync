#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
إصلاح canonical URLs في صفحات اللغات غير المحولة بنظام القوالب الجديد.
يجب أن يشير canonical إلى /<lang>/ وليس إلى / فقط.
"""

from pathlib import Path
import re

ROOT = Path("K:/I-Ai/App/S&R CoreSync/Project")

# اللغات التي لديها مجلدات صفحات
LANG_DIRS = [d for d in ROOT.iterdir() if d.is_dir() and len(d.name) == 2 and d.name != "__pycache__"]

def fix_canonical(lang_dir: Path):
    lang = lang_dir.name
    index_path = lang_dir / "index.html"
    if not index_path.exists():
        return 0
    
    content = index_path.read_text(encoding="utf-8", errors="replace")
    
    # pattern للتعامل مع المسافات المتغيرة بين الوسم والقيم
    old_pattern = r'<link\s+rel\s*=\s*["\']canonical["\']\s*href\s*=\s*["\']https://sr-coresync\.com/["\']'
    new_canonical = f'<link rel="canonical" href="https://sr-coresync.com/{lang}/">'
    
    matches = list(re.finditer(old_pattern, content))
    if matches:
        content = re.sub(old_pattern, new_canonical, content)
        index_path.write_text(content, encoding="utf-8")
        print(f"✅ تم إصلاح canonical في {lang}/index.html ({len(matches)} استبدال)")
        return 1
    else:
        # التحقق إذا كان الـ canonical صحيحًا بالفعل
        expected = f'https://sr-coresync.com/{lang}/'
        if expected in content:
            print(f"ℹ️  {lang}/index.html - canonical صحيح بالفعل")
            return 0
        else:
            print(f"⚠️  {lang}/index.html - لم يتم العثور على canonical متوقع")
            return 0

def main():
    fixed = 0
    for lang_dir in sorted(LANG_DIRS):
        fixed += fix_canonical(lang_dir)
    print(f"\nتم إصلاح {fixed} صفحة")

if __name__ == "__main__":
    main()
