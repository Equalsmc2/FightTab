from PIL import Image,ImageDraw,ImageFont
import json,sys,os
from pathlib import Path
out=Path(sys.argv[3]);out.mkdir(exist_ok=True,parents=True)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13);bold=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
def read(root):
 m=json.load(open(root+'/flow.json'));raw=open(root+'/flow.raw','rb').read();w,h=m['w'],m['h'];frames={};size=w*h*4
 for i,r in enumerate(m['rows']):frames[r['id'],r['uniform'],r['t']]=(Image.frombytes('RGBA',(w,h),raw[i*size:(i+1)*size]),r)
 return m,frames
m,a=read(sys.argv[1]);n,b=read(sys.argv[2]);crop=(45,30,165,156)
def cel(im,r,scale=2,boxes=False):
 bg=Image.new('RGBA',im.size,'#53677b');bg.alpha_composite(im);d=ImageDraw.Draw(bg);d.line((0,m['oy']+2,m['w'],m['oy']+2),fill='#8595a6');
 if boxes:
  for h in r['boxes']:d.rectangle((m['ox']+h['x0']/m['px'],m['oy']+h['y0']/m['px'],m['ox']+h['x1']/m['px'],m['oy']+h['y1']/m['px']),outline='#ff766f',width=1)
 return bg.crop(crop).resize(((crop[2]-crop[0])*scale,(crop[3]-crop[1])*scale),Image.Resampling.NEAREST).convert('RGB')
def pair(id,u=0):
 ticks=sorted(t for (i,k,t) in a if i==id and k==u);frames=[];dur=[]
 for t in ticks:
  ia,r=a[id,u,t];ib,q=b[id,u,t];im=Image.new('RGB',(504,316),'#152231');d=ImageDraw.Draw(im);d.text((12,8),r['name']+'   /   tick '+str(t),font=bold,fill='#f0e4c9');d.text((12,36),'Before · Attack Flow',font=small,fill='#bfcbd6');d.text((260,36),'After · Expressive Motion',font=small,fill='#bfcbd6');im.paste(cel(ia,r), (8,56));im.paste(cel(ib,q),(256,56));d.text((14,294),f"Yaw {r['yaw']:.0f}°",font=small,fill='white');d.text((260,294),f"Yaw {q['yaw']:.0f}°",font=small,fill='white');frames.append(im);dur.append(35)
 for _ in range(9):frames.append(frames[-1]);dur.append(35)
 frames[0].save(out/f'FightTab_{id}_Motion_Comparison.gif',save_all=True,append_images=frames[1:],duration=dur,loop=0,disposal=2,optimize=True)
for id in ['5L','5M','5H','8H','2H','jH','acH2','ajM2','liftPalm']:pair(id)
# Roundhouse all directional keys and samples, both original and revised.
id='5H';ticks=[0,4,8,11,12,15,19,23,27,31,35];cw=120;ch=126;canvas=Image.new('RGB',(cw*len(ticks)+92,2*(ch+24)+54),'#152231');d=ImageDraw.Draw(canvas);d.text((12,8),'Turning kick — expressive timing, same active timing',font=bold,fill='#f0e4c9')
for row,(data,label) in enumerate([(a,'Before'),(b,'After')]):
 y=45+row*(ch+24);d.text((8,y+55),label,font=font,fill='white')
 for i,t in enumerate(ticks):
  im,r=data[id,0,t];x=90+i*cw;canvas.paste(cel(im,r,1,True),(x,y));d.text((x+3,y+ch+2),f"{t}: {r['yaw']:.0f}°",font=small,fill='#d2dde7')
canvas.save(out/'FightTab_Roundhouse_Contact_Sheet.png')
