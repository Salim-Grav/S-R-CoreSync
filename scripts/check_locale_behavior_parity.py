#!/usr/bin/env python3
"""Check that interactive root IDs exist in locales with a working hook.

This is the behavior layer behind the skeleton ID gate. An ID alone is not
enough: an element with no handler/activation attribute is a dead control.
The check is deliberately limited to root elements that carry a direct hook
(onclick / data-sr-call / data-sr-event / data-sr-on), so static content IDs
are not false positives.

    python3 scripts/check_locale_behavior_parity.py          # report
    python3 scripts/check_locale_behavior_parity.py --strict  # gate
"""

from __future__ import annotations

import argparse
import json
import sys
from html.parser import HTMLParser
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
BASE_DIR = SCRIPTS_DIR.parent
sys.path.insert(0, str(SCRIPTS_DIR))

from deploy_sovereign_multilingual import LANGUAGES  # noqa: E402

MANIFEST_PATH = BASE_DIR / "i18n" / "skeleton-manifest.json"
HOOK_ATTRIBUTES = ("onclick", "data-sr-call", "data-sr-event", "data-sr-on")


class ElementParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.elements: dict[str, dict[str, str | None]] = {}

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attributes = dict(attrs)
        identifier = attributes.get("id")
        if identifier:
            self.elements[identifier] = attributes


def load_manifest() -> dict:
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


def has_hook(attributes: dict[str, str | None]) -> bool:
    return any(attributes.get(name) for name in HOOK_ATTRIBUTES)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--strict", action="store_true", help="exit 1 on missing/dead interactive IDs")
    args = ap.parse_args()

    manifest = load_manifest()
    aliases = manifest.get("id_aliases", {})
    allowed = set()
    for group in ("dynamic_injected", "legacy_obsolete", "optional_css_or_sprite", "optional_wrappers"):
        allowed.update(manifest.get("allowed_static_absence", {}).get(group, []))
    root_parser = ElementParser()
    root_parser.feed((BASE_DIR / manifest["root"]).read_text(encoding="utf-8"))

    interactive = {
        identifier: attributes
        for identifier, attributes in root_parser.elements.items()
        if has_hook(attributes)
    }

    missing_total = 0
    dead_total = 0
    failures: list[str] = []

    for language in LANGUAGES:
        code = language["code"]
        page = BASE_DIR if code == "ar" else BASE_DIR / code
        index = page / "index.html"
        if not index.is_file():
            failures.append(f"{code}: index.html is missing")
            continue
        parser = ElementParser()
        parser.feed(index.read_text(encoding="utf-8"))

        missing: list[str] = []
        dead: list[str] = []
        for identifier in interactive:
            if identifier in allowed:
                continue
            candidates = [identifier, *aliases.get(identifier, [])]
            matched = next(
                (
                    candidate for candidate in candidates
                    if candidate in parser.elements and has_hook(parser.elements[candidate])
                ),
                None,
            )
            if matched is None:
                if any(candidate in parser.elements for candidate in candidates):
                    dead.append(identifier)
                else:
                    missing.append(identifier)

        missing_total += len(missing)
        dead_total += len(dead)
        if missing or dead:
            failures.append(f"{code}: missing={len(missing)} dead={len(dead)}")
            if args.strict or len(missing) + len(dead) <= 12:
                if missing:
                    failures.append(f"  missing: {', '.join(missing)}")
                if dead:
                    failures.append(f"  dead: {', '.join(dead)}")

    print("Locale behavior parity report")
    print(f" root interactive IDs: {len(interactive)}")
    issue_locales = sum(1 for line in failures if line and not line.startswith("  ") and ':' in line)
    print(f" locales with issues: {issue_locales}")
    print(f" missing IDs across locales: {missing_total}")
    print(f" dead IDs across locales: {dead_total}")
    if failures:
        print("\nDetails:")
        for line in failures:
            print(line)
        if args.strict:
            return 1
    else:
        print(" all interactive root controls are present and wired in every locale")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
