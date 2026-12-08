-- Two things the owner asked for after watching a plan move from €45k to €75k
-- between two runs of the same file:
--
-- 1. A plan of the same file must be the same plan. Each draft carries the
--    fingerprint of what produced it (the text plus the prices in force), so a
--    second run returns the plan already made instead of re-imagining it.
-- 2. A price has to be defensible against both markets. Each item carries the
--    band the market charges for that deliverable — European ceiling, Middle East
--    floor — so the plan can show where our number sits instead of asserting it.

ALTER TABLE proforma_drafts ADD COLUMN source_hash TEXT;

CREATE INDEX IF NOT EXISTS idx_proforma_drafts_source
    ON proforma_drafts (project_id, source_hash);

ALTER TABLE price_items ADD COLUMN market_low_cents INTEGER;
ALTER TABLE price_items ADD COLUMN market_high_cents INTEGER;
ALTER TABLE price_items ADD COLUMN market_note TEXT;

-- WMS: EU cloud WMS £159–£3,315/month; a configured deployment plus integration
-- lands between a modest SME install and a mid-market one.
UPDATE price_items SET market_low_cents = 350000, market_high_cents = 1400000,
    market_note = 'WMS أوروبي سحابي £159–£3,315 شهرياً + التنفيذ؛ التنفيذ الكامل €3.5k–€14k'
    WHERE code = 'wms_core';

-- Multi-entity: a module on top of an existing ERP. Gulf SME ERP projects run
-- SAR 35k–80k all-in, so one entity module is a fraction of that.
UPDATE price_items SET market_low_cents = 180000, market_high_cents = 900000,
    market_note = 'وحدة كيانات داخل مشروع ERP خليجي SAR 35k–80k كاملاً'
    WHERE code = 'multicompany';

UPDATE price_items SET market_low_cents = 220000, market_high_cents = 1100000,
    market_note = 'بوابة عملاء مخصصة: 4–8 أسابيع على أسعار السوق الأوروبية والهولندية'
    WHERE code = 'portal_customer';

UPDATE price_items SET market_low_cents = 90000, market_high_cents = 600000,
    market_note = 'ربط نظام واحد مع مراقبة؛ يتراوح بين ربط بسيط وتكامل مؤسسي'
    WHERE code = 'integration_api';

UPDATE price_items SET market_low_cents = 60000, market_high_cents = 450000,
    market_note = 'ترحيل بيانات: يعتمد على حجم الملفات ونظافتها'
    WHERE code = 'data_migration';

UPDATE price_items SET market_low_cents = 120000, market_high_cents = 900000,
    market_note = 'وحدة بناء واحدة: 15–20 يوماً على أسعار السوق الأوروبية ($52–82/ساعة)'
    WHERE code = 'module_custom';

-- Driver app: full custom logistics apps are quoted $30k–100k worldwide, but a
-- focused build (offline POD, route list, signatures) is sold in the Gulf and in
-- Eastern Europe at a fraction of that. The band is the focused build, and our
-- number sits just above its floor — cheap, not suspicious.
UPDATE price_items SET market_low_cents = 700000, market_high_cents = 3500000,
    market_note = 'تطبيق سائقين مركز (POD بدون اتصال، مسارات، توقيع): €7k–€35k في الخليج وشرق أوروبا، والتطبيق الكامل $30k–$100k'
    WHERE code = 'driver_app';

UPDATE price_items SET market_low_cents = 600000, market_high_cents = 3000000,
    market_note = 'نسخة العملاء (تتبع، مستندات، إشعارات): €6k–€30k حسب النطاق'
    WHERE code = 'customer_app';

UPDATE price_items SET market_low_cents = 150000, market_high_cents = 800000,
    market_note = 'تطبيق ويب تقدمي بديل عن تطبيق المتاجر'
    WHERE code = 'pwa_app';

