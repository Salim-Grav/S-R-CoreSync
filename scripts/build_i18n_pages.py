#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
build_i18n_pages.py — مولّد الصفحات المترجمة الوحيد والحتمي.

المبدأ:
  * العربية هي اللغة المصدر: صفحاتها في جذر الموقع ولا يعيد المولّد كتابتها.
  * كل لغة نشطة (غير hidden في i18n/site.config.json) تنشر فقط الصفحات
    المعتمدة في i18n/published-pages.json:
        - "template": تُبنى من templates/<page>.html + i18n/templates/<page>.<lang>.json
        - "static":   نسخة مترجمة/معتمدة محفوظة كما هي في <lang>/<page>.html
  * أي صفحة أخرى من صفحات الجذر تُستبدل بصفحة "غير متاحة بعد" مترجمة،
    noindex، حتى لا تظهر نسخة عربية داخل لغة لاتينية ولا توجد روابط مكسورة.
  * بلا --write: يتحقق فقط أن الملفات على القرص تطابق مخرجات المولّد (بوابة CI).

الاستخدام:
  python scripts/build_i18n_pages.py --all --langs ar,en,nl,de,tr --write
  python scripts/build_i18n_pages.py --all --langs ar,en,nl,de,tr
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
ROOT = SCRIPTS_DIR.parent
sys.path.insert(0, str(SCRIPTS_DIR))

import i18n_policy as policy  # noqa: E402

TEMPLATES_DIR = ROOT / "templates"
LOCALES_DIR = ROOT / "i18n" / "templates"

ASSET_PREFIXES = (
    "assets/", "css/", "js/", "downloads/", "images/", "fonts/",
    "manifest.json", "sw.js", "robots.txt",
)

ATTR_RE = re.compile(
    r'(?P<attr>\b(?:href|src|poster|data-src|srcset|action)\s*=\s*)(?P<q>["\'])(?P<url>[^"\']*)(?P=q)',
    re.I,
)
HREFLANG_RE = re.compile(
    r'[ \t]*<link\b[^>]*\brel=["\']alternate["\'][^>]*\bhreflang=["\'][^"\']+["\'][^>]*>[ \t]*\r?\n?',
    re.I,
)
HREFLANG_REV_RE = re.compile(
    r'[ \t]*<link\b[^>]*\bhreflang=["\'][^"\']+["\'][^>]*\brel=["\']alternate["\'][^>]*>[ \t]*\r?\n?',
    re.I,
)
CANONICAL_RE = re.compile(
    r'(<link\b[^>]*\brel=["\']canonical["\'][^>]*\bhref=)(["\'])[^"\']*\2',
    re.I,
)
CANONICAL_ALT_RE = re.compile(
    r'(<link\b[^>]*\bhref=)(["\'])[^"\']*\2([^>]*\brel=["\']canonical["\'])',
    re.I,
)
OG_URL_RE = re.compile(
    r'(<meta\b[^>]*\bproperty=["\']og:url["\'][^>]*\bcontent=)(["\'])[^"\']*\2',
    re.I,
)
HTML_TAG_RE = re.compile(r"<html\b[^>]*>", re.I)
SINGLE_BRACE_IDX_RE = re.compile(r"(?<!\{)\{(idx_\d+)\}(?!\})")


class BuildError(RuntimeError):
    pass


def _read(path: Path) -> str:
    with open(path, "r", encoding="utf-8", newline="") as fh:
        return fh.read()


def _write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="") as fh:
        fh.write(text)


def load_template(page: str) -> str:
    name = page if page.endswith(".html") else f"{page}.html"
    path = TEMPLATES_DIR / name
    if not path.exists():
        raise BuildError(f"القالب غير موجود: {path}")
    text = _read(path)
    # تطبيع العناصر النائبة ذات القوس الواحد {idx_xxxxx} إلى {{idx_xxxxx}}
    return SINGLE_BRACE_IDX_RE.sub(r"{{\1}}", text)


def load_catalog(name: str, lang: str) -> dict:
    stem = name[:-5] if name.endswith(".html") else name
    path = LOCALES_DIR / f"{stem}.{lang}.json"
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def approved_locales_for_page(page: str) -> list[str]:
    """Locales that have a genuine translation of this page (ar first)."""
    out = []
    for code in policy.active_locales():
        if code == "ar":
            out.append(code)
        elif (page in policy.approved_pages(code)
              or page in policy.static_pages(code)
              or (ROOT / code / page).exists()):
            out.append(code)
    return out


