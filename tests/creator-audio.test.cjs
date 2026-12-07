// Creator Engine Audio Workshop: project mix, per-sound pitch variation and the "just heard" log, run against a fake
// Web Audio context so defaults can be proven to leave every gain and playback rate unchanged.
const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
const made=[];
const param=()=>{const p={value:0,ramps:[],setValueAtTime(){},exponentialRampToValueAtTime(v){p.ramps.push(v);},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}};return p;};
const node=kind=>{const n=new Proxy({kind,connect(){},disconnect(){},start(){},stop(){},onended:null,buffer:null,type:'',loop:false},{get(t,k){if(!(k in t)&&typeof k==='string')t[k]=param();return t[k];}});made.push(n);return n;};
globalThis.AudioContext=class{constructor(){this.currentTime=0;this.state='running';this.sampleRate=44100;this.destination=node('dest');}
  createGain(){return node('gain');}createOscillator(){return node('osc');}createBiquadFilter(){return node('filter');}createBufferSource(){return node('source');}createDynamicsCompressor(){return node('comp');}
  createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)};}resume(){return Promise.resolve();}decodeAudioData(){return Promise.resolve({duration:.2});}};
globalThis.addEventListener=()=>{};globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});
require('../docs/js/sample-bank.js');require('../docs/js/audio.js');require('../docs/js/tuning.js');
const T=FT.Tuning,A=FT.Audio;
const gains=()=>made.filter(n=>n.kind==='gain');
const lastSource=()=>made.filter(n=>n.kind==='source').at(-1);
const seeded=(fn)=>{const r=Math.random;Math.random=()=>.25;try{return fn();}finally{Math.random=r;}};
test('audio paths exist with neutral defaults',async()=>{
  await A.unlock();await A.loadSamples();
  for(const k of ['sfx','music','synth']){assert.ok(T.exists('audiomix.'+k));assert.equal(T.get('audiomix.'+k),1);}
  assert.equal(T.get('sound.block.vary'),1);assert.equal(T.get('sound.block.gain'),1);
});
test('defaults keep the original playback rate and gain; vary and pitch change only the rate',()=>{
  assert.ok(seeded(()=>A.previewSample('block',.65)));
  const s=lastSource();assert.equal(s.playbackRate.value,.965+.25*.07);assert.equal(made.filter(n=>n.kind==='gain').at(-1).gain.value,.65);
  assert.ok(T.set('sound.block.vary',0));seeded(()=>A.previewSample('block',.65));assert.equal(lastSource().playbackRate.value,1);
  assert.ok(T.set('sound.block.vary',2));seeded(()=>A.previewSample('block',.65));assert.equal(lastSource().playbackRate.value,1+(.25-.5)*.07*2);
  T.reset('sound.block.vary');seeded(()=>A.previewSample('block',.65));assert.equal(lastSource().playbackRate.value,.965+.25*.07);
});
test('project mix scales the sound-effect and music buses and returns exactly on reset',()=>{
  const [master,sfx]=gains(),S=A.S;assert.equal(sfx.gain.value,S.sfx);
  T.set('audiomix.sfx',.5);assert.equal(sfx.gain.value,S.sfx*.5);T.reset('audiomix.sfx');assert.equal(sfx.gain.value,S.sfx);
});
test('just-heard log names the sample or, for synthesized events, the event; synth mix scales synthesized peaks',()=>{
  A.previewSample('parry');let h=A.heard.at(-1);assert.equal(h.key,'parry');assert.ok(/^parry/.test(h.file));assert.equal(h.event,false);
  A.consume([{t:'cushionclick',room:0}],0,0);h=A.heard.at(-1);assert.equal(h.key,'cushionclick');assert.equal(h.event,true);assert.equal(h.synth,true);
  const peak=()=>{const n=made.length;A.consume([{t:'counterready',room:0}],0,0);A.fx;return Math.max(...made.slice(n).filter(x=>x.kind==='gain').flatMap(x=>x.gain.ramps));};
  const p1=peak();assert.ok(p1>.05);
  T.set('audiomix.synth',0);const p0=peak();assert.ok(p0<=.0001+1e-12,'silenced '+p0);T.reset('audiomix.synth');
  assert.equal(peak(),p1);
});
test('SND01 cues use distinct shipped samples, fixed pitch and respect player audio settings',()=>{
  const routes={tap:'tap_',button:'button',select:'select',swipe:'swipe_',type:'type_',on:'toggle_on',off:'toggle_off',enter:'transition_up',back:'transition_down',disabled:'disabled',caution:'caution',success:'celebration',notice:'notification'};
  for(const [cue,stem] of Object.entries(routes)){
    const before=A.heard.length;assert.equal(A.interfaceSound(cue),true,cue);const h=A.heard.at(-1);assert.ok(h.file.startsWith('snd01-'+stem),cue+': '+h.file);assert.equal(h.synth,false);assert.equal(lastSource().playbackRate.value,1);assert.ok(gains().at(-1).gain.value>=(cue==='type'?.16:.38),cue+' audible level');assert.ok(A.heard.length>=before);lastSource().onended?.();
  }
  const before=A.heard.at(-1).seq, old={mute:A.S.mute,sfx:A.S.sfx,samples:A.S.samples};
  try{A.set('mute',true);assert.equal(A.interfaceSound('button'),false);A.set('mute',false);A.set('sfx',0);assert.equal(A.interfaceSound('button'),false);A.set('sfx',old.sfx);A.set('samples',false);assert.equal(A.interfaceSound('button'),false);assert.equal(A.heard.at(-1).seq,before);}finally{for(const [k,v] of Object.entries(old))A.set(k,v);}
});
