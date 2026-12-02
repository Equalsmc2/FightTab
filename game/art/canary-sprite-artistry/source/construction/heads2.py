import math, json, sys
sys.path.insert(0, sys.path[0])
from kit import G, ell, poly, union, clump

EYE_L = ['KKKKKK', 'KQBBE.', '.BBBE.', '.EBEP.', '.PPPP.']
EYE_R = ['KKKKKK', '.QBBEK', '.BBBE.', '.EBEP.', '.PPPP.']

def crown(g, cx, cy, rx, ry, extra=None):
    inside = union(ell(cx, cy, rx, ry), extra) if extra else ell(cx, cy, rx, ry)
    for y in range(g.h):
        for x in range(g.w):
            X, Y = x + .5, y + .5
            if not inside(X, Y): continue
            nx, ny = (X - cx) / rx, (Y - cy) / ry; r = math.hypot(nx, ny)
            # flat bands: shadow rim, base, one highlight ring on the upper-left
            c = 'Y'
            ang = math.degrees(math.atan2(ny, nx))
            if 0.62 < r < 0.80 and -165 < ang < -35: c = 'L'
            elif 0.80 <= r < 0.92 and -160 < ang < -40: c = 'Y'
            if r >= 0.9 and not (-170 < ang < -20): c = 'H'
            if nx > 0.55 or ny > 0.85: c = 'H'
            if Y > cy + ry * 0.75 or r > 1.02: c = 'h'
            g.set(x, y, c, 'hair')

def face_front(g):
    g.fill(poly([(12.8, 26), (18.2, 26), (18.2, 32), (12.8, 32)]), 'S', 'neck')
    g.fill(poly([(7.4, 13), (23.6, 13), (24.0, 19.5), (22.8, 23.8), (19.8, 26.9), (16.9, 28.7), (14.1, 28.7), (11.2, 26.9), (8.2, 23.8), (7.0, 19.5)]), 'S', 'face')

def front(expr='side'):
    g = G(40, 36)
    # back hair curtain (behind face): side locks that flick outward at the jaw
    for p0, p1, p2, w in [((7, 11), (3.0, 19), (2.2, 26.5), 3.6), ((24, 11), (28.2, 19), (29.0, 26.5), 3.6)]:
        clump(g, p0, p1, p2, w, 'hair', taper=0.85, lit=-0.3, split=0.5)
    crown(g, 15.5, 12.8, 13.2, 11.8)
    face_front(g)
    # fringe: short clumps right of the part (forehead shows between them), then the big swoop from the part
    clump(g, (23, 7), (26.4, 12), (26.0, 21.5), 3.6, 'hair', lit=-0.2, taper=0.6)
    clump(g, (21.5, 8), (23.4, 12.5), (22.6, 18.0), 2.6, 'hair', lit=-0.1, taper=0.7)
    clump(g, (20, 7), (19.2, 13), (16.8, 19.4), 3.0, 'hair', lit=0.0, taper=0.7)
    clump(g, (20, 5.5), (14.5, 9.5), (11.8, 19.8), 4.2, 'hair', lit=0.1, taper=0.6)
    clump(g, (17, 4.5), (8.0, 7.0), (5.4, 20.6), 4.6, 'hair', lit=0.2, taper=0.55)
    clump(g, (9, 8), (4.4, 12), (3.2, 19.0), 3.0, 'hair', lit=0.0, taper=0.7)
    # skin shading: a cast shadow just under the fringe, far-side jaw
    for y in range(1, 36):
        for x in range(40):
            if g.tag[y][x] == 'face' and (g.tag[y - 1][x] == 'hair' or (x >= 22 and y >= 19) or (x >= 20 and y >= 25)): g.set(x, y, 's', 'face')
    for x in range(13, 19): g.set(x, 28, 's', 'neck')
    for x in range(14, 18): g.set(x, 29, 's', 'neck')
    # tips over skin get the brown internal line
    for y in range(35, -1, -1):
        for x in range(40):
            if g.tag[y][x] == 'hair' and y + 1 < 36 and g.tag[y + 1][x] in ('face', 'neck'): g.set(x, y, 'a', 'hair')
    eyes(g, expr)
    g.paint(['.KK.', 'KYHK', 'KHK.', 'K...'], 16, -1)  # ahoge
    g.outline('K')
    return g

def eyes(g, expr):
    if expr in ('blink', 'ko', 'hurt'):
        lid = {'blink': ['.....', 'KKKKK', '.aaa.'], 'ko': ['K..K', '.KK.', '.KK.', 'K..K'], 'hurt': ['KK...', '..KKK', '.....']}[expr]
        g.paint(lid, 8, 19); g.paint([r[::-1] for r in lid], 18, 19)
    else:
        g.paint(EYE_L, 7, 18); g.paint(EYE_R, 17, 18)
        if expr == 'focus': g.paint(['aaa...'], 7, 17); g.paint(['...aaa'], 17, 17); g.paint(['KKKKKK', 'K.....'], 7, 18); g.paint(['KKKKKK', '.....K'], 17, 18)
        if expr == 'smirk': g.paint(['KKKKKK', '.KKKK.'], 7, 18); g.paint(['KKKKKK', '.KKKK.'], 17, 18)
    g.paint(['t'], 15, 24)
    g.paint({'side': ['.mm.'], 'focus': ['.KK.'], 'blink': ['.mm.'], 'hurt': ['KVVK', '.KK.'], 'smirk': ['...K', '.mm.'], 'ko': ['.mmm']}[expr], 14, 26)
    g.paint(['ss'], 8, 24); g.paint(['ss'], 21, 24)

if __name__ == '__main__':
    json.dump({'front': {e: front(e).rows() for e in ('side', 'focus', 'blink', 'hurt', 'smirk', 'ko')}}, open(sys.argv[1], 'w'))
