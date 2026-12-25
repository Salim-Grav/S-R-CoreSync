#!/usr/bin/env python3
"""Portfolio single-source generator/validator.

Reads data/portfolio.json (the single source of truth for portfolio/works
entries) and either validates it (--check, used by the pre-push gate) or
renders a summary / portfolio index from it.

Goal: add or remove a project in ONE place, and it updates everywhere
instead of being duplicated by hand across dozens of pages/languages.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "portfolio.json")

REQUIRED_ENTRY_FIELDS = ["id", "title", "role", "description", "links"]
LOCALES = ("en", "ar")


def load():
    with open(DATA, encoding="utf-8") as f:
        return json.load(f)


def validate(data):
    errors = []
    entries = data.get("entries")
    if not isinstance(entries, list):
        return ["data/portfolio.json: 'entries' must be a list"]
    seen_ids = set()
    for i, e in enumerate(entries):
        where = f"entries[{i}]"
        for f in REQUIRED_ENTRY_FIELDS:
            if f not in e:
                errors.append(f"{where}: missing required field '{f}'")
        if "id" in e:
            if e["id"] in seen_ids:
                errors.append(f"{where}: duplicate id '{e['id']}'")
            seen_ids.add(e["id"])
        # title/description should cover the project locales (en/ar at minimum).
        for field in ("title", "description"):
            if field in e and not isinstance(e[field], dict):
                errors.append(f"{where}: '{field}' should be an object keyed by locale")
            elif isinstance(e[field], dict):
                for loc in LOCALES:
                    if loc not in e[field]:
                        errors.append(f"{where}: '{field}' missing locale '{loc}'")
        # links.official should be a URL if present.
        links = e.get("links", {})
        if "official" in links and links["official"] and not str(links["official"]).startswith("http"):
            errors.append(f"{where}: links.official should be an http(s) URL")
    return errors


def main():
    check = "--check" in sys.argv
    try:
        data = load()
    except FileNotFoundError:
        print("[FAIL] data/portfolio.json is missing")
        return 1
    except json.JSONDecodeError as e:
        print(f"[FAIL] data/portfolio.json is not valid JSON: {e}")
        return 1

    errors = validate(data)
    if errors:
        print("[FAIL] portfolio data validation:")
        for e in errors:
            print("  " + e)
        return 1

    if check:
        print(f"[PASS] portfolio data: {len(data['entries'])} entr(ies) valid (single source).")
        return 0

    # Generate mode: render a summary / portfolio index from the data.
    print(f"Portfolio entries ({len(data['entries'])}):")
    for e in data["entries"]:
        title = e.get("title", {}).get("en", e.get("title", {}).get("ar", "(untitled)"))
        print(f"  - {e['id']}: {title}  (role: {e.get('role','')})")
    print("\nWire this generator into the site build to emit portfolio pages from this file.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
