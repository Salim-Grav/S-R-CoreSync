#!/usr/bin/env python3
"""Pilot: build the home page in every language from ONE template + one text file per language.

    python tools/i18n_pilot/build.py --harvest   # collect translations into i18n/pages/index/<lang>.json
    python tools/i18n_pilot/build.py             # build _pilot/<lang>/index.html and a coverage report

Template = the Arabic root index.html. A missing translation falls back to English.
Text files are edited by hand; --harvest only fills keys that are empty.
"""
import difflib, glob, hashlib, html, json, os, re, sys
from urllib.parse import quote, unquote

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TEXTS = os.path.join(ROOT, 'i18n', 'pages', 'index')
OUT = os.path.join(ROOT, '_pilot')
LANGS = ('en de nl tr fr es it pt pl sv no da fi el bg cs sk sl hr hu ro et lv lt mt ga ku ckb fa').split()
RTL = {'ar', 'ckb', 'fa'}
AR = re.compile('[\u0600-\u06ff]')
TOKEN = re.compile(r'<!--.*?-->|<(script|style)\b[^>]*>.*?</\1\s*>|<[A-Za-z/!](?:=\s*(?:"[^"]*"|\'[^\']*\')|[^>])*>|[^<]+|<', re.S | re.I)
ATTR = re.compile(r'((?<![-\w])(?:content|alt|title|placeholder|aria-label|data-title|data-tooltip|data-text|data-short|data-days|data-success-msg|data-error-msg|data-name|value)\s*=\s*)(["\'])(.*?)\2', re.S)
ARGS = re.compile(r"((?<![-\w])data-sr-args\s*=\s*)\'([^\']*)\'")
JSTRING = re.compile(r'"((?:[^"\\]|\\.)*)"')
QUERY = re.compile(r'([?&](?:text|subject|body)=)([^&#]*)')
SRCSET = re.compile(r'((?<![-\w])(?:srcset|imagesrcset|data-srcset)\s*=\s*)(["\'])(.*?)\2', re.S)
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
            for a in ARGS.finditer(t):
                for v in JSTRING.findall(html.unescape(a[2])):
                    if AR.search(v):
                        yield 'args', v
            for u in URL.finditer(t):
                for q in QUERY.finditer(html.unescape(u[3])):
                    yield 'query', unquote(q[2])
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


def localise_srcset(value):
    out = []
    for item in value.split(','):
        parts = item.split()
        if parts:
            out.append(' '.join([localise_url(parts[0])] + parts[1:]))
    return ', '.join(out)


def translate_query(url, tr):
    """Translate the pre-filled message of WhatsApp and mail links."""
    plain = html.unescape(url)
    if not any(AR.search(unquote(q[2])) for q in QUERY.finditer(plain)):
        return url
    new = QUERY.sub(lambda q: q[1] + quote(tr(unquote(q[2]), True), safe='') if AR.search(unquote(q[2])) else q[0], plain)
    return html.escape(new, quote=True)


def translate_args(t, tr):
    """Translate the text arguments that buttons pass to scripts."""
    def attr(a):
        if not AR.search(a[2]):
            return a[0]
        value = JSTRING.sub(lambda j: json.dumps(tr(j[1], True), ensure_ascii=False) if AR.search(j[1]) else j[0], html.unescape(a[2]))
        return a[1] + "'" + value.replace('&', '&amp;').replace("'", '&#x27;').replace('<', '&lt;') + "'"
    return ARGS.sub(attr, t)


def arabic_left(page):
    """Lines of the finished page (scripts excluded) that still show Arabic, including inside links."""
    markup = re.sub(r'<!--.*?-->|<(script|style)\b.*?</\1\s*>', '', page, flags=re.S | re.I)
    return sum(bool(AR.search(unquote(html.unescape(line)))) for line in markup.split('\n'))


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
                t = URL.sub(lambda a: a[1] + a[2] + translate_query(localise_url(a[3]), tr) + a[2], t)
                t = SRCSET.sub(lambda a: a[1] + a[2] + localise_srcset(a[3]) + a[2], t)
                t = translate_args(t, tr)
                return ATTR.sub(lambda a: a[1] + a[2] + tr(a[3]) + a[2], t)
            return tr(t) if t.strip() else t

        page = TOKEN.sub(token, template)
        # inline CSS also refers to files relative to the site root
        page = re.sub(r'(url\(\s*["\']?)([^"\')\s]+)', lambda m: m[1] + localise_url(m[2]), page)
        direction = 'rtl' if lang in RTL else 'ltr'
        page = re.sub(r'<html\b[^>]*>', lambda m: re.sub(r'\s(lang|dir)="[^"]*"', '', m[0])[:-1] + ' lang="%s" dir="%s">' % (lang, direction), page, count=1)
        if direction == 'ltr':
            page = re.sub(r'(<footer class="srf"[^>]*?) dir="rtl"', r'\1 dir="ltr"', page)
        page = re.sub(r'(rel="canonical" href=")[^"]*', r'\g<1>https://sr-coresync.com/%s/' % lang, page)
        os.makedirs(os.path.join(OUT, lang), exist_ok=True)
        with open(os.path.join(OUT, lang, 'index.html'), 'w', encoding='utf-8', newline='\n') as f:
            f.write(page)
        report.append((lang, len(stat['own']), len(stat['english']), '-' if lang in RTL else arabic_left(page)))
    print('lang | own | english fallback | lines still showing Arabic (not measured for ckb, fa)')
    for r in report:
        print('%-4s | %4d | %4d | %s' % r)


if __name__ == '__main__':
    harvest() if '--harvest' in sys.argv else build()
