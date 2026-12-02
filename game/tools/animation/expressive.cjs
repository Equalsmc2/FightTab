'use strict';
// Read-only generator: returns normal editable Motion API drafts, never writes game files.
const A=require('./motion-api.cjs'),H=require('./hitbox-rig.cjs'),S=require('./studio-core.js'),F=globalThis.FT,C=F.CanaryAnim,R=F.CharReforged;
const limits={poseWeight:[0,.85],timeWarp:[-.55,.55],jointDelay:[0,.55],overshoot:[0,8],contactLock:[0,.8]};
function catalog(){return {limits,profiles:C.expressiveProfiles,moves:Object.fromEntries(Object.entries(F.fighters.canary.moves).map(([id,m])=>[id,{name:m.name,profile:C.expressiveProfile(m)}])),note:'Contact emphasis slows the striking joint clock; hard hand/foot locks remain the existing schema 2 locks. Overshoot is a bounded follow-through angle bias. First contact and authored keys are unchanged.'};}
function preset({id,profile={}}){const m=F.fighters.canary.moves[id];if(!m)throw Error('unknown move');if(!profile||typeof profile!=='object'||Array.isArray(profile))throw Error('profile must be an object');const settings=C.expressiveProfile(m,profile),recipe=H.preset({id});
 // An isolated move descriptor lets the preview use its own cache without modifying the live move.
 for(const k of recipe.keys){const t=k.tick,cel=C.expressiveCel(id,t,settings),f={char:'canary',state:'attack',move:id,sf:t,face:1,banner:-1,grounded:!m.air,x:0,y:0,vx:0,vy:0};let p=C.articulateHead(cel.pose,f,cel,{}),d=R.runtimeDeform(f,p);k.pose={...Object.fromEntries(Object.entries(p).filter(([key])=>S.fields.includes(key))),...(d?{deform:d}:{})};}
 recipe.name=m.name+' / expressive study';recipe.expressionProfile=settings;
 const baked=H.bake({recipe});return {profile:settings,recipe:baked.recipe,audit:A.compile(baked.recipe).audit};}
module.exports={actions:{expressive_catalog:catalog,expressive_preset:preset}};
