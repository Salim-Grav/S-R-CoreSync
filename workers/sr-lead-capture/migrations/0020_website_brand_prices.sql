-- Two lines were priced as if they were an upsell, not as work.
--
-- "المواقع الفاخرة عالية الأداء" carried €980 and "الهوية البصرية المتكاملة"
-- €590 — template money. A transport company whose site is gone and whose brand
-- has to be rebuilt is a corporate site (NL/EN, content, CMS, SEO, launch) plus
-- a real identity system (logo, colours, type, brand guide). At €980 the line
-- reads as a giveaway and makes the rest of the quote look padded.
--
-- Repriced against the same EU benchmarks already recorded in the book
-- (NL dev rates $52–82/hour): 8–14 days for the site, 4–7 days for identity.
UPDATE price_items
   SET amount_cents     = 390000,
       market_low_cents = 250000,
       market_high_cents = 900000,
       match_terms      = 'موقع إلكتروني,موقع ويب,موقع جديد,موقع الشركة,الموقع الحالي,صفحة هبوط,website,landing page',
       notes            = 'موقع شركة كامل: هيكل وصفحات، محتوى، نسختان لغويتان (NL/EN)، نموذج تواصل، SEO أساسي، إطلاق. 8–14 يوم عمل على أسعار السوق الهولندية ($52–82/ساعة) — لا سعر قالب صفحة واحدة.',
       market_note      = 'مواقع الشركات في السوق الهولندي/الأوروبي: €2,500–€9,000 للمشروع المتوسط.',
       updated_at       = '2026-12-09T00:00:00.000Z'
 WHERE code = 'website';

UPDATE price_items
   SET amount_cents     = 240000,
       market_low_cents = 90000,
       market_high_cents = 600000,
       match_terms      = 'شعار,الشعار,هوية بصرية,هوية بصرية جديدة,لوغو,logo,branding,huisstijl',
       notes            = 'شعار جديد + نظام هوية: ألوان، خطوط، استخدامات، دليل هوية مختصر، وملفات جاهزة للمطبوع والرقمي. 4–7 أيام عمل.',
       market_note      = 'هوية بصرية للشركات الصغيرة والمتوسطة في أوروبا: €900–€6,000 حسب عدد التطبيقات.',
       updated_at       = '2026-12-09T00:00:00.000Z'
 WHERE code = 'branding';
