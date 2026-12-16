# -*- coding: utf-8 -*-
"""
[Phase 2026-12-15 · CSP Delegation — المرحلة 2، عوائل on* الأخرى]
تحويل سمات oninput/onchange/onsubmit/onkeydown/onkeypress/onmouseenter
في HTML الجذر (ثابت + قوالب) وملفات js/ إلى التفويض:
  - بسيط -> data-sr-on="<ev>" data-sr-call (+args/this/event/prevent عبر sr-events)
  - this.value/this.checked أو اسم منقّط -> data-sr-onvalue + data-sr-onvalue-spec (موزّعنا)
  - Enter-if -> data-sr-keyenter="<ev>|<fn>"
  - mouseenter -> data-sr-mouseenter (mouseover مُكبوح في موزّعنا)
الاستعمال: python scripts/migrate_on_attrs.py [--apply] [file ...]
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import migrate_phase2 as mp   # noqa: E402
import migrate_dynamic as md  # noqa: E402

ROOT = mp.ROOT
EVENTS = ['oninput', 'onchange', 'onsubmit', 'onkeydown', 'onkeypress', 'onmouseenter',
          'onkeyup', 'onfocus', 'onblur', 'onmouseover', 'onmouseout', 'onload', 'onscroll']
SR_EVENTS = {'input', 'change', 'submit', 'keypress', 'mousemove'}
ATTR_RX = re.compile(r'\b(' + '|'.join(EVENTS) + r')(=\\"|=")([^"]*?)\\?"')
CALL_RX = re.compile(r"^(?:window\.)?([A-Za-z_$][\w$.]*)\((.*)\)$", re.S)
KEYENTER_RX = re.compile(r"^if\s*\(\s*event\.key\s*===\s*'Enter'\s*\)\s*\{?\s*([A-Za-z_$][\w$.]*)\(\s*\)\s*;?\s*\}?$")


def json_text_for(tok):
    """نص JSON لوسيط: حرفي أو ${} ديناميكي أو عنصر نائب this.* — أو None."""
    tok = tok.strip()
    if tok == "this.value": return '"__THIS_VALUE__"'
    if tok == "this.checked": return '"__THIS_CHECKED__"'
    if tok == "this": return '"__THIS__"'
    if tok == "event": return '"__EVENT__"'
    d = md.dyn_arg_token(tok)
    if d is not None:
        return d
    v = mp.parse_arg(tok)
    if isinstance(v, str) and v.startswith("__UNPARSED__:"):
        return None
    return json.dumps(v, ensure_ascii=False)


def build_args_json(raw):
    if not raw.strip():
        return "[]"
    toks = mp.split_top(raw, ",")
    parts = [json_text_for(t) for t in toks]
    if any(p is None for p in parts):
        return None
    return "[" + ", ".join(parts) + "]"


def convert_on(evname, expr):
    ev = evname[2:]
    e = expr.replace("\\'", "'").replace('\\"', '"').strip()
    # Enter-if (keydown/keypress)
    if ev in ("keydown", "keypress", "keyup"):
        m = KEYENTER_RX.match(e)
        if m:
            return f'data-sr-keyenter="{ev}|{m.group(1)}"'
        return None
    # onsubmit مركّب: event.preventDefault(); fn();
    m = re.match(r"^event\.preventDefault\(\);\s*([A-Za-z_$][\w$.]*)\(\s*\)\s*;?$", e)
    if m and ev == "submit":
        return f'data-sr-on="submit" data-sr-call="{m.group(1)}" data-sr-prevent'
    prevent = False
    if e.endswith("return false"):
        prevent = True
        e = e[: -len("return false")].strip().rstrip(";").strip()
    m = CALL_RX.match(e.rstrip(";").strip())
    if not m:
        return None
    fn, raw = m.group(1), m.group(2).strip()
    toks = mp.split_top(raw, ",") if raw else []
    has_thisprop = any(t.strip() in ("this.value", "this.checked") for t in toks)
    # هذا/مُدخل Enter + mouseenter يعالجهما موزّعنا
    if ev == "mouseenter":
        aj = build_args_json(raw)
        if aj is None: return None
        out = f'data-sr-mouseenter="{fn}"'
        if raw: out += f' data-sr-args="{aj.replace(chr(34), "&quot;")}"'
        return out
    if has_thisprop or "." in fn:
        aj = build_args_json(raw)
        if aj is None: return None
        out = f'data-sr-on="{ev}" data-sr-onvalue="{fn}" data-sr-onvalue-spec="{aj.replace(chr(34), "&quot;")}"'
        return out + (" data-sr-prevent" if prevent else "")
    if ev not in SR_EVENTS:
        return None
    out = f'data-sr-on="{ev}" data-sr-call="{fn}"'
    args, this_pos, has_event = [], None, False
    for i, t in enumerate(toks):
        t = t.strip()
        if t == "this":
            this_pos = i; continue
        if t == "event":
            has_event = True; continue
        jt = json_text_for(t)
        if jt is None: return None
        args.append(jt)
    if args:
        joined = "[" + ", ".join(args) + "]"
        out += f' data-sr-args="{joined.replace(chr(34), "&quot;")}"'
    if this_pos is not None:
        out += f' data-sr-this="{"first" if this_pos == 0 else "last"}"'
    if has_event:
        out += " data-sr-event"
    if prevent:
        out += " data-sr-prevent"
    return out


def process(path, apply):
    text = path.read_text(encoding="utf-8")
    stats = {"converted": 0, "skipped": []}
    in_script = {"v": False}

    def repl(m):
        evname, eq, expr = m.group(1), m.group(2), m.group(3)
        escaped = eq.startswith("=")
        attr = convert_on(evname, expr)
        if attr is None:
            stats["skipped"].append(f"{evname}={expr[:100]}")
            return m.group(0)
        # داخل <script>: حافظ على صيغة الهروب الأصلية. خارجها (HTML ثابت): اقتباسات نقية.
        if escaped and in_script["v"]:
            attr = attr.replace('"', '\\"')
        stats["converted"] += 1
        return attr

    def sub_segment(seg, script):
        in_script["v"] = script
        return ATTR_RX.sub(repl, seg)

    if path.suffix == ".html":
        parts, last = [], 0
        for sm in re.finditer(r"<script\b.*?</script>", text, flags=re.S | re.I):
            parts.append(sub_segment(text[last:sm.start()], False))
            parts.append(sub_segment(sm.group(0), True))
            last = sm.end()
        parts.append(sub_segment(text[last:], False))
        out = "".join(parts)
    else:
        in_script["v"] = True
        out = ATTR_RX.sub(repl, text)
    # صفحات HTML بلا وسوم المفوّض: احقن قبل آخر </body>
    if stats["converted"] > 0 and path.suffix == ".html" and "sr-csp-delegation.js" not in out:
        tags = ('<script src="./js/sr-events.js" defer></script>\n'
                '<script src="./js/' + mp.DELEG_JS + '" defer></script>\n')
        ms = list(re.finditer(r"</body>", out, re.I))
        if ms:
            out = out[: ms[-1].start()] + tags + out[ms[-1].start():]
        else:
            out += tags
    print(f"{path.relative_to(ROOT) if path.is_relative_to(ROOT) else path}: converted={stats['converted']} skipped={len(stats['skipped'])}")
    for s in stats["skipped"]:
        print(f"   SKIP: {s}")
    if apply and out != text:
        path.write_text(out, encoding="utf-8")
    return stats


def main():
    apply = "--apply" in sys.argv
    targets = [Path(a) for a in sys.argv[1:] if not a.startswith("--")]
    if not targets:
        targets = sorted(ROOT.glob("*.html")) + sorted((ROOT / "js").glob("*.js"))
    for t in targets:
        process(t if t.is_absolute() else ROOT / t, apply)


if __name__ == "__main__":
    main()
