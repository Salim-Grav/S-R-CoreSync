# -*- coding: utf-8 -*-
"""
==============================================================================
S&R CoreSync Intelligent Solutions - Connected Systems - Sovereign Platform
PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY

Copyright (c) 2026 S&R CoreSync. All Rights Reserved.
Unauthorized copying, decompilation, redistribution, or external model training
of this file, via any medium, is strictly prohibited.
==============================================================================

DEPRECATED SHIM.

The old 29-language sitemap generator emitted every locale folder on disk,
including hidden locales that are no longer published or linked. The single
source of truth is now scripts/generate_i18n_sitemap.py, driven by
i18n/site.config.json + i18n/published-pages.json (active locales only).

Running this file simply delegates to that generator so an old habit or a
stale automation can never overwrite sitemap.xml with unpublished languages.
"""

import subprocess
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent


def main() -> int:
    target = SCRIPTS_DIR / "generate_i18n_sitemap.py"
    print("generate_international_sitemap.py is deprecated; delegating to generate_i18n_sitemap.py")
    return subprocess.call([sys.executable, str(target), *sys.argv[1:]])


if __name__ == "__main__":
    raise SystemExit(main())
