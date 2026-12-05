#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
==============================================================================
S&R CoreSync Intelligent Solutions - Connected Systems - Sovereign Platform
PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY

Copyright (c) 2026 S&R CoreSync. All Rights Reserved.
Unauthorized copying, decompilation, redistribution, or external model training
of this file, via any medium, is strictly prohibited.
==============================================================================

Keep the consent policy version identical everywhere.

The Worker decides which policy version a consent record carries; the page states
which version the visitor agreed to. If the two drift, the stored evidence points
at a text the visitor never saw — a consent record that looks valid and is not.
So the Worker is the single source: every page and partial is generated from
`CONSENT_POLICY_VERSION` there, and `--check` fails the gate on any drift.

Scope matters: the version also lives in six partials (99-tail, 0x-gap) that are
included into the pages, so a sweep that only visits index.html would leave those
behind and the built pages would carry a stale version.

Usage:
    python scripts/sync_consent_policy_version.py           # rewrite
    python scripts/sync_consent_policy_version.py --check   # exit 1 on drift
"""
import glob
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORKER = os.path.join(ROOT, "workers", "sr-lead-capture", "src", "index.js")

PAGE_PATTERN = re.compile(r"(policyVersion:\s*')(\d{4}-\d{2}-\d{2})(')")
WORKER_PATTERN = re.compile(r"const\s+CONSENT_POLICY_VERSION\s*=\s*'(\d{4}-\d{2}-\d{2})'")

# A local build output mirrors the sources; syncing it too means `--check` passes
# on a fresh clone without waiting for build.mjs.
SKIP_DIRS = {".git", ".venv", "node_modules"}


def canonical_version():
    with io.open(WORKER, encoding="utf-8") as handle:
        found = WORKER_PATTERN.search(handle.read())
    if not found:
        sys.exit("ABORT: CONSENT_POLICY_VERSION not found in the worker")
    return found.group(1)


def target_files():
    out = []
    for path in glob.glob(os.path.join(ROOT, "**", "*.html"), recursive=True):
        rel = os.path.relpath(path, ROOT)
        if any(part in SKIP_DIRS for part in rel.split(os.sep)):
            continue
        out.append(path)
    return sorted(out)


def main():
    check = "--check" in sys.argv[1:]
    version = canonical_version()
    scanned = 0
    stale = []
    rewritten = []

    for path in target_files():
        with io.open(path, encoding="utf-8", newline="") as handle:
            text = handle.read()
        matches = list(PAGE_PATTERN.finditer(text))
        if not matches:
            continue
        scanned += 1
        wrong = [m.group(2) for m in matches if m.group(2) != version]
        if not wrong:
            continue
        rel = os.path.relpath(path, ROOT)
        stale.append((rel, wrong[0], len(wrong)))
        if check:
            continue
        updated = PAGE_PATTERN.sub(lambda m: m.group(1) + version + m.group(3), text)
        with io.open(path, "w", encoding="utf-8", newline="") as handle:
            handle.write(updated)
        rewritten.append(rel)

    if check:
        if stale:
            print("FAIL  consent policy version drift: worker says %s" % version)
            for rel, found, count in stale[:12]:
                print("        %s: %s%s" % (rel, found, "" if count == 1 else " (x%d)" % count))
            if len(stale) > 12:
                print("        ... and %d more" % (len(stale) - 12))
            print("      run: python scripts/sync_consent_policy_version.py")
            return 1
        print("PASS  consent policy version %s matches the worker across %d files" % (version, scanned))
        return 0

    if rewritten:
        print("SYNC  %d of %d files rewritten to %s" % (len(rewritten), scanned, version))
        for rel in rewritten[:12]:
            print("        " + rel)
        if len(rewritten) > 12:
            print("        ... and %d more" % (len(rewritten) - 12))
    else:
        print("OK    %d files already at %s" % (scanned, version))
    return 0


if __name__ == "__main__":
    sys.exit(main())
