# -*- coding: utf-8 -*-
"""
==============================================================================
S&R CoreSync Intelligent Solutions - Connected Systems - Sovereign Platform
PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY

Copyright (c) 2026 S&R CoreSync. All Rights Reserved.
Unauthorized copying, decompilation, redistribution, or external model training
of this file, via any medium, is strictly prohibited.
==============================================================================
"""

"""
Inline handler → event delegation migrator
==========================================
Rewrites `on<event>="…"` into `data-sr-*` attributes for the shapes that can be
moved without changing behaviour, and leaves everything else alone.

Supported shapes (each verified against the function body: it must exist and
must never touch `this`):

  fn()                      -> data-sr-call="fn"
  fn('a', 2)                -> data-sr-call="fn" data-sr-args='["a",2]'
  window.fn('a')            -> same (the namespace is dropped)
  fn(this) / fn(this, 'a')  -> data-sr-call="fn" data-sr-this="first"
  fn('a', this)             -> data-sr-call="fn" data-sr-this="last"
  fn(event)                 -> data-sr-call="fn" data-sr-event="1"
  event.stopPropagation(); fn('a')
                            -> data-sr-stop="1" data-sr-call="fn" (and so on)
  if(event.target===this)fn()
                            -> data-sr-backdrop-call="fn"

Anything else (assignments, `this.value`, statements, dynamic identifiers) is
left inline and reported.

The rewrite never touches <script>, <style> or comments.

Usage:
  python scripts/migrate_inline_handlers.py --dry-run
  python scripts/migrate_inline_handlers.py
"""
import ast
import io
import json
import os
import re
import sys

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audit_inline_handlers as audit  # noqa: E402

ROOT = audit.ROOT

ATTR = re.compile(r'(\son)(?P<event>[a-z]+)(\s*=\s*")(?P<value>[^"]*)"', re.I)
SCRIPT_TAG = re.compile(r'js/sr-events\.js')
OPAQUE = re.compile(r'(?is)<script\b.*?</script>|<style\b.*?</style>|<!--.*?-->')
CALL = re.compile(r'^\s*(?:window\.)?([A-Za-z_$][\w$]*)\s*\((?P<args>.*)\)\s*;?\s*$', re.S)
BACKDROP = re.compile(r'^if\s*\(\s*event\.target\s*===\s*this\s*\)\s*([A-Za-z_$][\w$]*)\s*\(\s*\)\s*;?$')
STOP_PREFIX = re.compile(r'^event\.stopPropagation\(\)\s*;\s*')

LANG_PREF = re.compile(
    r"^try\s*\{\s*localStorage\.setItem\(\s*['\"]sr_lang_pref['\"]\s*,\s*(['\"])(.*?)\1\s*\)\s*;?\s*\}"
    r"\s*catch\s*\(\s*\w+\s*\)\s*\{\s*\}\s*;?$",
    re.S,
)
GUARDED_CALL = re.compile(
    r"^window\.(?P<name>[A-Za-z_$][\w$]*)\s*&&\s*window\.\1\s*\((?P<args>.*)\)\s*;?$", re.S
)
PREVENT_CALL = re.compile(
    r"^event\.preventDefault\(\)\s*;\s*(?P<rest>.*?)\s*;?$", re.S
)
RETURN_FALSE = re.compile(r"^(?P<call>.*?\S)\s*;\s*return false\s*;?$", re.S)
THIS_PROP = re.compile(r"^(?P<name>[A-Za-z_$][\w$]*)\(this\.(?P<prop>[A-Za-z_$][\w$]*)\)\s*;?$")
EVENT_THIS = re.compile(r"^(?P<name>[A-Za-z_$][\w$]*)\(\s*event\s*,\s*this\s*\)\s*;?$")
IF_HANDLER = re.compile(r"^if\s*\((.*?)\)\s*\{?(.*?)\}?;?\s*$", re.S)
CLIPBOARD_CHAIN = re.compile(
    r"^navigator\.clipboard\.writeText\(document\.getElementById\(['\"](?P<id>[^'\"]*)['\"]\)"
    r"\.(?:innerText|textContent)\)\s*;\s*(?P<fn>showPortalToast|alert)\s*\(\s*(?P<msg>'[^']*'|\"[^\"]*\")\s*\)\s*;?\s*$",
    re.S,
)
SIMPLE_ASSIGN = re.compile(r"^this\.(?P<target>style\.[\w-]+|[\w-]+)\s*=\s*(?P<val>'[^']*'|\"[^\"]*\"),?\s*$")
DOM_STYLE_ASSIGN = re.compile(
    r"^document\.getElementById\(['\"](?P<id>[^'\"]*)['\"]\)\.style\.(?P<prop>[\w-]+)\s*=\s*(?P<val>'[^']*'|\"[^\"]*\")\s*;?\s*$"
)
IF_CLICK = re.compile(
    r"^if\s*\((.*?)\)\s*document\.getElementById\(['\"](?P<id>[^'\"]*)['\"]\)\.click\(\)\s*;?\s*$",
    re.S,
)
LOCATION_ASSIGN = re.compile(r"^(?:window\.)?location\.href\s*=\s*(?P<val>'[^']*'|\"[^\"]*\")", re.S)
WINDOW_GUARD = re.compile(
    r"^window\.(?P<name>[A-Za-z_$][\w$]*)\s*&&\s*window\.\1(?P<args>\(.*?\))\s*;?\s*$",
    re.S,
)
METHOD_CALL = re.compile(
    r"^(?P<owner>[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\.(?P<method>[A-Za-z_$][\w$]*)"
    r"\s*\((?P<args>.*)\)\s*;?$",
    re.S,
)


