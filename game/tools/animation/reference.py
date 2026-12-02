"""Analyze timing, alpha silhouette and frame changes. No semantic pose inference or image generation."""
import sys, json, base64, io, argparse, math
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageStat
Image.MAX_IMAGE_PIXELS=8_000_000

def analyze(data,cols=1,rows=1,ms=100):
 if type(cols)!=int or type(rows)!=int or not (1<=cols<=32 and 1<=rows<=32 and cols*rows<=120) or type(ms)!=int or not 10<=ms<=2000: raise ValueError('invalid grid or frame duration')
 im=Image.open(io.BytesIO(data)); frames=[]; durations=[]
 n=getattr(im,'n_frames',1)
 if n>120 or im.width*im.height*n>30_000_000: raise ValueError('max 120 frames; trim reference first')
 if n>1:
  if cols!=1 or rows!=1: raise ValueError('grid is only for static sheets')
  for i in range(n):
   im.seek(i);frames.append(im.convert('RGBA'));durations.append(max(10,int(im.info.get('duration',ms))))
 else:
  if im.width%cols or im.height%rows: raise ValueError('grid cells must be equal size')
  w,h=im.width//cols,im.height//rows
  for i in range(cols*rows):frames.append(im.crop((i%cols*w,i//cols*h,(i%cols+1)*w,(i//cols+1)*h)).convert('RGBA'));durations.append(ms)
 if sum(f.width*f.height for f in frames)>30_000_000: raise ValueError('decoded reference too large')
 stats=[];elapsed=0;last=None
 for i,(f,dt) in enumerate(zip(frames,durations)):
  a=f.getchannel('A'); transparent=a.getextrema()[0]<255; box=a.point(lambda v:255 if v>=32 else 0).getbbox() if transparent else None
  rgb=Image.new('RGB',f.size,'#84919d');rgb.paste(f,mask=a);rgb.thumbnail((128,128));diff=0 if last is None else sum(ImageStat.Stat(ImageChops.difference(rgb,last)).mean)/(3*255);last=rgb
  stats.append({'index':i,'timeMs':elapsed,'durationMs':dt,'alphaBounds':box,'change':round(diff,4),'centroidEstimate':[(box[0]+box[2])/2,(box[1]+box[3])/2] if box else None});elapsed+=dt
 picks=sorted(set([0,len(frames)-1]+[s['index'] for s in sorted(stats[1:],key=lambda x:x['change'],reverse=True)[:6]]));cols2=min(4,len(picks));sheet=Image.new('RGB',(cols2*176,math.ceil(len(picks)/cols2)*150),'#202c36');d=ImageDraw.Draw(sheet)
 for j,i in enumerate(picks):
  f=frames[i].copy();f.thumbnail((164,116),Image.Resampling.NEAREST);x=j%cols2*176;y=j//cols2*150;sheet.paste(f,(x+(176-f.width)//2,y+4),f);d.text((x+6,y+123),f"#{i:02d} | {stats[i]['timeMs']}ms | {durations[i]}ms",fill='#ffffff')
 out=io.BytesIO();sheet.save(out,format='PNG');return {'frames':stats,'durationMs':elapsed,'selected':picks,'note':'Change measures visual pixel differences, not semantic pose/motion. Alpha bounds available for transparent frames only.','pngBase64':base64.b64encode(out.getvalue()).decode()}
if __name__=='__main__':
 try:
  if '--json' in sys.argv:
   q=json.load(sys.stdin);print(json.dumps(analyze(base64.b64decode(q['imageBase64'],validate=True),q.get('columns',1),q.get('rows',1),q.get('frameMs',100))))
  else:
   p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('out');p.add_argument('--columns',type=int,default=1);p.add_argument('--rows',type=int,default=1);p.add_argument('--frame-ms',type=int,default=100);a=p.parse_args();q=analyze(Path(a.source).read_bytes(),a.columns,a.rows,a.frame_ms);Path(a.out+'.png').write_bytes(base64.b64decode(q.pop('pngBase64')));Path(a.out+'.json').write_text(json.dumps(q,indent=2))
 except Exception as e:print(str(e),file=sys.stderr);sys.exit(1)
