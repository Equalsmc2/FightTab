from pathlib import Path
from PIL import Image,ImageDraw,ImageColor
import numpy as np,json
from scipy.ndimage import map_coordinates
ROOT=Path(__file__).parent
src=Image.open(ROOT/'source.png').convert('RGB').resize((1101,1376),Image.Resampling.LANCZOS)
arr=np.asarray(src,dtype=np.float32)
# Source-matched color classification, no anti-aliased output. The output uses
# rig material indices so existing team palettes still work.
HEAD={'K':'#27212b','a':'#8a4b35','b':'#bc7543','h':'#d99143','H':'#f2b75a','Y':'#ffcf76','L':'#ffecaa','S':'#ffdbaf','s':'#eea98b','t':'#b86e60','B':'#212331','E':'#2872a9','P':'#66b7df','Q':'#fff8e9','m':'#bf6555'}
CLOTH={'k':'#211e2c','D':'#1e2946','T':'#2c4376','L':'#516994','w':'#a59da9','W':'#e0d9cb','Q':'#fff3db','d':'#77738a','c':'#d9af61','V':'#c24345','v':'#7c313b','F':'#dec29b','f':'#b89b78','S':'#ffdbaf','s':'#eba28a','t':'#b86e60','a':'#8a4b35','b':'#bc7543','Z':'#373546','z':'#252432','J':'#565367'}
HAIR={k:HEAD[k] for k in 'Kab hHYL'.replace(' ','')}
BOW={k:CLOTH[k] for k in 'kDTLc'}
# Use PIL Lab values for nearest swatch classification. A fixed authored output
# palette prevents noisy interpolated colors, even in motion.
def rgb(p): return np.array([ImageColor.getrgb(v) for v in p.values()],np.uint8)
def lab(a):
 shape=a.shape
 return np.array(Image.fromarray(a.reshape(-1,1,3).astype(np.uint8),'RGB').convert('LAB'),dtype=np.float32).reshape(shape)
def make(poly, coords, palette, threshold=.48):
 m=Image.new('L',src.size);ImageDraw.Draw(m).polygon(poly,fill=255)
 x,y=coords; sh=x.shape; mask=map_coordinates(np.asarray(m,dtype=float),[y,x],order=0,mode='constant')>127
 colors=np.stack([map_coordinates(arr[:,:,i],[y,x],order=1,mode='nearest') for i in range(3)],axis=-1).clip(0,255).astype(np.uint8)
 # The dark sheet background only occurs around the cut silhouette. Remove it
 # by the polygon, not by keying dark pixels (which would remove the uniform).
 labs=lab(colors); pl=lab(rgb(palette)); dist=((labs[...,None,:]-pl)**2).sum(-1); ids=dist.argmin(-1)
 n,h,w=sh; votes=np.stack([((ids==i)&mask).sum(0) for i in range(len(palette))],-1); inds=votes.argmax(-1); cover=mask.mean(0)>=threshold
 out=np.full((h,w),'.',dtype='<U1'); out[cover]=np.array(list(palette))[inds[cover]]
 return out
# sample grid at 4x4 coverage per texel
OFF=[(i+.5)/4-.5 for i in range(4)]; OFF=[(x,y) for x in OFF for y in OFF]
def rect(poly,box,size,palette):
 x0,y0,x1,y1=box; w,h=size; yy,xx=np.mgrid[:h,:w];
 X=np.stack([x0+(xx+.5+a)*(x1-x0)/w for a,b in OFF]);Y=np.stack([y0+(yy+.5+b)*(y1-y0)/h for a,b in OFF]); return make(poly,(X,Y),palette)
def head(poly,anchor):
 w,h=40,36;yy,xx=np.mgrid[:h,:w];scale=.31
 X=np.stack([anchor[0]+(xx-16+.5+a)/scale for a,b in OFF]);Y=np.stack([anchor[1]+(yy-31+.5+b)/scale for a,b in OFF]);return make(poly,(X,Y),HEAD)
def joint(poly,start,end,size,first,last,span,palette):
 w,h=size;yy,xx=np.mgrid[:h,:w]; x0,y0=start;dx,dy=end[0]-x0,end[1]-y0;length=np.hypot(dx,dy); nx=dy/length;ny=-dx/length
 X=np.stack([x0+dx*(yy+.5+b-first)/(last-first)+nx*(xx+.5+a-w/2)*span/w for a,b in OFF]);Y=np.stack([y0+dy*(yy+.5+b-first)/(last-first)+ny*(xx+.5+a-w/2)*span/w for a,b in OFF]); return make(poly,(X,Y),palette)