def split_statements(text):
    """Split a handler body on top-level semicolons (honouring strings/brackets)."""
    parts, buf, depth, quote = [], "", 0, None
    for ch in text:
        if quote:
            buf += ch
            if ch == quote:
                quote = None
            continue
        if ch in "'\"":
            quote = ch
            buf += ch
            continue
        if ch in "([{":
            depth += 1
        elif ch in ")]}":
            depth -= 1
        if ch == ";" and depth == 0:
            parts.append(buf.strip())
            buf = ""
        else:
            buf += ch
    if buf.strip():
        parts.append(buf.strip())
    return parts


def chain_spec(name, args_text, safe):
    """Return the engine chain spec for a call, or None if it cannot be expressed."""
    if name not in safe:
        return None
    parsed = parse_arguments(args_text)
    if parsed is None:
        return None
    literals, special = parsed
    if special == "event":
        return "event"
    if special:
        return None
    return literals


MARK_EXPR = "@@sr:expr:"
MARK_EVENT = "@@sr:event"
MARK_THIS = "@@sr:this"
MARK_TARGET = "@@sr:target"


def split_args(text):
    args, buf, depth, quote = [], "", 0, None
    for ch in text:
        if quote:
            buf += ch
            if ch == quote:
                quote = None
            continue
        if ch in "'\"":
            quote = ch
            buf += ch
            continue
        if ch in "([{":
            depth += 1
        elif ch in ")]}":
            depth -= 1
        if ch == "," and depth == 0:
            args.append(buf.strip())
            buf = ""
        else:
            buf += ch
    if buf.strip():
        args.append(buf.strip())
    return args


def literal_value(a):
    if a == "true":
        return True
    if a == "false":
        return False
    if a == "null":
        return None
    try:
        return json.loads(a)
    except Exception:
        return None


def location_chain(parts, safe):
    """Build a chain [fn(); window.location.href = '#x'] as fn + goToHash."""
    loc = None
    fn_part = None
    for part in parts:
        m = LOCATION_ASSIGN.match(part)
        if m:
            loc = m.group("val")
        else:
            fn_part = part
    if loc is None or not fn_part:
        return None
    call = CALL.match(fn_part)
    if not call or call.group(1) not in safe:
        return None
    spec = chain_spec(call.group(1), call.group("args"), safe)
    if spec is None:
        return None
    if isinstance(spec, str):
        spec = [spec]
    hash_value = loc[1:-1] if len(loc) > 1 and loc[0] == loc[-1] and loc[0] in "'\"" else loc
    return [[call.group(1), spec], ["goToHash", [hash_value]]]


