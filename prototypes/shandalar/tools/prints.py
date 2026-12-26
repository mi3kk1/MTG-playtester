# Which cards are no part of this world → src/prints.js: those that only exist as Universes Beyond, Secret Lair, the legends of Reality Fracture, those banned
# in Commander, and the official Game Changers (which only the vaults give away)
#   python3 tools/prints.py default_cards.jsonl.gz
# Source: Scryfall's card list as published by github.com/JustJakeOne/mtg-card-index (branch data).
# The printings themselves come from the engine (ids.bin: ordinary ones only, since 24.14).
import base64, collections, gzip, json, os, re, sys, unicodedata
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = next(p for p in (os.path.join(HERE, 'engine', 'src'), os.path.join(HERE, '..', '..', 'src')) if os.path.exists(p))
def norm(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if not ('\u0300' <= c <= '\u036f')).lower()
    return re.sub(r'[^a-z0-9/]+', ' ', re.sub("[’']", '', s)).strip()
LAIR = {'sld', 'slp', 'slu', 'slc', 'slz'}
# Reality Fracture plays in another multiverse: its legends are other versions of the people we meet here. Its other cards may stay
OTHER = {'fra', 'frc', 'pfra', 'yfra'}
def legend(p): t = (p.get('type_line') or '').split(' // ')[0]; return 'Legendary' in t and 'Creature' in t
def alien(p): return p['set'] in OTHER and legend(p) or 'universesbeyond' in (p.get('promo_types') or []) or p.get('security_stamp') == 'triangle' or p['set'] in LAIR
own, known, banned, changer = set(), set(), set(), set()
Q = {'common': 0, 'uncommon': 1, 'rare': 2, 'special': 2, 'mythic': 3, 'bonus': 3}
NORMAL = {'core', 'expansion', 'masters', 'draft_innovation', 'commander', 'starter'}
printed, usual = {}, {} # rarity by printing (normal sets only); how often a name has which rarity in normal sets
for l in gzip.open(sys.argv[1], 'rt', encoding='utf8'):
    p = json.loads(l)
    normal = p['set_type'] in NORMAL and not p.get('promo')
    if normal: printed[p['id'].replace('-', '')] = Q[p['rarity']]
    if p['layout'] in ('token', 'double_faced_token', 'art_series', 'emblem', 'front_card'): continue
    for k in {norm(p['name']), norm(p['name'].split(' // ')[0])}:
        known.add(k)
        if (p.get('legalities') or {}).get('commander') == 'banned': banned.add(k)
        if p.get('game_changer'): changer.add(k)
        if not alien(p): own.add(k)
        usual.setdefault(k, [[0] * 4, [0] * 4])[not normal or p['lang'] != 'en'][Q[p['rarity']]] += 1
names = [l.split('\t')[0] for l in gzip.open(os.path.join(SRC, 'cards.gz'), 'rt', encoding='utf8').read().split('\n===\n')[0].split('\n') if l[0] != '>']
never = [i for i, n in enumerate(names) if norm(n) in known - own]
# gift boxes and promos print everything as rare: there the rarity that the card has most often in normal sets counts
def often(n):
    for L in usual.get(norm(n), []):
        if any(L): return max(range(4), key=lambda q: (L[q], -q))
    return 0
# the rarity that is printed on the very card the engine shows a picture of (ids.bin); three cards in one character
ids = open(os.path.join(SRC, 'ids.bin'), 'rb').read()
rar = [printed.get(ids[i * 16:i * 16 + 16].hex(), -1) for i, n in enumerate(names)]
rar = [often(n) if q < 0 else q for q, n in zip(rar, names)]
print(sum(ids[i * 16:i * 16 + 16].hex() in printed for i in range(len(names))), 'of', len(names), 'rarities from the shown printing')
rar += [0] * (-len(rar) % 3)
B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
rars = ''.join(B64[rar[i] * 16 + rar[i + 1] * 4 + rar[i + 2]] for i in range(0, len(rar), 3))
blob = base64.b64encode(b''.join(i.to_bytes(2, 'big') for i in never)).decode()
listed = lambda S: json.dumps([n for n in names if norm(n) in S], ensure_ascii=False)
open(os.path.join(HERE, 'src', 'prints.js'), 'w', encoding='utf8').write(
    "// Made by tools/prints.py: places in the card list of cards that only exist as Universes Beyond, Secret Lair, and legends of Reality Fracture\n"
    f"const NEVER = '{blob}';\n// banned in Commander, and the official Game Changers, as the engine spells them\nconst BANNED = {listed(banned)};\nconst CHANGERS = {listed(changer)};\n// real rarity of the pictured printing, three cards in one base64 character (0 common to 3 mythic)\nconst PRINTED = '{rars}';\nif (typeof module !== 'undefined') module.exports = {{ NEVER, BANNED, CHANGERS, PRINTED }};\n")
print(len(never), 'cards kept out')
