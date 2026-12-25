# -*- coding: utf-8 -*-
"""
S&R CoreSync — sync_locales.py (deprecated compatibility shim).

The old hero-copying engine rewrote translated index pages by pasting the
Arabic hero structure into every locale folder.  That is exactly the failure
mode that produced Arabic text inside non-Arabic pages, so it is no longer an
official build step.

The single official pipeline is now:

    python scripts/build_i18n_pages.py --all --langs ar,en,nl,de,tr --write

`--check` is kept as a compatibility alias for the deterministic build check,
and `--write` refuses to run so an old habit cannot overwrite approved
translations with Arabic template fragments.
"""
import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ROOT / "scripts"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()

    if a.write:
        print("sync_locales.py is deprecated: it would paste the Arabic hero into every locale.")
        print("Use instead: python scripts/build_i18n_pages.py --all --langs ar,en,nl,de,tr --write")
        return 1

    cmd = [sys.executable, str(SCRIPTS / "build_i18n_pages.py"), "--all"]
    proc = subprocess.run(cmd, cwd=ROOT)
    if proc.returncode != 0:
        print("DRIFT: localized pages do not match the deterministic builder output.")
        return 1
    print("0 page(s) drifted (deterministic template build verified).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
