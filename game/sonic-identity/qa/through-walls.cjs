const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:'+process.argv[2]+'/');await p.waitForTimeout(1500);await p.mouse.click(640,360);
await p.evaluate(()=>{const e=FT.Game.startLocal({char:'canary',size:4,school:0,seed:5});if(e)throw Error(e);});await p.mouse.click(640,360);await p.waitForTimeout(2500);
const r=await p.evaluate(async()=>{const C=FT.campus,w=FT.Game.world,me=w.fighters[0];const out={rooms:C.rooms.length,doors:C.doors.length,mine:me.room};
 const found=[];for(let r=0;r<C.rooms.length;r++){const x=FT.Audio.route(C.areaId(r),me.room);if(x)found.push([r,x.hops,+x.vol.toFixed(2),x.muffle,+x.pan.toFixed(2)]);}
 out.audibleRooms=found.length;out.sample=found.slice(0,6);
 // real events: a KO in a connected room vs the same in an unconnected room
 const heard0=FT.Audio.heard.length;const far=C.rooms.findIndex((_,i)=>!FT.Audio.route(C.areaId(i),me.room)&&C.areaId(i)!==me.room),near=found[0]?.[0];
 const seq=()=>FT.Audio.heard.at(-1)?.seq||0;let s0=seq();FT.Audio.consume([{t:'ko',room:C.areaId(far),x:0,y:0,id:99}],me.room,0);const farHeard=seq()-s0;
 await new Promise(r=>setTimeout(r,400));s0=seq();FT.Audio.consume([{t:'ko',room:C.areaId(near),x:0,y:0,id:99}],me.room,0);out.nearHeard=seq()-s0;out.farHeard=farHeard;out.far=far;out.near=near;return out;});
console.log(JSON.stringify(r));console.log('pageerrors',JSON.stringify(errs));await b.close();})();
