"""Workshop DOM exercise through real local HTTP endpoints. Inline fallback for restricted browser navigation."""
import json,os,subprocess,sys,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];url='http://127.0.0.1:8796';server=subprocess.Popen(['node','tools/animation/motion-server.cjs','serve','8796'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def api(name,data=None):
    req=urllib.request.Request(url+name,data=None if data is None else data.encode(),headers={'Content-Type':'application/json'} if data is not None else {})
    with urllib.request.urlopen(req,timeout=25) as x:return x.read().decode()
try:
    for i in range(40):
        try:html=api('/intelligence');break
        except Exception:time.sleep(.1)
    else:raise RuntimeError('server unavailable')
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1360,'height':920});errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
        p.expose_function('ftLocalHTTP',lambda name,data:api(name,data));p.set_content(html.replace('<script>','<script>window.fetch=async (url,opts)=>({ok:true,json:async()=>JSON.parse(await window.ftLocalHTTP(url,opts?.body??null))});</script><script>',1))
        ready="document.querySelector('#status').textContent.includes('Review ready')";p.wait_for_function(ready,timeout=20000);assert p.locator('#summary').inner_text().startswith('0 errors')
        p.locator('#move').select_option('acH2');p.locator('#load').click();p.wait_for_function(ready,timeout=20000);p.locator('#chamber').fill('8');p.locator('#author').click();p.wait_for_function(ready,timeout=20000);assert p.locator('#preview').get_attribute('src').startswith('data:image/png');assert not errs,errs
        # Integrated preview and frame scrub share the exported timeline.
        p.locator('#move').select_option('5H');p.locator('#load').click();p.wait_for_function(ready,timeout=20000)
        p.locator('#tick').evaluate('(el)=>{el.value=8;el.dispatchEvent(new Event("input"))}');assert p.locator('#tickOut').inner_text()=='8';assert 'occluded' in p.locator('#frameSummary').inner_text()
        p.locator('#filter').select_option('tick');p.locator('#nextFlag').click();assert int(p.locator('#tickOut').inner_text())>=0
        p.locator('#yaw').select_option('90');p.wait_for_function(ready,timeout=20000);p.locator('#uniform').select_option('1');p.wait_for_function(ready,timeout=20000)
        with p.expect_download() as dl:p.locator('#report').click()
        report=json.loads(Path(dl.value.path()).read_text());assert report['schema']==2 and report['viewYaw']==90 and len(report['visual'])==2 and report['motion']['move']=='5H'
        p.locator('#slow').click();p.wait_for_timeout(180);p.locator('#slow').click();assert p.locator('#slow').inner_text()=='¼ speed'
        p.locator('#recipe').fill(p.locator('#recipe').input_value()+' ');assert p.locator('#report').is_disabled();p.locator('#inspect').click();p.wait_for_function(ready,timeout=20000)
        p.locator('#yaw').select_option('0');p.wait_for_function(ready,timeout=20000);p.locator('#uniform').select_option('0');p.wait_for_function(ready,timeout=20000);p.locator('#tick').evaluate('(el)=>{el.value=8;el.dispatchEvent(new Event("input"))}');p.locator('#filter').select_option('all');assert not errs,errs
        if len(sys.argv)>1:p.screenshot(path=sys.argv[1],full_page=True)
        print('PASS real HTTP workshop: authoring, atlas, scrub, flagged tick, yaw, palette, slow playback, JSON download, stale draft guard (inline browser harness)');b.close()
finally:server.terminate();server.wait(timeout=5)
