/* Material-specific finish pass. Original silhouettes, layers, dimensions and stats retained. */
'use strict';
const fs=require('fs'),C=require('./agent.cjs'),A=require('./studio.cjs'),Color=require('./aesthetic-color.cjs');
const db=C.load(),ops=[],rows=[];
const locker={'#526c81':'#3d7e88','#344b60':'#2d5667','#637e91':'#548f96','#425c71':'#326c7b','#344958':'#294e5e','#8da4af':'#7eadaf','#9aafbb':'#9abeb5','#a1b5bb':'#abd0c0','#c0c6c0':'#d2d7b6','#dad7bd':'#eed9aa','#777a70':'#526d6b','#9baab0':'#87b0ae'};
for(const [key,a]of Object.entries(db.props)){
 if(key.startsWith('decor:'))continue;
 const kind=key.split(':')[0],wood=['desk','bookcart'].includes(kind),paper=kind==='book',painted=['vending','chair','toolbox'].includes(kind),safety=kind==='cone';
 const params=wood?{contrast:1.18,chroma:1.28,shadowHue:25,highlightHue:75,hueMix:.035}:paper?{contrast:1.1,chroma:1.17,hueMix:.015}:safety?{contrast:1.12,chroma:1.12,shadowHue:20,highlightHue:70,hueMix:.02}:painted?{contrast:1.17,chroma:1.24,shadowHue:245,highlightHue:75,hueMix:.035}:{contrast:1.18,chroma:1.16,shadowHue:240,highlightHue:75,hueMix:.055};
 let changed=0;
 for(let layer=0;layer<a.layers.length;layer++){
  const colors={};
  for(const color of new Set(a.layers[layer].pixels.filter(Boolean))){
   const [light,u,v]=Color.toLab(color),chroma=Math.hypot(u,v);
   // Keep dark outlines exactly as authored, instead of bleaching silhouettes.
   if(light<.33)continue;
   let next=Color.grade(color,params);
   // Neutral steel gets a small cool cast in shade and warm edge light; wood pigments stay warm.
   if(chroma<.028&&kind!=='book'&&kind!=='cone'){
    const [l]=Color.toLab(next);next=Color.color(l,light<.7?.025:.018,light<.7?225:85);
   }
   if(key==='locker'&&locker[color])next=locker[color];
   if(next!==color){colors[color]=next;changed++;}
  }
  if(Object.keys(colors).length)ops.push({op:'palette.map',library:'prop',key,layer,colors});
 }
 rows.push({key,size:[a.w,a.h],material:wood?'wood / steel':paper?'paper / cloth':safety?'safety enamel':painted?'painted steel':'brushed metal',mappedLayerColors:changed});
}
// A few controlled specular marks, confined to existing opaque metal faces.
const marks={trashcan:[[14,15],[14,16],[14,17],[14,18],[14,21],[14,22],[14,23]],'vending:0':[[7,18],[7,19],[7,20],[7,24],[7,25]],'vending:1':[[7,18],[7,19],[7,20],[7,24],[7,25]]};
for(const [key,points]of Object.entries(marks)){
 const a=db.props[key],flat=A.flatten(a);
 for(const [x,y]of points){const old=flat[y*a.w+x];if(old&&Color.toLab(old)[0]>.35)ops.push({op:'pixel',library:'prop',key,layer:2,args:[x,y],color:key==='trashcan'?'#bfd3c9':'#d9ab8c'});}
}
// Shared foliage: a readable leaf silhouette and fired-clay pot in both finished school rooms.
ops.push({op:'palette.map',library:'room',key:'plant',colors:{'#718b74':'#3f8062','#9bab85':'#94b96d','#68806b':'#2e6153','#b69474':'#c28c58','#9a7760':'#835841','#c3a084':'#e4b47a'}});
const job={ops},p=C.plan(db,job);job.expect=C.report(db,p).sourceHash;
for(const {key}of rows){const a=db.props[key],b=p.next.props[key];if(a.w!==b.w||a.h!==b.h||JSON.stringify(A.flatten(a).map(Boolean))!==JSON.stringify(A.flatten(b).map(Boolean)))throw Error('Frame/alpha changed: '+key);if(JSON.stringify(A.inspect(key,a).physics)!==JSON.stringify(A.inspect(key,b).physics))throw Error('Stats changed: '+key);}
fs.writeFileSync(__dirname+'/jobs/shared-materials-final.json',JSON.stringify(job,null,2)+'\n');
fs.writeFileSync('review/chromatic-props/material-manifest.json',JSON.stringify({props:rows,framesAndAlphaAndStatsUnchanged:true,operations:ops.length},null,2));console.log(JSON.stringify({props:rows.length,operations:ops.length}));