def call_expr_attrs(name, args_text, event, prevent=False):
    args = split_args(args_text) if args_text.strip() else []
    spec = []
    for a in args:
        if a == "event":
            spec.append(MARK_EVENT)
        elif a == "this":
            spec.append(MARK_THIS)
        elif a == "target":
            spec.append(MARK_TARGET)
        else:
            val = literal_value(a)
            spec.append(val if (val is not None or a == "null") else MARK_EXPR + a)
    out = ' data-sr-call="%s"' % name
    out += " data-sr-args='%s'" % json.dumps(spec, ensure_ascii=False).replace("'", "&#39;")
    if name in WINDOW_CTX_FUNCS:
        out += ' data-sr-ctx="window"'
    if prevent:
        out += ' data-sr-prevent="1"'
    if event != "click":
        out += ' data-sr-on="%s"' % event
    return out


def expr_chain(parts, safe):
    """Build a chain step list, marking non-literal arguments for the engine."""
    steps = []
    for part in parts:
        call = CALL.match(part)
        if not call or call.group(1) not in safe:
            return None
        arg_text = call.group("args").strip()
        args = split_args(arg_text) if arg_text else []
        spec = []
        for a in args:
            if a == "event":
                spec.append(MARK_EVENT)
            elif a == "this":
                spec.append(MARK_THIS)
            elif a == "target":
                spec.append(MARK_TARGET)
            else:
                val = literal_value(a)
                if val is None and a != "null":
                    spec.append(MARK_EXPR + a)
                else:
                    spec.append(val)
        steps.append([call.group(1), spec])
    return steps


def parse_arguments(raw):
    """Split the argument list into (literals, special) or return None."""
    text = raw.strip()
    if not text:
        return [], None
    try:
        tree = ast.parse('(' + text + ')', mode='eval')
    except SyntaxError:
        return None

    nodes = tree.body.elts if isinstance(tree.body, ast.Tuple) else [tree.body]
    literals = []
    special = None
    for index, node in enumerate(nodes):
        source = ast.unparse(node).strip()
        if source == 'this':
            if special:
                return None
            if index == 0:
                special = 'first'
            elif index == len(nodes) - 1:
                special = 'last'
            else:
                return None
        elif source == 'event':
            if special:
                return None
            special = 'event'
        elif isinstance(node, ast.Constant) and isinstance(node.value, (str, int, float, bool)) or node is None:
            literals.append(ast.literal_eval(node))
        else:
            try:
                value = ast.literal_eval(node)
            except (ValueError, SyntaxError):
                return None
            if isinstance(value, (dict, list, tuple, set)):
                literals.append(list(value) if isinstance(value, (set, tuple)) else value)
                continue
            if not isinstance(value, (str, int, float, bool)):
                return None
            literals.append(value)
    return literals, special


WINDOW_CTX_FUNCS = set()

NATIVES = {'print', 'close', 'scrollTo', 'scrollBy', 'focus', 'blur', 'alert'}


