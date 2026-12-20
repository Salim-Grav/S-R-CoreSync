#!/usr/bin/env python
"""One command before a commit: refresh what is generated, then prove it is fresh.

The site has four generated layers, and each has bitten us in the same way:

  · index.html        is generated from  partials/            (build_site)
  · en/index.html     is generated from  partials/en/         (build_lang)
  · xx/index.html ×26 is generated from  index.html's hero    (sync_locales)
  · csp-hashes.txt    is generated from  _site's inline scripts (build_csp)

Editing a page and forgetting to regenerate its layer leaves the repo
inconsistent; the deploy then fails at the guard step, after the work is done.
This script regenerates every layer first, then runs the checks, so a commit
can only leave a tree that re-builds byte for byte.

    python scripts/preflight.py          # fix, then check (default)
    python scripts/preflight.py --check  # check only, change nothing
    python scripts/preflight.py --full   # also parity and the perf budget
"""
import argparse
import subprocess
import sys
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

FIX = [
    ('parts  <- index.html', ['scripts/build_site.py', '--extract']),
    # sync_locales injects the master hero port into every locale page, en included,
    # so it must run BEFORE partials/en is extracted. The old order extracted en
    # first, which left partials/en stale after the injection and made the first
    # preflight after any master-hero edit fail with "en rebuilds FAILED".
    ('locales <- master', ['scripts/sync_locales.py', '--write']),
    ('en     <- parts/en', ['scripts/build_lang.py', '--extract', 'en']),
]

CHECK = [
    ('index.html rebuilds', ['scripts/build_site.py', '--check']),
    ('en rebuilds', ['scripts/build_lang.py', '--check', 'en']),
    ('locales match master', ['scripts/sync_locales.py', '--check']),
    ('hreflang agreement', ['scripts/check_hreflang.py']),
    ('event payloads', ['scripts/check_sr_args.py']),
    ('local links', ['scripts/check_site_links.py']),
    ('i18n project audit', ['scripts/i18n_project_audit.py']),
    ('script-tag sync', ['scripts/check_script_tags.py']),
    ('local hero order', ['scripts/check_locale_header_order.py']),
    ('language purity', ['scripts/audit_language_purity.py']),
    ('i18n build check', ['scripts/i18n_build.py', '--check']),
    ('form interactions', ['node', 'scripts/check_form_runtime.mjs']),
]

FULL = [
    ('language parity', ['scripts/check_multilingual_page_parity.py']),
    ('language purity', ['scripts/audit_language_purity.py']),
    ('performance budget', ['scripts/check_perf_budget.py']),
]

SITE = os.path.join(ROOT, '_site')

# The CSP manifest must match the publish set built from this exact tree. CI is
# the final judge (it rebuilds _site before checking); locally the check runs
# whenever a _site build exists, and is skipped with a note when it does not.
CSP_MANIFEST = ('CSP hash manifest', ['scripts/build_csp.py', '--check'])


def run(label, args, quiet=True):
    cmd = args if str(args[0]).endswith('.mjs') or args[0] == 'node' else [sys.executable] + args
    proc = subprocess.run(cmd, cwd=ROOT,
                          capture_output=True, text=True, encoding='utf-8', errors='replace')
    ok = proc.returncode == 0
    tail = ''
    if not ok:
        lines = [l for l in (proc.stdout + proc.stderr).splitlines() if l.strip()]
        tail = lines[-1] if lines else ''
    print('  %-24s %s%s' % (label, 'ok' if ok else 'FAILED', ('  · ' + tail[:110]) if tail else ''))
    return ok


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true', help='change nothing, only verify')
    ap.add_argument('--full', action='store_true', help='add parity, purity and the budget')
    a = ap.parse_args()

    failed = 0
    if not a.check:
        print('regenerating')
        for label, args in FIX:
            failed += 0 if run(label, args) else 1
        if failed:
            print('\npreflight: a generator failed; fix that before anything else')
            return 1

    print('verifying')
    checks = list(CHECK)
    if os.path.isdir(SITE):
        checks.append(CSP_MANIFEST)
    else:
        print('  %-24s skip  (no local _site build; CI rebuilds and judges it)' % CSP_MANIFEST[0])
    checks += list(FULL) if a.full else []

    csp_failed = False
    for label, args in checks:
        ok = run(label, args)
        if not ok:
            failed += 1
            if label == CSP_MANIFEST[0]:
                csp_failed = True

    if csp_failed:
        print('\n  the CSP manifest no longer matches the publish set. Rebuild both, then stage:')
        print('    python scripts/prepare_publish_set.py && python scripts/build_csp.py')
        print('    git add csp-hashes.txt')

    if failed:
        print('\npreflight: %d check(s) failed' % failed)
        return 1
    print('\npreflight: clean - the tree rebuilds itself everywhere')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
