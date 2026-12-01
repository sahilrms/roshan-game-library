"""Syntax-check every inline <script> in games/*/index.html plus the shared JS files.

Usage (from the project root):   python tools/check_games.py
Needs Node.js on the PATH (it only runs `node --check`, nothing is executed).
Exit code is 1 if any script has a syntax error.
"""
import glob, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = 0

def check(code, label):
    global bad
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
        f.write(code); path = f.name
    r = subprocess.run(['node', '--check', path], capture_output=True, text=True)
    os.unlink(path)
    if r.returncode:
        bad += 1; print('FAIL', label, '\n', r.stderr[:500])

for page in sorted(glob.glob(os.path.join(ROOT, 'games', '*', 'index.html'))):
    html = open(page, encoding='utf-8').read()
    for i, block in enumerate(re.findall(r'<script>(.*?)</script>', html, re.S)):
        check(block, os.path.relpath(page, ROOT) + ' [script %d]' % i)

for js in [os.path.join(ROOT, 'shared', 'lib.js'), os.path.join(ROOT, 'games', 'adventure', 'game.js'), os.path.join(ROOT, 'sw.js')]:
    check(open(js, encoding='utf-8').read(), os.path.relpath(js, ROOT))

# the home page, the service worker list and the folders must agree
home = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
cards = re.findall(r"\{ id:'([a-z0-9]+)'", home)
cached = set(re.findall(r"'([a-z0-9]+)'", re.search(r'const GAMES = \[(.*?)\]', sw, re.S).group(1)))
folders = {d for d in os.listdir(os.path.join(ROOT, 'games')) if os.path.isdir(os.path.join(ROOT, 'games', d))}
for label, diff in [('cards with no folder', set(cards) - folders), ('folders with no card', folders - set(cards)),
                    ('folders missing from sw.js GAMES', folders - cached), ('duplicate card ids', {c for c in cards if cards.count(c) > 1})]:
    if diff: bad += 1; print('FAIL', label, sorted(diff))

print('%d games, %d problem(s)' % (len(folders), bad))
sys.exit(1 if bad else 0)
