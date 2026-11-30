const path=require("node:path");
const FT=require(process.argv[2]?path.resolve(process.argv[2],"tests/load.cjs"):"./load.cjs"),{B}=FT.util;
function sample(preset){
 function setup(){
  const w=new FT.World({mode:"practice",noProps:true}),f=w.addFighter({team:0,seat:0});Object.assign(f,{x:1600,y:0,room:1});
  if(preset)f.practiceProfile={...FT.fighters.canary,...FT.movementPresets[preset]};
  return {f,step:b=>w.step({0:b||0})};
 }
 let {f,step}=setup(),ticks=0;const run=f.practiceProfile?.run||FT.fighters.canary.run;
 while(f.vx<run-.001 && ++ticks<60)step(B.right);
 const start=f.x;let brake=0;while(f.vx>0 && ++brake<100)step();
 const coast=f.x-start;for(let i=0;i<24;i++)step(B.right);
 let reverse=0;while(f.vx>=0 && ++reverse<100)step(B.left);
 function jump(hold){const {f,step}=setup();let apex=0;for(let i=0;i<100;i++){step(i<hold?B.jump:0);apex=Math.max(apex,-f.y);}return apex;}
 ({f,step}=setup());for(let i=0;i<18;i++)step(B.right);
 step(B.dash|B.right);for(let i=0;i<3;i++)step(B.right);step(B.jump|B.right);
 for(let i=0;i<6&&f.grounded;i++)step(B.jump|B.right);const launch=f.vx;
 ({f,step}=setup());Object.assign(f,{grounded:false,state:"air",y:-240});step(B.dash|B.right);
 let peak=Math.abs(f.vx);while(f.state==="airdash"){step();peak=Math.max(peak,Math.abs(f.vx));}
 return {run,ticks,brake,coast,reverse,short:jump(1),full:jump(80),dashJump:launch,dashCarry:100*f.vx/peak};
}
console.log(JSON.stringify(Object.fromEntries(Object.keys(FT.movementPresets||{baseline:null}).map(k=>[k,sample(FT.movementPresets?k:null)])),(k,v)=>typeof v==="number"?+v.toFixed(2):v,2));
