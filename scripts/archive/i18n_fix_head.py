#!/usr/bin/env python3
"""Add/repair canonical + hreflang for localized pages, based on pages that exist.

Dry-run by default; pass --write to apply.
"""
import argparse
import json
import re
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "i18n/site.config.json").read_text(encoding="utf-8"))
LOCALES = CFG["locales"]
DEFAULT = CFG["default"]
SITE = CFG["siteUrl"].rstrip("/")


def locale_of(page: Path) -> str | None:
    rel = page.relative_to(ROOT).as_posix()
    if rel == "index.html":
        return DEFAULT
    first = rel.split("/")[0]
    return first if first in LOCALES else None


def rel_for(page: Path, code: str) -> str:
    if code == DEFAULT:
        return page.relative_to(ROOT).as_posix()
    return page.relative_to(ROOT / code).as_posix()


def page_for(code: str, rel: str) -> Path:
    return ROOT / rel if code == DEFAULT else ROOT / code / rel


def url_for(code: str, rel: str) -> str:
    if Path(rel).name == "index.html":
        return f"{SITE}/" if code == DEFAULT else f"{SITE}/{code}/"
    return f"{SITE}/{rel}" if code == DEFAULT else f"{SITE}/{code}/{rel}"


def links_for(page: Path) -> str:
    code = locale_of(page)
    if code is None:
        return ""
    rel = rel_for(page, code)
    rel = rel_for(page, code)
    variants = [(c, url_for(c, rel)) for c in LOCALES if page_for(c, rel).exists()]
    # make sure the current locale is present even if the file lookup was odd
    if not any(c == code for c, _ in variants):
        variants.append((code, url_for(code, rel)))

    tags = [f'<link rel="canonical" href="{url_for(code, rel)}">']
    for c, url in variants:
        tags.append(f'<link rel="alternate" hreflang="{c}" href="{url}">')
    tags.append(f'<link rel="alternate" hreflang="x-default" href="{url_for(DEFAULT, rel)}">')
    return "\n    ".join(tags)


def _path(url: str) -> str:
    return urlparse(url).path or "/"


def _canonical(text: str) -> str | None:
    m = re.search(r'<link\b[^>]*\brel="canonical"[^>]*>', text, re.I)
    if not m:
        return None
    h = re.search(r'\bhref="([^"]*)"', m.group(0), re.I)
    if not h:
        return None
    return h.group(1)


def _hreflangs(text: str) -> dict[str, str]:
    out = {}
    for m in re.finditer(r'<link\b[^>]*>', text, re.I):
        tag = m.group(0)
        if "hreflang=" not in tag:
            continue
        lang = re.search(r'\bhreflang="([^"]*)"', tag, re.I).group(1)
        href = re.search(r'\bhref="([^"]*)"', tag, re.I).group(1)
        out[lang] = href
    return out


def complete(page: Path, text: str) -> bool:
    code = locale_of(page)
    if code is None:
        return False
    rel = rel_for(page, code)
    variants = [(c, url_for(c, rel)) for c in LOCALES if page_for(c, rel).exists()]
    desired = {c: url for c, url in variants}
    desired["x-default"] = url_for(DEFAULT, rel)

    canon = _canonical(text)
    if not canon or _path(canon) != _path(url_for(code, rel)):
        return False
    hl = _hreflangs(text)
    return all(k in hl and _path(hl[k]) == _path(u) for k, u in desired.items())


def apply(page: Path) -> str | None:
    block = links_for(page)
    if not block:
        return None
    text = page.read_text(encoding="utf-8", newline="")
    if complete(page, text):
        return None
    text = re.sub(r'\s*<link\b[^>]*\bhreflang="[^"]*"[^>]*>', '', text, flags=re.I)
    text = re.sub(r'\s*<link\b[^>]*\brel="canonical"[^>]*>', '', text, flags=re.I)
    m = re.search(r'</head>', text, flags=re.I)
    if not m:
        return None
    return text[:m.start()] + "\n    " + block + "\n" + text[m.start():]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    args = ap.parse_args()

    changed = 0
    for path in sorted(ROOT.rglob("*.html")):
        if any(x in path.parts for x in {"_site", "partials", "node_modules", "build", "dist", "downloads", "chrome_profile", "out", "assets", "css", "js", "bg", "modules", "templates", "src", "web", "workers", "sdk", "deploy", ".venv", ".git"}):
            continue
        if locale_of(path) is None:
            continue
        new = apply(path)
        if new is None or new == path.read_text(encoding="utf-8", newline=""):
            continue
        changed += 1
        print(("WOULD UPDATE " if not args.write else "UPDATED ") + path.relative_to(ROOT).as_posix())
        if args.write:
            path.write_text(new, encoding="utf-8", newline="")

    print(f"\n{changed} page(s) {'need update' if not args.write else 'updated'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())