"""Render actual API output into annotated GIFs. No generated imagery."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json, math
p=Path(__file__).resolve().parent
fontpath=Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf');boldpath=fontpath.with_name('DejaVuSans-Bold.ttf')
def font(n,b=False):
 try:return ImageFont.truetype(str(boldpath if b else fontpath),n)
 except:return ImageFont.load_default()
F=font(12);B=font(18,True);S=font(14,True);C='#eed8a0';BG='#202a34'
def load(name):
 m=json.loads((p/(name+'-frames.json')).read_text());b=(p/(name+'.raw')).read_bytes();return m,b
old=load('original-kick');new=load('workshop-kick');nos=load('without-smear')
def stage(data,t,overlay=None):
 m,b=data;f=m['frames'][t];w,h=m['w'],m['h'];r=f['root'];im=Image.frombytes('RGBA',(w,h),b[t*w*h*4:(t+1)*w*h*4]);bg=Image.new('RGBA',(80,58),'#bdcbd4');d=ImageDraw.Draw(bg);d.rectangle((0,49,80,58),fill='#6e7e8a');d.line((0,49,80,49),fill='#455663');bg.alpha_composite(im,(round(35-m['ox']),round(49-m['oy']-r[1])));bg=bg.resize((320,232),Image.Resampling.NEAREST);d=ImageDraw.Draw(bg,'RGBA');q=lambda a:((35+a[0])*4,(49-a[1]-r[1])*4)
 if overlay=='joints':
  for limb in ('nl','fl','na','fa'):
   v=[q(f['joints'][limb+'.'+k]['screen']) for k in ('root','mid','tip')];d.line(v,fill='#244353',width=2);x,y=v[-1];d.ellipse((x-4,y-4,x+4,y+4),fill='#f7cb65',outline='#243342',width=1)
 if overlay=='hitboxes':
  layer=Image.new('RGBA',bg.size);d=ImageDraw.Draw(layer)
  for h in f['hitboxes']:
   a=q((h['x0']/1.5,-h['y0']/1.5));z=q((h['x1']/1.5,-h['y1']/1.5));d.rectangle((*a,*z),fill=(233,59,67,55),outline='#e33b43',width=2)
  bg.alpha_composite(layer)
 return bg.convert('RGB')
def card(title,sub,panels,t):
 im=Image.new('RGB',(672,312),BG);d=ImageDraw.Draw(im);d.text((16,9),title,font=B,fill='#f4ede0');d.text((16,35),sub,font=F,fill=C)
 for i,(label,pic) in enumerate(panels):
  x=12+328*i;d.text((x,56),label,font=S,fill='#f3eadb');im.paste(pic,(x,78))
 return im
def save(name,frames,times):
 frames[0].save(p/(name+'.gif'),save_all=True,append_images=frames[1:],duration=times,loop=0,disposal=2,optimize=True)
# pose editing: clear comparison of two actual sprites at matching ticks.
frames=[];times=[]
for t in range(5,21):
 frames.append(card('POSE SCULPTING',f'Tick {t:02d} · raised chamber, planted foot, revised torso silhouette',[('Original',stage(old,t,'joints')),('Edited IK targets',stage(new,t,'joints'))],t));times.append(130 if t==9 else 65)
save('pose-sculpt',frames,times)
frames=[];times=[]
for t in range(0,36):
 f=new[0]['frames'][t];keys=new[0]['keys'];k=max(x for x in keys if x<=t);note=f'Key {k:02d} · tick {t:02d} · expression {f["pose"].get("face","focus")}';im=card('KEYFRAMES & EXPRESSION',note,[('Actual rig',stage(new,t)),('Joint inspection',stage(new,t,'joints'))],t);d=ImageDraw.Draw(im);d.rectangle((350,48,655,51),fill='#556573');d.rectangle((350,48,350+int(305*t/35),51),fill=C);frames.append(im);times.append(90 if t in keys else 35)
save('keys-and-layers',frames,times)
frames=[];times=[]
for t in range(7,20):
 frames.append(card('ATTACK SMEAR',f'Tick {t:02d} · the authored one-tick limb sweep is visible at tick 11',[('Smear disabled',stage(nos,t)),('Smear edited',stage(new,t))],t));times.append(500 if t==11 else 85)
save('smear-maker',frames,times)
frames=[];times=[]
for t in range(8,20):
 frames.append(card('ACTIVE HITBOX EDITOR',f'Tick {t:02d} · red = active collision; original damage and knockback retained',[('Original rectangle',stage(old,t,'hitboxes')),('Frame-specific rectangles',stage(new,t,'hitboxes'))],t));times.append(180 if 12<=t<=15 else 80)
save('hitbox-editor',frames,times)
# Reference analyzer demo uses an existing rendered FightTab GIF, not a newly supplied reference.
ref=Image.open(p.parent/'motion-previews/kick.gif');q=json.loads((p/'reference-breakdown.json').read_text());frames=[];times=[];stats=q['frames'];selected=set(q['selected'])
for i,s in enumerate(stats):
 ref.seek(i);pic=ref.convert('RGB');pic.thumbnail((320,210),Image.Resampling.NEAREST);left=Image.new('RGB',(320,232),'#a8b8c2');left.paste(pic,((320-pic.width)//2,(232-pic.height)//2));right=Image.new('RGB',(320,232),'#303e4a');d=ImageDraw.Draw(right);d.text((12,12),f'Frame {i:02d} / {len(stats)-1}',font=B,fill='#fff4df');d.text((12,40),f'{s["timeMs"]} ms   ·   hold {s["durationMs"]} ms',font=F,fill='#e3e5e6');d.text((12,61),'Visual difference from previous frame',font=F,fill='#e3e5e6');maxc=max(x['change'] for x in stats) or 1
 for j,x in enumerate(stats):
  xx=12+j*8;h=int(100*x['change']/maxc);d.rectangle((xx,180-h,xx+5,180),fill='#e3b85b' if j==i else '#6d899b')
 d.text((12,195),'Selected for review' if i in selected else 'Intermediate frame',font=S,fill=C if i in selected else '#b9c4cb');frames.append(card('REFERENCE BREAKDOWN','Existing FightTab GIF · timing and pixel changes, not automatic pose recognition',[('Source frame',left),('Analysis output',right)],i));times.append(110 if i in selected else 45)
save('reference-analysis',frames,times)
