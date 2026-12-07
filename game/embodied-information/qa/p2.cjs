const {chromium}=require('playwright');
(async()=>{const port=process.argv[2],tag=process.argv[3];const dir=__dirname+'/shots/';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errs=[];
async function shot(name,char,mode,setup,wait=500,vp={width:1280,height:720},opts={}){
 const p=await b.newPage({viewport:vp,...opts});p.on('pageerror',e=>errs.push(name+': '+e.message));
 await p.goto(`http://localhost:${port}/`);await p.waitForTimeout(1500);
 await p.evaluate(([char,mode])=>{const G=FT.Game;G.settings.hudMode=mode;G.settings.labels=true;G.settings.char=char;const e=G.startLocal({char,size:4,school:0,seed:5});if(e)throw Error(e);},[char,mode]);
 await p.waitForTimeout(1000);
 await p.evaluate(setup);await p.waitForTimeout(wait);
 await p.screenshot({path:dir+`${tag}-${name}.png`});await p.close();}
const canary=(k)=>`(()=>{const w=FT.Game.world,me=w.fighters[0];me.stopCharge=${k};})()`;
await shot('canary-wind','canary','embodied',eval('()=>'+canary(50)));
await shot('canary-ready','canary','embodied',eval('()=>'+canary(150)));
await shot('canary-stop','canary','embodied',()=>{const w=FT.Game.world,me=w.fighters[0];me.stopCharge=0;w.stops.push({owner:me.id,room:me.room,t:110,max:180,kind:'full',start:w.tick});});
await shot('janny-fan','janny','embodied',()=>{const w=FT.Game.world,me=w.fighters[0];w.stickyReplica=true;me.stickyDisplay=0b10110111;me.stickyMode=2;me.stickyHeld=FT.Janny.hold+12;me.stickyRecent=2;
 me.stickyTracks=[{id:1,slot:2,kind:'chair',x:me.x+120,y:me.y-30},{id:2,slot:2,kind:'chair',x:me.x-110,y:me.y-80}];});
await shot('harrison','dummy','embodied',()=>{const w=FT.Game.world,me=w.fighters[0];me.woodBank=800;me.woodBankAngle=-0.4;me.woodChain=3;me.vx=15;});
await shot('flags','canary','embodied',()=>{const w=FT.Game.world,me=w.fighters[0];const en=w.fighters.find(f=>f.team===1);w.banners[1].state='carried';w.banners[1].carrier=me.team?0:en.id;w.banners[1].x=me.x+900;w.banners[1].y=me.y;w.banners[1].room=me.room;
 w.banners[0].state='dropped';w.banners[0].x=me.x-700;w.banners[0].y=me.y;w.banners[0].timer=300;window.__k=setInterval(()=>{w.banners[1].state='carried';w.banners[1].carrier=en.id;w.banners[1].x=me.x+900;w.banners[0].state='dropped';w.banners[0].timer=250;w.banners[0].x=me.x-300;},50);w.match.score[0]=2;w.match.score[1]=1;},700);
await shot('phone','janny','embodied',()=>{const w=FT.Game.world,me=w.fighters[0];me.hp=40;},600,{width:844,height:390},{deviceScaleFactor:2,hasTouch:true,isMobile:true});
console.log('errors',JSON.stringify(errs));await b.close();})();
