# -*- coding: utf-8 -*-
"""
استخراج كتل <script> الداخلية القابلة للتنفيذ إلى ملفات خارجية js/inline/<sha12>.js
واستبدالها بمرجع src — شرط إزالة 'unsafe-inline' من CSP لاحقًا عبر Cloudflare.
يُترك كما هو: كتل JSON-LD (تحتاج البقاء داخلية لتعقبها محركات البحث) والفارغة.
الاستعمال: python scripts/extract_inline_scripts.py [--apply]
ملاحظة: index.html يُستثنى (يُعاد بناؤه من partials/ في preflight).
"""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTDIR = ROOT / "js" / "inline"
RX = re.compile(r'<script\b([^>]*)>(.*?)</script>', re.S | re.I)


def prefix_for(path):
    rel = path.relative_to(ROOT)
    parts = rel.parts
    if parts[0] == "partials":
        return "../js/inline/" if len(parts) >= 3 else "./js/inline/"
    depth = len(parts) - 1                       # مجلدات فوق الملف
    return ("../" * depth if depth else "./") + "js/inline/"


def process(path, apply):
    text = path.read_text(encoding="utf-8")
    prefix = prefix_for(path)
    stats = {"extracted": 0, "kept": 0, "bytes": 0}

    def repl(m):
        attrs, body = m.group(1), m.group(2)
        if "src=" in attrs or not body.strip():
            return m.group(0)
        t = re.search(r'type="([^"]*)"', attrs)
        if t and t.group(1).strip():
            stats["kept"] += 1
            return m.group(0)
        h = hashlib.sha256(body.encode("utf-8")).hexdigest()[:12]
        target = OUTDIR / f"{h}.js"
        if apply:
            OUTDIR.mkdir(parents=True, exist_ok=True)
            if not target.exists():
                target.write_text(body, encoding="utf-8")
        stats["extracted"] += 1
        stats["bytes"] += len(body.encode("utf-8"))
        return f'<script{attrs} src="{prefix}{h}.js"></script>'

    out = RX.sub(repl, text)
    if apply and out != text:
        path.write_text(out, encoding="utf-8")
    print(f"{path.relative_to(ROOT)}: extracted={stats['extracted']} kept_nonjs={stats['kept']} bytes={stats['bytes']}")
    return stats


def main():
    apply = "--apply" in sys.argv
    targets = [t for t in sorted(ROOT.rglob("*.html"))
               if not any(p in {'.git', '.venv', '_site', 'node_modules'} for p in t.relative_to(ROOT).parts)]
    tot = {"extracted": 0, "kept": 0, "bytes": 0}
    for t in targets:
        s = process(t, apply)
        for k in tot: tot[k] += s[k]
    print("TOTAL:", tot, "| mode:", "APPLY" if apply else "CHECK")


if __name__ == "__main__":
    main()