def rows(a):return [''.join(r) for r in a]
# The face polygons isolate scalp, fringe, cheek and neck. The independent
# physics-driven tails and ribbon layer are intentionally excluded.
views={
'front': ([(187,399),(191,383),(202,369),(215,364),(225,364),(228,356),(235,360),(237,367),(251,369),(264,379),(272,397),(272,413),(268,424),(266,440),(260,452),(257,438),(249,444),(241,450),(239,455),(218,455),(218,448),(209,444),(201,434),(198,447),(192,442),(192,425),(182,419),(182,410)],(228,454)),
'quarter': ([(440,395),(445,379),(462,367),(476,363),(488,364),(490,354),(497,358),(501,365),(514,370),(524,378),(535,390),(539,405),(544,413),(538,416),(536,431),(530,436),(526,428),(523,442),(516,452),(512,443),(505,446),(501,454),(478,455),(478,447),(469,443),(461,435),(457,442),(448,436),(446,427),(438,420),(438,410)],(489,454)),
'profile': ([(676,382),(689,367),(704,362),(718,362),(726,354),(732,360),(735,365),(748,374),(756,385),(758,401),(755,412),(748,419),(744,426),(749,432),(744,437),(740,446),(729,449),(719,446),(715,455),(696,452),(697,444),(686,435),(677,432),(674,416),(672,399)],(707,454)),
'rear': ([(890,388),(899,375),(913,365),(929,362),(940,362),(954,366),(965,375),(975,389),(977,409),(973,423),(964,432),(951,442),(943,442),(940,451),(920,451),(920,445),(908,439),(898,432),(891,424),(888,411)],(931,451))}
heads={}
for v,(p,a) in views.items():
 grid=head(p,a)
 # Retain the generated contours, but strip blue fringe pixels and isolated
 # highlight noise. The source has blue ribbons overlapping the hair crop.
 for y in range(grid.shape[0]):
  for x in range(grid.shape[1]):
   c=grid[y,x]
   if c in 'EP' and (y<17 or v=='rear'):
    grid[y,x]='H' if c=='E' else 'Y'
 old=grid.copy()
 for y in range(1,grid.shape[0]-1):
  for x in range(1,grid.shape[1]-1):
   c=old[y,x]; ns=[old[y-1,x],old[y+1,x],old[y,x-1],old[y,x+1]]
   if c in 'hHYL' and c not in ns and all(n in 'hHYL' for n in ns):
    grid[y,x]=max(set(ns),key=lambda n:(ns.count(n),n))
 heads[v]=rows(grid)
