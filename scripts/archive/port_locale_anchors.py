#!/usr/bin/env python3
"""Add root compatibility anchors to translated locale home pages.

Some root IDs are hidden scroll anchors for legacy links (#pricing-section,
#services-section, #store-section, #leadership, #hero-idea-banner). They are
not visible sections; they keep old in-page anchors working without changing
layout. This script ports those exact empty anchors, not content.

    python scripts/port_locale_anchors.py --check
    python scripts/port_locale_anchors.py --write
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# ID -> (anchor markup, section ID that precedes it in the root)
ANCHORS = {
    "hero-idea-banner": (
        '<div id="hero-idea-banner" aria-hidden="true" style="display:none;"></div>',
        "founders-showcase",
    ),
    "services-section": (
        '<div id="services-section" data-section class="section-scroll-anchor" aria-hidden="true"></div>',
        "portals",
    ),
    "pricing-section": (
        '<div id="pricing-section" data-section class="section-scroll-anchor" aria-hidden="true"></div>',
        "guarantees",
    ),
    "store-section": (
        '<div id="store-section" data-section class="section-scroll-anchor" aria-hidden="true"></div>',
        "faq",
    ),
    "leadership": (
        '<div id="leadership" data-section class="section-scroll-anchor" aria-hidden="true"></div>',
        "about",
    ),
}


def anchor_positions(text: str) -> dict[str, int]:
    """Map anchor ID -> insertion index, or omit IDs already present."""
    positions: dict[str, int] = {}
    for identifier, (_markup, target) in ANCHORS.items():
        if re.search(r'\bid="' + re.escape(identifier) + r'"', text):
            continue
        pattern = re.compile(r'<section\b[^>]*\bid="' + re.escape(target) + r'"')
        match = pattern.search(text)
        if not match:
            raise SystemExit(f"target section #{target} not found for anchor #{identifier}")
        positions[identifier] = match.start()
    return positions


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--check", action="store_true", help="report locales missing anchors")
    ap.add_argument("--write", action="store_true", help="add missing anchors")
    ap.add_argument("--include-en", action="store_true", help="also edit en/index.html before extracting its parts")
    args = ap.parse_args()
    if not (args.check or args.write):
        ap.error("choose --check or --write")

    missing = 0
    changed = 0
    for path in sorted(ROOT.glob("[!_][!.]*/index.html")):
        if path.parent.name == "en" and not args.include_en:
            # en/index.html is generated from partials/en; extract after editing.
            continue
        text = path.read_text(encoding="utf-8")
        positions = anchor_positions(text)
        if not positions:
            continue
        missing += len(positions)
        if not args.write:
            for identifier in positions:
                print(f"DRIFT {path.parent.name}: missing #{identifier}")
            continue
        # Insert right-to-left so earlier indices stay valid.
        for identifier in sorted(positions, key=positions.get, reverse=True):
            markup, _target = ANCHORS[identifier]
            text = text[: positions[identifier]] + markup + "\n" + text[positions[identifier]:]
        path.write_text(text, encoding="utf-8", newline="")
        changed += 1

    if args.write:
        print(f"pages updated: {changed}, anchors added: {missing}")
    else:
        print(f"anchors missing: {missing}")
        sys.exit(1 if missing else 0)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
