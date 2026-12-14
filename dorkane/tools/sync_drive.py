"""Rebuild ../data.js from the public Google Drive folder that is the site.

Drive layout (folder names are matched loosely, Hebrew or English):
  <root folder>                        <- shared "anyone with the link"
    TouchDesigner/                     files here = shown under "הכל"
      נבחרות/   מגיב לסאונד/   אבסטרקט/   (any other subfolder = regular)
      a file with "reel" or "תיק עבודות" in its name = the reel button
    וידאו/                             files here = "סרטים"
      קצרים/                           = "קצרים וניסויים"
File name = title on the site. Put "1 ", "2 "... in front to set the order (the number is hidden).
Run: python3 sync_drive.py <root folder id>
"""
import html, json, re, sys, urllib.request
from pathlib import Path
sys.path.insert(0, __file__.rsplit('/', 1)[0] if '/' in __file__ else '.')
from titles import clean

def listing(fid):
    req = urllib.request.Request('https://drive.google.com/embeddedfolderview?id=' + fid,
                                 headers={'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en'})
    page = urllib.request.urlopen(req, timeout=30).read().decode('utf-8')
    out = []
    for m in re.finditer(r'<a href="https://drive\.google\.com/(file/d|drive/folders)/([\w-]+)[^"]*".*?flip-entry-title">([^<]*)<', page, re.S):
        out.append(('folder' if 'folders' in m.group(1) else 'file', m.group(2), html.unescape(m.group(3)).strip()))
    return out

VIDEO_EXT = re.compile(r'\.(mov|mp4|m4v|webm|avi|mkv)$', re.I)
def order_key(name):
    name = re.sub(r'^(עותק של )+', '', name).strip()
    m = re.match(r'^\s*(\d+)[\s_-]+', name)
    return (int(m.group(1)) if m else 10**6, name.lower())
FILM_FIX = {'heavy matirials': 'Heavy materials', 'בעולם אחר- in another world': 'בעולם אחר – In another world',
            'i dreamt i was a butterfly': 'I dreamt I was a butterfly', 'working late waking early': 'Working late, waking early',
            'kanaan': 'Kanaan', 'faith': 'Faith'}
def title(name):
    n = re.sub(r'^(עותק של )+', '', name).strip()
    n = re.sub(r'^\s*\d+[\s_-]+(?=\D)', '', n)
    n = re.sub(r'\.(mp4|mov|m4v|webm|avi|mkv)\b', ' ', n, flags=re.I)
    n = re.sub(r'\b(dor kane|movie|final)\b|\b\d\d\.\d\d\s*$', ' ', n, flags=re.I)
    n = re.sub(r'\s+', ' ', n).strip()
    return FILM_FIX.get(n.lower()) or clean(n)
def files(fid):
    return sorted([(n, i) for k, i, n in listing(fid) if k == 'file' and VIDEO_EXT.search(n)], key=lambda x: order_key(x[0]))
def folders(fid):
    return [(n, i) for k, i, n in listing(fid) if k == 'folder']
def has(name, *words):
    n = name.lower()
    return any(w in n for w in words)

root = sys.argv[1]
td, films, reel = [], [], None
for name, fid in folders(root):
    if has(name, 'touch'):
        for fname, i in files(fid):
            if has(fname, 'reel', 'תיק עבודות'):
                reel = {'t': 'TouchDesigner reel', 'id': i}
            else:
                td.append({'t': title(fname), 'id': i, 'tag': 'td', 'sel': False})
        subs = folders(fid)
        if not any(has(sub, 'נבחר', 'select', 'best') for sub, _ in subs):
            for x in td: x['sel'] = True   # no "נבחרות" folder: files directly in the folder are the selected ones
        for sub, sid in subs:
            sel = has(sub, 'נבחר', 'select', 'best')
            tag = 'sound' if has(sub, 'סאונד', 'sound', 'music') else 'abstract' if has(sub, 'אבסטרקט', 'abstract') else 'td'
            for fname, i in files(sid):
                td.append({'t': title(fname), 'id': i, 'tag': tag, 'sel': sel})
    elif has(name, 'וידאו', 'video', 'סרט', 'film'):
        for fname, i in files(fid):
            films.append({'t': title(fname), 'id': i, 'kind': 'film'})
        for sub, sid in folders(fid):
            kind = 'short' if has(sub, 'קצר', 'short', 'ניסוי') else 'film'
            for fname, i in files(sid):
                films.append({'t': title(fname), 'id': i, 'kind': kind})

def public_videos(folder_id, visited):
    if folder_id in visited:
        return
    visited.add(folder_id)
    entries = listing(folder_id)
    yield from sorted(
        ((name, file_id) for kind, file_id, name in entries
         if kind == 'file' and VIDEO_EXT.search(name)),
        key=lambda item: order_key(item[0]),
    )
    for kind, child_id, name in entries:
        if kind == 'folder':
            yield from public_videos(child_id, visited)

