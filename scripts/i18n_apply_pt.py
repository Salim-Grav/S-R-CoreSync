#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_pt.py — تطبيق الترجمات البرتغالية على strings.json

يقرأ ترجمات برتغالية من قاموس مدمج ويحدث الحقل 'pt' في i18n/strings.json
للنصوص التي تطابق المفتاح العربي.

الاستخدام:
  python scripts/i18n_apply_pt.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات البرتغالية (البرازيلية) التي قدمها المستخدم
PT_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1 a 5 usuários principais",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ Tipo de sistema e soluções necessárias:",
    "2 - 3 أسابيع": "2 a 3 semanas",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Escopo e escala das operações:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Módulos e funcionalidades avançadas (complementos):",
    "4 - 6 أسابيع": "4 a 6 semanas",
    "4-5 أسابيع": "4 a 5 semanas",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Cronograma e entrega:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6 a 30 usuários com permissões avançadas",
    "7 - 10 أيام عمل": "7 a 10 dias úteis",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for ar_text, pt_text in PT_TRANSLATIONS.items():
        if ar_text in strings:
            entry = strings[ar_text]
            if isinstance(entry, dict):
                entry["pt"] = pt_text
                applied += 1
            else:
                not_found += 1
        else:
            not_found += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة برتغالية في strings.json")
    if not_found:
        print(f"⚠️  {not_found} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
