# -*- coding: utf-8 -*-
"""
[Phase 2026-12-15 · CSP Delegation — المرحلة 2]
تحويل onclick= الثابتة في صفحات الجذر (demo.html, preview-hero-v2.html, ...)
إلى data-sr-call / data-sr-chain / data-sr-lang / data-sr-backdrop-call.

القواعد:
  - يُعالج المحتوى خارج كتل <script> فقط (قوالب JS.innerHTML تبقى لمرحلة لاحقة).
  - lang_pref -> data-sr-lang (العنصر <a href> يبقى هو التنقل).
  - if(event.target===this)FN() -> data-sr-backdrop-call="FN"
  - مركّبات (; ) -> data-sr-chain بنفس ترتيب index.html المُرحَّل سابقًا.
  - استدعاءات بسيطة fn(args) -> data-sr-call + data-sr-args (JSON)،
    this -> data-sr-this=first|last، event أخيرًا -> data-sr-event،
    return false -> data-sr-prevent.
  - ما لا يُفهم يُترك كما هو ويُبلَّغ في وضع --check.
يضيف وسم sr-csp-delegation.js بعد sr-events.js إن غاب.
الاستعمال: python scripts/migrate_phase2.py [--apply] [file ...]
"""
import json
import re
import sys
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
TARGETS = [ROOT / "demo.html", ROOT / "preview-hero-v2.html"]
DELEG_JS = "sr-csp-delegation.js?v=20261214a"

LANG_RE = re.compile(r"try\{localStorage\.setItem\('sr_lang_pref','([a-z\-]+)'\);\}\s*catch\(e\)\{\}")
BACKDROP_RE = re.compile(r"^if\s*\(\s*event\.target\s*===\s*this\s*\)\s*([A-Za-z_$][\w$]*)\(\s*\)\s*;?$")
SIMPLE_RE = re.compile(r"^(?:window\.)?([A-Za-z_$][\w$]*)\((.*)\)$", re.S)
HREF_HASH_RE = re.compile(r"^window\.location\.href\s*=\s*'#([^']*)'$")
HIDE_RE = re.compile(r"^document\.getElementById\('([^']+)'\)\.style\.display\s*=\s*'none'$")
COPY_RE = re.compile(r"^navigator\.clipboard\.writeText\(document\.getElementById\('([^']+)'\)\.(textContent|innerText)\)$")
SCROLLTOP_RE = re.compile(r"^window\.scrollTo\(\{top:\s*0,\s*behavior:\s*'smooth'\}\)$")


def split_top(s, sep):
    """تقسيم عند فاصل في المستوى الأعلى (خارج الاقتباسات والأقواس)."""
    out, cur, depth, q, esc = [], [], 0, None, False
    for ch in s:
        if esc:
            cur.append(ch); esc = False; continue
        if ch == "\\" and q:
            cur.append(ch); esc = True; continue
        if q:
            cur.append(ch)
            if ch == q: q = None
            continue
        if ch in "'\"`":
            q = ch; cur.append(ch); continue
        if ch in "([{": depth += 1
        elif ch in ")]}": depth -= 1
        if ch == sep and depth == 0:
            out.append("".join(cur)); cur = []; continue
        cur.append(ch)
    out.append("".join(cur))
    return out


def parse_arg(tok):
    tok = tok.strip()
    if len(tok) >= 2 and tok[0] in "'\"" and tok[-1] == tok[0]:
        body = tok[1:-1]
        # فك هروب JS الشائعة بأمان
        body = body.replace("\\'", "'").replace('\\"', '"').replace("\\\\", "\\").replace("\\n", "\n")
        return body
    if re.fullmatch(r"-?\d+(\.\d+)?", tok):
        return float(tok) if "." in tok else int(tok)
    if tok == "true": return True
    if tok == "false": return False
    if tok == "null": return None
    return "__UNPARSED__:" + tok


def convert_simple(expr):
    """expr -> (fn, args, this_pos, has_event, prevent) أو None."""
    expr = expr.strip().rstrip(";").strip()
    prevent = False
    if expr.endswith("return false"):
        prevent = True
        expr = expr[: -len("return false")].strip().rstrip(";").strip()
    m = SIMPLE_RE.match(expr)
    if not m:
        return None
    fn, raw = m.group(1), m.group(2).strip()
    args, this_pos, has_event = [], None, False
    if raw:
        toks = split_top(raw, ",")
        for i, t in enumerate(toks):
            t = t.strip()
            if t == "this":
                if this_pos is not None: return None
                this_pos = i; continue
            if t == "event":
                if i != len(toks) - 1: return None
                has_event = True; continue
            v = parse_arg(t)
            if isinstance(v, str) and v.startswith("__UNPARSED__:"):
                return None
            args.append(v)
    return fn, args, this_pos, has_event, prevent


