"""Two actual localhost browser clients: remote controls, team pings, rematch and stale packets."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,subprocess,time
root=Path(__file__).resolve().parents[1];port=4191
server=subprocess.Popen(['node','tools/serve.mjs','--lan','--port',str(port)],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.5)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);errors=[]
  def page():
   p=b.new_page(viewport={'width':850,'height':500});p.on('pageerror',lambda e:errors.append(str(e)));return p
  h,g=page(),page();base=f'http://127.0.0.1:{port}/'
  h.goto(base+'?lan=1');h.fill('#oname','Host');h.click('[data-act=host]');h.wait_for_function('!!FT.Game.net?.room.code');code=h.evaluate('FT.Game.net.room.code')
  g.goto(base+'?lan=1&room='+code);g.fill('#oname','Guest');g.select_option('#oschool','1');g.click('[data-act=join]');h.wait_for_function('Object.keys(FT.Game.net.slots).length===1');h.select_option("[data-set='net.fill']",'0');h.wait_for_timeout(200);assert h.evaluate('FT.Game.hostStart()')=='';g.wait_for_function('FT.Game.net.applied?.round===1')
  h.evaluate('''()=>{const w=FT.Game.world;w.props=[];const [d,a]=w.fighters;for(const f of [a,d])Object.assign(f,{x:f===a?1700:1738,y:0,room:1,grounded:true,state:'stand',face:f===a?1:-1,vx:0,vy:0,spawnInv:0});window.hits=[];const ev=w.ev.bind(w);w.ev=(t,e)=>{if(t==='hit'&&e.by===a.id)hits.push(e.move);ev(t,e)}}''')
  g.wait_for_function('FT.Game.local().room===1');g.keyboard.down('w');g.keyboard.press('j',delay=60);g.keyboard.up('w')
  for i in range(35):
   if h.evaluate("hits.includes('flightMeteor')"):break
   g.keyboard.press('j',delay=45);g.wait_for_timeout(85)
  assert h.evaluate('hits.slice(0,5)')==['liftPalm','flightJab','flightKnee','flightSpin','flightMeteor'],h.evaluate('hits');g.wait_for_function('FT.Game.world.fighters.find(f=>f.team===0).hp<85');print('PASS real guest keyboard pursuit and replicated damage',flush=True)
  # Send a team ping by clicking the actual map, not by assigning the ping data.
  g.keyboard.press('m');g.wait_for_function('FT.Game.mapOpen && FT.Game.mapInfo?.rooms.length');pos=g.evaluate('''()=>{const r=FT.Game.mapInfo.rooms[1],c=FT.Game.cv,b=c.getBoundingClientRect();return [b.left+(r.x0+r.x1)/2*b.width/c.width,b.top+(r.y0+r.y1)/2*b.width/c.width]}''');g.mouse.click(*pos)
  g.wait_for_function('FT.Game.world.pings.some(p=>p.team===1)');assert h.evaluate('FT.Game.world.pings.some(p=>p.team===1)');print('PASS actual map click sends team ping and guest receives it',flush=True)
  # Old round state sent deliberately after rematch: must be ignored.
  old=g.evaluate('FT.Game.net.applied');h.evaluate('FT.Game.hostRematch()');g.wait_for_function('FT.Game.net.applied?.round===2');h.evaluate('(s)=>{for(const p of FT.Game.net.room.peers.values())if(p.sim?.readyState==="open")p.sim.send(JSON.stringify(s));}',old);g.wait_for_timeout(250);assert g.evaluate('FT.Game.net.applied.round')==2
  g.keyboard.down('a');g.wait_for_timeout(500);g.keyboard.up('a');assert h.evaluate('Math.abs(FT.Game.world.fighters.find(f=>f.team===1).vx)>0.1');assert not errors,errors
  print('PASS rematch accepts fresh guest inputs and rejects old-round snapshots',flush=True);b.close()
finally:
 server.terminate();server.wait(timeout=5)
