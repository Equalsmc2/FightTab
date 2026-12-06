const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const FT=require('./load.cjs');
function audio(){
  const gains=[], filters=[],played=[];
  function param(){return {value:0,cancelScheduledValues(){},setTargetAtTime(v){this.value=v;},setValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;}};}
  const base=()=>({connect(){},disconnect(){},start(){played.push(this);},stop(){}});
  class AC{constructor(){this.state='running';this.currentTime=1;this.sampleRate=32;this.destination={};}
    createGain(){const n={...base(),gain:param()};gains.push(n);return n;}
    createDynamicsCompressor(){return {...base(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()};}
    createBiquadFilter(){const n={...base(),frequency:param(),Q:param()};filters.push(n);return n;}
    createBuffer(){return {getChannelData:()=>new Float32Array(32)};}
    createBufferSource(){return base();}
    createOscillator(){return {...base(),frequency:param()};}}
  const context={FT:{...FT},AudioContext:AC,addEventListener(){},localStorage:{getItem(){return null;}},setInterval,clearInterval};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../docs/js/audio.js'),'utf8'),context);
  return {A:context.FT.Audio,gains,filters,played};
}
test('original audio levels and combat sounds remain active when fighter is frozen',async()=>{const {A,gains,played}=audio();await A.unlock();assert.equal(gains[1].gain.value,.8);assert.equal(gains[2].gain.value,.55*.5);const n=played.length;A.consume([{t:'swing',room:1,lvl:2},{t:'hit',room:1,lvl:2}],1,0);assert.ok(played.length>n);assert.equal(A.setFrozen,undefined);});
test('awareness timing is independent of visual fade and entry',()=>{assert.equal(FT.RESUME_FRAMES,30);assert.equal(FT.RESUME_TRANSITION_FRAMES,1);assert.equal(FT.RESUME_FADE_FRAMES,12);assert.equal(FT.ENTRY_FRAMES,72);});
