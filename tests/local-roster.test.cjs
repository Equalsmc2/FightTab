const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
const chars=Object.keys(FT.fighters).sort();
test('local bot matches draft one of each character on both teams for every player choice',()=>{
 for(const char of chars)for(const team of [0,1])for(const size of [3,4]){
  const local={team,char,device:'kb1',name:'Player'};
  const a=FT.localRoster(size,[local],123), b=FT.localRoster(size,[local],123);
  assert.deepEqual(a,b);assert.equal(a.size,3);assert.equal(a.seats.length,6);
  for(const t of [0,1])assert.deepEqual(a.seats.filter(s=>s.team===t).map(s=>s.char).sort(),chars);
  assert.equal(a.seats.find(s=>s.ctrl==='kb1').char,char);assert.equal(a.seats.filter(s=>s.ctrl==='cpu').length,5);
 }
});
test('same-school local duplicates rejected, opposing mirrors and distinct teammates supported',()=>{
 const a={team:0,char:'janny',device:'kb1'},b={team:0,char:'janny',device:'kb2'};
 assert.match(FT.localRoster(3,[a,b]).error,/one Janny/);
 assert.equal(FT.localRoster(3,[a,{...b,team:1}]).seats.filter(s=>s.ctrl!=='cpu'&&s.char==='janny').length,2);
 assert.equal(FT.localRoster(3,[a,{...b,char:'dummy'}]).seats.filter(s=>s.team===0&&s.ctrl==='cpu')[0].char,'canary');
});
test('explicit internal stress mode preserves 8-fighter benchmark',()=>{
 assert.equal(FT.localRoster(4,[{team:0,char:'canary',device:'kb1'}],1,true).seats.length,8);
});
