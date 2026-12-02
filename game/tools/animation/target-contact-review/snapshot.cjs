'use strict';
// Digest authoritative collision/pose data for unaffected attacks; run on the
// original release to establish the preservation baseline.
const H=require('../hitbox-rig.cjs'), A=require('../motion-api.cjs'), FT=globalThis.FT, crypto=require('crypto');
const ids=['5M','8H','acH2','ajM2','liftPalm'];const result={};
for(const [id,m] of Object.entries(FT.fighters.canary.moves)){
 if(ids.includes(id))continue;
 const r=H.preset({id}), frames=A.compile(r).frames;
 result[id]=crypto.createHash('sha256').update(JSON.stringify([m,frames.map(f=>f.pose),r.bindings])).digest('hex');
}
console.log(JSON.stringify(result,null,2));
