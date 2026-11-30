"""Ordinary practice and movement release smoke test (Chromium required)."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
docs=Path(__file__).resolve().parents[1]/'docs'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=docs))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1280,'height':720});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(f'http://127.0.0.1:{server.server_port}/?lab=movement')
 assert p.locator('#movementLab').count()==0
 assert p.get_by_role('button',name='Movement lab').count()==0
 p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate("""()=>{window.hits=[];const w=FT.Game.world,ev=w.ev.bind(w);w.fighters[1].x=w.fighters[0].x+38;w.ev=(t,e)=>{if(t==='hit')hits.push(e.move);ev(t,e)}}""")
 p.keyboard.down('w');p.keyboard.press('j',delay=35);p.keyboard.up('w')
 for _ in range(28):
  if p.evaluate("hits.includes('flightMeteor')"):break
  p.keyboard.press('j',delay=40);p.wait_for_timeout(80)
 assert p.evaluate('hits.slice(0,5)')==['liftPalm','flightJab','flightKnee','flightSpin','flightMeteor'],p.evaluate('hits')
 p.keyboard.press('Escape');p.get_by_role('button',name='Practice tools').click();assert p.evaluate('FT.Game.practice.tools') or p.evaluate('FT.UI.current === "tools"')
 assert p.evaluate('FT.fighters.canary.run===6');assert not errors,errors
 print('PASS: normal Practice, pursuit combo, practice tools and no movement lab')
 b.close()
server.shutdown()
