#!/usr/bin/env python
"""Every active locale index must agree about where each language lives.

The active locale set comes from i18n/site.config.json (locales that are not
marked hidden). Each active index page is checked for: html lang/dir, one
self-referencing canonical, and a complete reciprocal hreflang set including
x-default. Hidden locales are not published, so they must not appear.

    python scripts/check_hreflang.py           # report, exit 1 on any fault
    python scripts/check_hreflang.py --quiet   # only failures
"""
import os
import re
import sys

SCRIPTS_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPTS_DIR)

import i18n_policy as policy  # noqa: E402

ROOT = os.path.dirname(SCRIPTS_DIR)

# Locales that are written right-to-left. Kurdish (ku) is Kurmanji in Latin
# script in this project, so it is LTR; Sorani (ckb) is RTL.
RTL = {'ar', 'ckb', 'fa'}

PAGES = policy.active_locales()
EXPECTED_CODES = set(PAGES)


def path_of(lang):
    if lang == 'ar':
        return os.path.join(ROOT, 'index.html')
    return os.path.join(ROOT, lang, 'index.html')


def url_of(lang):
    return policy.page_url(lang, 'index.html')


def check_page(lang):
    path = path_of(lang)
    if not os.path.exists(path):
        return ['missing index page: %s' % path]
    html = open(path, encoding='utf-8', newline='').read()
    faults = []

    m = re.search(r'<html[^>]*\blang="([^"]*)"', html, re.I)
    if not m:
        faults.append('no lang on <html>')
    elif m.group(1).lower() != lang:
        faults.append('html lang="%s" but the page is %s' % (m.group(1), lang))

    m = re.search(r'<html[^>]*\bdir="([^"]*)"', html, re.I)
    want_dir = policy.locale_dir_attr(lang)
    if m:
        if m.group(1).lower() != want_dir:
            faults.append('dir="%s" but %s should be %s' % (m.group(1), lang, want_dir))
    else:
        faults.append('no dir on <html>')

    canons = re.findall(r'<link[^>]+rel="canonical"[^>]*href="([^"]+)"', html, re.I)
    if len(canons) != 1:
        faults.append('%d canonical links' % len(canons))
    elif canons[0].rstrip('/') != url_of(lang).rstrip('/'):
        faults.append('canonical is %s, should be %s' % (canons[0], url_of(lang)))

    pairs = re.findall(r'<link[^>]+hreflang="([^"]+)"[^>]*href="([^"]+)"', html, re.I)
    if not pairs:
        pairs = [(c, u) for u, c in re.findall(
            r'<link[^>]+href="([^"]+)"[^>]*hreflang="([^"]+)"', html, re.I)]
    codes = [c for c, _ in pairs]
    if len(codes) != len(set(codes)):
        faults.append('duplicate hreflang: %s' % sorted({c for c in codes if codes.count(c) > 1}))

    missing = EXPECTED_CODES - set(codes)
    extra = set(codes) - EXPECTED_CODES - {'x-default'}
    if missing:
        faults.append('missing hreflang: %s' % ' '.join(sorted(missing)))
    if extra:
        faults.append('unknown hreflang: %s' % ' '.join(sorted(extra)))

    for code, href in pairs:
        want = url_of('ar') if code == 'x-default' else url_of(code)
        if href.rstrip('/') != want.rstrip('/'):
            faults.append('hreflang %s -> %s, expected %s' % (code, href, want))

    return faults


def main():
    quiet = '--quiet' in sys.argv
    broken = 0
    for lang in PAGES:
        faults = check_page(lang)
        if faults:
            broken += 1
            print('%-4s %d fault(s)' % (lang, len(faults)))
            for f in faults:
                print('       - ' + f)
        elif not quiet:
            print('%-4s ok' % lang)

    print('\n%d page(s) checked, %d with faults' % (len(PAGES), broken))
    return 1 if broken else 0


if __name__ == '__main__':
    raise SystemExit(main())