def _rewrite_url(value: str, lang: str) -> str:
    """Rewrite a relative URL from root-template context to locale context."""
    v = value.strip()
    if not v or v.startswith(("#", "//", "http://", "https://", "mailto:", "tel:",
                              "data:", "javascript:", "{")):
        return value
    if v.startswith("./"):
        rest = v[2:]
        if rest.startswith(ASSET_PREFIXES):
            return "../" + rest
        if re.fullmatch(r"[a-z]{2,3}/index\.html", rest):
            return "../" + rest  # language switcher link to another locale tree
        if rest.startswith("#") or rest == "":
            return "#" + rest[1:] if rest.startswith("#") else "index.html"
        return rest  # ./index.html -> index.html (same locale directory)
    if v.startswith(ASSET_PREFIXES):
        return "../" + v
    return value


def _rewrite_attr(match: re.Match, lang: str) -> str:
    attr = match.group("attr")
    quote = match.group("q")
    url = match.group("url")
    if attr.lower().startswith("srcset"):
        parts = []
        for item in url.split(","):
            chunk = item.strip()
            if not chunk:
                continue
            bits = chunk.split(" ", 1)
            rewritten = _rewrite_url(bits[0], lang)
            parts.append(rewritten + (" " + bits[1] if len(bits) > 1 else ""))
        new = ", ".join(parts)
    else:
        new = _rewrite_url(url, lang)
    return f"{attr}{quote}{new}{quote}"


def _rewrite_urls(html: str, lang: str) -> str:
    return ATTR_RE.sub(lambda m: _rewrite_attr(m, lang), html)


def _filter_hidden_locale_links(html: str) -> str:
    """Drop <a hreflang="xx"> switcher links for locales that are not published."""
    active = set(policy.active_locales())

    def drop(match: re.Match) -> str:
        code = match.group("code")
        return match.group(0) if code in active else ""

    pattern = re.compile(
        r'<a\b[^>]*\bhreflang=["\'](?P<code>[a-z]{2,3})["\'][^>]*>.*?</a>[ \t]*\r?\n?',
        re.I | re.S,
    )
    return pattern.sub(drop, html)



def _hreflang_block(page: str) -> str:
    site = policy.site_url()
    lines = []
    for code in approved_locales_for_page(page):
        lines.append(
            f'    <link rel="alternate" hreflang="{code}" href="{policy.page_url(code, page)}">'
        )
    default = policy.load_config().get("xDefault", policy.load_config().get("default", "ar"))
    lines.append(
        f'    <link rel="alternate" hreflang="x-default" href="{policy.page_url(default, page)}">'
    )
    return "\n".join(lines) + "\n"


def normalize_head(html: str, page: str, lang: str) -> str:
    canonical = policy.page_url(lang, page)
    # 1. lang/dir on <html>
    def fix_html_tag(m: re.Match) -> str:
        tag = m.group(0)
        if re.search(r'\blang=["\']', tag, re.I):
            tag = re.sub(r'\blang=["\'][^"\']*["\']', f'lang="{lang}"', tag, count=1, flags=re.I)
        else:
            tag = tag[:-1] + f' lang="{lang}">'
        want_dir = policy.locale_dir_attr(lang)
        if re.search(r'\bdir=["\']', tag, re.I):
            tag = re.sub(r'\bdir=["\'][^"\']*["\']', f'dir="{want_dir}"', tag, count=1, flags=re.I)
        else:
            tag = tag[:-1] + f' dir="{want_dir}">'
        return tag
    html = HTML_TAG_RE.sub(fix_html_tag, html, count=1)

    # 2. canonical
    if CANONICAL_RE.search(html):
        html = CANONICAL_RE.sub(lambda m: f'{m.group(1)}"{canonical}"', html, count=1)
    elif CANONICAL_ALT_RE.search(html):
        html = CANONICAL_ALT_RE.sub(lambda m: f'{m.group(1)}"{canonical}"{m.group(3)}', html, count=1)
    else:
        html = html.replace("</head>", f'    <link rel="canonical" href="{canonical}">\n</head>', 1)

    # 3. og:url
    if OG_URL_RE.search(html):
        html = OG_URL_RE.sub(lambda m: f'{m.group(1)}"{canonical}"', html, count=1)

    # 4. hreflang set
    html = HREFLANG_RE.sub("", html)
    html = HREFLANG_REV_RE.sub("", html)
    block = _hreflang_block(page)
    if "</head>" in html:
        html = html.replace("</head>", block + "</head>", 1)
    else:
        raise BuildError(f"لا يوجد </head> في {page}")
    return html


