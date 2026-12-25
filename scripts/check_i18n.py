#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
check_i18n.py — بوابة الجودة الموحدة للغات المنشورة.

تتحقق من:
  1. تطابق i18n/site.config.json مع i18n/published-pages.json.
  2. كل صفحة منشورة في اللغات النشطة غير العربية:
       - لا عناصر نائبة خام ({{...}} أو {idx_...} أو idx_00000).
       - لا نص عربي خارج أسماء اللغات الأصلية المسموحة.
       - lang/dir/canonical صحيحة.
       - الصفحات غير المعتمدة (البديلة) تحمل noindex.
  3. مجموعة النشر لا تحتوي templates/ أو i18n/ أو ar/ ولا أي لغة مخفية.
  4. catalogs المستخدمة للقوالب كاملة، بلا قيم تساوي المفتاح أو قيم عربية.

الاستخدام: python scripts/check_i18n.py
"""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
ROOT = SCRIPTS_DIR.parent
sys.path.insert(0, str(SCRIPTS_DIR))

import i18n_policy as policy  # noqa: E402
import publish_set  # noqa: E402

ARABIC_RE = re.compile(r"[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]")
HTML_TAG_RE = re.compile(r"<html\b[^>]*>", re.I)
NOINDEX_RE = re.compile(r'<meta\b[^>]*name=["\']robots["\'][^>]*content=["\'][^"\']*noindex', re.I)


def visible_text(html: str) -> str:
    body = re.sub(r"<!--.*?-->", " ", html, flags=re.S)
    body = re.sub(r"<(script|style)\b[^>]*>.*?</\1>", " ", body, flags=re.S | re.I)
    body = re.sub(r"<[^>]+>", " ", body)
    return body


def check_page(locale: str, page: str, approved: bool, faults: list[str]) -> None:
    rel = f"{locale}/{page}"
    path = ROOT / locale / page
    if not path.exists():
        faults.append(f"{rel}: missing file")
        return
    html = path.read_text(encoding="utf-8", errors="replace")

    leftovers = policy.placeholder_leftovers(html)
    if leftovers:
        faults.append(f"{rel}: raw placeholders {leftovers[:5]}")

    leaked = policy.has_arabic_outside_native_labels(
        re.sub(r"<!--.*?-->", " ", re.sub(
            r"<(script|style)\b[^>]*>.*?</\1>", " ", html, flags=re.S | re.I), flags=re.S)
    )
    if leaked:
        faults.append(f"{rel}: Arabic text on non-Arabic page {leaked[:5]}")

    m = HTML_TAG_RE.search(html)
    tag = m.group(0) if m else ""
    lm = re.search(r'\blang=["\']([^"\']+)["\']', tag, re.I)
    if not lm or lm.group(1).lower() != locale:
        faults.append(f"{rel}: html lang is {lm.group(1) if lm else None}, expected {locale}")
    dm = re.search(r'\bdir=["\']([^"\']+)["\']', tag, re.I)
    want_dir = policy.locale_dir_attr(locale)
    if not dm or dm.group(1).lower() != want_dir:
        faults.append(f"{rel}: html dir is {dm.group(1) if dm else None}, expected {want_dir}")

    canonical = policy.page_url(locale, page)
    canons = re.findall(r'<link\b[^>]*rel=["\']canonical["\'][^>]*href=["\']([^"\']+)["\']', html, re.I)
    if len(canons) != 1:
        faults.append(f"{rel}: {len(canons)} canonical link(s), expected 1")
    elif canons[0].rstrip("/") != canonical.rstrip("/"):
        faults.append(f"{rel}: canonical {canons[0]} != {canonical}")

    if not approved and not NOINDEX_RE.search(html):
        faults.append(f"{rel}: fallback stub must be noindex")


def check_catalog(page: str, locale: str, faults: list[str]) -> None:
    cat_path = ROOT / "i18n" / "templates" / f"{page[:-5] if page.endswith('.html') else page}.{locale}.json"
    if not cat_path.exists():
        faults.append(f"catalog missing: {cat_path.relative_to(ROOT)}")
        return
    try:
        catalog = json.loads(cat_path.read_text(encoding="utf-8"))
    except Exception as exc:
        faults.append(f"catalog invalid JSON: {cat_path.name}: {exc}")
        return
    self_valued = [k for k, v in catalog.items() if isinstance(v, str) and k == v]
    if self_valued:
        faults.append(f"{cat_path.name}: self-valued keys {self_valued[:5]}")
    ar_vals = [k for k, v in catalog.items()
               if isinstance(v, str) and policy.has_arabic_outside_native_labels(v)]
    if ar_vals:
        faults.append(f"{cat_path.name}: Arabic values {ar_vals[:5]}")


def main() -> int:
    faults: list[str] = []
    active = policy.active_locales()
    locales_cfg = policy.locales()
    manifest = policy.load_manifest().get("locales", {})

    if not active:
        faults.append("no active locales in i18n/site.config.json")
    for code in active:
        if code != "ar" and code not in manifest:
            faults.append(f"active locale {code} missing from i18n/published-pages.json")
    for code in manifest:
        if code not in active:
            faults.append(f"manifest lists non-active locale {code}")

    # Check every active locale page (approved or stub)
    checked = 0
    for locale in active:
        if locale == "ar":
            continue
        approved = policy.approved_pages(locale)
        for page in sorted(approved | set(policy.root_publishable_pages())):
            if "/" in page and page not in approved:
                continue  # nested content pages ship only where genuinely translated
            check_page(locale, page, page in approved, faults)
            checked += 1
        for page in sorted(policy.template_pages(locale)):
            check_catalog(page, locale, faults)

    # Root Arabic pages must never contain unresolved template tokens.
    for page in policy.root_publishable_pages():
        root_html = (ROOT / page).read_text(encoding="utf-8", errors="replace")
        leftovers = policy.placeholder_leftovers(root_html)
        if leftovers:
            faults.append(f"{page}: raw placeholders {leftovers[:5]}")

    # index hreflang/canonical/lang/dir
    for locale in active:
        idx = ROOT / ("index.html" if locale == "ar" else f"{locale}/index.html")
        if not idx.exists():
            faults.append(f"index missing: {idx.relative_to(ROOT)}")
            continue
        html = idx.read_text(encoding="utf-8", errors="replace")
        codes = set(re.findall(r'<link\b[^>]*hreflang=["\']([a-z]{2,3})["\']', html, re.I))
        expect = set(active)
        if codes != expect:
            faults.append(f"{idx.relative_to(ROOT)}: hreflang set {sorted(codes)} != {sorted(expect)}")

    # Publish set must not leak internal or hidden material
    files = publish_set.publish_set()
    for rel in files:
        top = rel.split("/")[0]
        if top in ("templates", "i18n", "ar"):
            faults.append(f"publish set leaks {rel}")
        if "/" not in rel:
            continue
        if top in locales_cfg and top not in active:
            faults.append(f"publish set contains hidden locale page {rel}")
        if top in active and top != "ar" and rel.endswith(".html"):
            page = rel.split("/", 1)[1]
            if (page not in policy.root_publishable_pages()
                    and page not in policy.approved_pages(top)):
                faults.append(f"publish set contains unpublished page {rel}")

    print("=" * 74)
    print("i18n publish gate — active locales: %s" % ", ".join(active))
    print("Checked %d localized page(s), publish set %d file(s)." % (checked, len(files)))
    print("=" * 74)
    if faults:
        for f in faults[:80]:
            print("FAIL  " + f)
        if len(faults) > 80:
            print("... and %d more" % (len(faults) - 80))
        print("FAILED: %d i18n fault(s)." % len(faults))
        return 1
    print("PASSED: every published localized page is clean, indexed correctly, and no internal material ships.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
