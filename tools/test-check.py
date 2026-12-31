"""Tests the check program of the skill check-page: python tools/test-check.py [--astro <website with output>] [id ...]

1. Every id in the checklists is implemented, and the other way round.
2. example.com has no errors.
   So has a copy of it with German at a domain of its own, one with German for three countries, and one with planned changes.
3. For every id, mistakes are built into a copy of example.com, and the program has to find each of them.
"""
import html, json, os, posixpath, re, shutil, struct, subprocess, sys, tempfile, zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin

ROOT = Path(__file__).resolve().parent.parent
AGENT = ROOT / 'agent'
SCRIPTS = AGENT / 'skills/check-page/scripts'
args = sys.argv[1:]
ASTRO = Path(args.pop(args.index('--astro') + 1)) if '--astro' in args else None
args = [a for a in args if a != '--astro']

EN, DE = 'data/pages/en/articles/how-a-page-is-made.md', 'data/pages/de/artikel/so-entsteht-eine-seite.md'
WHY = 'data/pages/de/artikel/warum-statische-seiten.md'
ABOUT, UEBER = 'data/pages/en/about.md', 'data/pages/de/ueber.md'
SITE, CATS, TAGS, JANE = 'data/site.json', 'data/categories.json', 'data/tags.json', 'data/authors/jane-doe.json'
BOX, KEY = 'data/blocks/en/project-box.md', 'data/blocks/en/key-points.md'
W = 'www-public/'
ED = 'config/editorial/'
NEWS = {'news': {'label': {'en': 'News', 'de': 'Nachricht'}, 'useWhen': 'x'}}
ART = W + 'en/web/static-websites/how-a-page-is-made/index.html'
ABO = W + 'en/about/index.html'
LIST = W + 'en/web/index.html'


def sub(file, old, new):
    def f(site):
        text = (site / file).read_text('utf8')
        assert old in text, f'"{old}" is not in {file}'
        (site / file).write_text(text.replace(old, new, 1), 'utf8', newline='\n')
    return f


def key(file, path, value=None):  # value None: remove
    def f(site):
        p = site / file
        data = json.loads(p.read_text('utf8')) if p.exists() else {}
        at = data
        *parents, last = path.split('/')
        for k in parents: at = at.setdefault(k, {}) if isinstance(at, dict) else at[int(k)]
        if value is None: del at[last]
        else: at[last] = value
        p.write_text(json.dumps(data, ensure_ascii=False, indent=2), 'utf8')
    return f


def write(file, text):
    def f(site):
        (site / file).parent.mkdir(parents=True, exist_ok=True)
        (site / file).write_text(text if isinstance(text, str) else json.dumps(text), 'utf8', newline='\n')
    return f


def remove(file): return lambda site: (site / file).unlink()
def copy(a, b):
    def f(site):
        (site / b).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(site / a, site / b)
    return f
def meta(file, line): return sub(file, '\nstatus: ', f'\n{line}\nstatus: ')  # adds a line to the metadata
def body(file, text): return lambda site: (site / file).open('a', encoding='utf8', newline='\n').write('\n' + text + '\n')
def many(*fs): return lambda site: [f(site) for f in fs]
EMBED = 'embeds:\n  - what: "A map"\n    kinds: [html]\n    hosts: [map.example.org]\n    confirmed: 2026-12-26T09:00:00+01:00'
MAP = '<iframe src="https://map.example.org/x" title="Map"></iframe>'
PARTY, YT, OSM, DEMO, DEMOS = 'data/third-party.json', 'www.youtube-nocookie.com', 'www.openstreetmap.org', 'data/pages/en/embeds.md', 'www-public/en/embeds/index.html'
def party(**changes): return write('data/third-party.json', {'map.example.org': {k: v for k, v in {'provider': 'Example, Germany', 'purpose': 'Map', 'loading': 'always', 'privacyPolicy': 'done', 'consentTool': 'not-needed', 'checked': '2026-12-26T09:00:00+01:00', **changes}.items() if v}})
PLAN = '2027-01-04T09:00:00+01:00'


def plan(*files, change=None, when=PLAN):  # a planned change for each of these public pages
    def f(site):
        for file in files:
            text = (site / file).read_text('utf8')
            based = re.search(r'\nlastModified: (.*)', text)[1]
            text = text.replace('\nstatus: published', f'\nstatus: unpublished\npublishAt: {when}\nbasedOn: {based}', 1)
            for old, new in (change or {}).items():
                assert old in text, f'"{old}" is not in {file}'
                text = text.replace(old, new, 1)
            write(file.replace('data/pages/', 'data/planned/'), text)(site)
    return f
