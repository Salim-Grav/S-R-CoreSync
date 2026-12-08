-- The book has to be able to price what clients actually ask for.
--
-- The owner's rule: a point the client made never leaves the plan unpriced. The
-- first plan priced 2 of 8 points and listed six as "not priced", which reads to
-- a client as "we cannot do this". So the catalogue grows to cover the modules a
-- logistics/ERP request normally contains, and every item carries the market
-- benchmark it was set against (source + notes), so a number can be defended.
--
-- Benchmarks used (all public, checked 2026-12):
--   EU cloud WMS £159–£3,315/month ... https://lnoks.com/insights/warehouse-management-system-cost
--   SMB WMS $50–800/month ............ https://www.finaleinventory.com/guides/warehouse-management-system-software/warehouse-management-system-cost
--   Custom logistics app $30k–100k ... https://innovecs.com/blog/logistics-app-development-cost
--   NL dev rates $52–82/hour ......... https://www.secondtalent.com/cost-to-hire/netherlands
--   Managed SMB cloud $50–150/month .. https://liberationtek.com/cloud-computing/cloud-hosting-providers-for-small-businesses
--   AI email $25–50/user/month ....... https://jace.ai/firms
--   Yard/container SaaS from $99/mo ... https://sourceforge.net/software/yard-management/for-startup
--   Saudi SME ERP SAR 35k–80k ........ https://devvista.org/sa/blog/erp-implementation-cost-saudi-arabia
--   UAE small-business ERP AED 15k–80k https://pbsserp.ae/blog/erp-software-cost-uae

INSERT OR IGNORE INTO price_items
    (item_id, code, service_key, kind, label_ar, label_en, unit, amount_cents,
     vat_rate_bp, active, needs_price, sort_order, source, notes, created_at, updated_at)
