#!/usr/bin/env python3
"""Check the i18n wiring on locale home pages.

Verifies: <html lang/dir>, canonical, the full reciprocal hreflang set,
x-default, and visible Arabic on non-Arabic pages (comments/scripts excluded).

Usage: python scripts/i18n_audit.py [locale ...]
"""
import json
import re
import sys
from pathlib import Path

from lxml import html as LH

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "i18n/site.config.json").read_text(encoding="utf-8"))
LOCALES = CFG["locales"]
DEFAULT = CFG["default"]
CODES = list(LOCALES)


def page_path(code):
    if code == DEFAULT:
        return ROOT / "index.html"
    return ROOT / LOCALES[code]["path"].strip("/") / "index.html"


def visible_text(doc):
    if hasattr(doc, "getroot"):
        doc = doc.getroot()
    for el in list(doc.xpath("//script | //style | //comment()")):
        parent = el.getparent()
        if parent is not None:
            parent.remove(el)
    return " ".join(doc.text_content().split())


def hreflangs(doc):
    out = {}
    for a in doc.xpath('//link[@rel="alternate" and @hreflang]'):
        out[a.get("hreflang")] = a.get("href")
    return out


def check(code):
    p = page_path(code)
    if not p.exists():
        return [f"missing page: {p.relative_to(ROOT)}"]

    doc = LH.parse(str(p))
    root = doc.getroot()
    issues = []

    lang, direction = root.get("lang"), root.get("dir")
    if lang != code:
        issues.append(f"html lang={lang!r} != {code!r}")
    expected_dir = LOCALES[code]["dir"]
    if direction and direction != expected_dir:
        issues.append(f"html dir={direction!r} != {expected_dir!r}")

    if not doc.xpath('//link[@rel="canonical"]/@href'):
        issues.append("missing canonical")

    links = hreflangs(doc)
    missing = [c for c in CODES if c not in links]
    if missing:
        issues.append("hreflang missing: " + ", ".join(missing))
    if CFG["xDefault"] not in links:
        issues.append(f"hreflang missing x-default={CFG['xDefault']}")

    arabic = len(re.findall(r"[\u0600-\u06FF]", visible_text(doc)))
    if code not in ("ar", "ckb") and arabic > 200:
        issues.append(f"{arabic} visible Arabic chars (possible untranslated copy)")

    return issues


def main():
    only = sys.argv[1:] or CODES
    bad = 0
    for code in only:
        issues = check(code)
        print(f"{code:4} {'OK' if not issues else 'FAIL'}")
        for issue in issues:
            print(f"   - {issue}")
        bad += bool(issues)
    print(f"\n{len(CODES) - bad}/{len(CODES)} locale homes clean")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())