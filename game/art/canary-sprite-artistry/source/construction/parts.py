# Canary body parts, hand-drawn at the exact E grid sizes (drop-in for refined-assets.json "parts").
import json, math, sys
P = {}
P['sleeve'] = [  # 11x15, rows 3 (shoulder) -> 12 (elbow); one elbow crease
"...........",
"...KKKKK...",
"..KLLTTDK..",
".KLLTTTTDK.",
".KLTTTTTDK.",
".KLTTTTTDK.",
".KLTTTTTDK.",
".KLTTTTTDK.",
".KLTTTTTDK.",
".KLTTTTTDK.",
".KLTTTTkDK.",
".KTTTkkTDK.",
".KTTTTTDDK.",
".KDDDDDDDK.",
"..KKKKKKK..",
]
P['fore'] = [  # 11x13, rows 1 (elbow) -> 12 (wrist/hand)
"..KLTTTDK..",
"..KLTTTDK..",
"..KLTTTDK..",
"..KLTTTDK..",
"..KLTTTDK..",
"..KLTTTDK..",
"..KLTTTDK..",
"..KTTTTDK..",
"..KDDDDDK..",
"..KwwwwdK..",
"..KWWWwdK..",
"...KSSsK...",
"...KKKKK...",
]
P['fist'] = [  # 8x8, anchor [4,3]
"..KKKK..",
".KSSSSK.",
"KSSSSSSK",
"KStStSsK",
"KSSSSSsK",
"KtSSSssK",
".KKssKK.",
"..KKKK..",
]
P['palm'] = [  # 8x7 open hand (climb / reach / bundle)
"..K.K...",
".KSKSK..",
".KSKSKK.",
"KKSSSSSK",
"KSSSSsSK",
".KSSSsK.",
"..KKKK..",
]
P['thigh'] = [  # 11x20, rows 2 (hip) -> 17 (knee), width x1.1
"...........",
"..KKKKKKK..",
".KSSSSSSsK.",
".KSSSSSSsK.",
".KSSSSSSsK.",
".KSSSSSSsK.",
".KSSSSSSsK.",
".KSSSSSSsK.",
"..KSSSSSsK.",
"..KSSSSSsK.",
"..KSSSSSsK.",
"..KSSSSSsK.",
"..KSSSSSsK.",
"..KSSSSSsK.",
"..KSSSSSsK.",
"..KSSSSSsK.",
"..KSSSSsK..",
"..KSSSSsK..",
"..KSSSSsK..",
"..KSSSSsK..",
]
P['shin'] = [  # 13x20, rows 2 (knee) -> 18 (ankle); knee-high socks with a uniform-colour band
".............",
"...KSSSSsK...",
"...KSSSSsK...",
"...KSSSSsK...",
"...KTTTTDK...",
"...KLTTTDK...",
"..KQQQQWwK...",
"..KQQQQWwwK..",
"..KQQQQWwwK..",
"..KQQQQWwwK..",
"..KQQQQWwK...",
"...KQQQWwK...",
"...KQQQWwK...",
"...KQQQWwK...",
"...KQQWWwK...",
"...KQQQWwK...",
"...KQQWwK....",
"...KQQWwK....",
"...KQQWwK....",
"...KKKKKK....",
]
P['highTop'] = [  # 15x10: x = heel -> toe (ankle at col 5, toe at col 13), y = across the foot (sole at the bottom)
"..WWWW.........",
".KWWWwK........",
".KZZZZZK.......",
".KZZZZZZKKKK...",
"KZZZzzZZZccZK..",
"KZZzzzzZZZZZZK.",
"KzzzzzzzzzzzZZK",
"KJJJJJJJJJJJJJK",
".KWWWWWWWWWWWK.",
"..KKKKKKKKKKK..",
]
P['ribbon'] = [  # 10x9, pivot [5,4]: two loops, a knot, two tails (ribbon ink set: T ribbon, B ribbon shade)
"KK......KK",
"KTKK..KKTK",
"KTTTKKTTBK",
"KTTBKKBTBK",
"KBBKTBKBBK",
".KKKTBKKK.",
"..KTKKBK..",
"..KK..KK..",
"..........",
]
P['lock'] = []  # filled below (smooth tapered twin tail, longitudinal shading)
def lock():
    W, H = 18, 36; g = [['.'] * W for _ in range(H)]
    for y in range(H):
        t = y / (H - 1)
        half = 1.6 + 4.6 * math.sin(min(1, t * 1.9 + 0.12) * math.pi / 2) if t < 0.5 else 6.0 * (1 - t) ** 0.85 / 0.5 ** 0.85 * 1.0
        cx = 8.6 + 0.9 * math.sin(t * math.pi * 0.9)
        for x in range(W):
            u = (x + .5 - cx) / max(half, .5)
            if abs(u) <= 1: g[y][x] = 'L' if -0.62 < u < -0.3 and t < 0.75 else 'Y' if u < 0.05 else 'H' if u < 0.6 else 'h'
    for y in range(H):
        for x in range(W):
            if g[y][x] == '.' and any(0 <= x + dx < W and 0 <= y + dy < H and g[y + dy][x + dx] not in '.K' for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): g[y][x] = 'O'
    return [''.join(r).replace('O', 'K') for r in g]