def rules(*r): return write('data/redirects.json', list(r))
def png(file, width, height):
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 1, 0, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(b'\0' * ((width + 7) // 8 + 1) * height)) + chunk(b'IEND', b'')
    return lambda site: (site / file).write_bytes(data)


TWO = [{'url': 'https://example.de', 'use': 'website', 'languages': ['de']}, {'url': 'https://example.net', 'use': 'redirect', 'to': 'de'}]
D = 'www-domains/example.de/'
DART = D + 'de/web/statische-webseiten/so-entsteht-eine-seite/index.html'


def two(site):
    """Turns the example into a website with German at a domain of its own, output included."""
    key(SITE, 'domains', TWO)(site)
    old, new = site / W, site / D
    new.mkdir(parents=True)
    shutil.move(old / 'de', new / 'de')
    shutil.copytree(old / 'media', new / 'media')
    shutil.copy(old / 'style.css', new)
    shutil.copy(new / 'de/index.html', new / 'index.html')
    absolute = lambda text: text.replace('https://example.com/de/"', 'https://example.de/"').replace('https://example.com/de/<', 'https://example.de/<').replace('https://example.com/de/', 'https://example.de/de/')
    for root, base in ((old, 'https://example.com/'), (new, 'https://example.de/')):
        for f in root.rglob('*'):
            if f.suffix not in ('.html', '.xml'): continue
            text, name = absolute(f.read_text('utf8')), f.relative_to(root).as_posix()
            if base.endswith('.de/'): text = text.replace('https://example.com/media/', base + 'media/')
            here = 'https://example.com/' + (name if name != 'index.html' or root is old else 'de/index.html')  # the address the links were written for
            def link(m):
                if re.match(r'[a-z]+:|#', m[2]): return m[0]
                goal = absolute(urljoin(here, m[2]) + '"')[:-1]
                if goal.startswith('https://example.com/') and ('/media/' in goal or goal.endswith('/style.css')): goal = goal.replace('https://example.com/', base)
                elif goal == 'https://example.com/en/': goal = 'https://example.com/'
                if not goal.startswith(base): return f'{m[1]}="{goal}"'
                path = posixpath.relpath('/' + goal[len(base):].split('#')[0], '/' + posixpath.dirname(name))
                return f'{m[1]}="{path}{"/" if goal.endswith("/") else ""}{"#" + goal.split("#")[1] if "#" in goal else ""}"'
            text = re.sub(r'\b(href|src)="([^"]*)"', link, text)
            text = re.sub(r'\bsrcset="([^"]*)"', lambda m: 'srcset="' + ', '.join(link(re.match(r'()(\S+)', x))[2:-1] + x[x.index(' '):] for x in m[1].split(', ')) + '"', text)
            f.write_text(text, 'utf8', newline='\n')
    urls = re.findall(r'  <url>.*?</url>\n', (old / 'sitemap.xml').read_text('utf8'), re.S)
    head = (old / 'sitemap.xml').read_text('utf8').split('  <url>')[0]
    for root, base in ((old, 'example.com'), (new, 'example.de')):
        (root / 'sitemap.xml').write_text(head + ''.join(u for u in urls if f'https://{base}/' in u) + '</urlset>\n', 'utf8', newline='\n')
        (root / 'robots.txt').write_text(f'# Made with Text-Centipede NoCMS\nUser-agent: *\nAllow: /\n\nSitemap: https://{base}/sitemap.xml\n', 'utf8', newline='\n')


def domain(i, name, value): return key(SITE, 'domains', [{**d, name: value} if n == i else d for n, d in enumerate(TWO)])


FIELD = {'type': 'number', 'label': {'en': 'X', 'de': 'X'}}
CASES = [
    ('format-version', key(SITE, 'formatVersion', 2)), ('settings', key(SITE, 'timeZone')), ('settings', key(SITE, 'render', 'nothing')), ('settings', key(SITE, 'backend', 'nothing')),
    ('settings', key(SITE, 'urlStyle', 'flat')), ('settings', key(SITE, 'baseUrl', 'https://example.com/')), ('settings', key(SITE, 'colour', 'red')), ('routing', key(SITE, 'routing', 'nothing')), ('routing', key(SITE, 'routing')),
    ('primary-language', key(SITE, 'rootPage', 'none')), ('primary-language', sub('data/pages/en/index.md', 'status: published', 'status: unpublished')), ('routing-notices', key(SITE, 'routingNotices', 'never')), ('plugin-version', key(SITE, 'pluginVersion', '0.1.0')),
    ('language-directories', copy(ABOUT, 'data/pages/fr/about.md')), ('language-complete', remove('data/pages/de/index.md')), ('language-complete', key(SITE, 'languages/de/strings/home')), ('navigation', key(SITE, 'languages/en/navigation/1/category', 'general')),
    ('fields', sub(EN, 'abstract: ', 'colour: ')), ('fields', sub(ABOUT, 'title: ', 'abstract: ')), ('fields', sub(EN, 'type: article\n', '')), ('ids', sub(ABOUT, 'id: 20261224-2\n', 'id: 20261224-5\n')), ('ids', sub(ABOUT, 'id: 20261224-2\n', 'id: about\n')),
    ('references', sub(EN, '[html, markdown]', '[html, css]')), ('references', sub(EN, 'primaryCategory: static-websites', 'primaryCategory: nothing')), ('references', sub(EN, '[jane-doe]', '[john-doe]')),
    ('primary-category', meta(EN, 'categories: [static-websites]')), ('primary-category', key(SITE, 'defaultCategory', 'nothing')), ('category-texts', key(TAGS, 'html/label/de')), ('category-texts', key(CATS, 'web/children/general', {'label': {'en': 'x', 'de': 'x'}, 'slug': {'en': 'x', 'de': 'x'}})),
    ('values', sub(EN, 'status: published', 'status: draft')), ('values', meta(EN, 'robotsIndex: none')), ('values', meta(EN, 'canonical: /en/')), ('values', sub(EN, 'version: "1.1"', 'version: 1.1')),
    ('times', sub(ABOUT, '2026-12-25T13:34:02+01:00', '2026-12-25T13:34:02')), ('times', sub(ABOUT, '2026-12-25T13:34:02+01:00', '2026-12-25T13:34:02+02:00')), ('times', sub(ABOUT, '2026-12-25T13:34:02+01:00', '2026-13-25T13:34:02+01:00')),
    ('time-zone', key(SITE, 'timeZone', 'Berlin')), ('time-zone', key(SITE, 'showTime', 'yes')), ('time-order', sub(ABOUT, 'firstPublished: 2026-12-24', 'firstPublished: 2026-12-26')), ('time-order', sub(EN, 'displayPublished: 2026-12-24', 'displayPublished: 2026-12-26')), ('time-order', sub(ABOUT, 'lastModified: 2026', 'lastModified: 2090')),
    ('changes', sub(EN, 'type: update', 'type: news')), ('changes', sub(EN, '    version: "1.1"', '    version: "1.2"')), ('changes', sub(EN, 'changes:\n', 'changes:\n  - date: 2026-12-25T09:00:00+01:00\n    type: update\n    note: "x"\n')),
    ('sources', sub(EN, '  - title: "CommonMark Spec"\n    url', '  - url')), ('sources', sub(EN, 'accessed: 2026', 'accessed: 2090')), ('sources', sub(EN, '    year: 2024', '    pages: 2024')), ('sources', sub(EN, 'recheck: P6M', '  - title: "Again"\n    url: "https://spec.commonmark.org/0.31.2/"\nrecheck: P6M')),
    ('editors', key('config/editors.json', 'jane/author', 'john')), ('editors', key('config/editors.json', 'jane/email', 'x')), ('editors', many(key('config/editors.json', 'jane/responsibility', 'Everything about recipes'), sub(ABO, '</main>', '<p>Everything about recipes</p></main>'))),
    ('publish-at', meta(EN, 'publishAt: 2027-01-04T09:00:00+01:00')), ('publish-due', sub(ABOUT, '\nstatus: published', '\npublishAt: 2026-12-26T09:00:00+01:00\nstatus: unpublished')), ('times', sub(ABOUT, '\nstatus: published', '\npublishAt: monday\nstatus: unpublished')),
    ('embeds', body(ABOUT, 'One<br>two')), ('embeds', body(ABOUT, '<script>x()</script>')), ('embeds', body(ABOUT, '[x](javascript:alert(1))')), ('embeds', body(BOX, '<b onclick="x()">x</b>')), ('embeds', many(meta(ABOUT, EMBED), party(), body(ABOUT, '<p style="color:red">x</p>'))),
    ('embeds', many(meta(ABOUT, EMBED), party(), body(ABOUT, MAP + '<img src="//other.example.org/x.png">'))), ('embeds', many(meta(ABOUT, EMBED.replace('    confirmed', '    confirm')), party(), body(ABOUT, MAP))), ('embeds', many(meta(ABOUT, EMBED), party())), ('embeds', many(meta(ABOUT, EMBED.replace('[html]', '[html, frame]')), party(), body(ABOUT, MAP))),
    ('embed-overlay', key(SITE, 'embedOverlay', 'no')), ('embed-overlay', key(SITE, 'languages/en/embedOverviewPage', 'none.md')), ('embed-overlay', key(PARTY, f'{YT}/service')), ('embed-overlay', key(PARTY, f'{YT}/privacyUrl')), ('embed-overlay', key(PARTY, f'{YT}/loading', 'always')),
    ('embed-overlay', key(PARTY, f'{OSM}/overlay')), ('embed-overlay', many(meta(ABOUT, EMBED), party(), body(ABOUT, MAP))),
    ('third-party', key(PARTY, f'{YT}/overlay', 'no')), ('third-party', key(PARTY, f'{YT}/privacyUrl', 'policies.google.com')), ('third-party', key(PARTY, f'{YT}/privacyUrl/de')), ('links', sub(DEMO, 'video-preview.svg', 'preview.svg')), ('language-complete', key(SITE, 'languages/en/strings/embedNotice')),
    ('output-embeds', sub(DEMOS, '<template>', '')), ('output-embeds', sub(DEMOS, ' role="switch" aria-checked="false"', '')), ('output-embeds', sub(DEMOS, 'policies.google.com/privacy?hl=en', 'policies.google.com/')), ('output-embeds', sub(DEMOS, 'data-embed="X"', 'data-embed="Twitter"')),
    ('output-embeds', sub(DEMOS, '<script src="../../embeds.js" defer></script>', '')), ('output-embeds', many(sub(DEMOS, '<script src="../../embeds.js" defer></script>', ''), sub(DEMOS, '</head>', '<script src="../../embeds.js" defer></script></head>'))),
    ('output-embeds', sub(ABO, '</main>', '<script src="../../embeds.js" defer></script></main>')), ('output-embeds', sub(W + 'en/privacy/index.html', '="always" open', '')), ('output-embeds', remove(W + 'embeds.js')), ('output-embeds', body(W + 'embeds.js', 'x()')),
    ('output-embeds', key(SITE, 'embedOverlay', False)), ('output-embeds', key(PARTY, f'{OSM}/overlay')), ('output-embeds', sub(DEMOS, 'https://www.youtube-nocookie.com/embed/', 'https://platform.x.com/')), ('output-third-party', sub(DEMOS, 'https://platform.x.com/widgets.js', 'https://widgets.example.org/x.js')),
    ('output-external', sub(DEMOS, 'hl=en" target="_blank"', 'hl=en"')), ('output-third-party', sub(DEMOS, '</main>', '<iframe src="https://www.youtube-nocookie.com/embed/x" title="x"></iframe></main>')),
    ('third-party', many(meta(ABOUT, EMBED), body(ABOUT, MAP))), ('third-party', party(privacyPolicy='open')), ('third-party', party(consentTool='open')), ('third-party', party(provider=None)), ('third-party', party(loading='later')), ('third-party', party(cookies='x')),
    ('output-third-party', sub(ABO, '</main>', MAP + '</main>')), ('output-third-party', body(W + 'style.css', '@import "https://fonts.example.org/x.css";')), ('output-third-party', body(W + 'style.css', 'body { background: url(//cdn.example.org/x.png) }')), ('output-third-party', sub(ABO, '</head>', '<script src="https://cdn.example.org/x.js"></script></head>')),
    ('output-third-party', many(party(loading='click'), sub(ABO, '</main>', MAP + '</main>'))), ('output-third-party', sub(ABO, '</main>', '<div data-src="https://map.example.org/x"></div></main>')), ('output-third-party', write(W + 'x.js', 'fetch("https://api.example.org/x")')), ('output-third-party', sub(ABO, '</main>', '<div style="background:url(https://cdn.example.org/x.png)"></div></main>')),
    ('planned', plan(EN)), ('planned', plan(EN, DE, change={'\nbasedOn: 2026-12-25': '\nbasedOn: 2026-12-24'})), ('planned', plan(WHY, change={'\nslug: ': '\nslug: x-'})), ('planned', plan(WHY, change={'\nstatus: unpublished': '\nstatus: published'})),
    ('planned', many(plan(WHY), remove(WHY))), ('planned', plan(WHY, change={f'\npublishAt: {PLAN}': ''})), ('planned', meta(WHY, 'basedOn: 2026-12-24T15:26:00+01:00')), ('publish-due', plan(WHY, when='2026-12-26T09:00:00+01:00')), ('links', many(plan(WHY), lambda site: body(WHY.replace('pages', 'planned', 1), '[x](gibt-es-nicht.md)')(site))),
    ('variant-values', many(plan(EN, DE), sub(EN.replace('pages', 'planned', 1), '\nversion: "1.1"', '\nversion: "1.2"'))), ('fields', plan(WHY, change={'\nstatus: ': '\ncolour: red\nstatus: '})),
    ('variant-values', many(*[sub(f, '\nstatus: published', f'\npublishAt: 2027-01-0{n}T09:00:00+01:00\nstatus: unpublished') for f, n in ((EN, 4), (DE, 5))])),
    ('recheck', sub(EN, 'recheck: P6M', 'recheck: soon')), ('recheck', sub(EN, 'recheckFrom: 2026-12-25T15:04:03+01:00\n', '')), ('recheck', sub(EN, 'recheck: P6M\n', '')), ('change-info', key(SITE, 'changeInfo', 'all')), ('change-info', sub(EN, 'changeInfo: list', 'changeInfo: all')),
    ('external-links-setting', key(SITE, 'externalLinksNewTab', 'yes')), ('author-pages-setting', key(SITE, 'authorPages', 'no')), ('lead-image', many(png('data/media/pages.png', 1000, 500), key('data/media/pages.png.json', 'width', 1000), key('data/media/pages.png.json', 'height', 500))), ('lead-image', sub(EN, 'leadImage: pages.png', 'leadImage: workflow.svg')),
    ('links', key(SITE, 'defaultImage', 'missing.png')), ('lead-image', key(SITE, 'defaultImage', 'logo.svg')), ('image-metadata', many(key(SITE, 'defaultImage', 'pages.png'), key('data/media/pages.png.json', 'alt/de'), sub(DE, 'leadImage: pages.png\n', ''))), ('output-og-image', key(SITE, 'defaultImage', 'pages.png')),
    ('duplicate-titles', sub(ABOUT, 'title: "About this website"', 'title: "How a page is made"')), ('image-metadata', remove('data/media/workflow.svg.json')), ('image-metadata', key('data/media/pages.png.json', 'width', 1300)), ('image-metadata', key('data/media/pages.png.json', 'alt/de')), ('image-metadata', key('data/media/pages.png.json', 'license')),
    ('image-info', key(SITE, 'imageInfo', ['caption'])), ('image-info', sub(EN, '{show=all}', '{show=caption}')), ('image-info', sub(EN, 'leadImageShow: [credit]', 'leadImageShow: [all, credit]')),
    ('variant-groups', sub(ABOUT, 'variantGroup: 20261224-2', 'variantGroup: 20261224-9')), ('variant-synchronized', sub(ABOUT, 'synchronized: true\n', '')), ('variant-synchronized', sub(ABOUT, 'synchronized: true', 'synchronized: false')), ('variant-values', sub(EN, 'tags: [html, markdown]', 'tags: [html]')), ('variant-values', sub(EN, 'date: 2026-12-25T14:10:44', 'date: 2026-12-25T14:10:45')),
    ('address-characters', sub(EN, 'slug: how-a-page-is-made', 'slug: How_a_page')), ('address-characters', key(SITE, 'languages/en/tagPath', 'Tags!')), ('address-unique', copy(ABOUT, 'data/pages/en/web.md')), ('address-unique', copy(ABOUT, 'data/pages/en/tags.md')),
    ('redirects', rules({'from': 'en/about', 'to': 'en'})), ('redirects', rules({'from': 'en/old', 'to': 'en/nothing'})), ('redirects', rules({'from': 'en/old', 'to': 'en'}, {'from': 'en/old', 'to': 'en/about'})), ('redirect-status', rules({'from': 'en/old', 'to': 'en', 'status': 303})), ('redirect-status', rules({'from': 'en/old', 'to': 'en', 'status': 410})), ('redirect-status', rules({'from': 'en/old'})), ('redirect-notices', rules({'from': 'en/old', 'status': 410})),
    ('author-fields', key(JANE, 'summary')), ('author-fields', key(JANE, 'name', 'Dr. Jane Doe')), ('author-fields', key(JANE, 'colour', 'red')), ('author-texts', key(JANE, 'bio/de')), ('author-references', key(JANE, 'expertise/0/category', 'nothing')), ('author-references', body(ABOUT, '[x](author:john)')),
    ('reviews', meta(EN, 'reviewedBy: [jane-doe]\nreviewedAt: 2026-12-25T10:00:00+01:00')), ('reviews', meta(WHY, 'reviewedAt: 2026-12-25T10:00:00+01:00')), ('publisher', key(SITE, 'publisher/name')), ('publisher', key(SITE, 'languages/en/aboutPage', 'nothing.md')),
    ('block-fields', sub(KEY, 'use: suggest', 'use: maybe')), ('block-fields', sub(KEY, 'useWhen: ', 'when: ')), ('block-references', body(ABOUT, '{{block:nothing}}')), ('block-references', body(BOX, '{{block:project-box name="a" url="https://a.example" license="b"}}')), ('block-references', sub(BOX, 'status: published', 'status: unpublished')),
    ('block-values', sub(EN, ' license="MIT"', '')), ('block-values', sub(EN, 'url="https://github.com/alexmerz/NoCMS"', 'url="github"')), ('block-values', sub(EN, 'license="MIT"', 'license="MIT" colour="red"')), ('block-values', sub(BOX, '{license}', '{licence}')),
    ('block-synchronized-pages', sub(EN, '{{block:project-box name="NoCMS" url="https://github.com/alexmerz/NoCMS" license="MIT"}}', '')), ('block-generated', sub(EN, '{{/block}}', '')), ('block-synchronized', sub(KEY, 'synchronized: true\n', '')), ('block-synchronized', sub(KEY, 'placement: start', 'placement: end')),
    ('block-categories', sub(KEY, '[boxes]', '[nothing]')), ('block-categories', key('data/block-categories.json', 'legal/label/de')), ('link-rel', sub(ABOUT, 'NoCMS).', 'NoCMS){rel=paid}.')),
    ('custom-fields', key('config/fields.json', 'page/x', {'type': 'colour', 'label': {'en': 'X', 'de': 'X'}})), ('custom-fields', key('config/fields.json', 'page/x', {'type': 'text', 'label': {'en': 'X'}})), ('custom-required', sub(EN, 'custom:\n  readingTime: 1\n', '')), ('custom-values', sub(EN, 'readingTime: 1', 'readingTime: "short"')),
    ('custom-names', sub(EN, 'readingTime: 1', 'readingTime: 1\n  colour: 2')), ('design-fields', sub('design/page.html', '</main>', '{{custom.colour}}</main>')), ('templates', meta(ABOUT, 'template: landing')),
    ('editorial', write(ED + 'types.json', {'news': {'label': {'en': 'News'}, 'useWhen': 'x'}})), ('editorial', write(ED + 'types.json', {'news': {'label': {'en': 'News', 'de': 'Nachricht'}}})), ('editorial', write(ED + 'types.json', NEWS)), ('editorial', meta(ABOUT, 'textType: news')),
    ('editorial', write(ED + 'de/style.md', '- x')), ('editorial', write(ED + 'fr/general.md', '- x')), ('editorial', write(ED + 'de/types/news.md', '- x')), ('editorial', write(ED + 'de/authors/nobody.md', '- x')), ('editorial', write(ED + 'de/authors/jane-doe/news.md', '- x')),
    ('editorial', write(ED + 'en/general.md', '\n')),
    ('links', sub(EN, '../about.md', '../About.md')), ('links', sub(EN, 'media/workflow.svg', 'media/nothing.svg')), ('links', body(ABOUT, '[x](tag:nothing)')), ('links-unpublished', sub(ABOUT, 'status: published', 'status: unpublished')),
    # store
    ('store-changes', lambda s: next((s / 'history').iterdir()).joinpath('change.json').write_text('{', 'utf8')), ('store-changes', lambda s: next((s / 'history').iterdir()).rename(s / 'history/20200101T000000Z')), ('store-files', lambda s: next(f for f in (s / 'history').rglob('files/data/**/*') if f.is_file()).unlink()), ('store-state', body(ABOUT, 'x')), ('store-public', write(W + 'history/x.json', '{}')),
    # output
    ('output-pages', remove(ART)), ('output-overviews', remove(LIST)), ('output-overviews', sub(LIST, 'how-a-page-is-made/"', 'how/"')), ('output-authors', remove(W + 'en/authors/jane-doe/index.html')), ('output-orphans', key(SITE, 'authorPages', False)), ('output-authors', sub(W + 'de/autoren/jane-doe/index.html', 'warum-statische-seiten/"', 'warum/"')),
    ('output-forwarding', rules({'from': 'en/old', 'to': 'en/about'})), ('output-forwarding', many(rules({'from': 'en/old', 'to': 'en/about'}), write(W + 'en/old/index.html', '<!DOCTYPE html><html lang="en"><head><meta http-equiv="refresh" content="0; url=../"></head></html>'))),
    ('output-gone', many(rules({'from': 'en/old', 'status': 410}), copy(ABO, W + 'en/old/index.html'))), ('output-unpublished', sub(ABOUT, 'status: published', 'status: unpublished')), ('output-orphans', copy(ABO, W + 'en/old/index.html')),
    ('output-metadata', sub(ART, '<title>How', '<title>Now')), ('output-metadata', sub(ART, 'name="description" content="The', 'name="description" content="A')), ('output-metadata', sub(ART, '<h1>', '<h1>x</h1><h1>')), ('output-metadata', sub(ART, 'property="og:type" content="article"', 'property="og:type" content="website"')),
    ('output-text', sub(ART, 'When it changes, all pages', 'When it changes, some pages')), ('output-text', sub(EN, '## Result', '## Outcome')), ('output-text', sub(ABO, 'People and content are fictional.', '')), ('output-text', many(sub(ART, '<h2>Template</h2>', ''), sub(ART, '<h2>Result</h2>', '<h2>Result</h2><h2>Template</h2>'))),
    ('output-dates', sub(ART, 'datetime="2026-12-24T15:26:00+01:00">December 24, 2026', 'datetime="2026-12-24T15:26:00+01:00">December 24, 2026, 3:26 PM')), ('output-dates', sub(ART, 'datetime="2026-12-24T15:26:00+01:00"', 'datetime="2026-12-24T15:26"')),
    ('output-changes', sub(ART, 'id="changes"', 'id="news"')), ('output-changes', sub(ART, 'property="article:modified_time" content="2026-12-25', 'property="article:modified_time" content="2026-12-24')), ('output-changes', sub(ART, '"dateModified": "2026', '"dateModified": "2025')), ('output-changes', sub(W + 'sitemap.xml', '2026-12-25T14:10:44+01:00', '2026-12-25T14:10:45+01:00')),
    ('output-internal', sub(ART, '</main>', '<!-- 2026-12-25T15:04:03+01:00 --></main>')), ('output-internal', sub(ART, '</main>', '<p>How does a Markdown text become a finished web page?</p></main>')), ('output-internal', sub(ART, '</main>', '<p>The article explains a process or has several sections, so that a summary helps readers.</p></main>')),
    ('output-css', body(W + 'style.css', 'x')), ('output-lang', sub(ART, '<html lang="en"', '<html lang="de"')), ('output-canonical', sub(ART, 'rel="canonical" href="https://example.com/en', 'rel="canonical" href="http://example.com/en')), ('output-robots', sub(ART, 'content="index, follow"', 'content="noindex, follow"')), ('output-robots', meta(EN, 'robotsFollow: nofollow')),
    ('output-og-image', sub(ART, 'property="og:image" content="https://example.com', 'property="og:image" content="')), ('output-og-image', sub(ART, 'property="og:image" content="https://example.com/media/pages', 'property="og:image" content="https://example.com/media/page')),
    ('output-images', sub(ART, ' loading="lazy"', '')), ('output-images', sub(ART, '480w', '640w')), ('output-images', png(W + 'media/pages.png', 1800, 1200)), ('output-languages', sub(ART, 'so-entsteht-eine-seite/" lang="de"', '" lang="de"')), ('output-alternates', sub(ART, '<link rel="alternate" hreflang="x-default"', '<link rel="x" hreflang="x-default"')), ('output-alternates', meta(DE, 'robotsIndex: noindex')),
    ('output-root', remove(W + 'index.html')), ('output-root', sub(W + 'index.html', '</main>', '<p>x</p></main>')), ('output-root-url', sub(ART, '<a href="../../../../">Home', '<a href="../../../">Home')), ('output-links', sub(ART, 'href="../../../about/"', 'href="../../../About/"')), ('output-links', sub(ART, 'href="#content"', 'href="#nothing"')), ('output-links', sub(ART, '</aside>', '')),
    ('output-link-form', sub(ART, 'href="../../../about/"', 'href="../../../about/index.html"')), ('output-external', sub(ART, 'NoCMS" target="_blank"', 'NoCMS"')), ('output-external', key(SITE, 'externalLinksNewTab', False)), ('output-external', sub(ART, '<a href="../">Web', '<a target="_blank" href="../">Web')),
    ('output-breadcrumb', sub(ART, '<li><a href="../">Static websites</a></li>', '')), ('output-breadcrumb', sub(ART, '"position": 2, "name": "Web"', '"position": 2, "name": "Net"')), ('output-structured-data', sub(ART, '"@type": "Article"', '"@type": "Text"')), ('output-structured-data', sub(ART, '"headline": "How', '"headline": "Now')), ('output-structured-data', key(SITE, 'publisher/name', 'Other')), ('output-structured-data', key(JANE, 'jobTitle/en', 'Editor')), ('output-structured-data', sub(ART, '"name": "John MacFarlane"', '"name": "Someone"')), ('output-structured-data', sub(W + 'index.html', '"logo": "https://example.com/media/logo.svg"', '"logo": "../logo.svg"')), ('output-structured-data', sub(ART, '{"@context"', '{{"@context"')),
    ('output-byline', sub(ART, 'By <a href="../../../authors/jane-doe/">Jane Doe</a>', 'By Jane Doe')), ('output-byline', sub(ART, '"name": "Jane Doe"', '"name": "John Doe"')), ('output-sources', sub(ART, '0.31.2/" target', '0.30/" target')), ('output-sources', sub(ART, 'CommonMark Spec</a>', 'Spec</a>')),
    ('output-error-page', key(SITE, 'backendSettings', {'errorPage': '404.html'})), ('output-error-page', many(key(SITE, 'backendSettings', {'errorPage': '404.html'}), write(W + '404.html', '<!DOCTYPE html><html lang="en"><head><meta name="robots" content="noindex"></head><body><a href="en/">x</a></body></html>'))),
    ('output-placeholders', sub(ART, 'MIT', '{{license}}')), ('output-blocks', sub(ART, 'License: MIT', '')), ('output-blocks', sub(ART, 'A template defines', 'A file defines')), ('output-rel', many(sub(EN, '../about.md)', '../about.md) [x](https://x.example){rel=sponsored}'), sub(ART, 'About this website</a>', 'About this website</a> <a href="https://x.example" target="_blank" rel="noopener">x</a>'))),
    ('output-xml', sub(W + 'sitemap.xml', '</url>', '')), ('output-xml', sub(W + 'en/feed.xml', 'made', 'made & done')), ('output-sitemap', sub(W + 'sitemap.xml', '/en/about/', '/en/about-us/')), ('output-sitemap', meta(ABOUT, 'robotsIndex: noindex')), ('output-feeds', sub(W + 'en/feed.xml', '<item>', '<item><link>https://example.com/</link>')), ('output-feeds', sub(W + 'en/feed.xml', '<pubDate>Thu', '<pubDate>Fri')),
    ('output-robots-txt', write(W + 'robots.txt', '# Made with Text-Centipede NoCMS\nUser-agent: *\n')),
    ('output-mark', sub(ART, '<!-- Made with Text-Centipede NoCMS -->\n', '')), ('output-mark', sub(W + 'sitemap.xml', '<!-- Made with Text-Centipede NoCMS -->\n', '')), ('output-mark', sub(W + 'en/feed.xml', '<!-- Made with Text-Centipede NoCMS -->\n', '')), ('output-mark', sub(W + 'robots.txt', '# Made with Text-Centipede NoCMS\n', '')),
]
DOMAIN_CASES = [  # with two()
    ('domains', key(SITE, 'domains', TWO[0])), ('domains', domain(0, 'url', 'https://example.de/de')), ('domains', domain(1, 'url', 'https://www.example.de')), ('domains', domain(1, 'url', 'https://example.com')), ('domains', domain(0, 'use', 'mirror')),
    ('domains', domain(0, 'languages', ['de', 'fr'])), ('domains', domain(0, 'languages', ['de', 'en'])), ('domains', domain(0, 'languages', [])), ('domains', domain(1, 'to', 'de/nichts')), ('domains', domain(1, 'languages', ['de'])), ('domains', key(SITE, 'backend', 'nothing')),
    ('output-domains', lambda s: shutil.rmtree(s / D)), ('output-domains', copy(D + 'index.html', 'www-domains/example.fr/index.html')), ('output-domains', domain(0, 'url', 'https://example.at')),
    ('output-orphans', copy(DART, W + 'de/index.html')), ('output-orphans', copy(ART, D + 'en/index.html')), ('output-canonical', sub(DART, 'rel="canonical" href="https://example.de', 'rel="canonical" href="https://example.com')),
    ('output-alternates', sub(ART, 'hreflang="de" href="https://example.de', 'hreflang="de" href="https://example.com')), ('output-languages', sub(ART, '<a href="https://example.de/de/web/statische-webseiten/so-entsteht-eine-seite/', '<a href="https://example.de/')),
    ('output-links', sub(ART, '<a href="https://example.de/de/web', '<a href="https://example.de/de/netz')), ('output-root', remove(D + 'index.html')), ('output-root', sub(D + 'index.html', '</main>', '<p>x</p></main>')), ('output-root-url', sub(ABO, '</main>', '<a href="https://example.de/de/">x</a></main>')),
    ('output-link-form', sub(ABO, '</main>', '<a href="https://example.net/">x</a></main>')), ('output-external', sub(ABO, '</main>', '<a href="https://example.de/" target="_blank" rel="noopener">x</a></main>')), ('output-og-image', remove(D + 'media/pages.png')),
    ('output-sitemap', sub(D + 'sitemap.xml', 'example.de/de/ueber/', 'example.com/de/ueber/')), ('output-robots-txt', copy(W + 'robots.txt', D + 'robots.txt')), ('output-feeds', sub(D + 'de/feed.xml', 'https://example.de/de/web', 'https://example.com/de/web')), ('output-css', body(D + 'style.css', 'x')),
    ('output-structured-data', sub(DART, '"publisher": {"@type": "Organization", "name": "Example.com", "url": "https://example.de', '"publisher": {"@type": "Organization", "name": "Example.com", "url": "https://example.com')),
    ('output-gone', many(rules({'from': 'de/alt', 'status': 410}), copy(DART, D + 'de/alt/index.html'))), ('output-forwarding', rules({'from': 'de/alt', 'to': 'en/about'})), ('store-public', write(D + 'history/x', 'x')),
]
LAY = 'config/layouts.json'
WEB = {'when': {'category': 'web'}, 'elements': ['title', 'published', 'abstract'], 'order': 'title'}
LAYOUTS = {'overviews': [WEB], 'default': 'standard', 'layouts': {'guide': {'purpose': 'Explains something step by step', 'elements': ['title', 'byline', 'updated', 'abstract', 'leadImage', 'text', 'categories', 'tags', 'hashtags', 'sources', 'changes', 'custom.readingTime']}},
           'rules': [{'layout': 'guide', 'when': {'primaryCategory': 'web', 'language': 'en'}}]}


def guide(site):  # the article ART gets a layout of its own, without the boxes of the authors
    write(LAY, LAYOUTS)(site)
    write('design/templates/guide.html', (site / 'design/page.html').read_text('utf8').replace('{{content}}', '{{part.title}}'))(site)
    page = (site / ART).read_text('utf8')
    without = re.sub(r'\s*<section class="authors">[\s\S]*?</section>', '', page)
    assert page != without
    (site / ART).write_text(without, 'utf8', newline='\n')
    key(SITE, 'defaultImage', 'pages.png')(site)  # all pages without an image of their own name it
    image = 'https://example.com/media/pages.png'
    for f in (site / W).rglob('*.html'):
        text = f.read_text('utf8')
        if 'og:image' in text or 'og:url' not in text: continue
        og = lambda name: html.unescape(re.search(f'property="og:{name}" content="([^"]*)"', text)[1])
        main = {'primaryImageOfPage': {'@type': 'ImageObject', 'url': image}}
        found = re.findall(r'"@type": ?"(Article|ProfilePage|BreadcrumbList)"', text)
        add = lambda type, more: re.sub(rf'("@type": ?"{type}",)', lambda m: m[1] + json.dumps(more)[1:-1] + ',', text, count=1)
        if 'Article' in found: text = add('Article', {'image': [image]})
        elif 'ProfilePage' in found: text = add('ProfilePage', main)
        else:
            data = {'@context': 'https://schema.org', '@type': 'CollectionPage' if found else 'WebPage', 'name': og('title'), 'description': og('description'), 'url': og('url'), 'inLanguage': re.search('<html lang="([^"]*)"', text)[1], **main}
            text = text.replace('</head>', f'  <script type="application/ld+json">{json.dumps(data)}</script>\n</head>', 1)
        f.write_text(re.sub(r'(<meta property="og:url".*>)', lambda m: f'{m[1]}\n  <meta property="og:image" content="{image}">', text), 'utf8', newline='\n')


def countries(site):
    """Turns the example into a website with de-de, de-at (one text of its own) and de-ch (none). Only the source."""
    shutil.rmtree(site / W)
    codes = lambda v: {'de-de' if k == 'de' else k: codes(x) for k, x in v.items()} if isinstance(v, dict) else [codes(x) for x in v] if isinstance(v, list) else v
    for f in [*site.glob('data/**/*.json'), *site.glob('config/**/*.json')]: f.write_text(json.dumps(codes(json.loads(f.read_text('utf8'))), ensure_ascii=False, indent=2), 'utf8')
    for d in ('data/pages', 'data/blocks'): (site / d / 'de').rename(site / d / 'de-de')
    for f in site.glob('data/**/*.md'): f.write_text(f.read_text('utf8').replace('../de/', '../de-de/'), 'utf8', newline='\n')
    rules({'from': 'de/web', 'to': 'de-at/web'})(site)
    for l, name in (('de-at', 'Österreich'), ('de-ch', 'Schweiz')): key(SITE, f'languages/{l}', {'label': f'Deutsch ({name})', 'fallback': 'de-de'})(site)
    text = (site / 'data/pages/de-de/ueber.md').read_text('utf8')
    for name, value in (('id', '20261230-90'), ('title', '"Über uns in Österreich"'), ('seoDescription', '"Wer in Österreich hinter dieser Website steht und wie du uns erreichst."')): text = re.sub(rf'\n{name}: .*', f'\n{name}: {value}', text)
    write(WIR, text)(site)


WIR, ALLE = 'data/pages/de-at/wir.md', 'data/pages/de-de/artikel/warum-statische-seiten.md'
COUNTRY_CASES = [
    ('country-versions', key(SITE, 'languages/de-at/fallback', 'de')), ('country-versions', key(SITE, 'languages/de-at/fallback', 'en')), ('country-versions', key(SITE, 'languages/de-at/fallback', 'de-ch')), ('country-versions', key(SITE, 'languages/de-at/label')),
    ('country-versions', key(SITE, 'defaultLanguage', 'de-at')), ('country-versions', key(SITE, 'languages/en-uk', {'label': 'British', 'fallback': 'en'})), ('country-versions', meta(ALLE, 'notShownIn: [de-de]')), ('country-versions', meta(WIR, 'notShownIn: [de-ch]')),
    ('country-versions', many(key(SITE, 'languages/de-de/fallback', 'de-at'), key(SITE, 'languages/de-at/fallback'))), ('country-versions', key(SITE, 'domains', [{'url': 'https://example.at', 'use': 'website', 'languages': ['de-at']}])),
    ('links', many(meta(ALLE, 'notShownIn: [de-at]'), sub('data/pages/de-de/ueber.md', '\nstatus: published', '\nstatus: unpublished'), body(WIR, '[x](gibt-es-nicht.md)'))),
    ('variant-values', sub(WIR, '\ndisplayPublished: 2026-12-24', '\ndisplayPublished: 2026-12-23')),  # still synchronized with the other variants
    ('redirects', rules({'from': 'de-at/web', 'to': 'en/web'})),  # an address that is only shown is in use
    ('navigation', key(SITE, 'languages/de-ch/navigation', [{'label': 'x', 'page': 'wir.md'}])),
    ('editorial', write(ED + 'fr/general.md', '- x')), ('language-complete', key(SITE, 'languages/de-de/strings/home')),
]


def elements(*names): return key(LAY, 'layouts/guide/elements', list(names))
ALL = LAYOUTS['layouts']['guide']['elements']
SECOND = {'layout': 'standard', 'when': {'type': 'article'}}
def overview(**changes): return key(LAY, 'overviews', [{**WEB, **changes}])
LAYOUT_CASES = [
    ('layouts', elements(*ALL, 'price')), ('layouts', elements('title', 'byline')), ('layouts', elements(*ALL, 'published')), ('layouts', key(LAY, 'default', 'normal')), ('layouts', key(LAY, 'layouts/article', {'purpose': 'x', 'elements': ['title', 'text']})),
    ('layouts', key(LAY, 'rules/0/when/colour', 'red')), ('layouts', key(LAY, 'rules/0/when/primaryCategory', 'wob')), ('layouts', key(LAY, 'rules/0/when', {})), ('layouts', key(LAY, 'rules/0/layout', 'gide')), ('layouts', key(LAY, 'rules/0/when/language', 'de-de')),
    ('layouts', key(LAY, 'rules', [])), ('layouts', elements(*[e for e in ALL if e != 'byline'])),
    ('layout-choice', key(LAY, 'rules', [*LAYOUTS['rules'], SECOND])), ('layout-choice', key(LAY, 'default')), ('layout-choice', meta(ABOUT, 'template: landing')),
    ('templates', remove('design/templates/guide.html')),
    ('output-layout', elements(*[e for e in ALL if e != 'abstract'])), ('output-layout', elements(*[e for e in ALL if e != 'leadImage'])), ('output-layout', elements(*[e for e in ALL if e != 'byline'])), ('output-layout', elements(*ALL, 'authors')),
    ('output-byline', sub(ART, 'Jane Doe', 'Jane Roe')),
    ('layouts', overview(order='random')), ('layouts', overview(order=['20261224-99'])), ('layouts', overview(order=[])), ('layouts', overview(elements=['abstract'])), ('layouts', overview(elements=['title', 'byline'])), ('layouts', overview(when={'category': 'wob'})),
    ('layouts', overview(when={'type': 'article'})), ('layouts', key(LAY, 'overviews', [{'when': {'tag': 'html'}}])), ('layouts', write(LAY, {'default': 'standard', 'overviews': [WEB]})),
    ('output-og-image', sub(LIST, 'media/pages.png', 'media/workflow.svg')), ('output-og-image', sub(ABO, 'content="https://example.com/media/pages.png"', 'content=""')),
    ('output-structured-data', sub(LIST, '"CollectionPage"', '"WebPage"')), ('output-structured-data', sub(ABO, '"primaryImageOfPage"', '"image"')),
    ('layout-choice', key(LAY, 'overviews', [WEB, {**WEB, 'when': {'language': 'en'}, 'order': 'date'}])),
    ('output-layout', overview(elements=['title', 'abstract'])), ('output-layout', overview(elements=['title', 'published'])), ('output-layout', overview(order=['20261224-6'])), ('output-layout', sub(W + 'de/web/index.html', '<time', '<span')),
]
PWHY, PEN = (f.replace('pages', 'planned', 1) for f in (WHY, EN))
def planned(site):  # correct plans, which must not lead to any finding: a new text, a new entry in "changes", an unpublished article
    plan(WHY)(site); body(PWHY, 'Ein neuer Absatz.')(site)
    plan(EN, DE, change={'\nchanges:': f'\nchanges:\n  - date: {PLAN}\n    type: update\n    version: "1.2"\n    note: "Neu."', '\nversion: "1.1"': '\nversion: "1.2"'})(site)
    text = re.sub(r'\n(firstPublished|displayPublished): .*', '', (site / WHY).read_text('utf8'))
    for old, new in (('id', '20261230-91'), ('title', '"Was noch kommt"'), ('slug', 'geplant'), ('status', f'unpublished\npublishAt: {PLAN}')): text = re.sub(rf'\n{old}: .*', f'\n{old}: {new}', text)
    write('data/pages/de/artikel/geplant.md', text)(site)
PLANNED_CASES = [
    ('planned', sub(WHY, '\nlastModified: 2026-12-2', '\nlastModified: 2026-12-1')), ('planned', remove(PEN)), ('planned', sub(WHY, '\nstatus: published', '\nstatus: unpublished')),
    ('block-references', body(PWHY, '{{block:nothing}}')), ('changes', sub(PEN, '    type: update', '    type: fix')), ('time-order', sub(PEN, f'date: {PLAN}', 'date: 2027-02-01T09:00:00+01:00')),
    ('references', sub('data/pages/de/artikel/geplant.md', 'authors: [', 'authors: [nobody, ')),
]
ASTRO_CASES = [('astro-core', body('design/nocms/site.mjs', '// x')), ('astro-pages', write('design/src/pages/x.astro', 'x')), ('astro-settings', key('design/nocms.json', 'forwardingPages', False)), ('astro-settings', key('design/nocms.json', 'errorPage', '404.html')), ('astro-settings', key('design/nocms.json', 'images', {'mode': 'url'}))]
WITHOUT = {'online-sources', 'online-links', 'online-profiles', 'own-modules', 'own-rules', 'own-rules-fixed'}


def archives(site):  # the overviews show one article, so those with two get an archive page
    for name, value in (('overviewArchive', 'month'), ('overviewLimit', 1), ('sitemapSplit', 'month')): key(SITE, name, value)(site)
    new = {}
    for f in sorted((site / W / 'de').rglob('index.html')):
        text = f.read_text('utf8')
        lists = [m for m in re.finditer(r'( *)<ul class="articles">\n([\s\S]*?)\1</ul>\n', text) if len(re.findall('<li>', m[2])) > 1]
        if not lists or '"Article"' in text: continue
        address = f.parent.relative_to(site / W).as_posix()
        name = html.unescape(re.search('<h1>(.*?)</h1>', text)[1])
        both = lists[0][0]
        items = sorted(re.findall(r' *<li>[\s\S]*?</li>\n', both), key=lambda x: re.search('">(.*?)</a>', x)[1])
        nav = '<nav class="archive" aria-labelledby="archive"><h2 id="archive">Archiv</h2><ul><li><a href="2026-12/">Dezember 2026</a></li></ul></nav>'
        f.write_text(text.replace(both, f'<ul class="articles">\n{items[0]}</ul>\n').replace('</main>', nav + '</main>'), 'utf8', newline='\n')
        # the archive page is one level deeper
        page = re.sub(r'<main id="content">[\s\S]*</main>', lambda m: f'<main id="content"><h1>{name}: Dezember 2026</h1>{both}</main>', text)
        page = re.sub(r'(href|src)="(?!https?:|#|data:)([^"]*)"(?! lang="de")', lambda m: f'{m[1]}="../{"" if m[2] == "./" else m[2]}"', page)
        page = re.sub(r'srcset="[^"]*"', '', page)
        url = f'https://example.com/{address}/'
        for old, now in ((f'<title>{name} – ', f'<title>{name}: Dezember 2026 – '), (f'property="og:title" content="{name}"', f'property="og:title" content="{name}: Dezember 2026"'), (f'<li aria-current="page">{name}</li>', f'<li><a href="../">{name}</a></li><li aria-current="page">Dezember 2026</li>'),
                         (f'rel="canonical" href="{url}"', f'rel="canonical" href="{url}2026-12/"'), (f'property="og:url" content="{url}"', f'property="og:url" content="{url}2026-12/"')):
            assert old in page, (address, old)
            page = page.replace(old, now)
        page = re.sub(r'(name="description" content=|property="og:description" content=)"[^"]*"', rf'\1"{name}: alle Artikel aus Dezember 2026"', page)
        page = page.replace('property="og:type" content="profile"', 'property="og:type" content="website"')
        data = json.loads(next(x for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', page) if 'BreadcrumbList' in x))
        data['itemListElement'].append({'@type': 'ListItem', 'position': len(data['itemListElement']) + 1, 'name': 'Dezember 2026', 'item': f'{url}2026-12/'})
        page = re.sub(r' *<script type="application/ld\+json">.*?</script>\n', '', page).replace('</head>', f'<script type="application/ld+json">{json.dumps(data, ensure_ascii=False)}</script></head>')
        new[f'{address}/2026-12/index.html'] = page
    for f, page in new.items(): write(W + f, page)(site)
    urls = re.findall(r'  <url>.*?</url>\n', (site / W / 'sitemap.xml').read_text('utf8'), re.S)
    head = (site / W / 'sitemap.xml').read_text('utf8').split('<urlset')[0]
    loc = lambda u: re.search('<loc>(.*?)</loc>', u)[1]
    mod = lambda u: (re.findall('<lastmod>(.*?)</lastmod>', u) or [''])[0]
    dates = {loc(u): mod(u) for u in urls}
    is_article = lambda u: '"Article"' in (site / W / loc(u).replace('https://example.com/', '') / 'index.html').read_text('utf8')
    first = {}
    for f in new:  # an overview now has the date of the only article it shows
        parent = f[:-len('2026-12/index.html')]
        link = re.search(r'<ul class="articles">[\s\S]*?href="([^"]*)"', (site / W / parent / 'index.html').read_text('utf8'))[1]
        first['https://example.com/' + parent] = dates['https://example.com/' + os.path.normpath(parent + link).replace(os.sep, '/') + '/']
    parts = {'pages': [re.sub('<lastmod>.*?</lastmod>', lambda m: f'<lastmod>{first.get(loc(u), mod(u))}</lastmod>', u) for u in urls if not is_article(u)], '2026-12': [u for u in urls if is_article(u)] + [f'  <url>\n    <loc>https://example.com/{f[:-10]}</loc>\n    <lastmod>{dates["https://example.com/" + f[:-18]]}</lastmod>\n  </url>\n' for f in new]}
    space = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'
    for part, own in parts.items(): write(W + f'sitemap-{part}.xml', f'{head}<urlset {space}>\n{"".join(own)}</urlset>\n')(site)
    write(W + 'sitemap.xml', f'{head}<sitemapindex {space}>\n' + ''.join(f'  <sitemap>\n    <loc>https://example.com/sitemap-{part}.xml</loc>\n    <lastmod>{max(map(mod, own))}</lastmod>\n  </sitemap>\n' for part, own in parts.items()) + '</sitemapindex>\n')(site)
WEBDE, ARCH = W + 'de/web/index.html', W + 'de/web/2026-12/index.html'
def whole(*more):  # settings for an archive of the whole website, without its pages
    def change(site):
        key(SITE, 'siteArchive', 'month')(site)
        for l, word in (('en', 'archive'), ('de', 'archiv')): key(SITE, f'languages/{l}/archivePath', word)(site)
        for other in more: other(site)
    return change


ARCHIVE_CASES = [  # with archives()
    ('archive-settings', key(SITE, 'siteArchive', 'year')), ('archive-settings', key(SITE, 'siteArchive', 'month')), ('output-archives', whole()), ('language-complete', whole(key(SITE, 'languages/de/strings/archiveAll'))),
    ('address-characters', whole(key(SITE, 'languages/de/archivePath', 'Archiv!'))), ('address-unique', whole(copy(ABOUT, 'data/pages/en/archive.md'))), ('address-unique', whole(key(SITE, 'languages/en/archivePath', 'web'))),
    ('navigation', key(SITE, 'languages/de/navigation', [{'label': 'Archiv', 'archive': True}])), ('links', lambda site: (site / ABOUT).write_text((site / ABOUT).read_text('utf8') + '\n[All](archive:all)\n', 'utf8', newline='\n')),
    ('language-complete', key(SITE, 'languages/de/strings/archiveOlder')),
    ('archive-settings', key(SITE, 'overviewArchive', 'year')), ('archive-settings', key(SITE, 'overviewLimit', 0)), ('archive-settings', key(SITE, 'overviewLimit', 'all')), ('archive-settings', key(SITE, 'sitemapSplit', 'day')),
    ('output-archives', remove(ARCH)), ('output-archives', sub(WEBDE, '<a href="2026-12/">', '<a href="./">')), ('output-archives', sub(ARCH, '/warum-statische-seiten/"', '/warum/"')), ('output-archives', sub(ARCH, '</main>', '<a href="../statische-webseiten/2026-12/">x</a></main>')),
    ('output-overviews', key(SITE, 'overviewLimit', 2)), ('output-orphans', key(SITE, 'overviewArchive', 'none')), ('output-orphans', copy(ARCH, W + 'de/web/2026-11/index.html')), ('output-canonical', sub(ARCH, 'rel="canonical" href="https://example.com/de/web/2026-12/"', 'rel="canonical" href="https://example.com/de/web/"')),
    ('output-breadcrumb', sub(ARCH, '<li aria-current="page">Dezember 2026</li>', '')), ('output-metadata', sub(ARCH, '<h1>Web: Dezember 2026', '<h1>Web')), ('output-languages', sub(ARCH, 'en/web/" lang="en"', '" lang="en"')),
    ('output-sitemap', key(SITE, 'sitemapSplit', 'none')), ('output-sitemap', key(SITE, 'sitemapSplit', 'week')), ('output-sitemap', sub(W + 'sitemap.xml', 'sitemap-2026-12.xml', 'sitemap-2026-11.xml')), ('output-sitemap', copy(W + 'sitemap-2026-12.xml', W + 'sitemap-2026-11.xml')), ('output-sitemap', sub(W + 'sitemap-2026-12.xml', '/de/web/2026-12/', '/de/web/')),
    ('output-changes', sub(W + 'sitemap-pages.xml', '/de/web/</loc>\n    <lastmod>2026', '/de/web/</loc>\n    <lastmod>2025')), ('output-xml', remove(W + 'sitemap-2026-12.xml')), ('output-mark', sub(W + 'sitemap-pages.xml', '<!-- Made with Text-Centipede NoCMS -->\n', '')),
]


def run(site): return subprocess.run(['node', str(SCRIPTS / 'check.mjs'), str(site)], capture_output=True, text=True, encoding='utf8')
def summary(out): return re.sub(r'\n\nLeft for you[\s\S]*', '', out)


def main():
    ok = True
    lists = [AGENT / 'skills/check-page/references/technical.md', *AGENT.glob('render/*/CHECKS.md'), *AGENT.glob('store/*/STORE.md')]
    listed = {i for f in lists for i in re.findall(r'^- \[ \] `([a-z-]+)`: ', f.read_text('utf8'), re.M)}
    code = '\n'.join(f.read_text('utf8') for f in SCRIPTS.rglob('*.mjs'))
    used = {i for i in listed if f"'{i}'" in code}
    direct = set(re.findall(r"\b(?:report|note|left|own|link|differs)\(\s*'([a-z-]+)'", code)) | set(re.findall(r"'((?:output|store|astro|online)-[a-z-]+)'", code))
    for text, ids in (('In a list, but not in the program', listed - used), ('In the program, but not in a list', direct - listed), ('Without a test', listed - WITHOUT - {c[0] for c in CASES + DOMAIN_CASES + LAYOUT_CASES + COUNTRY_CASES + PLANNED_CASES + ARCHIVE_CASES + ASTRO_CASES})):
        if ids: ok = False; print(f'{text}: {", ".join(sorted(ids))}')
    for name in ('layouts.mjs', 'regions.mjs', 'periods.mjs', 'embeds.mjs'):
        if (SCRIPTS / 'lib' / name).read_bytes() != (AGENT / 'render/astro/assets/design/nocms' / name).read_bytes(): ok = False; print(f'The two copies of {name} differ')
    if len({f.read_bytes() for f in (AGENT / 'render/pure-static-html/assets/embeds.js', AGENT / 'render/astro/assets/design/nocms/embeds.js', ROOT / 'example.com/design/embeds.js')}) > 1: ok = False; print('The copies of embeds.js differ')
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        pair = Path(tmp) / 'two'
        shutil.copytree(ROOT / 'example.com', pair)
        two(pair)
        laid = Path(tmp) / 'layouts'
        shutil.copytree(ROOT / 'example.com', laid)
        guide(laid)
        many_countries = Path(tmp) / 'countries'
        shutil.copytree(ROOT / 'example.com', many_countries)
        countries(many_countries)
        ahead = Path(tmp) / 'planned'
        shutil.copytree(ROOT / 'example.com', ahead)
        planned(ahead)
        old = Path(tmp) / 'archives'
        shutil.copytree(ROOT / 'example.com', old)
        archives(old)
        cases = [(old, *c) for c in ARCHIVE_CASES] + [(ahead, *c) for c in PLANNED_CASES] + [(ROOT / 'example.com', *c) for c in CASES] + [(pair, *c) for c in DOMAIN_CASES] + [(laid, *c) for c in LAYOUT_CASES] + [(many_countries, *c) for c in COUNTRY_CASES] + ([(ASTRO, *c) for c in ASTRO_CASES] if ASTRO else [])
        if args: cases = [c for c in cases if c[1] in args]
        for base in {c[0] for c in cases}:
            r = run(base)
            if r.returncode: ok = False; print(f'{base} has errors:\n{summary(r.stdout)}{r.stderr}')

        def test(job):
            number, (base, id, change) = job
            site = Path(tmp) / str(number)
            # the history is only needed for the checks of the store module, and slow to copy
            shutil.copytree(base, site, ignore=shutil.ignore_patterns('node_modules', *([] if id.startswith('store') else ['history'])))
            change(site)
            r = run(site)
            return number, id, f'[{id}]' in r.stdout and r.returncode in (0, 1), summary(r.stdout) + r.stderr
        with ThreadPoolExecutor(min(8, os.cpu_count() or 2)) as pool: results = list(pool.map(test, enumerate(cases)))
    for number, id, found, out in results:
        if not found: ok = False; print(f'\nNOT FOUND: {id}, case {number}\n{out[:900]}')
        elif args: print(f'\n{id}, case {number}\n{out}')
    print(f'\n{sum(r[2] for r in results)} of {len(results)} mistakes found, {len({r[1] for r in results})} ids{"" if ASTRO else ", without the render module astro (--astro)"}')
    return 0 if ok else 1


sys.exit(main())