td.sort(key=lambda x: not x['sel'])  # selected first, keep order otherwise
_seen = set(); td = [x for x in td if not (x['t'].lower() in _seen or _seen.add(x['t'].lower()))]  # same title twice: keep the first
if not td and not films:
    sys.exit('Nothing found in the Drive folder (is it shared "anyone with the link"?). data.js left unchanged.')
old = open('../data.js', encoding='utf-8').read()
prev = json.loads(old[old.index('{'):old.rindex('}') + 1])
td = td or [item for item in prev['td'] if not item.get('drive_only')]
interactive_config = Path(__file__).with_name('interactive-folder.txt')
if interactive_config.exists():
    interactive_root = interactive_config.read_text(encoding='utf-8').strip()
    if re.fullmatch(r'[\w-]+', interactive_root) is None:
        sys.exit('Invalid Interactive folder ID; catalog unchanged.')
    by_id = {item['id']: item for item in td}
    duplicate_config = interactive_config.with_name('interactive-duplicates.json')
    duplicates = json.loads(duplicate_config.read_text(encoding='utf-8')) if duplicate_config.exists() else {}
    interactive_videos = list(public_videos(interactive_root, set()))
    drive_titles = {file_id: title(filename) for filename, file_id in interactive_videos}
    for filename, file_id in interactive_videos:
        if file_id in duplicates and drive_titles.get(duplicates[file_id]) == drive_titles[file_id]:
            continue
        if file_id in by_id:
            by_id[file_id]['interactive'] = True
            continue
        item = {'t': title(filename), 'id': file_id, 'tag': 'interactive',
                'sel': False, 'interactive': True, 'drive_only': True}
        td.append(item)
        by_id[file_id] = item
def ai_title(filename):
    name = re.sub(r'^(עותק של )+', '', filename).strip()
    name = re.sub(r'^\s*\d+[\s_-]+(?=\D)', '', name)
    return VIDEO_EXT.sub('', name).strip() or filename

def read_ai_tree(folder_id, name, visited):
    if folder_id in visited:
        return None
    visited.add(folder_id)
    entries = listing(folder_id)
    videos = sorted(
        ((filename, file_id) for kind, file_id, filename in entries
         if kind == 'file' and VIDEO_EXT.search(filename)), key=lambda item: order_key(item[0]))
    children = []
    for kind, child_id, child_name in entries:
        if kind == 'folder':
            child = read_ai_tree(child_id, child_name, visited)
            if child is not None:
                children.append(child)
    return {'name': name, 'videos': videos, 'folders': children}

def flatten_ai_tree(node):
    yield from node['videos']
    for child in node['folders']:
        yield from flatten_ai_tree(child)

def ai_folder_catalog(node, reference):
    return {'name': node['name'],
            'works': list(dict.fromkeys(reference[file_id] for _, file_id in node['videos'])),
            'folders': [ai_folder_catalog(child, reference) for child in node['folders']]}

ai = []
ai_folders = None
ai_config = Path(__file__).with_name('ai-folder.txt')
if ai_config.exists():
    ai_root = ai_config.read_text(encoding='utf-8').strip()
    if re.fullmatch(r'[\w-]+', ai_root) is None:
        sys.exit('Invalid AI Works folder ID; catalog unchanged.')
    ai_tree = read_ai_tree(ai_root, '', set())
    ai_videos = list(flatten_ai_tree(ai_tree))
    duplicate_config = ai_config.with_name('ai-duplicates.json')
    duplicates = json.loads(duplicate_config.read_text(encoding='utf-8')) if duplicate_config.exists() else {}
    ai_names = {file_id: ai_title(filename) for filename, file_id in ai_videos}
    reference = {file_id: duplicates[file_id] if file_id in duplicates
                 and ai_names.get(duplicates[file_id]) == name else file_id
                 for file_id, name in ai_names.items()}
    seen_ai = set()
    for _, file_id in ai_videos:
        canonical_id = reference[file_id]
        if canonical_id not in seen_ai:
            ai.append({'t': ai_names[canonical_id], 'id': canonical_id, 'drive_only': True})
            seen_ai.add(canonical_id)
    ai_folders = ai_folder_catalog(ai_tree, reference)
data = {'reel': reel or prev.get('reel'), 'td': td, 'films': films or prev['films'],
        'ai': ai, 'aiFolders': ai_folders}
open('../data.js', 'w', encoding='utf-8').write(
    '// Built automatically from the Google Drive folder. Edit the Drive folder, not this file.\n'
    'window.SITE = ' + json.dumps(data, ensure_ascii=False, indent=1) + ';\n')
print(len(td), 'TouchDesigner works,', sum(x['sel'] for x in td), 'selected,', len(films), 'films')
