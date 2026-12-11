# i18n skeleton contract

The Arabic root (`index.html`) is the structural master for every translated
locale. The locale may change text, `lang`/`dir`, hreflang and localized links.
It may not drop a required section, ID or behavior hook without an explicit
exception in `i18n/skeleton-manifest.json`.

## Manifest

`i18n/skeleton-manifest.json` contains:

- `required_sections`: the 22 root sections in canonical order.
- `required_ids`: 429 structural IDs from the root, excluding documented
  dynamic-injected and obsolete legacy IDs.
- `families`: triage groups (`booking`, `checkout`, `cinema`, `advisor`,
  `peek`, `newsletter`, `project-modal`, `roi`, `voice-vip`, `demo`,
  `founders`, `sections`, `core`).
- `allowed_static_absence`: IDs intentionally injected at runtime or removed
  as obsolete; they are not required in static HTML.

`scripts/check_locale_skeleton_parity.py --sync-manifest` regenerates the ID
list from the current root. Run it only after a deliberate root contract
change, then review the diff.

## Audit

```bash
python3 scripts/check_locale_skeleton_parity.py          # report
python3 scripts/check_locale_skeleton_parity.py --strict # gate
```

The report groups missing IDs by family and flags locales whose section list
or section order differs from the root. The strict form fails when a locale is
missing a required ID, the manifest is stale, or sections/order differ.

Current baseline (2026-12-11, after the founders lightbox toolbar, Studio
Peek/benchmark dynamic IDs, and the shared executive modal injector): all
29 locales pass the strict skeleton report. The 13 Studio Peek IDs are
injected by `js/sr-studio-peek.js`; the shared
`js/sr-exec-modals.js` injector clones `#legacyBookingModal`,
`#srCheckoutModal`, the project KPI/tech block, the European compliance
ribbon, the demo sync banner and the voice status node, and it also fills
the missing `socialCheckoutItemTitle` alias. Those runtime IDs are listed
under `allowed_static_absence.dynamic_injected` so the static gate does not
mistake a runtime clone for a source gap. The root anchors, newsletter
`En` aliases and `cost-estimator` optional wrapper are handled.

An ID alone is not a finished feature. `scripts/check_locale_behavior_parity.py`
checks the 64 root controls that carry a direct hook (`onclick`,
`data-sr-call`, `data-sr-event`, `data-sr-on`) and fails on a missing ID or a
present-but-dead element. Current baseline: 0 missing/dead interactive IDs in every locale. The
founders QR button is ported, Studio Peek/benchmark controls are dynamically
injected, and `js/sr-exec-modals.js` clones the root `#founderCinemaModal`,
`#executiveBookingModal`, `#legacyBookingModal` and `#srCheckoutModal`
(including advisor buttons, the booking form, the live checkout form and the
project KPI/tech block) into locale pages. There are zero dead-but-present
IDs. `scripts/check_header_runtime.mjs` now opens the cinema, executive and
legacy booking modals, the live checkout modal, the ROI PDF date, the project
KPI/tech block, the compliance ribbon, the demo banner and the voice status
on tr/de/fr/es/en/nl/ckb. Preflight is clean.

## CI/preflight policy

Do not add the strict gate until the known gap is closed or explicitly
accepted per locale. The current report is the baseline: 28 translated
locales have missing IDs (mostly booking/checkout/cinema/advisors plus
shared wrappers and peek/modal modules); `ckb` has a smaller different gap.
The header/hero runtime gate already passes on representative locales.

## Definition of done for a locale

1. Required sections and IDs exist in canonical order.
2. Required behavior hooks and CSS hooks are present.
3. Runtime smoke passes: open/close, keyboard/ARIA, form submit where present.
4. No horizontal overflow at 1366/1920/2560 and 100/125/150 zoom/scaling.
5. `preflight`/CI clean; CSP hashes updated if inline scripts changed.
6. Deployed smoke on the live locale sees the same markers.
