# Quarter, profile and rear heads (facing right), same construction as the front plate.
import math, json, sys
sys.path.insert(0, sys.path[0])
from kit import G, ell, poly, union, clump
from heads2 import crown, front

def finish(g, neck_rows=(27, 28)):
    for y in range(1, 36):
        for x in range(40):
            if g.tag[y][x] == 'face' and g.tag[y - 1][x] == 'hair': g.set(x, y, 's', 'face')
    for y in range(35, -1, -1):
        for x in range(40):
            if g.tag[y][x] == 'hair' and y + 1 < 36 and g.tag[y + 1][x] in ('face', 'neck'): g.set(x, y, 'a', 'hair')

QEYES = {'open': (['KKKKK', 'QBBEK', 'BBBE.', 'EBEP.', 'PPPP.'], ['KKK', 'BEK', 'EP.', 'PP.']),
         'focus': (['KKKKK', 'KKKKK', 'BBBE.', 'EBEP.', 'PPPP.'], ['KKK', 'KKK', 'EP.', 'PP.']),
         'blink': (['.....', '.....', 'KKKKK', '.aaa.'], ['...', '...', 'KKK']),
         'hurt': (['.....', 'KK...', '..KKK'], ['...', 'KK.', '..K']),
         'ko': (['K..K', '.KK.', '.KK.', 'K..K'], ['K.K', '.K.', 'K.K']),
         'smirk': (['KKKKK', 'KKKKK', 'BBBE.', 'EBEP.', 'PPPP.'], ['KKK', 'KKK', 'EP.', 'PP.'])}
MOUTH = {'side': ['mm'], 'focus': ['KK'], 'blink': ['mm'], 'hurt': ['KVK', '.K.'], 'smirk': ['.K', 'm.'], 'ko': ['mm']}

def quarter(expr='side'):
    g = G(40, 36)
    clump(g, (8, 10), (3.6, 19), (4.6, 28.0), 4.0, 'hair', taper=0.8, lit=-0.3, split=0.5)
    crown(g, 14.8, 12.8, 12.6, 11.8)
    g.fill(poly([(13.5, 26), (19.0, 26), (19.0, 32), (13.5, 32)]), 'S', 'neck')
    g.fill(poly([(10, 13), (25.6, 13), (26.4, 19.5), (25.8, 23.5), (23.6, 26.6), (20.4, 28.7), (17.4, 28.7), (14.2, 27.0), (11.6, 24), (10.2, 19.5)]), 'S', 'face')
    clump(g, (21, 6), (25.8, 10), (26.6, 17.0), 3.0, 'hair', lit=-0.1, taper=0.7)
    clump(g, (19, 5.5), (22.0, 11), (22.0, 18.2), 3.0, 'hair', lit=0.0, taper=0.7)
    clump(g, (17, 5.0), (15.2, 11), (16.0, 19.6), 3.8, 'hair', lit=0.1, taper=0.6)
    clump(g, (14, 4.6), (9.0, 8.0), (9.6, 21.0), 4.4, 'hair', lit=0.15, taper=0.55)
    clump(g, (9, 8), (5.6, 14), (6.0, 23.0), 3.6, 'hair', lit=-0.05, taper=0.7)
    finish(g)
    for y in range(19, 28):
        for x in range(40):
            if g.tag[y][x] == 'face' and x >= 24 - (y - 19) * 0.4: g.set(x, y, 's', 'face')
    for x in range(14, 20): g.set(x, 28, 's', 'neck')
    e = QEYES['open' if expr == 'side' else expr]
    g.paint(e[0], 14, 18 if expr not in ('blink', 'hurt', 'ko') else 18); g.paint(e[1], 22, 18 if expr != 'ko' else 19)
    if expr == 'focus': g.paint(['aaa'], 14, 17)
    g.paint(['t'], 24, 23); g.paint(MOUTH[expr], 20, 26); g.paint(['ss'], 14, 24)
    g.paint(['.KK.', 'KYHK', '.KHK', '..K.'], 15, -1)
    g.outline('K'); return g

