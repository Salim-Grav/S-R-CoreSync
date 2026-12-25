# -*- coding: utf-8 -*-
"""
S&R CoreSync — brand line guard.

The 2026-11-28 rename replaced the descriptor "For Intelligent Solutions" with the
badge tagline "Intelligent Solutions. Connected Systems.". The first pass only
touched the master page and the 29 language homepages, and the guard was written
against that same short list — so it reported "clean" while 45 published pages
(28 demo pages, 8 insight articles, the blog, 8 partner/developer portals) and
three downloadable apps still carried the old descriptor, and eight og:image:alt
values read "S&R CoreSync - S&R CoreSync ...". Both gaps are now closed:

  A. Every page in the real publish set (scripts/publish_set.py) must carry no
     old descriptor and no doubled brand. This tier is content, not structure:
     demo pages and articles have no site footer, so no tagline is required.
  B. Primary pages (index.html and <lang>/index.html) must also show the tagline
     and keep the short title prefix.

Contract pages are excluded on purpose: there the name is a legal party, not a
slogan, and it must keep matching the registered entity.

Exit 0 = clean, 1 = at least one page violates the brand line.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from publish_set import iter_publish_files  # noqa: E402

OLD_DESCRIPTOR = re.compile(r"for intelligent solutions", re.I)
DOUBLED_BRAND = re.compile(
    r"S&(?:amp;)?R CoreSync\s*[-\u2013\u2014|\u00b7]\s*S&(?:amp;)?R CoreSync", re.I)
# The brand must be escaped exactly once inside an attribute: "&amp;amp;R CoreSync"
# renders literally as "S&amp;R CoreSync" in search and social previews.
DOUBLE_ESCAPED = re.compile(r"&amp;amp;R\s*CoreSync", re.I)
TAGLINE = "CONNECTED SYSTEMS"
TITLE_PREFIX = "S&R CoreSync"
EXCLUDED = {
    "clgid-contract.html", "contract-of2026-pdf.html", "contract-of2026-fin-pdf.html",
    "ip-nda-smart-contract.html", "sovereign-contract-engine.html",
}


def is_primary(rel: str) -> bool:
    """index.html at the root or one directory deep (<lang>/index.html)."""
    parts = rel.split("/")
    return parts[-1] == "index.html" and len(parts) <= 2


def main() -> int:
    failures = []
    checked = 0
    primary_checked = 0
    for rel in iter_publish_files(str(ROOT)):
        if not rel.lower().endswith(".html"):
            continue
        if rel.rsplit("/", 1)[-1] in EXCLUDED:
            continue
        text = (ROOT / rel).read_text(encoding="utf-8", errors="replace")
        checked += 1

        hits = len(OLD_DESCRIPTOR.findall(text))
        if hits:
            failures.append(f"{rel}: {hits}x old descriptor 'For Intelligent Solutions'")

        doubled = len(DOUBLED_BRAND.findall(text))
        if doubled:
            failures.append(f"{rel}: {doubled}x doubled brand 'S&R CoreSync - S&R CoreSync'")

        overescaped = len(DOUBLE_ESCAPED.findall(text))
        if overescaped:
            failures.append(f"{rel}: {overescaped}x over-escaped brand '&amp;amp;R CoreSync'")

        if not is_primary(rel):
            continue
        primary_checked += 1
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
        print(f"BRAND LINE: {len(failures)} problem(s) across {checked} published page(s)")
        for f in failures[:20]:
            print("  FAIL", f)
        return 1
    print(f"BRAND LINE: {checked} published page(s) clean - no old descriptor, no doubled "
          f"or over-escaped brand; tagline + short titles on {primary_checked} primary page(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
