"""Controlled actual keyboard input in Chromium; no synthetic simulation-only preview."""
from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs';out=root/'screenshots'/'personal-setup';out.mkdir(exist_ok=True,parents=True)
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1280,'height':720});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{window.setup=()=>{const G=FT.Game;G.practiceCmd('reset');G.practice.dummy='stand';window.w=G.world;window.a=w.fighters[0];window.d=w.fighters[1];const x=FT.campus.rooms[1].x0+350;w.props=[];w.stops=[];w.resumeRooms={};w.nets=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*350,y:0,face:1,room:1,vx:0,vy:0,state:'stand',sf:0,grounded:true,ground:null,spawnInv:0,inv:0,hitstop:0,held:0,buf:{},hp:100,tromb:0,carry:null,heldBy:0,doorLock:0,stopCharge:0});window.log=[];window.frames=[];const ev=FT.World.prototype.ev.bind(w);w.ev=(t,o)=>{log.push({t,tick:w.tick,id:o.id,sf:a.sf});ev(t,o)};const step=FT.World.prototype.step.bind(w);w.step=(inputs)=>{step(inputs);frames.push({tick:w.tick,state:a.state,sf:a.sf,frozen:a.frozen,carry:a.carry?.id||0,stop:w.stops[0]?.t||0});};};}''')
 def stop():
  p.evaluate('a.stopCharge=300');p.keyboard.press('e',delay=28);p.wait_for_function('w.stops.length===1 && d.frozen')
 def cast(key,state,event,fast=False):
  p.evaluate('setup()')
  if fast:stop()
  if key=='w+o':p.keyboard.down('w');p.keyboard.press('o',delay=25);p.keyboard.up('w')
  else:p.keyboard.press(key,delay=25)
  p.wait_for_function('(ev)=>log.some(e=>e.t===ev&&e.id===a.id)',arg=event)
  p.wait_for_function('(s)=>a.state!==s',arg=state)
  return p.evaluate('''([s,ev])=>{const first=frames.find(f=>f.state===s),end=frames.find(f=>f.tick>first.tick&&f.state!==s),release=log.find(e=>e.t===ev&&e.id===a.id);return {release:release.tick-first.tick,finish:end.tick-first.tick,smear:frames.some(f=>f.state===s&&f.sf===(s==='toss'?13:5)),count:log.filter(e=>e.t===ev&&e.id===a.id).length}}''',[state,event])
 for fast in (False,True):
  r=cast('o','toss','toss',fast);assert r==dict(release=8 if fast else 14,finish=18 if fast else 30,smear=True,count=1),r;print('PASS real trombone input',fast,r,flush=True)
  if fast:p.screenshot(path=str(out/'trombone.png'))
  r=cast('w+o','lasso','netdeploy',fast);assert r==dict(release=3 if fast else 6,finish=9 if fast else 18,smear=True,count=1),r;print('PASS real net input',fast,r,flush=True)
  if fast:p.screenshot(path=str(out/'net.png'))
  p.evaluate('setup()');
  if fast:stop()
  p.evaluate('window.ball=w.addProp("ball",a.x+32,0,{grounded:true})');p.keyboard.press('i',delay=25);p.wait_for_function('a.carry?.id===ball.id');r=p.evaluate('''()=>log.find(e=>e.t==='pickupprop').tick-log.find(e=>e.t==='grabtry').tick''');assert r==(2 if fast else 4),r
  p.keyboard.press('i',delay=25);p.wait_for_function('log.some(e=>e.t==="throwprop")');p.wait_for_function('a.state!=="attack"');r2=p.evaluate('''()=>{const t=log.find(e=>e.t==='throwprop').tick;return frames.find(f=>f.tick>t&&f.state!=='attack').tick-t}''');assert r2==(8 if fast else 13),r2;print('PASS real directional pickup and throw recovery',fast,r,r2,flush=True)
  if fast:p.screenshot(path=str(out/'prop.png'))
 # Door test: own stop must end on the actual room transition, not a timer shortcut.
 p.evaluate('''()=>{setup();const door=FT.campus.doors.find(d=>d.y1===0);Object.assign(a,{x:door.x0-a.w/2-3,y:door.y1,room:w.roomAt(door.x0-20,door.y1-40)});window.doorId=door.id;}''');p.evaluate('a.stopCharge=300');p.keyboard.press('e',delay=28);p.wait_for_function('w.stops.length===1');p.keyboard.press('f',delay=25);p.wait_for_function('log.some(e=>e.t==="arrive"&&e.id===a.id)');r=p.evaluate('''()=>({ticks:log.find(e=>e.t==='arrive'&&e.id===a.id).tick-frames.find(f=>f.state==='door').tick,stops:w.stops.length,lock:a.doorLockId})''');assert r==dict(ticks=2,stops=0,lock=p.evaluate('doorId')),r;print('PASS real door interaction and room exit',r,flush=True);p.screenshot(path=str(out/'door.png'))
 assert not errors,errors;b.close()
