"""Tests the check program of the skill check-page: python tools/test-check.py [--astro <website with output>] [id ...]

1. Every id in the checklists is implemented, and the other way round.
2. example.com has no errors.
3. For every id, mistakes are built into a copy of example.com, and the program has to find each of them.
"""
import json, os, re, shutil, struct, subprocess, sys, tempfile, zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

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
def rules(*r): return write('data/redirects.json', list(r))
def png(file, width, height):
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 1, 0, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(b'\0' * ((width + 7) // 8 + 1) * height)) + chunk(b'IEND', b'')
    return lambda site: (site / file).write_bytes(data)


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
    ('recheck', sub(EN, 'recheck: P6M', 'recheck: soon')), ('recheck', sub(EN, 'recheckFrom: 2026-12-25T15:04:03+01:00\n', '')), ('recheck', sub(EN, 'recheck: P6M\n', '')), ('change-info', key(SITE, 'changeInfo', 'all')), ('change-info', sub(EN, 'changeInfo: list', 'changeInfo: all')),
    ('external-links-setting', key(SITE, 'externalLinksNewTab', 'yes')), ('lead-image', many(png('data/media/pages.png', 1000, 500), key('data/media/pages.png.json', 'width', 1000), key('data/media/pages.png.json', 'height', 500))), ('lead-image', sub(EN, 'leadImage: pages.png', 'leadImage: workflow.svg')),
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
    ('links', sub(EN, '../about.md', '../About.md')), ('links', sub(EN, 'media/workflow.svg', 'media/nothing.svg')), ('links', body(ABOUT, '[x](tag:nothing)')), ('links-unpublished', sub(ABOUT, 'status: published', 'status: unpublished')),
    # store
    ('store-changes', lambda s: next((s / 'history').iterdir()).joinpath('change.json').write_text('{', 'utf8')), ('store-changes', lambda s: next((s / 'history').iterdir()).rename(s / 'history/20200101T000000Z')), ('store-files', lambda s: next(f for f in (s / 'history').rglob('files/data/**/*') if f.is_file()).unlink()), ('store-state', body(ABOUT, 'x')), ('store-public', write(W + 'history/x.json', '{}')),
    # output
    ('output-pages', remove(ART)), ('output-overviews', remove(LIST)), ('output-overviews', sub(LIST, 'how-a-page-is-made/"', 'how/"')), ('output-authors', remove(W + 'en/authors/jane-doe/index.html')), ('output-authors', sub(W + 'de/autoren/jane-doe/index.html', 'warum-statische-seiten/"', 'warum/"')),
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
    ('output-robots-txt', write(W + 'robots.txt', 'User-agent: *\n')),
]
ASTRO_CASES = [('astro-core', body('design/nocms/site.mjs', '// x')), ('astro-pages', write('design/src/pages/x.astro', 'x')), ('astro-settings', key('design/nocms.json', 'forwardingPages', False)), ('astro-settings', key('design/nocms.json', 'errorPage', '404.html')), ('astro-settings', key('design/nocms.json', 'images', {'mode': 'url'}))]
WITHOUT = {'online-sources', 'online-links', 'online-profiles', 'own-modules', 'own-rules', 'own-rules-fixed'}


def run(site): return subprocess.run(['node', str(SCRIPTS / 'check.mjs'), str(site)], capture_output=True, text=True, encoding='utf8')
def summary(out): return re.sub(r'\n\nLeft for you[\s\S]*', '', out)


def main():
    ok = True
    lists = [AGENT / 'skills/check-page/references/technical.md', *AGENT.glob('render/*/CHECKS.md'), *AGENT.glob('store/*/STORE.md')]
    listed = {i for f in lists for i in re.findall(r'^- \[ \] `([a-z-]+)`: ', f.read_text('utf8'), re.M)}
    code = '\n'.join(f.read_text('utf8') for f in SCRIPTS.rglob('*.mjs'))
    used = {i for i in listed if f"'{i}'" in code}
    direct = set(re.findall(r"\b(?:report|note|left|own|link|differs)\(\s*'([a-z-]+)'", code)) | set(re.findall(r"'((?:output|store|astro|online)-[a-z-]+)'", code))
    for text, ids in (('In a list, but not in the program', listed - used), ('In the program, but not in a list', direct - listed), ('Without a test', listed - WITHOUT - {c[0] for c in CASES + ASTRO_CASES})):
        if ids: ok = False; print(f'{text}: {", ".join(sorted(ids))}')
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        cases = [(ROOT / 'example.com', *c) for c in CASES] + ([(ASTRO, *c) for c in ASTRO_CASES] if ASTRO else [])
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
