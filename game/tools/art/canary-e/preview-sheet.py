from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
import sys
r=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True);F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def f(n,b=False):return ImageFont.truetype(B if b else F,n)
def frames(name):
 m=json.loads((r/(name+'.json')).read_text());w,h=m['w'],m['h'];raw=(r/(name+'.raw')).read_bytes();return [Image.frombytes('RGBA',(w,h),raw[i:i+w*h*4]) for i in range(0,len(raw),w*h*4)],m
ims,_=frames('poses'); c=Image.new('RGB',(620,880),'#202a37');d=ImageDraw.Draw(c);d.text((16,15),'Canary — E Motion',font=f(30,True),fill='#ffe1a3');d.text((16,52),'Playable candidate • original rig',font=f(17),fill='#d1dce7')
for team,title in enumerate(['Northfield','Suncrest']):
 y=94+team*386;d.text((16,y),title,font=f(21,True),fill='white')
 for v,name in enumerate(['Front','3/4','Profile','Rear']):
  x=12+v*151;d.rounded_rectangle((x,y+31,x+145,y+370),9,fill='#778b9a');d.text((x+72,y+44),name,font=f(14,True),fill='#182332',anchor='mt');im=ims[team*4+v]; im=im.crop(im.getbbox());im=im.resize((im.width*2,im.height*2),Image.Resampling.NEAREST);c.paste(im,(x+72-im.width//2,y+202-im.height//2),im)
c.save(out/'Canary_E_Motion_Candidate_Phone.png')
# Motion sheet of actual compiled animation and both solver samples, no generated motion.
c=Image.new('RGB',(620,730),'#202a37');d=ImageDraw.Draw(c);d.text((16,15),'Original motion, new artwork',font=f(25,True),fill='#ffe1a3');d.text((16,49),'Live hair and cloth simulation',font=f(17),fill='#d1dce7')
for row,(name,label) in enumerate([('run','Run'),('slide-runtime','Slide'),('kick','Heavy kick'),('throw','Throw')]):
 images,m=frames(name);y=90+row*158;d.text((16,y),label,font=f(17,True),fill='white')
 for j,k in enumerate([0,len(images)//4,len(images)//2,3*len(images)//4]):
  x=12+j*151;d.rectangle((x,y+25,x+145,y+145),fill='#778b9a');im=images[k].crop((34,22,174,142));c.paste(im,(x+2,y+25),im)
 if name=='run':
  seq=[]
  for im in images:
   p=Image.new('RGB',(280,245),'#778b9a');im=im.crop((35,20,173,142)).resize((276,244),Image.Resampling.NEAREST);p.paste(im,(2,0),im);seq.append(p)
  seq[0].save(out/'Canary_E_Motion_Run.gif',save_all=True,append_images=seq[1:],duration=33,loop=0,disposal=2)
c.save(out/'Canary_E_Motion_Actions.png')
