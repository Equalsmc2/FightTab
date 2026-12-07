const {chromium}=require('playwright');const {execSync}=require('child_process');
(async()=>{const dir=__dirname+'/';const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function demo(name,char,clip,frames,fn,setup){
 const p=await b.newPage({viewport:{width:1280,height:720}});await p.goto('http://localhost:4198/');await p.waitForTimeout(1200);
 await p.evaluate(([c])=>{const G=FT.Game;G.settings.hudMode='embodied';G.settings.labels=true;G.startLocal({char:c,size:4,school:0,seed:5});},[char]);await p.waitForTimeout(1200);
 if(setup)await p.evaluate(setup);
 execSync(`rm -f ${dir}g/${name}-*.png`);
 for(let i=0;i<frames;i++){await p.evaluate(fn,i);await p.waitForTimeout(40);await p.screenshot({path:`${dir}g/${name}-${String(i).padStart(3,'0')}.png`,clip});}
 await p.close();
 execSync(`ffmpeg -loglevel error -y -framerate 14 -i ${dir}g/${name}-%03d.png -vf "scale=${clip.width}:-1,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" -loop 0 ${dir}shots/demo-${name}.gif`);}
const hold=()=>0;
await demo('canary-clockwork','canary',{x:0,y:480,width:420,height:240},60,(i)=>{const w=FT.Game.world,me=w.fighters[0];me.stopCharge=Math.min(180,i*3.5);if(i>=40&&i<44)me.state='stand';if(i>=52){w.stops.length=0;}if(i===56)w.stops.push({owner:me.id,room:me.room,t:120,max:180,kind:'full',start:w.tick});if(i>=56){const s=w.stops[0];if(s)s.t=Math.max(10,120-(i-56)*18);me.stopCharge=0;}});
await demo('janny-paper','janny',{x:0,y:400,width:440,height:320},46,(i)=>{const w=FT.Game.world,me=w.fighters[0];w.stickyReplica=true;me.stickyDisplay=0b10110111;me.stickyMode=2;me.stickyHeld=FT.Janny.hold+i*.6;me.stickyRecent=Math.floor(i/6)%8;me.stickyTracks=[{id:1,slot:2,kind:'chair',x:me.x+120,y:me.y-30},{id:2,slot:2,kind:'chair',x:me.x-110,y:me.y-80}];if(i>34){me.stickyMode=0;me.stickyHeld=0;me.stickyTracks=[];me.stickyDisplay=0b10110011;}});
await demo('ctf-cloth','canary',{x:340,y:0,width:600,height:100},96,(i)=>{const w=FT.Game.world,me=w.fighters[0],en=w.fighters.find(f=>f.team===1);const b1=w.banners[1];
 if(i<12){b1.state='stand';}
 else if(i<44){b1.state='carried';b1.carrier=en.id;b1.x=b1.x+(i-12)*0+0;const home=w.flagHomes[1];b1.x=home.x-(i-12)*34;b1.y=home.y;b1.room=home.room||b1.room;}
 else if(i<64){b1.state='dropped';b1.timer=Math.max(10,(64-i)*12);}
 else if(i<80){b1.state='stand';const h=w.flagHomes[1];b1.x=h.x;b1.y=h.y;}
 else{if(i===80)w.match.score[0]+=1;b1.state='stand';}
 w.banners[1].carrier=b1.state==='carried'?en.id:0;});
console.log('done');await b.close();})();
