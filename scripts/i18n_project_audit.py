#!/usr/bin/env python3
"""Audit every published page for language wiring and visible-language consistency.

Checks, per page in the publish set:
  · html lang/dir against the path locale (root defaults to ar, with the
    intentional root English cockpit as an exception);
  · canonical self, unless the page is noindex;
  · hreflang: all existing locale variants + x-default, existing targets,
    and reciprocal links;
  · visible text language: Arabic pages must carry Arabic, non-Arabic pages
    must not be mostly Arabic.

Dry run by default; this script never writes. Exit 1 on any error.

Usage: python scripts/i18n_project_audit.py
"""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

from lxml import html as LH

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from publish_set import publish_set  # noqa: E402
import i18n_policy as policy  # noqa: E402

CFG = json.loads((ROOT / "i18n/site.config.json").read_text(encoding="utf-8"))
LOCALES = CFG["locales"]
DEFAULT = CFG["default"]
SITE = CFG["siteUrl"].rstrip("/")
ARABIC = re.compile(r"[\u0600-\u06FF]")


def visible_text(doc):
    if hasattr(doc, "getroot"):
        doc = doc.getroot()
    for el in list(doc.xpath("//script | //style | //comment()")):
        parent = el.getparent()
        if parent is not None:
            parent.remove(el)
    return " ".join(doc.text_content().split())


def path_from_url(url):
    if url.startswith(SITE):
        url = url[len(SITE):]
    elif url.startswith("http"):
        url = url.split("sr-coresync.com")[-1]
    url = url.split("?")[0].split("#")[0]
    if url.endswith("/"):
        url += "index.html"
    return url.lstrip("/")


def noindex(doc):
    for meta in doc.xpath('//meta[@name="robots"]/@content'):
        if "noindex" in meta.lower():
            return True
    return False


def hreflang_map(doc):
    out = {}
    for a in doc.xpath('//link[@rel="alternate" and @hreflang]'):
        href = a.get("href")
        if not href:
            continue
        out[a.get("hreflang")] = path_from_url(href)
    return out


def variants_for(rel):
    """Return (code, source-relative path) for every genuine translation."""
    active = policy.active_locales()
    first = rel.split("/")[0]
    if first in LOCALES:
        base = rel.split("/", 1)[1]
        candidates = [(DEFAULT, base)] + [(code, f"{code}/{base}") for code in active if code != DEFAULT]
    else:
        candidates = [(DEFAULT, rel)] + [(code, f"{code}/{rel}") for code in active if code != DEFAULT]
    out = []
    for code, path in candidates:
        if not (ROOT / path).exists():
            continue
        if code != DEFAULT and path not in policy.approved_pages(code):
            continue  # stubs (noindex fallback pages) are not language variants
        out.append((code, path))
    return out


def main():
    pages = [p for p in publish_set() if p.endswith(".html")]
    errors = defaultdict(list)
    for rel in sorted(pages):
        path = ROOT / rel
        try:
            doc = LH.parse(str(path)).getroot()
        except Exception as exc:
            errors["parse"].append((rel, str(exc)))
            continue
        root = doc
        lang = root.get("lang")
        direction = root.get("dir")
        first = rel.split("/")[0]
        expected = first if first in LOCALES else DEFAULT
        is_localized = first in LOCALES

        if lang != expected and not (
            not is_localized and lang == "en" and len(ARABIC.findall(visible_text(doc))) / max(1, len(visible_text(doc))) < 0.05
        ):
            errors["lang"].append((rel, lang, expected))

        expected_dir = policy.locale_dir_attr(expected)
        if direction and direction != expected_dir:
            errors["dir"].append((rel, direction, expected_dir))

        if not noindex(doc):
            canonical = doc.xpath('//link[@rel="canonical"]/@href')
            if not canonical:
                errors["canonical"].append(rel)
            elif path_from_url(canonical[0]) != rel:
                errors["canonical_target"].append((rel, canonical[0]))

        links = hreflang_map(doc)
        existing = variants_for(rel)
        other = [(code, path) for code, path in existing if code != DEFAULT]
        required = {}
        if other:
            required = dict(existing)
            required["x-default"] = required.get(DEFAULT, rel)
        missing = {code: target for code, target in required.items() if code not in links or links[code] != target}
        if missing:
            errors["hreflang_missing"].append((rel, missing))
        for code, target in links.items():
            if code == "x-default":
                continue
            if target not in pages:
                errors["hreflang_target"].append((rel, code, target))
                continue
            target_doc = LH.parse(str(ROOT / target)).getroot()
            back = hreflang_map(target_doc)
            # Arabic pages are served from root "/": rel may be "ar/demo.html"
            # while the target page's hreflang href points to "demo.html" (root).
            rel_variants = {rel}
            if rel.startswith("ar/"):
                rel_variants.add(rel[len("ar/"):])
            if not any(r in back.values() for r in rel_variants):
                errors["hreflang_reciprocity"].append((rel, code, target))

        text = visible_text(doc)
        arabic = len(ARABIC.findall(text))
        ratio = arabic / max(1, len(text))
        if expected in {"ar", "ckb"} and len(text) > 250 and ratio < 0.05:
            errors["arabic_content"].append((rel, len(text), arabic, round(ratio, 3)))
        if expected not in {"ar", "ckb"} and ratio > 0.25:
            errors["arabic_on_nonar"].append((rel, arabic, round(ratio, 3)))

    print(f"published HTML pages: {len(pages)}")
    total = 0
    for label in sorted(errors):
        print(f"{label}: {len(errors[label])}")
        for item in errors[label][:20]:
            print("  ", item)
        total += len(errors[label])
    if total:
        print(f"\nAUDIT FAILED: {total} issue(s)")
        return 1
    print("\nAUDIT PASSED: language wiring and visible language are consistent")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())