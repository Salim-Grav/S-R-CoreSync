#!/usr/bin/env python3
"""Every localized landing page must carry the shared header/hero choreography.

The root owns the behaviour; the locales have their own hero CSS but used to
ship without the script, so their header stayed in the old order and their hero
kept the old height budget. This gate fails when that behaviour is missing.
"""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
LOCALES = ROOT / "i18n" / "locales"
REQUIRED = (
    "header-row-layout",
    "header-col-brand",
    "header-col-nav",
    "header-col-actions",
    "floating-follow",
    "srPwaFloatingWidget",
    "min-height",
)
ARABIC = re.compile(r"[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]")


def pages():
    sys.path.insert(0, str(ROOT / "scripts"))
    import i18n_policy
    active = set(i18n_policy.active_locales())
    out = []
    for path in sorted(ROOT.glob("*/index.html")):
        lang = path.parent.name
        if lang not in active:
            continue  # hidden/unpublished locales are not site pages
        if lang in {"_site", "_site.next", "assets", "css", "docs", "i18n", "js", "modules", "templates", "web"}:
            continue
        if (LOCALES / (lang + ".json")).is_file():
            out.append((lang, path))
    return out


def main():
    failures = []
    count = 0
    for lang, path in pages():
        count += 1
        text = path.read_text(encoding="utf-8")
        if 'id="hv2-dom-order"' not in text:
            failures.append(f"{lang}: missing #hv2-dom-order")
            continue
        match = re.search(r'<script id="hv2-dom-order">(.+?)</script>', text, re.S | re.I)
        script = match.group(1) if match else None
        if script is None:
            # صيغة خارجية (استخراج CSP): تتبع src نسبةً إلى مجلد الصفحة
            ext = re.search(r'<script id="hv2-dom-order" src="([^"]+)"></script>', text, re.I)
            if ext:
                target = (path.parent / ext.group(1)).resolve()
                if target.is_file():
                    script = target.read_text(encoding="utf-8")
        if script is None:
            failures.append(f"{lang}: #hv2-dom-order is not a script block")
            continue
        missing = [token for token in REQUIRED if token not in script]
        if missing:
            failures.append(f"{lang}: script missing {missing}")
        if ARABIC.search(script):
            failures.append(f"{lang}: injected script contains Arabic text")
        if 'id="hv2-port"' not in text:
            failures.append(f"{lang}: missing #hv2-port hero stylesheet")
    if failures:
        print("Local hero order parity failed:")
        for failure in failures:
            print(" -", failure)
        return 1
    print(f"Local hero order parity passed: {count} pages")
    return 0


if __name__ == "__main__":
    sys.exit(main())
