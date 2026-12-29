#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
i18n_policy.py — المصدر الوحيد للحقيقة لسياسة اللغات والصفحات المنشورة.

يقرأ:
  * i18n/site.config.json      (اللغات النشطة/المخفية، اتجاه النص، الموقع)
  * i18n/published-pages.json  (الصفحات المعتمدة لكل لغة)

وتستخدمه سكربتات البناء والفحص والنشر، حتى لا يوجد ثلاث قوائم متضاربة
للغة أو للصفحات المنشورة.
"""

from __future__ import annotations

import json
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT / "i18n" / "site.config.json"
MANIFEST_PATH = ROOT / "i18n" / "published-pages.json"

ARABIC_RE = re.compile(r"[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]")

# Native language labels that are legitimately written in Arabic script on any
# page (language switcher / speech-language list). They are proper names, not
# untranslated UI copy.
ALLOWED_NATIVE_LABELS = (
    "العربية",
    "جميع اللغات الـ 3 (Launchpad)",
    "کوردی",
    "سۆرانی",
    "فارسی",
    "اردو",
    "باج ٥٪",
)

FORBIDDEN_PLACEHOLDER_PATTERNS = (
    re.compile(r"\{\{"),
    re.compile(r"\{idx_\d+\}"),
    re.compile(r"\bidx_\d{5}\b"),
)


def load_config() -> dict:
    if not CONFIG_PATH.exists():
        return {}
    return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))


def load_manifest() -> dict:
    if not MANIFEST_PATH.exists():
        return {"locales": {}}
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


def locales() -> dict:
    return load_config().get("locales", {})


def active_locales() -> list[str]:
    """Locales that may be published (not hidden), default locale first."""
    conf = load_config()
    default = conf.get("default", "ar")
    codes = [
        code for code, meta in conf.get("locales", {}).items()
        if not meta.get("hidden", False)
    ]
    if default in codes:
        codes.remove(default)
        codes.insert(0, default)
    return codes


def hidden_locales() -> list[str]:
    return [
        code for code, meta in locales().items()
        if meta.get("hidden", False)
    ]


def locale_dir(locale: str) -> str:
    meta = locales().get(locale, {})
    path = meta.get("path", "/" if locale == "ar" else f"/{locale}/")
    return path.strip("/")


def locale_dir_attr(locale: str) -> str:
    meta = locales().get(locale, {})
    if "dir" in meta:
        return meta["dir"]
    return "rtl" if locale in ("ar", "fa", "ckb") else "ltr"


def site_url() -> str:
    return load_config().get("siteUrl", "https://sr-coresync.com").rstrip("/")


def page_url(locale: str, page: str) -> str:
    base = site_url()
    page = page.lstrip("/")
    if locale == "ar":
        return f"{base}/{page}" if page != "index.html" else f"{base}/"
    if page == "index.html":
        return f"{base}/{locale}/"
    return f"{base}/{locale}/{page}"


def root_publishable_pages() -> list[str]:
    """Pages published on the Arabic root site (explicit curated allowlist).

    If the manifest lists explicit pages for ar, that list is the complete
    published surface (root pages plus content sub-pages such as insights/).
    A legacy `"*"` value keeps the old behaviour of scanning every root HTML.
    """
    entry = locale_manifest("ar")
    explicit = entry.get("pages")
    if isinstance(explicit, list):
        return sorted(p for p in explicit if (ROOT / p).exists())
    import sys
    scripts_dir = str(Path(__file__).resolve().parent)
    if scripts_dir not in sys.path:
        sys.path.insert(0, scripts_dir)
    import publish_set  # noqa: WPS433 (lazy import avoids a cycle)
    pages = []
    for name in sorted(os.listdir(ROOT)):
        if not name.endswith(".html"):
            continue
        if publish_set.is_excluded(name):
            continue
        pages.append(name)
    return pages


def locale_manifest(locale: str) -> dict:
    return load_manifest().get("locales", {}).get(locale, {})


def approved_pages(locale: str) -> set[str]:
    """Pages approved for a locale (genuine translations or static snapshots)."""
    entry = locale_manifest(locale)
    if isinstance(entry.get("pages"), list):
        return set(entry["pages"]) | set(entry.get("extra", []))
    if locale == "ar":
        return set(root_publishable_pages())
    if entry.get("pages") == "*":
        return set(root_publishable_pages()) | set(entry.get("extra", []))
    return (set(entry.get("static", [])) | set(entry.get("template", []))
            | set(entry.get("extra", [])))


def extra_pages(locale: str) -> set[str]:
    """Approved pages that live in a locale sub-folder (e.g. en/insights/...)."""
    return set(locale_manifest(locale).get("extra", []))


def static_pages(locale: str) -> set[str]:
    return set(locale_manifest(locale).get("static", []))


def template_pages(locale: str) -> set[str]:
    return set(locale_manifest(locale).get("template", []))


def has_arabic_outside_native_labels(text: str) -> list[str]:
    """Return Arabic runs that are not allowed native language labels."""
    cleaned = text
    for label in sorted(ALLOWED_NATIVE_LABELS, key=len, reverse=True):
        cleaned = cleaned.replace(label, " ")
    return [m.group(0) for m in ARABIC_RE.finditer(cleaned)]


def placeholder_leftovers(html: str) -> list[str]:
    leftovers = []
    for pat in FORBIDDEN_PLACEHOLDER_PATTERNS:
        for m in pat.finditer(html):
            leftovers.append(m.group(0))
            if len(leftovers) >= 20:
                return leftovers
    return leftovers
