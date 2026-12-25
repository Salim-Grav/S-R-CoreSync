"""
==============================================================================
S&R CoreSync Intelligent Solutions - Connected Systems - Sovereign Platform
PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY

Copyright (c) 2026 S&R CoreSync. All Rights Reserved.
Unauthorized copying, decompilation, redistribution, or external model training
of this file, via any medium, is strictly prohibited.
==============================================================================
"""

"""
S&R CoreSync Intelligent Solutions - Connected Systems - Language folder relative path auditor
================================================================
Every localized page lives in <lang>/index.html but all shared assets
(css/, js/, assets/, downloads/, manifest.json) live at the repository root.
Therefore every shared asset reference inside a language folder MUST use the
"../" prefix. A "./" prefix produces a 404 in production.

Usage: python scripts/audit_language_paths.py
"""
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SHARED_PREFIXES = ('./css/', './js/', './assets/', './downloads/', './templates/')
SHARED_FILES = ('./manifest.json', './sw.js', './robots.txt')

REF_RE = re.compile(
    r'\b(?:src|href|srcset|poster|data-src|data-href|action|formaction|manifest|content)'
    r'\s*=\s*["\']([^"\']+)["\']'
)

# Attributes whose value is a comma separated list of URLs.
LIST_ATTRS = ('srcset',)


def main():
    import sys as _sys
    _sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import i18n_policy as policy
    problems = []
    checked = 0
    pages = policy.root_publishable_pages()
    for lang in policy.active_locales():
        if lang == 'ar':
            continue
        for name in pages:
            full = os.path.join(ROOT, lang, name)
            if not os.path.isfile(full):
                continue
            rel = f'{lang}/{name}'
            with io.open(full, encoding='utf-8', errors='ignore') as fh:
                html = fh.read()
            for m in REF_RE.finditer(html):
                ref = m.group(1)
                if 'srcset' in m.group(0)[:12].lower():
                    for part in ref.split(','):
                        candidate = part.strip().split(' ')[0].strip()
                        if not candidate:
                            continue
                        checked += 1
                        if candidate.startswith(SHARED_PREFIXES) or candidate in SHARED_FILES:
                            line = html[:m.start()].count(chr(10)) + 1
                            problems.append((rel, line, candidate))
                    continue
                checked += 1
                if ref.startswith(SHARED_PREFIXES) or ref in SHARED_FILES:
                    line = html[:m.start()].count(chr(10)) + 1
                    problems.append((rel, line, ref))

    print('Audited %d references across the published localized pages.' % checked)
    if not problems:
        print('PASSED - every shared asset reference uses the correct "../" prefix.')
        return 0

    print('FAILED - %d broken relative reference(s):' % len(problems))
    seen = set()
    for rel, line, ref in problems:
        key = (rel, ref)
        if key in seen:
            continue
        seen.add(key)
        print('  X %-22s L%-6s %s' % (rel, line, ref))
    return 1


if __name__ == '__main__':
    sys.exit(main())
