-- S&R CoreSync — the price book and the proforma draft.
--
-- Design rules this schema encodes:
--   * One price list, in the database, seeded from the published cards in
--     index.html. An analysis may only quote a code that exists here, so a model
--     cannot invent a price and a human can see where every figure came from.
--   * A bundle is a combination price, not a line. Bundles are stored so the
--     published saving is on record, but `kind = 'bundle'` keeps them out of the
--     lines an analysis may pick — otherwise the parts and the bundle would both
--     be invoiced.
--   * A draft is not an invoice. It is a proposal with a lifecycle
--     (draft → reviewed → approved → superseded) and an approver's name on it.
--     Nothing here sends anything to the client.
--   * The requirement behind every line is kept, with the quote it came from, so
--     "why is this on the invoice" has an answer that is not the model's word.
--   * Amounts are integer cents. Money is never a float here.

CREATE TABLE IF NOT EXISTS price_items (
    item_id       TEXT PRIMARY KEY,
    code          TEXT NOT NULL UNIQUE,
    service_key   TEXT NOT NULL CHECK (service_key IN (
        'cloud-software', 'mobile-web', 'enterprise', 'automation-ai',
        'finance-governance', 'cloud-security', 'identity', 'web-design',
        'ecommerce', 'bundle'
    )),
    kind          TEXT NOT NULL DEFAULT 'package' CHECK (kind IN ('package', 'bundle')),
    label_ar      TEXT NOT NULL,
    label_en      TEXT NOT NULL,
    unit          TEXT NOT NULL CHECK (unit IN ('fixed', 'monthly', 'annual', 'hour', 'day')),
    amount_cents  INTEGER NOT NULL CHECK (amount_cents >= 0),
    vat_rate_bp   INTEGER NOT NULL DEFAULT 2100 CHECK (vat_rate_bp >= 0 AND vat_rate_bp <= 10000),
    active        INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    needs_price   INTEGER NOT NULL DEFAULT 0 CHECK (needs_price IN (0, 1)),
    sort_order    INTEGER NOT NULL DEFAULT 0,
    source        TEXT,
    notes         TEXT,
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_price_items_active
    ON price_items (active, sort_order, code);

CREATE TABLE IF NOT EXISTS proforma_drafts (
    draft_id        TEXT PRIMARY KEY,
    project_id      TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    session_id      TEXT REFERENCES project_sessions(session_id) ON DELETE SET NULL,
    status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft', 'reviewed', 'approved', 'superseded')),
    currency        TEXT NOT NULL DEFAULT 'EUR' CHECK (currency IN ('EUR')),
    vat_rate_bp     INTEGER NOT NULL DEFAULT 2100,
    subtotal_cents  INTEGER NOT NULL DEFAULT 0,
    vat_cents       INTEGER NOT NULL DEFAULT 0,
    total_cents     INTEGER NOT NULL DEFAULT 0,
    model           TEXT,
    summary_ar      TEXT,
    requirements_json TEXT NOT NULL,
    items_json      TEXT NOT NULL,
    source_chars    INTEGER NOT NULL DEFAULT 0,
    created_by_issuer  TEXT NOT NULL,
    created_by_subject TEXT NOT NULL,
    reviewed_at     TEXT,
    reviewed_by     TEXT,
    approved_at     TEXT,
    approved_by     TEXT,
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_proforma_drafts_project
    ON proforma_drafts (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_proforma_drafts_session
    ON proforma_drafts (session_id, created_at DESC);

-- Prices below are copied from the published pricing cards in index.html
-- (pricing-pane-dev, -erp, -care, -creative, plus the two launch bundles).
-- Nothing is estimated: a package the site does not price is not in this list.
INSERT OR IGNORE INTO price_items
    (item_id, code, service_key, kind, label_ar, label_en, unit, amount_cents,
     vat_rate_bp, active, needs_price, sort_order, source, notes, created_at, updated_at)
VALUES
    ('pit_core_starter', 'starter', 'cloud-software', 'package',
     'Core Starter — نظام سحابي حتى 5 وحدات عمل', 'Core Starter', 'fixed', 149000,
     2100, 1, 0, 10, 'index.html#pricing-pane-dev', NULL,
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_enterprise_growth', 'growth', 'enterprise', 'package',
     'Enterprise Growth — الباقة النموذجية للشركات المتوسطة', 'Enterprise Growth', 'fixed', 289000,
     2100, 1, 0, 20, 'index.html#pricing-pane-dev', NULL,
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_core_max', 'max', 'enterprise', 'package',
     'Core MAX Synergy — تكامل كامل بين الأنظمة', 'Core MAX Synergy', 'fixed', 499000,
     2100, 1, 0, 30, 'index.html#pricing-pane-dev', NULL,
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_bespoke', 'bespoke', 'enterprise', 'package',
     'Bespoke Sovereign & FinTech — بناء سيادي مخصص', 'Bespoke Sovereign & FinTech', 'fixed', 1190000,
     2100, 1, 0, 40, 'index.html#pricing-pane-dev',
     'سعر البداية المعلن؛ النطاق النهائي يُحدَّد بعد الجلسة.',
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_erp_setup', 'erp_setup', 'finance-governance', 'package',
     'ERP Setup — تهيئة نظام ERP', 'ERP Setup', 'fixed', 189000,
     2100, 1, 0, 50, 'index.html#pricing-pane-erp', NULL,
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_erp_sync', 'erp_sync', 'finance-governance', 'package',
     'Full ERP Sync — مزامنة كاملة مع المحاسبة', 'Full ERP Sync', 'fixed', 349000,
     2100, 1, 0, 60, 'index.html#pricing-pane-erp', NULL,
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_erp_custom', 'erp_custom', 'finance-governance', 'package',
     'Custom ERP Ecosystem — منظومة ERP مخصصة', 'Custom ERP Ecosystem', 'fixed', 599000,
     2100, 1, 0, 70, 'index.html#pricing-pane-erp', NULL,
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_security_audit', 'security_audit', 'cloud-security', 'package',
     'Security & Audit — فحص أمني وبرمجي ومالي شامل', 'Security & Audit', 'fixed', 49000,
     2100, 1, 0, 80, 'index.html#pricing-pane-care',
     'السعر المعلن لكل فحص شامل.',
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_care_essential', 'core_care_essential', 'cloud-software', 'package',
     'CoreCare Essential — إدارة سحابية ودعم 48 ساعة', 'CoreCare Essential', 'monthly', 14900,
     2100, 1, 0, 90, 'index.html#pricing-pane-care', NULL,
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_care_business', 'core_care_business', 'cloud-software', 'package',
     'CoreCare Business — دعم 8 ساعات وتحديثات', 'CoreCare Business', 'monthly', 34900,
     2100, 1, 0, 100, 'index.html#pricing-pane-care', NULL,
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_care_sovereign', 'core_care_sovereign', 'cloud-software', 'package',
     'CoreCare Sovereign — دعم ساعتين واتفاقية موقّعة', 'CoreCare Sovereign', 'monthly', 69000,
     2100, 1, 0, 110, 'index.html#pricing-pane-care', NULL,
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_social_8k', 'social_8k', 'identity', 'package',
     'تأسيس قنوات السوشيال ميديا وهوية 8K', 'Social Channels & 8K Identity', 'fixed', 89000,
     2100, 1, 0, 120, 'index.html#pricing-pane-creative', NULL,
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_branding', 'branding', 'identity', 'package',
     'الهوية البصرية المتكاملة', 'Brand Identity', 'fixed', 59000,
     2100, 1, 0, 130, 'index.html#pricing-pane-creative', NULL,
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_website', 'website', 'web-design', 'package',
     'المواقع الفاخرة عالية الأداء', 'Premium Website', 'fixed', 98000,
     2100, 1, 0, 140, 'index.html#pricing-pane-creative', NULL,
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_ecommerce', 'ecommerce', 'ecommerce', 'package',
     'المتجر الإلكتروني المتكامل', 'E-Commerce Store', 'fixed', 145000,
     2100, 1, 0, 150, 'index.html#pricing-pane-creative', NULL,
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_bundle_launch', 'bundle_launch', 'bundle', 'bundle',
     'حزمة الإطلاق: هوية + موقع + متجر', 'Launch Bundle: Identity + Website + Shop', 'fixed', 239000,
     2100, 1, 0, 900, 'index.html#pricing',
     'سعر تركيبي (وفّر 21% عن 3,020) — لا يُضاف مع مكوّناته.',
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z'),

    ('pit_bundle_startup', 'bundle_startup', 'bundle', 'bundle',
     'باقة الانطلاقة الشاملة: هوية + موقع/متجر + ربط محاسبي', 'Startup Bundle: Identity + Site/Shop + Accounting', 'fixed', 199000,
     2100, 1, 0, 910, 'index.html#pricing',
     'سعر تركيبي (وفّر 34% عن 3,020) — لا يُضاف مع مكوّناته.',
     '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z');
