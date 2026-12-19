# ASSETS-LICENSES.md — asset, font & code license record

Every item shipped in the public site must be either (a) created/owned by the
project, (b) licensed for commercial web use with the license recorded here, or
(c) used with explicit permission from the rights holder. This file is the
single record; the pre-push gate (`scripts/check_publish_hygiene.py`) verifies
it exists and covers the font families.

## Fonts

| Family | Source | License | Local copy | Notes |
|---|---|---|---|---|
| Cairo | Google Fonts (gf) | SIL Open Font License 1.1 | `assets/fonts/gf/cairo-*.woff2` | OFL permits commercial/web embedding; keep the OFL text with the files. |
| Cinzel | Google Fonts (gf) | SIL Open Font License 1.1 | `assets/fonts/gf/cinzel-*.woff2` | OFL permits commercial/web embedding; keep the OFL text with the files. |

> Add a `LICENSE`/`OFL.txt` next to each font file (or a note here with the
> exact OFL version and URL). Do not copy font files from other sites without
> confirming the license.

## Images, logos & video

| Asset | Source / author | License | Path | Notes |
|---|---|---|---|---|
| _(add each)_ | own / CC-BY / purchased / permission | _(e.g. CC-BY 4.0, purchased)_ | `assets/images/...` | Record the source URL and the rights-holder permission if third-party. |

> Do not include images, logos, or names of other parties' projects without
> explicit permission. Prefer original or self-designed assets.

## Code & libraries

| Code / library | Source | License | Notes |
|---|---|---|---|
| Project code (own) | this repo | proprietary (see LICENSE) | No redistribution/reverse-engineering/AI-training per LICENSE. |
| Third-party libs | _(npm/package manager)_ | MIT / Apache-2.0 / ... | Record license; review generated/modified code before push. |

> Prefer libraries with clear licenses (MIT, Apache-2.0) or code written in
>-house. Review any generated or modified code before pushing to the public
> repo.

## Pre-push enforcement

`scripts/check_publish_hygiene.py` (run by `scripts/prepush_gate.sh`) blocks a
push when:
- leftover third-party/legacy references are found in active html/css
  (old `dananajmam-bundle`, `dananajmam.com`, `1:1 Replica`, `Matching Dana`, old `danana`/`jmah` initials);
- draft/backup/temp files (`drafts/`, `experiments/`, `*.bak`, `*.orig`, `*.tmp`) are present;
- this `ASSETS-LICENSES.md` is missing or does not mention the local font families.

Update this file whenever a new font/image/asset or third-party library is added.
