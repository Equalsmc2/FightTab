#!/usr/bin/env python3
"""Rebuild CJspellsfish's CC0 pause/resume cues independently of the Foley bank.
Run from project root: python3 tools/audio/fit_pause_resume.py .
Requires ffmpeg. Original stereo WAV remains in audio-sources, not published.
"""
import hashlib,json,subprocess,sys
from pathlib import Path
root=Path(sys.argv[1]).resolve(); src=root/'audio-sources/609579__cjspellsfish__pause_resume-sound-fx.wav'; manifest=root/'docs/audio/audio-manifest.json'
m=json.loads(manifest.read_text())
# Preserve pitch; shorten the recording's sustained/reverberant sections to the existing
# 72-tick entry and 30-tick resume + 12-tick live visual tail. No gameplay changes.
for name,start,end,tempo,length,fade in [('time-stop',0,2.36,'atempo=1.8',1.2,.09),('time-resume',6.02,8.45,'atempo=1.8,atempo=1.9',.7,.075)]:
    rel='docs/audio/'+name+'.mp3'; out=root/rel
    filters=f'{tempo},atrim=duration={length},apad=whole_dur={length},afade=t=in:st=0:d=0.004,afade=t=out:st={length-fade}:d={fade},volume=-7dB'
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-ss',str(start),'-i',str(src),'-t',str(end-start),'-af',filters,'-t',str(length),'-ac','2','-ar','44100','-c:a','libmp3lame','-q:a','2',str(out)],check=True)
    asset=dict(library='Freesound',original=src.name,creator='CJspellsfish',sourceUrl='https://freesound.org/people/CJspellsfish/sounds/609579/',license='CC0 1.0',licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/')
    m['files'][rel]=dict(file=rel,kind='sfx',originalAssets=[asset],creatorCredit=['CJspellsfish'],licenses=['CC0 1.0'],attributionRequired=False,modification=f'Extracted {start}–{end} s; pitch-preserving tempo change ({tempo}); gain -7 dB; short fades; {length} s stereo MP3.',publishable=True,eligibilityReason='CC0 source verified on Freesound; voluntary credit retained.',sha256=hashlib.sha256(out.read_bytes()).hexdigest())
manifest.write_text(json.dumps(m,indent=1)+'\n')
