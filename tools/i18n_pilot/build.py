#!/usr/bin/env python3
"""Pilot: build the home page in every language from ONE template + one text file per language.

    python tools/i18n_pilot/build.py --harvest   # collect translations into i18n/pages/index/<lang>.json
    python tools/i18n_pilot/build.py             # build _pilot/<lang>/index.html and a coverage report

Template = the Arabic root index.html. A missing translation falls back to English.
Text files are edited by hand; --harvest only fills keys that are empty.
"""
import difflib, glob, hashlib, html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TEXTS = os.path.join(ROOT, 'i18n', 'pages', 'index')
OUT = os.path.join(ROOT, '_pilot')
LANGS = ('en de nl tr fr es it pt pl sv no da fi el bg cs sk sl hr hu ro et lv lt mt ga ku ckb fa').split()
RTL = {'ar', 'ckb', 'fa'}
AR = re.compile('[\u0600-\u06ff]')
TOKEN = re.compile(r'<!--.*?-->|<(script|style)\b[^>]*>.*?</\1\s*>|<(?:"[^"]*"|\'[^\']*\'|[^\'">])+>|[^<]+|<', re.S | re.I)
ATTR = re.compile(r'((?<![-\w])(?:content|alt|title|placeholder|aria-label|data-title|data-tooltip|value)\s*=\s*)(["\'])(.*?)\2', re.S)
URL = re.compile(r'((?<![-\w])(?:src|href|poster|data-src)\s*=\s*)(["\'])(.*?)\2', re.S)


def read(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return f.read()


def norm(s):
    return ' '.join(html.unescape(s).split())


def key(s):
    return hashlib.sha1(norm(s).encode()).hexdigest()[:12]


def pieces(text):
    """Yield (context, value) for every visible string, in document order."""
    for m in TOKEN.finditer(text):
        t = m[0]
        if t.startswith('<!--'):
            continue
        if m[1]:
            if 'ld+json' in t[:80]:
                for s in re.findall(r'"((?:[^"\\]|\\.)*)"', t):
                    if AR.search(s):
                        yield 'json', s
            continue
        if t.startswith('<') and len(t) > 1:
            yield 'tag', re.match(r'</?[\w-]*', t)[0]
            for a in ATTR.finditer(t):
                if a[3].strip():
                    yield 'attr', a[3]
        elif t.strip():
            yield 'text', t


def harvest():
    master = list(pieces(read('index.html')))
    source = {key(v): norm(v) for c, v in master if c != 'tag' and AR.search(v)}
    shared = json.loads(read('i18n/strings.json'))
    memory = {}
    for v in shared.values():
        if v.get('ar'):
            for lang, val in v.items():
                if lang not in ('ar', 'kind') and val:
                    memory.setdefault(lang, {}).setdefault(key(v['ar']), val)
    shape = lambda seq: [v if c == 'tag' else c for c, v in seq]
    os.makedirs(TEXTS, exist_ok=True)
    for lang in LANGS:
        found = dict(memory.get(lang, {}))
        parts = sorted(glob.glob(os.path.join(ROOT, 'partials', lang, '*.html')))
        pages = ['partials/%s/%s' % (lang, os.path.basename(p)) for p in parts] or ['%s/index.html' % lang]
        order = os.path.join(ROOT, 'partials', lang, 'order.txt')
        if os.path.exists(order):
            names = [l.strip() + '.html' for l in read(order).split()]
            pages = ['partials/%s/%s' % (lang, n) for n in names] or pages
        other = list(pieces(''.join(read(p) for p in pages if os.path.exists(os.path.join(ROOT, p)))))
        # align the translated page with the Arabic one by its tag structure
        sm = difflib.SequenceMatcher(None, shape(master), shape(other), autojunk=False)
        for a, b, n in sm.get_matching_blocks():
            if n < 5:
                continue
            for (c, src), (_, dst) in zip(master[a:a + n], other[b:b + n]):
                if c != 'tag' and AR.search(src) and (lang in RTL or not AR.search(dst)) and norm(dst) != norm(src):
                    found.setdefault(key(src), norm(dst))
        path = os.path.join(TEXTS, lang + '.json')
        old = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {}
        data = {k: old.get(k) or found.get(k, '') for k in source}
        with open(path, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
    with open(os.path.join(TEXTS, 'ar.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(source, f, ensure_ascii=False, indent=1)
    print(len(source), 'source strings')


def localise_url(u):
    if not u or u.startswith(('/', '#', '?', '..')) or re.match(r'[a-zA-Z][\w+.-]*:', u):
        return u
    path = re.split(r'[?#]', u)[0]
    if path and os.path.isfile(os.path.join(ROOT, path)):
        return '/' + (u[2:] if u.startswith('./') else u)
    return u


def build():
    template = read('index.html')
    load = lambda l: json.load(open(os.path.join(TEXTS, l + '.json'), encoding='utf-8'))
    english = load('en')
    report = []
    for lang in LANGS:
        own = load(lang)
        stat = {'own': set(), 'english': set(), 'missing': set()}

        def tr(value, plain=False):
            if not AR.search(value):
                return value
            k = key(value)
            if own.get(k):
                stat['own'].add(k); new = own[k]
            elif english.get(k):
                stat['english'].add(k); new = english[k]
            else:
                stat['missing'].add(k); return value
            lead, tail = value[:len(value) - len(value.lstrip())], value[len(value.rstrip()):]
            return new if plain else lead + html.escape(new, quote=True) + tail

        def token(m):
            t = m[0]
            if t.startswith('<!--'):
                return t
            if m[1]:
                if 'ld+json' in t[:80]:
                    return re.sub(r'"((?:[^"\\]|\\.)*)"', lambda s: json.dumps(tr(s[1], True), ensure_ascii=False) if AR.search(s[1]) else s[0], t)
                return URL.sub(lambda a: a[1] + a[2] + localise_url(a[3]) + a[2], t, count=1) if m[1].lower() == 'script' and ' src=' in t[:200] else t
            if t.startswith('<') and len(t) > 1:
                t = URL.sub(lambda a: a[1] + a[2] + localise_url(a[3]) + a[2], t)
                return ATTR.sub(lambda a: a[1] + a[2] + tr(a[3]) + a[2], t)
            return tr(t) if t.strip() else t

        page = TOKEN.sub(token, template)
        direction = 'rtl' if lang in RTL else 'ltr'
        page = re.sub(r'<html\b[^>]*>', lambda m: re.sub(r'\s(lang|dir)="[^"]*"', '', m[0])[:-1] + ' lang="%s" dir="%s">' % (lang, direction), page, count=1)
        if direction == 'ltr':
            page = re.sub(r'(<footer class="srf"[^>]*?) dir="rtl"', r'\1 dir="ltr"', page)
        page = re.sub(r'(rel="canonical" href=")[^"]*', r'\g<1>https://sr-coresync.com/%s/' % lang, page)
        os.makedirs(os.path.join(OUT, lang), exist_ok=True)
        with open(os.path.join(OUT, lang, 'index.html'), 'w', encoding='utf-8', newline='\n') as f:
            f.write(page)
        report.append((lang, len(stat['own']), len(stat['english']), len(stat['missing'])))
    print('lang | own | english fallback | still arabic')
    for r in report:
        print('%-4s | %4d | %4d | %d' % r)


if __name__ == '__main__':
    harvest() if '--harvest' in sys.argv else build()
