#!/usr/bin/env python3
"""Harrison 1.62.8: sample-only editing. No oscillator/noise generation.
Run after earlier audio builds; original uploads live in audio-sources/harrison-recordings.
"""
from pathlib import Path
import json, hashlib, subprocess, functools
import numpy as np
from scipy.signal import butter, sosfilt
R=Path(__file__).resolve().parents[2]; A=R/'docs/audio'; M=A/'audio-manifest.json'; m=json.loads(M.read_text()); SR=44100
S=R/'audio-sources/harrison-recordings'
CC0='https://creativecommons.org/publicdomain/zero/1.0/'
SOURCES={
182050:('qubodup','Sonic Boom','CC0 1.0','qubodup','Extracted from US government footage; public domain per uploader.'),
437881:('craigsmith','G08-18-Aircraft-Sonic Boom.wav','CC0 1.0','craigsmith','Vintage Hollywood effect, digitized by craigsmith from USC Cinema tape transfers.'),
93100:('CGEffex','Whip Crack 01.wav','CC BY 4.0','CGEffex',''),
189446:('qubodup','Jet Plane Flyby.flac','CC0 1.0','qubodup','Extracted from US government footage; public domain per uploader.'),
855833:('Sadiquecat','Whoosh - 70cm metal pipe - OS ST 1','CC0 1.0','Sadiquecat',''),
160887:('chadwellAK','whip_crack.flac','CC BY 3.0','chadwellAK','Layered Foley.'),
379008:('13FPanska_Cerny_Jan','Crack_glass.wav','CC0 1.0','13FPanska_Cerny_Jan',''),
351267:('peterbullmusic','Mixed Whip Crack 1.wav','CC0 1.0','peterbullmusic','Three whip sounds mixed by uploader.'),
203371:('C_Rogers','glass-explosion_01.ogg','CC0 1.0','C_Rogers',''),
475195:('Sheyvan','Metal Click.wav','CC0 1.0','Sheyvan; recorded by Jonas Becher, edited by Philipp Grzemba','')}
def meta(i):
 u,title,lic,c,n=SOURCES[i]; p=next(S.glob(f'{i}__*'),None); original=p.name if p else '437881__craigsmith__g08-18-aircraft-sonic-boom.wav' if i==437881 else None; assert original,i; return dict(library='Freesound '+str(i),original=original,title=title,creator=c,sourceUrl=f'https://freesound.org/people/{u}/sounds/{i}/',license=lic,licenseUrl=CC0 if lic.startswith('CC0') else 'https://creativecommons.org/licenses/by/'+lic.split()[-1]+'/',note=n)
@functools.lru_cache(None)
def load(i):
 p=next(S.glob(f'{i}__*'));return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-ac','1','-ar',str(SR),'-']),dtype=np.float32)