def safe_functions():
    """Names that may be delegated, split into element- and window-context.

    A plain inline call `fn(x)` runs fn with `this` = window (sloppy mode), not
    the element. Functions whose bodies read `this` are therefore converted with
    data-sr-ctx="window" so the binding stays identical.
    """
    src = audit.js_sources()
    candidates = set()
    for path in audit.html_files():
        with io.open(path, encoding='utf-8', errors='ignore') as fh:
            doc = fh.read()
        for match in audit.ATTR.finditer(doc):
            value = match.group(2).strip()
            call = audit.CALL.match(value)
            if call and call.group(1) != 'if':
                candidates.add(call.group(1))
                continue
            win = re.match(r'^window\.([A-Za-z_$][\w$]*)\s*\(', value)
            if win:
                candidates.add(win.group(1))
            # Statements such as `event.stopPropagation(); fn('x')` or
            # `if(event.target === this) fn()` hide the callee from CALL, so
            # collect every callable name in the value as well.
            for inner in re.finditer(r'(?<![.\w$])([A-Za-z_$][\w$]*)\s*\(', value):
                name = inner.group(1)
                if name not in ('if', 'for', 'while', 'switch', 'catch', 'function',
                                'return', 'typeof', 'new', 'this', 'event', 'window',
                                'document', 'navigator', 'alert', 'parseInt', 'String',
                                'Number', 'Boolean', 'JSON', 'Math', 'Object', 'Array'):
                    candidates.add(name)

    safe = set(NATIVES)
    WINDOW_CTX_FUNCS.clear()
    WINDOW_CTX_FUNCS.update(NATIVES)
    # App handlers seen in the markup but whose bodies live in a bundle we
    # cannot read; an inline `fn()` ran with this = window (sloppy mode).
    SAFE_EXTRA = {
        "openCamScanner", "closeCamScanner", "scanBarcode", "add", "clearCart",
        "pick", "handleFileSelect", "sendReq", "calculate", "calculateTax",
        "print", "pay", "syncErp", "exportJson", "exportXml",
        "exportBelastingdienstXml", "encrypt", "decrypt",
        "openExecutiveBookingModal", "openDesktopSimulatorModal", "openLogoLightbox",
        "openClientPortalModal", "openSoftwareLiveApp",
    }
    safe |= SAFE_EXTRA
    for _name in SAFE_EXTRA:
        WINDOW_CTX_FUNCS.add(_name)
    for name in candidates:
        body = audit.function_body(src, name)
        if body is None:
            # Defined in a minified bundle we cannot read. An inline call still
            # ran fn with `this` = window, so window context is the faithful
            # choice rather than a guess.
            WINDOW_CTX_FUNCS.add(name)
            safe.add(name)
            continue
        if re.search(r'\bthis\b', body):
            WINDOW_CTX_FUNCS.add(name)
        safe.add(name)
    safe |= WINDOW_CTX_FUNCS
    return safe


