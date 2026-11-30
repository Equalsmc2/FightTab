from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
import base64,re
r=Path(__file__).resolve().parents[1]; shots=r/'screenshots'; pages=r/'tests/pages'
def inline(p):return re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (p.parent/m[1]).read_text()+'</script>',p.read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1120,'height':980}); errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.set_content(inline(pages/'choreography-preview.html'));p.wait_for_function('window.done');p.locator('canvas').screenshot(path=str(shots/'29_choreography_pose_sheet.png'));print('pose sheet',flush=True)
 p.close();p=b.new_page(viewport={'width':560,'height':280});p.on('pageerror',lambda e:errs.append(str(e)));p.set_content(inline(pages/'combo-preview.html'))
 for key in ['L','M','H','jL','jM','jH']:
  v=p.evaluate('(r)=>preview(r)',key);frames=[Image.open(BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGB') for x in v['frames']];assert v['n']==(4 if key=='L' else 3);frames[0].save(shots/f'combo_{key}.gif',save_all=True,append_images=frames[1:],duration=33,loop=0,disposal=2);print(key,len(frames),v['n'],flush=True)
 print('errors',errs);assert not errs;b.close()
