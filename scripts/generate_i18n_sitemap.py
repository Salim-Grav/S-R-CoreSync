#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
generate_i18n_sitemap.py — يولّد sitemap.xml من نفس سياسة النشر.

لا يُدرج إلا الصفحات المنشورة فعلاً في اللغات النشطة، ولا يضع روابط
hreflang إلا للغات التي تملك ترجمة حقيقية معتمدة لنفس الصفحة (وليس
صفحات البديل noindex). اللغات المخفية لا تظهر إطلاقاً.

الاستخدام:
  python scripts/generate_i18n_sitemap.py            # كتابة sitemap.xml
  python scripts/generate_i18n_sitemap.py --check    # التحقق فقط
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
ROOT = SCRIPTS_DIR.parent
sys.path.insert(0, str(SCRIPTS_DIR))

import i18n_policy as policy  # noqa: E402

SITEMAP_PATH = ROOT / "sitemap.xml"
NOINDEX_RE = re.compile(r'<meta[^>]+name=["\']robots["\'][^>]+noindex', re.I)


DEFAULT_LASTMOD = "2026-12-25"


def _lastmod() -> str:
    """Deterministic lastmod from the site config.

    It must NOT depend on git commit dates (they change on every commit, so
    --check would fail right after a commit) nor on today's date (it would
    fail the next day). The value lives in i18n/site.config.json and is bumped
    when published content changes.
    """
    configured = str(policy.load_config().get("lastmod", "")).strip()
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", configured):
        return configured
    return DEFAULT_LASTMOD


def _is_indexable(path: Path) -> bool:
    if not path.exists():
        return False
    text = path.read_text(encoding="utf-8", errors="ignore")
    return not NOINDEX_RE.search(text[:20000])


def _genuine_locales(page: str) -> list[str]:
    out = ["ar"]
    for code in policy.active_locales():
        if code == "ar":
            continue
        if page in policy.approved_pages(code):
            out.append(code)
    return out


def build_sitemap() -> str:
    base = policy.site_url()
    lastmod = _lastmod()
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
        '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ]

    entries = []

    # Root pages (Arabic source) + genuine translations per active locale.
    for page in policy.root_publishable_pages():
        if not _is_indexable(ROOT / page):
            continue
        locales = _genuine_locales(page)
        if "ar" not in locales:
            continue
        entries.append((page, locales, "1.0" if page == "index.html" else "0.75",
                        "weekly" if page == "index.html" else "monthly"))

    # Locale sub-folder articles (e.g. en/insights/*.html) paired with the
    # Arabic article at the same relative path in the root.
    for locale in policy.active_locales():
        if locale == "ar":
            continue
        for extra in sorted(policy.extra_pages(locale)):
            if not _is_indexable(ROOT / locale / extra):
                continue
            if not (ROOT / extra).exists():
                continue
            if not _is_indexable(ROOT / extra):
                continue
            locales = ["ar", locale]
            entries.append((extra, locales, "0.70", "monthly"))

    seen = set()
    for page, locales, priority, freq in entries:
        urls = {}
        for code in locales:
            url = policy.page_url(code, page)
            path = url.replace(base, "")
            if path in seen:
                continue
            seen.add(path)
            urls[code] = url
        for code, url in urls.items():
            lines.append("  <url>")
            lines.append(f"    <loc>{url}</loc>")
            lines.append(f"    <lastmod>{lastmod}</lastmod>")
            lines.append(f"    <changefreq>{freq}</changefreq>")
            lines.append(f"    <priority>{priority}</priority>")
            for alt_code, alt_url in urls.items():
                lines.append(
                    f'    <xhtml:link rel="alternate" hreflang="{alt_code}" href="{alt_url}"/>'
                )
            lines.append(
                f'    <xhtml:link rel="alternate" hreflang="x-default" href="{urls["ar"]}"/>'
            )
            lines.append("  </url>")
    lines.append("</urlset>")
    return "\n".join(lines) + "\n"


def main() -> int:
    content = build_sitemap()
    current = SITEMAP_PATH.read_text(encoding="utf-8") if SITEMAP_PATH.exists() else ""
    if "--check" in sys.argv:
        if current != content:
            print("sitemap.xml is out of date; run scripts/generate_i18n_sitemap.py")
            return 1
        print("sitemap.xml is up to date.")
        return 0
    SITEMAP_PATH.write_text(content, encoding="utf-8", newline="\n")
    count = content.count("<loc>")
    print(f"Wrote {SITEMAP_PATH.name}: {count} URL(s) across active locales.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
