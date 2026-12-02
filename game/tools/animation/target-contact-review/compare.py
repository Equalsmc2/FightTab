from PIL import Image,ImageDraw,ImageFont
import json,sys
from pathlib import Path
F=lambda n,b=False:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
def load(p):
 p=Path(p);m=json.loads((p/'review.json').read_text());raw=(p/'review.raw').read_bytes();return m,raw,{r['id']:i for i,r in enumerate(m['rows'])}
old,new=map(load,sys.argv[1:3])
ids=['5M','8H','acH2','ajM2','liftPalm']; cw,ch=152,132; scale=3; tw,th=cw*scale,ch*scale; left,top=48,30
im=Image.new('RGB',(2*tw+80,100+len(ids)*(th+60)+24),'#151e2a');d=ImageDraw.Draw(im);d.text((24,14),'Contact fitting — five targeted attacks',font=F(27,True),fill='white');d.text((24,52),'Actual native sprites and baked collision rectangles at first active tick.',font=F(16),fill='#c5d4e5')
for n,id in enumerate(ids):
 y=100+n*(th+60);r=new[0]['rows'][new[2][id]];d.text((24,y),f'{id}  {r["name"]}  ·  tick {r["tick"]}',font=F(21,True),fill='white')
 for k,(m,raw,index) in enumerate([old,new]):
  i=index[id];r=m['rows'][i];w,h=m['w'],m['h'];size=w*h*4;tile=Image.frombytes('RGBA',(w,h),raw[i*size:(i+1)*size]);bg=Image.new('RGBA',(w,h),'#344557');dr=ImageDraw.Draw(bg);dr.line((0,m['oy'],w,m['oy']),fill='#8493a3');bg.alpha_composite(tile);over=Image.new('RGBA',(w,h));od=ImageDraw.Draw(over)
  for b in r['now']:
   rect=[m['ox']+b['x0']/m['px'],m['oy']+b['y0']/m['px'],m['ox']+b['x1']/m['px'],m['oy']+b['y1']/m['px']];od.rectangle(rect,outline='#ff666f',fill=(255,70,82,35),width=1)
  bg.alpha_composite(over);x=24+k*(tw+32);d.text((x,y+30),['BEFORE · 1.13.8','AFTER · 1.13.9'][k],font=F(15,True),fill=['#c5d4e5','#9ae9c0'][k]);im.paste(bg.crop((left,top,left+cw,top+ch)).resize((tw,th),Image.Resampling.NEAREST).convert('RGB'),(x,y+52))
im.save(sys.argv[3])
