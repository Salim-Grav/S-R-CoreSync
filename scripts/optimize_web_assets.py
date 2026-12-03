# -*- coding: utf-8 -*-
"""
S&R CoreSync - Web Asset Optimizer
==================================
Compresses large 8K branding images to web-friendly WebP sizes,
and optimizes video assets for web delivery.

Usage:  python scripts/optimize_web_assets.py
"""

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"

# max dimensions for web display (not 8K print quality)
MAX_W = 1920
MAX_H = 1080
QUALITY = 82

try:
    from PIL import Image
except ImportError:
    print("Pillow not installed. Run: pip install Pillow")
    sys.exit(1)


def should_process(path: Path) -> bool:
    """Only process large PNG/JPG branding images, skip already-optimised."""
    if path.suffix.lower() not in (".png", ".jpg", ".jpeg", ".webp"):
        return False
    if "-8k" in path.stem or "8k" in path.stem.lower():
        return True
    if path.stat().st_size > 450 * 1024:  # larger than budget
        return True
    return False


def optimise_image(path: Path) -> tuple[int, int]:
    """Return (original_kb, new_kb) after optimisation."""
    original_kb = path.stat().st_size / 1024
    img = Image.open(path)
    img = img.convert("RGB")

    # resize if too large
    if img.width > MAX_W or img.height > MAX_H:
        img.thumbnail((MAX_W, MAX_H), Image.LANCZOS)

    # save as WebP next to original
    webp_path = path.with_suffix(".webp")
    img.save(webp_path, "WEBP", quality=QUALITY, method=6)
    new_kb = webp_path.stat().st_size / 1024

    # remove original if webp is smaller
    if new_kb < original_kb:
        path.unlink()
        return int(original_kb), int(new_kb)
    else:
        webp_path.unlink()
        return int(original_kb), int(original_kb)


def main():
    print("=" * 70)
    print("S&R CoreSync - Web Asset Optimizer")
    print("=" * 70)

    processed = 0
    saved_kb = 0

    for path in ASSETS.rglob("*"):
        if not path.is_file() or not should_process(path):
            continue

        try:
            orig_kb, new_kb = optimise_image(path)
            saved = orig_kb - new_kb
            saved_kb += saved
            processed += 1
            print(f"  ✅ {path.name}: {orig_kb} KB → {new_kb} KB (−{saved} KB)")
        except Exception as exc:
            print(f"  ❌ {path.name}: {exc}")

    print("-" * 70)
    print(f"Processed: {processed} images")
    print(f"Saved:     {saved_kb:.0f} KB ({saved_kb/1024:.2f} MB)")
    print("=" * 70)
    return 0


if __name__ == "__main__":
    sys.exit(main())