const path=require('path'),root=process.argv[2];const FT=require(path.join(root,'tests/load.cjs'));require(path.join(root,'docs/js/tuning.js'));
const T=FT.Tuning,S=FT.Script,W=k=>S.WHEN.findIndex(x=>x.key===k),D=k=>S.DO.findIndex(x=>x.key===k);
const play=(rules)=>{for(const id of Object.keys(S.RULES))for(const k of Object.keys(S.RULE_DEFAULTS))T.reset(`script.${id}.${k}`);
  for(const [id,o] of Object.entries(rules))for(const [k,v] of Object.entries({on:1,...o}))T.set(`script.${id}.${k}`,v);
  const w=new FT.World({mode:'rivalry',seed:4});const bots=[];const chars=['dummy','canary','janny','canary'];
  for(let s=0;s<4;s++){w.addFighter({seat:s,team:s%2,char:chars[s]});bots.push(new FT.Bot(s,'hard',4+s));}
  const c0={...Object.fromEntries(Object.entries(S.fired).map(([k,v])=>[k,v.n]))};let hits=0,kos=0,scripted=0;
  for(let t=0;t<6000;t++){const inp={};w.fighters.forEach((f,i)=>inp[f.seat]=bots[i].think(w,f));w.step(inp);for(const e of w.events){if(e.t==='hit'&&!e.script)hits++;if(e.t==='ko'&&!e.script)kos++;if(e.script)scripted++;}}
  return {hits,kos,scripted,fired:Object.fromEntries(Object.keys(rules).map(id=>[id,(S.fired[id]?.n||0)-(c0[id]||0)])),hp:w.fighters.map(f=>f.hp),score:w.match.score};};
console.log('no rules ',JSON.stringify(play({})));
const r={r1:{when:W('hit'),side:1,who:1,do:D('heal'),amt:3},r2:{when:W('ko'),do:D('text'),msg:4},r3:{when:W('land'),min:12,do:D('fx'),fx:3,chance:50}};
const a=play(r),b=play(r);console.log('with rules',JSON.stringify(a));console.log('deterministic',JSON.stringify(a)===JSON.stringify(b));
