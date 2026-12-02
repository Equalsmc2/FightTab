'use strict';
// Deterministic native-render comparison. Stress fixtures are not gameplay moves.
const fs=require('node:fs'),crypto=require('node:crypto'),V=require('./volume.cjs'),M=require('./motion-api.cjs');
const stress={
 'stress-split': {duration:40,keys:[[0,0,0,0,0,0],[10,25,100,100,-75,-75],[20,65,110,110,-95,-95],[30,-25,100,100,-75,-75],[39,0,0,0,0,0]]},
 'stress-reversal': {duration:42,keys:[[0,0,10,-5,-10,0],[10,75,85,-30,-35,0],[20,-75,-35,0,85,-30],[30,75,85,-30,-35,0],[41,0,10,-5,-10,0]]},
 'stress-spins': {duration:60,keys:Array.from({length:13},(_,i)=>[Math.min(59,i*5),i*60, i%2?90:25,i%2?85:-35,-20,5])},
 'stress-tuck-stop': {duration:36,keys:[[0,0,0,0,0,0],[8,20,85,-45,90,-60],[12,40,110,-20,105,-35],[20,40,110,-20,105,-35],[26,-35,20,-40,35,-20],[35,0,0,0,0,0]]}
};
function recipe(id){if(!stress[id])return V.preset({id});const x=stress[id];return {schema:2,name:id,duration:x.duration,keys:x.keys.map(([tick,yaw,a,b,c,d])=>({tick,base:'ready',ease:'smooth',pose:{ground:false,yaw,limb3:{nl:[a,0,b,0],fl:[c,0,d,0]},nl:[a,b-a],fl:[c,d-c]}}))};}
function audit(ids){let result=[];for(const id of ids)for(const uniform of [0,1]){const r=M.render(recipe(id),uniform,2,{volume:true,spatialCloth:true});const frames=r.meta.frames.map(f=>{const c=f.secondary.skirt.collision;return {tick:f.tick,collision:c,shorts:f.secondary.skirt.coverage.visibleShorts};});result.push({id,uniform,hash:crypto.createHash('sha256').update(r.raw).digest('hex'),frames,errors:r.meta.audit.errors,warnings:r.meta.audit.warnings});}return result;}
if(require.main===module){const start=performance.now(),out=process.argv[2],ids=process.argv.slice(3);const results=audit(ids.length?ids:[...Object.keys(FT.fighters.canary.moves),'front-kick','front-kick-quarter','run','carry',...Object.keys(stress)]);fs.writeFileSync(out,JSON.stringify({elapsedMs:performance.now()-start,results}));console.log(out,results.length,performance.now()-start);
 if(process.env.FT_ASSERT_STABILITY==='1'){const baseline=require('./spatial-stability-baseline.json');for(const a of results){const b=baseline.find(x=>x.id===a.id&&x.uniform===a.uniform);if(!b||a.hash!==b.hash||a.frames.length!==b.frames||crypto.createHash('sha256').update(JSON.stringify(a.frames)).digest('hex')!==b.diagnostics||JSON.stringify(a.errors)!==JSON.stringify(b.errors)||JSON.stringify(a.warnings)!==JSON.stringify(b.warnings))throw Error('Visual or collision parity failed: '+a.id+' uniform '+a.uniform);}console.log('All selected native pixel and collision hashes match v1.15.1.');}}
module.exports={recipe,stress,audit};
