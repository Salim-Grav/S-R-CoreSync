#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
crawl_live_site.py — زاحف خارجي لمراقبة الموقع الحي (https://sr-coresync.com).

يفحص النسخة المنشورة فعلياً من خارج المستودع، بعيداً عن فحوص _site المحلية:
  1. sitemap.xml الحي: قابل للقراءة، ولا يحتوي لغات مخفية أو مسارات ممنوعة.
  2. كل رابط في الخريطة: HTTP 200، HTML سليم، lang/dir مطابقان للغة،
     canonical مطابق للرابط، لا placeholders، ولا تسرّب عربي في اللغات غير العربية.
  3. الصفحات الرئيسية لكل لغة نشطة: 200 مع lang/dir صحيحين.
  4. اللغات المخفية: يجب ألا تعيد 200 (404/410 أو تحويل إلى لغة منشورة).
  5. صفحات جذر غير منشورة (بموجب i18n/published-pages.json): يجب ألا تعيد 200.

الاستخدام:
  python scripts/crawl_live_site.py
  python scripts/crawl_live_site.py --base-url=https://sr-coresync.com --json=live-crawl.json
  python scripts/crawl_live_site.py --skip-unpublished   # فحص أسرع بلا قائمة الصفحات المحذوفة
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlparse

SCRIPTS_DIR = Path(__file__).resolve().parent
ROOT = SCRIPTS_DIR.parent
sys.path.insert(0, str(SCRIPTS_DIR))

import i18n_policy as policy  # noqa: E402

UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0 Safari/537.36 S&R-CoreSync-LiveCrawler/1.0"
)
LOC_RE = re.compile(r"<loc>\s*([^<\s]+)\s*</loc>", re.I)
HTML_LANG_RE = re.compile(r"<html\b[^>]*\blang=[\"']([^\"']+)[\"']", re.I)
HTML_DIR_RE = re.compile(r"<html\b[^>]*\bdir=[\"']([^\"']+)[\"']", re.I)
CANONICAL_RE = re.compile(
    r"<link\b[^>]*\brel=[\"']canonical[\"'][^>]*\bhref=[\"']([^\"']+)[\"']", re.I
)
CANONICAL_REV_RE = re.compile(
    r"<link\b[^>]*\bhref=[\"']([^\"']+)[\"'][^>]*\brel=[\"']canonical[\"']", re.I
)
MAX_BYTES = 4 * 1024 * 1024


def fetch(url: str, timeout: int = 25) -> dict:
    """GET بترويسات متصفح. لا يرفع استثناءات؛ يعيد status/body/error."""
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": UA,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "ar,en;q=0.8",
            "Accept-Encoding": "identity",
            "Cache-Control": "no-cache",
        },
    )
    started = time.time()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = resp.read(MAX_BYTES).decode("utf-8", "ignore")
            return {
                "url": url,
                "status": resp.status,
                "final_url": resp.geturl(),
                "content_type": resp.headers.get("Content-Type", ""),
                "body": body,
                "elapsed_ms": int((time.time() - started) * 1000),
                "error": None,
            }
    except urllib.error.HTTPError as exc:
        body = ""
        try:
            body = exc.read(MAX_BYTES).decode("utf-8", "ignore")
        except Exception:
            pass
        return {
            "url": url,
            "status": exc.code,
            "final_url": exc.geturl() if hasattr(exc, "geturl") else url,
            "content_type": "",
            "body": body,
            "elapsed_ms": int((time.time() - started) * 1000),
            "error": f"HTTP {exc.code}",
        }
    except Exception as exc:  # timeout, DNS, TLS...
        return {
            "url": url,
            "status": 0,
            "final_url": url,
            "content_type": "",
            "body": "",
            "elapsed_ms": int((time.time() - started) * 1000),
            "error": str(exc),
        }


def expected_locale_for(url: str) -> str:
    """يعيد اللغة المتوقعة حسب مسار الرابط (first segment) أو None إن كانت مخفية."""
    path = urlparse(url).path.strip("/")
    first = path.split("/")[0] if path else ""
    active = policy.active_locales()
    if first in active and first != policy.load_config().get("default", "ar"):
        return first
    for code, meta in policy.locales().items():
        if meta.get("hidden") and first == code:
            return code
    return policy.load_config().get("default", "ar")