def render_template_page(page: str, lang: str) -> str:
    template = load_template(page)
    catalog = load_catalog(page, lang)
    if not catalog:
        raise BuildError(f"لا توجد ترجمة للصفحة '{page}' باللغة '{lang}'")

    missing = []
    for key in set(re.findall(r"\{\{([A-Za-z0-9_]+)\}\}", template)):
        if key in ("lang", "dir", "siteUrl"):
            continue
        if key not in catalog or not str(catalog[key]).strip():
            missing.append(key)
    if missing:
        raise BuildError(f"{page}.{lang}: مفاتيح ناقصة/فارغة: {', '.join(sorted(missing)[:10])}")

    self_valued = [k for k, v in catalog.items() if isinstance(v, str) and k == v]
    if self_valued:
        raise BuildError(f"{page}.{lang}: قيم تساوي المفاتيح (ترجمة ناقصة): {', '.join(self_valued[:5])}")

    text_ar = []
    for k, v in catalog.items():
        if isinstance(v, str) and policy.has_arabic_outside_native_labels(v):
            text_ar.append(k)
    if text_ar:
        raise BuildError(f"{page}.{lang}: قيم عربية غير مترجمة: {', '.join(text_ar[:8])}")

    html = template
    html = html.replace("{{lang}}", lang).replace("{{dir}}", policy.locale_dir_attr(lang))
    html = html.replace("{{siteUrl}}", policy.site_url())
    for key, value in catalog.items():
        if isinstance(value, str):
            html = html.replace("{{" + key + "}}", value)

    leftovers = policy.placeholder_leftovers(html)
    if leftovers:
        raise BuildError(f"{page}.{lang}: عناصر نائبة متبقية: {leftovers[:8]}")

    if lang != "ar":
        html = _rewrite_urls(html, lang)
        html = _filter_hidden_locale_links(html)
        html = normalize_head(html, page, lang)

    leaked = policy.has_arabic_outside_native_labels(
        re.sub(r"<(script|style)\b[^>]*>.*?</\1>", " ", html, flags=re.S | re.I)
    )
    if leaked:
        raise BuildError(f"{page}.{lang}: نص عربي متسرب بعد البناء: {leaked[:5]}")

    return html


def render_stub_page(page: str, lang: str) -> str:
    template = load_template("_unavailable")
    catalog = load_catalog("_unavailable", lang)
    if not catalog:
        raise BuildError(f"لا توجد ترجمة لصفحة البديل باللغة '{lang}'")
    html = template
    html = html.replace("{{lang}}", lang).replace("{{dir}}", policy.locale_dir_attr(lang))
    html = html.replace("{{page}}", page)
    html = html.replace("{{canonical_url}}", policy.page_url(lang, page))
    depth = page.count("/") + 1
    site_root = "../" * depth
    locale_root = "./" if depth == 1 else "../" * (depth - 1)
    html = html.replace('href="../assets/', 'href="' + site_root + 'assets/')
    html = html.replace('src="../assets/', 'src="' + site_root + 'assets/')
    html = html.replace('href="../css/', 'href="' + site_root + 'css/')
    html = html.replace('href="./index.html"', 'href="' + locale_root + 'index.html"')
    html = html.replace('href="../' + page + '"', 'href="' + site_root + page + '"')
    for key, value in catalog.items():
        html = html.replace("{{" + key + "}}", value)
    # 4. hreflang set (match normalize_head behavior for reciprocity)
    hreflang_block = _hreflang_block(page)
    if "</head>" in html:
        html = html.replace("</head>", hreflang_block + "</head>", 1)
    leftovers = policy.placeholder_leftovers(html)
    if leftovers:
        raise BuildError(f"_unavailable.{lang}: عناصر نائبة متبقية: {leftovers[:8]}")
    return html


def validate_static_page(page: str, lang: str) -> list[str]:
    path = ROOT / lang / page
    if not path.exists():
        return [f"الصفحة المعتمدة مفقودة: {lang}/{page}"]
    html = _read(path)
    faults = []
    leftovers = policy.placeholder_leftovers(html)
    if leftovers:
        faults.append(f"عناصر نائبة: {leftovers[:5]}")
    stripped = re.sub(r"<!--.*?-->", " ",
                      re.sub(r"<(script|style)\b[^>]*>.*?</\1>", " ", html, flags=re.S | re.I),
                      flags=re.S)
    leaked = policy.has_arabic_outside_native_labels(stripped)
    if leaked:
        faults.append(f"نص عربي: {leaked[:5]}")
    return faults


