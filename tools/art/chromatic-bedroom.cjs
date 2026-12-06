/* Original native pixel authoring recipe. Produces a reviewable agent job only.
   Publish exclusively through review-job / approve / apply --receipt. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const S=require('../../docs/js/spatial-art-core.js');
const C=require('./agent.cjs');
const ops=[],key='bedroom-morning';
const op=(kind,o)=>ops.push({op:kind,library:'room',key,...o});
const R=(x,y,w,h,color)=>op('rect',{args:[x,y,w,h],color});
const L=(x,y,X,Y,color)=>op('line',{args:[x,y,X,Y],color});
const P=(points,color)=>op('polygon',{points:points.map(p=>p.map(Math.round)),color});
const box=(x,y,w,h,d,front,top,side)=>{const f=S.boxFaces(x,y,w,h,d);P(f.side,side);P(f.top,top);R(x,y,w,h,front);};
op('asset.create',{w:534,h:292});
// Blue-green painted plaster; broad planes and a quiet middle keep fighters legible.
R(0,0,534,292,'#477b7c');R(12,23,508,231,'#5a9690');
P([[12,23],[520,23],[520,54],[176,54],[176,91],[12,91]],'#4b8382');
R(12,24,10,230,'#3e6c70');R(508,24,12,230,'#427b76');
// Crown, ceiling cross-section and rebated side returns at the original boundary.
R(0,0,534,12,'#364c50');R(0,1,534,2,'#a8b3a0');R(0,12,534,6,'#4a6463');
R(0,18,534,3,'#d4d2b1');R(0,21,534,3,'#8eab98');
for(const x of [26,190,354,518]){P([[x,1],[x+12,1],[x+19,12],[x+7,12]],'#728881');R(x,1,3,12,'#c0c5a8');}
R(0,24,12,268,'#3c5659');R(12,24,5,268,'#d0cfad');R(17,24,3,268,'#9cb39e');
R(520,24,14,268,'#385457');R(518,24,3,268,'#e0d4aa');R(514,24,4,268,'#a8b79d');
// Occasional authored plaster repairs: clusters rather than all-over noise.
for(const [x,y,w] of [[108,37,14],[118,40,6],[232,45,9],[346,158,13],[349,161,5],[282,182,8],[47,122,12],[459,183,10],[473,48,9]])R(x,y,w,1,'#518b83');
// A small cork pinboard organizes the actual calendar and pinned note overlays.
R(244,49,96,85,'#3c6465');R(242,46,96,85,'#b39162');R(243,47,93,82,'#e2bd80');R(245,49,89,78,'#a47850');
for(const [x,y,w] of [[249,54,12],[318,60,8],[251,127,18],[327,97,5],[301,120,13]])R(x,y,w,1,'#bc9362');
// Original national-park-style print: sunset, layered ridges and clear pine silhouettes.
R(408,48,78,57,'#38575e');R(406,46,78,57,'#dbb67a');R(408,48,74,53,'#f1ddaf');R(412,52,66,45,'#d77e57');
R(412,52,66,10,'#ebaa6c');R(412,62,66,8,'#df8e5d');
P([[446,55],[452,55],[456,59],[456,64],[452,68],[446,68],[442,64],[442,59]],'#ffe1a0');
P([[412,82],[419,77],[426,78],[439,69],[445,76],[450,73],[462,80],[472,74],[478,77],[478,97],[412,97]],'#6c7b86');
P([[412,92],[423,85],[436,88],[443,83],[451,89],[466,80],[478,85],[478,97],[412,97]],'#3f6473');
for(const [x,y,h] of [[416,70,25],[427,80,16],[468,73,23]]){
 L(x,y,x,y+h,'#2c505d');P([[x,y],[x-4,y+8],[x-2,y+8],[x-6,y+16],[x-2,y+15],[x-7,y+h-1],[x+6,y+h-1],[x+2,y+15],[x+5,y+16],[x+2,y+8],[x+4,y+8]],'#305563');
}
L(433,94,458,94,'#b3b88e');R(414,99,62,1,'#9c865f');
R(20,235,494,18,'#49776e');R(20,232,494,2,'#d1c6a0');R(20,234,494,2,'#375b57');
for(let x=30;x<500;x+=48){R(x,239,36,11,'#548478');R(x,239,1,11,'#6e9b87');R(x,249,36,1,'#365b56');}
// Projected walnut floor. All plank seams use the existing Spatial Construction grid.
const grid=S.floorGrid(0,292,534,128,40),fc=['#9c754e','#b68b57','#896047'];
R(20,253,494,39,'#a47a50');
for(let i=0;i<3;i++){
 const hi=Math.round(grid.rows[i].y),lo=Math.round(grid.rows[i+1].y);
 R(20,lo,494,hi-lo,fc[i]);R(20,lo,494,1,'#5c4840');R(20,lo+1,494,1,'#c29b64');
 for(let n=-2;n<15;n++){
  const x=n*40+(i%2)*20;
  const at=y=>x+grid.shift*(292-y)/(292-grid.back);
  const a=at(lo),b=at(hi);
  if(a>=20&&a<510&&b>=20&&b<510)L(Math.round(a),lo,Math.round(b),hi,'#75513c');
  if(a>20&&a<486){R(Math.round(a)+6,lo+4,13,1,i===1?'#c59c63':'#ae8656');R(Math.round(a)+9,lo+6,6,1,'#8d6748');}
 }
}
R(20,251,494,2,'#314d4d');R(20,252,494,1,'#e0c88c');R(20,290,494,2,'#513e38');
// Window recess: actual 17x37 art-unit light aperture and mullion are preserved.
R(166,153,86,94,'#426465');R(168,153,80,3,'#bdc6ac');
P([[168,157],[244,157],[240,164],[174,164]],'#2f4b54');
P([[240,164],[248,157],[248,239],[240,238]],'#a0b6a2');
R(174,164,66,74,'#f9e2a9');R(190,164,34,16,'#ffedc1');R(190,180,34,15,'#b9d6c5');
// Several scenery planes, originally authored in a few clean silhouette clusters.
P([[190,198],[196,191],[204,196],[211,187],[221,193],[224,190],[224,226],[190,226]],'#96b2b6');
P([[190,211],[199,204],[206,204],[211,210],[222,201],[224,204],[224,233],[190,233]],'#708e98');
R(197,213,18,18,'#d5b58e');P([[193,214],[205,204],[219,214]],'#626a80');R(205,216,3,7,'#9bc1b4');
P([[190,228],[194,222],[202,224],[208,219],[214,224],[224,219],[224,238],[190,238]],'#3b7167');
R(207,164,2,74,'#d8ddbd');R(209,164,1,74,'#8aa39a');R(190,202,34,2,'#d4ddc5');
L(192,170,201,180,'#fff4cf');L(193,170,202,180,'#f2efce');
R(170,238,77,4,'#eee0b3');P([[170,242],[247,242],[252,246],[174,246]],'#b6ad87');R(174,246,77,2,'#527367');
// Turned-back linen curtains; a few long fold clusters, not repeated stripes.
R(169,155,80,3,'#4c5053');R(167,154,85,1,'#ded0a5');
P([[172,158],[190,158],[190,181],[187,202],[182,221],[183,236],[172,238]],'#cebd91');
P([[173,159],[180,159],[181,198],[177,220],[179,234],[174,235]],'#f4e1ad');
P([[183,160],[188,160],[185,198],[180,220],[180,232],[178,230]],'#b7ad86');
P([[224,158],[242,158],[242,238],[231,236],[232,221],[227,202],[224,181]],'#b1b49a');
P([[227,159],[233,159],[234,191],[238,216],[239,235],[235,233],[230,211]],'#e9d8a8');
L(173,220,183,219,'#bf8a50');L(231,219,241,220,'#bf8a50');
// Small sun patch follows the real aperture's .64 slope; furniture is painted over it.
P([[190,238],[207,238],[242,290],[225,290]],'#d2ae6d');P([[209,238],[224,238],[259,290],[244,290]],'#dfbd79');
L(225,288,241,288,'#f0d18d');L(244,277,251,277,'#f4d998');
// Wardrobe: raised oak panels, violet brown end grain and stable full-sized silhouette.
box(40,164,74,124,20,'#674c3c','#d4a567','#413f45');
R(40,164,74,3,'#eed09a');R(42,167,70,118,'#b57f49');R(41,285,72,3,'#3f3e42');
R(45,170,2,112,'#dab176');R(108,170,3,113,'#77513c');R(76,168,2,115,'#4b3e3b');
for(const x of [48,82])for(const [y,h] of [[174,44],[234,45]]){
 R(x,y,24,h,'#704c3c');R(x+2,y+2,20,h-4,'#bd8b52');
 R(x+2,y+2,20,2,'#e2b779');R(x+2,y+4,2,h-7,'#d3a268');
 R(x+19,y+4,2,h-7,'#896040');R(x+4,y+h-4,16,2,'#91623e');
 L(x+8,y+8,x+8,y+h-9,'#ac7b49');L(x+11,y+12,x+11,y+24,'#c8965c');
}
R(69,226,3,9,'#423d3c');R(80,226,3,9,'#423d3c');R(69,225,2,8,'#f3d493');R(80,225,2,8,'#e3ba6d');
R(44,288,7,4,'#384548');R(103,288,7,4,'#384548');
// A closed shoebox is a character-neutral belonging, with a paper label.
box(47,153,19,10,5,'#c2c3b0','#ece1bd','#6e8a85');R(46,152,21,2,'#e8d9b1');R(53,157,7,3,'#e6dec0');
// Desk: a chamfered top, drawer reveals and the original editable CRT sprite.
box(158,244,94,5,16,'#9b663e','#e0b574','#634838');R(158,244,94,1,'#f2cf8a');R(158,248,94,2,'#423b39');
R(161,250,5,40,'#674839');R(161,250,2,38,'#b58552');
R(220,250,30,40,'#65483c');R(222,252,25,16,'#ae7746');R(222,272,25,15,'#a46d42');
for(const y of [252,272]){R(223,y,23,1,'#d8aa6a');R(224,y+2,1,12,'#c08c52');R(231,y+7,8,2,'#473e3c');R(232,y+6,6,1,'#efca86');}
R(173,260,22,30,'#c3c0a5');R(173,260,22,2,'#f3e4bc');R(176,266,16,3,'#657c7c');R(176,272,16,1,'#8e9a8b');R(190,282,2,2,'#9de2ac');
op('stamp',{x:186,y:216,source:'decor:crt',sourceLibrary:'prop'});
R(184,243,41,3,'#b7b9a0');R(186,243,37,1,'#f0e4c0');for(let x=188;x<223;x+=4)R(x,244,2,1,'#5d7775');
R(160,238,18,6,'#ccaa61');R(160,237,18,1,'#f5d994');R(161,239,16,1,'#f2d9a1');L(164,236,174,236,'#a74e43');
// Lamp stays off in the morning. Its enamel has a blue edge and a dark underside.
R(239,225,2,17,'#35464f');R(234,240,11,3,'#3e535a');
P([[232,215],[244,215],[249,222],[230,222]],'#3c7886');L(232,215,243,215,'#a9d6cd');R(231,222,17,2,'#314851');
// Desk chair occupies its original footprint and keeps the under-desk opening clear.
R(142,247,4,25,'#375568');R(142,247,4,2,'#83b3bc');R(142,270,22,4,'#3d7180');R(142,269,22,1,'#9bbfba');
R(145,274,3,18,'#38494e');R(159,274,3,18,'#38494e');L(147,285,159,285,'#68878a');
// Nightstand: warm edge light, cooler shadow plane. Clock screen is intentionally untouched in size.
box(300,252,38,38,10,'#76503c','#deb171','#4a4244');R(300,252,38,2,'#f0c584');
for(const y of [258,276]){R(303,y,32,13,'#ac7547');R(303,y,32,1,'#d4a261');R(304,y+2,1,9,'#c29055');R(315,y+5,7,2,'#e7bd79');}
R(307,236,24,16,'#b94a44');R(307,236,24,2,'#ee8870');R(309,238,20,10,'#283d43');R(309,249,4,3,'#303a3e');R(325,249,4,3,'#303a3e');R(305,232,6,5,'#e0b569');R(327,232,6,5,'#e0b569');
// Bed frame at exactly the existing mattress/platform; live covers continue to animate above it.
R(374,282,146,5,'#573f39');R(374,281,146,2,'#ad7549');R(377,287,6,5,'#30494a');R(510,287,6,5,'#30494a');
box(380,254,130,14,16,'#c4c9b2','#f4e8c3','#829b96');R(380,254,130,2,'#fff0ca');R(380,266,130,2,'#94aaa1');
R(510,228,10,54,'#70513e');R(510,228,10,2,'#dfad6a');R(510,230,2,50,'#b98854');
for(const y of [238,248,258,268])R(513,y,6,2,'#463f3f');
R(374,264,6,18,'#8b603f');R(374,264,6,2,'#e1b376');R(376,267,1,12,'#b78953');
// A patterned bedside runner occupies floor only; its long axis follows the floor projection.
P([[254,281],[358,281],[378,290],[274,290]],'#345960');
L(257,282,358,282,'#d4af74');L(274,288,374,288,'#83a799');
for(let x=274;x<354;x+=20)P([[x,284],[x+4,282],[x+9,284],[x+5,287]],'#b77f57');
// Upper shelf: book spines, potted cutting, compact blue radio, no character biography.
R(399,132,110,4,'#403f3f');R(399,132,110,1,'#e0b475');R(404,136,3,5,'#5a4a40');R(500,136,3,5,'#5a4a40');
for(const [x,w,h,c] of [[406,4,15,'#bc6650'],[411,5,18,'#d9b16d'],[417,4,12,'#4d7e89'],[422,5,17,'#6a9290'],[428,4,15,'#a16061']]){R(x,132-h,w,h,c);R(x+1,134-h,w-2,1,'#e5d3a6');}
R(451,121,12,11,'#b36d4c');R(449,120,16,2,'#e2a570');R(452,130,10,2,'#714b3b');
L(457,122,456,107,'#3e6e5e');P([[456,114],[450,109],[448,104],[454,106]],'#3c7768');P([[457,111],[461,103],[466,102],[463,108]],'#5e9d7e');
box(478,121,23,11,4,'#4f8190','#9bbdb5','#344e5c');R(480,124,8,6,'#304c5a');for(const y of [125,127,129])R(481,y,6,1,'#789b9d');R(493,124,5,4,'#d3c69e');
// Physical wall vent stays quiet and matches the new trim palette.
R(127,34,36,14,'#4e7372');R(129,36,32,10,'#9bb49d');for(const y of [38,41,44])R(133,y,24,1,'#587e79');
// Scene composition: reuse editable artwork; keep all source/physics geometry intact.
for(const id of ['cornice','left-return','right-return','desk-things','rug-perspective','bed-shadow'])ops.push({op:'item.remove',room:'bedroom',id});
ops.push({op:'item.add',room:'bedroom',id:'morning-architecture',set:{asset:key,x:686,y:14,w:267,h:146,layer:'back'}});
// Make the original landscape print an intentional warm/cool focal group.
ops.push({op:'palette.map',library:'room',key:'wall-print',colors:{'#7b6552':'#344d56','#c3aa83':'#ddb779','#e8dfc9':'#f5e0b0','#9db8ba':'#8dc2c2','#e0d5aa':'#f5c975','#6f8b86':'#427a7a','#a2ac85':'#6f9e86'}});
ops.push({op:'item.set',room:'bedroom',id:'wall-print',set:{x:759,y:40,w:38,h:33,topColor:'#e7ca90',sideColor:'#456260',depth:2}});
ops.push({op:'item.set',room:'bedroom',id:'calendar',set:{x:811,y:54,topColor:'#ddc99c',sideColor:'#4a6966',depth:2}});
ops.push({op:'item.set',room:'bedroom',id:'pinned-note',set:{x:835,y:40}});
// The studio limits a sprite to 512 texels. Split the 534-texel room without rescaling.
const split=[];for(const o of ops){
 if(o.key===key&&o.op==='asset.create'){split.push({...o,w:512},{...o,key:key+'-return',w:22});continue;}
 if(o.key===key){split.push(o);let right=false,extra={...o,key:key+'-return'};
  if(o.args){const a=o.args;if(o.op==='rect')right=a[0]+a[2]>=512;else if(o.op==='line')right=Math.max(a[0],a[2])>=512;extra.args=a.map((n,i)=>(i===0||(o.op==='line'&&i===2))?n-512:n);}
  else if(o.points){right=Math.max(...o.points.map(p=>p[0]))>=512;extra.points=o.points.map(([x,y])=>[x-512,y]);}
  if(right)split.push(extra);continue;
 }
 if(o.op==='item.add'&&o.id==='morning-architecture'){split.push({...o,set:{...o.set,w:256}},{...o,id:'morning-return',set:{...o.set,asset:key+'-return',x:942,w:11}});continue;}
 split.push(o);
}
const db=C.load(),job={ops:split};job.expect=C.report(db,C.plan(db,job)).sourceHash;
const out=path.join(__dirname,'jobs');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'bedroom-morning.json'),JSON.stringify(job,null,2)+'\n');
console.log(JSON.stringify({operations:split.length,job:'tools/art/jobs/bedroom-morning.json'}));