def check_page(url: str, expected_locale: str | None = None) -> dict:
    res = fetch(url)
    issues: list[str] = []
    if res["status"] != 200:
        issues.append(f"HTTP {res['status']}" + (f" ({res['error']})" if res["error"] else ""))
        return {"url": url, "status": res["status"], "issues": issues, "elapsed_ms": res["elapsed_ms"]}
    body = res["body"]
    if "<html" not in body.lower():
        issues.append("not an HTML document")
        return {"url": url, "status": res["status"], "issues": issues, "elapsed_ms": res["elapsed_ms"]}
    locale = expected_locale or expected_locale_for(url)
    meta = policy.locales().get(locale, {})
    m = HTML_LANG_RE.search(body)
    actual_lang = (m.group(1) if m else "").strip().lower()
    if actual_lang.split("-")[0] != locale:
        issues.append(f"html lang={actual_lang or 'missing'} (expected {locale})")
    md = HTML_DIR_RE.search(body)
    actual_dir = (md.group(1) if md else "").strip().lower()
    if meta.get("dir") and actual_dir != meta["dir"]:
        issues.append(f"html dir={actual_dir or 'missing'} (expected {meta['dir']})")
    cm = CANONICAL_RE.search(body) or CANONICAL_REV_RE.search(body)
    canonical = (cm.group(1) if cm else "").strip()
    if not canonical:
        issues.append("canonical link missing")
    else:
        if canonical.startswith("/"):
            canonical = policy.site_url() + canonical
        canon_cmp = canonical
        if urlparse(canonical).netloc and urlparse(canonical).netloc != urlparse(url).netloc:
            # local/staging crawl against a copy: compare paths only
            canon_cmp = urlparse(canonical).path or "/"
            target_cmp = urlparse(url).path or "/"
        else:
            target_cmp = url
        if canon_cmp.rstrip("/") != target_cmp.rstrip("/"):
            issues.append(f"canonical mismatch ({canonical})")
    leftovers = policy.placeholder_leftovers(body)
    if leftovers:
        issues.append("placeholder leftovers: " + ", ".join(leftovers[:5]))
    if locale != policy.load_config().get("default", "ar"):
        visible = re.sub(r"<!--.*?-->", " ", body, flags=re.S)
        visible = re.sub(r"<(script|style)[^>]*>.*?</>", " ", visible, flags=re.S | re.I)
        arabic = policy.has_arabic_outside_native_labels(visible)
        if arabic:
            issues.append(f"Arabic leakage on {locale}: {len(arabic)} run(s) e.g. {arabic[0][:40]}")
    return {
        "url": url,
        "status": res["status"],
        "locale": locale,
        "bytes": len(body.encode("utf-8")),
        "elapsed_ms": res["elapsed_ms"],
        "issues": issues,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="External live-site crawler for S&R CoreSync")
    ap.add_argument("--base-url", default=policy.site_url())
    ap.add_argument("--json", dest="json_out", default="")
    ap.add_argument("--workers", type=int, default=6)
    ap.add_argument("--skip-unpublished", action="store_true")
    ap.add_argument("--max-unpublished", type=int, default=15)
    args = ap.parse_args()
    base = args.base_url.rstrip("/")
    default_locale = policy.load_config().get("default", "ar")
    active = policy.active_locales()
    hidden = policy.hidden_locales()

    report: dict = {
        "baseUrl": base,
        "checkedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "sitemap": {},
        "sitemapPages": [],
        "homepages": [],
        "hiddenLocales": [],
        "unpublishedPages": [],
        "failures": [],
    }

    print("=" * 78)
    print(f" S&R CoreSync - live site crawl: {base}")
    print("=" * 78)

    # 1) sitemap.xml
    sitemap_url = f"{base}/sitemap.xml"
    sm = fetch(sitemap_url)
    sitemap_urls: list[str] = []
    sitemap_issues: list[str] = []
    if sm["status"] != 200:
        sitemap_issues.append(f"HTTP {sm['status']} ({sm['error']})")
    else:
        try:
            ET.fromstring(sm["body"])
        except ET.ParseError as exc:
            sitemap_issues.append(f"invalid XML: {exc}")
        sitemap_urls = sorted(set(LOC_RE.findall(sm["body"])))
        local_base = base != policy.site_url()
        if local_base:
            # staging/local crawl of a built copy: follow the same paths on --base-url
            sitemap_urls = sorted({base + (urlparse(u).path or "/") + (("?" + urlparse(u).query) if urlparse(u).query else "") for u in sitemap_urls})
        if not sitemap_urls:
            sitemap_issues.append("no <loc> entries")
        for u in sitemap_urls:
            loc = expected_locale_for(u)
            if loc in hidden:
                sitemap_issues.append(f"hidden locale in sitemap: {u}")
            host = urlparse(u).netloc
            if host and host != urlparse(base).netloc and not local_base:
                sitemap_issues.append(f"foreign host in sitemap: {u}")
            scheme = urlparse(u).scheme
            if scheme and scheme not in ("http", "https"):
                sitemap_issues.append(f"non-http URL in sitemap: {u}")
    report["sitemap"] = {"url": sitemap_url, "status": sm["status"], "urls": len(sitemap_urls), "issues": sitemap_issues}
    print(f"sitemap: HTTP {sm['status']} · {len(sitemap_urls)} URL(s) · {len(sitemap_issues)} issue(s)")
    for issue in sitemap_issues[:8]:
        print("  FAIL sitemap: " + issue)
    report["failures"].extend({"scope": "sitemap", "detail": i} for i in sitemap_issues)

    # 2) every sitemap URL
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        pages = list(pool.map(check_page, sitemap_urls))
    report["sitemapPages"] = pages
    bad_pages = [p for p in pages if p["issues"]]
    print(f"sitemap pages: {len(pages)} checked · {len(pages) - len(bad_pages)} clean · {len(bad_pages)} with issues")
    for p in bad_pages[:12]:
        print(f"  FAIL {p['url']} -> {'; '.join(p['issues'])[:150]}")
    for p in bad_pages[:120]:
        report["failures"].append({"scope": "sitemap-page", "url": p["url"], "detail": p["issues"]})

    # 2b) every page the manifest says must be published (30 ar + 30 en + 23 nl/de/tr)
    def url_for(locale: str, page: str) -> str:
        if locale == default_locale:
            return f"{base}/" if page == "index.html" else f"{base}/{page}"
        return f"{base}/{locale}/" if page == "index.html" else f"{base}/{locale}/{page}"

    expected_urls: set[str] = set()
    for locale in active:
        if locale == default_locale:
            pages = policy.root_publishable_pages()
        else:
            approved = set(policy.approved_pages(locale))
            stubs = [
                pg for pg in policy.root_publishable_pages()
                if pg not in policy.static_pages(locale)
                and pg not in policy.template_pages(locale)
                and pg not in policy.extra_pages(locale)
                and "/" not in pg
            ]
            pages = sorted(approved | set(stubs))
        for pg in pages:
            expected_urls.add(url_for(locale, pg))
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        expected_pages = list(pool.map(check_page, sorted(expected_urls)))
    report["expectedPages"] = expected_pages
    bad_expected = [p for p in expected_pages if p["issues"]]
    print(f"published pages (manifest): {len(expected_pages)} checked · {len(expected_pages) - len(bad_expected)} clean")
    for p in bad_expected[:12]:
        print(f"  FAIL {p['url']} -> {'; '.join(p['issues'])[:150]}")
    for p in bad_expected[:160]:
        report["failures"].append({"scope": "published-page", "url": p["url"], "detail": p["issues"]})

    # 3) active locale homepages
    home_urls = [f"{base}/" if code == default_locale else f"{base}/{code}/" for code in active]
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        homes = list(pool.map(lambda u: check_page(u, expected_locale_for(u)), home_urls))
    report["homepages"] = homes
    bad_homes = [p for p in homes if p["issues"]]
    print(f"active homepages: {len(homes)} checked · {len(homes) - len(bad_homes)} clean")
    for p in bad_homes:
        print(f"  FAIL {p['url']} -> {'; '.join(p['issues'])[:150]}")
        report["failures"].append({"scope": "homepage", "url": p["url"], "detail": p["issues"]})

    # 4) hidden locales must not be served
    def check_hidden(code: str) -> dict:
        res = fetch(f"{base}/{code}/")
        ok = (
            res["status"] in (404, 410)
            or (
                res["status"] == 200
                and res["final_url"].rstrip("/") != f"{base}/{code}"
                and expected_locale_for(res["final_url"]) in active
            )
        )
        issues = [] if ok else [f"hidden locale served with HTTP {res['status']}"]
        return {"locale": code, "url": f"{base}/{code}/", "status": res["status"], "issues": issues}

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        hid = list(pool.map(check_hidden, hidden))
    report["hiddenLocales"] = hid
    bad_hidden = [h for h in hid if h["issues"]]
    print(f"hidden locales: {len(hid)} checked · {len(hid) - len(bad_hidden)} not served")
    for h in bad_hidden[:8]:
        print(f"  FAIL {h['url']} -> {'; '.join(h['issues'])}")
    for h in bad_hidden:
        report["failures"].append({"scope": "hidden-locale", "url": h["url"], "detail": h["issues"]})

    # 5) root pages removed by the published-pages allowlist must not be served
    if not args.skip_unpublished:
        approved = set(policy.root_publishable_pages())
        candidates = []
        for path in sorted(ROOT.glob("*.html")):
            if path.name in approved:
                continue
            candidates.append(path.name)
        for sub in ("insights",):
            subdir = ROOT / sub
            if subdir.is_dir():
                for path in sorted(subdir.glob("*.html")):
                    rel = f"{sub}/{path.name}"
                    if rel not in approved:
                        candidates.append(rel)
        candidates = candidates[: args.max_unpublished]

        def check_gone(rel: str) -> dict:
            res = fetch(f"{base}/{rel}")
            ok = res["status"] in (404, 410)
            issues = [] if ok else [f"unpublished page still served with HTTP {res['status']}"]
            return {"url": f"{base}/{rel}", "status": res["status"], "issues": issues}

        with ThreadPoolExecutor(max_workers=args.workers) as pool:
            gone = list(pool.map(check_gone, candidates))
        report["unpublishedPages"] = gone
        bad_gone = [g for g in gone if g["issues"]]
        print(f"unpublished root pages: {len(gone)} checked · {len(gone) - len(bad_gone)} gone")
        for g in bad_gone[:12]:
            print(f"  FAIL {g['url']} -> {'; '.join(g['issues'])}")
        for g in bad_gone:
            report["failures"].append({"scope": "unpublished-page", "url": g["url"], "detail": g["issues"]})

    total = len(report["failures"])
    print("-" * 78)
    print(f"live crawl: {'PASSED' if total == 0 else 'FAILED'} · {total} issue(s)")
    print("=" * 78)
    if args.json_out:
        Path(args.json_out).write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"report written to {args.json_out}")
    return 0 if total == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