def expected_outputs(lang: str) -> dict[str, str]:
    """Map page -> expected file content for a non-default locale."""
    out = {}
    pages = policy.root_publishable_pages()
    approved = policy.approved_pages(lang)
    static = policy.static_pages(lang)
    template = policy.template_pages(lang)
    extra = policy.extra_pages(lang)
    for page in pages:
        if page in static:
            continue  # existing file is the source; validated separately
        if page in extra:
            continue  # genuine translation living in a locale sub-folder
        if "/" in page:
            continue  # nested content pages are only published where translated
        if page in template:
            out[page] = render_template_page(page, lang)
        else:
            out[page] = render_stub_page(page, lang)
    return out


def build_lang(lang: str, write: bool) -> list[str]:
    problems = []
    if lang == "ar":
        print("ℹ️  ar: الجذر العربي هو المصدر؛ لا يُعاد توليده إلى ar/.")
        return problems
    if lang not in policy.active_locales():
        print(f"⚠️  لغة غير نشطة/مخفية: {lang} (تجاوز)")
        return problems

    for page in sorted(policy.static_pages(lang) | policy.extra_pages(lang)):
        problems.extend(f"{lang}/{page}: {f}" for f in validate_static_page(page, lang))

    expected = expected_outputs(lang)
    changed = 0
    for page, content in expected.items():
        target = ROOT / lang / page
        current = _read(target) if target.exists() else None
        if current != content:
            changed += 1
            if write:
                _write(target, content)
            else:
                problems.append(f"{lang}/{page}: المحتوى على القرص لا يطابق المولّد")
    mode = "كُتبت" if write else "فحص"
    print(f"{'🛠️' if write else '✅'} {lang}: {len(policy.approved_pages(lang))} صفحة معتمدة، "
          f"{len(expected)} صفحة مولّدة/بديلة، {changed} {'محدّثة' if write else 'مختلفة'} ({mode})")
    return problems


def main() -> int:
    ap = argparse.ArgumentParser(description="توليد الصفحات متعددة اللغات من قوالب واحدة")
    ap.add_argument("--page", help="اسم الصفحة (مثال: offline)")
    ap.add_argument("--lang", help="اللغة (مثال: en)")
    ap.add_argument("--all", action="store_true", help="جميع الصفحات المنشورة")
    ap.add_argument("--langs", default=",".join(policy.active_locales()), help="قائمة اللغات")
    ap.add_argument("--write", action="store_true", help="كتابة الملفات (بدونها: وضع الفحص)")
    a = ap.parse_args()

    write = a.write
    langs = [l.strip() for l in a.langs.split(",") if l.strip()]
    problems = []
    try:
        if a.page:
            if not a.lang:
                print("الرجاء تحديد --lang مع --page")
                return 2
            if a.lang not in policy.active_locales():
                print(f"⚠️  لغة غير نشطة: {a.lang}")
                return 2
            if a.lang == "ar":
                print("ℹ️  ar: الصفحات العربية في جذر الموقع.")
                return 0
            if a.page in policy.static_pages(a.lang):
                problems.extend(f"{a.lang}/{a.page}: {f}" for f in validate_static_page(a.page, a.lang))
            else:
                content = (render_template_page(a.page, a.lang)
                           if a.page in policy.template_pages(a.lang)
                           else render_stub_page(a.page, a.lang))
                target = ROOT / a.lang / a.page
                if write:
                    _write(target, content)
                elif not target.exists() or _read(target) != content:
                    problems.append(f"{a.lang}/{a.page}: المحتوى على القرص لا يطابق المولّد")
        elif a.all or a.langs:
            for lang in langs:
                problems.extend(build_lang(lang, write))
        else:
            ap.print_help()
            return 2
    except BuildError as exc:
        print(f"❌ خطأ في البناء: {exc}", file=sys.stderr)
        return 1

    if problems:
        for p in problems[:60]:
            print("❌ " + p, file=sys.stderr)
        if len(problems) > 60:
            print(f"... و{len(problems) - 60} مشكلة أخرى", file=sys.stderr)
        return 1
    if not write:
        print("✅ كل الصفحات المنشورة تطابق مخرجات القالب/البديل.")
    else:
        print("💡 أعد التشغيل بدون --write للتحقق.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
