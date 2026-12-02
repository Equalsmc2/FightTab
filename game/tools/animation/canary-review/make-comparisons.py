from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
import sys
before=Path(sys.argv[1]);after=Path(sys.argv[2]);out=Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12);title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
manifest=json.loads((after/'manifest.json').read_text());data={x['id']:x for x in manifest}
def frames(base,id,u=0):
 m=json.loads((base/(id+'.json')).read_text()); w,h=m['w'],m['h']; raw=(base/(id+f'-{u}.raw')).read_bytes();return [Image.frombytes('RGBA',(w,h),raw[i*w*h*4:(i+1)*w*h*4]) for i in range(m['n'])],m
def tile(im,z=2):
 w,h=im.size; b=Image.new('RGBA',(w,h),'#607488');d=ImageDraw.Draw(b);d.line((0,70,w,70),fill='#384c5b');b.alpha_composite(im);return b.convert('RGB').resize((w*z,h*z),Image.Resampling.NEAREST)
for start in range(0,len(manifest),8):
 subset=manifest[start:start+8];w=8*104+130;h=len(subset)*115+48;sheet=Image.new('RGB',(w,h),'#1c2630');d=ImageDraw.Draw(sheet);d.text((10,8),'CANARY — authored pose review / before → after',font=title,fill='#f5e5be')
 for i,c in enumerate(subset):
  id=c['id'];b,m=frames(before,id);a,_=frames(after,id);y=43+i*115;d.text((5,y+10),id+' '+c['name'][:16],font=small,fill='#e5edf2');
  for j,t in enumerate(m['ticks']):
   for k,f in enumerate([b[t],a[t]]):
    x=130+j*208+k*104;sheet.paste(tile(f,1),(x,y));d.text((x+3,y+94),f'{t:02d} {"old" if k==0 else "new"}',font=small,fill='#efe5ce')
 sheet.save(out/f'review-{start//8+1:02}.png')
# Compare selected animation families with frames at normal 60 Hz, doubled into 30fps.
for name,ids in [('Combat',['5L','5M','5H','8H','2M','j8H','flightMeteor']),('Movement',['idle','run','jump','dash','slide']),('Abilities',['stopwind','stopcast','led','toss','counter','lasso']),('Interactions',['grab','throw-light','throw-heavy','throw-ally','throw-flag','gstun','hit','getup'])]:
 gifs=[]
 for id in ids:
  b,m=frames(before,id);a,_=frames(after,id)
  for t in list(range(0,len(a),2))+[len(a)-1]*5:
   im=Image.new('RGB',(2*104*3,92*3+60),'#18232f');d=ImageDraw.Draw(im);d.text((10,7),f'{m["name"]}   /   tick {t}',font=font,fill='#f8e4ad');d.text((10,32),'BEFORE',font=small,fill='#dbe5ee');d.text((324,32),'AFTER',font=small,fill='#dbe5ee');im.paste(tile(b[t],3),(0,52));im.paste(tile(a[t],3),(312,52));gifs.append(im)
 gifs[0].save(out/f'Canary_{name}_Before_After.gif',save_all=True,append_images=gifs[1:],duration=33,loop=0,disposal=2,optimize=True)
