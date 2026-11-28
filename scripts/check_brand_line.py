# -*- coding: utf-8 -*-
"""
S&R CoreSync — brand line guard.

The 2026-11-28 rename replaced the descriptor "For Intelligent Solutions" with the
badge tagline "Intelligent Solutions. Connected Systems.". Two failure modes are
worth guarding forever:

  1. The old descriptor creeping back into a page (a legacy tool, a restored
     partial, a translated string).
  2. A page losing the tagline because its footer was rebuilt from a generator
     that still carries the old template — the deploy workflow caught that one,
     but only after CI had already gone green.

Contract pages are excluded on purpose: there the name is a legal party, not a
slogan, and it must keep matching the registered entity.

Exit 0 = clean, 1 = at least one page violates the brand line.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OLD = "for intelligent solutions"
TAGLINE = "CONNECTED SYSTEMS"
TITLE_PREFIX = "S&R CoreSync"
EXCLUDED = {
    "clgid-contract.html", "contract-of2026-pdf.html", "contract-of2026-fin-pdf.html",
    "ip-nda-smart-contract.html", "sovereign-contract-engine.html",
}


def pages():
    yield ROOT / "index.html"
    for d in sorted(ROOT.iterdir()):
        if not d.is_dir() or d.name in {"_site", "docs", "node_modules", "scratch", ".git"}:
            continue
        page = d / "index.html"
        if page.is_file():
            yield page


def main() -> int:
    failures = []
    checked = 0
    for page in pages():
        if page.name in EXCLUDED:
            continue
        text = page.read_text(encoding="utf-8", errors="replace")
        rel = page.relative_to(ROOT).as_posix()
        checked += 1

        lowered = text.lower()
        hits = lowered.count(OLD)
        if hits:
            failures.append(f"{rel}: {hits}x old descriptor 'For Intelligent Solutions'")

        if TAGLINE not in text:
            failures.append(f"{rel}: footer tagline missing (no '{TAGLINE}')")

        title = re.search(r"<title>(.*?)</title>", text, re.S)
        if not title:
            failures.append(f"{rel}: no <title>")
        else:
            plain = re.sub(r"&amp;", "&", title.group(1)).strip()
            if not plain.startswith(TITLE_PREFIX):
                failures.append(f"{rel}: title does not start with '{TITLE_PREFIX}': {plain[:60]!r}")

    if failures:
        print(f"BRAND LINE: {len(failures)} problem(s) across {checked} page(s)")
        for f in failures[:20]:
            print("  FAIL", f)
        return 1
    print(f"BRAND LINE: {checked} page(s) clean - no old descriptor, tagline present, titles short")
    return 0


if __name__ == "__main__":
    sys.exit(main())
