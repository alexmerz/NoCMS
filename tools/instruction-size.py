"""Estimates how many tokens of instructions Claude reads for typical tasks, and compares them with an earlier version.

    python tools/instruction-size.py [git ref]      default: the latest tag

Tokens are estimated as characters / 4. The lists say what the skills tell Claude to read for a task. Adapt them when that changes.
A file that did not exist in the earlier version was split off or is new, so the comparison uses PARTS_OF for it.
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CP = 'skills/create-page/references/'
SETUP = 'skills/setup/references/'
PROGRAM = 'skills/check-page/scripts/check.mjs'
PARTS_OF = {
    CP + 'site-settings.md': CP + 'data-format.md', CP + 'sources.md': CP + 'data-format.md', CP + 'recheck.md': CP + 'data-format.md',
    CP + 'public-changes.md': CP + 'data-format.md', CP + 'categories-tags.md': CP + 'data-format.md', CP + 'add-language.md': 'skills/create-page/SKILL.md',
    SETUP + 'new-website.md': 'skills/setup/SKILL.md', SETUP + 'update.md': 'skills/setup/SKILL.md',
}


def skill(name):
    return f'skills/{name}/SKILL.md'


STORE = ['store/README.md', 'store/files/STORE.md']
PURE = [skill('render'), 'render/pure-static-html/RENDER.md', 'render/pure-static-html/STRUCTURED-DATA.md']
ASTRO = [skill('render'), 'render/astro/RENDER.md']
CHECK = [skill('check-page')] + [f'skills/check-page/references/{n}.md' for n in ('accessibility', 'content')]
LISTS = ['skills/check-page/references/technical.md', 'render/pure-static-html/CHECKS.md', 'render/astro/CHECKS.md']  # without the program
W = 'skills/editorial/references/writing.md'
REVIEW = ['agents/text-reviewer.md', W, 'skills/check-page/references/quality.md']  # read by the independent agent
ARTICLE = [skill('create-page'), W, skill('review-text'), CP + 'data-format.md', CP + 'addresses.md', CP + 'internal-links.md', *STORE, *CHECK]
TASKS = {
    'Write an article': ARTICLE + PURE,
    'Write an article with sources and an image': ARTICLE + PURE + [CP + 'sources.md', CP + 'images.md', 'render/pure-static-html/IMAGES.md'],
    'Write an article, without the check program': ARTICLE + PURE + LISTS[:2],
    'Write an article, Astro': ARTICLE + ASTRO,
    'Set up a new website': [skill('setup'), SETUP + 'new-website.md', skill('create-page'), CP + 'data-format.md', CP + 'site-settings.md', CP + 'addresses.md', *STORE, 'render/README.md', *PURE, *CHECK,
                             'backend/README.md', 'backend/manual/BACKEND.md', 'routing/README.md', 'routing/pages/ROUTING.md'],
    'Change a setting': [skill('setup'), CP + 'site-settings.md', skill('create-page'), *STORE, *PURE],
    'Upload with SFTP': [skill('deploy'), 'backend/README.md', 'backend/sftp/BACKEND.md', 'routing/README.md', 'routing/pages/ROUTING.md', *CHECK],
    'Upload to Firebase': [skill('deploy'), 'backend/README.md', 'backend/gcp-simple-firebase/BACKEND.md', 'routing/README.md', 'routing/firebase/ROUTING.md', *CHECK],
    'The independent agent, for each text': REVIEW,
    'Import rules for texts': [skill('editorial'), 'skills/editorial/references/rulebook.md', 'skills/editorial/references/import.md', W, skill('create-page'), *STORE],
    'Plan a publication, SFTP': [skill('publish-later'), skill('deploy'), 'backend/README.md', 'backend/sftp/BACKEND.md', 'routing/README.md', 'routing/pages/ROUTING.md', skill('create-page'), CP + 'data-format.md', *STORE, *CHECK],
    'Insert a video or a script into an article': ARTICLE + PURE + [CP + 'embedding.md'],
    'Divide overviews by month': [skill('setup'), CP + 'site-settings.md', CP + 'archives.md', skill('create-page'), *STORE, *PURE],
    'Set a date for a recheck': [skill('recheck'), CP + 'recheck.md', skill('create-page'), *STORE],
}


def git(*args):
    return subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True, encoding='utf8')


ref = sys.argv[1] if len(sys.argv) > 1 else git('describe', '--tags', '--abbrev=0').stdout.strip()


def tokens(text):
    return round(len(text) / 4)


def now(name):
    return (ROOT / 'agent' / name).read_text('utf8')


def before(name):
    result = git('show', f'{ref}:agent/{name}')
    return result.stdout if result.returncode == 0 else None


def line(label, old, new):
    print(f'{label:46}{old:8}{new:8}{(new - old) / old * 100 if old else 0:+7.0f} %')


print(f'{"Estimated tokens":46}{ref:>8}{"now":>8}')
description = lambda text: re.search(r'(?m)^description: (.*)$', text or '')
skills = sorted(p.parent.name for p in (ROOT / 'agent/skills').glob('*/SKILL.md'))
size = lambda read: sum(tokens(m[1]) for m in (description(read(skill(n))) for n in skills) if m)
line('Every chat: descriptions of the skills', size(before), size(now))
for task, names in TASKS.items():
    names = list(dict.fromkeys(names))
    # up to 0.6.1 the checklists were always read
    lists = LISTS[:2] + (LISTS[2:] if 'render/astro/RENDER.md' in names else []) if CHECK[0] in names and before(PROGRAM) is None else []
    old = {name if before(name) is not None else PARTS_OF.get(name) for name in [*names, *lists]} - {None}
    line(task, sum(tokens(before(name) or '') for name in old), sum(tokens(now(name)) for name in names))
