const {chromium}=require('playwright');
(async()=>{const port=process.argv[2],tag=process.argv[3];const dir=__dirname+'/shots/';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errs=[];
async function run(char,mode,extra){
 const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>errs.push(char+mode+': '+e.message));
 await p.goto(`http://localhost:${port}/`);await p.waitForTimeout(1500);
 await p.evaluate(([char,mode])=>{FT.Game.settings.hudMode=mode;FT.Game.settings.labels=true;FT.Game.settings.char=char;const e=FT.Game.startLocal({char,size:4,school:0,seed:5});if(e)throw Error(e);FT.UI.show&&FT.UI.show(null);},[char,mode]);
 await p.waitForTimeout(1200);
 await p.evaluate(extra);await p.waitForTimeout(700);
 await p.screenshot({path:dir+`${tag}-${char}-${mode}.png`});await p.close();}
const dmg=()=>{const w=FT.Game.world,me=w.fighters[0];me.hp=44;for(const f of w.fighters.slice(1,4)){f.hp=[70,28,55][w.fighters.indexOf(f)-1];}
 // place a liftable prop within reach to show the object-attached prompt
 const pr=w.props.find(p=>p.lift&&p.room===me.room);if(pr){pr.x=me.x+34;pr.y=me.y;pr.vx=pr.vy=0;}
 if(me.char==='canary'){me.stopCharge=Math.max(me.stopCharge,95);}
 if(me.char==='dummy'){me.woodChain=3;me.woodBank=40;}
};
for(const c of ['canary','janny','dummy'])for(const m of (process.argv[4]||'classic,embodied').split(','))await run(c,m,dmg);
console.log('errors',JSON.stringify(errs));await b.close();})();
