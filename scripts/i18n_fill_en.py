#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_fill_en.py — ملء الترجمات الإنجليزية للنصوص غير المترجمة في strings.json

يملأ قيمة اللغة الإنجليزية ('en') لكل نص غير مترجم في i18n/strings.json.
اللغات الأخرى تحتفظ بالنص العربي كقيمة افتراضية (fallback) حتى تُترجم لاحقاً.

الاستخدام:
  python scripts/i18n_fill_en.py
"""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
STRINGS = ROOT / "i18n" / "strings.json"

# trMap: النص العربي → الترجمة الإنجليزية
EN_TRANSLATIONS = {
    "1 - 5 مستخدمين أساسيين": "1 - 5 core users",
    "1️⃣ نوع المنظومة والحلول المطلوبة:": "1️⃣ System type and required solutions:",
    "2 - 3 أسابيع": "2 - 3 weeks",
    "2️⃣ نطاق وحجم العمليات (Scale):": "2️⃣ Scope and scale of operations:",
    "3️⃣ الوحدات والمميزات المتقدمة (Add-ons):": "3️⃣ Advanced modules and features (Add-ons):",
    "4 - 6 أسابيع": "4 - 6 weeks",
    "4-5 أسابيع": "4-5 weeks",
    "4️⃣ الجدول الزمني والتسليم (Timeline):": "4️⃣ Timeline and delivery:",
    "6 - 30 مستخدم مع صلاحيات متقدمة": "6 - 30 users with advanced permissions",
    "7 - 10 أيام عمل": "7 - 10 business days",
    "S&R CoreSync — حاسبة التكلفة والتقدير": "S&R CoreSync — Cost Calculator and Estimation",
    "S&R CoreSync • حاسبة عروض الأسعار الذكية": "S&R CoreSync • Smart Quote Calculator",
    "أصول متجهة غير محدودة، دليل الهوية ومجسمات 3D.": "Unlimited vector assets, brand guidelines and 3D models.",
    "أنظمة ERP & المالية": "ERP & Financial Systems",
    "إجمالي التكلفة التقديرية للاستثمار:": "Total estimated investment cost:",
    "إدارة الموارد، الفواتير، ونقاط البيع السحابية.": "Resource management, invoicing, and cloud POS.",
    "إطلاق VIP طارئ (+30%)": "Emergency VIP launch (+30%)",
    "إغلاق ✕": "Close ✕",
    "اختر أولوية وسرعة إطلاق المشروع:": "Select project priority and launch speed:",
    "اختر المنصة الأساسية التي تلبي أهداف أعمالك بدقة:": "Select the core platform that precisely meets your business goals:",
    "اسم الشركة أو المؤسسة الموقرة...": "Esteemed company or institution name...",
    "اسم المسؤول الكريم...": "Honorable officer name...",
    "اعتماد S&R CoreSync:": "S&R CoreSync accreditation:",
    "اعتماد وقبول الطرف الثاني:": "Second party acceptance and accreditation:",
    "الإجمالي الصافي:": "Net total:",
    "البيان ونطاق العمل": "Statement and scope of work",
    "التاريخ: 14 أكتوبر 2026": "Date: October 14, 2026",
    "التوقيع والختم الرسمي": "Official signature and stamp",
    "الحالة: عرض سعر رسمي معتمد": "Status: Official accredited quote",
    "الرئيسية ⌂": "Home ⌂",
    "العائد المتوقع (ROI)": "Expected return (ROI)",
    "العرض سارٍ لمدة 30 يوماً من تاريخ إصداره، ومحمي باتفاقية عدم إفصاح رسمية (NDA).": "Offer valid for 30 days from issuance date, protected by official NDA.",
    "القيمة الاستثمارية": "Investment value",
    "المجموع الأساسي:": "Base total:",
    "المدة التقديرية": "Estimated duration",
    "المدير التنفيذي": "Executive Director",
    "الهوية البصرية وشعارات 4K": "Visual identity and 4K logos",
    "بنر توجيه ذكي لحاسبة المنصات السيادية الجاهزة للترخيص": "Smart banner for sovereign platform calculator ready for licensing",
    "بنية Microservices وتعدد المشتركين Multi-tenant.": "Microservices architecture and multi-tenant.",
    "ترخيص دائم بدون رسوم تجديد سنوية.": "Permanent license with no annual renewal fees.",
    "تسليم الكود المصدري الكامل وترخيص غير محدود": "Full source code delivery and unlimited license",
    "تطبيق هاتف أصلي (iOS & Android Native)": "Native mobile app (iOS & Android Native)",
    "تطبيقات عالية الاستجابة مع إشعارات Push.": "Highly responsive apps with Push notifications.",
    "تفصيل البنود والخدمات:": "Terms and services breakdown:",
    "تكامل بوابات الدفع (Stripe & iDEAL & Mada)": "Payment gateway integration (Stripe & iDEAL & Mada)",
    "توافق كامل RTL و LTR وتبديل لغوي فوري.": "Full RTL & LTR compatibility and instant language switching.",
    "توليد فوري لعروض الأسعار الرسمية، حساب العائد على الاستثمار ووثائق الـ PDF": "Instant official quote generation, ROI calculation and PDF documents",
    "حاسبة المشاريع التقديرية وتوليد عروض الأسعار الرسمية الفورية بصيغة PDF - S&R CoreSync.": "Project estimation calculator and instant official quote PDF generation - S&R CoreSync.",
    "حاسبة تراخيص White-Label 🏛️": "White-Label License Calculator 🏛️",
    "حاسبة ومولد عروض الأسعار الفورية والـ PDF • S&R CoreSync": "Instant quote calculator and PDF generator • S&R CoreSync",
    "حدد حجم مؤسستك وعدد المستخدمين المستهدفين:": "Specify your organization size and target number of users:",
    "خصّص عدد المقاعد، نوع التثبيت (SaaS / On-Premise)، الإضافات والذكاء الاصطناعي، واستخرج فوراً عرض سعر PDF معتمد ومفصّل بهوية مؤسستك.": "Customize number of seats, installation type (SaaS / On-Premise), add-ons and AI, and instantly extract an official detailed PDF quote with your organization's identity.",
    "دعم اللغات الثلاث المتزامن (AR / NL / EN)": "Simultaneous tri-language support (AR / NL / EN)",
    "دولار ($)": "Dollar ($)",
    "ربط فوري وآمن بالبنوك الأوروبية والخليجية.": "Instant and secure connection with European and Gulf banks.",
    "روبوت استشاري ذكي وأتمتة المهام المتكررة.": "Smart advisory robot and repetitive task automation.",
    "ريال (SAR)": "Riyal (SAR)",
    "سوق البرمجيات 💻": "Software market 💻",
    "شركة متوسطة / فروع متعددة": "Medium company / Multiple branches",
    "شركة ناشئة / فرع واحد": "Startup / Single branch",
    "شروط الاعتماد والضمان المالي:": "Accreditation terms and financial guarantee:",
    "ضريبة القيمة المضافة (0% B2B Reverse):": "VAT (0% B2B Reverse):",
    "عناية: المدير التنفيذي": "Attention: Executive Director",
    "فتح حاسبة تراخيص White-Label ←": "Open White-Label License Calculator ←",
    "فعّل المكونات الإضافية لتعزيز قوة نظامك:": "Enable add-ons to enhance your system's power:",
    "قياسي ومدروس": "Standard and studied",
    "م. سليم عزيزة • المؤسس والمدير التنفيذي": "Eng. Salim Azizah • Founder and Executive Director",
    "مؤسسة رواد الأعمال العالمية": "Global Entrepreneurs Foundation",
    "مؤسسة كبرى / بنية سحابية دولية": "Large institution / International cloud infrastructure",
    "متاجر إلكترونية عالية السرعة وتتبع الشحنات.": "High-speed e-commerce stores and shipment tracking.",
    "متسارع (+15%)": "Accelerated (+15%)",
    "محرك الذكاء الاصطناعي وأتمتة العمليات": "AI engine and process automation",
    "مدة التنفيذ المعتمدة": "Approved execution duration",
    "مستخدمين غير محدودين + خوادم مخصصة": "Unlimited users + Dedicated servers",
    "مضمن في الحزمة": "Included in package",
    "معرض المشاريع 🎨": "Projects exhibition 🎨",
    "مقدم إلى السادة المحترمين:": "Presented to the honorable gentlemen:",
    "منصات SaaS سحابية مخصصة": "Dedicated cloud SaaS platforms",
    "منصات التجارة وسلاسل الإمداد": "Commerce and supply chain platforms",
    "نظام الدفع: 50% دفعة مقدمة عند توقيع العقد، و50% بعد الفحص والاعتماد النهائي.": "Payment system: 50% advance payment upon contract signing, and 50% after inspection and final accreditation.",
    "هل تبحث عن ترخيص إحدى منصاتنا السيادية الجاهزة (CivicSync™ / HealthBridge™ / OmniBakery™)?": "Looking to license one of our ready sovereign platforms (CivicSync™ / HealthBridge™ / OmniBakery™)?",
    "يبدأ من €1,200": "Starting from €1,200",
    "يبدأ من €2,400": "Starting from €2,400",
    "يبدأ من €3,400": "Starting from €3,400",
    "يبدأ من €4,800": "Starting from €4,800",
    "يشمل الدعم الفني وضمان الأمان الشامل لمدة 12 شهراً مجاناً بعد التدشين.": "Includes technical support and comprehensive security warranty for 12 months free after launch.",
    "يورو (€)": "Euro (€)",
    "⚡ تثبيت العرض وحجز استشارة VIP مباشرة": "⚡ Lock quote and book direct VIP consultation",
    "🌍 واجهة ثلاثية اللغات (عربي/هولندي/إنجليزي)": "🌍 Trilingual interface (Arabic/Dutch/English)",
    "💳 بوابات الدفع المتعددة المعتمدة": "💳 Multiple accredited payment gateways",
    "📄 عرض وتنزيل عرض السعر الرسمي (PDF)": "📄 View and download official quote (PDF)",
    "📜 عرض سعر رسمي معتمد • S&R CoreSync": "📜 Official accredited quote • S&R CoreSync",
    "📱 تطبيقات الهواتف الذكية الأصلية": "📱 Native smartphone apps",
    "🔑 الملكية التامة للكود المصدري": "🔑 Full source code ownership",
    "🖨️ طباعة / حفظ كـ PDF": "🖨️ Print / Save as PDF",
    "🤖 محرك الذكاء الاصطناعي والأتمتة": "🤖 AI engine and automation",
}


def main():
    strings = json.loads(STRINGS.read_text(encoding="utf-8", errors="replace"))

    filled = 0
    skipped = 0
    missing = 0

    for ar_text, entry in strings.items():
        if not isinstance(entry, dict) or "kind" not in entry:
            continue

        # إذا كانت القيمة الإنجليزية غير مساوية للنص العربي، فهي مترجمة بالفعل
        current_en = entry.get("en", "")
        if current_en and current_en != ar_text:
            skipped += 1
            continue

        if ar_text in EN_TRANSLATIONS:
            entry["en"] = EN_TRANSLATIONS[ar_text]
            filled += 1
        else:
            missing += 1

    STRINGS.write_text(
        json.dumps(dict(sorted(strings.items())), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"✅ تم ملء {filled} ترجمة إنجليزية جديدة")
    print(f"⏭️  تم تخطي {skipped} نص (مترجم بالفعل)")
    print(f"⚠️  {missing} نص لا توجد له ترجمة إنجليزية في القاموس")


if __name__ == "__main__":
    main()
