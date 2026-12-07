#!/usr/bin/env python3
"""FightTab 1.62.0 runtime audio builder.

Cuts individual variations out of the supplied licensed libraries, processes them, encodes
mono MP3s into docs/audio and writes docs/audio/audio-manifest.json (machine-readable provenance).
Usage: python3 -I build_runtime_audio.py <audio-sources-dir> <project-root>
Sources (audio-sources/): Shonen_SFX/*.ogg + manifests, sfx75/*.ogg, krank_sounds/<theme>/*.wav, glass_breaking.wav
"""
import json, os, subprocess, sys, glob, hashlib
import numpy as np

SRC, ROOT = sys.argv[1], sys.argv[2]
OUT = os.path.join(ROOT, 'docs/audio')
SR = 44100
LIB = {
 'shonen': dict(creator='Helton Yan', url='https://heltonyan.itch.io/retroanimesfx', license='CC BY 4.0', licenseUrl='https://creativecommons.org/licenses/by/4.0/', title='Old-School Shonen SFX'),
 'sfx75': dict(creator='rubberduck', url='https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx', license='CC0 1.0', licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/', title='75 CC0 Breaking / Falling / Hit SFX'),
 'krank': dict(creator='legoluft (submitted by qubodup)', url='https://opengameart.org/content/atmospheric-interaction-sound-pack', license='CC0 1.0', licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/', title='Atmospheric Interaction Sound Pack'),
 'glass': dict(creator='Till Behrend (submitted by TinyWorlds)', url='https://opengameart.org/content/glass-break', license='CC0 1.0', licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/', title='Glass Break'),
 'synth': dict(creator='FightTab (original synthesis, this project)', url='', license='Project original', licenseUrl='', title='Synthesized in tools/audio/build_runtime_audio.py'),
}
cache = {}
def decode(path):
    if path in cache: return cache[path]
    r = subprocess.run(['ffmpeg','-v','error','-i',path,'-f','f32le','-ac','1','-ar',str(SR),'-'], capture_output=True, check=True)
    cache[path] = np.frombuffer(r.stdout, dtype=np.float32).copy(); return cache[path]
# variation boundaries come from the measured silence grid (tools/audio/segments.json)
SEGS = json.load(open(os.path.join(os.path.dirname(__file__), 'segments.json')))
def path_of(lib, name):
    if lib == 'shonen': return os.path.join(SRC, 'Shonen_SFX', name + '.ogg')
    if lib == 'sfx75': return os.path.join(SRC, 'sfx75', name + '.ogg')
    if lib == 'krank': return os.path.join(SRC, 'krank_sounds', name + '.wav')
    return os.path.join(SRC, 'glass_breaking.wav')
def take(lib, name, idx=0, dur=None, start=0.0):
    x = decode(path_of(lib, name))
    if lib == 'shonen':
        a, b = SEGS[name + '.ogg'][idx][:2]
        a = max(0, a - 0.004); seg = x[int(a * SR):int((b + 0.03) * SR)]
    else: seg = x
    seg = seg[int(start * SR):]
    if lib != 'shonen':
        nz = np.where(np.abs(seg) > .02 * max(np.abs(seg).max(), 1e-6))[0]
        if len(nz): seg = seg[max(0, nz[0] - int(.003 * SR)):]
    if dur: seg = seg[:int(dur * SR)]
    return seg.copy()
def rate(x, r):
    if r == 1: return x
    n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x).astype(np.float32)
def fade(x, a=0.002, d=0.02):
    x = x.copy(); na, nd = int(a * SR), min(len(x), int(d * SR))
    if na: x[:na] *= np.linspace(0, 1, na)
    if nd: x[-nd:] *= np.linspace(1, 0, nd)
    return x
def lp(x, f):  # one-pole smoothing, cheap tone shaping
    a = np.exp(-2 * np.pi * f / SR); y = np.zeros_like(x); s = 0.0
    for i, v in enumerate(x): s = (1 - a) * v + a * s; y[i] = s
    return y
def hp(x, f): return x - lp(x, f)
def mix(*layers):
    n = max(int(o * SR) + len(l) for l, o, g in layers); y = np.zeros(n, np.float32)
    for l, o, g in layers: i = int(o * SR); y[i:i + len(l)] += l * g
    return y
rng = np.random.default_rng(1620)
def synth_click(f=2400, dur=.012, ring=900):
    t = np.arange(int(dur * SR)) / SR; return (np.sin(2 * np.pi * f * t) * np.exp(-t * ring) + rng.standard_normal(len(t)) * np.exp(-t * ring * .8) * .4).astype(np.float32)
def synth_tick(f=1800, dur=.03):  # clockwork escapement: two-part tick
    return mix((synth_click(f, dur, 420), 0, 1), (synth_click(f * .62, dur, 380), .018, .7))
def synth_ratchet(n=5, f0=1500, step=.026):
    return mix(*[(synth_click(f0 + i * 90, .014, 500), i * step, .85 + .03 * i) for i in range(n)])
def synth_tack(): # adhesive tack: damped noise + tiny squelch
    t = np.arange(int(.05 * SR)) / SR; n = rng.standard_normal(len(t)).astype(np.float32)
    return fade(hp(lp(n, 3200), 500) * np.exp(-t * 70) + np.sin(2 * np.pi * (320 + 520 * t) * t) * np.exp(-t * 90) * .25, .001, .01)
def synth_peel(dur=.34): # adhesive peel: crackling ripple with rising pitch
    t = np.arange(int(dur * SR)) / SR; n = rng.standard_normal(len(t)).astype(np.float32)
    crack = (rng.random(len(t)) < (.02 + 0.06 * t / dur)).astype(np.float32) * rng.standard_normal(len(t)).astype(np.float32)
    env = (t / dur) ** .6 * np.exp(-((t / dur) ** 4) * 2)
    return fade(hp(lp(n * .35 + crack * 1.6, 5200), 900) * env, .004, .06)
def synth_raspberry(dur=.55): # Whoopee cushion: rubber fart, falling flutter
    t = np.arange(int(dur * SR)) / SR; f = 175 - 95 * (t / dur) ** .8 + 14 * np.sin(2 * np.pi * 31 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR; saw = (2 * ((ph / (2 * np.pi)) % 1) - 1).astype(np.float32)
    flut = (.55 + .45 * np.sign(np.sin(2 * np.pi * (38 - 14 * t / dur) * t))) * (1 - .25 * rng.random(len(t)))
    return fade(lp(saw * flut, 1300) * np.minimum(1, t / .02) * np.exp(-(t / dur) ** 3 * 3), .003, .08)
def synth_spring(dur=.5): # winding spring: ratcheting rising whir with detent clicks
    t = np.arange(int(dur * SR)) / SR; f = 520 + 1500 * (t / dur) ** 1.4
    w = np.sin(2 * np.pi * np.cumsum(f) / SR) * (.4 + .6 * np.sign(np.sin(2 * np.pi * (22 + 38 * t / dur) * t)) ** 2)
    return fade(hp(w.astype(np.float32), 400) * (t / dur) ** .5 * .5, .01, .04)
def synth_clunk(f=95, dur=.2):
    t = np.arange(int(dur * SR)) / SR; return fade((np.sin(2 * np.pi * (f + 40 * np.exp(-t * 30)) * t) * np.exp(-t * 18)).astype(np.float32), .001, .02)
def synth_whirr_up(dur=.6, f0=180, f1=1900): # Harrison compression: rising pressure, saw+noise
    t = np.arange(int(dur * SR)) / SR; f = f0 * (f1 / f0) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR; s = np.sin(ph) + .35 * np.sin(2 * ph)
    return fade(s.astype(np.float32) * (t / dur) ** 1.6 * .5, .01, .02)

def encode(name, x, peak=.85, af=None):
    x = x[:int(2.4 * SR)]
    m = np.abs(x).max() or 1; x = x / m * peak
    os.makedirs(OUT, exist_ok=True)
    cmd = ['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-']
    cmd += ['-af', (af + ',' if af else '') + 'alimiter=limit=0.9:level=disabled']
    cmd += ['-c:a','libmp3lame','-q:a','3', os.path.join(OUT, name)]
    subprocess.run(cmd, input=x.astype(np.float32).tobytes(), check=True)

MANI = {}
def add(name, parts, x, peak=.85, af=None, proc=''):
    encode(name, x, peak, af)
    MANI[name] = dict(path='docs/audio/' + name, sources=parts, processing=proc, peakTarget=peak, ffmpegFilter=af or '')
def P(lib, name, idx=None, note=''):
    d = dict(LIB[lib]); d['original'] = name + ('.ogg (Ogg Vorbis conversion from the original WAV)' if lib == 'shonen' else ('.ogg' if lib == 'sfx75' else '.wav')); d['library'] = d.pop('title')
    if idx is not None: d['variation'] = idx
    if note: d['note'] = note
    return d
def S(name, idx=0, **k): return take('shonen', name, idx, **k)
M = 'FGHTImpt_Anime Melee '; C = 'FGHTClth_Anime Swing '; D = 'FGHTMisc_Anime Dodge '; L = 'FGHTBf_Anime Land '; T = 'FGHTMisc_Anime Throw '
J = 'FGHTMisc_Anime Jump '; R = 'MAGSpel_Anime Ability Release '; CH = 'MAGSpel_Anime Ability Charge '; RD = 'MAGSpel_Anime Ability Ready '
FLY = 'SWSH_Anime Fly '; SP = 'ELECSprk_Anime Spark '; EX = 'EXPLDsgn_Anime Explosion '

def sh(label, name, idx, r=1.0, dur=None, g=1.0, f=None): # shonen layer helper
    x = S(name, idx, dur=dur); x = rate(x, r)
    if f == 'lp': x = lp(x, 6000)
    return x * g, P('shonen', name.strip(), idx)
def ship(name, layers, peak=.85, af=None, proc='', d=.025, **k):
    parts = [l[1] for l in layers if len(l) > 1]
    ys = [(l[0], l[2] if len(l) > 2 else 0, 1) for l in layers]
    add(name, parts, fade(mix(*ys), .0015, d), peak, af, proc)

# ---- character voices for attack families: 3 weights x (default Harrison/dummy, Canary, Janny) x 2 takes
CHARS = {
 # Harrison: clean, fast, tonal rise handled at runtime by pitch; sharp transient
 'dummy':  dict(punch=[(M+'8',0,1.0),(M+'10',0,1.0),(M+'11',0,1.0)], kick=[(M+'9',0,1.0),(M+'3',0,1.0),(M+'4',0,1.0)], swing=[(C+'3',0,1.0),(C+'2',0,1.0),(FLY+'1',0,1.0)]),
 # Canary: dirty, lower, scuffed -> pitch down, extra low body from Gore/land layers
 'canary': dict(punch=[(M+'8',2,.92),(M+'1',2,.88),(M+'11',2,.84)], kick=[(M+'4',2,.9),(M+'3',3,.86),(M+'9',3,.82)], swing=[(C+'4',0,.92),(C+'5',0,.9),(D+'8',0,.85)]),
 # Janny: lighter, brighter, papery -> pitch up
 'janny':  dict(punch=[(M+'2',0,1.18),(M+'8',3,1.12),(M+'10',3,1.05)], kick=[(M+'9',3,1.14),(M+'3',4,1.06),(M+'4',4,1.02)], swing=[(C+'2',2,1.12),(C+'3',2,1.08),(C+'1',2,1.02)]),
}
for ch, spec in CHARS.items():
    for fam in ('punch', 'kick', 'swing'):
        for lvl in (1, 2, 3):
            for v in (0, 1):
                nm, idx, r = spec[fam][lvl - 1]; idx2 = (idx + 2 * v + 1) % 6 if v else idx
                x, p = sh('', nm, idx2, r=r)
                layers = [(x, p)]
                if fam != 'swing':
                    # body: heavier hits get a low thump; Canary's get a dirtier thud, Janny's stay light
                    body = synth_clunk(88 if ch == 'canary' else 118 if ch == 'dummy' else 150, .09 + .03 * lvl) * (.0 if lvl == 1 and ch != 'canary' else (.35 + .18 * lvl) * (1.25 if ch == 'canary' else .8 if ch == 'janny' else 1))
                    if np.abs(body).max() > 0: layers.append((body, P('synth', 'clunk'), 0.0))
                if fam == 'swing' and ch == 'janny': layers.append((synth_peel(.1) * .25, P('synth', 'paper flick'), .02))
                nm_out = f"{fam}{lvl}-{ch}-{v + 1}.mp3"
                af = 'highpass=f=70' + (',lowpass=f=9500' if ch == 'canary' else '')
                ship(nm_out, layers, .85 if fam != 'swing' else .6, af, f'{fam} L{lvl}, {ch} voice: take {idx2} of "{nm.strip()}", pitch x{r}, thump layer where applicable', d=.03 + .01 * lvl)

# kick whoosh (leg swings at medium/heavy), per char
for ch, (nm, r) in {'dummy': (D + '7', 1.0), 'canary': (D + '8', .9), 'janny': (D + '2', 1.1)}.items():
    for v in (0, 1):
        x, p = sh('', nm, v * 2 + 1, r=r); ship(f'kickwhoosh-{ch}-{v + 1}.mp3', [(x, p)], .6, 'highpass=f=120', 'kick whoosh', d=.05)
# canary specifics: slap (dirty open-hand), stomp (prone body), stomp floor, coat flap
x, p = sh('', M + '2', 4, r=.84); ship('canary-slap.mp3', [(x, p), (synth_click(900, .03, 160) * .3, P('synth', 'click'), 0)], .85, 'highpass=f=90', 'open-hand slap: Melee 2 take 4, pitch x0.84')
x, p = sh('', M + '11', 0, r=.78); ship('canary-stomp.mp3', [(x, p), (synth_clunk(70, .22) * 1.0, P('synth', 'clunk'), 0)], .9, 'highpass=f=45', 'stomp on a body: Melee 11 pitched down + low thump')
x, p = sh('', L + '7', 0, r=.9); ship('canary-stomp-floor.mp3', [(x, p), (synth_clunk(60, .2) * .9, P('synth', 'clunk'), 0)], .85, 'highpass=f=45', 'stomp on bare floor: Land 7 (double feet on dirt) + thump, no body layer')
x, p = sh('', C + '5', 2, r=.85); ship('canary-coat.mp3', [(x, p)], .55, 'highpass=f=150', 'coat flap: Swing 5 take 2, pitch x0.85', d=.04)
x, p = sh('', T + '5', 0, r=.9); ship('canary-throw-release.mp3', [(x, p)], .7, 'highpass=f=100', 'throw release', d=.04)
# generic bank (non-character-specific)
def bank(prefix, items, peak=.85, af='highpass=f=60', d=.03, proc=''):
    for i, it in enumerate(items, 1):
        layers = []
        for l in it:
            lib = 'shonen'
            if len(l) == 2 and l[0] in LIB and l[0] != 'shonen': pass
        pass
def L1(name, idx, r=1.0, dur=None, g=1.0, off=0.0): x, p = sh('', name, idx, r=r, dur=dur, g=g); return (x, p, off)
for i, (nm, idx, r) in enumerate([(M+'5', 0, 1.0), (M+'6', 0, 1.0), (M+'7', 0, 1.0)], 1):  # blocks: dense, short, no flesh
    ship(f'block-{i}.mp3', [L1(nm, idx, r, g=.9), (synth_clunk(150, .06) * .3, P('synth', 'clunk'), 0)], .8, 'highpass=f=120,lowpass=f=8000', 'block: strong-block variation (Melee 5/6/7 take 0) with a short dense body', d=.03)
ship('block-chip.mp3', [L1(M+'6', 3, 1.25, g=.7)], .55, 'highpass=f=200', 'chip block: Melee 6 pitched up, quiet', d=.03)
ship('parry-1.mp3', [L1(RD+'2', 0, 1.15), L1(M+'7', 4, 1.3, dur=.2, g=.5)], .85, 'highpass=f=300', 'parry: activation shing (Ready 2) + bright block snap', d=.08)
ship('parry-2.mp3', [L1(RD+'6', 2, 1.1), L1(M+'6', 4, 1.3, dur=.2, g=.5)], .85, 'highpass=f=300', 'parry variation', d=.08)
ship('clash-1.mp3', [L1(M+'7', 1, 1.0), L1(RD+'1', 0, 1.0, g=.5)], .9, 'highpass=f=100', 'clash: two blocks meeting, sparks', d=.1)
ship('clash-2.mp3', [L1(M+'5', 3, 1.05), L1(SP+'1', 0, 1.0, dur=.45, g=.4)], .9, 'highpass=f=100', 'clash variation', d=.1)
ship('counter-1.mp3', [L1(RD+'4', 0, 1.0), L1(M+'10', 0, 1.0, g=.7, off=.05)], .85, 'highpass=f=150', 'counter hit: bitcrushed burst + strong punch', d=.08)
# movement
ship('jump-1.mp3', [L1(J+'5', 0)], .6, 'highpass=f=150', 'jump', d=.04); ship('jump-2.mp3', [L1(J+'5', 2, 1.08)], .6, 'highpass=f=150', 'jump', d=.04)
ship('land-1.mp3', [L1(L+'6', 0), ], .7, 'highpass=f=80', 'light land', d=.04); ship('land-2.mp3', [L1(L+'8', 0)], .7, 'highpass=f=80', 'light land', d=.04)
ship('heavyland-1.mp3', [L1(L+'3', 0, .95)], .85, 'highpass=f=60', 'heavy land', d=.08); ship('heavyland-2.mp3', [L1(L+'4', 0, .95)], .85, 'highpass=f=60', 'heavy land', d=.08)
ship('dash-1.mp3', [L1(D+'8', 0)], .6, 'highpass=f=100', 'ground dash', d=.06); ship('dash-2.mp3', [L1(D+'5', 0)], .6, 'highpass=f=100', 'ground dash', d=.06)
ship('airdash-1.mp3', [L1(FLY+'1', 0)], .6, 'highpass=f=120', 'air dash', d=.08); ship('airdash-2.mp3', [L1(D+'2', 0)], .6, 'highpass=f=120', 'air dash', d=.08)
ship('dodge-1.mp3', [L1(D+'9', 0)], .6, 'highpass=f=100', 'dodge', d=.06); ship('dodge-2.mp3', [L1(D+'1', 0)], .6, 'highpass=f=100', 'dodge/roll', d=.06)
ship('recover-1.mp3', [L1(D+'3', 1, 1.1)], .55, 'highpass=f=150', 'tech/escape', d=.06)
ship('ground-1.mp3', [L1(L+'11', 0), (synth_clunk(70, .25) * .6, P('synth', 'clunk'), 0)], .9, 'highpass=f=50', 'knockdown body-on-floor', d=.08); ship('ground-2.mp3', [L1(L+'5', 0, .9)], .85, 'highpass=f=50', 'knockdown', d=.08)
ship('wall-1.mp3', [L1(L+'4', 2, .8), L1(EX+'7', 0, 1.2, dur=.7, g=.35)], .9, 'highpass=f=50', 'wall slam: heavy land + far boom', d=.1)
ship('grab-1.mp3', [L1(C+'4', 3, .85, g=.8), (synth_click(700, .03, 200) * .25, P('synth', 'click'), 0)], .6, 'highpass=f=150', 'grab: cloth grip', d=.04)
ship('throw-1.mp3', [L1(T+'4', 0)], .8, 'highpass=f=100', 'body throw', d=.06); ship('throw-2.mp3', [L1(T+'5', 0)], .8, 'highpass=f=100', 'body throw', d=.06)
ship('toss-1.mp3', [L1(T+'3', 0)], .7, 'highpass=f=100', 'toss', d=.05)
ship('ko-1.mp3', [L1(EX+'7', 1, 1.0, dur=1.2, g=.55), L1(M+'11', 2, .8)], .95, 'highpass=f=50', 'KO: distant boom under a heavy strike', d=.3)
ship('mini-1.mp3', [L1(RD+'7', 0)], .7, 'highpass=f=300', 'mini activation', d=.06)
# crawl/step/cloth quiet layers
for i, (nm, idx) in enumerate([(L+'6', 1), (L+'8', 2)], 1): ship(f'step-{i}.mp3', [L1(nm, idx, 1.3, dur=.09, g=.7)], .5, 'highpass=f=200,lowpass=f=4500', 'footstep: short dirt landing, shortened', d=.03)
for i, (nm, idx) in enumerate([(C+'4', 4), (C+'5', 4), (C+'2', 4)], 1): ship(f'crawl-{i}.mp3', [L1(nm, idx, .9, g=.7)], .4, 'highpass=f=200,lowpass=f=5000', 'crawl: cloth movement', d=.05)
for i, (nm, idx) in enumerate([(C+'4', 1), (C+'5', 3)], 1): ship(f'cloth-{i}.mp3', [L1(nm, idx, .95, g=.8)], .45, 'highpass=f=200,lowpass=f=6000', 'quiet cloth', d=.05)

# ---- material-aware environment (75 CC0 pack): tiers chosen by measured duration/level
def sfx(name, rt=1.0, dur=None, g=1.0, off=0.0):
    x = take('sfx75', name, 0, dur=dur); return (rate(x, rt) * g, P('sfx75', name), off)
MATFILES = {
 'wood':  dict(hit=['bfh1_wood_hit_%02d' % i for i in (1, 2, 3)], fall=['bfh1_wood_falling_%02d' % i for i in (1, 2)], brk=['bfh1_wood_breaking_%02d' % i for i in (1, 2, 3, 4)]),
 'metal': dict(hit=['bfh1_metal_hit_%02d' % i for i in range(1, 7)], fall=['bfh1_metal_falling_%02d' % i for i in range(1, 6)], brk=['bfh1_metal_falling_%02d' % i for i in (1, 3)]),
 'glass': dict(hit=['bfh1_glass_hit_%02d' % i for i in (1, 2)], fall=['bfh1_glass_falling_%02d' % i for i in range(1, 5)], brk=['bfh1_glass_breaking_%02d' % i for i in range(1, 7)]),
 'stone': dict(hit=['bfh1_rock_hit_01', 'bfh1_hit_01'], fall=['bfh1_rock_falling_%02d' % i for i in range(1, 10)], brk=['bfh1_rock_breaking_%02d' % i for i in (1, 2, 3)]),
 'body':  dict(hit=['bfh1_hit_%02d' % i for i in (2, 3, 4, 5, 6)], fall=['bfh1_falling_%02d' % i for i in (1, 2, 3)], brk=['bfh1_breaking_%02d' % i for i in (1, 2, 3)]),
}
def info(lib, n):
    p = os.path.join(SRC, 'sfx75', n + '.ogg')
    if not os.path.exists(p): return None
    x = decode(p); sp = np.abs(np.fft.rfft(x * np.hanning(len(x)))); fr = np.fft.rfftfreq(len(x), 1 / SR); return len(x) / SR, (sp * fr).sum() / sp.sum()
for mat, d in MATFILES.items():
    for kind in ('hit', 'fall', 'brk'):
        have = [n for n in d[kind] if info('sfx75', n)]
        have.sort(key=lambda n: info('sfx75', n)[0])   # short -> long
        k = len(have)
        for tier in (1, 2, 3):                          # light / medium / heavy
            pick = have[min(k - 1, int((tier - 1) * k / 3))]
            for v, alt in enumerate((pick, have[(have.index(pick) + 1) % k]), 1):
                maxd = {1: .35, 2: .6, 3: 1.5}[tier] if kind != 'brk' else {1: .8, 2: 1.2, 3: 2.2}[tier]
                rt = {1: 1.1, 2: 1.0, 3: .92}[tier]
                x, p, _ = sfx(alt, rt, dur=maxd)
                ship(f'mat-{mat}-{kind}{tier}-{v}.mp3', [(x, p, 0)], .85 if tier > 1 else .6, 'highpass=f=60', f'{mat} {kind} tier {tier} (measured: source {info("sfx75", alt)[0]:.2f}s, centroid {info("sfx75", alt)[1]:.0f} Hz), pitch x{rt}, trimmed to {maxd}s', d=.04 + .05 * tier)
# door, latch, vent metal, trombone
ship('door-1.mp3', [sfx('bfh1_wood_hit_02', .85, dur=.5)], .75, 'highpass=f=60', 'door: wood hit pitched down', d=.08)
ship('latch-1.mp3', [sfx('bfh1_metal_hit_03', 1.4, dur=.15, g=.8)], .5, 'highpass=f=300', 'latch: tiny metal tick', d=.04)
ship('vent-clank.mp3', [sfx('bfh1_metal_hit_05', .9, dur=.45)], .7, 'highpass=f=100', 'vent metal clank', d=.1)
ship('vent-drop.mp3', [sfx('bfh1_metal_falling_02', 1.0, dur=.8)], .75, 'highpass=f=80', 'vent drop', d=.15)
ship('vent-grab.mp3', [sfx('bfh1_metal_hit_01', 1.25, dur=.2, g=.7), L1(C+'4', 3, 1.0, g=.5)], .6, 'highpass=f=150', 'vent grate grab', d=.05)
ship('vent-cloth.mp3', [L1(C+'5', 1, .9, g=.8)], .45, 'highpass=f=200', 'hoist cloth', d=.05)
ship('ambush-heavy.mp3', [L1(L+'3', 1, .85), sfx('bfh1_metal_falling_03', .9, dur=.6, g=.6)], .9, 'highpass=f=50', 'ambush drop from vent', d=.1)
ship('metalcontact-1.mp3', [sfx('bfh1_metal_hit_02', 1.0, dur=.5)], .7, 'highpass=f=100', 'metal prop contact', d=.1)
ship('trombone-hit.mp3', [sfx('bfh1_metal_hit_04', .72, dur=.9), (synth_clunk(110, .3) * .5, P('synth', 'clunk'), 0)], .9, 'highpass=f=60', 'trombone impact: metal hit pitched down + body (heavy, hollow)', d=.2)
ship('can-1.mp3', [sfx('bfh1_metal_hit_06', 1.3, dur=.4)], .65, 'highpass=f=200', 'can', d=.1)
ship('slide-1.mp3', [sfx('bfh1_metal_falling_04', 1.0, dur=1.0, g=.8)], .55, 'highpass=f=200', 'metal scrape', d=.2)
ship('wire-1.mp3', [L1(SP+'1', 3, 1.2, dur=.3, g=.5)], .5, 'highpass=f=1000', 'wire twang', d=.1)
ship('glass-1.mp3', [sfx('bfh1_glass_breaking_02', 1.0, dur=1.6)], .9, 'highpass=f=150', 'environmental glass break (natural, broadband)', d=.3)
# glass_breaking.wav (Till Behrend): environmental shatter tail and Harrison's spatial fracture
g = decode(path_of('glass', 'x')); G = lambda a, b: g[int(a * SR):int(b * SR)].copy()
add('glass-shatter.mp3', [P('glass', 'glass_breaking'), P('sfx75', 'bfh1_glass_breaking_04')], fade(mix((G(0, 1.2), 0, 1), (rate(take('sfx75', 'bfh1_glass_breaking_04'), 1.0)[:int(1.2 * SR)], .0, .6)), .001, .3), .9, 'highpass=f=150', 'window/glass destruction: Glass Break recording layered with pack breaking 04')
fr = hp(rate(G(0, .45), 1.38), 2500)  # spatial fracture: pitched up, hollow (no low body), reversed swell before the crack
swell = fr[:int(.18 * SR)][::-1] * np.linspace(0, 1, int(.18 * SR)) ** 2 * .55
for i, (r2, tail) in enumerate([(1.38, .45), (1.2, .5)], 1):
    f2 = hp(rate(G(0, .5), r2), 2200)
    layers = [(swell, P('glass', 'glass_breaking', note='reversed swell'), 0.0), (f2[:int(tail * SR)], P('glass', 'glass_breaking'), .17), L1(R+'14', i, 1.0 + .0, dur=.55, g=.5, off=.0)]
    ship(f'fracture-{i}.mp3', layers, .85, 'highpass=f=1800,lowpass=f=12000', f'spatial fracture {i}: Glass Break pitch x{r2}, high-passed, reversed pre-swell, teleport energy underlay', d=.2)
ship('fracture-final.mp3', [(synth_whirr_up(.35, 400, 2600) * .6, P('synth', 'whirr'), 0), (hp(rate(G(0, .8), 1.15), 1500)[:int(.8 * SR)], P('glass', 'glass_breaking'), .33), L1(EX+'10', 0, 1.1, dur=.9, g=.55, off=.33)], .95, 'highpass=f=200', 'final spatial fracture: rising pressure, shard burst, short boom', d=.4)
# glass contact (LED bulb), light bulbs
ship('ledhit-1.mp3', [sfx('bfh1_glass_hit_01', 1.35, dur=.25, g=.9)], .7, 'highpass=f=700', 'LED bulb tink', d=.06)
ship('led-1.mp3', [L1(C+'5', 2, 1.4, g=.6)], .4, 'highpass=f=1500', 'LED toss flick', d=.04)

# ---- Harrison
for i, (a, rr) in enumerate([(RD+'2', .9), (RD+'6', 1.0)], 1): ship(f'wood-beat-{i}.mp3', [L1(a, 0, rr, dur=.18)], .6, 'highpass=f=500', 'cadence tick (pitch follows speed at runtime)', d=.05)
ship('wood-perfect-1.mp3', [L1(RD+'1', 0, 1.05), L1(M+'7', 4, 1.4, dur=.15, g=.4)], .85, 'highpass=f=400', 'successful timing: bright spark accent', d=.1)
ship('wood-perfect-2.mp3', [L1(RD+'5', 0, 1.1), L1(M+'6', 4, 1.4, dur=.15, g=.4)], .85, 'highpass=f=400', 'successful timing variation', d=.1)
ship('wood-perfect-3.mp3', [L1(RD+'7', 0, 1.0)], .8, 'highpass=f=500', 'successful timing variation', d=.1)
ship('wood-fail.mp3', [L1(M+'7', 5, .75, dur=.15, g=.5), (synth_clunk(130, .1) * .4, P('synth', 'clunk'), 0)], .5, 'highpass=f=150,lowpass=f=3000', 'failed timing: dull, no spark', d=.05)
ship('wood-capture-1.mp3', [(synth_whirr_up(.35, 140, 900) * .8, P('synth', 'pressure rise'), 0), L1(CH+'12', 0, 1.0, dur=.4, g=.55)], .7, 'highpass=f=100', 'momentum stored: compression sweep + charge', d=.1)
ship('wood-capture-2.mp3', [(synth_whirr_up(.28, 200, 1300) * .8, P('synth', 'pressure rise'), 0), L1(CH+'3', 0, 1.0, dur=.3, g=.5)], .7, 'highpass=f=100', 'momentum stored variation', d=.1)
ship('wood-release-1.mp3', [L1(R+'6', 0, 1.0, dur=.5), L1(FLY+'3', 0, 1.0, dur=.45, g=.35, off=.0)], .85, 'highpass=f=80', 'momentum release: strong burst + travelling air', d=.15)
ship('wood-release-2.mp3', [L1(R+'3', 0, 1.0, dur=.45), L1(FLY+'4', 0, 1.0, dur=.45, g=.35)], .85, 'highpass=f=80', 'momentum release variation', d=.15)
ship('wood-steer-accent.mp3', [L1(FLY+'1', 1, 1.2, dur=.35, g=.7)], .6, 'highpass=f=400', 'directional pressure accent', d=.1)
ship('wood-absorb-accent.mp3', [L1(CH+'11', 0, .9, dur=.35, g=.7)], .5, 'highpass=f=150', 'absorb accent', d=.1)
ship('wood-barrier.mp3', [L1(R+'14', 0, 1.1, dur=.8), L1(RD+'3', 0, 1.0, dur=.5, g=.4)], .9, 'highpass=f=200', 'barrier pass: teleport release', d=.2)
ship('wood-crash.mp3', [L1(M+'11', 4, .85), sfx('bfh1_hit_03', .85, dur=.6, g=.6)], .9, 'highpass=f=60', 'crash into wall at speed', d=.12)
ship('wood-punch.mp3', [L1(M+'10', 4, .95), L1(R+'6', 2, 1.0, dur=.35, g=.3)], .9, 'highpass=f=70', 'momentum punch: acceleration tail + strong strike', d=.1)
ship('wood-counter.mp3', [L1(RD+'4', 2, 1.0)], .7, 'highpass=f=200', 'counter ready', d=.1)
ship('wood-bounce.mp3', [L1(J+'2', 2, .9), L1(L+'13', 0, 1.0, g=.6)], .7, 'highpass=f=100', 'bounce/launch', d=.1)

# ---- Canary clockwork, original synthesis plus reversed Shonen
rev = lambda x: x[::-1].copy()
ship('time-stop.mp3', [(rev(S(R+'6', 0, dur=.65)) * .9, P('shonen', R.strip() + '6', 0, 'reversed'), 0), (synth_tick(2100) * .8, P('synth', 'tick'), .66), (synth_tick(1500) * .7, P('synth', 'tick'), .8)], .9, 'highpass=f=100', 'time stop entry: reversed strong burst (air pulled in) then two escapement ticks; silence follows (music lowpass is applied by the engine)', d=.02)
ship('time-resume.mp3', [(synth_spring(.45), P('synth', 'spring'), 0), (synth_clunk(120, .15) * .7, P('synth', 'clunk'), .45), (S(R+'3', 0, dur=.5) * .55, P('shonen', R.strip() + '3', 0), .47)], .9, 'highpass=f=100', 'time stop exit: winding spring, release click, light burst', d=.1)
for i, f0 in enumerate((1450, 1600, 1750), 1): ship(f'ratchet-{i}.mp3', [(synth_ratchet(4, f0), P('synth', 'ratchet'), 0)], .5, 'highpass=f=400', 'watch-winding ratchet', d=.03)
ship('ratchet-full.mp3', [(synth_ratchet(6, 1800, .022), P('synth', 'ratchet'), 0), (synth_clunk(110, .2) * .8, P('synth', 'clunk'), .14)], .8, 'highpass=f=100', 'fully wound: ratchet + lock', d=.1)
ship('cushion-burst.mp3', [(synth_raspberry(), P('synth', 'raspberry'), 0), L1(C+'5', 4, .8, dur=.15, g=.3)], .85, 'highpass=f=80', 'Whoopee cushion: synthesized rubber raspberry', d=.12)
ship('cushion-plant.mp3', [(synth_raspberry(.14) * .6, P('synth', 'raspberry'), 0)], .45, 'highpass=f=100', 'cushion placed: tiny squeak', d=.04)
# ---- Janny: adhesion, peel, attraction (krank pack for mechanical attraction), reunion
def kr(theme, n, rt=1.0, dur=None, g=1.0): x = take('krank', theme + '/' + n, dur=dur); return (rate(x, rt) * g, P('krank', theme + '/' + n))
ship('janny-flick.mp3', [L1(C+'5', 2, 1.3, g=.8)], .5, 'highpass=f=1200', 'sticky note thrown: thin paper flick', d=.04)
ship('janny-place.mp3', [(synth_tack(), P('synth', 'tack'), 0), kr('industry', 'link', 1.4, dur=.18, g=.35) + (0.0,)], .65, 'highpass=f=300', 'sticky note placed: adhesive tack + small latch', d=.05)
ship('janny-peel.mp3', [(synth_peel(.34), P('synth', 'peel'), 0), kr('industry', 'unlink', 1.3, dur=.3, g=.3) + (0.02,)], .6, 'highpass=f=500', 'note removed: adhesive peel', d=.06)
ship('janny-pull.mp3', [kr('industry', 'magnet_start', 1.15, dur=.6, g=.8) + (0.0,), L1(CH+'9', 0, 1.2, dur=.5, g=.4)], .75, 'highpass=f=300', 'objects accelerating toward each other: magnet start + zip', d=.15)
ship('janny-merge.mp3', [(synth_tack() * 1.1, P('synth', 'tack'), 0), L1(R+'3', 0, .95, dur=.4, g=.6), kr('industry', 'magnet_off', 1.1, dur=.5, g=.5) + (0.0,)], .85, 'highpass=f=150', 'reunification: tack, short energy burst, magnet release', d=.15)
ship('janny-dup.mp3', [L1(RD+'6', 1, 1.2, dur=.4, g=.8), (synth_tack(), P('synth', 'tack'), .05)], .7, 'highpass=f=300', 'successful duplication: small activation + tack', d=.1)
# ---- Non-Cannon bubble: soft elastic impacts
for i, (nm, idx, r) in enumerate([(J+'1', 1, .8), (J+'2', 3, .7), (J+'1', 4, .65)], 1):
    x = lp(rate(S(nm, idx, dur=.35), r), 2400); ship(f'slime-{i}.mp3', [(x, P('shonen', nm.strip(), idx, 'low-passed 2.4 kHz'))], .6, 'highpass=f=80', 'soft elastic impact: comical jump, pitched down and low-passed', d=.1)

# ---------------- final machine-readable manifest ----------------
def sha(path): return hashlib.sha256(open(path, 'rb').read()).hexdigest()
files = {}
for name, m in sorted(MANI.items()):
    srcs = m['sources']; libs = sorted({x['library'] for x in srcs})
    lic = sorted({x['license'] for x in srcs}); cc_by = any(x['license'] == 'CC BY 4.0' for x in srcs)
    files[m['path']] = dict(file=m['path'], kind='sfx', originalAssets=[dict(library=x['library'], original=x['original'], creator=x['creator'], sourceUrl=x['url'], license=x['license'], licenseUrl=x['licenseUrl'], **({'variation': x['variation']} if 'variation' in x else {}), **({'note': x['note']} if 'note' in x else {})) for x in srcs],
        creatorCredit=sorted({x['creator'] for x in srcs}), licenses=lic, attributionRequired=cc_by,
        modification='Processed for FightTab: ' + m['processing'] + ('. ffmpeg filter: ' + m['ffmpegFilter'] if m['ffmpegFilter'] else '') + '. Variations cut from multi-take recordings; resampled to 44.1 kHz mono, peak-normalised, MP3 (LAME VBR q3).',
        publishable=True, eligibilityReason='Every source is CC0, CC BY 4.0 with credit in the Credits Orb, or original synthesis made for this project.', sha256=sha(os.path.join(ROOT, m['path'])))
snd = dict(creator='Yasuhiro Tsuchiya / SND', sourceUrl='https://snd.dev/', license='SND01 "sine" terms (integration in applications permitted; no standalone redistribution)', licenseUrl='https://snd.dev/')
for p in sorted(glob.glob(os.path.join(OUT, 'snd01-*.wav'))):
    rel = 'docs/audio/' + os.path.basename(p)
    files[rel] = dict(file=rel, kind='interface', originalAssets=[dict(library='SND01 sine', original=os.path.basename(p), creator=snd['creator'], sourceUrl=snd['sourceUrl'], license=snd['license'], licenseUrl=snd['licenseUrl'])], creatorCredit=[snd['creator']], licenses=['SND01'], attributionRequired=True, modification='None (selected original samples, played back unmodified).', publishable=True, eligibilityReason='Pre-existing, previously verified selected samples; credited in the Credits Orb.', sha256=sha(p))
music = {
 'docs/music/boogie-party.mp3': dict(title='Boogie Party', creator='Kevin MacLeod (incompetech.com)', sourceUrl='https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN2200002', license='CC BY 4.0', licenseUrl='https://creativecommons.org/licenses/by/4.0/', attributionRequired=True, modification='None to the recording. Game crossfades the end into the start and adjusts playback volume.', note='Verified from embedded tags: title, artist, 178 BPM, ISRC USUAN2200002.'),
 'docs/music/heavy-battle-1.mp3': dict(title='Heavy Battle 1', creator='MintoDog', sourceUrl='https://opengameart.org/content/heavy-battle-1', license='CC0 1.0', licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/', attributionRequired=False, modification='Decoded and re-encoded with LAME VBR q3 at -1.5 dB so the file carries a gapless header; the 64-bar (80.842 s, 190 BPM) loop length is unchanged.', note='Verified from embedded tags: title, artist, 190 BPM; length is exactly 64 bars.'),
 'docs/music/noncannon-clair-de-lune.mp3': dict(title='Clair de Lune (Chill-Hop)', creator='FSM Team, < e s c p > & Claude Debussy', sourceUrl='https://www.free-stock-music.com/fsm-team-escp-debussy-clair-de-lune-chill-hop.html', license='CC BY 4.0', licenseUrl='https://creativecommons.org/licenses/by/4.0/', attributionRequired=True, modification='None to the recording (preserved from earlier releases); playback volume adjusted.'),
}
for rel, m in music.items():
    files[rel] = dict(file=rel, kind='music', originalAssets=[dict(library=m['title'], original=os.path.basename(rel), creator=m['creator'], sourceUrl=m['sourceUrl'], license=m['license'], licenseUrl=m['licenseUrl'])], creatorCredit=[m['creator']], licenses=[m['license']], attributionRequired=m['attributionRequired'], modification=m['modification'], publishable=True, eligibilityReason='Licence verified against the supplied source information.', sha256=sha(os.path.join(ROOT, rel)), **({'verification': m['note']} if 'note' in m else {}))
manifest = dict(schema='fighttab-audio-manifest/1', version='1.62.0', rule='The uploader publishes a file under docs/audio or docs/music only if it is listed here with publishable=true and its sha256 matches. Everything else is removed from the staged copy.',
  libraries=[dict(id=k, **{kk: vv for kk, vv in v.items()}) for k, v in LIB.items() if k != 'synth'],
  removedUnverified=json.load(open(os.path.join(os.path.dirname(__file__), 'removed-assets.json'))) if os.path.exists(os.path.join(os.path.dirname(__file__), 'removed-assets.json')) else [],
  files=files)
json.dump(manifest, open(os.path.join(OUT, 'audio-manifest.json'), 'w'), indent=1)
print(len(MANI), 'files built;', len(files), 'manifest entries')
