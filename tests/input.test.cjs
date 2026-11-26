const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const {readFileSync}=require("node:fs");
require("../docs/js/rules.js");
const FT=require("../docs/js/engine.js");
const source=readFileSync(require.resolve("../docs/js/input.js"),"utf8");
function controls(){
  const handlers={},pads=[],targets={};
  for(const bit of Object.values(FT.B)){const ev={};targets[bit]={dataset:{bit},classList:{add(){},remove(){}},
    setPointerCapture(){},addEventListener:(name,fn)=>ev[name]=fn,fire:(name,pointerId)=>ev[name]({pointerId,preventDefault(){}})};}
  const ctx=vm.createContext({FT,addEventListener:(n,f)=>handlers[n]=f,navigator:{getGamepads:()=>pads},
    document:{querySelectorAll:s=>s==="#touch [data-bit]"?Object.values(targets):[]}});
  vm.runInContext(source,ctx);ctx.FTInput.enable(()=>true);
  return {read:(name,pad)=>Array.from(ctx.FTInput.sample(name,pad)),poll:ctx.FTInput.pads,pads,targets,
    key:(n,code)=>handlers[n]({code,preventDefault(){}})};
}
test("direction already held stays attached to a short keyboard attack",()=>{
  const c=controls();c.key("keydown","KeyS");c.read("k1");c.key("keydown","KeyG");c.key("keyup","KeyG");c.key("keyup","KeyS");
  assert.deepEqual(c.read("k1"),[0,FT.B.DOWN|FT.B.HEAVY]);assert.deepEqual(c.read("k2"),[0,0]);
});
test("touch supports simultaneous aim, attack, and independent cancellation",()=>{
  const c=controls(),up=c.targets[FT.B.UP],special=c.targets[FT.B.SPECIAL];
  up.fire("pointerdown",7);c.read("k1");special.fire("pointerdown",9);up.fire("pointercancel",7);
  assert.deepEqual(c.read("k1"),[FT.B.SPECIAL,FT.B.UP|FT.B.SPECIAL]);special.fire("pointerup",9);assert.equal(c.read("k1")[0],0);
});
test("gamepad seats independently sample directions and attack edges",()=>{
  const c=controls(),buttons=Array.from({length:16},()=>({pressed:false}));
  c.pads[2]={axes:[0,-1],buttons};c.poll();c.read("pad2");buttons[1].pressed=true;c.poll();
  assert.deepEqual(c.read("pad2"),[FT.B.UP|FT.B.SPECIAL,FT.B.UP|FT.B.SPECIAL]);assert.deepEqual(c.read("pad0"),[0,0]);
});
