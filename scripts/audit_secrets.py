#!/usr/bin/env python3
"""
==============================================================================
S&R CoreSync Intelligent Solutions - Connected Systems - Sovereign Platform
PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY

Copyright (c) 2026 S&R CoreSync. All Rights Reserved.
Unauthorized copying, decompilation, redistribution, or external model training
of this file, via any medium, is strictly prohibited.
==============================================================================

audit_secrets.py
Audit tracked or staged repository files for credentials, private keys,
and proprietary secret exposure. Fails with non-zero exit code if any secret is found.
"""

import os
import re
import sys
import shutil
import subprocess
from pathlib import Path

# Force UTF-8 output on Windows consoles to prevent cp1252 errors
if sys.stdout and hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# High-confidence secret detection patterns
SECRET_PATTERNS = [
    (r"-----BEGIN (?:RSA|DSA|EC|OPENSSH|PGP|ENCRYPTED|PRIVATE) KEY-----", "Private Key Header"),
    (r"\b(?:sk|rk)_live_[0-9a-zA-Z]{24,}\b", "Stripe Live Secret Key"),
    (r"\bghp_[0-9a-zA-Z]{36}\b", "GitHub Personal Access Token"),
    (r"\bgithub_pat_[0-9a-zA-Z_]{82}\b", "GitHub Fine-Grained Personal Access Token"),
    (r"\bAIza[0-9A-Za-z\-_]{35}\b", "Google Cloud / Firebase API Key"),
    (r"\bAKIA[0-9A-Z]{16}\b", "AWS Access Key ID"),
    (r"\bxox[baprs]-[0-9a-zA-Z]{10,48}\b", "Slack Token"),
    (r"\b(?:postgres|mysql|mongodb(?:\+srv)?):\/\/(?!demo|example|user:pass)[a-zA-Z0-9_\-\.]+:(?!(?:xxx|\*+|password|REDACTED|ENTER_))[a-zA-Z0-9_\-\.@!#%]+@(?!localhost|example\.com|.*\.internal)[a-zA-Z0-9_\-\.]+\.[a-zA-Z]{2,}(?::\d+)?\/[^\s\"']+", "Real Database Connection String with Credentials"),
    (r"(?:api[_-]?secret|jwt[_-]?secret|private[_-]?token)[\s:=]+['\"][a-zA-Z0-9_\-\.]{32,}['\"]", "Generic High-Entropy Secret Assignment"),
]


# Files explicitly forbidden from git tracking
FORBIDDEN_TRACKED_NAMES = {
    ".env",
    ".env.local",
    ".env.production",
    "id_rsa",
    "id_ed25519",
    "master.key",
}

# Directories and paths excluded from file-level inspection.
# .venv/node_modules are dependencies, not our code; scanning them produces
# false positives from vendored test fixtures and key headers.
EXCLUDED_DIRS = {
    ".git",
    "node_modules",
    "__pycache__",
    ".secrets",
    ".zwork",
    "dist",
    "_site",
    ".venv",
    "venv",
    "chrome_profile",
    "out",
    ".pytest_cache",
    ".mypy_cache",
    ".ruff_cache",
    ".vs",
    ".vscode",
    ".idea",
}

ALLOWED_EXTENSIONS = {
    ".html", ".js", ".mjs", ".css", ".py", ".sh", ".bat", ".ps1",
    ".json", ".xml", ".txt", ".md", ".yml", ".yaml", ".conf",
}


def _git_candidates():
    """Real git executables, in priority order.

    On Windows, shutil.which("git") may resolve to an App Execution Alias stub
    that Python cannot launch (WinError 5) even when Git for Windows is installed.
    """
    seen = set()
    candidates = [
        os.environ.get("GIT_EXE"),
        os.environ.get("GIT_PATH"),
        r"C:\Program Files\Git\cmd\git.exe",
        r"C:\Program Files\Git\bin\git.exe",
        "/usr/bin/git",
        shutil.which("git"),
    ]
    for cand in candidates:
        if not cand or cand in seen:
            continue
        seen.add(cand)
        yield cand


