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

An ID alone is not a finished feature. The next layer is runtime/interaction
verification: booking advisor selection and submit, checkout payment method
and status, cinema play/switch/sound/fullscreen, founder lightbox, newsletter
submit, and the benchmark/peek controls.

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
