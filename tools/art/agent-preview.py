"""Lossless actual-room and asset captures, no web server or game edits needed."""
import argparse, json, os, shutil, sys, base64, io
from pathlib import Path
try:
    from playwright.sync_api import sync_playwright
    from PIL import Image, ImageChops
except ImportError:
    sys.exit('Preview requires Python packages playwright and Pillow; install then run python -m playwright install chromium')
ROOT=Path(__file__).resolve().parents[2]/'docs'
SCRIPTS=['util.js','campus.js','pixkit.js','art-studio-core.js','art-studio-assets.js','art-direction-core.js','room-art-assets.js','spatial-art-core.js','room-art.js','interior-art.js','pixcampus.js','hub-world.js','hub-art.js']

def main():
    ap=argparse.ArgumentParser();ap.add_argument('room');ap.add_argument('out');ap.add_argument('--crop',type=int,nargs=4,metavar=('X','Y','W','H'));ap.add_argument('--before');ap.add_argument('--tick',type=int,default=90);ap.add_argument('--override');ap.add_argument('--asset',choices=['room','prop']);ap.add_argument('--scale',type=int,default=1);args=ap.parse_args()
    if not 1<=args.scale<=8: raise ValueError('scale must be 1..8')
    if args.tick<0: raise ValueError('tick must be nonnegative')
    out=Path(args.out).resolve();out.parent.mkdir(parents=True,exist_ok=True)
    errors=[]
    with sync_playwright() as p:
        executable=os.environ.get('FT_ART_CHROMIUM') or shutil.which('chromium') or shutil.which('chromium-browser')
        browser=p.chromium.launch(executable_path=executable,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
        try:
            page=browser.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.set_content('<body></body>')
            for f in SCRIPTS:page.add_script_tag(content=(ROOT/'js'/f).read_text(encoding='utf-8'))
            if args.override:
                # Pass packed JSON as script source instead of serializing millions of nested pixel values through Playwright's argument bridge.
                page.add_script_tag(content='(()=>{const d='+Path(args.override).read_text()+';FT.RoomArtData=d.rooms;FT.StudioAssets=d.props;})()')
            result=page.evaluate('''({key,crop,tick,lib})=>{let c=document.createElement('canvas'),ctx=c.getContext('2d'),origin;
              if(lib){const a=(lib==='room'?FT.RoomArtData.assets:FT.StudioAssets)[key];if(!a)throw Error('Unknown asset '+key);c.width=a.w;c.height=a.h;FT.ArtStudio.paint(ctx,a);origin=[0,0];}
              else {const s=FT.RoomArtData.scenes[key];if(!s)throw Error('Unknown room '+key);FT.CampusSet.use('hub');const r=FT.campus.rooms.find(r=>r.theme===s.theme);if(!r)throw Error('No actual room');const b=FT.PixCampus.bakeRoom(r.id);const [x,y,w,h]=s.bounds;c.width=w*2;c.height=h*2;ctx.drawImage(b.cv,x*2,y*2,w*2,h*2,0,0,w*2,h*2);const world={tick,fighters:[],props:[],stops:[]};const pen=new FT.PixKit.Pen(ctx,b.ox+x,b.oy+y,2),view={x:(b.ox+x)*1.5,y:(b.oy+y)*1.5,w:w*1.5,h:h*1.5};FT.RoomArt.dynamic(pen,r,view,world);FT.RoomArt.foreground(pen,r,view,world);origin=[x*2,y*2];}
              if(crop){const [x,y,w,h]=crop;if(x<0||y<0||w<1||h<1||x+w>c.width||y+h>c.height)throw Error('Crop outside native image');const d=document.createElement('canvas');d.width=w;d.height=h;d.getContext('2d').drawImage(c,x,y,w,h,0,0,w,h);c=d;origin=[origin[0]+x,origin[1]+y];}
              return {png:c.toDataURL('image/png').split(',')[1],origin,size:[c.width,c.height]};}''',{'key':args.room,'crop':args.crop,'tick':args.tick,'lib':args.asset})
        finally:browser.close()
    if errors: raise RuntimeError('; '.join(errors))
    im=Image.open(io.BytesIO(base64.b64decode(result['png']))).convert('RGBA');native=im.size
    if args.scale!=1:im=im.resize((im.width*args.scale,im.height*args.scale),Image.Resampling.NEAREST)
    im.save(out);report={'file':str(out),'nativeSize':native,'size':im.size,'originNative':result['origin'],'tick':args.tick,'kind':'native sprite' if args.asset else 'actual cached room + dynamic + foreground; no fighters/props','scale':args.scale}
    if args.before:
        before=Image.open(args.before).convert('RGBA')
        if before.size!=im.size:raise ValueError('Before image dimensions differ; use same crop and scale')
        diff=ImageChops.difference(before,im);channels=diff.split();mask=channels[0]
        for chan in channels[1:]:mask=ImageChops.lighter(mask,chan)
        box=mask.getbbox();count=sum(mask.histogram()[1:]);report.update(changedPixels=count,changedBounds=box,identical=not count)
        if box:
            # Context padding, no resampling; two crops side by side. Full output remains available.
            x,y,X,Y=box;pad=24*args.scale;x=max(0,x-pad);y=max(0,y-pad);X=min(im.width,X+pad);Y=min(im.height,Y+pad);a=before.crop((x,y,X,Y));b=im.crop((x,y,X,Y));comparison=Image.new('RGBA',(a.width*2+4,a.height),(32,36,43,255));comparison.paste(a,(0,0));comparison.paste(b,(a.width+4,0));f=out.with_name(out.stem+'-compare.png');comparison.save(f);report['comparison']={'file':str(f),'crop':[x,y,X-x,Y-y],'order':'before left, after right'}
    print(json.dumps(report,separators=(',',':')))
if __name__=='__main__':
    try:main()
    except Exception as e:sys.exit(str(e))