P['lock'] = lock()

def skirt(W, centre, light_bias, n_pleats, H=15):
    rows = []
    for y in range(H):
        r = ''
        for x in range(W):
            u = (x + .5) / W
            a = math.asin(max(-1, min(1, (u - centre) / max(centre, 1 - centre))))  # wrap: pleats crowd at the sides
            ph = (a / math.pi * n_pleats + 50) % 1
            side = (u - centre) / max(centre, 1 - centre)
            if y <= 1: c = 'L' if y == 0 else 'D'
            elif y == H - 3: c = 'w'
            elif ph < 0.14: c = 'k'
            elif ph < 0.45: c = 'L'
            elif ph < 0.8: c = 'T'
            else: c = 'D'
            if y > 1 and y != H - 3 and c != 'k':
                if side > light_bias: c = {'L': 'T', 'T': 'D', 'D': 'D'}[c]
                if side < -0.85: c = {'L': 'T', 'T': 'T', 'D': 'D'}[c]
            r += c
        rows.append(r)
    return rows
P['frontSkirt'] = skirt(25, 0.5, 0.55, 5)
P['skirt'] = P['frontSkirt']
P['quarterSkirt'] = skirt(21, 0.58, 0.45, 5)
P['profileSkirt'] = skirt(18, 0.66, 0.35, 4)
P['rearSkirt'] = skirt(23, 0.5, 0.55, 5)

