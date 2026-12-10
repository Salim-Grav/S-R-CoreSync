# English Insights — translation plan (6 posts)

Source: `insights/*.html` (Arabic)
Target: `en/insights/<slug>.html`
Template/reference: `en/insights/chart-of-accounts-erp.html` (already reviewed/translated)

Rule: machine translation is a draft only. Publish only reviewed English copy, with the same claims, numbers, and caveats as the Arabic original. Do not add statistics or promises that are not in the source.

## Posts

| # | Slug | English title | Source | Sections (H2) | Related links |
|---|---|---|---|---|---|
| 1 | `erp-selection-2026` | How to Choose a Mid-Market ERP in 2026 | `insights/erp-selection-2026.html` | 1. Total cost of ownership, not license price; 2. Real flexibility (add a field without a developer); 3. Tax and accounting compliance; 4. Integrations before features; 5. Data ownership and export; 6. UX drives adoption; 7. Support and SLA; quick evaluation table | chart-of-accounts-erp |
| 2 | `cloud-cost-30` | Cut Cloud Costs by 30% Without Losing Performance | `insights/cloud-cost-30.html` | Why the bill rises silently; 1. Rightsizing; 2. Tiered storage; 3. Orphaned resources; 4. Reserved/committed capacity for steady use; 5. Monitoring and alerts before the invoice; estimated savings ranges; common mistake: reducing performance instead of waste | chart-of-accounts-erp |
| 3 | `ecommerce-conversion` | Seven Reasons Your Ecommerce Store Fails to Convert | `insights/ecommerce-conversion.html` | 1. Speed; 2. Shipping surprises; 3. Local payment methods; 4. Trust before price; 5. Images and descriptions; 6. Cart friction; 7. Abandoned-cart follow-up; quick checklist | chart-of-accounts-erp |
| 4 | `zero-trust` | Continuous Verification Over Trust: A Zero Trust Entry for Companies | `insights/zero-trust.html` | The idea in one line; layers: identity, devices, network, applications, data, monitoring; 90-day plan | chart-of-accounts-erp |
| 5 | `ai-concierge-rag` | The Sovereign AI Assistant: From Your Documents to Instant Answers | `insights/ai-concierge-rag.html` | The problem: a model that does not know your company; what RAG is; five implementation steps; why it reduces hallucinations; sovereignty: where your data lives; cost and measurement; proven use cases | chart-of-accounts-erp |
| 6 | `brand-identity-roi` | Measuring Brand Identity ROI: Practical Metrics | `insights/brand-identity-roi.html` | Identity is not a logo; metric 1 recall; 2 perceived trust; 3 purchase readiness; 4 customer acquisition cost; how to collect the numbers | chart-of-accounts-erp |

## Suggested order

1. `erp-selection-2026` — already linked from the chart post; closes the ERP cluster.
2. `cloud-cost-30` — already linked from the chart post; broad B2B demand.
3. `ecommerce-conversion` — broad commercial audience.
4. `zero-trust` — security buyers.
5. `ai-concierge-rag` — AI/RAG audience.
6. `brand-identity-roi` — brand/design audience.

Adjust the order to sales pipeline, not SEO only.

## Per-post checklist

- English title, meta title, meta description, `og:title`, `og:description` matching the article.
- Same H2/H3 skeleton as the Arabic source; keep numbered sections where the source numbers them.
- Preserve Arabic-specific local references only if they are generic; replace country-specific examples with neutral ones or mark for review.
- Internal links: `chart-of-accounts-erp` at minimum; add the other posts once they exist. Use `/en/insights/...` relative paths consistent with the existing template (`../../insights/...` from the article).
- Related-articles block must only contain pages that exist.
- Final CTA must match the template's three paths (system setup / full synchronisation / starter package) or the site's current offer; do not invent pricing.
- `hreflang` set: existing variants for that slug + `x-default` + `ar` alternate; canonical self-referential.
- No visible Arabic text (except proper nouns/brand terms) in the English page.
- Add the post to `en/blog.html` only if the blog lists posts; otherwise keep it discoverable via the related block and the insights index if one exists.

## Glossary (review against the site's existing terms)

- RAG — retrieval-augmented generation
- hallucination — hallucinated / fabricated answer
- rightsizing — rightsizing
- orphaned resources — orphaned/unattached resources
- reserved/committed capacity — reserved/committed capacity
- zero trust — zero trust
- TCO — total cost of ownership
- CAC — customer acquisition cost
- cart abandonment — cart abandonment
- SLA — service-level agreement

## Acceptance criteria

- 6 new `en/insights/*.html` files, one per slug.
- `scripts/i18n_matrix.py` reports 0 missing expected paths and 0 unmapped localized pages after updating the matrix exception.
- `scripts/i18n_fix_head.py` dry-run reports no changes for those pages.
- `preflight.py --check` passes.
- Commit is reviewable: plan/config/matrix first, page content second, or all in one clearly described commit.

## Next actions

1. Translate/review posts 1–2 first (ERP and cloud cluster).
2. Update `i18n/page-matrix.json` exceptions for `en` from one post to all seven.
3. Build/validate and commit; then repeat for posts 3–6.