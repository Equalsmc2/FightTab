"""Offline Chromium smoke: actual audio engine, actual assets, event routing; not a listening test."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,json,re
root=Path(__file__).resolve().parents[1]; docs=root/'docs'; audio=docs/'audio'
files={p.name:base64.b64encode(p.read_bytes()).decode() for p in audio.glob('*.mp3')}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']);p=b.new_page(); errors=[]; p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_content('<html><body>Audio smoke test</body></html>');p.evaluate('''files=>{const names=new WeakMap(),decoded=new WeakMap();window.trace=[];window.fetch=async url=>{const name=url.split('/').pop().split('?')[0],raw=Uint8Array.from(atob(files[name]),c=>c.charCodeAt(0));return {ok:true,arrayBuffer:async()=>{names.set(raw.buffer,name);return raw.buffer}}};const d=AudioContext.prototype.decodeAudioData;AudioContext.prototype.decodeAudioData=async function(ab){const name=names.get(ab),buf=await d.call(this,ab);decoded.set(buf,name);return buf};const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(decoded.has(this.buffer))trace.push(decoded.get(this.buffer));return start.apply(this,a)}}''',files)
 for name in ['util','moves','sample-bank','audio']:p.add_script_tag(content=(docs/'js'/f'{name}.js').read_text())
 p.click('body'); results=p.evaluate('async()=>{FT.Audio.unlock();return (await FT.Audio.loadSamples()).map(r=>r.status)}');assert len(results)==61 and all(r=='fulfilled' for r in results),results
 for event,prefix in [({'t':'hit','lvl':1,'move':'5L'},'punch1-'),({'t':'hit','lvl':3,'move':'5H'},'kick3-'),({'t':'hit','lvl':2,'move':'prop-trombone'},'metalcontact-'),({'t':'hit','lvl':0,'move':'led'},'ledhit-'),({'t':'block','lvl':1},'block-'),({'t':'mini','id':1},'stop-'),({'t':'resume','kind':'mini'},'resume-'),({'t':'stop','id':1},'stop-'),({'t':'resume','kind':'full'},'resume-')]:
  result=p.evaluate('''e=>{let n=trace.length;FT.Audio.consume([e],1,0);return trace.slice(n)}''',event); assert any(s.startswith(prefix) for s in result),(event,result);print(event,result,flush=True);p.wait_for_timeout(90)
 p.evaluate('FT.Audio.set("samples",false)'); result=p.evaluate('''()=>{const n=trace.length;FT.Audio.consume([{t:'hit',lvl:2,move:'5M'}],1,0);return trace.length-n}''');assert result==0
 print('Decoded',len(results),'samples; audio routing verified; errors',errors,flush=True);assert not errors;b.close()
