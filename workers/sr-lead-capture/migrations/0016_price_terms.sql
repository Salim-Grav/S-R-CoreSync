-- A price book that cannot see a request never prices it. The model reads the
-- document, but a 70B model forgets lines, and a forgotten line is a point the
-- client asked for and did not get. Each catalog item therefore carries the terms
-- that name it in a client's own words; the server sweeps the text with them and
-- adds whatever was mentioned but not picked up. Terms live here, not in code, so
-- the owner can extend them without a deploy.

ALTER TABLE price_items ADD COLUMN match_terms TEXT;

UPDATE price_items SET match_terms = 'مستودع,مستودعات,إدارة المخزون,تتبع الأصناف,رفوف المخزن,جرد المخزون,WMS,warehouse' WHERE code = 'wms_core';
UPDATE price_items SET match_terms = 'شركات متعددة,شركة متعددة,مجموعة شركات,كيانات متعددة,فروع متعددة,multi-company,multi-entity,subsidiaries' WHERE code = 'multicompany';
UPDATE price_items SET match_terms = 'بوابة عملاء,بوابة العميل,بوابة الزبائن,تتبع الشحنة,تتبع الطلب,client portal' WHERE code = 'portal_customer';
UPDATE price_items SET match_terms = 'ربط API,واجهة برمجية,ربط النظام,ربط الأنظمة,تكامل مع,API,integration,webhook' WHERE code = 'integration_api';
UPDATE price_items SET match_terms = 'ترحيل بيانات,نقل البيانات,ترحيل الأرصدة,استيراد البيانات,data migration' WHERE code = 'data_migration';
UPDATE price_items SET match_terms = 'وحدة إضافية,وحدة بناء,تخصيص خاص,تطوير خاص,تعديل مخصص,custom module' WHERE code = 'module_custom';
UPDATE price_items SET match_terms = 'تطبيق السائقين,تطبيق سائقين,تطبيق سائق,تطبيق للسائقين,driver app,driver application' WHERE code = 'driver_app';
UPDATE price_items SET match_terms = 'تطبيق العملاء,تطبيق العميل,تطبيق للعملاء,تطبيقات الجوال,تطبيق جوال,customer app,mobile app' WHERE code = 'customer_app';
UPDATE price_items SET match_terms = 'تطبيق ويب تقدمي,تطبيق ويب,PWA' WHERE code = 'pwa_app';
UPDATE price_items SET match_terms = 'استضافة سحابية,استضافة آمنة,استضافة,سيرفر,هوستنغ,hosting' WHERE code = 'secure_hosting';
UPDATE price_items SET match_terms = 'بريد ذكي,البريد الذكي,نظام بريد,بريد إلكتروني ذكي,smart inbox,smart email,triage' WHERE code = 'smart_email';
UPDATE price_items SET match_terms = NULL WHERE code = 'smart_email_seat';
UPDATE price_items SET match_terms = 'وكيل ذكي,شات بوت,روبوت محادثة,مساعد ذكي,chatbot,AI agent,AI assistant' WHERE code = 'ai_agent';
UPDATE price_items SET match_terms = 'قراءة الفواتير,التعرف على النصوص,استخراج البيانات من,OCR,فواتير آلياً,بوالص الشحن' WHERE code = 'ocr_docs';
UPDATE price_items SET match_terms = 'حاويات,الحاويات,ساحة حاويات,ساحات,بوابة الحاويات,container yard,container management' WHERE code = 'container_mgmt';
UPDATE price_items SET match_terms = 'تدريب,دورة تدريبية,تدريب الفريق,training' WHERE code = 'training_day';
UPDATE price_items SET match_terms = 'مزامنة ثنائية,ربط ثنائي الاتجاه,مزامنة محاسبية,قيود آلية,Exact,QuickBooks,accounting sync' WHERE code = 'erp_two_way';
UPDATE price_items SET match_terms = 'نظام ERP,ERP,إدارة الموارد,نظام محاسبي متكامل' WHERE code = 'erp_custom';
UPDATE price_items SET match_terms = 'ربط ERP,مزامنة ERP,الفاتورة الإلكترونية,دفتر الأستاذ' WHERE code = 'erp_sync';
UPDATE price_items SET match_terms = 'فحص أمني,تقرير أمني,اختبار اختراق,ثغرات,أمن سيبراني,security audit,penetration test' WHERE code = 'security_audit';
UPDATE price_items SET match_terms = 'هوية بصرية,شعار,لوجو,تصميم الهوية,براند,logo,branding' WHERE code = 'identity';
UPDATE price_items SET match_terms = 'موقع إلكتروني,موقع ويب,صفحة هبوط,موقع تعريفي,website,landing page' WHERE code = 'website';
UPDATE price_items SET match_terms = 'متجر إلكتروني,تجارة إلكترونية,متجر,بيع أونلاين,ecommerce,web shop' WHERE code = 'ecommerce';
UPDATE price_items SET match_terms = 'سوشيال ميديا,وسائل التواصل,إنستغرام,انستغرام,فيسبوك,لينكدإن,instagram,linkedin' WHERE code = 'social_8k';
UPDATE price_items SET match_terms = NULL WHERE code = 'core_care_business';
UPDATE price_items SET match_terms = NULL WHERE code = 'core_care_essential';
UPDATE price_items SET match_terms = NULL WHERE code = 'core_care_sovereign';