PEYES = {'open': ['KKKK', 'QBEK', 'BEP.', 'PP..'], 'focus': ['KKKK', 'KKKK', 'BEP.', 'PP..'], 'blink': ['....', '....', 'KKKK', '.aa.'],
         'hurt': ['....', 'KK..', '..KK'], 'ko': ['K.K.', '.K..', 'K.K.'], 'smirk': ['KKKK', 'KKKK', 'BEP.', 'PP..']}

def profile(expr='side'):
    g = G(40, 36)
    # long back mass falling behind the head
    clump(g, (12, 9), (5.0, 17), (6.6, 28.4), 5.2, 'hair', taper=0.7, lit=-0.35, split=0.5)
    crown(g, 14.6, 12.6, 11.6, 11.4)
    g.fill(poly([(14.2, 24), (19.0, 24), (19.0, 32), (14.2, 32)]), 'S', 'neck')
    g.fill(poly([(17, 13), (24.0, 13), (25.0, 17), (25.6, 19.2), (27.8, 21.4), (27.6, 22.0), (25.8, 22.8), (26.2, 24.0), (25.2, 24.8), (25.4, 26.0), (23.6, 27.8), (20.6, 28.4), (17.6, 26.4), (16.6, 20)]), 'S', 'face')
    clump(g, (20, 5.5), (25.4, 8.5), (26.2, 15.6), 3.2, 'hair', lit=0.0, taper=0.6, split=0.55)
    clump(g, (17, 5.0), (21.4, 10), (21.0, 18.0), 3.6, 'hair', lit=0.1, taper=0.6, split=0.55)
    clump(g, (13, 5.0), (15.6, 10), (16.2, 19.0), 4.2, 'hair', lit=0.1, taper=0.6, split=0.6)
    finish(g)
    # ear peeking under the side hair, jaw shadow
    g.paint(['aSS', 'aSs', '.as'], 17, 20)
    for y in range(23, 29):
        for x in range(16, 21):
            if g.tag[y][x] == 'face': g.set(x, y, 's', 'face')
    for x in range(14, 19): g.set(x, 29, 's', 'neck')
    e = PEYES['open' if expr == 'side' else expr]
    g.paint(e, 22, 18)
    if expr == 'focus': g.paint(['aaa'], 22, 17)
    g.paint({'side': ['m'], 'focus': ['K'], 'blink': ['m'], 'hurt': ['KV'], 'smirk': ['K'], 'ko': ['m']}[expr], 24, 25)
    g.paint(['s'], 22, 23)
    g.paint(['.KK.', 'KYHK', '.KHK', '..K.'], 14, -1)
    g.outline('K'); return g

def rear(expr='side'):
    g = G(40, 36)
    g.fill(poly([(13.4, 24), (18.6, 24), (18.6, 32), (13.4, 32)]), 'S', 'neck')
    crown(g, 15.5, 13.0, 12.8, 12.6)
    for y in range(36):
        for x in range(40):
            if g.p[y][x] == 'h': g.set(x, y, 'H', 'hair')
    # clumps radiating from the whorl, layered left/right then centre, ending in a pointed nape
    for p0, p1, p2, w, l in [((12, 4), (3.6, 12), (3.6, 26.0), 4.6, -0.1), ((19, 4), (27.4, 12), (27.4, 26.0), 4.6, -0.4),
                             ((14.5, 4), (8.6, 15), (11.0, 28.4), 5.0, -0.05), ((16.5, 4), (22.6, 15), (20.0, 28.4), 5.0, -0.25), ((15.5, 4), (15.2, 16), (15.6, 29.0), 4.6, -0.1)]:
        clump(g, p0, p1, p2, w, 'hair', lit=l, taper=0.6, split=0.55, line='h')
    for y in range(26, 32):
        for x in range(40):
            if g.tag[y][x] == 'neck' and y <= 28: g.set(x, y, 's', 'neck')
    finish(g)
    g.paint(['.KK.', 'KYHK', '.KHK', '..K.'], 15, -1)
    g.outline('K'); return g

if __name__ == '__main__':
    E = ('side', 'focus', 'blink', 'hurt', 'smirk', 'ko')
    json.dump({v: {e: f(e).rows() for e in E} for v, f in (('front', front), ('quarter', quarter), ('profile', profile), ('rear', rear))}, open(sys.argv[1], 'w'))
