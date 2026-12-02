"""Make a nearest-neighbor GIF from actual VFX API RGBA output (Pillow required)."""
import argparse,json
from pathlib import Path
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('basename');p.add_argument('--scale',type=int,default=3);a=p.parse_args();b=Path(a.basename);m=json.loads(Path(str(b)+'.json').read_text());raw=Path(str(b)+'.raw').read_bytes();w,h,n=m['w'],m['h'],m['n'];assert len(raw)==w*h*n*4
frames=[Image.frombytes('RGBA',(w,h),raw[t*w*h*4:(t+1)*w*h*4]).convert('RGB').resize((w*a.scale,h*a.scale),Image.Resampling.NEAREST) for t in range(n)]
frames[0].save(str(b)+'.gif',save_all=True,append_images=frames[1:]+[frames[-1]]*18,duration=[10 if i%3==0 else 20 for i in range(n+18)],loop=0,disposal=2)