def centred(rows, W): return [r.strip('.').center(W, '.') if r.strip('.') else '.' * W for r in rows]
P['varsity'] = centred([  # 22x21, rows 1 (shoulders) -> 19 (hip), width x1.18: open blazer, cream vest, red bow tie
"KKKKKK",
"KKKKWWWWWWKKKK",
"KLTTkWWWWWWkTTDK",
"KLLTTkFWWWWFkTTDDK",
"KLLTTTkFKVVKVVKFkTTDDK",
"KLTTTTkFKVvKvVKFkTTTDK",
"KLTTTTkFFKKvKKFFkTTTDK",
"KLTTTTTkFFvvvFFkTTTTDK",
"KLTTTTTkFFFvFFFkTTTTDK",
"KLTTTTTTkFFfFFkTTTTTDK",
"KLTTTTTTTkFfFkTTTTTDK",
"KLTTTTTTTkcFkTTTTTDK",
"KLTTTTTTTTkTTTTTTDK",
"KLTkkkTTTTkcTkkkTDK",
"KLTTTTTTTTkTTTTTTDK",
"KLTTTTTTTTkcTTTTTDK",
"KLTTTTTTTTkTTTTTTDK",
"KLTTTTTTTTkTTTTTDDK",
"KDDDDDDDDDkDDDDDDDK",
"KKKKKKKKKKKKKKKKKKK",
"",
], 22)
P['quarterJacket'] = [  # 20x21, facing right: near panel wide, opening (vest + bow) shifted toward the facing side
".......KKKKKK.......",
"....KKKKKWWWWKK.....",
"...KLTTTTkWVKVVK....",
"..KLLTTTTkFVVKVkK...",
"..KLTTTTTkFFvvkTDK..",
"..KLTTTTTkFFvFkTDK..",
"..KLTTTTTTkFFFkTDK..",
"..KLTTTTTTkFfFkTDK..",
"..KLTTTTTTTTkcTDK...",
"..KLTTTTTTTTkTTDK...",
"..KLTTTTTTTTkTTDK...",
"..KLTTTTTTTTkTTDK...",
"..KLTTkkkTTTkcTDK...",
"..KLTTTTTTTTkTTDK...",
"..KLTTTTTTTTkTTDK...",
"..KLTTTTTTTTkcTDK...",
"..KLTTTTTTTTkTTDK...",
"..KLTTTTTTTTkTDDK...",
"..KDDDDDDDDDkDDDK...",
"..KKKKKKKKKKKKKKK...",
"....................",
]
P['profileJacket'] = [  # 16x21, facing right: back at left, front edge with collar + tie at right
"......KKKKK.....",
"....KKKTTKWK....",
"...KLTTTTkWVK...",
"..KLLTTTTTkVK...",
"..KLTTTTTTkvDK..",
"..KLTTTTTTTkDK..",
"..KLTTTTTTTTDK..",
"..KLTTTTTTTTDK..",
"..KLTTTTTTTTDK..",
"..KLTTTTTTTTDK..",
"..KLTTTTTTTTDK..",
"..KLTTTTTTTkDK..",
"..KLTTTTTTkkDK..",
"..KLTTTTTTTTDK..",
"..KLTTTTTTTTDK..",
"..KLTTTTTTTTDK..",
"..KLTTTTTTTTDK..",
"..KLTTTTTTTDDK..",
"..KDDDDDDDDDDK..",
"..KKKKKKKKKKKK..",
"................",
]
P['backJacket'] = [  # 22x21, rear: collar fold, centre back seam, shoulder blades
"........KKKKKK........",
"....KKKKWWWWWWKKKK....",
"...KLTTTkkkkkkTTTDK...",
"..KLLTTTTTTTTTTTTDDK..",
"..KLTTTTTTTTTTTTTTDK..",
"..KLTTkTTTTTTTTkTTDK..",
"..KLTTTkTTTTTTkTTTDK..",
"..KLTTTTTTkTTTTTTTDK..",
"..KLTTTTTTkTTTTTTTDK..",
"...KLTTTTTkTTTTTTDK...",
"...KLTTTTTkTTTTTTDK...",
"...KLTTTTTkTTTTTTDK...",
"...KLTTTTTkTTTTTTDK...",
"...KLTTTTTkTTTTTTDK...",
"...KLTTTTTkTTTTTTDK...",
"...KLTTTTTkTTTTTTDK...",
"...KLTTTTTkTTTTTTDK...",
"...KLTTTTkkkTTTTDDK...",
"...KDDDDDkDkDDDDDDK...",
"...KKKKKKKKKKKKKKKK...",
"......................",
]
SIZES = {'varsity': (22, 21), 'backJacket': (22, 21), 'sleeve': (11, 15), 'fore': (11, 13), 'fist': (8, 8), 'skirt': (25, 15), 'thigh': (11, 20), 'shin': (13, 20), 'highTop': (15, 10), 'lock': (18, 36), 'ribbon': (10, 9), 'profileJacket': (16, 21), 'quarterJacket': (20, 21), 'frontSkirt': (25, 15), 'profileSkirt': (18, 15), 'quarterSkirt': (21, 15), 'rearSkirt': (23, 15), 'palm': (8, 7)}
bad = [(k, i, len(r)) for k, v in P.items() for i, r in enumerate(v) if len(r) != SIZES[k][0]] + [(k, 'rows', len(v)) for k, v in P.items() if len(v) != SIZES[k][1]]
if bad: print('SIZE ERRORS', bad); sys.exit(1)
json.dump(P, open(sys.argv[1], 'w'))
print('ok', len(P))