# Each cut is marked in normalized source coordinates, editable as a separate
# asset. Joint-aligned samples are mapped back into the existing fabric renderer.
parts={}
parts['varsity']=rows(joint([(219,451),(238,451),(252,459),(261,469),(258,487),(252,507),(260,524),(248,529),(239,525),(214,525),(203,529),(197,525),(202,506),(199,483),(197,466),(208,457)],(228,455),(228,525),(22,21),1,19,75,CLOTH))
parts['backJacket']=rows(joint([(923,448),(946,448),(957,456),(965,470),(963,487),(958,508),(965,522),(950,529),(917,529),(901,523),(905,505),(899,483),(899,469),(909,457)],(933,454),(933,526),(22,21),1,19,78,CLOTH))
# Use one sleeve with the seam positioned over the real elbow; skin stays
# separate from the uniform and far-side team tint is still applied by the rig.
parts['sleeve']=rows(joint([(203,458),(215,461),(211,478),(202,495),(198,504),(180,502),(183,488),(190,473),(194,463)],(202,467),(192,495),(11,15),3,12,29,CLOTH))
parts['fore']=rows(joint([(180,489),(199,495),(195,510),(192,524),(175,523),(175,514),(177,502)],(192,495),(183,523),(11,13),1,12,27,CLOTH))
parts['fist']=rows(rect([(174,523),(190,526),(195,534),(191,542),(181,548),(173,542),(171,532)],(169,522,196,550),(8,8),{k:CLOTH[k] for k in 'kastS'}))
parts['skirt']=rows(joint([(208,520),(251,520),(260,531),(269,545),(259,552),(244,554),(230,553),(216,554),(200,552),(188,545),(197,531)],(228,523),(228,550),(25,15),1,13,85,{k:CLOTH[k] for k in 'kDTL'}))
parts['thigh']=rows(joint([(201,551),(225,552),(222,568),(215,585),(211,600),(191,600),(190,595),(194,581),(198,568)],(211,550),(201,596),(11,20),2,17,36,{k:CLOTH[k] for k in 'kastS'}))
parts['shin']=rows(joint([(191,592),(212,595),(214,604),(210,615),(209,628),(211,639),(204,646),(181,643),(174,636),(181,621),(183,607),(187,599)],(201,594),(194,642),(13,20),2,18,45,{k:CLOTH[k] for k in 'kastSwWQd'}))
parts['highTop']=rows(rect([(682,639),(705,639),(715,645),(725,648),(742,648),(751,654),(752,669),(744,675),(682,675),(679,667)],(677,636,754,677),(15,10),{k:CLOTH[k] for k in 'kZzJcWd'}))
# The hair lock source has an S curve. Re-center each sampled row on the
# existing physics rail rather than baking a second curve into it.
# Precisely isolate the golden lock from the approved source. Ignore background,
# ribbon and outline RGB while estimating cross-section; rebuild the ink edge.
lockpoly=[(160,409),(179,415),(185,426),(184,438),(178,450),(167,457),(154,463),(153,474),(155,482),(163,489),(170,489),(176,484),(174,495),(166,504),(156,507),(147,505),(143,500),(151,501),(154,496),(147,489),(140,483),(136,473),(137,464),(143,454),(154,446),(159,437),(159,425)]
m=Image.new('L',src.size);ImageDraw.Draw(m).polygon(lockpoly,fill=255)
r,g,b=arr[:,:,0],arr[:,:,1],arr[:,:,2]; warm=(r>120)&(r>g+10)&(g>b+14)&(np.array(m)>0)
# A shared logical cross-section with a smooth taper; avoid internal dark holes.
# Sample shade distribution from the actual lock, then place large continuous clusters.
lock=np.full((36,18),'.',dtype='<U1')
widths=[5,6,7,8,9,10,11,12,12,12,12,11,11,10,10,10,10,10,10,10,9,9,9,8,8,7,7,7,6,6,5,5,4,3,2,1]
for y,w in enumerate(widths):
 sy=int(412+y/35*93); span=arr[max(0,sy-1):sy+2,130:190][warm[max(0,sy-1):sy+2,130:190]]
 # The taper and left-facing highlight follow the curved source rather than
 # letting the triangulated physics warp amplify every dark source pixel.
 x=8-w//2; lock[y,x:x+w]='H'
 if w>=4:
  lock[y,x]='a';lock[y,x+w-1]='a';lock[y,x+w-2]='h'
  if w>=6:lock[y,x+1:x+max(2,w//2)]='Y'
  if w>=10 and 3<=y<=22:lock[y,x+2]='L'
 elif w>=2:lock[y,x]='a';lock[y,x+w-1]='H'
 else: lock[y,x]='a'
parts['lock']=rows(lock)
# Separate navy ribbon, anchored to the existing tail socket. Reduced palette
# and fixed clusters are easier to read than the photographed source pixels.
parts['ribbon']=['.kk...kk..','kTTk.kTLk.','kLTkkTLTk.','.kTTTTTk..','..kDTk....','..kTDkk...','.kTDkTk...','.kDk.kDk..','..k...k...']
# Keep the visual guide separate. Existing open-palm plate stays until a
# matching source is made; expressions initially use the neutral source.
data={'heads':heads,'parts':parts,'source':'E-inspired generated turnaround; polygon-isolated, palette-indexed, no upscaling','headPivot':[16,31]}
(ROOT/'assets.json').write_text(json.dumps(data,indent=2))
# Independent editable PNGs plus JSON indexed source.
out=ROOT/'sprites';out.mkdir(exist_ok=True)
for name,r in {**heads,**parts}.items():
 palette={**HEAD,**CLOTH} if name not in heads else HEAD
 if name=='lock':palette=HAIR
 im=Image.new('RGBA',(len(r[0]),len(r)));im.putdata([ImageColor.getrgb(palette.get(c,'#000000'))+(255,) if c!='.' else (0,0,0,0) for row in r for c in row]);im.save(out/f'{name}.png')