def chain_token(seg):
    seg = seg.strip()
    if SCROLLTOP_RE.match(seg): return "__scrollToTop__"
    m = HREF_HASH_RE.match(seg)
    if m: return "__scrollTo__:" + m.group(1)
    m = HIDE_RE.match(seg)
    if m: return "__hideBanner__:" + m.group(1)
    m = COPY_RE.match(seg)
    if m: return ("__copyText__:" if m.group(2) == "textContent" else "__copyInner__:") + m.group(1)
    if seg == "testimonialSwiper.slidePrev()": return "__swiper_prev__"
    if seg == "testimonialSwiper.slideNext()": return "__swiper_next__"
    m = re.match(r"^([A-Za-z_$][\w$]*)\(currentActiveSoftware \? .*\)$", seg, re.S)
    if m: return "__currentSoftware__:" + m.group(1)
    m = re.match(r"^navigator\.clipboard\.writeText\(('([^']*)'|\"([^\"]*)\")\)$", seg)
    if m:
        lit = m.group(2) if m.group(2) is not None else m.group(3)
        return "__copyLiteral__:" + quote(lit, safe="")
    m = re.match(r"^document\.getElementById\('([^']+)'\)\.classList\.remove\('active'\)$", seg)
    if m: return "__closeByClass__:" + m.group(1)
    if seg == "location.reload()": return "__reload__"
    m = re.match(r"^([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)\((.*)\)$", seg, re.S)
    if m and m.group(1) not in ("document", "window", "navigator", "testimonialSwiper"):
        inner = m.group(3).strip()
        if inner == "": return f"__method__:{m.group(1)}.{m.group(2)}"
        if inner == "this": return f"__method__:{m.group(1)}.{m.group(2)}|this"
        return None
    r = convert_simple(seg)
    if r is None: return None
    fn, args, this_pos, has_event, _ = r
    if fn == "alert" and len(args) == 1 and isinstance(args[0], str):
        return "__alert__:" + quote(args[0], safe="")
    if this_pos is not None:
        return None  # السلاسل لا تحمل this إلا كـ __THIS__ وحيد (غير مستخدم حاليًا)
    if has_event:
        if not args: return fn + ":__EVENT__"
        return None
    if not args: return fn
    if len(args) == 1 and isinstance(args[0], str) and "," not in args[0] and ":" not in args[0]:
        return fn + ":" + args[0]
    return None


def convert(expr):
    """-> attr string أو None إن تعذر التحويل."""
    e = expr.strip()
    m = LANG_RE.fullmatch(e)
    if m:
        return f'data-sr-lang="{m.group(1)}"'
    m = BACKDROP_RE.match(e)
    if m:
        return f'data-sr-backdrop-call="{m.group(1)}"'
    m = re.match(r"^window\.([A-Za-z_$][\w$]*) && window\.\1\(\)\s*;?$", e)
    if m:
        return f'data-sr-call="{m.group(1)}"'
    # مركّبة؟
    segs = split_top(e, ";")
    segs = [s.strip() for s in segs if s.strip() and s.strip() != "return false"]
    if len(segs) > 1:
        toks = []
        for s in segs:
            if s == "closeMobileMenu(); openLogoLightbox(event)":
                toks += ["closeMobileMenu", "openLogoLightbox:__EVENT__"]; continue
            t = chain_token(s)
            if t is None: return None
            toks.append(t)
        return f'data-sr-chain="{" , ".join(toks).replace(" ,", ",")}"'
    if len(segs) == 1:
        t = chain_token(segs[0])
        if t is not None and t.startswith("__"):
            return f'data-sr-chain="{t}"'
    r = convert_simple(e)
    if r is None: return None
    fn, args, this_pos, has_event, prevent = r
    if fn == "alert":
        return None  # alert وحده عبر السلسلة حتى يُمنع الافتراضي افتراضيًا
    out = [f'data-sr-call="{fn}"']
    if args:
        js = json.dumps(args, ensure_ascii=False).replace('"', "&quot;")
        out.append(f'data-sr-args="{js}"')
    if this_pos is not None:
        out.append(f'data-sr-this="{"first" if this_pos == 0 else "last"}"')
    if has_event:
        out.append("data-sr-event")
    if prevent:
        out.append("data-sr-prevent")
    return " ".join(out)


def process_segment(seg_text):
    stats = {"converted": 0, "skipped": []}
    def repl(m):
        attr = convert(m.group(1))
        if attr is None:
            stats["skipped"].append(m.group(1)[:120])
            return m.group(0)
        stats["converted"] += 1
        return attr
    new = re.sub(r'onclick="([^"]*)"', repl, seg_text)
    return new, stats


def process_file(path, apply):
    text = path.read_text(encoding="utf-8")
    parts = re.split(r"(<script.*?</script>)", text, flags=re.S)
    total = {"converted": 0, "skipped": []}
    for i, part in enumerate(parts):
        if part.startswith("<script"):
            continue
        new, st = process_segment(part)
        total["converted"] += st["converted"]
        total["skipped"] += st["skipped"]
        parts[i] = new
    out = "".join(parts)
    # حقن وسوم المفوّضين عند الحاجة (فقط إن حُوّل شيء فعلي في هذه الصفحة)
    if total["converted"] > 0:
        if "sr-events.js" not in out:
            tags = ('<script src="./js/sr-events.js" defer></script>\n'
                    '<script src="./js/' + DELEG_JS + '" defer></script>\n')
            if re.search(r"</body>", out, re.I):
                # آخر </body> فقط — قد تظهر </body> داخل سلاسل JS
                matches = list(re.finditer(r"</body>", out, re.I))
                m_last = matches[-1]
                out = out[: m_last.start()] + tags + out[m_last.start():]
            else:
                out += tags
            total["converted"] += 2
        elif "sr-csp-delegation.js" not in out:
            out, n = re.subn(r'(<script[^>]*src="[^"]*sr-events\.js[^"]*"[^>]*></script>)',
                             r'\1\n<script src="./js/' + DELEG_JS + '" defer></script>', out, count=1)
            if n: total["converted"] += 1
    if apply and out != text:
        path.write_text(out, encoding="utf-8")
    return total


def main():
    apply = "--apply" in sys.argv
    targets = [Path(a) for a in sys.argv[1:] if not a.startswith("--")] or TARGETS
    for t in targets:
        st = process_file(t if t.is_absolute() else ROOT / t, apply)
        print(f"{t.name}: converted={st['converted']} skipped={len(st['skipped'])}")
        for s in st["skipped"]:
            print(f"   SKIP: {s}")


if __name__ == "__main__":
    main()
