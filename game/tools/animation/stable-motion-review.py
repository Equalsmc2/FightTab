"""Native v1.15.0 vs current renderer, zoomed in with identical crop & timing."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import sys,json
p=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
fontfile=Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
def font(n):return ImageFont.truetype(str(fontfile),n) if fontfile.exists() else ImageFont.load_default()
for f in sorted(p.glob('*.json')):
 m=json.loads(f.read_text());w,h,n=m['w'],m['h'],m['duration'];size=w*h*4
 streams=[(p/(f.stem+'-'+a+'.raw')).read_bytes() for a in ['before','after']]
 src=[[Image.frombytes('RGBA',(w,h),b[t*size:(t+1)*size]) for t in range(n)] for b in streams]
 bounds=[im.getbbox() for group in src for im in group if im.getbbox()];x0=max(0,min(a[0] for a in bounds)-4);y0=max(0,min(a[1] for a in bounds)-4);x1=min(w,max(a[2] for a in bounds)+4);y1=min(h,max(a[3] for a in bounds)+4)
 scale=max(1,min(4,320//(x1-x0),260//(y1-y0)));W,H=720,402;frames=[]
 for t in range(n):
  im=Image.new('RGB',(W,H),'#1b2632');d=ImageDraw.Draw(im);d.text((15,10),m['name'].replace(' / live attack',''),font=font(18),fill='#f4d5a8');d.text((15,36),f'Tick {t:02d}/{n-1}  |  Identical pose, volume enabled, same camera',font=font(12),fill='#d2dce6')
  for i,group in enumerate(src):
   x=12+i*354;d.text((x,58),['BEFORE  /  v1.15.0','AFTER  /  v1.15.1'][i],font=font(15),fill='#e9e9ed')
   panel=Image.new('RGBA',(342,274),'#aebdcc');bg=ImageDraw.Draw(panel);bg.rectangle((0,264,341,273),fill='#8193a4');bg.line((0,264,341,264),fill='#607487');part=group[t].crop((x0,y0,x1,y1)).resize(((x1-x0)*scale,(y1-y0)*scale),Image.Resampling.NEAREST);panel.alpha_composite(part,((342-part.width)//2,264-part.height));im.paste(panel.convert('RGB'),(x,82))
  q=m['frames'][t];c=q['secondary']['skirt']['coverage'];v=q.get('volume') or {};msg=f"After: target hem lift {q['secondary']['skirt']['maxLift']:.1f} rig px  |  sampled contacts {q['secondary']['skirt']['collision']['afterHits']}  |  distal texels in front {v.get('distalInFront',0)}";d.text((15,367),msg,font=font(12),fill='#d9e4e8');d.rectangle((15,388,705,391),fill='#405365');d.rectangle((15,388,15+int(690*t/max(1,n-1)),391),fill='#d5b179');frames.append(im)
 for name,slow in [('Normal',False),('Slow',True)]:
  delays=[(10 if t%3==0 else 20)*(4 if slow else 1) for t in range(n)];delays[-1]+=350;frames[0].save(out/(f.stem+'_'+name+'.gif'),save_all=True,append_images=frames[1:],duration=delays,loop=0,disposal=2,optimize=True)
 ticks=sorted(set([0,n//6,n//3,n//2,2*n//3,5*n//6,n-1]));sheet=Image.new('RGB',(W,H*len(ticks)),'#1b2632');
 for i,t in enumerate(ticks):sheet.paste(frames[t],(0,H*i))
 sheet.save(out/(f.stem+'_Contact.png'))
