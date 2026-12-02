"""Build a GIF of the controlled actual simulation fixture (not a mock animation)."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import sys,json
p=[Path(x) for x in sys.argv[1:3]];out=Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
ms=[json.loads(Path(str(x)+'.json').read_text()) for x in p];rs=[Path(str(x)+'.raw').read_bytes() for x in p];w,h=ms[0]['w'],ms[0]['h'];size=w*h*4;n=len(ms[0]['frames'])
imgs=[[Image.frombytes('RGBA',(w,h),b[i*size:(i+1)*size]) for i in range(n)] for b in rs];bounds=[im.getbbox() for group in imgs for im in group if im.getbbox()];x0=max(0,min(a[0] for a in bounds)-3);y0=max(0,min(a[1] for a in bounds)-3);x1=min(w,max(a[2] for a in bounds)+3);y1=min(h,max(a[3] for a in bounds)+3);scale=max(1,min(5,300//(x1-x0),225//(y1-y0)))
font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n);frames=[]
for t in range(n):
 im=Image.new('RGB',(720,400),'#1b2632');d=ImageDraw.Draw(im);d.text((15,10),'High-speed slide continuity',font=font(19),fill='#f4d5a8');d.text((15,38),f'Flat-floor isolated fixture • elapsed tick {t} • down held until tick 100',font=font(12),fill='#d2dce6');
 for i in range(2):
  x=12+i*354;f=ms[i]['frames'][t];d.text((x,65),['BEFORE / v1.15.0','AFTER / v1.15.1'][i],font=font(15),fill='#e9e9ed');panel=Image.new('RGBA',(342,250),'#aebdcc');ImageDraw.Draw(panel).rectangle((0,242,341,249),fill='#8193a4');part=imgs[i][t].crop((x0,y0,x1,y1)).resize(((x1-x0)*scale,(y1-y0)*scale),Image.Resampling.NEAREST);panel.alpha_composite(part,((342-part.width)//2,242-part.height));im.paste(panel.convert('RGB'),(x,90));d.text((x,350),f"{f['state']} | state frame {f['sf']} | speed {f['vx']:.2f}",font=font(13),fill='#f2dcae')
 d.rectangle((15,382,705,385),fill='#405365');d.rectangle((15,382,15+int(690*t/(n-1)),385),fill='#d5b179');frames.append(im)
for label,mul in [('Normal',1),('Slow',4)]:
 delay=[(10 if t%3==0 else 20)*mul for t in range(n)];delay[-1]+=500;frames[0].save(out/f'slide_{label}.gif',save_all=True,append_images=frames[1:],duration=delay,loop=0,disposal=2,optimize=True)
frames[48].save(out/'slide_tick48.png')
