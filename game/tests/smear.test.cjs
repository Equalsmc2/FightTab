const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../docs/js/util.js');require('../docs/js/moves.js');require('../docs/js/char-yomi.js');
const {smearFrame}=FT.CharYomi;
test('normal smear cels only on the first one or two active frames, for every move',()=>{
  for(const [move,m] of Object.entries(FT.fighters.canary.moves)){
    const f={char:'canary',state:'attack',move};
    for(let sf=0;sf<m.s+m.a+m.r;sf++)assert.equal(Boolean(smearFrame({...f,sf})),sf>=m.s&&sf<m.s+(m.lvl===1?1:2),`${move} ${sf}`);
  }
});
test('special smear cels follow release timing and never persist into recovery',()=>{
  const p=FT.fighters.canary,S=p.specials;
  for(const [state,start,end] of [['led',S.led.s+1,S.led.s+4],['toss',S.trombone.s,S.trombone.s+2],['lasso',S.lasso.s,S.lasso.s+2],['counter',S.counter.s,S.counter.s+1],['stopwind',p.stop.wind-3,p.stop.wind-1]]){
    for(let sf=0;sf<70;sf++)assert.equal(Boolean(smearFrame({char:'canary',state,sf})),sf>=start&&sf<end,`${state} ${sf}`);
  }
  assert.equal(smearFrame({char:'canary',state:'lasso',sf:S.lasso.s,lasso:{phase:'reel'}}),null);
  assert.equal(smearFrame({char:'canary',state:'stand',sf:5}),null);
});
