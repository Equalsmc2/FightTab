"""Compose synchronized actual native rasters. No new character artwork."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import sys,json,math
p=Path(sys.argv[1]);out=Path(sys.argv[2]) if len(sys.argv)>2 else p;out.mkdir(parents=True,exist_ok=True)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15) if Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf').exists() else ImageFont.load_default()
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12) if Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf').exists() else font
for f in sorted(p.glob('*.json')):
 m=json.loads(f.read_text());w,h,n=m['w'],m['h'],m['duration'];size=w*h*4
 before=(p/(f.stem+'-before.raw')).read_bytes();after=(p/(f.stem+'-after.raw')).read_bytes();frames=[]
 for t in range(n):
  im=Image.new('RGB',(640,360),'#202d3b');d=ImageDraw.Draw(im);d.text((14,10),m['name'],font=font,fill='#f2d1a4');d.text((14,33),f'Tick {t:02d}/{n-1}  ·  same pose, same limb renderer',font=small,fill='#d2dce6')
  for i,src in enumerate([before,after]):
   X=12+i*314;d.text((X,54),'BEFORE — old cloth & hair' if i==0 else 'AFTER — spatial cloth & hair',font=font,fill='#ecedf1');panel=Image.new('RGBA',(306,263),'#aebdcc');bg=ImageDraw.Draw(panel);bg.rectangle((0,232,305,262),fill='#788a9a');bg.line((0,232,305,232),fill='#536a7b');part=Image.frombytes('RGBA',(w,h),src[t*size:(t+1)*size]);part=part.resize((w*2,h*2),Image.Resampling.NEAREST);panel.alpha_composite(part,(153-w,232-140*2));im.paste(panel.convert('RGB'),(X,77));
  F=m['frames'][t];msg=f"Changed native pixels: {F['changed']}"+(f"  ·  hem lift {F['secondary']['skirt']['maxLift']:.1f} rig px" if F.get('secondary') else '');d.text((14,342),msg,font=small,fill='#c4d0dc');frames.append(im)
 for name,slow in [('Normal',False),('Slow',True)]:
  durations=[(10 if t%3==0 else 20)*(4 if slow else 1) for t in range(n)];durations[-1]+=350 if f.stem!='arm-orbit' else 0
  frames[0].save(out/(f.stem+'_'+name+'.gif'),save_all=True,append_images=frames[1:],duration=durations,loop=0,disposal=2,optimize=True)
 indices=sorted(set([0,*[i for i in range(n) if m['frames'][i]['changed']>0][::max(1,n//6)],n-1]))[:8];sheet=Image.new('RGB',(640,360*len(indices)),'#202d3b');
 for i,t in enumerate(indices):sheet.paste(frames[t],(0,i*360))
 sheet.save(out/(f.stem+'_Contact.png'))
