/*
 * S&R CoreSync - Sovereign Smart Business Advisor
 * PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY
 * Copyright (c) 2026 S&R CoreSync. All Rights Reserved.
 *
 * External script compliant with strict CSP (No inline script hashes needed)
 */

(function () {
   'use strict';

   // ══════════════════════════════════════════════════════════════
   // Language detection based on document.documentElement.lang
   // ══════════════════════════════════════════════════════════════
   var LANG = (document.documentElement && document.documentElement.lang) || 'ar';
   var SUPPORTED_LANGS = ['ar', 'en', 'de', 'nl', 'tr'];
   if (SUPPORTED_LANGS.indexOf(LANG) === -1) {
       LANG = 'ar';
   }

   var SPEECH_LOCALES = {
       ar: 'ar-SA',
       en: 'en-US',
       de: 'de-DE',
       nl: 'nl-NL',
       tr: 'tr-TR'
   };

   // ══════════════════════════════════════════════════════════════
   // i18n: ar = original Arabic content kept as-is; en/de/nl/tr = translations
   // Use t('key', {placeholder: value}) to render every user-facing string
   // ══════════════════════════════════════════════════════════════
   function t(key, params) {
       var strings = i18n[LANG] || i18n.ar;
       var text = strings[key] !== undefined ? strings[key] : (i18n.ar[key] || key);
       if (params) {
           Object.keys(params).forEach(function (p) {
               text = text.replace(new RegExp('{{' + p + '}}', 'g'), params[p]);
           });
       }
       return text;
   }

   var i18n = {
       ar: {
           cases: [
               {
                   id: 'SR-CASE-2026-081',
                   clientName: 'أبو جميل (مطعم دمشق الأصيل)',
                   type: 'غرامة تأخير إقرار BTW مصلحة الضرائب',
                   amount: '€4,500',
                   deadline: '18 نوفمبر 2026',
                   status: 'قيد الاعتراض والتخفيض',
                   statusClass: 'pending',
                   assignedTo: 'أ. رودين (المحاسب المعتمد)',
                   notes: 'إهمال المحاسب السابق لموعد الربع الثاني. تم إعداد مذكرة Bezwaarschrift لطلب الإعفاء استناداً لمبدأ حسن النية وحداثة العهد بنظام KVK.'
               },
               {
                   id: 'SR-CASE-2026-082',
                   clientName: 'كافيه الياسمين (أمستردام وست)',
                   type: 'مخالفة ترخيص إشغال رصيف البلدية (Gemeente)',
                   amount: '€1,850',
                   deadline: '24 نوفمبر 2026',
                   status: 'تم التخفيض بنسبة 70%',
                   statusClass: 'resolved',
                   assignedTo: 'أ. رودين (المحاسب المعتمد)',
                   notes: 'تم تقديم اعتراض رسمي بعدم استلام الإخطار التمهيدي، وتخفيض المخالفة إلى €550.'
               },
               {
                   id: 'SR-CASE-2026-083',
                   clientName: 'سوبرماركت البركة للتموين الغذائي',
                   type: 'تسوية ضرائب رواتب وأجور موظفين (Loonheffing)',
                   amount: '€8,200',
                   deadline: '02 ديسمبر 2026',
                   status: 'جدولة معتمدة من الضرائب',
                   statusClass: 'resolved',
                   assignedTo: 'فريق المحاسبة القانونية',
                   notes: 'تمت الموافقة على خطة دفع مقسطة على 12 شهراً بدون فوائد تأخير جزائية.'
               }
           ],
           newCase: {
               amount: 'قيد التقدير',
               deadline: '6 أسابيع',
               status: 'ملف جديد قيد التدقيق',
               assignedTo: 'أ. رودين (المحاسب المعتمد)'
           },
           newCaseNotes: 'تم تسجيل العميل عبر بوابة الانضمام السريع من مدينة {{city}}. الهاتف: {{phone}}.',
           micListening: '🎙️ جاري الاستماع إلى صوتك الآن... تحدث بحرية',
           micError: 'تعذر التعرف الصوتي: {{error}}. يمكنك الكتابة مباشرة.',
           micSuccess: 'تم تسجيل الصوت بنجاح! انقر للحديث مرة أخرى أو انقر "تشخيص المشكلة".',
           alertNoSpeechSupport: 'المتصفح الحالي لا يدعم Web Speech API. يمكنك الكتابة مباشرة في الصندوق أدناه.',
           alertEnterDetails: 'يرجى التحدث بالصوت أو كتابة تفاصيل المشكلة أو اختيار أحد القوالب الشائعة أولاً.',
           statusAnalyzing: 'جاري التحليل القانوني...',
           statusDone: 'تم إعداد المسودة والتكييف بنجاح',
           analysisAdaptation: '✅ التكييف القانوني الأولي للحالة:',
           analysisReduction: 'نسبة التخفيض أو الإسقاط المتوقعة: 70% - 100%',
           analysisPenaltyType: 'النكول أو التأخير غير المتعمد في إقرار BTW',
           analysisOtherPenalty: 'مخالفة إدارية / ترخيص بلدي',
           analysisFineClassification: 'تصنيف الغرامة:',
           analysisEstimatedAmount: 'المبلغ المقدر:',
           analysisLegalDeadline: 'المهلة القانونية (Bezwaartermijn): 6 أسابيع من تاريخ الإشعار (موجب المادة 6:7 من قانون الإدارة العامة الهولندي Awb).',
           analysisLegalBasis: 'السند القانوني للاعتراض: انعدام القصد الجنائي (Afwezigheid van alle schuld - AVAS)، وإثبات إهمال المحاسب السابق، مع تقديم الإقرار فوراً وإثبات حسن النية.',
           analysisDraftTitle: '📜 مسودة خطاب الاعتراض الرسمي بالهولندية (Bezwaarschrift Concept):',
           btnCopyDraft: '📋 نسخ المسودة',
           btnCopyDraftDone: '✓ تم النسخ!',
           btnAssignRodin: '⚖️ إرسال وتخصيص الملف للأستاذ رودين (المحاسب المعتمد)',
           alertAssigned: 'تم تسجيل القضية بنجاح وتخصيصها في لوحة تحكم المحاسب القانوني (الأستاذ رودين) وتجهيز إشعار المتابعة.',
           btnViewCase: 'عرض المسودة',
           alertCaseDetails: 'تفاصيل القضية [{{id}}]:\nالعميل: {{clientName}}\nالمسؤول: {{assignedTo}}\nملاحظات: {{notes}}',
           onboardingSuccessTitle: '🎉 تم تسجيل النشاط بنجاح وإنشاء الملف الرقمي!',
           onboardingSuccessBody: 'تم ربط ملف <strong>{{bName}}</strong> بإدارة المحاسب القانوني المعتمد <strong>(الأستاذ رودين)</strong>. تم إنشاء مذكرة ترحيبية وتجهيز قناة تواصل مباشرة لحل كافة الغرامات والالتزامات الضريبية فوراً.',
           btnGotoAccountant: 'الانتقال إلى لوحة المحاسب لمشاهدة الملف',
           waDispatch: 'مرحباً S&R CoreSync - المستشار القانوني والمحاسبي الذكي للأعمال:\nأود استشارة عاجلة بخصوص مخالفة/غرامة ضريبية مع مصلحة الضرائب الهولندية (Belastingdienst) وتنسيق موعد مع المحاسب القانوني المعتمد (الأستاذ رودين).',
           engineBvRecommended: 'موصى به بقوة (توفير ضرائب وحماية أصول)',
           engineBvCurrent: 'الكيان الفردي أوفر حالياً (استفادة من MKB)',
           engineBvBadgeYes: 'موصى به بقوة ✓',
           engineBvBadgeNo: 'الكيان الحالي كافٍ',
           engineComplianceSafe: 'آمن ومحصّن',
           engineComplianceNeedsWork: 'يتطلب معالجة محاسبية',
           engineComplianceLabel: 'مؤشر الامتثال: {{score}}% ({{status}})',
           engineRecsHeader: '📋 التوصيات الاستراتيجية الخمس للمنشأة ({{sector}}):',
           engineRecsSub: 'معايير IFRS والضرائب 2026',
           engineRec1Title: '1. الهيكل القانوني وحماية الأصول (Legal Entity & Asset Protection)',
           engineRec1DescYes: 'بما أن الأرباح التشغيلية بلغت {{profit}}، يُنصح بالتحول الاستراتيجي إلى شركة BV لعزل الذمة المالية الشخصية وتفادي الشريحة الضريبية العليا Box 1 (49.5%).',
           engineRec1DescNo: 'الكيان الحالي ({{entityName}}) يحقق الاستفادة القصوى من حوافز ريادة الأعمال وإعفاء MKB بنسبة 13.31%، ولا حاجة ملحة لتحمل تكاليف تأسيس BV حالياً.',
           engineRec2Title: '2. كفاءة ضريبة القيمة المضافة واسترداد الفواتير (BTW Optimization)',
           engineRec2Desc: 'يتم تفعيل استرداد ضريبة القيمة المضافة بنسبة 21% على كافة الأجهزة والمشتريات الاستثمارية ({{investments}})، مما يوفر استرداداً نقدياً فورياً بقيمة {{vatRefund}} من مصلحة الضرائب.',
           engineRec3Title: '3. حافز الاستثمار للشركات الصغيرة (KIA Investment Allowance)',
           engineRec3DescYes: 'تم اعتماد خصم استثمار الأجهزة والتجهيزات (KIA) بقيمة {{kia}} يخصم مباشرة من الوعاء الضريبي، مما يقلل الالتزام الضريبي السنوي فورياً.',
           engineRec3DescNo: 'للاستفادة من خصم KIA السنوي، احرص على أن تتجاوز استثمارات الأجهزة والتجهيزات عتبة €2,800 سنوياً مع الاحتفاظ بالفواتير الرسمية باسم المنشأة.',
           engineRec4Title: '4. ضبط سجلات الرواتب وعقود العمالة (Payroll & Inspectie SZW)',
           engineRec4Desc: 'تم رصد ميزانية رواتب سنوية بقيمة {{payroll}}. نوصي بتطبيق عقود العمل المرنة وتوثيق نظام البصمة وسجلات الدوام لحماية المنشأة من غرامات التفتيش العمالي الهولندي.',
           engineRec5Title: '5. التحصين الاستباقي ومطابقة مصلحة الضرائب (Audit Safeguard)',
           engineRec5DescYes: 'تنبيه تدقيق: {{riskNotes}}. ينصح بجدولة مراجعة دورية مع الشريك المحاسبي القانوني المعتمد (الأستاذ رودين) لضبط قيود الإدخال وإرسال الإقرارات بانتظام.',
           engineRec5DescNo: 'المنشأة تقع ضمن النطاقات المعيارية المعتمدة لقطاع {{sector}}. يُنصح بالمحافظة على إرسال إقرارات BTW الشهرية/الربعية دون تأخير لتجنب غرامات النكول (Verzuimboete).',
           engineRiskHorecaCogs: 'نسبة المشتريات والمواد الخام خارج النطاق المعياري لقطاع المطاعم (المعيار: 28% - 35%).',
           engineRiskHorecaPayroll: 'نسبة الرواتب والعمالة مرتفعة مقارنة برقم المبيعات (تتجاوز 40%).',
           engineRiskRetailCogs: 'نسبة تكلفة البضائع للمتاجر تسترعي تدقيق مصلحة الضرائب.',
           engineRiskInvestments: 'استثمارات الأصول أقل من عتبة €2,800 المطلوبة لتفعيل خصم KIA الضريبي.',
           engineSectorHoreca: 'المطاعم والمقاهي والضيافة',
           engineSectorRetail: 'التجارة والتجزئة والمتاجر الإلكترونية',
           engineSectorServices: 'الخدمات المهنية والاستشارات وتقنية المعلومات',
           engineSectorConstruction: 'المقاولات والإنشاءات والصيانة العامة',
           engineSectorLogistics: 'الشحن والخدمات اللوجستية والنقل',
           engineEntityEenmanszaak: 'منشأة فردية (Eenmanszaak)',
           engineEntityVof: 'شركة تضامن وشراكة (VOF)',
           engineEntityBv: 'شركة ذات مسؤولية محدودة (BV)',
           engineEntityZzp: 'عمل حر مستقل (ZZP)',
           engineWhatsapp1: '🏛️ استشارة مالية وضريبية ذكية معتمدة (S&R CoreSync):',
           engineWhatsapp2: '🏢 القطاع: {{sector}}',
           engineWhatsapp3: '⚖️ الكيان: {{entity}}',
           engineWhatsapp4: '💶 المبيعات السنوية: €{{revenue}}',
           engineWhatsapp5: '📈 صافي الربح التشغيلي: €{{operatingProfit}}',
           engineWhatsapp6: '💰 الوفورات الضريبية المقدرة: €{{taxSavings}}',
           engineWhatsapp7: '🛡️ مؤشر الامتثال والأمان: {{auditScore}}%',
           engineWhatsapp8: 'نرجو جدولة مراجعة الملف مع المحاسب القانوني المعتمد (الأستاذ رودين).'
       },
       en: {
           cases: [
               {
                   id: 'SR-CASE-2026-081',
                   clientName: 'Abu Jamil (Damascus Authentic Restaurant)',
                   type: 'BTW late filing penalty (Dutch Tax Authority)',
                   amount: '€4,500',
                   deadline: 'November 18, 2026',
                   status: 'Under objection and reduction',
                   statusClass: 'pending',
                   assignedTo: 'A. Rodin (Certified Accountant)',
                   notes: 'Previous accountant missed the Q2 deadline. A Bezwaarschrift memorandum has been prepared to request exemption based on the principle of good faith and recent registration in the KVK system.'
               },
               {
                   id: 'SR-CASE-2026-082',
                   clientName: 'Yasmin Café (Amsterdam West)',
                   type: 'Municipality sidewalk occupancy permit violation (Gemeente)',
                   amount: '€1,850',
                   deadline: 'November 24, 2026',
                   status: 'Reduced by 70%',
                   statusClass: 'resolved',
                   assignedTo: 'A. Rodin (Certified Accountant)',
                   notes: 'A formal objection was filed for non-receipt of the preliminary notice, and the violation was reduced to €550.'
               },
               {
                   id: 'SR-CASE-2026-083',
                   clientName: 'Al Baraka Food Supermarket',
                   type: 'Employee payroll and wage tax settlement (Loonheffing)',
                   amount: '€8,200',
                   deadline: 'December 2, 2026',
                   status: 'Tax-authority approved installment plan',
                   statusClass: 'resolved',
                   assignedTo: 'Legal Accounting Team',
                   notes: 'A 12-month installment payment plan was approved without late-payment penalties.'
               }
           ],
           newCase: {
               amount: 'Under estimation',
               deadline: '6 weeks',
               status: 'New file under review',
               assignedTo: 'A. Rodin (Certified Accountant)'
           },
           newCaseNotes: 'The client was registered via the quick onboarding portal from the city of {{city}}. Phone: {{phone}}.',
           micListening: '🎙️ Listening to your voice now... speak freely',
           micError: 'Voice recognition failed: {{error}}. You can type directly instead.',
           micSuccess: 'Voice recorded successfully! Click to speak again or click "Diagnose the problem".',
           alertNoSpeechSupport: 'This browser does not support Web Speech API. You can type directly in the box below.',
           alertEnterDetails: 'Please speak or type the problem details, or choose one of the common templates first.',
           statusAnalyzing: 'Legal analysis in progress...',
           statusDone: 'Draft and legal classification prepared successfully.',
           analysisAdaptation: '✅ Initial legal classification of the case:',
           analysisReduction: 'Expected reduction or dismissal rate: 70% - 100%',
           analysisPenaltyType: 'Negligence penalty — unintentional late BTW filing',
           analysisOtherPenalty: 'Administrative violation / municipal license',
           analysisFineClassification: 'Fine classification:',
           analysisEstimatedAmount: 'Estimated amount:',
           analysisLegalDeadline: 'Legal deadline (Bezwaartermijn): 6 weeks from the date of notice (under Article 6:7 of the Dutch General Administrative Law Act Awb).',
           analysisLegalBasis: 'Legal basis for objection: absence of criminal intent (Afwezigheid van alle schuld - AVAS), proof of the previous accountant\'s negligence, immediate filing of the return, and proof of good faith.',
           analysisDraftTitle: '📜 Official objection letter draft in Dutch (Bezwaarschrift Concept):',
           btnCopyDraft: '📋 Copy draft',
           btnCopyDraftDone: '✓ Copied!',
           btnAssignRodin: '⚖️ Send and assign the file to Mr. Rodin (Certified Accountant)',
           alertAssigned: 'The case has been successfully registered and assigned to the legal accountant dashboard (Mr. Rodin), and a follow-up notice has been prepared.',
           btnViewCase: 'View draft',
           alertCaseDetails: 'Case details [{{id}}]:\nClient: {{clientName}}\nResponsible: {{assignedTo}}\nNotes: {{notes}}',
           onboardingSuccessTitle: '🎉 Business registered successfully and digital file created!',
           onboardingSuccessBody: 'The file of <strong>{{bName}}</strong> has been linked to the administration of the certified legal accountant (<strong>Mr. Rodin</strong>). A welcome memorandum has been created and a direct communication channel prepared to resolve all fines and tax obligations immediately.',
           btnGotoAccountant: 'Go to accountant dashboard to view the file',
           waDispatch: 'Hello S&R CoreSync - Smart Legal and Accounting Business Advisor:\nI would like an urgent consultation regarding a violation/tax fine with the Dutch Tax Authority (Belastingdienst) and to schedule an appointment with the certified legal accountant (Mr. Rodin).',
           engineBvRecommended: 'Strongly recommended (tax savings and asset protection)',
           engineBvCurrent: 'Sole proprietorship is currently cheaper (benefiting from MKB)',
           engineBvBadgeYes: 'Strongly recommended ✓',
           engineBvBadgeNo: 'Current entity is sufficient',
           engineComplianceSafe: 'Safe and fortified',
           engineComplianceNeedsWork: 'Requires accounting action',
           engineComplianceLabel: 'Compliance indicator: {{score}}% ({{status}})',
           engineRecsHeader: '📋 Five strategic recommendations for the business ({{sector}}):',
           engineRecsSub: 'IFRS and Tax Standards 2026',
           engineRec1Title: '1. Legal Entity & Asset Protection',
           engineRec1DescYes: 'Since operating profit reached {{profit}}, a strategic conversion to a BV is recommended to isolate personal finances and avoid the top Box 1 bracket (49.5%).',
           engineRec1DescNo: 'The current entity ({{entityName}}) maximizes entrepreneur incentives and the 13.31% MKB exemption; no urgent need to bear BV incorporation costs now.',
           engineRec2Title: '2. VAT Optimization & Invoice Recovery',
           engineRec2Desc: 'A 21% VAT refund is activated on all devices and investment purchases ({{investments}}), providing an immediate cash refund of {{vatRefund}} from the Tax Authority.',
           engineRec3Title: '3. Small Business Investment Allowance (KIA)',
           engineRec3DescYes: 'An investment deduction (KIA) of {{kia}} for devices and equipment has been approved, deducted directly from the tax base, immediately reducing the annual tax liability.',
           engineRec3DescNo: 'To benefit from the annual KIA deduction, ensure device and equipment investments exceed €2,800 per year and keep official invoices in the business name.',
           engineRec4Title: '4. Payroll Records & Employment Contracts (Inspectie SZW)',
           engineRec4Desc: 'Annual payroll budget of {{payroll}} recorded. We recommend flexible employment contracts and documenting time-clock and attendance records to protect the business from Dutch labor inspectorate fines.',
           engineRec5Title: '5. Proactive Audit Safeguard & Tax Authority Compliance',
           engineRec5DescYes: 'Audit alert: {{riskNotes}}. A periodic review is recommended with the certified legal accountant partner (Mr. Rodin) to adjust entries and file returns regularly.',
           engineRec5DescNo: 'The business falls within the approved standard ranges for the {{sector}} sector. It is recommended to keep filing monthly/quarterly VAT returns on time to avoid negligence fines (Verzuimboete).',
           engineRiskHorecaCogs: 'Cost of goods and materials ratio is outside the standard range for the restaurant sector (standard: 28% - 35%).',
           engineRiskHorecaPayroll: 'Payroll and labor cost ratio is high compared to sales (exceeds 40%).',
           engineRiskRetailCogs: 'Cost of goods ratio for stores attracts Tax Authority scrutiny.',
           engineRiskInvestments: 'Asset investments are below the €2,800 threshold required to activate the KIA tax deduction.',
           engineSectorHoreca: 'Restaurants, cafés and hospitality',
           engineSectorRetail: 'Retail trade and e-commerce stores',
           engineSectorServices: 'Professional services, consulting and IT',
           engineSectorConstruction: 'Contracting, construction and general maintenance',
           engineSectorLogistics: 'Shipping, logistics and transport services',
           engineEntityEenmanszaak: 'Sole proprietorship (Eenmanszaak)',
           engineEntityVof: 'General partnership (VOF)',
           engineEntityBv: 'Private limited company (BV)',
           engineEntityZzp: 'Freelance independent (ZZP)',
           engineWhatsapp1: '🏛️ Certified Smart Financial and Tax Consultation (S&R CoreSync):',
           engineWhatsapp2: '🏢 Sector: {{sector}}',
           engineWhatsapp3: '⚖️ Entity: {{entity}}',
           engineWhatsapp4: '💶 Annual revenue: €{{revenue}}',
           engineWhatsapp5: '📈 Net operating profit: €{{operatingProfit}}',
           engineWhatsapp6: '💰 Estimated tax savings: €{{taxSavings}}',
           engineWhatsapp7: '🛡️ Compliance and safety index: {{auditScore}}%',
           engineWhatsapp8: 'We kindly request scheduling a file review with the certified legal accountant (Mr. Rodin).'
       },
       de: {
           cases: [
               {
                   id: 'SR-CASE-2026-081',
                   clientName: 'Abu Jamil (Authentisches Damaszener Restaurant)',
                   type: 'BTW-Verspätungsstrafe (niederländische Finanzverwaltung Belastingdienst)',
                   amount: '€4,500',
                   deadline: '18. November 2026',
                   status: 'Widerspruch und Herabsetzung laufen',
                   statusClass: 'pending',
                   assignedTo: 'A. Rodin (Zertifizierter Buchhalter)',
                   notes: 'Der bisherige Buchhalter hat die Frist für das zweite Quartal verpasst. Eine Bezwaarschrift-Denkschrift wurde erstellt, um Befreiung aufgrund des Treu-und-Glaubens-Prinzips und der jüngsten KVK-Registrierung zu beantragen.'
               },
               {
                   id: 'SR-CASE-2026-082',
                   clientName: 'Yasmin Café (Amsterdam West)',
                   type: 'Verstoß gegen die Gemeente-Gehwegbenutzungserlaubnis (Gemeente)',
                   amount: '€1,850',
                   deadline: '24. November 2026',
                   status: 'Um 70% reduziert',
                   statusClass: 'resolved',
                   assignedTo: 'A. Rodin (Zertifizierter Buchhalter)',
                   notes: 'Formeller Widerspruch wegen Nicht-Erhalt des Vorabhinweises eingereicht; die Ordnungswidrigkeit wurde auf €550 reduziert.'
               },
               {
                   id: 'SR-CASE-2026-083',
                   clientName: 'Al Baraka Lebensmittelmarkt',
                   type: 'Lohnsteuerabrechnung für Angestellte (Loonheffing)',
                   amount: '€8,200',
                   deadline: '2. Dezember 2026',
                   status: 'Von der Steuerbehörde genehmigter Ratenplan',
                   statusClass: 'resolved',
                   assignedTo: 'Rechtliches Buchhaltungsteam',
                   notes: 'Ein 12-monatiger Ratenzahlungsplan wurde ohne Verzugszinsen genehmigt.'
               }
           ],
           newCase: {
               amount: 'In Schätzung',
               deadline: '6 Wochen',
               status: 'Neue Datei in Prüfung',
               assignedTo: 'A. Rodin (Zertifizierter Buchhalter)'
           },
           newCaseNotes: 'Der Mandant wurde über das Schnell-Onboarding-Portal aus der Stadt {{city}} registriert. Telefon: {{phone}}.',
           micListening: '🎙️ Ich höre jetzt Ihrer Stimme zu... sprechen Sie frei',
           micError: 'Spracherkennung fehlgeschlagen: {{error}}. Sie können direkt eingeben.',
           micSuccess: 'Stimme erfolgreich aufgenommen! Klicken Sie, um erneut zu sprechen, oder auf „Problem diagnostizieren“.',
           alertNoSpeechSupport: 'Dieser Browser unterstützt die Web Speech API nicht. Sie können direkt in das Feld unten tippen.',
           alertEnterDetails: 'Bitte sprechen oder tippen Sie die Problemdetails oder wählen Sie zuerst eine der gängigen Vorlagen aus.',
           statusAnalyzing: 'Rechtliche Analyse läuft...',
           statusDone: 'Entwurf und rechtliche Einordnung erfolgreich erstellt.',
           analysisAdaptation: '✅ Anfängliche rechtliche Einordnung des Falls:',
           analysisReduction: 'Erwartete Reduzierungs- oder Einstellungsrate: 70% - 100%',
           analysisPenaltyType: 'Nachlässigkeitsstrafe – unbeabsichtigte verspätete BTW-Anmeldung',
           analysisOtherPenalty: 'Administrativer Verstoß / kommunale Lizenz',
           analysisFineClassification: 'Bußgeld-Einstufung:',
           analysisEstimatedAmount: 'Geschätzter Betrag:',
           analysisLegalDeadline: 'Rechtsfrist (Bezwaartermijn): 6 Wochen ab Bekanntgabe (gemäß Artikel 6:7 des niederländischen Allgemeinen Verwaltungsgesetzes Awb).',
           analysisLegalBasis: 'Rechtsgrundlage für den Widerspruch: Fehlen strafrechtlicher Vorsatz (Afwezigheid van alle schuld - AVAS), Nachweis der Nachlässigkeit des vorherigen Buchhalters, sofortige Abgabe der Erklärung und Nachweis des Treu und Glaubens.',
           analysisDraftTitle: '📜 Offizieller Widerspruchsentwurf auf Niederländisch (Bezwaarschrift Concept):',
           btnCopyDraft: '📋 Entwurf kopieren',
           btnCopyDraftDone: '✓ Kopiert!',
           btnAssignRodin: '⚖️ Datei an Herrn Rodin (zertifizierter Buchhalter) senden und zuweisen',
           alertAssigned: 'Der Fall wurde erfolgreich registriert und dem Dashboard des rechtlichen Buchhalters (Herr Rodin) zugeordnet; eine Nachfristmitteilung wurde vorbereitet.',
           btnViewCase: 'Entwurf ansehen',
           alertCaseDetails: 'Fall-Details [{{id}}]:\nKunde: {{clientName}}\nVerantwortlich: {{assignedTo}}\nNotizen: {{notes}}',
           onboardingSuccessTitle: '🎉 Unternehmen erfolgreich registriert und digitale Akte erstellt!',
           onboardingSuccessBody: 'Die Akte von <strong>{{bName}}</strong> wurde mit der Verwaltung des zertifizierten Rechtsbuchhalters (<strong>Herr Rodin</strong>) verknüpft. Ein Willkommensmemorandum wurde erstellt und ein direkter Kommunikationskanal vorbereitet, um alle Bußgelder und Steuerverpflichtungen sofort zu klären.',
           btnGotoAccountant: 'Zum Buchhalter-Dashboard wechseln, um die Akte anzuzeigen',
           waDispatch: 'Hallo S&R CoreSync - intelligenter rechtlicher und buchhalterischer Unternehmensberater:\nIch möchte eine dringende Beratung bezüglich eines Verstoßes/Steuerbußgeldes mit der niederländischen Steuerbehörde (Belastingdienst) und einen Termin mit dem zertifizierten Rechtsbuchhalter (Herr Rodin) vereinbaren.',
           engineBvRecommended: 'Dringend empfohlen (Steuereinsparung und Vermögensschutz)',
           engineBvCurrent: 'Einzelunternehmen ist derzeit günstiger (Nutzung von MKB)',
           engineBvBadgeYes: 'Dringend empfohlen ✓',
           engineBvBadgeNo: 'Aktuelle Rechtsform ist ausreichend',
           engineComplianceSafe: 'Sicher und abgesichert',
           engineComplianceNeedsWork: 'Erfordert buchhalterische Maßnahmen',
           engineComplianceLabel: 'Compliance-Indikator: {{score}}% ({{status}})',
           engineRecsHeader: '📋 Fünf strategische Empfehlungen für das Unternehmen ({{sector}}):',
           engineRecsSub: 'IFRS- und Steuerstandards 2026',
           engineRec1Title: '1. Rechtsform & Vermögensschutz',
           engineRec1DescYes: 'Da der Betriebsgewinn {{profit}} erreicht hat, wird ein strategischer Wechsel zur BV empfohlen, um private Finanzen zu isolieren und die oberste Box-1-Steuerschwelle (49,5%) zu vermeiden.',
           engineRec1DescNo: 'Die aktuelle Rechtsform ({{entityName}}) nutzt Gründeranreize und die 13,31%-MKB-Befreiung optimal; derzeit keine dringende Notwendigkeit, BV-Gründungskosten zu tragen.',
           engineRec2Title: '2. Umsatzsteuer-Optimierung & Rechnungsrückerstattung',
           engineRec2Desc: 'Die 21%-ige Umsatzsteuererstattung ist für alle Geräte und Investitionskäufe ({{investments}}) aktiviert, was eine sofortige Barerstattung von {{vatRefund}} von der Steuerbehörde ermöglicht.',
           engineRec3Title: '3. Kleininvestitionsabzug (KIA)',
           engineRec3DescYes: 'Der Investitionsabzug (KIA) von {{kia}} für Geräte und Ausrüstung wurde genehmigt, direkt von der Bemessungsgrundlage abgezogen und senkt die sofortige Jahressteuerlast.',
           engineRec3DescNo: 'Um den jährlichen KIA-Abzug zu nutzen, stellen Sie sicher, dass die Geräte- und Ausrüstungsinvestitionen jährlich €2.800 übersteigen und bewahren Sie offizielle Rechnungen auf den Namen des Unternehmens auf.',
           engineRec4Title: '4. Lohnabrechnungen & Arbeitsverträge (Inspectie SZW)',
           engineRec4Desc: 'Jährliches Lohnbudget von {{payroll}} erfasst. Wir empfehlen flexible Arbeitsverträge und die Dokumentation von Stempel- und Anwesenheitsdaten zum Schutz vor Bußgeldern der niederländischen Arbeitsinspektion.',
           engineRec5Title: '5. Proaktiver Prüfungsschutz & Steuerbehörden-Compliance',
           engineRec5DescYes: 'Prüfwarnung: {{riskNotes}}. Eine regelmäßige Überprüfung mit dem zertifizierten Rechtsbuchhalter-Partner (Herr Rodin) wird empfohlen, um Buchungen anzupassen und Erklärungen regelmäßig einzureichen.',
           engineRec5DescNo: 'Das Unternehmen liegt innerhalb der genehmigten Standardspannen für den Sektor {{sector}}. Es wird empfohlen, monatliche/quartalsweise Umsatzsteuererklärungen fristgerecht einzureichen, um Nachlässigkeitsstrafen (Verzuimboete) zu vermeiden.',
           engineRiskHorecaCogs: 'Der Wareneinkaufs- und Materialkostenanteil liegt außerhalb des üblichen Rahmens für die Gastronomie (Standard: 28% - 35%).',
           engineRiskHorecaPayroll: 'Der Lohn- und Personalkostenanteil ist im Vergleich zum Umsatz hoch (übersteigt 40%).',
           engineRiskRetailCogs: 'Der Warenkostenanteil im Einzelhandel zieht eine Prüfung durch die Steuerbehörde auf sich.',
           engineRiskInvestments: 'Investitionsvermögen unter der Schwelle von €2.800 für die Inanspruchnahme des KIA-Steuerabzugs.',
           engineSectorHoreca: 'Restaurants, Cafés und Gastgewerbe',
           engineSectorRetail: 'Einzelhandel und E-Commerce-Shops',
           engineSectorServices: 'Professionelle Dienstleistungen, Beratung und IT',
           engineSectorConstruction: 'Bau, Baugewerbe und allgemeine Instandhaltung',
           engineSectorLogistics: 'Versand, Logistik und Transportdienstleistungen',
           engineEntityEenmanszaak: 'Einzelunternehmen (Eenmanszaak)',
           engineEntityVof: 'Offene Handelsgesellschaft (VOF)',
           engineEntityBv: 'Gesellschaft mit beschränkter Haftung (BV)',
           engineEntityZzp: 'Freiberuflich selbstständig (ZZP)',
           engineWhatsapp1: '🏛️ Zertifizierte intelligente Finanz- und Steuerberatung (S&R CoreSync):',
           engineWhatsapp2: '🏢 Sektor: {{sector}}',
           engineWhatsapp3: '⚖️ Rechtsform: {{entity}}',
           engineWhatsapp4: '💶 Jahresumsatz: €{{revenue}}',
           engineWhatsapp5: '📈 Nettogewinn: €{{operatingProfit}}',
           engineWhatsapp6: '💰 Geschätzte Steuereinsparung: €{{taxSavings}}',
           engineWhatsapp7: '🛡️ Compliance- und Sicherheitsindex: {{auditScore}}%',
           engineWhatsapp8: 'Wir bitten höflich um Terminvereinbarung für eine Aktenprüfung mit dem zertifizierten Rechtsbuchhalter (Herr Rodin).'
       },
       nl: {
           cases: [
               {
                   id: 'SR-CASE-2026-081',
                   clientName: 'Abu Jamil (Authentiek Damascus-restaurant)',
                   type: 'BTW-aangifte te laat boete (Belastingdienst)',
                   amount: '€4,500',
                   deadline: '18 november 2026',
                   status: 'Bezwaar en verlaging lopende',
                   statusClass: 'pending',
                   assignedTo: 'A. Rodin (Gecertificeerd accountant)',
                   notes: 'De vorige accountant heeft de Q2-deadline gemist. Een Bezwaarschrift-memorandum is opgesteld om vrijstelling aan te vragen op basis van het principe van goede trouw en de recente KVK-inschrijving.'
               },
               {
                   id: 'SR-CASE-2026-082',
                   clientName: 'Yasmin Café (Amsterdam West)',
                   type: 'Overtreding van Gemeente-trottoirgebruiksvergunning (Gemeente)',
                   amount: '€1,850',
                   deadline: '24 november 2026',
                   status: 'Met 70% verlaagd',
                   statusClass: 'resolved',
                   assignedTo: 'A. Rodin (Gecertificeerd accountant)',
                   notes: 'Formeel bezwaar ingediend wegens niet-ontvangst van de voorafgaande kennisgeving, en de overtreding is verlaagd naar €550.'
               },
               {
                   id: 'SR-CASE-2026-083',
                   clientName: 'Al Baraka voedingswinkel',
                   type: 'Loonheffing-afrekening werknemerslonen',
                   amount: '€8,200',
                   deadline: '2 december 2026',
                   status: 'Door de Belastingdienst goedgekeurde betalingsregeling',
                   statusClass: 'resolved',
                   assignedTo: 'Juridisch administratieteam',
                   notes: 'Een betalingsregeling in 12 termijnen is goedgekeurd zonder boetes voor late betaling.'
               }
           ],
           newCase: {
               amount: 'In schatting',
               deadline: '6 weken',
               status: 'Nieuw bestand in beoordeling',
               assignedTo: 'A. Rodin (Gecertificeerd accountant)'
           },
           newCaseNotes: 'De klant is via de snelle onboarding-portal uit de stad {{city}} geregistreerd. Telefoon: {{phone}}.',
           micListening: '🎙️ Ik luister nu naar uw stem... spreek vrij',
           micError: 'Spraakherkenning mislukt: {{error}}. U kunt direct typen.',
           micSuccess: 'Stem succesvol opgenomen! Klik om opnieuw te spreken of op „Probleem diagnosticeren“.',
           alertNoSpeechSupport: 'Deze browser ondersteunt de Web Speech API niet. U kunt direct typen in het vak hieronder.',
           alertEnterDetails: 'Spreek of typ de probleemdetails, of kies eerst een van de veelgebruikte sjablonen.',
           statusAnalyzing: 'Juridische analyse bezig...',
           statusDone: 'Ontwerp en juridische classificatie met succes opgesteld.',
           analysisAdaptation: '✅ Eerste juridische classificatie van de zaak:',
           analysisReduction: 'Verwachte verlagings- of ontbindingspercentage: 70% - 100%',
           analysisPenaltyType: 'Verzuimboete / nalatigheid – onopzettelijke late BTW-aangifte',
           analysisOtherPenalty: 'Administratieve overtreding / gemeentelijke vergunning',
           analysisFineClassification: 'Boeteclassificatie:',
           analysisEstimatedAmount: 'Geschat bedrag:',
           analysisLegalDeadline: 'Juridische termijn (Bezwaartermijn): 6 weken vanaf de datum van kennisgeving (krachtens artikel 6:7 van de Algemene wet bestuursrecht Awb).',
           analysisLegalBasis: 'Juridische grondslag voor bezwaar: afwezigheid van opzet (Afwezigheid van alle schuld - AVAS), bewijs van nalatigheid van de vorige accountant, onmiddellijke indiening van de aangifte en bewijs van goede trouw.',
           analysisDraftTitle: '📜 Officieel bezwaarschrift-concept in het Nederlands:',
           btnCopyDraft: '📋 Ontwerp kopiëren',
           btnCopyDraftDone: '✓ Gekopieerd!',
           btnAssignRodin: '⚖️ Bestand versturen en toewijzen aan de heer Rodin (gecertificeerd accountant)',
           alertAssigned: 'De zaak is geregistreerd en toegewezen aan het dashboard van de juridische accountant (de heer Rodin), en een follow-up bericht is voorbereid.',
           btnViewCase: 'Ontwerp bekijken',
           alertCaseDetails: 'Zaakdetails [{{id}}]:\nKlant: {{clientName}}\nVerantwoordelijke: {{assignedTo}}\nNotities: {{notes}}',
           onboardingSuccessTitle: '🎉 Bedrijf geregistreerd en digitaal dossier aangemaakt!',
           onboardingSuccessBody: 'Het dossier van <strong>{{bName}}</strong> is gekoppeld aan de administratie van de gecertificeerde juridische accountant (<strong>de heer Rodin</strong>). Een welkomstmemorandum is opgesteld en een directe communicatiekanaal voorbereid om alle boetes en belastingverplichtingen onmiddellijk op te lossen.',
           btnGotoAccountant: 'Ga naar accountant-dashboard om het dossier te bekijken',
           waDispatch: 'Hallo S&R CoreSync - slimme juridische en boekhoudkundige bedrijfsadviseur:\nIk wil een dringend consult over een overtreding/belastingboete met de Belastingdienst en een afspraak maken met de gecertificeerde juridische accountant (de heer Rodin).',
           engineBvRecommended: 'Sterk aanbevolen (belastingbesparing en vermogensbescherming)',
           engineBvCurrent: 'Eenmanszaak is momenteel voordeliger (profiteren van MKB)',
           engineBvBadgeYes: 'Sterk aanbevolen ✓',
           engineBvBadgeNo: 'Huidige rechtspersoon is voldoende',
           engineComplianceSafe: 'Veilig en gewaarborgd',
           engineComplianceNeedsWork: 'Vereist boekhoudkundige actie',
           engineComplianceLabel: 'Compliance-indicator: {{score}}% ({{status}})',
           engineRecsHeader: '📋 Vijf strategische aanbevelingen voor het bedrijf ({{sector}}):',
           engineRecsSub: 'IFRS- en Belastingstandaarden 2026',
           engineRec1Title: '1. Rechtspersoon & Vermogensbescherming',
           engineRec1DescYes: 'Aangezien de operationele winst {{profit}} bedraagt, wordt een strategische omzetting naar een BV aanbevolen om privéfinanciën te isoleren en het hoogste Box 1-tarief (49,5%) te vermijden.',
           engineRec1DescNo: 'De huidige rechtspersoon ({{entityName}}) profiteert optimaal van ondernemersvoordelen en de 13,31%-MKB-vrijstelling; momenteel geen dringende noodzaak tot BV-oprichtingskosten.',
           engineRec2Title: '2. BTW-optimalisatie & factuurrestitutie',
           engineRec2Desc: 'Het 21% BTW-refund is geactiveerd op alle apparaten en investeringsaankopen ({{investments}}), wat een directe contante terugbetaling van {{vatRefund}} van de Belastingdienst oplevert.',
           engineRec3Title: '3. Kleineondernemersinvesteringsaftrek (KIA)',
           engineRec3DescYes: 'De investeringsaftrek (KIA) van {{kia}} voor apparaten en apparatuur is goedgekeurd, direct afgetrokken van de grondslag, waardoor de jaarlijkse belastingschuld onmiddellijk daalt.',
           engineRec3DescNo: 'Om gebruik te maken van de jaarlijkse KIA-aftrek, zorg ervoor dat investeringen in apparaten en apparatuur jaarlijks meer dan €2.800 bedragen en bewaar officiële facturen op naam van het bedrijf.',
           engineRec4Title: '4. Loonadministratie & arbeidsovereenkomsten (Inspectie SZW)',
           engineRec4Desc: 'Jaarlijks loonbudget van {{payroll}} geregistreerd. Wij raden flexibele arbeidsovereenkomsten aan en het documenteren van klok- en aanwezigheidsregistraties ter bescherming tegen boetes van de Nederlandse arbeidsinspectie.',
           engineRec5Title: '5. Proactieve controlebescherming & Belastingdienst-compliance',
           engineRec5DescYes: 'Controlewaarschuwing: {{riskNotes}}. Een periodieke beoordeling met de gecertificeerde juridische accountant-partner (de heer Rodin) wordt aanbevolen om boekingregels aan te passen en aangiften regelmatig in te dienen.',
           engineRec5DescNo: 'Het bedrijf valt binnen de goedgekeurde standaardbereiken voor de sector {{sector}}. Het wordt aanbevolen maandelijkse/kwartaal BTW-aangiften op tijd in te dienen om nalatigheidsboetes (Verzuimboete) te voorkomen.',
           engineRiskHorecaCogs: 'Het inkoop- en grondstoffenpercentage valt buiten de standaard voor de horeca (standaard: 28% - 35%).',
           engineRiskHorecaPayroll: 'Het loon- en personeelskostenpercentage is hoog vergeleken met de omzet (overschrijdt 40%).',
           engineRiskRetailCogs: 'Het goederenkostenpercentage voor winkels trekt een controle van de Belastingdienst.',
           engineRiskInvestments: 'Investeringen onder de drempel van €2.800 voor het KIA-belastingvoordeel.',
           engineSectorHoreca: 'Restaurants, cafés en horeca',
           engineSectorRetail: 'Detailhandel en e-commerce',
           engineSectorServices: 'Professionele diensten, advies en IT',
           engineSectorConstruction: 'Aannemers, bouw en algemeen onderhoud',
           engineSectorLogistics: 'Transport, logistiek en verzenddiensten',
           engineEntityEenmanszaak: 'Eenmanszaak',
           engineEntityVof: 'Vennootschap onder firma (VOF)',
           engineEntityBv: 'Besloten vennootschap (BV)',
           engineEntityZzp: 'Zelfstandige zonder personeel (ZZP)',
           engineWhatsapp1: '🏛️ Gecertificeerde slimme financiële en belastingadvies (S&R CoreSync):',
           engineWhatsapp2: '🏢 Sector: {{sector}}',
           engineWhatsapp3: '⚖️ Rechtspersoon: {{entity}}',
           engineWhatsapp4: '💶 Jaarlijkse omzet: €{{revenue}}',
           engineWhatsapp5: '📈 Netto operationele winst: €{{operatingProfit}}',
           engineWhatsapp6: '💰 Geschatte belastingbesparing: €{{taxSavings}}',
           engineWhatsapp7: '🛡️ Compliance- en veiligheidsindex: {{auditScore}}%',
           engineWhatsapp8: 'We verzoeken vriendelijk om een dossierbeoordeling te plannen met de gecertificeerde juridische accountant (de heer Rodin).'
       },
       tr: {
           cases: [
               {
                   id: 'SR-CASE-2026-081',
                   clientName: 'Abu Jamil (Suriye Mutfaklı Damascus Restoran)',
                   type: 'BTW gecikli beyan cezası (Hollanda Vergİ İdaresi Belastingdienst)',
                   amount: '€4,500',
                   deadline: '18 Kasım 2026',
                   status: 'İtiraz ve indirme işleminde',
                   statusClass: 'pending',
                   assignedTo: 'A. Rodin (Sertifikalı Muhasebeci)',
                   notes: 'Önceki muhasebeci ikinci çeyrek son tarihini kaçırdı. İyi niyet ilkesine dayanarak muafiyet talebi için Bezwaarschrift notu hazırlandı.'
               },
               {
                   id: 'SR-CASE-2026-082',
                   clientName: 'Yasmin Café (Amsterdam Batısı)',
                   type: 'Belediye kaldırım kullanım izni ihlali (Gemeente)',
                   amount: '€1,850',
                   deadline: '24 Kasım 2026',
                   status: '%70 indirildi',
                   statusClass: 'resolved',
                   assignedTo: 'A. Rodin (Sertifikalı Muhasebeci)',
                   notes: 'Ön bildirimin alınmaması nedeniyle resmi itiraz edildi ve ihlal €550\'e indirildi.'
               },
               {
                   id: 'SR-CASE-2026-083',
                   clientName: 'Al Baraka Gıda Marketi',
                   type: 'Çalışan maaş ve işçi vergisi düzenlemesi (Loonheffing)',
                   amount: '€8,200',
                   deadline: '2 Aralık 2026',
                   status: 'Vergi idaresi onaylı taksit planı',
                   statusClass: 'resolved',
                   assignedTo: 'Yasal Muhasebe Ekibi',
                   notes: '12 aylık taksit ödeme planı gecikme cezası olmaksızın onaylandı.'
               }
           ],
           newCase: {
               amount: 'Tahmin aşamasındadır',
               deadline: '6 hafta',
               status: 'Yeni dosya incelenmekte',
               assignedTo: 'A. Rodin (Sertifikalı Muhasebeci)'
           },
           newCaseNotes: 'Müşteri hızlı kayıt portalı aracılığıyla {{city}} şehrinden kayıt edildi. Telefon: {{phone}}.',
           micListening: '🎙️ Sesinizi dinliyorum... konuştunuz serbestçe',
           micError: 'Ses tanıma başarısız: {{error}}. Doğrudan yazabilirsiniz.',
           micSuccess: 'Ses başarıyla kaydedildi! Tekrar konuşmak veya "Sorunu tanımla"ya tıklayın.',
           alertNoSpeechSupport: 'Bu tarayıcı Web Speech API\'yi desteklemiyor. Aşağıdaki kutuya doğrudan yazabilirsiniz.',
           alertEnterDetails: 'Lütfen sorun detaylarını söyleyin veya yazın, ya da önce yaygın şablonlardan birini seçin.',
           statusAnalyzing: 'Yasal analiz devam ediyor...',
           statusDone: 'Taslak ve yasal sınıflandırma başarıyla hazırlandı.',
           analysisAdaptation: '✅ Durumun ilk yasal sınıflandırması:',
           analysisReduction: 'Beklenen indirme veya kaldırma oranı: %70 - %100',
           analysisPenaltyType: 'Verzuimboete / ihmal – kast dışında geç BTW beyanı',
           analysisOtherPenalty: 'İdari ihlal / belediye lisansı',
           analysisFineClassification: 'Ceza sınıflandırması:',
           analysisEstimatedAmount: 'Tahmini tutar:',
           analysisLegalDeadline: 'Yasal süre (Bezwaartermijn): Bildirim tarihinden 6 hafta (Hollanda Genel İdari Hukuk Kanunu Awb\'nin 6:7 maddesi uyarınca).',
           analysisLegalBasis: 'İtiraz dayanağı: sualsizlik (Afwezigheid van alle schuld - AVAS), önceki muhasebecinin ihmalinin ispatı, beyanın hemen verilmesi ve iyi niyetin ispatı.',
           analysisDraftTitle: '📜 Resmi itiraz mektubu taslağı (Hollanda - Bezwaarschrift Concept):',
           btnCopyDraft: '📋 Taslağı kopyala',
           btnCopyDraftDone: '✓ Kopyalandı!',
           btnAssignRodin: '⚖️ Dosyayı A. Rodin\'e (sertifikali muhasebeci) gönder ve atayın',
           alertAssigned: 'Durum başarıyla kaydedildi ve yasal muhasebe panelinde (A. Rodin) atandı; takip bildirimi hazırlandı.',
           btnViewCase: 'Taslağı görüntüle',
           alertCaseDetails: 'Durum detayları [{{id}}]:\nMüşteri: {{clientName}}\nSorumlu: {{assignedTo}}\nNotlar: {{notes}}',
           onboardingSuccessTitle: '🎉 İşletme başarıyla kaydedildi ve dijital dosya oluşturuldu!',
           onboardingSuccessBody: '<strong>{{bName}}</strong> dosyası, sertifikali yasal muhasebe (<strong>A. Rodin</strong>) ile ilişkilendirildi. Hoş geldiniz notu oluşturuldu ve tüm cezalar ve vergi yükümlülüklerini hemen çözmek için doğrudan iletişim kanalı hazırlandı.',
           btnGotoAccountant: 'Dosyayı görüntülemek için muhasebe paneline git',
           waDispatch: 'Merhaba S&R CoreSync - Akıllak Yasal ve Muhasebe İşletme Danışmanı:\nHollanda Vergİ İdaresi\'ni (Belastingdienst) kapsayan bir ihlal/vergi cezası konusunda acil danışmanlık almak ve sertifikali yasal muhasebe (A. Rodin) ile randevu almak istiyorum.',
           engineBvRecommended: 'Güçle önerilir (vergi tasarrufu ve varlık koruması)',
           engineBvCurrent: 'Şahıs işletmesi şu anda daha uygun (MKB faydası)',
           engineBvBadgeYes: 'Güçle önerilir ✓',
           engineBvBadgeNo: 'Mevcut kuruluş yeterli',
           engineComplianceSafe: 'Güvende ve korumalı',
           engineComplianceNeedsWork: 'Muhasebe işlemi gerektiriyor',
           engineComplianceLabel: 'Uygunluk göstergesi: {{score}}% ({{status}})',
           engineRecsHeader: '📋 İşletme için beş stratejik öneri ({{sector}}):',
           engineRecsSub: 'IFRS ve Vergi Standartları 2026',
           engineRec1Title: '1. Yasal Yapı ve Varlık Koruması',
           engineRec1DescYes: 'İşletme kârı {{profit}}\'a ulaştığı için, kişisel finansları ayırmak ve üst Box 1 kirişinden (%49,5) kaçınmak için stratejik bir BV\'ye dönüşüm önerilir.',
           engineRec1DescNo: 'Mevcut yapı ({{entityName}}) girişimci teşviklerini ve %13,31 MKB muafiyetini en üst düzeyde kullanıyor; şu anda BV kurulum maliyetlerini üstlenmeye acil gerek yok.',
           engineRec2Title: '2. KDV Optimizasyonu ve Fatura İadesi',
           engineRec2Desc: '%21 KDV iadesi tüm cihaz ve yatırım satın alımları için etkinleştirildi ({{investments}}), bu da vergi idaresinden ani nakit iade sağladı: {{vatRefund}}.',
           engineRec3Title: '3. Küçük İşletme Yatırım İndirimi (KIA)',
           engineRec3DescYes: 'Cihaz ve ekipman için yatırım indirimi (KIA) {{kia}} değerinde onaylandı, vergi tabanından doğrudan düşülüp yıllık vergi yükü aniden azaltıldı.',
           engineRec3DescNo: 'Yıllık KIA indirimine yakalanmak için cihaz ve ekipman yatırımlarının yıllık €2.800\'u geçtiğinden emin olun ve resmi faturaları işletme adında saklayın.',
           engineRec4Title: '4. Maaş Kayıtları ve İş Sözleşmeleri (Inspectie SZW)',
           engineRec4Desc: 'Yıllık maaş bütçesi {{payroll}} olarak kaydedildi. Esnek iş sözleşmeleri ve parmak izi/giriş çıkış kayıtlarının belgelenmesi önerilir; Hollanda İş Denetimi cezalarına karşı koruma sağlayın.',
           engineRec5Title: '5. Önceden Denetim Koruması ve Vergi İdaresi Uyumu',
           engineRec5DescYes: 'Denetim uyarısı: {{riskNotes}}. Kayıtları ayarlamak ve beyanları düzenli olarak göndermek için sertifikali yasal muhasebe ortağı (A. Rodin) ile periyatif inceleme planlanmalıdır.',
           engineRec5DescNo: 'İşletme {{sector}} sektörü için onaylanmış standart aralıkların içinde yer almaktadır. Verzuimboete (eksiklik cezası) önlemek için aylık/çeyreklik KDV beyanlarını düzenli göndermeniz önerilmektedir.',
           engineRiskHorecaCogs: 'Malzeme ve ham madde oranı restoran sektör standardının dışında (standart: %28 - %35).',
           engineRiskHorecaPayroll: 'Maas ve işçi oranı satışlara oranla yüksek (%40\'ı aşmaktadır).',
           engineRiskRetailCogs: 'Mağazalar için mal maliyeti oranı vergi idaresi denetimini çekmektedir.',
           engineRiskInvestments: 'Yatırım varlıkları KIA vergi indirimini etkinleştirmek için gerekli €2.800 eşiğinin altında.',
           engineSectorHoreca: 'Restoranlar, kafeler ve misafirperverlik',
           engineSectorRetail: 'Perakende ticaret ve e-ticaret mağazaları',
           engineSectorServices: 'Profesyonel hizmetler, danışmanlık ve BT',
           engineSectorConstruction: 'İnşaat, tescillatı ve genel bakım',
           engineSectorLogistics: 'Kargo, lojistik ve taşımacılık hizmetleri',
           engineEntityEenmanszaak: 'Tek şahıs işletmesi (Eenmanszaak)',
           engineEntityVof: 'Ortaklık (VOF)',
           engineEntityBv: 'Sınırlı sorumluluklu şirket (BV)',
           engineEntityZzp: 'Bağımsız serbest çalışan (ZZP)',
           engineWhatsapp1: '🏛️ Sertifikali Akıllak Finansal ve Vergi Danışmanlığı (S&R CoreSync):',
           engineWhatsapp2: '🏢 Sektör: {{sector}}',
           engineWhatsapp3: '⚖️ Yasal yapı: {{entity}}',
           engineWhatsapp4: '💶 Yıllık gelirin: €{{revenue}}',
           engineWhatsapp5: '📈 Net işletme karı: €{{operatingProfit}}',
           engineWhatsapp6: '💰 Tahmini vergi tasarrufu: €{{taxSavings}}',
           engineWhatsapp7: '🛡️ Uygunluk ve güvenlik endeksi: {{auditScore}}%',
           engineWhatsapp8: 'Dosya incelenmesi için sertifikali yasal muhasebe (A. Rodin) ile randevu talep ediyoruz.'
       }
   };

   var casesDatabase = i18n[LANG].cases.slice();

   // DOM Elements
   var tabBtns = {
       voice: document.getElementById('tab-btn-voice'),
       engine: document.getElementById('tab-btn-engine'),
       onboarding: document.getElementById('tab-btn-onboarding'),
       accountant: document.getElementById('tab-btn-accountant'),
       stats: document.getElementById('tab-btn-stats')
   };

   var sections = {
       voice: document.getElementById('section-voice'),
       engine: document.getElementById('section-engine'),
       onboarding: document.getElementById('section-onboarding'),
       accountant: document.getElementById('section-accountant'),
       stats: document.getElementById('section-stats')
   };

   // Tab Switching
   function switchTab(activeKey) {
       Object.keys(tabBtns).forEach(function (key) {
           if (key === activeKey) {
               tabBtns[key].style.background = 'var(--gold-primary)';
               tabBtns[key].style.color = '#04070d';
               sections[key].style.display = 'block';
           } else {
               tabBtns[key].style.background = 'rgba(255,255,255,0.06)';
               tabBtns[key].style.color = '#cbd5e1';
               sections[key].style.display = 'none';
           }
       });
   }

   if (tabBtns.voice) { tabBtns.voice.addEventListener('click', function () { switchTab('voice'); }); }
   if (tabBtns.engine) { tabBtns.engine.addEventListener('click', function () { switchTab('engine'); }); }
   if (tabBtns.onboarding) { tabBtns.onboarding.addEventListener('click', function () { switchTab('onboarding'); }); }
   if (tabBtns.accountant) { tabBtns.accountant.addEventListener('click', function () { switchTab('accountant'); }); }
   if (tabBtns.stats) { tabBtns.stats.addEventListener('click', function () { switchTab('stats'); }); }

   // Speech Recognition
   var micBtn = document.getElementById('mic-trigger');
   var micLabel = document.getElementById('mic-status-label');
   var caseInput = document.getElementById('case-input-text');
   var recognition = null;
   var isRecording = false;

   if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
       var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
       recognition = new SpeechRec();
       recognition.lang = SPEECH_LOCALES[LANG] || 'ar-SA';
       recognition.continuous = false;
       recognition.interimResults = false;

       recognition.onstart = function () {
           isRecording = true;
           if (micBtn) { micBtn.classList.add('recording'); }
           if (micLabel) { micLabel.textContent = t('micListening'); micLabel.style.color = '#ef4444'; }
       };

       recognition.onresult = function (event) {
           var transcript = event.results[0][0].transcript;
           if (caseInput) {
               caseInput.value = caseInput.value ? caseInput.value + ' ' + transcript : transcript;
           }
       };

       recognition.onerror = function (e) {
           if (micLabel) { micLabel.textContent = t('micError', { error: e.error }); micLabel.style.color = '#f59e0b'; }
           if (micBtn) { micBtn.classList.remove('recording'); }
           isRecording = false;
       };

       recognition.onend = function () {
           isRecording = false;
           if (micBtn) { micBtn.classList.remove('recording'); }
           if (micLabel) { micLabel.textContent = t('micSuccess'); micLabel.style.color = '#10b981'; }
       };
   }

   if (micBtn) {
       micBtn.addEventListener('click', function () {
           if (!recognition) {
               alert(t('alertNoSpeechSupport'));
               return;
           }
           if (isRecording) {
               recognition.stop();
           } else {
               try {
                   recognition.start();
               } catch (err) {
                   recognition.stop();
               }
           }
       });
   }

   // Quick tag injection
   var tags = document.querySelectorAll('.quick-tag');
   tags.forEach(function (tag) {
       tag.addEventListener('click', function () {
           var caseText = this.getAttribute('data-case');
           if (caseInput && caseText) {
               caseInput.value = caseText;
           }
       });
   });

   // Clear input
   var clearBtn = document.getElementById('btn-clear-input');
   if (clearBtn) {
       clearBtn.addEventListener('click', function () {
           if (caseInput) { caseInput.value = ''; }
       });
   }

   // AI Analysis & Legal Draft Generator
   var analyzeBtn = document.getElementById('btn-analyze-case');
   var outputContainer = document.getElementById('analysis-output-container');
   var statusPill = document.getElementById('analysis-status-pill');

   if (analyzeBtn) {
       analyzeBtn.addEventListener('click', function () {
           var text = caseInput ? caseInput.value.trim() : '';
           if (!text) {
               alert(t('alertEnterDetails'));
               return;
           }

           if (statusPill) {
               statusPill.textContent = t('statusAnalyzing');
               statusPill.className = 'status-badge-live pending';
           }

           setTimeout(function () {
               var isAbuJameel = text.indexOf('جميل') !== -1 || text.indexOf('BTW') !== -1 || text.indexOf('ضرائب') !== -1;
               var fineAmount = isAbuJameel ? '€4,500' : '€1,850 - €3,000';
               var penaltyType = isAbuJameel ? 'Verzuimboete / ' + t('analysisPenaltyType') : t('analysisOtherPenalty');

               var html = `
                   <div style="background: rgba(16,185,129,0.06); border: 1px solid rgba(16,185,129,0.3); border-radius: 12px; padding: 1.2rem; margin-bottom: 1rem;">
                       <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.6rem;">
                           <span style="color: #10b981; font-weight: 800; font-size: 1rem;">${t('analysisAdaptation')}</span>
                           <span class="status-badge-live resolved">${t('analysisReduction')}</span>
                       </div>
                       <ul style="color: #cbd5e1; font-size: 0.88rem; line-height: 1.6; padding-right: 1.2rem;">
                           <li><strong>${t('analysisFineClassification')}</strong> ${penaltyType}</li>
                           <li><strong>${t('analysisEstimatedAmount')}</strong> ${fineAmount}</li>
                           <li><strong>${t('analysisLegalDeadline')}</strong></li>
                           <li><strong>${t('analysisLegalBasis')}</strong></li>
                       </ul>
                   </div>

                   <div style="background: #060b13; border: 1px solid var(--border-gold); border-radius: 12px; padding: 1.2rem;">
                       <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.6rem; flex-wrap: wrap; gap: 0.5rem;">
                           <span style="color: var(--gold-primary); font-weight: 800; font-size: 0.95rem;">
                               ${t('analysisDraftTitle')}
                           </span>
                           <button id="btn-copy-draft" class="btn" style="background: rgba(212,175,55,0.2); color: var(--gold-primary); border: 1px solid var(--border-gold); padding: 0.35rem 0.8rem; border-radius: 6px; font-size: 0.78rem; cursor: pointer;">
                               ${t('btnCopyDraft')}
                           </button>
                       </div>
                       <pre style="background: #04070d; border: 1px solid var(--border-dim); border-radius: 8px; padding: 0.9rem; color: #94a3b8; font-family: 'JetBrains Mono', monospace; font-size: 0.8rem; line-height: 1.5; white-space: pre-wrap; direction: ltr; text-align: left;" id="draft-text-content">
Aan: Belastingdienst / Afdeling Bezwaren
Onderwerp: Bezwaarschrift tegen boetebeschikking aanslagnummer [NUMMER]
Betreft: Verzoek tot matiging / kwijtschelding van de verzuimboete

Geachte inspecteur,

Hierbij maak ik namens belanghebbende tijdig bezwaar tegen bovengenoemde verzuimboete.
Belanghebbende heeft altijd te goeder trouw gehandeld. De geconstateerde vertraging 
is uitsluitend veroorzaakt door ernstige nalatigheid van de voormalige administratieve 
dienstverlener, hetgeen belanghebbende niet kan worden toegerekend (pleitbaar standpunt 
/ afwezigheid van opzet).

Het juiste BTW-overzicht is inmiddels volledig ingediend. Gelet op het beleid van de 
Belastingdienst en het evenredigheidsbeginsel, verzoeken wij u de opgelegde boete te 
vernietigen dan wel ambtshalve substantieel te matigen.

Hoogachtend,
S&R CoreSync Business Advisory Services & Partner (Rodin Accounting)</pre>
                       <div style="margin-top: 1rem; display: flex; gap: 0.8rem;">
                           <button id="btn-assign-rodin" class="btn" style="flex: 1; background: linear-gradient(135deg, #10b981, #059669); color: #fff; border: none; padding: 0.6rem; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 0.9rem;">
                               ${t('btnAssignRodin')}
                           </button>
                       </div>
                   </div>
               `;

               if (outputContainer) { outputContainer.innerHTML = html; }
               if (statusPill) {
                   statusPill.textContent = t('statusDone');
                   statusPill.className = 'status-badge-live resolved';
               }

               // Copy draft button listener
               var copyBtn = document.getElementById('btn-copy-draft');
               if (copyBtn) {
                   copyBtn.addEventListener('click', function () {
                       var pre = document.getElementById('draft-text-content');
                       if (pre) {
                           navigator.clipboard.writeText(pre.textContent).then(function () {
                               copyBtn.textContent = t('btnCopyDraftDone');
                               setTimeout(function () { copyBtn.textContent = t('btnCopyDraft'); }, 2000);
                           });
                       }
                   });
               }

               // Assign to Rodin button
               var assignBtn = document.getElementById('btn-assign-rodin');
               if (assignBtn) {
                   assignBtn.addEventListener('click', function () {
                       alert(t('alertAssigned'));
                       switchTab('accountant');
                   });
               }

           }, 600);
       });
   }

   // Populate Cases in Accountant Table
   function renderAccountantTable() {
       var tbody = document.getElementById('accountant-cases-table-body');
       if (!tbody) return;

       tbody.innerHTML = '';
       casesDatabase.forEach(function (item) {
           var tr = document.createElement('tr');
           tr.style.borderBottom = '1px solid rgba(255,255,255,0.06)';
           tr.innerHTML = `
               <td style="padding: 0.8rem; font-family: monospace; color: var(--gold-primary);">${item.id}</td>
               <td style="padding: 0.8rem; font-weight: 700; color: #fff;">${item.clientName}</td>
               <td style="padding: 0.8rem; color: #cbd5e1;">${item.type}</td>
               <td style="padding: 0.8rem; font-weight: 800; color: #f43f5e;">${item.amount}</td>
               <td style="padding: 0.8rem; color: #f59e0b;">${item.deadline}</td>
               <td style="padding: 0.8rem;"><span class="status-badge-live ${item.statusClass}">${item.status}</span></td>
               <td style="padding: 0.8rem;">
                   <button class="btn btn-view-case" data-id="${item.id}" style="background: rgba(56,189,248,0.15); color: var(--cyan); border: 1px solid var(--border-dim); padding: 0.3rem 0.6rem; border-radius: 6px; cursor: pointer; font-size: 0.8rem;">
                       ${t('btnViewCase')}
                   </button>
               </td>
           `;
           tbody.appendChild(tr);
       });

       // Add view button listeners
       var viewBtns = tbody.querySelectorAll('.btn-view-case');
       viewBtns.forEach(function (btn) {
           btn.addEventListener('click', function () {
               var caseId = this.getAttribute('data-id');
               var found = casesDatabase.find(function (c) { return c.id === caseId; });
               if (found) {
                   alert(t('alertCaseDetails', { id: found.id, clientName: found.clientName, assignedTo: found.assignedTo, notes: found.notes }));
               }
           });
       });
   }

   renderAccountantTable();

   // Onboarding Form Submission
   var onboardingForm = document.getElementById('onboarding-form');
   var onboardingResult = document.getElementById('onboarding-result');

   if (onboardingForm) {
       onboardingForm.addEventListener('submit', function (e) {
           e.preventDefault();
           var bName = document.getElementById('business-name').value;
           var oName = document.getElementById('owner-name').value;
           var phone = document.getElementById('contact-phone').value;
           var city = document.getElementById('business-city').value;
           var need = document.getElementById('primary-need').value;

           var newCaseId = 'SR-CASE-2026-0' + (casesDatabase.length + 81);
           var nc = i18n[LANG].newCase;

           casesDatabase.push({
               id: newCaseId,
               clientName: `${oName} (${bName})`,
               type: need,
               amount: nc.amount,
               deadline: nc.deadline,
               status: nc.status,
               statusClass: 'pending',
               assignedTo: nc.assignedTo,
               notes: t('newCaseNotes', { city: city, phone: phone })
           });

           renderAccountantTable();

           if (onboardingResult) {
               onboardingResult.style.display = 'block';
               onboardingResult.innerHTML = `
                   <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.8rem;">
                       <span style="color: #10b981; font-weight: 800; font-size: 1.1rem;">${t('onboardingSuccessTitle')}</span>
                       <span style="font-family: monospace; color: var(--gold-primary); font-weight: 700;">${newCaseId}</span>
                   </div>
                   <p style="color: #cbd5e1; font-size: 0.9rem; line-height: 1.6;">
                       ${t('onboardingSuccessBody', { bName: bName })}
                   </p>
                   <div style="margin-top: 1rem; display: flex; gap: 0.6rem;">
                       <button id="btn-goto-accountant" class="btn" style="background: var(--gold-primary); color: #04070d; border: none; padding: 0.5rem 1rem; border-radius: 6px; font-weight: 700; cursor: pointer;">
                           ${t('btnGotoAccountant')}
                       </button>
                   </div>
               `;

               var gotoBtn = document.getElementById('btn-goto-accountant');
               if (gotoBtn) {
                   gotoBtn.addEventListener('click', function () {
                       switchTab('accountant');
                   });
               }
           }

           onboardingForm.reset();
       });
   }

   // Export all cases JSON
   var exportBtn = document.getElementById('btn-export-all-cases');
   if (exportBtn) {
       exportBtn.addEventListener('click', function () {
           var dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(casesDatabase, null, 2));
           var downloadAnchor = document.createElement('a');
           downloadAnchor.setAttribute("href", dataStr);
           downloadAnchor.setAttribute("download", "SR_CoreSync_Community_Cases_2026.json");
           document.body.appendChild(downloadAnchor);
           downloadAnchor.click();
           downloadAnchor.remove();
       });
   }

   // WhatsApp Dispatch Button
   var waBtn = document.getElementById('btn-whatsapp-dispatch');
   if (waBtn) {
       waBtn.addEventListener('click', function () {
           var msg = encodeURIComponent(t('waDispatch'));
           window.open(`https://wa.me/31618111116?text=${msg}`, '_blank');
       });
   }

   // =========================================================================
   // 🧠 Autonomous Financial & Tax Advisory Engine (2026 Sovereign Edition)
   // Compliant with IFRS, Awb, Wet IB 2001 & Dutch Tax Law Regulations
   // =========================================================================

   var engineElements = {
       sector: document.getElementById('engine-sector'),
       entity: document.getElementById('engine-entity'),
       revenue: document.getElementById('engine-revenue'),
       cogsPct: document.getElementById('engine-cogs-pct'),
       payroll: document.getElementById('engine-payroll'),
       opex: document.getElementById('engine-opex'),
       investments: document.getElementById('engine-investments'),
       btnRun: document.getElementById('btn-run-engine'),
       btnReset: document.getElementById('btn-reset-engine'),
       btnSample: document.getElementById('btn-engine-quick-sample'),
       btnWhatsapp: document.getElementById('btn-engine-whatsapp'),
       btnPrint: document.getElementById('btn-engine-print'),
       btnJson: document.getElementById('btn-engine-json'),
       scoreBadge: document.getElementById('engine-score-badge'),
       metricNetProfit: document.getElementById('metric-net-profit'),
       metricTaxSavings: document.getElementById('metric-tax-savings'),
       metricFinalTax: document.getElementById('metric-final-tax'),
       metricBvStatus: document.getElementById('metric-bv-status'),
       recommendationsBox: document.getElementById('engine-recommendations-box')
   };

   var latestEngineAnalysis = null;

   function formatCurrency(val) {
       return '€' + Math.round(val).toLocaleString('nl-NL');
   }

   function runFinancialAdvisoryEngine() {
       if (!engineElements.revenue) return;

       var sector = engineElements.sector ? engineElements.sector.value : 'horeca';
       var entity = engineElements.entity ? engineElements.entity.value : 'eenmanszaak';
       var revenue = Math.max(0, parseFloat(engineElements.revenue.value) || 0);
       var cogsPct = Math.max(0, Math.min(95, parseFloat(engineElements.cogsPct.value) || 0));
       var payroll = Math.max(0, parseFloat(engineElements.payroll.value) || 0);
       var opex = Math.max(0, parseFloat(engineElements.opex.value) || 0);
       var investments = Math.max(0, parseFloat(engineElements.investments.value) || 0);

       var cogsAmount = revenue * (cogsPct / 100);
       var grossProfit = revenue - cogsAmount;
       var totalExpenses = cogsAmount + payroll + opex;
       var operatingProfit = revenue - totalExpenses;

       // 1. Kleinschaligheidsinvesteringsaftrek (KIA 2026: 28% for investments between €2,800 and €69,765)
       var kiaDeduction = 0;
       if (investments >= 2800) {
           kiaDeduction = Math.min(investments * 0.28, 19534);
       }

       // 2. Entrepreneur deductions (Zelfstandigenaftrek 2026: €2,460)
       var zelfstandigenaftrek = 0;
       if (entity === 'eenmanszaak' || entity === 'vof' || entity === 'zzp') {
           zelfstandigenaftrek = 2460;
       }

       // 3. MKB-winstvrijstelling 2026: 13.31%
       var taxableBeforeMkb = Math.max(0, operatingProfit - kiaDeduction - zelfstandigenaftrek);
       var mkbVrijstelling = (entity !== 'bv') ? (taxableBeforeMkb * 0.1331) : 0;
       var taxableProfit = Math.max(0, taxableBeforeMkb - mkbVrijstelling);

       // 4. Tax Calculation & BV Comparison
       var finalTax = 0;
       var standardTaxWithoutOptim = Math.max(0, operatingProfit * 0.45);
       var isBvRecommended = operatingProfit >= 85000;

       if (entity === 'bv') {
           // Corporate Tax (VPB 2026: 19% up to €200k, 25.8% above)
           var dgaSalary = Math.min(56000, Math.max(0, operatingProfit * 0.6));
           var bvProfit = Math.max(0, operatingProfit - dgaSalary - kiaDeduction);
           var vpbTax = (bvProfit <= 200000) ? (bvProfit * 0.19) : (200000 * 0.19 + (bvProfit - 200000) * 0.258);
           var dgaIncomeTax = dgaSalary * 0.3697;
           finalTax = vpbTax + dgaIncomeTax;
       } else {
           // Box 1 Progressive: 36.97% up to €75,518, 49.50% above
           if (taxableProfit <= 75518) {
               finalTax = taxableProfit * 0.3697;
           } else {
               finalTax = (75518 * 0.3697) + ((taxableProfit - 75518) * 0.4950);
           }
       }

       var taxSavings = Math.max(0, standardTaxWithoutOptim - finalTax);

       // 5. Compliance & Audit Risk Score (0 - 100%)
       var auditScore = 95;
       var riskNotes = [];

       if (sector === 'horeca') {
           if (cogsPct < 25 || cogsPct > 40) {
               auditScore -= 12;
               riskNotes.push(t('engineRiskHorecaCogs'));
           }
           if (payroll / revenue > 0.40) {
               auditScore -= 8;
               riskNotes.push(t('engineRiskHorecaPayroll'));
           }
       } else if (sector === 'retail') {
           if (cogsPct < 45 || cogsPct > 75) {
               auditScore -= 10;
               riskNotes.push(t('engineRiskRetailCogs'));
           }
       }

       if (investments > 0 && kiaDeduction === 0) {
           riskNotes.push(t('engineRiskInvestments'));
       }

       auditScore = Math.max(65, Math.min(98, auditScore));

       // Update UI Metrics
       if (engineElements.metricNetProfit) engineElements.metricNetProfit.textContent = formatCurrency(operatingProfit);
       if (engineElements.metricTaxSavings) engineElements.metricTaxSavings.textContent = formatCurrency(taxSavings);
       if (engineElements.metricFinalTax) engineElements.metricFinalTax.textContent = formatCurrency(finalTax);
       if (engineElements.metricBvStatus) {
           engineElements.metricBvStatus.textContent = isBvRecommended ? t('engineBvBadgeYes') : t('engineBvBadgeNo');
           engineElements.metricBvStatus.style.color = isBvRecommended ? '#10b981' : 'var(--cyan)';
       }

       if (engineElements.scoreBadge) {
           var scoreClass = auditScore >= 85 ? 'resolved' : (auditScore >= 75 ? 'pending' : 'failed');
           engineElements.scoreBadge.className = 'status-badge-live ' + scoreClass;
           engineElements.scoreBadge.textContent = t('engineComplianceLabel', {
               score: auditScore,
               status: auditScore >= 85 ? t('engineComplianceSafe') : t('engineComplianceNeedsWork')
           });
       }

       // Sector / Entity labels
       var sectorNames = {
           horeca: t('engineSectorHoreca'),
           retail: t('engineSectorRetail'),
           services: t('engineSectorServices'),
           construction: t('engineSectorConstruction'),
           logistics: t('engineSectorLogistics')
       };

       var entityNames = {
           eenmanszaak: t('engineEntityEenmanszaak'),
           vof: t('engineEntityVof'),
           bv: t('engineEntityBv'),
           zzp: t('engineEntityZzp')
       };

       var sectorName = sectorNames[sector];
       var entityName = entityNames[entity] || entity;

       var profitStr = formatCurrency(operatingProfit);
       var investStr = formatCurrency(investments);
       var vatRefundStr = formatCurrency(investments * 0.21);
       var kiaStr = formatCurrency(kiaDeduction);
       var payrollStr = formatCurrency(payroll);

       // 5 Strategic Recommendations
       var recs = [
           {
               title: t('engineRec1Title'),
               desc: isBvRecommended
                   ? t('engineRec1DescYes', { profit: profitStr })
                   : t('engineRec1DescNo', { entityName: entityName })
           },
           {
               title: t('engineRec2Title'),
               desc: t('engineRec2Desc', { investments: investStr, vatRefund: vatRefundStr })
           },
           {
               title: t('engineRec3Title'),
               desc: kiaDeduction > 0
                   ? t('engineRec3DescYes', { kia: kiaStr })
                   : t('engineRec3DescNo')
           },
           {
               title: t('engineRec4Title'),
               desc: t('engineRec4Desc', { payroll: payrollStr })
           },
           {
               title: t('engineRec5Title'),
               desc: riskNotes.length > 0
                   ? t('engineRec5DescYes', { riskNotes: riskNotes.join(' ') })
                   : t('engineRec5DescNo', { sector: sectorName })
           }
       ];

       // Render Recommendations
       if (engineElements.recommendationsBox) {
           var recsHtml = `
               <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.8rem; border-bottom: 1px solid rgba(212,175,55,0.2); padding-bottom: 0.5rem;">
                   <span style="color: var(--gold-primary); font-weight: 800; font-size: 0.95rem;">
                       ${t('engineRecsHeader', { sector: sectorName })}
                   </span>
                   <span style="font-size: 0.78rem; color: #94a3b8;">
                       ${t('engineRecsSub')}
                   </span>
               </div>
               <div style="display: flex; flex-col; gap: 0.7rem; font-size: 0.86rem; color: #cbd5e1; line-height: 1.6;">
           `;

           recs.forEach(function (r) {
               recsHtml += `
                   <div style="background: rgba(255,255,255,0.02); border-right: 3px solid var(--gold-primary); padding: 0.5rem 0.8rem; margin-bottom: 0.5rem; border-radius: 0 6px 6px 0;">
                       <strong style="color: #fff; display: block; margin-bottom: 0.2rem;">${r.title}</strong>
                       <span style="color: #94a3b8;">${r.desc}</span>
                   </div>
               `;
           });

           recsHtml += '</div>';
           engineElements.recommendationsBox.innerHTML = recsHtml;
       }

       // Cache latest analysis
       latestEngineAnalysis = {
           sector: sectorName,
           entity: entityName,
           revenue: revenue,
           grossProfit: grossProfit,
           operatingProfit: operatingProfit,
           taxSavings: taxSavings,
           finalTax: finalTax,
           bvRecommended: isBvRecommended,
           auditScore: auditScore,
           recommendations: recs,
           timestamp: new Date().toISOString()
       };
   }

   // Attach Engine Event Listeners
   if (engineElements.btnRun) {
       engineElements.btnRun.addEventListener('click', function () {
           runFinancialAdvisoryEngine();
       });
   }

   if (engineElements.btnReset) {
       engineElements.btnReset.addEventListener('click', function () {
           if (engineElements.sector) engineElements.sector.value = 'horeca';
           if (engineElements.entity) engineElements.entity.value = 'eenmanszaak';
           if (engineElements.revenue) engineElements.revenue.value = '350000';
           if (engineElements.cogsPct) engineElements.cogsPct.value = '32';
           if (engineElements.payroll) engineElements.payroll.value = '85000';
           if (engineElements.opex) engineElements.opex.value = '48000';
           if (engineElements.investments) engineElements.investments.value = '18000';
           runFinancialAdvisoryEngine();
       });
   }

   if (engineElements.btnSample) {
       engineElements.btnSample.addEventListener('click', function () {
           if (engineElements.sector) engineElements.sector.value = 'horeca';
           if (engineElements.entity) engineElements.entity.value = 'eenmanszaak';
           if (engineElements.revenue) engineElements.revenue.value = '380000';
           if (engineElements.cogsPct) engineElements.cogsPct.value = '31';
           if (engineElements.payroll) engineElements.payroll.value = '92000';
           if (engineElements.opex) engineElements.opex.value = '52000';
           if (engineElements.investments) engineElements.investments.value = '22000';
           runFinancialAdvisoryEngine();
       });
   }

   if (engineElements.btnWhatsapp) {
       engineElements.btnWhatsapp.addEventListener('click', function () {
           if (!latestEngineAnalysis) runFinancialAdvisoryEngine();
           var a = latestEngineAnalysis;
           var lines = [
               t('engineWhatsapp1'),
               t('engineWhatsapp2', { sector: a.sector }),
               t('engineWhatsapp3', { entity: a.entity }),
               t('engineWhatsapp4', { revenue: Math.round(a.revenue).toLocaleString('nl-NL') }),
               t('engineWhatsapp5', { operatingProfit: Math.round(a.operatingProfit).toLocaleString('nl-NL') }),
               t('engineWhatsapp6', { taxSavings: Math.round(a.taxSavings).toLocaleString('nl-NL') }),
               t('engineWhatsapp7', { auditScore: a.auditScore }),
               t('engineWhatsapp8')
           ];
           var summary = encodeURIComponent(lines.join('\n'));
           window.open(`https://wa.me/31618111116?text=${summary}`, '_blank');
       });
   }

   if (engineElements.btnPrint) {
       engineElements.btnPrint.addEventListener('click', function () {
           if (!latestEngineAnalysis) runFinancialAdvisoryEngine();
           window.print();
       });
   }

   if (engineElements.btnJson) {
       engineElements.btnJson.addEventListener('click', function () {
           if (!latestEngineAnalysis) runFinancialAdvisoryEngine();
           var jsonStr = JSON.stringify(latestEngineAnalysis, null, 2);
           var blob = new Blob([jsonStr], { type: 'application/json' });
           var url = URL.createObjectURL(blob);
           var a = document.createElement('a');
           a.href = url;
           a.download = 'SR-CoreSync-Financial-Advisory-Report-2026.json';
           document.body.appendChild(a);
           a.click();
           document.body.removeChild(a);
           URL.revokeObjectURL(url);
       });
   }

   // Auto-run once to initialize the dashboard with baseline values
   runFinancialAdvisoryEngine();

   // ══════════════════════════════════════════════════════════════
   // ══════════════════════════════════════════════════════════════
   function saveAdvisorSessionAndLink() {
       if (!latestEngineAnalysis) runFinancialAdvisoryEngine();
       var session = {
           id: 'sess_' + Date.now(),
           timestamp: new Date().toISOString(),
           revenue: latestEngineAnalysis.revenue,
           sector: latestEngineAnalysis.sector,
           entity: latestEngineAnalysis.entity,
           operatingProfit: latestEngineAnalysis.operatingProfit,
           taxSavings: latestEngineAnalysis.taxSavings,
           auditScore: latestEngineAnalysis.auditScore,
           kia: latestEngineAnalysis.kia,
           zelfstandigenaftrek: latestEngineAnalysis.zelfstandigenaftrek
       };
       sessionStorage.setItem('coresync_advisor_session', JSON.stringify(session));
       return session;
   }

   var btnAuditLink = document.getElementById('btn-send-to-audit');
   if (btnAuditLink) {
       btnAuditLink.addEventListener('click', function () {
           var session = saveAdvisorSessionAndLink();
           window.location.href = 'autonomous-tax-audit.html?advisor_session=' + session.id;
       });
   }

   var originalRun = runFinancialAdvisoryEngine;
   runFinancialAdvisoryEngine = function () {
       originalRun();
       if (latestEngineAnalysis) saveAdvisorSessionAndLink();
   };

})();