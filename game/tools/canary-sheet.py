# Turns tools/canary-sheets.cjs output into a labelled PNG sheet.
import sys,json
from PIL import Image,ImageDraw
raw=open(sys.argv[1],'rb').read();m=json.load(open(sys.argv[1]+'.json'))
w,h,n=m['w'],m['h'],m['n'];Z=int(sys.argv[3]) if len(sys.argv)>3 else 4
cols=min(n,int(sys.argv[4]) if len(sys.argv)>4 else 8);rows=(n+cols-1)//cols
crop=(14,10,w-14,h-14) ;cw,ch=crop[2]-crop[0],crop[3]-crop[1]
sheet=Image.new('RGB',(cw*cols*Z,(ch+4)*rows*Z),'#6d7f99')
d=ImageDraw.Draw(sheet)
for i in range(n):
  im=Image.frombytes('RGBA',(w,h),raw[i*w*h*4:(i+1)*w*h*4]).crop(crop)
  bg=Image.new('RGBA',im.size,(109,127,153,255));
  floor=m['oy']-crop[1]
  for x in range(cw): bg.putpixel((x,floor),(70,70,90,255))
  bg.alpha_composite(im)
  x=(i%cols)*cw*Z;y=(i//cols)*(ch+4)*Z
  sheet.paste(bg.resize((cw*Z,ch*Z),Image.NEAREST),(x,y))
  d.text((x+4,y+ch*Z+2),m['names'][i],fill='white')
sheet.save(sys.argv[2])
