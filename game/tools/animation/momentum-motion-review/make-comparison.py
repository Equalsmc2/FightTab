from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json,subprocess,math,bisect
out=Path('/mnt/data'); trace=json.load(open('/tmp/ft198capture/trace.json')); ms=[json.load(open('/tmp/ft198'+t+'/metrics.json')) for t in ['old','new']];n=len(trace)
fonts='/usr/share/fonts/truetype/dejavu/'; bold=lambda n:ImageFont.truetype(fonts+'DejaVuSans-Bold.ttf',n); reg=lambda n:ImageFont.truetype(fonts+'DejaVuSans.ttf',n)
bg='#17222b'; paper='#d8e1e7'; ink='#eef5fa'; muted='#afc1cc'; gold='#ffcf78'; mint='#7bdec7';
def sprite(k,i,scale=4):
 im=Image.frombytes('RGBA',(104,92),Path(f'/tmp/ft198{k}/{i}.rgba').read_bytes()); im=im.crop((13,10,91,76));
 if ms[0 if k=='old' else 1][i]['face']<0:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 return im.resize((78*scale,66*scale),Image.Resampling.NEAREST)
def panel(im,x,y,i,k,scale=4):
 w,h=78*scale,66*scale;d=ImageDraw.Draw(im);d.rounded_rectangle((x,y,x+w,y+h),radius=8,fill=paper);floor=y+60*scale;d.line((x+8,floor,x+w-8,floor),fill='#8ea3af',width=2);s=sprite(k,i,scale);im.paste(s,(x,y),s)
def shot(i,slow=False):
 im=Image.new('RGB',(736,416),bg);d=ImageDraw.Draw(im);label=trace[i]['label'];f=trace[i]['f'];d.text((24,12),label.upper(),font=bold(25),fill=ink);d.text((710,16),'HALF SPEED' if slow else 'REAL TIME',font=bold(13),fill=muted,anchor='ra');d.text((24,47),'Same recorded keyboard input · synchronized sprite replay',font=reg(14),fill=muted)
 for j,k in enumerate(['old','new']):
  x=30+j*364;d.text((x,79),'BEFORE  1.9.7' if not j else 'AFTER  1.9.8',font=bold(19),fill=muted if not j else mint);panel(im,x,109,i,k);d.text((x,382),f"Lean {ms[j][i]['lean']:+.0f}°  ·  Pelvis {ms[j][i]['y']:.1f}",font=reg(15),fill=ink)
 return im
# Phone-sized video: full movement at normal speed, then focused replay at half speed.
clock=[v['time'] for v in ms[1]]; indices=[]
for slow,lo,hi in [(False,0,n-1),(True,30,51),(True,88,108),(True,140,min(n-1,183))]:
 start=clock[lo];end=clock[hi]; count=max(1,round((end-start)*30*(2 if slow else 1)))
 for j in range(count):
  tick=bisect.bisect_right(clock,start+j/(30*(2 if slow else 1)))-1;indices.append((max(lo,min(hi,tick)),slow))
vid=out/'FightTab_1.9.8_Momentum_Comparison.mp4';p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size','736x416','-framerate','30','-i','-','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-movflags','+faststart',str(vid)],stdin=subprocess.PIPE)
for i,slow in indices:p.stdin.write(shot(i,slow).tobytes())
p.stdin.close();assert p.wait()==0
# static stills choose actual frames where response is visible
stops=[i for i,x in enumerate(trace) if x['label']=='Hard stop'];reverse=[i for i,x in enumerate(trace) if x['label']=='Reverse'];jump=[i for i,x in enumerate(trace) if x['f']['state']=='air'];land=[i for i,x in enumerate(ms[1]) if x['impact']>.2];
stop=max(stops,key=lambda i:abs(ms[1][i]['lean']-ms[0][i]['lean'])); rev=max(reverse[:22],key=lambda i:abs(ms[1][i]['lean']-ms[0][i]['lean'])); take=max(jump[:9],key=lambda i:abs(ms[1][i]['lean']-ms[0][i]['lean'])+abs(ms[1][i]['y']-ms[0][i]['y']));recover=max(land,key=lambda i:ms[0][i]['y']-ms[1][i]['y']); fall=next((i for i in jump if trace[i]['f']['vy']>7 and not trace[i]['f'].get('fastFall')),jump[-4]);
rows=[('Hard stop',stop),('Direction reversal',rev),('Jump takeoff',take),('Falling / bracing',fall),('Landing recovery',recover)]
im=Image.new('RGB',(768,1080),bg);d=ImageDraw.Draw(im);d.text((25,15),'MOMENTUM MOTION',font=bold(29),fill=ink);d.text((25,51),'Identical movement trace · selected rendered frames',font=reg(17),fill=muted);d.text((197,83),'BEFORE 1.9.7',font=bold(20),fill=muted);d.text((475,83),'AFTER 1.9.8',font=bold(20),fill=mint)
for j,(label,i) in enumerate(rows):
 y=114+j*188;d.text((22,y+7),label,font=bold(16),fill=ink);panel(im,189,y,i,'old',2);panel(im,469,y,i,'new',2);d.text((189,y+139),f"Lean {ms[0][i]['lean']:+.0f}°",font=reg(15),fill=muted);d.text((469,y+139),f"Lean {ms[1][i]['lean']:+.0f}°",font=reg(15),fill=mint)
im.save(out/'FightTab_1.9.8_Momentum_Comparison.png')
print(rows,vid.stat().st_size)
