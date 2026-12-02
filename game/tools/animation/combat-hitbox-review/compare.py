import json,sys
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
root=Path(sys.argv[1]); m=json.load(open(root/'review.json'));raw=(root/'review.raw').read_bytes();w,h=m['w'],m['h'];sz=w*h*4
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def F(s,b=False):return ImageFont.truetype(bold if b else font,s)
rows={r['id']:(i,r) for i,r in enumerate(m['rows'])}
# Shared 136x142 crop anchored to the same origin in each frame, 2x enlargement.
# Pixel-art 1:1 before nearest-neighbor scaling.
left,top,right,bottom=36,16,200,159
CW,CH=right-left,bottom-top
scale=2

def tile(i,r,key,hurt=False):
 im=Image.frombytes('RGBA',(w,h),raw[i*sz:(i+1)*sz]);bg=Image.new('RGBA',(w,h),'#293747');d=ImageDraw.Draw(bg);d.line((0,m['oy'],w,m['oy']),fill='#5a6978',width=1);bg.alpha_composite(im)
 over=Image.new('RGBA',(w,h));od=ImageDraw.Draw(over)
 for b in r[key]:
  box=(m['ox']+b['x0']/m['px'],m['oy']+b['y0']/m['px'],m['ox']+b['x1']/m['px'],m['oy']+b['y1']/m['px']);col=(100,204,238) if hurt else (255,95,103);od.rectangle(box,outline=col+(255,),fill=col+(20 if hurt else 40,),width=1)
 bg.alpha_composite(over);return bg.crop((left,top,right,bottom)).resize((CW*scale,CH*scale),Image.Resampling.NEAREST).convert('RGB')
def sheet(ids,out,title,subtitle,hurt=False,cols=2):
 tw=CW*scale;th=CH*scale;cellw=tw*2+12;cellh=th+65;gap=20;margin=24;head=106
 im=Image.new('RGB',(margin*2+cols*cellw+(cols-1)*gap,head+((len(ids)+cols-1)//cols)*cellh+margin),'#111923');d=ImageDraw.Draw(im);d.text((margin,18),title,font=F(30,True),fill='#f0f2f5');d.text((margin,57),subtitle,font=F(17),fill='#bac5d2');d.text((margin,82),'Same native sprite, same simulation tick, same scale. Red = attack; blue = vulnerable region.',font=F(15),fill='#93a9bb')
 for k,id in enumerate(ids):
  i,r=rows[id];x=margin+k%cols*(cellw+gap);y=head+k//cols*cellh
  d.text((x,y),f"{id}   {r['name']}  ·  tick {r['tick']}",font=F(19,True),fill='#e7ebf0');d.text((x,y+27),'BEFORE 1.13.7',font=F(14),fill='#9faab6');d.text((x+tw+12,y+27),'AFTER 1.13.8',font=F(14,True),fill='#9fe1bf');im.paste(tile(i,r,'oldHurt' if hurt else 'old',hurt),(x,y+48));im.paste(tile(i,r,'hurt' if hurt else 'now',hurt),(x+tw+12,y+48));
 im.save(out)
base=str(Path(sys.argv[2]))+'/'
sheet(['5L','5M','8H','5H','2H','jM'],base+'FightTab_Hitboxes_Before_After.png','Combat hitboxes — before / after','Six representative attacks • actual active collision rectangles')
ids=list(rows)
for n,start in enumerate(range(0,len(ids),13),1):sheet(ids[start:start+13],base+f'FightTab_Hitboxes_All_{n}.png',f'All attacks — comparison {n}/3','Native contact pose • exact baked attack bounds')
sheet(['5L','5M','5H','2H','j8H','j2H'],base+'FightTab_Hurtboxes_Before_After.png','Articulated melee hurtboxes','Attacking states • original body rectangle versus joint-bound regions',True)
