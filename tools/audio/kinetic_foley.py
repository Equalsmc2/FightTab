#!/usr/bin/env python3
"""Rebuild replacement Foley from licensed source recordings (numpy, scipy, ffmpeg)."""
import json,re,hashlib,subprocess
from pathlib import Path
from functools import lru_cache
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.signal import butter,sosfilt,find_peaks
R=Path(__file__).resolve().parents[2]; S=R/'audio-sources'; F=S/'kinetic-foley'; M=R/'docs/audio/audio-manifest.json'; m=json.loads(M.read_text()); SR=44100
T=Path(__file__).with_name('kinetic-foley-targets.json'); targets=json.loads(T.read_text()) if T.exists() else [k for k,v in m['files'].items() if 'shonen' in json.dumps(v).lower() or re.search(r'/(step|land|heavyland)-',k)]; T.write_text(json.dumps(targets,indent=2)+'\n')
CC0='https://creativecommons.org/publicdomain/zero/1.0/'; BY='https://creativecommons.org/licenses/by/4.0/'
L={'kinoton':('Kinoton','Foley','https://freesound.org/people/Kinoton/packs/20685/','CC0 1.0'),'bonk':('Studio Bonk (studiobonk)','Fighting Sounds','https://freesound.org/people/studiobonk/packs/36052/','CC BY 4.0'),'splice':('SpliceSound','Footsteps, Tile, Male Sneakers','https://freesound.org/people/SpliceSound/packs/10627/','CC0 1.0'),'kenney':('Kenney','Impact Sounds','https://kenney.nl/assets/impact-sounds','CC0 1.0'),'fantozzi':('Fantozzi (submitted by qubodup)','Fantozzi’s Footsteps','https://opengameart.org/content/fantozzis-footsteps-grasssand-stone','CC0 1.0'),'ljudbank':('Independent.nu (submitted by qubodup)','37 hits/punches','https://opengameart.org/content/37-hitspunches','CC0 1.0'),'glass':('Till Behrend (submitted by TinyWorlds)','Glass Break','https://opengameart.org/content/glass-break','CC0 1.0'),'krank':('legoluft (submitted by qubodup)','Atmospheric Interaction Sound Pack','https://opengameart.org/content/atmospheric-interaction-sound-pack','CC0 1.0'),'synth':('FightTab (original synthesis, this project)','Original synthesis','','Project original')}
used=set()
def meta(lib,name,note):
 c,t,u,l=L[lib];u='https://freesound.org/s/'+name.split('__')[0]+'/' if lib in ('kinoton','bonk','splice') else u
 return dict(library=t,original=name,creator=c,sourceUrl=u,license=l,licenseUrl=BY if l=='CC BY 4.0' else CC0 if l=='CC0 1.0' else '',note=note)
