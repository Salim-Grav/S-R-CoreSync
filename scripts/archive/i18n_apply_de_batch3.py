#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_apply_de_batch3.py — تطبيق الترجمات الألمانية (الدفعة 3 - النصوص المتبقية) على strings.json

يبحث عن الإدخالات حسب قيمة الحقل 'ar' ويحدث الحقل 'de' فيها.

الاستخدام:
  python scripts/i18n_apply_de_batch3.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# الترجمات الألمانية (الدفعة 3 - النصوص المتبقية) التي قدمها المستخدم
DE_TRANSLATIONS = {
    "English (English)": "Englisch (Englisch)",
    "GB": "GB",
    "Español (Spanish)": "Spanisch (Spanisch)",
    "ES": "ES",
    "العربية (Arabic (HQ Master))": "Arabisch (Arabisch (HQ Master))",
    "SA": "SA",
    "Türkçe (Turkish)": "Türkisch (Türkisch)",
    "TR": "TR",
    "Open Full 29 Languages Menu": "Menü mit allen 29 Sprachen öffnen",
    "29": "29",
    "إغلاق": "Schließen",
    "×": "×",
    "حاسبة كفاءة التكاليف والعائد الاستثماري والوفر السنوي": "Rechner für Kosteneffizienz, Investitionsrendite (ROI) und jährliche Einsparungen",
    "حاسبة التوفير المالي وهندسة الكفاءة لشركتك": "Rechner für finanzielle Einsparungen und Effizienzoptimierung für Ihr Unternehmen",
    "حساب فوري تقديري لمقدار التوفير المالي والوقتي السنوي بعد تطبيق حلول S&R CoreSync.": "Sofortige Schätzung der jährlichen Zeit- und Kostenersparnis durch den Einsatz der S&R CoreSync-Lösungen.",
    "التكاليف التشغيلية والإدارية والمحاسبية الحالية (شهرياً):": "Aktuelle Betriebs-, Verwaltungs- und Buchhaltungskosten (monatlich):",
    "€ 6,500": "6.500 €",
    "€ 6,500": "6.500 €",
    "Monthly Operational Cost": "Monatliche Betriebskosten",
    "6500": "6500",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    applied = 0
    not_found = 0

    for entry in strings.values():
        if not isinstance(entry, dict):
            continue
        ar_text = entry.get("ar", "").strip()
        if ar_text in DE_TRANSLATIONS:
            entry["de"] = DE_TRANSLATIONS[ar_text]
            applied += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم تطبيق {applied} ترجمة ألمانية في strings.json")
    if len(DE_TRANSLATIONS) - applied > 0:
        print(f"⚠️  {len(DE_TRANSLATIONS) - applied} نص لم يُعثر عليه في strings.json")


if __name__ == "__main__":
    main()
