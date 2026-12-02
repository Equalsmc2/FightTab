"""Render native game RGBA frames and three orthographic trajectory views. No generated art."""
import json,sys,math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
out=Path(sys.argv[1]);report=json.loads((out/'audit.json').read_text());old=json.loads((out/'baseline-audit.json').read_text()) if (out/'baseline-audit.json').exists() else None
fontpath=Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf');font=ImageFont.truetype(str(fontpath),15) if fontpath.exists() else ImageFont.load_default()
for uniform in [0,1]:
 p=out/f'uniform-{uniform}';m=json.loads(p.with_suffix('.json').read_text());raw=p.with_suffix('.raw').read_bytes();w,h=m['w'],m['h'];size=w*h*4;ims=[]
 for i,f in enumerate(m['frames']):
  im=Image.frombytes('RGBA',(w,h),raw[i*size:(i+1)*size]);bg=Image.new('RGBA',(w,h),'#899cab');bg.alpha_composite(im);d=ImageDraw.Draw(bg);d.text((5,4),f'Tick {i} / {report["frames"][i]["phase"]}',font=font,fill='#172533');ims.append(bg.convert('RGB').resize((w*2,h*2),Image.Resampling.NEAREST))
 ims[0].save(str(p)+'.gif',save_all=True,append_images=ims[1:]+[ims[-1]],duration=[20 if i%3 else 10 for i in range(len(ims))]+[300],loop=0,disposal=2)
 p.with_suffix('.raw').unlink()
W,H=1080,660;im=Image.new('RGB',(W,H),'#17232f');d=ImageDraw.Draw(im);d.text((25,16),report['name']+' / continuous motion inspection',font=font,fill='#f4d3a0');p=report['trajectory']['forward'];q=old['trajectory']['forward'] if old else [];vals=p+q;lo=min(vals)-1;hi=max(vals)+1
x=lambda t:60+t/max(1,len(p)-1)*970;y=lambda v:265-(v-lo)/(hi-lo)*210
active=[f['tick'] for f in report['frames'] if f['phase']=='contact']
if active:d.rectangle((x(active[0]),50,x(active[-1]),265),fill='#28483e')
for i in range(5):
 v=lo+(hi-lo)*i/4;d.line((60,y(v),1030,y(v)),fill='#40515f');d.text((8,y(v)-8),f'{v:.0f}',font=font,fill='#b5c5d5')
if q:d.line([(x(t),y(v)) for t,v in enumerate(q)],fill='#e79483',width=3)
d.line([(x(t),y(v)) for t,v in enumerate(p)],fill='#9dd9c4',width=3);d.text((60,280),'Forward reach (world units) · green = candidate · coral = baseline · green band = active',font=font,fill='#d0e2e9')
limb=report['intention']['limb'];frames=report['frames'];pts=[f['world'][limb+'.tip'] for f in frames];mid=[f['world'][limb+'.mid'] for f in frames]
for i,(axes,label) in enumerate([((0,1),'Side · forward / height'),((0,2),'Top · forward / depth'),((2,1),'Front · depth / height')]):
 bx=20+i*350;by=333;d.rectangle((bx,by,bx+332,by+292),outline='#506270');d.text((bx+10,by+10),label,font=font,fill='#f4d3a0');a,b=axes;allp=pts+mid;xx=[v[a] for v in allp];yy=[v[b] for v in allp];cx=(max(xx)+min(xx))/2;cy=(max(yy)+min(yy))/2;scale=min(280/max(1,max(xx)-min(xx)),220/max(1,max(yy)-min(yy)));project=lambda v:(bx+166+(v[a]-cx)*scale,by+160-(v[b]-cy)*scale)
 for j,arr,col in [(0,mid,'#c6a8e4'),(1,pts,'#9dd9c4')]:
  d.line([project(v) for v in arr],fill=col,width=2)
  for t,v in enumerate(arr):
   if t in [0,report['trajectory']['contactEnd'],len(arr)-1]:
    X,Y=project(v);d.ellipse((X-3,Y-3,X+3,Y+3),fill=col);d.text((X+5,Y+3),str(t),font=font,fill=col)
 d.text((bx+10,by+265),'Elbow/knee · purple   Tip · green',font=font,fill='#b5c5d5')
im.save(out/'trajectories.png')
