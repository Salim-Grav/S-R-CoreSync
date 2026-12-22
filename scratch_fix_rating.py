#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
إ Ersatz نصوص "التقييم 5 من 5" بالقيم الصحيحة في صفحات sv و tr.
"""

from pathlib import Path
import re

ROOT = Path("K:/I-Ai/App/S&R CoreSync/Project")

# القيم الصحيحة لكل لغة
RATING_VALUES = {
    "sv": "Betyg 5 av 5",
    "tr": "5 üzerinden 5 puan",
}

FILES_TO_FIX = [
    ("sv", "sv/index.html"),
    ("sv", "sv/preview-hero-v2.html"),
    ("tr", "tr/preview-hero-v2.html"),
]

def fix_rating(lang: str, filepath: Path):
    if lang not in RATING_VALUES:
        return 0
    
    correct_value = RATING_VALUES[lang]
    content = filepath.read_text(encoding="utf-8", errors="replace")
    
    # استبدال aria-label="التقييم 5 من 5" بالقيمة الصحيحة
    pattern = r'aria-label="التقييم 5 من 5"'
    matches = list(re.finditer(pattern, content))
    
    if matches:
        content = re.sub(pattern, f'aria-label="{correct_value}"', content)
        filepath.write_text(content, encoding="utf-8")
        print(f"✅ تم إصلاح {filepath} ({len(matches)} استبدال)")
        return len(matches)
    else:
        print(f"ℹ️  {filepath} - لا توجد استبدالات مطلوبة")
        return 0

def main():
    total = 0
    for lang, filepath in FILES_TO_FIX:
        path = ROOT / filepath
        if path.exists():
            total += fix_rating(lang, path)
        else:
            print(f"⚠️  {filepath} غير موجود")
    
    print(f"\nتم إصلاح {total} استبدال إجمالاً")

if __name__ == "__main__":
    main()