def find_git():
    for cand in _git_candidates():
        if os.path.isabs(cand) and not os.path.exists(cand):
            continue
        try:
            probe = subprocess.run([cand, "--version"], capture_output=True, text=True, timeout=20)
        except Exception:
            continue
        if probe.returncode == 0:
            return cand
    return None


GIT = None


def get_target_files(staged_only=False):
    """Return staged/tracked paths, or exit(2) if Git cannot be queried.

    Deliberately no filesystem fallback: walking the worktree includes
    dependencies, build output and ignored secret files, which creates the
    false positives this hook exists to prevent.
    """
    global GIT
    if GIT is None:
        GIT = find_git()
    if GIT is None:
        print("Error: no working git executable found (tried GIT_EXE, Git for Windows, /usr/bin/git, PATH).")
        print("Refusing to fall back to a filesystem scan.")
        sys.exit(2)

    cmd = [GIT, "-c", "safe.directory=*"]
    cmd += (["diff", "--cached", "--name-only", "--diff-filter=ACMR"] if staged_only else ["ls-files"])

    try:
        res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    except subprocess.CalledProcessError as err:
        print(f"Error: git failed ({err.stderr.strip() or err}). Aborting scan.")
        sys.exit(2)
    except Exception as err:
        print(f"Error: cannot run git ({err}). Aborting scan.")
        sys.exit(2)

    files = []
    for line in res.stdout.splitlines():
        path = line.strip().replace("\\", "/")
        if not path:
            continue
        if any(part in EXCLUDED_DIRS for part in Path(path).parts):
            continue
        files.append(path)
    return files


def audit_file(filepath: str):
    """Scans a single file for exposed secrets."""
    if any(part in EXCLUDED_DIRS for part in Path(filepath).parts):
        return []

    path_obj = Path(filepath)
    fname = path_obj.name.lower()

    # 1. Check forbidden file names
    if fname in FORBIDDEN_TRACKED_NAMES or (fname.startswith(".env.") and not fname.endswith((".example", ".vault"))):
        return [f"Forbidden secret file tracked in Git: '{filepath}'"]

    # Skip files not in allowed extensions
    if path_obj.suffix.lower() not in ALLOWED_EXTENSIONS and not fname.startswith("."):
        return []

    # Skip example / documentation templates explicitly demonstrating dummy formats
    if fname in {"audit_secrets.py", ".env.example"} or "mock" in fname:
        return []

    issues = []
    try:
        with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
            for line_no, line in enumerate(f, start=1):
                for pattern, desc in SECRET_PATTERNS:
                    if re.search(pattern, line):
                        # Mask snippet for safety
                        masked = re.sub(pattern, "[*** REDACTED SECRET ***]", line.strip())
                        issues.append(f"Line {line_no}: Exposed {desc} -> {masked}")
    except Exception as err:
        issues.append(f"Could not read file: {err}")

    return issues


def main():
    staged_mode = "--staged" in sys.argv
    mode_label = "Staged Git Index" if staged_mode else "All Tracked Repository Files"
    print(f"==========================================================================")
    print(f"S&R CoreSync Sovereign Secret Scanner - {mode_label}")
    print(f"==========================================================================")

    files = get_target_files(staged_only=staged_mode)
    print(f"Scanning {len(files)} file(s) for credentials, private keys, and API tokens...")

    total_violations = 0
    scanned_count = 0

    for fpath in files:
        if not os.path.exists(fpath):
            continue
        scanned_count += 1
        violations = audit_file(fpath)
        if violations:
            total_violations += len(violations)
            print(f"\n[!] VIOLATION in: {fpath}")
            for v in violations:
                print(f"    - {v}")

    print(f"--------------------------------------------------------------------------")
    if total_violations > 0:
        print(f"FAILED: Found {total_violations} secret exposure violation(s) across tracked files.")
        print(f"Aborting to prevent proprietary credential leakage.")
        sys.exit(1)
    else:
        print(f"PASSED: Clean scan! 0 secrets, 0 private keys, 0 credentials found in {scanned_count} files.")
        sys.exit(0)


if __name__ == "__main__":
    main()
