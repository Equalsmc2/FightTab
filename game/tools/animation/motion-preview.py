"""Compose actual FightTab RGBA rig frames with root movement, ground and optional thrown ball."""
import argparse,json,math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
p=argparse.ArgumentParser();p.add_argument('basename');p.add_argument('--scale',type=int,default=4);a=p.parse_args();b=Path(a.basename);m=json.loads(Path(str(b)+'.json').read_text());raw=Path(str(b)+'.raw').read_bytes();w,h,n=m['w'],m['h'],m['n'];z=a.scale;assert len(raw)==w*h*n*4
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13) if Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf').exists() else ImageFont.load_default()
# Camera tracks root but ground tiles are fixed in world coordinates. No invented game assets.
W,H=152,76;ox,oy=57,62

def frame(t,cycle=0):
 f=m['frames'][t];rx,ry=f['root'];rx+=cycle*m['rootVelocity'][0]*n;ry+=cycle*m['rootVelocity'][1]*n
 camera=rx-ox if m['loop'] or 'slide' in m['name'].lower() else -ox
 bg=Image.new('RGBA',(W,H),'#b5c3cf');d=ImageDraw.Draw(bg)
 d.rectangle((0,0,W,oy-1),fill='#bac9d4');d.rectangle((0,oy,W,H),fill='#6b7885');d.line((0,oy,W,oy),fill='#415364')
 for x in range(math.floor(camera/16)*16,math.ceil((camera+W)/16)*16,16):
  xx=round(x-camera);d.line((xx,oy+1,xx+5,oy+9),fill='#92a0a9')
 im=Image.frombytes('RGBA',(w,h),raw[t*w*h*4:(t+1)*w*h*4]);bg.alpha_composite(im,(round(rx-camera-m['ox']),round(oy-ry-m['oy'])))
 prop=f['prop'];held=f.get('held');
 if prop or held:
  x,y=(prop['x'],prop['y']) if prop else held;xx=round(x-camera);yy=round(oy-y);d=ImageDraw.Draw(bg);d.ellipse((xx-3,yy-3,xx+3,yy+3),fill='#cf783b',outline='#713f2e');d.line((xx-2,yy+1,xx+2,yy-1),fill='#713f2e')
 if 'slide' in m['name'].lower() and 7<=t<27:
  # Studio contact indicator, not an authored runtime effect.
  d=ImageDraw.Draw(bg)
  for i in range(3):
   x=round(rx-camera-5-i*5-(t%4));y=oy-2-i%2;d.line((x,y,x-3,y),fill='#e7d6ae')
 return bg.convert('RGB').resize((W*z,H*z),Image.Resampling.NEAREST)
frames=[frame(t,k) for k in range(2 if m['loop'] else 1) for t in range(n)];
if not m['loop']:frames += [frames[-1]]*15
frames[0].save(str(b)+'.gif',save_all=True,append_images=frames[1:],duration=[10 if i%3==0 else 20 for i in range(len(frames))],loop=0,disposal=2)
keys=m['keys'] if 'keys' in m else list(range(0,n,4));keys=keys if len(keys)<=12 else keys[::2];cols=4;rows=math.ceil(len(keys)/cols);sw,sh=W*2,H*2;sheet=Image.new('RGB',(cols*sw,rows*(sh+22)+32),'#26323b');d=ImageDraw.Draw(sheet);d.text((10,8),m['name']+'  /  actual character renderer',font=font,fill='#f4e8d2')
for i,t in enumerate(keys):
 x=i%cols*sw;y=32+i//cols*(sh+22);sheet.paste(frame(t).resize((sw,sh),Image.Resampling.NEAREST),(x,y));d.text((x+7,y+sh+3),f'KEY {t:02d}  •  {t/60:.2f}s',font=font,fill='#f4e8d2')
sheet.save(str(b)+'-sheet.png')
