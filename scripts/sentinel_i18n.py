#!/usr/bin/env python3
"""S&R CoreSync - i18n & language-map sentinel (one command, one verdict).

Runs the published-site language guards in one pass. The scope is the active
locale set from i18n/site.config.json; hidden locales are not published and
are not required to mirror the Arabic root.

    python scripts/sentinel_i18n.py            # run everything, exit 1 on any fault
    python scripts/sentinel_i18n.py --quiet    # only failures and the verdict
"""
import argparse
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

CHECKS = [
    ('HTML/CSS/JS tag balance', ['node', 'scripts/validate.js']),
    ('inline scripts + JSON-LD', ['node', 'scripts/check_inline_scripts.mjs']),
    ('language purity & assets', ['python3', 'scripts/audit_language_purity.py']),
    ('Arabic containment on published locales', ['python3', 'scripts/audit_arabic_containment.py']),
    ('localized relative asset paths', ['python3', 'scripts/audit_language_paths.py']),
    ('i18n publish gate (clean/SEO/publish set)', ['python3', 'scripts/check_i18n.py']),
    ('hreflang + canonical agreement', ['python3', 'scripts/check_hreflang.py']),
    ('sitemap in sync with published manifest', ['python3', 'scripts/generate_i18n_sitemap.py', '--check']),
    ('template build is reproducible', ['python3', 'scripts/build_i18n_pages.py', '--all', '--langs', 'ar,en,nl,de,tr']),
    ('published-site language wiring audit', ['python3', 'scripts/i18n_project_audit.py']),
    ('sr-args payloads on published pages', ['python3', 'scripts/check_sr_args.py']),
    ('language switcher numerals + section order', ['python3', 'scripts/verify_i18n_switchers.py']),
]

TAIL_ON_FAIL = 12


def run(name, cmd, quiet):
    t0 = time.time()
    effective_cmd = [sys.executable if c == 'python3' else c for c in cmd]
    proc = subprocess.run(effective_cmd, cwd=ROOT, capture_output=True, text=True)
    dt = time.time() - t0
    ok = proc.returncode == 0
    print(f'{"PASS" if ok else "FAIL"}  {name:<44} {dt:5.1f}s')
    if not ok:
        out = (proc.stdout or '') + (proc.stderr or '')
        lines = [ln for ln in out.splitlines() if ln.strip()]
        print('      --- last output ---')
        for ln in lines[-TAIL_ON_FAIL:]:
            print('      ' + ln)
    elif not quiet:
        out = (proc.stdout or '').strip().splitlines()
        for ln in out[-2:]:
            print(f'      {ln}')
    return ok


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--quiet', action='store_true')
    a = ap.parse_args()

    print(f'S&R CoreSync sentinel - {len(CHECKS)} published-site guard suites')
    print('=' * 68)

    ok = True
    for name, cmd in CHECKS:
        ok &= run(name, cmd, a.quiet)

    print('=' * 68)
    if ok:
        print('SENTINEL PASSED: published languages and maps are fully harmonized.')
        return 0
    print('SENTINEL FAILED: fix the FAIL lines above before shipping.')
    return 1


if __name__ == '__main__':
    sys.exit(main())
