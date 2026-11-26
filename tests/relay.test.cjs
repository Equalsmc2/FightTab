const {test}=require("node:test");
const assert=require("node:assert/strict");
require("../docs/js/relay.js");
const {Writer,Reader}=global.FTRelay;
const until=async fn=>{const end=Date.now()+1500;while(!fn()){if(Date.now()>end)throw Error("Timed out");await new Promise(r=>setTimeout(r,3));}};
test("coalesced relay writes preserve action edges and never deliver a packet twice",async()=>{
  const sent=[],recv=[],r=new Reader(),w=new Writer(async p=>sent.push(p),1,e=>{throw e;});
  try{
    w.push({t:"i",d:72,p:72,seq:1});w.push({t:"i",d:0,p:0,seq:2});await until(()=>sent.length);
    assert.equal(r.take(sent[0],m=>recv.push(m)),true);assert.deepEqual(recv.map(m=>m.p),[72,0]);
    assert.equal(r.take(sent[0],m=>recv.push(m)),false);
    w.push({t:"i",d:0,p:0,seq:3});w.push({t:"pulse"});await until(()=>sent.length===2);
    r.take(sent[1],m=>recv.push(m));assert.equal(recv.length,2);
  }finally{w.close();}
});
test("a listener that missed updates receives match start and newest snapshot",async()=>{
  const sent=[],recv=[],w=new Writer(async p=>sent.push(p),1,e=>{throw e;});
  try{
    w.push({t:"roster",slots:[0,1,2,3]});await until(()=>sent.length===1);
    w.push({t:"start",epoch:1,slots:[0,1,2,3]});w.push({t:"state",epoch:1,s:{tick:3}});
    w.push({t:"state",epoch:1,s:{tick:6}});await until(()=>sent.length===2);
    new Reader().take(sent[1],m=>recv.push(m));assert.deepEqual(recv.map(m=>m.t),["start","state"]);assert.equal(recv[1].s.tick,6);
  }finally{w.close();}
});
