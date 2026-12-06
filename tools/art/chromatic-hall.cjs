/* Native, original hallway authoring. Emits a gated job; never publishes. */
'use strict';
const fs=require('fs'),C=require('./agent.cjs'),S=require('../../docs/js/spatial-art-core.js');
const ops=[],draw=[];
const R=(x,y,w,h,color)=>draw.push({op:'rect',args:[x,y,w,h],color});
const L=(x,y,X,Y,color)=>draw.push({op:'line',args:[x,y,X,Y],color});
const P=(points,color)=>draw.push({op:'polygon',points,color});
// Warm limewashed masonry, cool bay shadows and a school-color glazed dado.
R(0,42,1494,582,'#a9c1b4');R(0,42,1494,146,'#729496');
R(0,178,1494,5,'#e4d9b1');R(0,183,1494,3,'#7b9691');
R(0,186,1494,302,'#b8c9ae');R(0,488,1494,134,'#336a7d');
R(0,484,1494,3,'#e5bd76');R(0,487,1494,3,'#2e5362');
for(let y=505;y<620;y+=29){R(0,y,1494,1,'#325b68');for(let x=(y%2?18:54);x<1490;x+=72){R(x,y-15,1,15,'#36616e');R(x+1,y-14,1,14,'#4f8290');}}
// Sparse material wear clusters follow the block courses; no blanket speckle noise.
for(const [x,y,w] of [[47,230,14],[85,234,7],[329,308,18],[366,311,8],[572,216,13],[624,390,12],[880,238,16],[1094,381,11],[1240,282,19],[1281,285,7],[1398,210,12]])R(x,y,w,1,'#b9c3a9');
for(const x of [25,312,672,1032,1472]){R(x,43,10,579,'#829f98');R(x+2,44,5,578,'#e0d9b6');R(x+7,44,2,578,'#a6b6a2');R(x-3,45,16,5,'#e8dbb4');}
// Recessed architectural head/sill below the original upper windows.
for(const x of [60,420,780,1140]){R(x-10,168,162,5,'#6c8b87');R(x-6,168,152,2,'#e9dbad');R(x-8,172,158,3,'#abc1ae');}
// Receding terrazzo plane; same Spatial Construction projection and original floor.
const g=S.floorGrid(0,688,1494,240,64),colors=['#b9b99e','#c5c5a9','#aaaF9b'];
R(0,622,1494,66,'#b9bba2');
for(let i=0;i<3;i++){
 const hi=Math.round(g.rows[i].y),lo=Math.round(g.rows[i+1].y);
 R(0,lo,1494,hi-lo,colors[i]);R(0,lo,1494,1,'#7b9690');
 for(let n=-2;n<24;n++){
  const x=n*64+(i%2)*32,at=y=>x+g.shift*(688-y)/(688-g.back),a=at(lo),b=at(hi);
  if(a>=0&&a<1494&&b>=0&&b<1494)L(Math.round(a),lo,Math.round(b),hi,'#8d9f92');
  if(a>=0&&a<1478){R(Math.round(a)+12,lo+9,3,1,'#dad5b3');R(Math.round(a)+16,lo+12,2,1,'#9ea996');}
 }
}
R(0,622,1494,3,'#284f5d');R(0,625,1494,2,'#e4c388');
R(0,679,1494,4,'#366371');R(0,683,1494,2,'#e4bd79');R(0,686,1494,2,'#294956');
// Retain the original fixed windows, hanging lamp silhouettes, signage and honor roll.
for(const x of [60,420,780,1140])R(x-19,39,180,129,null);
for(const x of [244,724,1204])R(x,0,55,82,null);
R(732,179,246,43,null);R(720,258,188,19,null);R(910,280,178,65,null);
R(11,461,43,23,null);R(1438,461,47,23,null);
// Preserve the existing visible ceiling material and its cross sections.
R(0,0,1494,43,null);
// Split at native texel boundaries, respecting Studio's 512x512 sprite limit.
for(let cy=0;cy<2;cy++)for(let cx=0;cx<3;cx++){
 const key=`hall-plane-${cx}-${cy}`,ox=cx*498,oy=cy*344;
 ops.push({op:'asset.create',library:'room',key,w:498,h:344});
 for(const d of draw){
  let minx,miny,maxx,maxy;
  if(d.args){const a=d.args;if(d.op==='rect'){[minx,miny]=a;maxx=a[0]+a[2];maxy=a[1]+a[3];}else{minx=Math.min(a[0],a[2]);maxx=Math.max(a[0],a[2]);miny=Math.min(a[1],a[3]);maxy=Math.max(a[1],a[3]);}}
  else{minx=Math.min(...d.points.map(p=>p[0]));maxx=Math.max(...d.points.map(p=>p[0]));miny=Math.min(...d.points.map(p=>p[1]));maxy=Math.max(...d.points.map(p=>p[1]));}
  if(maxx<ox||minx>ox+498||maxy<oy||miny>oy+344)continue;
  const q={...d,library:'room',key};
  if(d.args)q.args=d.args.map((n,i)=>i<2?n-(i===0?ox:oy):d.op==='line'?n-(i===2?ox:oy):n);
  if(d.points)q.points=d.points.map(([x,y])=>[x-ox,y-oy]);ops.push(q);
 }
 ops.push({op:'item.add',room:'main-hall',id:key,set:{asset:key,x:ox/2,y:oy/2,w:249,h:172,layer:'back'}});
}
// Pressed painted steel: bevels, ventilation groups, recessed handles and selective wear.
const key='hall-locker-bank';ops.push({op:'asset.create',library:'room',key,w:478,h:158});
const A=(op,o)=>ops.push({op,library:'room',key,...o});
const r=(x,y,w,h,color)=>A('rect',{args:[x,y,w,h],color});
const p=(points,color)=>A('polygon',{points,color});
p([[0,14],[18,2],[478,2],[460,14]],'#6aadb0');p([[460,14],[478,2],[478,145],[460,157]],'#264958');
r(0,14,460,143,'#264e5e');r(1,15,459,2,'#a1c8bd');r(0,155,460,3,'#253f4c');
for(let n=0;n<13;n++){
 const x=2+n*35,w=n===12?36:33,base=n%5===0?'#448891':n%5===3?'#397b87':'#3d828e';
 r(x,18,w,134,base);r(x,18,1,134,'#a0c7bb');r(x+w-2,19,2,132,'#285465');
 r(x+3,22,w-7,16,'#376d7b');
 for(const y of [25,29,33]){r(x+5,y,w-11,1,'#254d5c');r(x+5,y+1,w-11,1,'#619b9f');}
 r(x+8,45,14,5,'#2e5967');r(x+9,46,12,2,'#c8c9ab');
 r(x+w-10,72,6,16,'#284c59');r(x+w-9,73,1,13,'#b8cfc0');r(x+w-6,75,2,8,'#8bb6b0');
 r(x+4,145,w-10,1,'#61989c');
 if([1,7,10].includes(n)){r(x+5,58,7,10,['#d4b478','#bd6d60','#c2c7a6'][n%3]);r(x+6,59,5,1,'#f0d79e');}
 if(n%4===2){r(x+4,128,7,1,'#7ba9a7');r(x+5,131,3,1,'#285465');}
}
ops.push({op:'item.add',room:'main-hall',id:'lockers-west',set:{asset:key,x:20,y:253,w:239,h:79,layer:'detail'}});
ops.push({op:'item.add',room:'main-hall',id:'lockers-east',set:{asset:key,x:497,y:253,w:239,h:79,layer:'detail'}});
// Rich wood/brass/glass palette on the existing, footprint-locked trophy cabinet.
ops.push({op:'palette.map',library:'room',key:'case',colors:{'#796754':'#365160','#a99171':'#d9b06e','#969184':'#526e74','#7d9291':'#346d7b','#b3bcae':'#7ba5a2','#c0cbc0':'#cee1ce','#a5b7b2':'#5a8f95','#d7c99b':'#ffe4a0','#c2aa71':'#e2ae54','#bba069':'#c98e3e','#8d7861':'#9a633d','#b9b4a0':'#efe1b7','#6a7c78':'#355a69'}});
ops.push({op:'palette.map',library:'room',key:'notice',colors:{'#6e6457':'#3b5f66','#b59874':'#ddb477','#a88966':'#b48250','#8f8777':'#846346','#91685b':'#b36355','#c3cbb8':'#bdcbb1','#e8dfc9':'#f5e5bc','#92795f':'#805c42','#9daeb9':'#78a9b6','#7f8073':'#526f68','#a19c88':'#a89a72','#e0ca92':'#edc775','#c3b0a2':'#d29878'}});
ops.push({op:'item.set',room:'main-hall',id:'bulletin',set:{asset:'notice',topColor:'#efc88a',sideColor:'#526f69'}});
// A wall-mounted wayfinding plate, using original three-by-five pixel lettering.
const sign='hall-wayfinding';ops.push({op:'asset.create',library:'room',key:sign,w:260,h:60});
for(const [a,c] of [[[3,3,257,57],'#6e908b'],[[0,0,257,57],'#315866'],[[2,2,253,2],'#a6c4b7'],[[4,5,249,15],'#234653'],[[4,21,249,1],'#bca675']])ops.push({op:'rect',library:'room',key:sign,args:a,color:c});
const font={M:['101','111','111','101','101'],A:['010','101','111','101','101'],I:['111','010','010','010','111'],N:['101','111','111','111','101'],H:['101','101','111','101','101'],L:['100','100','100','100','111'],G:['111','100','101','101','111'],Y:['101','101','010','010','010'],C:['111','100','100','100','111'],S:['111','100','111','001','111'],'1':['010','110','010','010','111'],'4':['101','101','111','001','001'],' ':['000','000','000','000','000']};
for(const [text,x,y,color] of [['MAIN HALL',12,8,'#efd297'],['GYM',28,33,'#e6ddbd'],['CLASS 114',122,33,'#e6ddbd']]){
 const rows=Array.from({length:5},(_,row)=>[...text].map(ch=>font[ch][row].replaceAll('1','X').replaceAll('0','.').split('').map(c=>c+c).join('')).join('..')).flatMap(row=>[row,row]);
 ops.push({op:'cluster',library:'room',key:sign,x,y,pattern:rows,colors:{X:color}});
}
ops.push({op:'polygon',library:'room',key:sign,points:[[10,38],[20,32],[20,35],[25,35],[25,41],[20,41],[20,44]],color:'#edc782'});
ops.push({op:'polygon',library:'room',key:sign,points:[[241,38],[231,32],[231,35],[226,35],[226,41],[231,41],[231,44]],color:'#edc782'});
ops.push({op:'item.add',room:'main-hall',id:sign,set:{asset:sign,x:560,y:100,w:130,h:30,layer:'detail'}});
const db=C.load(),originalCase={...db.rooms.scenes['main-hall'].items.find(q=>q.id==='case')};delete originalCase.id;
// The original cabinet stands in front of the decorative locker bank, not behind it.
ops.push({op:'item.remove',room:'main-hall',id:'case'},{op:'item.add',room:'main-hall',id:'case',set:originalCase});
const job={ops};job.expect=C.report(db,C.plan(db,job)).sourceHash;
fs.writeFileSync(__dirname+'/jobs/hall-noon.json',JSON.stringify(job,null,2)+'\n');console.log(JSON.stringify({operations:ops.length}));