def norm(x):return x/max(1e-8,np.max(np.abs(x)))
def filt(x,lo,hi):return sosfilt(butter(2,[lo,hi],btype='bandpass',fs=SR,output='sos'),x)
def cut(i,start,d,rate=1,lo=75,hi=11000,rev=False):
 x=load(i); a=round(start*SR);b=min(len(x),a+round(d*rate*SR));x=x[a:b];assert len(x)>SR*.02,(i,start,d);x=np.interp(np.arange(int(len(x)/rate))*rate,np.arange(len(x)),x);x=filt(x,lo,hi);x=x[::-1].copy() if rev else x; x=norm(x);k=min(round(.003*SR),len(x)//4);x[:k]*=np.linspace(0,1,k);k=min(round(.022*SR),len(x)//4);x[-k:]*=np.linspace(1,0,k);return x,dict(meta(i),note=f'{meta(i)["note"]} Source segment {start:.3f}s to {b/SR:.3f}s; playback rate {rate}; bandpass {lo}–{hi} Hz; '+('reversed; ' if rev else '')+'faded and level matched.')
def write(n,parts,peak,note,loop=False):
 length=max(round(delay*SR)+len(s[0]) for s,delay,gain in parts);x=np.zeros(length);assets=[]
 for (sig,src),delay,gain in parts:
  a=round(delay*SR);x[a:a+len(sig)]+=sig*gain;assets.append(src)
 if loop:
  k=round(.12*SR);w=np.linspace(0,1,k);x[:k]=x[-k:]*(1-w)+x[:k]*w;x=x[:-k]
 x=(norm(x)*peak).astype('float32');p=A/n;codec=['-c:a','pcm_s16le'] if n.endswith('.wav') else ['-c:a','libmp3lame','-q:a','3'];subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-',*codec,str(p)],input=x.tobytes(),check=True)
 rel='docs/audio/'+n;m['files'][rel]=dict(file=rel,kind='sfx',originalAssets=assets,creatorCredit=sorted({a['creator'] for a in assets}),licenses=sorted({a['license'] for a in assets}),attributionRequired=any(a['license'].startswith('CC BY') for a in assets),modification=note+'; recorded audio only, cuts/fades/filter/level matching and mono encoding.',publishable=True,eligibilityReason='Individual Freesound source license permits adaptation and redistribution, with attribution where required.',sha256=hashlib.sha256(p.read_bytes()).hexdigest())
def single(n,i,start,d,rate,lo,hi,peak,note,rev=False):write(n,[(cut(i,start,d,rate,lo,hi,rev),0,1)],peak,note)
# Short tight success ticks, crisp glass accent at contact, pitch follows actual speed in runtime.
for j,(i,t,r,g) in enumerate([(93100,.445,1.10,2.55),(160887,.375,1.02,3.09),(351267,.56,1.08,4.06)],1):
 write(f'wood-perfect-{j}.mp3',[(cut(i,t,.14,r,250,10500),0,1),(cut(379008,g,.105,1.15,1800,12500),.008,.28)],.66,'Confirmed acceleration timing; recorded whip snap with small glass crack')
for j,t in [(1,2.55),(2,3.09)]:single(f'wood-beat-{j}.mp3',379008,t,.12,1.12,900,10000,.38,'Legacy timing preview, small recorded glass crack')
write('fracture-1.mp3',[(cut(379008,6.13,.25,1.05,650,12500),0,.85),(cut(93100,.445,.17,.96,180,9000),0,.42)],.70,'First projection fracture, recorded glass and whip')
write('fracture-2.mp3',[(cut(203371,.015,.37,1.12,700,12500),0,1),(cut(351267,.56,.18,.98,200,10000),0,.35)],.76,'Second projection fracture, recorded glass explosion and whip')
write('fracture-final.mp3',[(cut(203371,.008,.60,.94,400,11500),0,1),(cut(379008,8.83,.28,.9,1200,10000),.06,.34)],.83,'Final projection fracture, larger recorded glass break')
# Stagger-inspired rupture: recorded plate resonance, punch weight, glass snap.
# No speech-bearing aircraft source or commercial game audio. All sources already licensed.
def physical(name,d,rate,lo,hi,attack=.001):
 p=R/'audio-sources/kinetic-foley/kenney/Audio'/name
 raw=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-ac','1','-ar',str(SR),'-']),dtype=np.float32)
 raw=raw[:round(d*rate*SR)];x=np.interp(np.arange(int(len(raw)/rate))*rate,np.arange(len(raw)),raw);x=norm(filt(x,lo,hi));k=min(round(attack*SR),len(x)//4);x[:k]*=np.linspace(0,1,k);k=min(round(.045*SR),len(x)//4);x[-k:]*=np.linspace(1,0,k)
 return x,dict(library='Impact Sounds',original=name,creator='Kenney',sourceUrl='https://kenney.nl/assets/impact-sounds',license='CC0 1.0',licenseUrl=CC0,note=f'First {len(raw)/SR:.3f}s; rate {rate}; bandpass {lo}–{hi} Hz; attack and tail fades.')
def rupture(n,tier):
 # The initial crack and weight coincide; the longer plate decay reads as a supernatural material giving way.
 rates=[1.12,.94,.78];r=rates[tier-1]
 parts=[(physical('impactPlate_medium_001.ogg',.56+.13*tier,r,320,10500),0,.82),
        (physical('impactPunch_heavy_003.ogg',.35+.08*tier,r*.86,48,1700),.008,1.0),
        (physical('impactGlass_light_001.ogg',.22,1.14 if tier==1 else 1.0,1600,12500),0,.43),
        (physical('impactMetal_light_002.ogg',.18,1.05,750,10500),.006,.26)]
 if tier>=2: parts.append((physical('impactPlate_medium_002.ogg',.58+.10*tier,r*.84,130,5100),.028,.48 if tier==2 else .70))
 if tier==3: parts.append((physical('impactPunch_heavy_001.ogg',.53,.70,42,850),.055,.54))
 write(n,parts,[.89,.94,.98][tier-1],f'Stagger-inspired tier {tier} rupture: recorded metallic snap, weighted impact and resonant plate decay; no aircraft or game-ripped audio')
for j in (1,2,3):rupture(f'wood-sonic-{j}.mp3',j)
rupture('wood-barrier.mp3',1)
for j,t in [(1,3.0),(2,8.0)]:
 write(f'wood-capture-{j}.mp3',[(cut(855833,.04,.23,1.12,140,4100,True),0,.52),(cut(475195,t,.13,1.0,180,9500),.19,.85)],.64,'Inward recorded air sweep, ending in metal lock')
for j,r in [(1,1.2),(2,.90)]:single(f'wood-release-{j}.mp3',855833,.045,.40,r,90,10000,.75,'Isolated recorded metal pipe air displacement; no aircraft footage layer')
single('wood-absorb-accent.mp3',855833,.07,.25,.93,120,2400,.47,'Reversed recorded air intake',True)
single('wood-steer-accent.mp3',855833,.10,.21,1.35,350,9000,.46,'Short recorded directional air shear')
single('wood-fail.mp3',379008,12.10,.18,.80,180,2200,.40,'Dull low-pass recorded glass fracture for failed timing')
single('wood-counter.mp3',475195,15.0,.13,1.08,160,9200,.50,'Physical counter lock')
write('wood-bounce.mp3',[(cut(475195,21.0,.12,.85,120,8000),0,.75),(cut(855833,.08,.25,1.25,130,8500),.045,.70)],.63,'Board latch followed by recorded air release')
single('wood-board-deploy.mp3',475195,12.02,.16,.96,140,8500,.50,'Recorded mechanical board latch')
write('wood-scooter-deploy.mp3',[(cut(475195,23.01,.14,.86,120,8000),0,1),(cut(475195,24.0,.10,1.06,160,8500),.065,.45)],.50,'Two recorded metal contacts for scooter placement')
write('wood-crash.mp3',[(physical('impactPunch_heavy_002.ogg',.31,.88,55,2300),0,1),(physical('impactPlate_medium_002.ogg',.25,1.03,180,4900),.006,.45),(physical('impactGlass_light_001.ogg',.16,1.05,1200,9000),.012,.22)],.71,'Short weighted collision, with muted plate and glass; no aircraft')
# Crossfade the loop seam; no oscillator/noise buffer. Low-pass reduces the obvious jet engine character.
write('wood-air-loop.wav',[(cut(189446,8.6,2.4,1,210,3300),0,1)],.48,'Recorded aircraft airflow, short crossfaded loop',True)
# Preserve wood-punch and the existing grounded body hits; no synthesized source in wood-punch.
m['libraries']=[q for q in m['libraries'] if not str(q['id']).startswith('harrison-fs-')]
for i in SOURCES:
 a=meta(i);m['libraries'].append(dict(id='harrison-fs-'+str(i),creator=a['creator'],url=a['sourceUrl'],license=a['license'],licenseUrl=a['licenseUrl'],title=a['title']))
m['version']='1.62.8';M.write_text(json.dumps(m,indent=2)+'\n')
if __name__=='__main__':
 import sys
 if len(sys.argv)>1:
  clips=[]
  for n in ['wood-capture-1.mp3','wood-release-1.mp3','wood-perfect-1.mp3','wood-perfect-2.mp3','wood-perfect-3.mp3','wood-fail.mp3','fracture-1.mp3','wood-sonic-1.mp3','fracture-2.mp3','wood-sonic-2.mp3','fracture-final.mp3','wood-sonic-3.mp3','wood-air-loop.wav','wood-bounce.mp3']:
   clips += [np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(A/n),'-f','f32le','-ac','1','-ar',str(SR),'-']),dtype=np.float32),np.zeros(int(.35*SR),dtype='float32')]
  subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-c:a','libmp3lame','-q:a','3',sys.argv[1]],input=np.concatenate(clips).tobytes(),check=True)