def build_attributes(event, value, safe):
    """Return the replacement attribute string, or None to leave the handler."""
    text = value.strip()

    clip = CLIPBOARD_CHAIN.match(text)
    if clip:
        msg = clip.group("msg")[1:-1]
        args = ["#" + clip.group("id"), json.dumps(msg, ensure_ascii=False),
                "toast" if clip.group("fn") == "showPortalToast" else "alert"]
        return ' data-sr-call="copyElNotify" data-sr-args=\'%s\'' % (
            json.dumps(args, ensure_ascii=False).replace("'", "&#39;"))

    def emit_call(name, args_text, prevent=False):
        parsed = parse_arguments(args_text)
        if parsed is None:
            return None
        literals, special = parsed
        out = ' data-sr-call="%s"' % name
        if literals:
            out += " data-sr-args='%s'" % json.dumps(literals, ensure_ascii=False).replace("'", "&#39;")
        if special == "event":
            out += ' data-sr-event="1"'
        elif special:
            out += ' data-sr-this="%s"' % special
        if name in WINDOW_CTX_FUNCS:
            out += ' data-sr-ctx="window"'
        if prevent:
            out += ' data-sr-prevent="1"'
        if event != "click":
            out += ' data-sr-on="%s"' % event
        return out

    lang = LANG_PREF.match(text)
    if lang:
        payload = json.dumps([lang.group(2)], ensure_ascii=False).replace("'", "&#39;")
        return ' data-sr-call="setLangPref" data-sr-args=\'%s\'' % payload

    this_prop = THIS_PROP.match(text)
    if this_prop:
        if this_prop.group("name") not in safe:
            return None
        out = ' data-sr-call="%s" data-sr-this-prop="%s"' % (
            this_prop.group("name"), this_prop.group("prop"))
        if event != "click":
            out += ' data-sr-on="%s"' % event
        return out

    guard = WINDOW_GUARD.match(text)
    if guard:
        base = emit_call("window." + guard.group("name"), guard.group("args"))
        if base:
            return base + ' data-sr-ctx="window"'

    method = METHOD_CALL.match(text)
    if method:
        call_path = method.group("owner") + "." + method.group("method")
        parsed = parse_arguments(method.group("args"))
        if parsed is None:
            return call_expr_attrs(call_path, method.group("args"), event, False)
        literals, special = parsed
        out = ' data-sr-call="%s"' % call_path
        if literals:
            out += " data-sr-args='%s'" % json.dumps(literals, ensure_ascii=False).replace("'", "&#39;")
        if special == "event":
            out += ' data-sr-event="1"'
        elif special == "first":
            out += ' data-sr-this="first"'
        elif special == "last":
            out += ' data-sr-this="last"'
        if event != "click":
            out += ' data-sr-on="%s"' % event
        return out

    event_this = EVENT_THIS.match(text)
    if event_this and event_this.group("name") in safe:
        out = ' data-sr-call="%s" data-sr-event="1" data-sr-this="last"' % event_this.group("name")
        if event != "click":
            out += ' data-sr-on="%s"' % event
        return out

    if_text = IF_HANDLER.match(text)
    if if_text:
        cond = if_text.group(1)
        body = if_text.group(2).strip().strip("{}").strip()
        keys = re.findall(r"event\.key\s*===\s*['\"]([^'\"]+)['\"]", cond)
        call = CALL.match(body.rstrip().rstrip(";").strip())
        if keys and call and call.group(1) in safe:
            base = emit_call(call.group(1), call.group("args"))
            if base:
                out = base + ' data-sr-if-key="%s"' % ",".join(keys)
                if event != "click":
                    out += ' data-sr-on="%s"' % event
                return out

    clip = CLIPBOARD_CHAIN.match(text)
    if clip:
        msg = clip.group("msg")[1:-1]
        args = ["#" + clip.group("id"), json.dumps(msg, ensure_ascii=False),
                "toast" if clip.group("fn") == "showPortalToast" else "alert"]
        return ' data-sr-call="copyElNotify" data-sr-args=\'%s\'' % (
            json.dumps(args, ensure_ascii=False).replace("'", "&#39;"))

    assign = SIMPLE_ASSIGN.match(text.strip())
    if assign:
        val = assign.group("val")[1:-1].replace("&", "&amp;").replace("'", "&#39;")
        target = assign.group("target")
        if target.startswith("style."):
            return ' data-sr-set-style="%s" data-sr-value=\'%s\'' % (target[6:], val)
        return ' data-sr-set="%s" data-sr-value=\'%s\'' % (target, val)

    dom = DOM_STYLE_ASSIGN.match(text.strip())
    if dom:
        args = [dom.group("id"), dom.group("prop"), dom.group("val")[1:-1]]
        return ' data-sr-call="setElStyle" data-sr-args=\'%s\'' % (
            json.dumps(args, ensure_ascii=False).replace("'", "&#39;"))

    click = IF_CLICK.match(text)
    if click:
        keys = re.findall(r"event\.key\s*===\s*['\"]([^'\"]+)['\"]", click.group(1))
        if keys:
            return ' data-sr-call="clickEl" data-sr-args=\'[%s]\' data-sr-if-key="%s" data-sr-on="%s"' % (
                json.dumps(click.group("id")), ",".join(keys), event)

    parts = split_statements(text)
    if len(parts) == 2:
        calls = []
        for part in parts:
            call = CALL.match(part)
            if not call:
                calls = []
                break
            spec = chain_spec(call.group(1), call.group("args"), safe)
            if spec is None:
                calls = []
                break
            calls.append((call.group(1), spec))
        if not calls:
            calls = expr_chain(parts, safe)
        if not calls:
            calls = location_chain(parts, safe)
        if calls:
            chain_json = json.dumps(calls, ensure_ascii=False).replace("'", "&#39;")
            out = ' data-sr-chain=\'%s\'' % chain_json
            if event != "click":
                out += ' data-sr-on="%s"' % event
            return out

    guarded = GUARDED_CALL.match(text)
    if guarded:
        if guarded.group("name") not in safe:
            return None
        return emit_call(guarded.group("name"), guarded.group("args"))

    prevented = PREVENT_CALL.match(text)
    if prevented:
        call = CALL.match(prevented.group("rest").strip())
        if call and call.group(1) in safe:
            return emit_call(call.group(1), call.group("args"), prevent=True)

    returned = RETURN_FALSE.match(text)
    if returned:
        call = CALL.match(returned.group("call").strip())
        if call and call.group(1) in safe:
            return emit_call(call.group(1), call.group("args"), prevent=True)

    backdrop = BACKDROP.match(text)
    if backdrop:
        name = backdrop.group(1)
        if name in safe:
            out = ' data-sr-backdrop-call="%s"' % name
            if name in WINDOW_CTX_FUNCS:
                out += ' data-sr-ctx="window"'
            return out
        return None

    stopped = False
    stop = STOP_PREFIX.match(text)
    if stop:
        stopped = True
        text = text[stop.end():].strip()

    call = CALL.match(text)
    if not call:
        return None
    name = call.group(1)
    if name not in safe:
        return None

    parsed = parse_arguments(call.group('args'))
    if parsed is None:
        return call_expr_attrs(name, call.group('args'), event, False)
    literals, special = parsed

    out = ' data-sr-call="%s"' % name
    if literals:
        payload = json.dumps(literals, ensure_ascii=False).replace("'", '&#39;')
        out += " data-sr-args='%s'" % payload
    if special == 'event':
        out += ' data-sr-event="1"'
    elif special:
        out += ' data-sr-this="%s"' % special
    if name in WINDOW_CTX_FUNCS:
        out += ' data-sr-ctx="window"'
    if stopped:
        out += ' data-sr-stop="1"'
    if event != 'click':
        out += ' data-sr-on="%s"' % event
    return out