VALUES
    ('pit_wms_core', 'wms_core', 'cloud-software', 'package',
     'نظام إدارة المستودعات (WMS)', 'Warehouse Management (WMS)', 'fixed', 490000,
     2100, 1, 0, 100, 'https://lnoks.com/insights/warehouse-management-system-cost',
     'داخل مدى أنظمة WMS السحابية الأوروبية (£159–£3,315 شهرياً) ونطاق المنشآت الصغيرة ($50–800).',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_multicompany', 'multicompany', 'cloud-software', 'package',
     'إدارة شركات متعددة (Multi-entity)', 'Multi-company Management', 'fixed', 290000,
     2100, 1, 0, 110, 'https://devvista.org/sa/blog/erp-implementation-cost-saudi-arabia',
     'وحدة كيانات متعددة مع تقارير موحدة؛ تقع داخل نطاق ERP للمنشآت المتوسطة في الخليج (SAR 35k–80k للمشروع الكامل).',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_portal_customer', 'portal_customer', 'cloud-software', 'package',
     'بوابة عملاء (طلبات ومستندات وتتبع)', 'Customer Portal', 'fixed', 340000,
     2100, 1, 0, 120, 'https://www.secondtalent.com/cost-to-hire/netherlands',
     'بوابة آمنة بحسابات وأدوار؛ تُقدَّر بأيام تطوير على أسعار السوق الهولندية ($52–82/ساعة).',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_integration_api', 'integration_api', 'cloud-software', 'package',
     'ربط API مع نظام خارجي', 'External API Integration', 'fixed', 190000,
     2100, 1, 0, 130, 'https://www.secondtalent.com/cost-to-hire/netherlands',
     'ربط واحد (ERP، محاسبة، شركة شحن، بوابة دفع) مع مراقبة أخطاء؛ يُسعَّر لكل ربط.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_data_migration', 'data_migration', 'cloud-software', 'package',
     'ترحيل بيانات وتنظيفها', 'Data Migration', 'fixed', 140000,
     2100, 1, 0, 140, 'https://www.secondtalent.com/cost-to-hire/netherlands',
     'نقل الأصناف والعملاء والأرصدة من ملفات أو نظام قديم، مع مطابقة وتدقيق.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_module_custom', 'module_custom', 'cloud-software', 'package',
     'وحدة بناء إضافية (تقديرية)', 'Additional Build Module (estimate)', 'fixed', 240000,
     2100, 1, 0, 190, 'https://www.secondtalent.com/cost-to-hire/netherlands',
     'وحدة واحدة ≈ 15–20 يوم تطوير/تكامل على أسعار السوق الأوروبية. تُستخدم لما لا يوجد له بند صريح، ويبقى الخيار للعميل في تضييق النطاق.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_driver_app', 'driver_app', 'mobile-web', 'package',
     'تطبيق السائقين (iOS وAndroid)', 'Driver App', 'fixed', 990000,
     2100, 1, 0, 150, 'https://innovecs.com/blog/logistics-app-development-cost',
     'تطبيق لوجستي مخصص يُسعَّر عالمياً بين $30k و$100k؛ هذا السعر تنافسي أوروبياً وأقرب للسوق الخليجي.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_customer_app', 'customer_app', 'mobile-web', 'package',
     'تطبيق العملاء (تتبع وطلبات)', 'Customer App', 'fixed', 790000,
     2100, 1, 0, 160, 'https://innovecs.com/blog/logistics-app-development-cost',
     'نسخة العملاء من التطبيق: تتبع الشحنة، المستندات، الإشعارات، الدفع.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_pwa_app', 'pwa_app', 'mobile-web', 'package',
     'تطبيق ويب تقدمي (PWA)', 'Progressive Web App', 'fixed', 240000,
     2100, 1, 0, 170, 'https://www.secondtalent.com/cost-to-hire/netherlands',
     'بديل أخف من تطبيق المتاجر: يعمل من المتصفح ويُثبَّت على الشاشة.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_secure_hosting', 'secure_hosting', 'cloud-security', 'package',
     'استضافة سحابية آمنة (شهرياً)', 'Secure Managed Hosting (month)', 'monthly', 29000,
     2100, 1, 0, 180, 'https://liberationtek.com/cloud-computing/cloud-hosting-providers-for-small-businesses',
     'استضافة مُدارة داخل الاتحاد الأوروبي مع نسخ احتياطي ومراقبة؛ السوق للمنشآت الصغيرة $50–150 شهرياً، والسعر يضم الإدارة.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_smart_email', 'smart_email', 'automation-ai', 'package',
     'نظام بريد ذكي (فرز ورد آلي)', 'Smart Email (AI triage)', 'fixed', 190000,
     2100, 1, 0, 200, 'https://jace.ai/firms',
     'ربط البريد المشترك بفرز ذكي وردود مقترحة؛ أدوات السوق $25–50 لكل مستخدم شهرياً، وهذا سعر تأسيسي لمرة واحدة.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_smart_email_seat', 'smart_email_seat', 'automation-ai', 'package',
     'مستخدم إضافي — بريد ذكي (شهرياً)', 'Smart Email seat (month)', 'monthly', 1900,
     2100, 1, 0, 210, 'https://jace.ai/firms',
     'لكل مستخدم شهرياً فوق الخمسة المشمولين في التأسيس.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_ai_agent', 'ai_agent', 'automation-ai', 'package',
     'وكيل ذكاء اصطناعي لخدمة العملاء', 'AI Service Agent', 'fixed', 490000,
     2100, 1, 0, 220, 'https://www.secondtalent.com/cost-to-hire/netherlands',
     'وكيل يجيب من مستندات الشركة مع تحويل للبشري؛ يشمل التغذية والاختبار.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_ocr_docs', 'ocr_docs', 'automation-ai', 'package',
     'قراءة المستندات والفواتير آلياً', 'Document OCR', 'fixed', 240000,
     2100, 1, 0, 230, 'https://www.secondtalent.com/cost-to-hire/netherlands',
     'استخراج الحقول من فواتير وبوالص وإدخالها في النظام مع مراجعة بشرية.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_container_mgmt', 'container_mgmt', 'enterprise', 'package',
     'إدارة الحاويات والساحات', 'Container & Yard Management', 'fixed', 690000,
     2100, 1, 0, 240, 'https://sourceforge.net/software/yard-management/for-startup',
     'تتبع الحاويات والساحات والبوابات؛ أنظمة الساحات تبدأ من $99 شهرياً ويضاف إليها التنفيذ والتكامل.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_training_day', 'training_day', 'enterprise', 'package',
     'تدريب فريق (يوم)', 'Team Training (day)', 'day', 69000,
     2100, 1, 0, 250, 'https://devvista.org/sa/blog/erp-implementation-cost-saudi-arabia',
     'يوم تدريب على النظام الجديد، ضمن ميزانية التدريب المعتادة في مشاريع ERP.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

    ('pit_erp_two_way', 'erp_two_way', 'finance-governance', 'package',
     'مزامنة محاسبية ثنائية الاتجاه', 'Two-way Accounting Sync', 'fixed', 420000,
     2100, 1, 0, 260, 'https://devvista.org/sa/blog/erp-implementation-cost-saudi-arabia',
     'قيود وفواتير في الاتجاهين مع مطابقة؛ أعلى من الربط الأحادي القائم.',
     '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z');
