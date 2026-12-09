-- A Dutch client reading a quote with Arabic or English line names is a client
-- translating on your time. The book gets a Dutch name per item; the share page
-- falls back to English when one is missing.

ALTER TABLE price_items ADD COLUMN label_nl TEXT;

UPDATE price_items SET label_nl = 'Starter — cloudpakket' WHERE code = 'starter';
UPDATE price_items SET label_nl = 'Growth — cloudpakket' WHERE code = 'growth';
UPDATE price_items SET label_nl = 'Max — cloudpakket' WHERE code = 'max';
UPDATE price_items SET label_nl = 'Maatwerkoplossing op specificatie' WHERE code = 'bespoke';
UPDATE price_items SET label_nl = 'ERP-inrichting' WHERE code = 'erp_setup';
UPDATE price_items SET label_nl = 'ERP-koppeling met de boekhouding' WHERE code = 'erp_sync';
UPDATE price_items SET label_nl = 'Maatwerk ERP-ecosysteem' WHERE code = 'erp_custom';
UPDATE price_items SET label_nl = 'Beveiligings- en auditcheck' WHERE code = 'security_audit';
UPDATE price_items SET label_nl = 'CoreCare Essential — support en updates' WHERE code = 'core_care_essential';
UPDATE price_items SET label_nl = 'CoreCare Business — 8 uur support en updates' WHERE code = 'core_care_business';
UPDATE price_items SET label_nl = 'CoreCare Sovereign — volledig beheerd' WHERE code = 'core_care_sovereign';
UPDATE price_items SET label_nl = 'Beheer van social media' WHERE code = 'social_8k';
UPDATE price_items SET label_nl = 'Huisstijl en logo' WHERE code = 'branding';
UPDATE price_items SET label_nl = 'Website' WHERE code = 'website';
UPDATE price_items SET label_nl = 'Webshop' WHERE code = 'ecommerce';
UPDATE price_items SET label_nl = 'Lanceringsbundel' WHERE code = 'bundle_launch';
UPDATE price_items SET label_nl = 'Startersbundel' WHERE code = 'bundle_startup';
UPDATE price_items SET label_nl = 'Magazijnbeheer (WMS)' WHERE code = 'wms_core';
UPDATE price_items SET label_nl = 'Beheer van meerdere bedrijven' WHERE code = 'multicompany';
UPDATE price_items SET label_nl = 'Klantenportaal' WHERE code = 'portal_customer';
UPDATE price_items SET label_nl = 'API-koppeling met een extern systeem' WHERE code = 'integration_api';
UPDATE price_items SET label_nl = 'Datamigratie' WHERE code = 'data_migration';
UPDATE price_items SET label_nl = 'Extra bouwmodule (schatting)' WHERE code = 'module_custom';
UPDATE price_items SET label_nl = 'Chauffeursapp' WHERE code = 'driver_app';
UPDATE price_items SET label_nl = 'Klantenapp' WHERE code = 'customer_app';
UPDATE price_items SET label_nl = 'Progressieve webapp (PWA)' WHERE code = 'pwa_app';
UPDATE price_items SET label_nl = 'Beveiligde hosting (per maand)' WHERE code = 'secure_hosting';
UPDATE price_items SET label_nl = 'Slimme e-mail met AI-sortering' WHERE code = 'smart_email';
UPDATE price_items SET label_nl = 'Extra gebruiker — slimme e-mail (per maand)' WHERE code = 'smart_email_seat';
UPDATE price_items SET label_nl = 'AI-serviceagent' WHERE code = 'ai_agent';
UPDATE price_items SET label_nl = 'Documenten en facturen automatisch lezen (OCR)' WHERE code = 'ocr_docs';
UPDATE price_items SET label_nl = 'Container- en terreinbeheer' WHERE code = 'container_mgmt';
UPDATE price_items SET label_nl = 'Teamtraining (per dag)' WHERE code = 'training_day';
UPDATE price_items SET label_nl = 'Tweerichtingssynchronisatie boekhouding' WHERE code = 'erp_two_way';
