# -*- coding: utf-8 -*-
"""
[Phase 2026-12-15 · CSP Delegation — المرحلة 2، ملفات JS]
تحويل onclick= داخل ملفات js/*.js (قوالب حرفية وسلاسل مهروبة \")
إلى data-sr-* بنفس قواعد migrate_phase2 + migrate_dynamic، مع:
  - صيغة إخراج موحدة data-sr-args="&quot;...&quot;" آمنة لأي سياق JS.
  - أفعال خاصة: __thisCall__/__clickById__/__stopProp__/__winPrint__/__winClose__/
    __closestRemoveAttr__/__liveApp__/__varCall__.
  - إسنادات الخاصية .onclick= (دالة/سهم/null) لا تُمس — CSP صارم يجيزها أصلًا.
الاستعمال: python scripts/migrate_js_templates.py [--apply] [file ...]
"""
import re
import sys
from pathlib import Path
from urllib.parse import quote

sys.path.insert(0, str(Path(__file__).resolve().parent))
import migrate_phase2 as mp          # noqa: E402
import migrate_dynamic as md         # noqa: E402

ROOT = mp.ROOT

SPECIALS = [
    (re.compile(r"^this\.(\w+)\(\s*\)$"), "__thisCall__:{}"),
    (re.compile(r"^document\.getElementById\('([^']+)'\)\.click\(\)$"), "__clickById__:{}"),
    (re.compile(r"^event\.stopPropagation\(\)$"), "__stopProp__"),
    (re.compile(r"^window\.print\(\)$"), "__winPrint__"),
    (re.compile(r"^window\.close\(\)$"), "__winClose__"),
    (re.compile(r"^this\.closest\('([^']+)'\)\.removeAttribute\('([^']+)'\)$"), "__closestRemoveAttr__:{}|{}"),
    (re.compile(r"^openSoftwareLiveApp\('([^']+)',\s*currentDeviceMode\)$"), "__liveApp__:{}"),
]


def special_token(seg):
    seg = seg.strip().rstrip(";").strip()
    for rx, fmt in SPECIALS:
        m = rx.match(seg)
        if m:
            return fmt.format(*m.groups()) if "{}" in fmt else fmt
    m = re.match(r"^([A-Za-z_$][\w$]*)\(([A-Za-z_$][\w$]*)\)$", seg)
    if m:
        return f"__varCall__:{m.group(1)}:{m.group(2)}"
    m = re.match(r"^navigator\.clipboard\.writeText\('([^']*)'\)$", seg)
    if m and "${" in m.group(1):
        return "__copyLiteral__:" + m.group(1)
    return None


def chain_token_js(seg):
    t = special_token(seg)
    if t:
        return t
    t = mp.chain_token(seg)
    if t:
        return t
    # fn('${expr}') وحيدة الوسيط داخل سلسلة
    m = re.match(r"^(?:window\.)?([A-Za-z_$][\w$]*)\('\$\{[^']*\}'\)$", seg.strip())
    if m:
        inner = seg.strip()[seg.strip().index("'") + 1: seg.strip().rindex("'")]
        return f"{m.group(1)}:{inner}"
    # Obj.method('${expr}') -> __method__ مع وسيط واحد
    m = re.match(r"^([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)\('\$\{[^']*\}'\)$", seg.strip())
    if m:
        inner = seg.strip()[seg.strip().index("'") + 1: seg.strip().rindex("'")]
        return f"__method__:{m.group(1)}.{m.group(2)}:{inner}"
    return None


def convert_js(expr):
    e = expr.strip()
    segs = [s.strip() for s in mp.split_top(e, ";") if s.strip() and s.strip() != "return false"]
    if len(segs) > 1:
        toks = []
        for s in segs:
            t = chain_token_js(s)
            if t is None:
                return None
            toks.append(t)
        return f'data-sr-chain="{" , ".join(toks).replace(" ,", ",")}"'
    if len(segs) == 1:
        t = special_token(segs[0])
        if t:
            return f'data-sr-chain="{t}"'
        t = chain_token_js(segs[0])
        if t and t.startswith("__method__"):
            return f'data-sr-chain="{t}"'
    # ديناميكي ${} أو بسيط
    r = md.convert_dynamic(e)
    if r:
        return r
    return mp.convert(e)


def normalize_attrs(attr):
    """data-sr-args='...' -> data-sr-args="&quot;...&quot;" لسلامة كل سياقات JS."""
    def sub(m):
        inner = m.group(1).replace('"', "&quot;")
        return f'data-sr-args="{inner}"'
    return re.sub(r"data-sr-args='([^']*)'", sub, attr)


def process(path, apply):
    text = path.read_text(encoding="utf-8")
    stats = {"converted": 0, "skipped": []}

    def handle(expr, escaped):
        ex = expr.replace("\\'", "'").replace('\\"', '"')
        attr = convert_js(ex)
        if attr is None:
            stats["skipped"].append(expr[:120])
            return None
        attr = normalize_attrs(attr)
        if escaped:
            attr = attr.replace('"', '\\"')
        stats["converted"] += 1
        return attr

    def repl_plain(m):
        a = handle(m.group(1), escaped=False)
        return a if a else m.group(0)

    def repl_esc(m):
        a = handle(m.group(1), escaped=True)
        return a if a else m.group(0)

    out = re.sub(r'onclick=\\"([^"]*)\\"', repl_esc, text)
    out = re.sub(r'onclick="([^"]*)"', repl_plain, out)
    print(f"{path.name}: converted={stats['converted']} skipped={len(stats['skipped'])}")
    for s in stats["skipped"]:
        print(f"   SKIP: {s}")
    if apply and out != text:
        path.write_text(out, encoding="utf-8")
    return stats


def main():
    apply = "--apply" in sys.argv
    targets = [Path(a) for a in sys.argv[1:] if not a.startswith("--")]
    if not targets:
        targets = sorted((ROOT / "js").glob("*.js"))
    for t in targets:
        process(t if t.is_absolute() else ROOT / t, apply)


if __name__ == "__main__":
    main()
