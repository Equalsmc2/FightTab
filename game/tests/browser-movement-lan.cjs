// Run against tools/serve.mjs --lan. Uses separate browser storage and real keyboard input.
const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
 const b=await chromium.launch(process.env.FT_CHROMIUM?{executablePath:process.env.FT_CHROMIUM}:{}),errors=[];
 try{
  const base=process.env.FT_BASE||"http://127.0.0.1:4180/";
  async function client(){const p=await (await b.newContext({viewport:{width:850,height:500}})).newPage();p.on("pageerror",e=>errors.push(e.message));return p;}
  const h=await client(),g=await client();await h.goto(base+"?lan=1");await h.fill("#oname","Host");await h.click("[data-act=host]");
  await h.waitForFunction(()=>FT.Game.net?.room.code);
  const code=await h.evaluate(()=>FT.Game.net.room.code);
  await g.goto(base+"?lan=1&room="+code);await g.fill("#oname","Guest");await g.selectOption("#oschool","1");await g.click("[data-act=join]");
  await h.waitForFunction(()=>Object.keys(FT.Game.net.slots).length===1);
  await h.selectOption("[data-set='net.fill']","0");await h.waitForTimeout(350);
  assert.equal(await h.evaluate(()=>FT.Game.hostStart()),"");await g.waitForFunction(()=>FT.Game.mode==="match"&&FT.Game.net.applied);
  await h.evaluate(()=>{const w=FT.Game.world;w.props=[];const [d,a]=w.fighters;
   for(const f of [a,d])Object.assign(f,{x:f===a?1700:1738,y:0,room:1,grounded:true,state:"stand",face:f===a?1:-1,vx:0,vy:0,spawnInv:0});
   window.hits=[];const ev=w.ev.bind(w);w.ev=(t,e)=>{if(t==="hit"&&e.by===a.id)hits.push(e.move);ev(t,e);};});
  await g.waitForFunction(()=>FT.Game.local().room===1);await g.keyboard.down("KeyW");await g.keyboard.press("KeyJ",{delay:65});await g.keyboard.up("KeyW");
  for(let i=0;i<32;i++){if(await h.evaluate(()=>hits.includes("flightMeteor")))break;await g.keyboard.press("KeyJ",{delay:45});await g.waitForTimeout(90);}
  const hits=await h.evaluate(()=>window.hits);assert.deepEqual(hits.slice(0,5),["liftPalm","flightJab","flightKnee","flightSpin","flightMeteor"]);
  await g.waitForFunction(()=>FT.Game.world.fighters.find(f=>f.team===0).hp<85);
  assert.deepEqual(errors,[]);console.log("PASS remote keyboard pursuit and replicated defender damage",hits.slice(0,5));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
