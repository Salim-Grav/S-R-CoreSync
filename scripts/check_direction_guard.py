# -*- coding: utf-8 -*-
"""Direction guard: a physical CSS rule must have a mirror, or it stays in the baseline.

Arabic, Sorani and Kurmanji pages carry `dir="rtl"`. The browser does not mirror
`text-align: left`, `float: left`, `margin-left`, `left` or a corner radius: a rule
written once for the Latin layout keeps pointing the same way on the Arabic page.
This walks the stylesheets the site actually serves, pairs every declaration with
its innermost selector, and counts the ones whose selector appears nowhere inside a
`[dir="rtl"]` / `:dir(rtl)` block and which are not written logically already.

It does not try to reach zero: the current 600-odd hits include vendored bundles
and deliberate asymmetry, and rewriting them blind on 29 pages would be a visual
gamble. It fails on *growth* instead - so a new `margin-left` cannot slip in
without someone deciding to mirror it or to record it in the baseline.

Usage:
    python scripts/check_direction_guard.py            # compare against baseline
    python scripts/check_direction_guard.py --update   # rewrite the baseline
    python scripts/check_direction_guard.py --report   # full list, no verdict
"""
from __future__ import annotations

import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSS_DIR = os.path.join(ROOT, 'css')
BASELINE = os.path.join(ROOT, 'docs', 'direction-baseline.json')

# Generated, minified or third-party: we do not edit these, and their asymmetry is
# their author's decision. Counting them would drown the signal from our own rules.
VENDOR = {
    'dananajmah-bundle.min.css',
    'tailwind.generated.css',
    'bootstrap.min.css',
    'all.min.css',
}

PHYSICAL = {
    'left', 'right',
    'margin-left', 'margin-right',
    'padding-left', 'padding-right',
    'border-left', 'border-right',
    'border-left-width', 'border-right-width',
    'border-left-color', 'border-right-color',
    'border-left-style', 'border-right-style',
    'border-top-left-radius', 'border-top-right-radius',
    'border-bottom-left-radius', 'border-bottom-right-radius',
    'background-position-x',
}
DIRECTIONAL_VALUE = {
    'text-align': {'left', 'right'},
    'float': {'left', 'right'},
    'background-position-x': {'left', 'right'},
}


def strip_comments(text: str) -> str:
    return re.sub(r'/\*.*?\*/', '', text, flags=re.S)


def declarations(text: str):
    """(selector_chain, prop, value) for every declaration, nesting-aware.

    Semicolons inside quotes or parentheses (data URIs, `content: ";"`) do not end
    a declaration, and a rule nested in @media keeps its own selector as the last
    entry of the chain.
    """
    out = []
    stack: list[str] = []
    buf: list[str] = []
    quote = ''
    depth = 0

    for ch in text:
        if quote:
            buf.append(ch)
            if ch == quote:
                quote = ''
            continue
        if ch in '"\'':
            quote = ch
            buf.append(ch)
            continue
        if ch == '(':
            depth += 1
        elif ch == ')':
            depth = max(0, depth - 1)

        if ch == '{' and depth == 0:
            stack.append(''.join(buf).strip())
            buf = []
        elif ch == '}' and depth == 0:
            if stack:
                stack.pop()
            buf = []
        elif ch == ';' and depth == 0:
            if stack:
                decl = ''.join(buf).strip()
                if ':' in decl:
                    prop, _, value = decl.partition(':')
                    out.append((stack[:], prop.strip().lower(), value.strip()))
            buf = []
        else:
            buf.append(ch)
    return out


def is_rtl_selector(chain) -> bool:
    joined = ' '.join(chain)
    return ('[dir="rtl"]' in joined or "[dir='rtl']" in joined
            or '[dir=rtl]' in joined or ':dir(rtl)' in joined)


def bare_selectors(chain):
    """The same selector with its rtl marker stripped, so a mirror can be matched."""
    out = set()
    for part in chain:
        cleaned = re.sub(r'\[dir=["\']?rtl["\']?\]', '', part)
        cleaned = re.sub(r':dir\(rtl\)', '', cleaned)
        for piece in cleaned.split(','):
            piece = ' '.join(piece.split())
            if piece:
                out.add(piece)
    return out


