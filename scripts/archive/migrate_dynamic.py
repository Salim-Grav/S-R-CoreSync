# -*- coding: utf-8 -*-
"""
[Phase 2026-12-15 · CSP Delegation — المرحلة 2، القوالب الديناميكية]
تحويل onclick= داخل كتل <script> (قوالب innerHTML) في demo.html إلى data-sr-*،
مع الحفاظ على استيفاء ${...} الخاص بقوالب الجافاسكربت الحرفية:
  fn('${x}', 'نص ${y}', ${total})  ->  data-sr-call="fn" data-sr-args='["${x}", "نص ${y}", ${total}]'
الأنماط بلا ${} تُحوَّل بنفس قواعد migrate_phase2.convert.
الاستعمال: python scripts/migrate_dynamic.py [--apply] [file ...]  (الافتراضي demo.html)
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import migrate_phase2 as mp  # noqa: E402

ROOT = mp.ROOT


def dyn_arg_token(tok):
    tok = tok.strip()
    if tok.startswith("'") and tok.endswith("'") and len(tok) >= 2:
        inner = tok[1:-1]
        if "'" in inner:
            return None
        return '"' + inner.replace("\\", "\\\\").replace('"', '\\"') + '"'
    if tok.startswith("${") and tok.endswith("}"):
        return tok  # رقم/قيمة خام كما هي
    if re.fullmatch(r"-?\d+(\.\d+)?|true|false|null", tok):
        return tok
    return None


def convert_dynamic(expr):
    e = expr.strip()
    if "${" not in e:
        return mp.convert(e)
    m = re.match(r"^(?:window\.)?([A-Za-z_$][\w$]*)\((.*)\)$", e, re.S)
    if not m:
        return None
    fn, raw = m.group(1), m.group(2).strip()
    if not raw:
        return f'data-sr-call="{fn}"'
    toks = [dyn_arg_token(t) for t in mp.split_top(raw, ",")]
    if any(t is None for t in toks):
        return None
    return f"data-sr-call=\"{fn}\" data-sr-args='[{', '.join(toks)}]'"


def main():
    apply = "--apply" in sys.argv
    targets = [Path(a) for a in sys.argv[1:] if not a.startswith("--")] or [ROOT / "demo.html"]
    for t in targets:
        path = t if t.is_absolute() else ROOT / t
        text = path.read_text(encoding="utf-8")
        stats = {"converted": 0, "skipped": []}

        def repl(m):
            attr = convert_dynamic(m.group(1))
            if attr is None:
                stats["skipped"].append(m.group(1)[:120])
                return m.group(0)
            stats["converted"] += 1
            return attr

        parts = re.split(r"(<script.*?</script>)", text, flags=re.S)
        for i, part in enumerate(parts):
            if part.startswith("<script"):
                parts[i] = re.sub(r'onclick="([^"]*)"', repl, part)
        out = "".join(parts)
        print(f"{path.name}: converted={stats['converted']} skipped={len(stats['skipped'])}")
        for s in stats["skipped"]:
            print(f"   SKIP: {s}")
        if apply and out != text:
            path.write_text(out, encoding="utf-8")


if __name__ == "__main__":
    main()