-- Managed hosting: SMB managed cloud is $50–150/month; we include backup,
-- monitoring and EU residency, so the band starts where bare hosting ends.
UPDATE price_items SET market_low_cents = 8000, market_high_cents = 45000,
    market_note = 'استضافة مُدارة للمنشآت الصغيرة $50–$150 شهرياً، وأعلى مع الإدارة والنسخ الاحتياطي'
    WHERE code = 'secure_hosting';

-- AI email: $25–50 per seat per month as SaaS; a one-time setup sits on top.
UPDATE price_items SET market_low_cents = 90000, market_high_cents = 500000,
    market_note = 'أدوات بريد ذكي $25–$50 لكل مستخدم شهرياً، مضافاً إليها التأسيس'
    WHERE code = 'smart_email';

UPDATE price_items SET market_low_cents = 300000, market_high_cents = 1500000,
    market_note = 'وكيل خدمة عملاء يعمل من مستندات الشركة'
    WHERE code = 'ai_agent';

UPDATE price_items SET market_low_cents = 120000, market_high_cents = 700000,
    market_note = 'استخراج حقول من فواتير وبوالص مع مراجعة بشرية'
    WHERE code = 'ocr_docs';

-- Container yard: systems start at $99/month as SaaS; a port-grade deployment
-- with gate and yard logic is a different order of magnitude.
UPDATE price_items SET market_low_cents = 400000, market_high_cents = 2500000,
    market_note = 'أنظمة ساحات تبدأ $99 شهرياً (SaaS)؛ التنفيذ الكامل أعلى بكثير'
    WHERE code = 'container_mgmt';

UPDATE price_items SET market_low_cents = 40000, market_high_cents = 180000,
    market_note = 'يوم تدريب مؤسسي حسب ميزانيات ERP المعتادة'
    WHERE code = 'training_day';

UPDATE price_items SET market_low_cents = 250000, market_high_cents = 1200000,
    market_note = 'مزامنة محاسبية ثنائية الاتجاه مع مطابقة'
    WHERE code = 'erp_two_way';

UPDATE price_items SET market_low_cents = 300000, market_high_cents = 1600000,
    market_note = 'تخصيص ERP: يقع داخل مشروع ERP خليجي SAR 35k–80k'
    WHERE code = 'erp_custom';

UPDATE price_items SET market_low_cents = 150000, market_high_cents = 900000,
    market_note = 'ربط ERP أحادي الاتجاه'
    WHERE code = 'erp_sync';

UPDATE price_items SET market_low_cents = 25000, market_high_cents = 250000,
    market_note = 'فحص أمني وتقرير: يبدأ من فحص محدود ويصل إلى اختبار اختراق كامل'
    WHERE code = 'security_audit';

UPDATE price_items SET market_low_cents = 40000, market_high_cents = 300000,
    market_note = 'هوية بصرية كاملة مع دليل استخدام'
    WHERE code = 'identity';

UPDATE price_items SET market_low_cents = 60000, market_high_cents = 500000,
    market_note = 'موقع تعريفي أو صفحة هبوط'
    WHERE code = 'website';

UPDATE price_items SET market_low_cents = 80000, market_high_cents = 900000,
    market_note = 'متجر إلكتروني متكامل مع دفع وشحن'
    WHERE code = 'ecommerce';

UPDATE price_items SET market_low_cents = 40000, market_high_cents = 220000,
    market_note = 'إدارة محتوى وحسابات لعدة أشهر'
    WHERE code = 'social_8k';

-- The packaged tiers are S&R's own products, not market deliverables: no band.
UPDATE price_items SET market_low_cents = NULL, market_high_cents = NULL,
    market_note = 'باقة S&R جاهزة'
    WHERE code IN ('starter', 'growth', 'max', 'bespoke', 'bundle_launch', 'bundle_startup',
                   'smart_email_seat', 'core_care_essential', 'core_care_business',
                   'core_care_sovereign');
