#!/usr/bin/env python3
"""Publish-hygiene gate (blocking).

Prevents the two failure modes that cause "confusion" after a push:
  1. Leftover third-party references (old project names, "1:1 Replica",
     "Matching Dana", dananajmam.com, the old dananajmam-bundle.min.css asset)
     in any ACTIVE html/css file.
  2. Draft/backup/temp files leaking into the publish tree, and missing
     asset-license documentation (ASSETS-LICENSES.md).

Exit 0 = clean (ready to push). Exit 1 = block the push.
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

EXCL_DIRS = {
    ".git", "node_modules", "_site", "dist", "build", ".venv", "venv",
    "__pycache__", ".zwork", ".pytest_cache", ".vs", "scratch",
    "powershell_repo", "docs",
}

# Old third-party references / legacy copy-paste markers (case-insensitive).
EXTERNAL_PATTERNS = [
    (r"dananajmam-bundle", "old dananajmam-bundle asset name"),
    (r"dananajmam\.com", "dananajmam.com reference"),
    (r"1:\s*1\s+(?:Replica|Clone)", "'1:1 Replica/Clone' copy-paste marker"),
    (r"Matching\s+Dana", "'Matching Dana' copy-paste marker"),
    (r"danana|jmah", "old project initials (danana/jmah)"),
]

# Files that must never be published / committed as live content.
FORBIDDEN_FILE_RE = re.compile(r"\.(bak|orig|tmp|swp|local)$", re.I)
FORBIDDEN_DIRS = {"drafts", "experiments", "_drafts", "_experiments"}

TEXT_EXT = {".html", ".css", ".js", ".mjs"}


def iter_active_files():
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in EXCL_DIRS]
        for fn in files:
            yield os.path.join(base, fn)


def is_bin(path):
    try:
        with open(path, "rb") as f:
            return b"\x00" in f.read(2048)
    except OSError:
        return True


def check_external_refs():
    hits = []
    for path in iter_active_files():
        ext = os.path.splitext(path)[1].lower()
        if ext not in TEXT_EXT:
            continue
        if is_bin(path):
            continue
        try:
            text = open(path, encoding="utf-8", errors="replace").read()
        except OSError:
            continue
        for pat, label in EXTERNAL_PATTERNS:
            for m in re.finditer(pat, text, re.I):
                line = text.count("\n", 0, m.start()) + 1
                hits.append((os.path.relpath(path, ROOT), line, label))
    return hits


def check_forbidden_files():
    hits = []
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in EXCL_DIRS]
        for d in list(dirs):
            if d.lower() in FORBIDDEN_DIRS:
                hits.append((os.path.relpath(os.path.join(base, d), ROOT), 0, "draft/experiment directory"))
        for fn in files:
            if FORBIDDEN_FILE_RE.search(fn):
                hits.append((os.path.relpath(os.path.join(base, fn), ROOT), 0, "backup/temp file"))
    return hits


def check_license_docs():
    problems = []
    doc = os.path.join(ROOT, "ASSETS-LICENSES.md")
    if not os.path.exists(doc):
        problems.append("ASSETS-LICENSES.md is missing (no asset/fonts license record)")
    else:
        text = open(doc, encoding="utf-8", errors="replace").read()
        # Every font family used locally should be mentioned (Cairo, Cinzel, ...).
        for family in ("cairo", "cinzel"):
            if family not in text.lower():
                problems.append(f"ASSETS-LICENSES.md does not mention font family '{family}'")
    # Font files should ship with a license note (OFL or similar) if present.
    fonts_dir = os.path.join(ROOT, "assets", "fonts")
    if os.path.isdir(fonts_dir):
        for dirpath, _dirs, files in os.walk(fonts_dir):
            for fn in files:
                if fn.lower().endswith((".woff2", ".woff", ".ttf", ".otf")):
                    # Look for a sibling license file; if none, the doc must cover it.
                    stem = os.path.splitext(fn)[0]
                    siblings = [x for x in os.listdir(dirpath) if x.lower().startswith(stem.lower()) and "licen" in x.lower()]
                    if not siblings:
                        # Not fatal if the doc exists and names the family; just informational.
                        pass
    return problems


def main():
    failures = []

    ext = check_external_refs()
    if ext:
        failures.append(f"{len(ext)} leftover third-party/legacy reference(s):")
        for rel, line, label in ext[:20]:
            failures.append(f"  {rel}:{line}  ({label})")

    forb = check_forbidden_files()
    if forb:
        failures.append(f"{len(forb)} forbidden draft/backup/temp file(s):")
        for rel, _line, label in forb[:20]:
            failures.append(f"  {rel}  ({label})")

    lic = check_license_docs()
    if lic:
        failures.append("asset-license documentation problems:")
        for p in lic:
            failures.append(f"  {p}")

    if failures:
        print("[FAIL] publish hygiene:")
        for f in failures:
            print("  " + f)
        print(f"\n{len(failures)} problem group(s). Fix before pushing (or move drafts to a local-only branch).")
        return 1

    print("[PASS] publish hygiene: no third-party/legacy references, no draft/backup files, license docs present.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
