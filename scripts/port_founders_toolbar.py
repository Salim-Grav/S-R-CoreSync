#!/usr/bin/env python3
"""Add the founders lightbox toolbar (4K/HD/QR) to translated locales.

The toolbar is English-markup content localized by sr-content-i18n.js from
js/sr-content-<lang>.json. This script only inserts the stable shell and IDs;
it does not translate the page.
"""

from __future__ import annotations

import argparse
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
TOOLBAR = """<div class="founders-lightbox-toolbar" id="foundersLightboxToolbar">
                <a id="foundersLb4k" href="#" download="" class="founders-lightbox-tool-btn sr-btn-gold"><span>Download 4K 🌟</span></a>
                <a id="foundersLbHd" href="#" download="" class="founders-lightbox-tool-btn"><span>Download HD 📥</span></a>
                <button type="button" id="foundersLbQrBtn" class="founders-lightbox-tool-btn" data-sr-call="openQrFromFoundersLightbox"><span>Smart QR Code 📲</span></button>
            </div>"""


def has_toolbar(text: str) -> bool:
    return 'id="foundersLbQrBtn"' in text


def insert_toolbar(path: pathlib.Path) -> bool:
    text = path.read_text(encoding="utf-8")
    if has_toolbar(text):
        return False
    modal = re.search(r'<div[^>]*id="foundersLightboxModal"[^>]*>', text)
    if not modal:
        raise SystemExit(f"{path}: foundersLightboxModal not found")
    # Prefer the image inside the lightbox; fall back to the box opening.
    img = re.search(r'<img[^>]*id="foundersLightboxImg"[^>]*>', text)
    if img:
        pos = img.end()
    else:
        box = re.search(r'<div[^>]*class="[^"]*founders-lightbox-box[^"]*"[^>]*>', text)
        if not box:
            raise SystemExit(f"{path}: founders-lightbox-box not found")
        pos = box.end()
    text = text[:pos] + "\n" + TOOLBAR + "\n" + text[pos:]
    path.write_text(text, encoding="utf-8", newline="")
    return True


def add_hd_key() -> int:
    values = {
        "bg": "Свали HD 📥",
        "ckb": "Dabezkirina HD 📥",
        "cs": "Stáhnout HD 📥",
        "da": "Hent HD 📥",
        "de": "HD herunterladen 📥",
        "el": "Λήψη HD 📥",
        "es": "Descargar HD 📥",
        "et": "Laadi alla HD 📥",
        "fi": "Lataa HD 📥",
        "fr": "Télécharger HD 📥",
        "ga": "Íoslódáil HD 📥",
        "hr": "Preuzmi HD 📥",
        "hu": "HD letöltése 📥",
        "it": "Scarica HD 📥",
        "ku": "Ajan daxe HD 📥",
        "lt": "Atsisiųsti HD 📥",
        "lv": "Lejupielādēt HD 📥",
        "mt": "Niżżel HD 📥",
        "nl": "HD downloaden 📥",
        "no": "Last ned HD 📥",
        "pl": "Pobierz HD 📥",
        "pt": "Descarregar HD 📥",
        "ro": "Descarcă HD 📥",
        "sk": "Stiahnuť HD 📥",
        "sl": "Prenesi HD 📥",
        "sv": "Ladda ner HD 📥",
        "tr": "HD indir 📥",
    }
    changed = 0
    for path in sorted((ROOT / "js").glob("sr-content-*.json")):
        code = path.stem.replace("sr-content-", "")
        if code in {"ar", "en", "ckb"}:
            continue
        text = path.read_text(encoding="utf-8")
        key = "Download HD 📥"
        if key in text:
            continue
        value = values.get(code, key)
        # Insert before the final closing brace without reformatting the file.
        stripped = text.rstrip()
        if not stripped.endswith("}"):
            raise SystemExit(f"{path}: unexpected JSON ending")
        text = stripped[:-1].rstrip()
        entry = ",\n  " + json.dumps(key, ensure_ascii=False) + ": " + json.dumps(value, ensure_ascii=False) + "\n"
        text = text + entry + "}\n"
        path.write_text(text, encoding="utf-8", newline="")
        changed += 1
    return changed


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--translations", action="store_true", help="add the HD label to content JSONs")
    ap.add_argument("--include-en", action="store_true", help="also insert into en/index.html (extract its parts afterward)")
    args = ap.parse_args()
    if not (args.check or args.write or args.translations):
        ap.error("choose --check, --write and/or --translations")

    if args.translations:
        print(f"translation files updated: {add_hd_key()}")

    missing = 0
    updated = 0
    for path in sorted(ROOT.glob("[!_][!.]*/index.html")):
        lang = path.parent.name
        if lang == "ckb" or (lang == "en" and not args.include_en):
            continue
        if has_toolbar(path.read_text(encoding="utf-8")):
            continue
        missing += 1
        if args.write:
            insert_toolbar(path)
            updated += 1
        else:
            print(f"DRIFT {lang}: founders toolbar missing")
    if args.write:
        print(f"pages updated: {updated}, missing: {missing}")
    else:
        print(f"pages missing toolbar: {missing}")
        sys.exit(1 if missing else 0)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
