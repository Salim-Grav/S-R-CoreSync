#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
===============================================================================
S&R CoreSync - Language Switcher & Section Order Verification Gate
PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY
===============================================================================

CI Gate: fails the build if:

1. Any language switcher / quick-dock *element* contains Eastern Arabic numerals
   (٠-٩). Language switchers must always render standard Arabic numerals (0-9).

2. Any non-Arabic active locale (en, de, nl, tr) deviates in section order
   from the Arabic master (index.html / partials/order.txt).

    python scripts/verify_i18n_switchers.py   # run everything, exit 1 on fault
"""
import os
import re
import sys
from html.parser import HTMLParser

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import i18n_policy as policy

ACTIVE = policy.active_locales()

SKIP_DIRS = ('.git', 'node_modules', '.venv', '_site', '.zwork')

# ---------------------------------------------------------------------------
# Check 1: Eastern Arabic numerals inside language switcher / quick-dock
# ---------------------------------------------------------------------------
EASTERN_NUM_RE = re.compile(r'[٠-٩]')
SWITCHER_ATTR_RE = re.compile(r'data-sr-call\s*=\s*["\'](?:setLang|setLangPref)["\']', re.I)
SWITCHER_CLASS_RE = re.compile(
    r'(?:^|\s)(lang-switch|lang-btn|sr-dock-lang|sr-dock-lang-flag|apple-dock-flag)(?:\s|$)',
    re.I,
)

class SwitcherScanner(HTMLParser):
    """Extracts the full HTML of every switcher/dock element and checks for
    Eastern Arabic numerals *inside* it (between its open and close tags)."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []  # list of (tag, attrs_dict, start_index_in_raw)
        self.raw = ''
        self.failures = []

    def feed(self, data: str):
        self.raw = data
        super().feed(data)

    def handle_starttag(self, tag, attrs):
        attr_dict = dict(attrs)
        classes = attr_dict.get('class', '')
        is_switcher = bool(
            SWITCHER_CLASS_RE.search(classes)
            or SWITCHER_ATTR_RE.search(attr_dict.get('data-sr-call', ''))
            or attr_dict.get('id') in ('srDockLangBtn', 'srDockLangFlag')
        )
        if is_switcher:
            self.stack.append((tag, attr_dict, len(self.raw)))

    def handle_endtag(self, tag):
        if self.stack and self.stack[-1][0] == tag:
            _, _, start = self.stack.pop()
            element_html = self.raw[start:len(self.raw)]
            if EASTERN_NUM_RE.search(element_html):
                # Report a compact snippet of the offending element.
                snippet = re.sub(r'\s+', ' ', element_html)[:200]
                self.failures.append(snippet)

def check_switcher_numerals():
    """Fail if Eastern Arabic numerals appear *inside* any language switcher /
    quick-dock element on any page."""
    failures = []
    scanned = 0
    for root, dirs, files in os.walk(BASE_DIR):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for fname in files:
            if not fname.endswith(('.html', '.htm')):
                continue
            path = os.path.join(root, fname)
            try:
                with open(path, 'r', encoding='utf-8', errors='replace') as fh:
                    html = fh.read()
            except OSError:
                continue
            scanned += 1
            scanner = SwitcherScanner()
            scanner.feed(html)
            for snippet in scanner.failures:
                rel = os.path.relpath(path, BASE_DIR)
                failures.append(f'{rel}: Eastern Arabic numeral inside switcher: {snippet}')
    if failures:
        print('FAIL  language-switcher numerals: Eastern Arabic numerals found '
              'inside switcher/dock elements')
        for f in failures[:20]:
            print(f'      {f}')
        if len(failures) > 20:
            print(f'      ... and {len(failures) - 20} more')
        return False
    print(f'PASS  language-switcher numerals: {scanned} HTML pages scanned, '
          f'zero Eastern Arabic numerals inside switcher elements')
    return True


# ---------------------------------------------------------------------------
# Check 2: Section order parity against Arabic master
# ---------------------------------------------------------------------------
SECTION_ID_RE = re.compile(r'id="([^"]*section[^"]*)"', re.I)

def ordered_section_ids(html):
    """Return section IDs in document order."""
    return SECTION_ID_RE.findall(html)

def read_master_order():
    """Return the canonical section order from the Arabic master index.html."""
    ar_path = os.path.join(BASE_DIR, 'ar', 'index.html')
    if not os.path.exists(ar_path):
        ar_path = os.path.join(BASE_DIR, 'index.html')
    with open(ar_path, 'r', encoding='utf-8', errors='replace') as fh:
        return ordered_section_ids(fh.read())

def check_section_order():
    """Fail if en/de/nl/tr deviate in section order from Arabic master."""
    master = read_master_order()
    if not master:
        print('FAIL  section order: could not extract sections from Arabic master')
        return False

    failures = []
    for lang in ('en', 'de', 'nl', 'tr'):
        if lang not in ACTIVE:
            continue
        page_path = os.path.join(BASE_DIR, lang, 'index.html')
        if not os.path.exists(page_path):
            failures.append(f'{lang}/index.html: missing')
            continue
        with open(page_path, 'r', encoding='utf-8', errors='replace') as fh:
            page_ids = ordered_section_ids(fh.read())
        if page_ids != master:
            failures.append(
                f'{lang}/index.html: section order mismatch '
                f'(master={master}, page={page_ids})'
            )

    if failures:
        print('FAIL  section order: non-Arabic locale deviates from Arabic master')
        for f in failures:
            print(f'      {f}')
        return False
    print(f'PASS  section order: en/de/nl/tr match Arabic master '
          f'({len(master)} sections)')
    return True


def main():
    print('S&R CoreSync - Language Switcher & Section Order Verification')
    print('=' * 68)
    ok = True
    ok &= check_switcher_numerals()
    ok &= check_section_order()
    print('=' * 68)
    if ok:
        print('VERIFICATION PASSED')
        return 0
    print('VERIFICATION FAILED')
    return 1

if __name__ == '__main__':
    sys.exit(main())
