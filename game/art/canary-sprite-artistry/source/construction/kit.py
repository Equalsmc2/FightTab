# Canary sprite construction kit: original pixel art authored from geometry + hand-placed detail.
# Grids are lists of strings using the game's pigment letters ('.' = transparent).
import math

class G:
    def __init__(s, w, h): s.w, s.h = w, h; s.p = [['.'] * w for _ in range(h)]; s.tag = [[None] * w for _ in range(h)]
    def get(s, x, y): return s.p[y][x] if 0 <= x < s.w and 0 <= y < s.h else '.'
    def set(s, x, y, c, tag=None):
        if 0 <= x < s.w and 0 <= y < s.h: s.p[y][x] = c; s.tag[y][x] = tag
    def fill(s, inside, c, tag=None, only=None):
        for y in range(s.h):
            for x in range(s.w):
                if inside(x + .5, y + .5) and (only is None or s.p[y][x] in only): s.set(x, y, c, tag)
    def rows(s): return [''.join(r) for r in s.p]
    def put(s, pts, c, tag='keep'):
        for x, y in pts: s.set(x, y, c, tag)
    def paint(s, art, ox, oy, skip='.'):
        # hand-drawn overlay: list of strings placed at (ox, oy); '.' leaves pixels alone, '_' clears
        for j, row in enumerate(art):
            for i, ch in enumerate(row):
                if ch == skip: continue
                s.set(ox + i, oy + j, '.' if ch == '_' else ch, 'keep')
    def outline(s, ink='K', tags=None):
        # exterior contour of the constructed silhouette (constructed art, not a filter over old sprites)
        src = [r[:] for r in s.p]
        for y in range(s.h):
            for x in range(s.w):
                if src[y][x] != '.': continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < s.w and 0 <= yy < s.h and src[yy][xx] != '.':
                        if tags is None or s.tag[yy][xx] in tags: s.set(x, y, ink, 'line'); break
    def edge(s, region_tag, other_tags, ink):
        # interior line where a region meets another region (e.g. bang tips over the face)
        src = [r[:] for r in s.p]; tg = [r[:] for r in s.tag]
        for y in range(s.h):
            for x in range(s.w):
                if tg[y][x] != region_tag: continue
                for dx, dy in ((0, 1), (1, 0), (-1, 0)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < s.w and 0 <= yy < s.h and tg[yy][xx] in other_tags: s.set(x, y, ink, region_tag); break
    def clean(s, ramp, min_cluster=2):
        # remove isolated single pixels inside a ramp region (no noise): replace with majority neighbour
        out = [r[:] for r in s.p]
        for y in range(1, s.h - 1):
            for x in range(1, s.w - 1):
                c = s.p[y][x]
                if c not in ramp or s.tag[y][x] == 'keep': continue
                nb = [s.p[y + dy][x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
                if sum(1 for n in nb if n == c) == 0:
                    cand = [n for n in nb if n in ramp]
                    if cand: out[y][x] = max(set(cand), key=cand.count)
        s.p = out

def ell(cx, cy, rx, ry): return lambda x, y: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
def poly(pts):
    def inside(x, y):
        c = False; n = len(pts)
        for i in range(n):
            x1, y1 = pts[i]; x2, y2 = pts[(i + 1) % n]
            if (y1 > y) != (y2 > y) and x < x1 + (y - y1) / (y2 - y1) * (x2 - x1): c = not c
        return c
    return inside
def union(*fs): return lambda x, y: any(f(x, y) for f in fs)
def minus(a, b): return lambda x, y: a(x, y) and not b(x, y)
def ramp_pick(v, ramp, cuts):
    for c, t in zip(ramp, cuts):
        if v >= t: return c
    return ramp[-1]

def bez(p0, p1, p2, t):
    return ((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])
def strand(g, p0, p1, p2, w0, tag, ramp=('L', 'Y', 'H', 'h'), taper=0.9, light=0.0, n=60):
    """A tapered hair ribbon along a quadratic curve, shaded along its length (lit spine, darker edges and tip)."""
    pts = [bez(p0, p1, p2, i / n) for i in range(n + 1)]
    best = {}
    for i, (px, py) in enumerate(pts):
        t = i / n; w = max(0.45, w0 * (1 - t) ** taper)
        for y in range(int(py - w - 1), int(py + w + 2)):
            for x in range(int(px - w - 1), int(px + w + 2)):
                d = math.hypot(x + .5 - px, y + .5 - py)
                if d <= w:
                    k = d / w  # 0 at spine, 1 at edge
                    v = (1 - k) * 0.9 - t * 0.55 + light
                    if (x, y) not in best or v > best[(x, y)]: best[(x, y)] = v
    for (x, y), v in best.items():
        g.set(x, y, ramp_pick(v, ramp, [0.62, 0.18, -0.2, -9]), tag)

def clump(g, p0, p1, p2, w0, tag, taper=1.0, lit=0.0, line='a', n=80, root_light=True, split=0.35):
    """An anime hair clump: flat-shaded ribbon (lit edge / body / shadow edge), outlined in `line` where it
    overlaps hair drawn before it, so clumps read as layered shapes instead of noise."""
    pts = [bez(p0, p1, p2, i / n) for i in range(n + 1)]
    best = {}
    for i in range(n + 1):
        t = i / n; px, py = pts[i]; w = max(0.5, w0 * (1 - t) ** taper)
        a = pts[min(n, i + 1)]; b = pts[max(0, i - 1)]; tx, ty = a[0] - b[0], a[1] - b[1]; L = math.hypot(tx, ty) or 1; tx /= L; ty /= L
        for y in range(int(py - w - 1), int(py + w + 2)):
            for x in range(int(px - w - 1), int(px + w + 2)):
                dx, dy = x + .5 - px, y + .5 - py; d = math.hypot(dx, dy)
                if d <= w:
                    k = d / w; side = -(dx + dy) / (w * 1.414)   # >0 = toward the light (upper left)
                    if (x, y) not in best or k < best[(x, y)][0]: best[(x, y)] = (k, t, side)
    prev = {(x, y) for y in range(g.h) for x in range(g.w) if g.p[y][x] != '.' and g.tag[y][x] in ('hair',)}
    for (x, y), (k, t, side) in best.items():
        v = 0.45 + lit - 0.55 * t + 0.7 * side
        c = 'L' if (v > 0.95 and t < 0.5 and root_light) else 'Y' if v > 0.3 else 'H' if v > -0.15 else 'h'
        g.set(x, y, c, 'hair')
    mine = set(best)
    for (x, y) in mine:
        if best[(x, y)][1] < split: continue
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q in prev and q not in mine: g.set(x, y, line, 'hair'); break
    return mine
def tx_sign(a, b): return b[0] >= a[0]
