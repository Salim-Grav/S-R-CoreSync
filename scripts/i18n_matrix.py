#!/usr/bin/env python3
"""Validate i18n/page-matrix.json against the files on disk.

Usage: python scripts/i18n_matrix.py [--json]
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "i18n/site.config.json").read_text(encoding="utf-8"))
MATRIX = json.loads((ROOT / "i18n/page-matrix.json").read_text(encoding="utf-8"))
LOCALES = CFG["locales"]
DEFAULT = CFG["default"]


def expected_paths(page):
    locales = page["locales"]
    codes = list(LOCALES) if locales == "all" else locales
    slug = page["slug"]
    if slug == "":
        slug = "index.html"
    if "{post}" in slug or "*" in slug:
        return []
    variants = [s for s in slug.split("|")]
    out = []
    for code in codes:
        for s in variants:
            if code == DEFAULT:
                out.append(ROOT / s)
            else:
                out.append(ROOT / code / s)
    return out


def covered_paths(page):
    out = {p.resolve() for p in expected_paths(page)}
    for code, paths in page.get("exceptions", {}).items():
        for rel in paths:
            out.add((ROOT / rel if code == DEFAULT else ROOT / code / rel).resolve())
    return out


def main():
    missing = []
    for page in MATRIX["pages"]:
        if "{post}" in page["slug"] or "*" in page["slug"]:
            continue
        for path in expected_paths(page):
            if not path.exists():
                missing.append(f"{page['key']}: {path.relative_to(ROOT).as_posix()}")

    covered = set()
    for page in MATRIX["pages"]:
        covered |= covered_paths(page)

    unmapped = []
    for path in ROOT.rglob("*.html"):
        if any(x in path.parts for x in {"_site", "partials", "node_modules", "build", "dist", "downloads", "chrome_profile", "out", "assets", "css", "js", "bg", "modules", "templates", "src", "web", "workers", "sdk", "deploy", ".venv", ".git", "scratch", "docs", ".zwork"}):
            continue
        if path.resolve() in covered:
            continue
        rel = path.relative_to(ROOT).as_posix()
        if rel == "index.html" or rel.split("/")[0] in LOCALES:
            unmapped.append(rel)

    print(f"pages in matrix: {len(MATRIX['pages'])}")
    print(f"missing expected paths: {len(missing)}")
    for item in missing:
        print("  MISSING", item)
    print(f"localized pages not in matrix: {len(unmapped)}")
    for item in unmapped[:40]:
        print("  UNMAPPED", item)

    return 1 if missing or unmapped else 0


if __name__ == "__main__":
    raise SystemExit(main())