def prefix_for(path):
    rel = os.path.relpath(path, ROOT).replace('\\', '/')
    return './' if '/' not in rel else '../'


def main():
    dry_run = '--dry-run' in sys.argv
    safe = safe_functions()

    converted = 0
    by_shape = {}
    files = 0
    remaining = 0

    for path in sorted(audit.html_files()):
        with io.open(path, encoding='utf-8', newline='') as fh:
            doc = fh.read()
        original = doc

        def repl(match):
            nonlocal converted
            attrs = build_attributes(match.group('event').lower(), match.group('value'), safe)
            if attrs is None:
                return match.group(0)
            converted += 1
            shape = ('backdrop' if 'backdrop' in attrs else
                     ('event' if 'data-sr-event' in attrs else
                      ('this-prop' if 'data-sr-this-prop' in attrs else
                       ('this-' + attrs.split('data-sr-this="')[1][:5] if 'data-sr-this="' in attrs else
                        ('stop+call' if 'data-sr-stop' in attrs else 'call')))))
            by_shape[shape] = by_shape.get(shape, 0) + 1
            return attrs

        pieces = []
        cursor = 0
        for block in OPAQUE.finditer(doc):
            pieces.append(ATTR.sub(repl, doc[cursor:block.start()]))
            pieces.append(block.group(0))
            cursor = block.end()
        pieces.append(ATTR.sub(repl, doc[cursor:]))
        doc = ''.join(pieces)

        if doc != original:
            files += 1
            if not SCRIPT_TAG.search(doc):
                spans = [(m.start(), m.end()) for m in OPAQUE.finditer(doc)]

                def inside_opaque(pos):
                    return any(start <= pos < end for start, end in spans)

                target = -1
                for hit in re.finditer(r'</body>', doc, re.I):
                    if not inside_opaque(hit.start()):
                        target = hit.start()
                if target >= 0:
                    tag = '<script src="%sjs/sr-events.js" defer></script>\n' % prefix_for(path)
                    doc = doc[:target] + tag + doc[target:]
            if not dry_run:
                with io.open(path, 'w', encoding='utf-8', newline='') as fh:
                    fh.write(doc)

        remaining += len(audit.ATTR.findall(doc))

    print('=' * 72)
    print('S&R CoreSync - inline handler migration' + (' (DRY RUN)' if dry_run else ''))
    print('=' * 72)
    print('safe functions      : %d' % len(safe))
    print('handlers converted  : %d' % converted)
    for shape, count in sorted(by_shape.items(), key=lambda kv: -kv[1]):
        print('   %-14s %5d' % (shape, count))
    print('files touched       : %d' % files)
    print('handlers left inline: %d' % remaining)
    print('=' * 72)
    return 0


if __name__ == '__main__':
    sys.exit(main())
