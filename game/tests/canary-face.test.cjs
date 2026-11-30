const test = require('node:test');
const assert = require('node:assert/strict');
const FT = require('./load.cjs');
require('../docs/js/canary-art.js');
const {HEADS,NECK,COLORS}=FT.CanaryArt;
test('all seven head sprites keep their approved E2 15x14 grid, pivot, and valid colors',()=>{
  for(const name of ['side','focus','hurt','smirk','ko','front','back']) {
    const g=HEADS[name]; assert.equal(g.length,14); assert.deepEqual(NECK[name],[8,13]);
    for(const row of g){assert.equal(row.length,15); for(const ch of row) assert.ok(ch==='.'||COLORS[ch],name+' '+ch);}
  }
});
test('face views use one blue eye in profile, two in front, none from behind',()=>{
  const regions=r=>[...r.matchAll(/E+/g)].length;
  assert.equal(regions(HEADS.side[9]),1); assert.equal(regions(HEADS.front[9]),2);
  assert.ok(!HEADS.back.join('').match(/[EeQ]/));
  for(const e of ['side','focus','hurt','smirk','ko']) assert.equal(new Set(HEADS[e].join('')).has('S'),true);
});

test('all 41 approved E2 cels are pixel-identical to the original preview',()=>{
  require('../docs/js/char-reforged.js'); require('../docs/js/canary-anim.js');
  const A=FT.CanaryAnim,R=FT.CharReforged,U=FT.CanaryArt.UNIFORMS[0],crypto=require('node:crypto');
  const poses=[A.P.ready,{...A.P.ready,yaw:90},A.P.guard,A.RUN_CYCLE[1]];
  const m=FT.fighters.canary.moves['5H'],kick=[];
  for(let sf=0;sf<m.s+m.a+m.r;sf++)kick.push(A.celFor({state:'attack',move:'5H',sf,char:'canary',face:1},{}).pose);
  poses.push(kick[m.s],...kick);
  const expected=["91137d8d36bd4bbbe8001dfbae4511adfbb1aa24c88aea6debb0a1b8eef5d42f", "c06de1290fdbe3610b5c2113d7e1a2951d5edf167deea54782314c34d76fb2c8", "101689d996ed10e4ec96ffdad9c07bfa8d2c993611188b80901acc36fdca7778", "4efb0d14ada69dbe0b6c8b09ab5c97588d419d462ef176a95a25384dda529d6c", "dbaec8cf1a5cf21b7bc7a73fc9d122b65e14f9ba3ac042176f1d80493173659f", "f9a68279c26c558fc01a45dec5cff47e4603387309ea36bb8770032d88c13d76", "f9a68279c26c558fc01a45dec5cff47e4603387309ea36bb8770032d88c13d76", "f9a68279c26c558fc01a45dec5cff47e4603387309ea36bb8770032d88c13d76", "f9a68279c26c558fc01a45dec5cff47e4603387309ea36bb8770032d88c13d76", "bf464cd479aa1daaa1fd57bfc7b6dabfcd6074412913a3af7a5bde6967c91ecd", "bf464cd479aa1daaa1fd57bfc7b6dabfcd6074412913a3af7a5bde6967c91ecd", "bf464cd479aa1daaa1fd57bfc7b6dabfcd6074412913a3af7a5bde6967c91ecd", "bf464cd479aa1daaa1fd57bfc7b6dabfcd6074412913a3af7a5bde6967c91ecd", "bf464cd479aa1daaa1fd57bfc7b6dabfcd6074412913a3af7a5bde6967c91ecd", "b8824060bb45f7abb85d429773413aae07bfe1570a24a170fa9011e2e6658250", "b8824060bb45f7abb85d429773413aae07bfe1570a24a170fa9011e2e6658250", "d4809afc60c0d4460e333cec8f1ee2f9dcc2d3e0b9897c8895f7fa0cfa6e83c4", "dbaec8cf1a5cf21b7bc7a73fc9d122b65e14f9ba3ac042176f1d80493173659f", "dbaec8cf1a5cf21b7bc7a73fc9d122b65e14f9ba3ac042176f1d80493173659f", "dbaec8cf1a5cf21b7bc7a73fc9d122b65e14f9ba3ac042176f1d80493173659f", "dbaec8cf1a5cf21b7bc7a73fc9d122b65e14f9ba3ac042176f1d80493173659f", "dbaec8cf1a5cf21b7bc7a73fc9d122b65e14f9ba3ac042176f1d80493173659f", "dbaec8cf1a5cf21b7bc7a73fc9d122b65e14f9ba3ac042176f1d80493173659f", "dbaec8cf1a5cf21b7bc7a73fc9d122b65e14f9ba3ac042176f1d80493173659f", "dbaec8cf1a5cf21b7bc7a73fc9d122b65e14f9ba3ac042176f1d80493173659f", "336054be1bb797141ba2170b04a0740599bd647b2f5edb2c6b242159b47b79b2", "336054be1bb797141ba2170b04a0740599bd647b2f5edb2c6b242159b47b79b2", "336054be1bb797141ba2170b04a0740599bd647b2f5edb2c6b242159b47b79b2", "336054be1bb797141ba2170b04a0740599bd647b2f5edb2c6b242159b47b79b2", "336054be1bb797141ba2170b04a0740599bd647b2f5edb2c6b242159b47b79b2", "8d10ca3e562bd9ba68713521056c0e4100a7e10161dd87a6e62fcadc5fe3b262", "8d10ca3e562bd9ba68713521056c0e4100a7e10161dd87a6e62fcadc5fe3b262", "8d10ca3e562bd9ba68713521056c0e4100a7e10161dd87a6e62fcadc5fe3b262", "8d10ca3e562bd9ba68713521056c0e4100a7e10161dd87a6e62fcadc5fe3b262", "8d10ca3e562bd9ba68713521056c0e4100a7e10161dd87a6e62fcadc5fe3b262", "8d10ca3e562bd9ba68713521056c0e4100a7e10161dd87a6e62fcadc5fe3b262", "abf348bc9d426f653e108f927a21c5a02c7576e355534b7b8952327966e5e0a4", "abf348bc9d426f653e108f927a21c5a02c7576e355534b7b8952327966e5e0a4", "abf348bc9d426f653e108f927a21c5a02c7576e355534b7b8952327966e5e0a4", "abf348bc9d426f653e108f927a21c5a02c7576e355534b7b8952327966e5e0a4", "abf348bc9d426f653e108f927a21c5a02c7576e355534b7b8952327966e5e0a4"];
  assert.equal(poses.length,expected.length);
  poses.forEach((p,i)=>{const ras=new R.Ras(R.W,R.H);R.paint(ras,p,U,{});assert.equal(crypto.createHash('sha256').update(Buffer.from(ras.u.buffer)).digest('hex'),expected[i],`cel ${i}`);});
});