def counts_for(path: str):
    text = strip_comments(io.open(path, encoding='utf-8', errors='replace').read())
    decls = declarations(text)

    mirrored = set()
    for chain, _prop, _value in decls:
        if is_rtl_selector(chain):
            mirrored |= bare_selectors(chain)

    offenders = {}
    for chain, prop, value in decls:
        if is_rtl_selector(chain) or not chain:
            continue
        selector = chain[-1]
        if not selector or selector.startswith('@'):
            continue
        hit = None
        if prop in PHYSICAL:
            if value.lower() not in ('auto', '0', '0px', 'none', 'inherit', 'initial'):
                hit = prop
        elif prop in DIRECTIONAL_VALUE:
            first = (value.split() or [''])[0].lower()
            if first in DIRECTIONAL_VALUE[prop]:
                hit = prop
        if not hit:
            continue
        parts = [' '.join(p.split()) for p in selector.split(',') if p.strip()]
        if parts and all(p in mirrored for p in parts):
            continue
        offenders.setdefault(' '.join(selector.split())[:90], set()).add(hit)

    # `left: 0; right: 0` stretches an element; it is not a direction. The same
    # goes for a margin or a radius set on both sides. Counting those as gaps made
    # the first report read like 386 problems when most of them were symmetry.
    PAIRS = [('left', 'right'), ('margin-left', 'margin-right'),
             ('padding-left', 'padding-right'), ('border-left', 'border-right'),
             ('border-left-width', 'border-right-width'),
             ('border-left-color', 'border-right-color'),
             ('border-left-style', 'border-right-style'),
             ('border-top-left-radius', 'border-top-right-radius'),
             ('border-bottom-left-radius', 'border-bottom-right-radius')]
    for sel, props in list(offenders.items()):
        for a, b in PAIRS:
            if a in props and b in props:
                props.discard(a)
                props.discard(b)
        if not props:
            del offenders[sel]

    detail = {sel: sorted(props) for sel, props in sorted(offenders.items())}
    return len(offenders), detail


def scan():
    result = {}
    for name in sorted(os.listdir(CSS_DIR)):
        if not name.endswith('.css') or name in VENDOR:
            continue
        count, detail = counts_for(os.path.join(CSS_DIR, name))
        if count:
            result[name] = {'count': count, 'selectors': detail}
    return result


def main(argv):
    update = '--update' in argv
    report = '--report' in argv
    current = scan()

    if update:
        io.open(BASELINE, 'w', encoding='utf-8', newline='\n').write(
            json.dumps({'note': 'physical rules without an rtl mirror, per file',
                        'files': current}, ensure_ascii=False, indent=1, sort_keys=True) + '\n')
        total = sum(v['count'] for v in current.values())
        print('direction baseline written: %d files, %d selectors' % (len(current), total))
        return 0

    baseline = {}
    if os.path.exists(BASELINE):
        baseline = json.loads(io.open(BASELINE, encoding='utf-8').read()).get('files', {})

    if report:
        for name, info in current.items():
            print('%s: %d' % (name, info['count']))
            for sel, props in list(info['selectors'].items())[:8]:
                print('   %-58s %s' % (sel[:58], ','.join(props)))
        total = sum(v['count'] for v in current.values())
        print('total: %d selectors in %d files' % (total, len(current)))
        return 0

    grown = []
    for name, info in current.items():
        allowed = baseline.get(name, {}).get('count', 0)
        if info['count'] > allowed:
            grown.append((name, allowed, info['count'],
                          sorted(set(info['selectors']) - set(baseline.get(name, {}).get('selectors', {})))[:4]))
    vanished = [n for n in baseline if n not in current]

    if grown:
        print('DIRECTION GUARD FAILED: %d file(s) gained an unmirrored rule' % len(grown))
        for name, allowed, now, news in grown:
            print('  %s: %d -> %d' % (name, allowed, now))
            for sel in news:
                print('     + %s' % sel)
        print('\nEither add the [dir="rtl"] mirror, write the rule logically,')
        print('or record the decision: python scripts/check_direction_guard.py --update')
        return 1

    total = sum(v['count'] for v in current.values())
    print('DIRECTION GUARD PASSED: %d files, %d known unmirrored selectors, no growth'
          % (len(current), total))
    if vanished:
        print('  smaller than baseline (nice): %s' % ', '.join(sorted(vanished)[:6]))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
