#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_merge.py — جمع جميع ملفات الترجمة في مصدر حقيقة موحد (i18n/strings.json)

يقرأ:
  - i18n/_master.json     (المصدر العربي، 2497 مسار)
  - i18n/en.json, tr.json, de.json, ... (ترجمات جزئية للغات الأخرى)

يكتب:
  - i18n/strings.json     (مصدر الحقيقة الموحد: key=XPath, value={ar, en, tr, ... , kind})
"""

from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parent.parent
I18N = ROOT / "i18n"

# اللغات الـ 29 المدعومة في الموقع
LOCALES = [
    "ar", "en", "nl", "de", "fr", "tr", "es", "it", "pt",
    "bg", "cs", "da", "el", "et", "fi", "ga", "hr", "hu",
    "ku", "lt", "lv", "mt", "no", "pl", "ro", "sk", "sl", "sv", "ckb",
]

INPUT_FILES = {
    "ar": "_master.json",
    "en": "en.json",
    "tr": "tr.json",
    "de": "de.json",
    "fr": "fr.json",
    "nl": "nl.json",
    "es": "es.json",
    "it": "it.json",
    "pt": "pt.json",
    "bg": "bg.json",
    "cs": "cs.json",
    "da": "da.json",
    "el": "el.json",
    "et": "et.json",
    "fi": "fi.json",
    "ga": "ga.json",
    "hr": "hr.json",
    "hu": "hu.json",
    "ku": "ku.json",
    "lt": "lt.json",
    "lv": "lv.json",
    "mt": "mt.json",
    "no": "no.json",
    "pl": "pl.json",
    "ro": "ro.json",
    "sk": "sk.json",
    "sl": "sl.json",
    "sv": "sv.json",
    "ckb": "ckb.json",
}

def load_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8", errors="replace"))
    except FileNotFoundError:
        return {}
    except json.JSONDecodeError as e:
        print(f"⚠️  خطأ في تحليل {path}: {e}")
        return {}

def main():
    merged = {}
    stats = {loc: 0 for loc in LOCALES}

    for loc, fname in INPUT_FILES.items():
        data = load_json(I18N / fname)
        for xpath, entry in data.items():
            # _master.json يستخدم تنسيق {kind, ar}
            # الملفات الأخرى تستخدم التنسيق المباشر {xpath: "النص المترجم"}
            if isinstance(entry, dict) and "kind" in entry:
                kind = entry.get("kind", "text")
                text = entry.get(loc, "")
                if loc == "ar":
                    text = entry.get("ar", "")
            else:
                kind = "text"
                text = entry if isinstance(entry, str) else ""

            if xpath not in merged:
                merged[xpath] = {"kind": kind}
                for l in LOCALES:
                    merged[xpath][l] = ""

            merged[xpath]["kind"] = kind
            merged[xpath][loc] = text
            stats[loc] += 1

    # ترتيب المفاتيح لضمان الثبات
    sorted_merged = dict(sorted(merged.items()))

    out_path = I18N / "strings.json"
    out_path.write_text(
        json.dumps(sorted_merged, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print("✅ تم إنشاء مصدر الحقيقة الموحد: i18n/strings.json")
    print(f"   إجمالي المسارات: {len(sorted_merged)}")
    print(f"   اللغات المدعومة: {len(LOCALES)}")
    print("\nإحصائيات الترجمات لكل لغة:")
    total_filled = 0
    for loc in LOCALES:
        filled = sum(1 for v in sorted_merged.values() if v.get(loc, "").strip())
        total_filled += filled
        bar = "█" * (filled // 50)
        print(f"   {loc:>4}: {filled:>5} / {len(sorted_merged)}  {bar}")
    print(f"\nإجمالي الترجمات المملوءة: {total_filled}")
    print(f"الملف الناتج: {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")

if __name__ == "__main__":
    main()
