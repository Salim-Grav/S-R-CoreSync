# AGENTS.md — S&R CoreSync Governance

> **Mandatory:** Read this entire file before planning, editing, or generating any code. Every rule here is non-negotiable.

---

## 1. Project Identity

- **Project Name:** S&R CoreSync
- **Tech Stack:** Static HTML/CSS/JS + JSON i18n + Node (`server.js`)
- **Supported Locales:** `ar` (RTL), `en` (LTR), `nl` (LTR) — ONLY these 3 locales.
- **Primary Commands:**
  - Dev Server: `node server.js` (http://localhost:3000)
  - Verification: HTTP 200 check on `/`, `/ar/`, `/en/`, `/nl/`, `i18n/en.json`, `i18n/nl.json`, `i18n/_arabic_strings.json`, and zero console errors.

---

## 2. Workflow, Anti-Scatter & Scope Lock

1. **Plan-First:** Before touching any file, present a concise 3-point plan:
   - Single Task Goal
   - Exact Files to Create/Modify
   - Verification Criteria
2. **Scope Lock:** NEVER mix two unrelated tasks in one session, and NEVER modify files outside the agreed plan.
3. **Anti-Scatter (`BACKLOG.md`):** If an unrelated bug, refactor, or improvement idea is noticed mid-task, log it as a single bullet in `BACKLOG.md` instead of fixing it immediately.
4. **Clean-Before-Add Rule:** Before adding new CSS/JS fixes, always search for and remove conflicting legacy rules or duplicate selectors first.
5. **Real Browser Verification Rule:** Never mark a UI/CSS/interactive task as "Done" based only on `HTTP 200` and `node -c`. Always run `node scripts/verify-ui.mjs` against the live local server to confirm the rendered DOM and computed styles actually match the requirement.
6. **Mandatory Delivery Walkthrough:** No task is complete until a Delivery Walkthrough is presented and saved to `docs/walkthroughs/YYYY-MM-DD-<task-slug>.md` containing:
   - **Goal Achieved & Exact Files Changed**
   - **Verification Proof** (typecheck + build exit `0` + preview URL)
   - **Proactive Upgrade Suggestions** (2–3 concrete ideas to elevate this section or the overall project next)
5. **Preserve Original Structure & Assets:** NEVER delete, hide, or replace the user's original sections, Hero layout, Founders 3-pillar cards (User, Raed, Company Logo), Projects, Store items, or original images without explicit written approval.

---

## 3. Single Source of Truth (SSOT) & Auto-Propagation

1. **One Component, All Devices:** Never build separate mobile/tablet/desktop versions. Every component must be responsive-first (Mobile, Tablet/iPad, Desktop) in one file.
2. **One Change, All Locales (Zero Drift):**
   - Never hardcode UI text inside components; 100% of visible copy must come from centralized i18n files (`i18n/`).
   - Enforce a strict i18n schema so missing keys in any locale fail the build automatically.
   - Any layout or copy change must be propagated to all supported locales in the same task.
3. **Centralized Design Tokens & Data:** All brand colors, typography, spacing, and business data (pricing, tax/VAT, metrics) must live exclusively in centralized token/data files so future Web, Dashboard, Mobile, and Desktop apps inherit them cleanly.

---

## 4. Zero AI Clichés & Production Hardening

- **No AI Clichés:** Strictly NO sparkle icons (`✨`), NO random emojis in headings/UI, and NO generic marketing fluff. Use crisp, commercial, engineering-grade copy and uniform SVG icons.
- **Clean Production Output:**
  - Disable source maps in production builds (`sourcemap: false`).
  - Strip HTML comments and omit `<meta name="generator">`.
  - Zero browser console errors or warnings.
  - No aggressive Service Worker caching that traps users on stale builds unless explicitly requested with a strict network-first strategy.

---

## 5. IP & Legal Shield (Zero Liability)

- **100% Original Code:** Build from scratch using open-source libraries with permissive commercial licenses (`MIT`, `ISC`, `Apache-2.0`) only. NEVER copy paid templates or third-party proprietary code.
- **Fonts:** Use `SIL Open Font License (OFL)` fonts only, self-hosted locally for GDPR compliance and global speed.
- **Assets & Media:** NEVER scrape images from Google or third-party sites. Use code-generated visuals (`SVG/CSS`), client-owned assets, or properly licensed media documented in `LICENSES.md`.

---

## 6. Performance Budgets

- Lazy-load below-the-fold interactive components.
- Use `WebP` or `AVIF` for raster images with explicit `width`/`height` attributes (Zero CLS).
- Avoid heavy full-screen `<canvas>` animation loops; animate GPU-composited properties (`transform`, `opacity`) only.
- Target **Lighthouse >= 95** across Performance, Accessibility, Best Practices, and SEO.

---

## 7. Accessibility (WCAG 2.1 AA / EU EAA Compliance)

- Full keyboard navigation (`Tab`, `Enter`, `Esc` to close modals/drawers).
- Mandatory `aria-label` on all icon-only buttons and semantic HTML landmarks (`header`, `nav`, `main`, `footer`).
- Mandatory `prefers-reduced-motion` support across all animations.

---

## 8. Security & Zero-Secrets Policy

- NEVER hardcode API keys, tokens, passwords, or private endpoints in source code. Use `.env` excluded in `.gitignore`.
- Forbid unsanitized HTML injection (`dangerouslySetInnerHTML` / `set:html` without sanitization).
- Maintain strict Content Security Policy (CSP) compatibility.

---

## 9. Git Discipline

- Use **Conventional Commits** (`feat:`, `fix:`, `refactor:`, `style:`, `docs:`, `chore:`).
- Keep commits small and atomic so any single feature can be rolled back cleanly without affecting the rest of the project.

---

## 10. Definition of Done (Zero-Regression Gate)

A task is ONLY complete when ALL of the following pass:

1. All verification commands exit with `0` (zero errors/warnings).
2. Production build (if applicable) exits with `0` (zero errors/warnings across all locales).
3. All modified/added UI adheres to SSOT, Accessibility, and Zero-AI-Cliché rules.
4. Delivery Walkthrough is saved in `docs/walkthroughs/` and presented to the user.

---

## 11. FROZEN / DO-NOT-TOUCH — v37 Interactive Map & Hero Language Dock (LOCKED)

The following files and settings are **permanently locked** as of the v37 release. They define the finalized interactive map and hero language dock that were approved and deployed to the live site. **Never modify, refactor, override, or touch these locked v37 settings in any future task unless the user explicitly commands unlocking them.**

- `js/sr-lang-map.js` — language map system (arc fill, entity chips, CTA button, tooltip builder, HUD card, inline styles)
- `js/sr-lang-map-lazy.js` — lazy loader for the map (cache query string v37)
- Hero Language Dock markup & styles:
  - `css/hero-declutter.css` (active glow `@keyframes activeFlagPulse`, `::after` CSS instant tooltip)
  - `index.html` — 3-flag dock (en, nl, ar active)
  - `ar/index.html` — 3-flag dock (en, nl, ar active)
  - `en/index.html` — 3-flag dock (nl, ar, en active)
  - `nl/index.html` — 3-flag dock (en, ar, nl active)

This lock is effective immediately and persists across all future sessions.
