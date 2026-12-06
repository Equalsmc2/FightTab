from pathlib import Path
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
import base64,io,json,os
root=Path(__file__).resolve().parents[2];out=root/'review'/'remove-foreground-pillars'
scripts=['util.js','campus.js','pixkit.js','art-studio-core.js','art-studio-assets.js','art-direction-core.js','room-art-assets.js','spatial-art-core.js','room-art.js','interior-art.js','pixcampus.js','hub-world.js','hub-art.js']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('FT_ART_CHROMIUM','/usr/bin/chromium'),headless=True);page=b.new_page();page.set_content('<body></body>');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 for name in scripts:page.add_script_tag(content=(root/'docs/js'/name).read_text())
 data=page.evaluate('''()=>{const rows=[];for(const mode of ['match','hub']){FT.CampusSet.use(mode);FT.PixCampus.clear?.();for(const r of FT.campus.rooms){const b=FT.PixCampus.bakeRoom(r.id),s=FT.RoomArt.scene(r),c=document.createElement('canvas');c.width=320;c.height=180;const p=c.getContext('2d');p.fillStyle='#222b35';p.fillRect(0,0,320,180);const k=Math.min(320/b.cv.width,180/b.cv.height),w=b.cv.width*k,h=b.cv.height*k;p.imageSmoothingEnabled=false;p.drawImage(b.cv,(320-w)/2,(180-h)/2,w,h);rows.push({mode,id:r.id,name:r.name,theme:r.theme,columns:s?.volume?.columns?.length||0,png:c.toDataURL().split(',')[1]});}}return rows;}''')
 b.close()
assert not errors,errors
for mode in ['match','hub']:
 a=[r for r in data if r['mode']==mode];sheet=Image.new('RGB',(320*4,204*((len(a)+3)//4)), '#222b35');d=ImageDraw.Draw(sheet)
 for i,r in enumerate(a):
  x=(i%4)*320;y=(i//4)*204;sheet.paste(Image.open(io.BytesIO(base64.b64decode(r['png']))),(x,y));d.text((x+5,y+181),f"{r['id']} {r['name']}",fill='white')
 sheet.save(out/(mode+'-room-audit.png'))
for r in data:del r['png']
assert all(r['columns']==0 for r in data),data
(out/'all-room-audit.json').write_text(json.dumps(data,indent=2));print(len(data),'rooms, zero foreground columns')
