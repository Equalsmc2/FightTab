"""Check missing sample files and suspended AudioContext in Chromium; measure output waveform."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=user-gesture-required'])
 p=b.new_page(); errors=[]; p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_content('<html><body><button>Enable sound</button></body></html>')
 p.evaluate('''()=>{window.fetch=async()=>({ok:false,status:404});const c=AudioNode.prototype.connect;AudioNode.prototype.connect=function(dest,...args){const r=c.call(this,dest,...args);if(dest instanceof AudioDestinationNode){window.analyser=this.context.createAnalyser();c.call(this,window.analyser)}return r}}''')
 for name in ['util','moves','sample-bank','audio']:p.add_script_tag(content=(root/'docs/js'/f'{name}.js').read_text())
 p.click('button'); result=p.evaluate('''async()=>{await FT.Audio.unlock(); const r=await FT.Audio.loadSamples();return {missing:r.filter(x=>x.status==='rejected').length,...FT.Audio.status()}}''')
 assert result['missing']==61 and result['samples']==0 and result['state']=='running',result
 for event in [{'t':'pass','room':1,'vx':14,'vy':-8},{'t':'hit','lvl':2,'move':'5M','dmg':6},{'t':'stop','id':1},{'t':'resume','kind':'full'},{'t':'netbreak'},{'t':'counterready'},{'t':'ledburst','variant':'red'}]:
  peak=p.evaluate('''async e=>{FT.Audio.consume([e],1,0);let m=0;for(let i=0;i<10;i++){await new Promise(r=>setTimeout(r,10));let a=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(a);for(const v of a)m=Math.max(m,Math.abs(v));}return m}''',event)
  assert peak>0.001,(event,peak);print(event['t'],round(peak,4),flush=True)
 assert not errors,errors;print('All 61 samples absent; audio fallback produces nonzero output; no page errors.');b.close()
