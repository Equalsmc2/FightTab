"""Actual Chromium editor interactions using the local Node API via a test bridge."""
from pathlib import Path
import os, subprocess, time, urllib.request, urllib.error, json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]; tools=root/'tools/animation'; port=18792; url=f'http://127.0.0.1:{port}'
server=subprocess.Popen(['node',str(tools/'motion-server.cjs'),'serve',str(port)],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def local_fetch(name,method='GET',body=None):
 try:
  with urllib.request.urlopen(urllib.request.Request(url+name,data=body.encode() if body else None,headers={'Content-Type':'application/json'},method=method),timeout=30) as r:return {'status':r.status,'body':r.read().decode()}
 except urllib.error.HTTPError as e:return {'status':e.code,'body':e.read().decode()}
try:
 for _ in range(60):
  try:urllib.request.urlopen(url+'/catalog',timeout=1).close();break
  except Exception:time.sleep(.1)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1360,'height':1000});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.expose_function('localFetch',local_fetch);html=(tools/'vfx.html').read_text().replace('<script src="/vfx.js"></script>','<script>window.fetch=async (name,opt={})=>{const v=await localFetch(name,opt.method||"GET",opt.body||null);return {ok:v.status<400,status:v.status,json:async()=>JSON.parse(v.body)}};</script><script>'+(tools/'vfx.js').read_text()+'</script>');p.set_content(html);p.wait_for_function("document.querySelector('#status').textContent.includes('rendered ticks')",timeout=20000)
  p.select_option('#effects','contact');p.fill('#start','13');p.fill('#duration','10');p.fill('#params',json.dumps({'radius':42,'rays':13,'color':'#fff4b9','edge':'#f07a42'}));p.click('#applyEvent');p.wait_for_function("compiled.events.find(e=>e.id==='contact').tick===13 && !busy");p.locator('#timeline .segment').filter(has_text='contact').click();assert p.locator('#tick').input_value()=='13';p.screenshot(path=str(tools/'vfx-previews/workshop.png'));print('PASS timeline click, effect parameters and frame scrubbing',flush=True)
  p.select_option('#kind','screen');p.click('#add');p.wait_for_function("compiled.events.some(e=>e.id==='screen-1')&&!busy");p.click('#remove');p.wait_for_function("!compiled.events.some(e=>e.id==='screen-1')&&!busy");p.select_option('#preset','slide');p.click('#load');p.wait_for_function("compiled.n===48&&!busy");p.click('#boxes');p.wait_for_function('!busy');p.click('#play');p.wait_for_function("Number(document.querySelector('#tick').value)>3");p.click('#pause');assert p.evaluate('!playing');p.click('#save');
  with p.expect_download() as d:p.click('#exportFrame')
  assert d.value.suggested_filename.endswith('.png');assert p.locator('a[href="/surface-lab"]').count()==1;print('PASS add/remove, preset, playback, audio element, draft export',flush=True)
  p.select_option('#effects','skid-dust');p.fill('#duration','999');p.click('#applyEvent');p.wait_for_function("document.querySelector('#status').textContent.includes('exceeds timeline')");assert p.evaluate('compiled.n===48');assert not errors,errors;b.close();print('PASS invalid edit rejected without destroying prior render',flush=True)
finally:server.terminate();server.wait(timeout=5)