@lru_cache(None)
def decode(p):return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-ac','1','-ar',str(SR),'-']),dtype=np.float32)
def norm(x,p=1):return x*p/max(np.max(np.abs(x)),1e-6)
def fade(x):
 x=x.copy();a=min(len(x)//2,132);b=min(len(x)//2,1102);x[:a]*=np.linspace(0,1,a);x[-b:]*=np.linspace(1,0,b);return x
def filt(x,lo,hi):return sosfilt(butter(2,[lo,hi],fs=SR,btype='bandpass',output='sos'),x)
def cut(lib,key,i=0,d=.23,lo=80,hi=8500,pitch=1):
 p=S/'glass_breaking.wav' if lib=='glass' else S/'krank_sounds'/key if lib=='krank' else sorted((F/lib).rglob(key))[0];used.add(str(p.relative_to(R)));x=decode(p); f=441;e=np.sqrt(np.mean(x[:len(x)//f*f].reshape(-1,f)**2,axis=1));peaks,_=find_peaks(e,distance=max(12,int(d*70)),prominence=e.max()*.07);peaks=[p for p in peaks if e[p]>e.max()*.12] or [e.argmax()];pk=peaks[i%len(peaks)];a=pk
 while a>max(0,pk-8) and e[a]>e[pk]*.085:a-=1
 a=max(0,a-1)*f;b=min(len(x),a+int(d*SR*pitch));y=x[a:b];y=np.interp(np.arange(int(len(y)/pitch))*pitch,np.arange(len(y)),y) if pitch!=1 else y
 return norm(fade(filt(y,lo,hi))),meta(lib,p.name,f'clip {a/SR:.3f}–{b/SR:.3f}s; pitch ×{pitch:.3f}; bandpass {lo}–{hi} Hz')
def syn(k,i=0,d=.18):
 t=np.arange(int(SR*d))/SR;z=t/d;r=np.random.default_rng(1624+i);n=r.normal(0,1,len(t));freq=48+100*np.exp(-t*30) if k=='thump' else 150-90*z if k in ('elastic','raspberry') else 120+1200*z if k=='charge' else 1100*np.exp(-3*z)+80 if k=='release' else 1600+140*i;ph=2*np.pi*np.cumsum(np.broadcast_to(freq,t.shape))/SR
 if k=='raspberry':y=(np.sin(ph)+.5*np.sin(2*ph)+.25*np.sin(3*ph))*(.7+.3*np.sin(2*np.pi*31*t))*np.sin(np.pi*z)**.7
 elif k in ('charge','release'):y=(.4*np.sin(ph)+.6*filt(n,130,3600))*np.sin(np.pi*z)**1.2
 elif k=='tack':y=filt(n,1000,6000)*np.exp(-t*90)
 elif k=='ring':y=(np.sin(ph)+.35*np.sin(ph*1.57))*np.exp(-t*22)
 else:y=(np.sin(ph)+.1*filt(n,100,4800))*np.exp(-t*(80 if k=='tick' else 22))
 return norm(fade(y)),meta('synth',k,f'Original deterministic synthesis, variant {i}, {d}s')
def mix(parts,p):
 y=np.zeros(max(len(x)+int(o*SR) for (x,_),o,g in parts));
 for (x,_),o,g in parts:a=int(o*SR);y[a:a+len(x)]+=g*x
 return norm(fade(y),p).astype(np.float32),[s for (_,s),_,_ in parts]
def one(x,p):return mix([(x,0,1)],p)
def ken(k,i,d=.2,lo=80,hi=8000,p=1):return cut('kenney',f'{k}_{i%5:03d}.ogg',0,d,lo,hi,p)
def who(i,d=.22,p=1):return cut('bonk',f'*__fighting-whoosh-{i%5+1}.wav',0,d,150,6500,p)
def fall(i):return cut('bonk',f'*__falling-on-ground-{i%6+1}.wav',0,.34,65,6500)
def cloth(i,d=.17,lo=200,hi=4800):return cut('kinoton','719963*' if i%2 else '719962*',i//2,d,lo,hi)
def hit(k,l,c,i):
 j={'canary':0,'janny':3,'dummy':6}[c]+i+l*2;p={'canary':.93,'janny':1.08,'dummy':1}[c];d=[.15,.21,.28][l-1];a=cut('kinoton','503277*' if k=='punch' else '586841*',j,d,80,8600,p);b=cut('ljudbank',f'hit{(j*3+l)%37+1:02d}.mp3.flac',0,.14+l*.025,210,8000,p);parts=[(a,0,1),(b,.003,.15+l*.12)]
 if l==3:parts.append((ken('impactPunch_heavy',j,.21,65,4500,.92),.004,.35))
 return mix(parts,[.52,.69,.85][l-1]),f'{c} {k} L{l}: recorded body contact with crunchy transient and weight scaled by attack strength'
def step(s,i,k):
 d={'step':.145,'land':.23,'heavyland':.30}[k];p={'step':.26,'land':.43,'heavyland':.66}[k]
 if s in ('wood','grass'):a=ken('footstep_'+s,i,d,120,6000)
 elif s=='metal':a=ken('impactMetal_light',i,d,220,5500)
 elif s=='stone':a=cut('fantozzi',f'Fantozzi-Stone{"L" if i%2 else "R"}{i%3+1}.flac',0,d,100,6500)
 else:a=cut('splice','170504*' if k!='step' else ('170503*' if i%2 else '170505*'),i+1,d,100,6000)
 return mix([(a,0,1)]+([(syn('thump',i),0,.35)] if k=='heavyland' else []),p),f'{s or "tile"} {k}: short physical contact, restrained everyday movement'
def build(n):
 b=n.removesuffix('.mp3');i=int(re.search(r'-(\d+)$',b)[1]) if re.search(r'-(\d+)$',b) else 1
 q=re.fullmatch(r'(punch|kick)([123])-(canary|janny|dummy)-([12])',b)
 if q:return hit(q[1],int(q[2]),q[3],int(q[4]))
 q=re.fullmatch(r'(step|land|heavyland)(?:-(wood|stone|metal|grass))?-(\d+)',b)
 if q:return step(q[2],i,q[1])
 q=re.fullmatch(r'(swing([123])|kickwhoosh)-(canary|janny|dummy)-(\d+)',b)
 if q:
  l=int(q[2] or 2);return one(who(i+2*l+{'canary':0,'janny':1,'dummy':2}[q[3]],.11+l*.055,{'canary':.94,'janny':1.1,'dummy':1.06}[q[3]]),.22+l*.095),'Physical air sweep, no contact on miss'
 if b.startswith(('airdash','dash','dodge','recover','toss','canary-throw-release')):return one(who(i,.20,1.1 if 'airdash' in b else .97),.40),'Short physical movement whoosh'
 if b.startswith(('cloth','crawl','vent-cloth','canary-coat','grab','vent-grab')):return one(cloth(i),.32 if 'grab' not in b else .48),'Recorded fabric/leather movement'
 if b.startswith('jump2'):return mix([(who(i,.14,1.25),0,.65),(syn('release',i,.15),0,.18)],.37),'Quiet aerial boost with subtle pressure'
 if b.startswith('jump-'):return one(cut('splice','170502*',i,.12,180,5000,1.08),.23),'Subtle shoe scuff at takeoff'
 if b.startswith('block'):return mix([(ken('impactSoft_medium',i,.15,100,5000),0,1),(cloth(i,.1),.004,.35)],.38 if 'chip' in b else .62),'Muted defensive contact'
 if b.startswith(('parry','clash')):return mix([(ken('impactPlate_medium',i,.16,250,9500,1.15),0,1),(syn('ring',i,.17),0,.32)],.68),'Sharp guard accent with short ring'
 if b.startswith(('ground','throw','wall','ambush','ko','wood-crash')):return mix([(fall(i),0,1),(syn('thump',i),0,.42)],.78),'Recorded body fall and weight transient'
 if b=='canary-stomp-floor':return step(None,2,'heavyland')
 if b in ('canary-stomp','counter-1','wood-punch','canary-slap'):return hit('kick' if 'stomp' in b else 'punch',1 if 'slap' in b else 3,'canary' if 'canary' in b else 'dummy',i)
 if b.startswith('fracture'):return mix([(cut('glass','',i,.29,1200,10000,1.2+i*.1),.035,1),(syn('charge',i,.16),0,.32)],.77),'Spatial fracture: real glass and pressure pre-swell'
 if b=='cushion-burst':return one(syn('raspberry',i,.43),.64),'Original rubber-air flutter'
 if b.startswith('slime'):return mix([(ken('impactSoft_medium',i,.17,80,3500,.8),0,.65),(syn('elastic',i,.22),0,1)],.52),'Soft elastic collision'
 if b.startswith('janny-'):
  if b.endswith('flick'):return one(cloth(i,.115,900,7200),.34),'Dry paper-like flick'
  if b.endswith('pull'):return mix([(who(i,.27,.8),0,.6),(syn('charge',i,.27),0,.3)],.46),'Paper attraction and directional pull'
  return mix([(syn('tack',i,.075),0,1),(cut('krank','industry/link.wav',i,.22,250,6600),.025,.45)],.54),'Adhesive contact and linked-object response'
 if b.startswith(('led','wire','mini')):return mix([(ken('impactGlass_light',i,.13,500,8500,1.2),0,.65),(syn('tick',i,.08),0,.35)],.45),'Compact glass/metal click'
 if b.startswith(('wood-beat','wood-perfect','wood-counter','wood-fail')):
  if 'fail' in b:return one(ken('impactSoft_medium',i,.14,100,2400,.85),.50),'Dull missed timing, no success ring'
  return mix([(syn('tick',i,.08),0,1),(syn('ring',i,.15),0,.45 if 'perfect' in b else .18)],.66 if 'perfect' in b else .43),'Distinct precise timing cue'
 if b.startswith(('wood-capture','wood-absorb','wood-steer','wood-release','wood-barrier','wood-bounce')):
  k='charge' if 'capture' in b or 'absorb' in b else 'release';return mix([(who(i,.28,.86 if k=='charge' else 1.15),0,.8),(syn(k,i,.25),0,.55)],.35 if 'steer' in b else .65),'Physical air movement and momentum pressure'
 raise ValueError(b)
def write(item):
 rel,(x,s),note=item;p=R/rel;subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','3',str(p)],input=x.tobytes(),check=True)
 return rel,dict(file=rel,kind='sfx',originalAssets=s,creatorCredit=sorted({a['creator'] for a in s}),licenses=sorted({a['license'] for a in s}),attributionRequired=any(a['license']=='CC BY 4.0' for a in s),modification=note+'. Extracted individual events, filtered, pitch adjusted where noted, peak matched and encoded mono MP3; layered where listed.',publishable=True,eligibilityReason='CC0 / CC BY 4.0 with attribution or original synthesis.',sha256=hashlib.sha256(p.read_bytes()).hexdigest())
items=[]
for rel in targets:
 a,n=build(Path(rel).name);items.append((rel,a,n))
with ThreadPoolExecutor(max_workers=6) as p:
 for k,v in p.map(write,items):m['files'][k]=v
m['libraries']=[v for v in m['libraries'] if v['id'] not in ('shonen','kinoton','bonk','splice','kenney','fantozzi','ljudbank')]
for k in ('kinoton','bonk','splice','kenney','fantozzi','ljudbank'):
 c,t,u,l=L[k];m['libraries'].append(dict(id=k,creator=c,url=u,license=l,licenseUrl=BY if l=='CC BY 4.0' else CC0,title=t))
m['version']='1.62.4';M.write_text(json.dumps(m,indent=2)+'\n');Path(__file__).with_name('kinetic-foley-sources.json').write_text(json.dumps(sorted(used),indent=2)+'\n');print('Rebuilt',len(targets),'sounds;',len(used),'sources; remaining legacy entries:',sum('shonen' in json.dumps(v).lower() for v in m['files'].values()))
