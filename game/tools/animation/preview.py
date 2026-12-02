"""Turn studio.cjs render output into a real rig GIF and labelled contact sheet. Requires Pillow."""
import argparse,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
p=argparse.ArgumentParser();p.add_argument('basename');p.add_argument('--scale',type=int,default=4);p.add_argument('--step',type=int,default=2);a=p.parse_args();b=Path(a.basename);m=json.loads(Path(str(b)+'.json').read_text());raw=Path(str(b)+'.raw').read_bytes();w,h,n=m['w'],m['h'],m['n'];z=a.scale;assert len(raw)==w*h*n*4 and 1<=z<=8 and a.step>=1
# Full canvas kept to reveal clipping. Neutral studio ground and fixed origin.
def frame(t):
 im=Image.frombytes('RGBA',(w,h),raw[t*w*h*4:(t+1)*w*h*4]);bg=Image.new('RGBA',(w,h),'#8395a6');d=ImageDraw.Draw(bg);d.line((0,m['oy'],w,m['oy']),fill='#536676');d.line((m['ox'],m['oy']-2,m['ox'],m['oy']+2),fill='#ece3cc');bg.alpha_composite(im);return bg.convert('RGB').resize((w*z,h*z),Image.Resampling.NEAREST)
frames=[frame(t) for t in range(0,n,a.step)];frames[0].save(str(b)+'.gif',save_all=True,append_images=frames[1:],duration=round(1000*a.step/m['rate']),loop=0,disposal=2)
keys=m['keys'];cols=min(4,len(keys));rows=(len(keys)+cols-1)//cols;cw,ch=w*z,h*z;sheet=Image.new('RGB',(cols*cw,rows*(ch+24)+30),'#20262d');d=ImageDraw.Draw(sheet);d.text((10,8),m['name']+'  /  actual game rasterizer',fill='#f5e5bd');
for i,t in enumerate(keys):
 x=i%cols*cw;y=30+i//cols*(ch+24);sheet.paste(frame(t),(x,y));d.text((x+6,y+ch+5),f'Tick {t:02d}  |  {t/60:.2f}s',fill='#eee8dc')
sheet.save(str(b)+'-sheet.png')
