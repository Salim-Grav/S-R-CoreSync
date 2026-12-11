#!/usr/bin/env python3
"""Check translated locales against the canonical root structural contract.

The root owns structure, IDs, sections and behavior hooks. Locales own text,
lang/dir, hreflang and localized links. This gate is intentionally about
structure first; interaction smoke tests are a separate runtime layer.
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


class StructureParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: list[str] = []
        self.sections: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attributes = dict(attrs)
        identifier = attributes.get("id")
        if identifier:
            self.ids.append(identifier)
        if tag == "section" and identifier:
            self.sections.append(identifier)


def load_manifest() -> dict:
    if not MANIFEST_PATH.is_file():
        raise SystemExit(f"missing manifest: {MANIFEST_PATH.relative_to(BASE_DIR)}")
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


def parse(path: Path) -> StructureParser:
    parser = StructureParser()
    parser.feed(path.read_text(encoding="utf-8"))
    return parser


def family_for(identifier: str) -> str:
    if identifier.startswith("booking"):
        return "booking"
    if identifier.startswith("checkout"):
        return "checkout"
    if identifier.startswith("cinema"):
        return "cinema"
    if identifier.startswith("advisor"):
        return "advisor"
    if identifier.startswith("founders"):
        return "founders"
    if identifier.startswith("projectModal"):
        return "project-modal"
    if identifier.startswith("roi"):
        return "roi"
    if identifier.startswith("newsletter") or identifier.startswith("subscriber"):
        return "newsletter"
    if identifier.startswith("vip") or identifier.startswith("voice"):
        return "voice-vip"
    if identifier.startswith("srPeek") or identifier.startswith("srStudioPeek"):
        return "peek"
    if identifier in {
        "pricing-section",
        "services-section",
        "store-section",
        "leadership",
        "cost-estimator",
    }:
        return "sections"
    if identifier.startswith("demo"):
        return "demo"
    return "core"


def sync_manifest(manifest: dict) -> int:
    root = BASE_DIR / manifest["root"]
    if not root.is_file():
        raise SystemExit(f"root page not found: {manifest['root']}")
    root_parser = parse(root)
    allowed = set(manifest.get("allowed_static_absence", {}).get("dynamic_injected", []))
    allowed.update(manifest.get("allowed_static_absence", {}).get("legacy_obsolete", []))
    required: list[str] = []
    seen: set[str] = set()
    for identifier in root_parser.ids:
        if identifier in allowed or identifier in seen:
            continue
        seen.add(identifier)
        required.append(identifier)
    manifest["required_ids"] = required
    # Rebuild family groups from the canonical IDs, preserving their order.
    families: dict[str, list[str]] = {}
    for identifier in required:
        families.setdefault(family_for(identifier), []).append(identifier)
    manifest["families"] = families
    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"manifest updated: {len(required)} required IDs across {len(families)} families")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--strict",
        action="store_true",
        help="exit 1 when any locale misses a required ID or the manifest is stale",
    )
    parser.add_argument(
        "--sync-manifest",
        action="store_true",
        help="regenerate required IDs from the current root (explicit maintenance action)",
    )
    args = parser.parse_args()

    manifest = load_manifest()
    if args.sync_manifest:
        return sync_manifest(manifest)

    root_path = BASE_DIR / manifest["root"]
    root_parser = parse(root_path)
    required = manifest["required_ids"]
    allowed = set(manifest.get("allowed_static_absence", {}).get("dynamic_injected", []))
    allowed.update(manifest.get("allowed_static_absence", {}).get("legacy_obsolete", []))
    allowed.update(manifest.get("allowed_static_absence", {}).get("optional_css_or_sprite", []))
    allowed.update(manifest.get("allowed_static_absence", {}).get("optional_wrappers", []))
    aliases = manifest.get("id_aliases", {})

    root_ids = set(root_parser.ids)
    unmanifested = sorted(root_ids - allowed - set(required))
    if unmanifested:
        print("Manifest is stale: root IDs are not represented.")
        for identifier in unmanifested:
            print(f" - {identifier} (add to manifest or mark as allowed)")
        if args.strict:
            return 1

    required_sections = manifest["required_sections"]
    issues: list[str] = []
    missing_by_locale: dict[str, list[str]] = {}
    section_issues: dict[str, list[str]] = {}
    locale_count = 0

    for language in LANGUAGES:
        code = language["code"]
        locale_count += 1
        page = BASE_DIR if code == "ar" else BASE_DIR / code
        index = page / "index.html"
        if not index.is_file():
            issues.append(f"{code}: index.html is missing")
            continue
        parsed = parse(index)
        present_ids = set(parsed.ids)
        missing = [
            identifier for identifier in required
            if identifier not in allowed
            and identifier not in present_ids
            and not any(alias in present_ids for alias in aliases.get(identifier, []))
        ]
        if missing:
            missing_by_locale[code] = missing
        if parsed.sections != required_sections:
            section_issues[code] = {
                "expected": required_sections,
                "found": parsed.sections,
            }

    print("Locale skeleton parity report")
    print(f" root: {manifest['root']} ({len(required)} required IDs, {len(required_sections)} sections)")
    print(f" locales checked: {locale_count}")
    print(f" manifest stale IDs: {len(unmanifested)}")
    if missing_by_locale:
        print(f" locales with missing required IDs: {len(missing_by_locale)}")
        for code in sorted(missing_by_locale):
            missing = missing_by_locale[code]
            groups: dict[str, int] = {}
            for identifier in missing:
                group = family_for(identifier)
                groups[group] = groups.get(group, 0) + 1
            print(f"  {code}: {len(missing)} missing -> {groups}")
            if args.strict or len(missing) <= 12:
                print("    " + ", ".join(missing[:40]) + (" ..." if len(missing) > 40 else ""))
    else:
        print(" all locales have every required ID")

    if section_issues:
        print(f" locales with section/order issues: {len(section_issues)}")
        for code, detail in sorted(section_issues.items()):
            print(f"  {code}: expected {len(detail['expected'])} sections, found {len(detail['found'])}")
            if detail["found"] != detail["expected"]:
                print(f"    found: {detail['found']}")

    if args.strict and (unmanifested or missing_by_locale or section_issues):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
