/* Original after-school room artwork. Run on the approved hallway base. */
'use strict';
const fs=require('fs'),C=require('./agent.cjs'),S=require('../../docs/js/spatial-art-core.js');
const ops=[],draw=[];
const R=(x,y,w,h,color)=>draw.push({op:'rect',args:[x,y,w,h],color});
const L=(x,y,X,Y,color)=>draw.push({op:'line',args:[x,y,X,Y],color});
const P=(points,color)=>draw.push({op:'polygon',points,color});
R(0,74,1494,614,'#84a18a');R(0,74,1494,114,'#234552');
R(0,188,1494,4,'#d5bc84');R(0,192,1494,3,'#52736f');
// Warm wood dado and quiet green plaster around the social and interaction spaces.
R(0,546,1494,78,'#6f503f');R(0,546,1494,3,'#edc58a');R(0,549,1494,2,'#4e4c43');
for(let x=15;x<1490;x+=64){R(x,556,50,60,'#b1834f');R(x,556,50,2,'#b99161');R(x,558,2,56,'#bd9564');R(x+48,558,2,56,'#624e40');R(x+4,613,44,2,'#71523f');}
for(const x of [28,310,790,1472]){R(x,74,7,472,'#5b8077');R(x+2,76,2,470,'#acc0a2');}
for(const [x,y,w] of [[47,338,15],[75,340,6],[334,361,16],[732,392,12],[935,224,17],[1376,358,12],[1420,209,8]])R(x,y,w,1,'#789485');
// Floor joints follow the same oblique projection as the original room, at y=688.
const g=S.floorGrid(0,688,1494,232,48),floor=['#af7c47','#c39252','#8b6144'];
for(let i=0;i<3;i++){
 const hi=Math.round(g.rows[i].y),lo=Math.round(g.rows[i+1].y);R(0,lo,1494,hi-lo,floor[i]);R(0,lo,1494,1,'#5e4d43');R(0,lo+1,1494,1,'#d0a774');
 for(let n=-2;n<33;n++){
  const x=n*48+(i%2)*24,at=y=>x+g.shift*(688-y)/(688-g.back),a=at(lo),b=at(hi);
  if(a>=0&&a<1494&&b>=0&&b<1494)L(Math.round(a),lo,Math.round(b),hi,'#75543f');
  if(a>0&&a<1470){R(Math.round(a)+9,lo+8,12,1,'#be9460');R(Math.round(a)+13,lo+11,5,1,'#896246');}
 }
}
R(0,624,1494,2,'#3e5551');R(0,626,1494,1,'#d9b97b');R(0,685,1494,3,'#4a443d');
// Original tool board: intentional clusters and generous gaps, at its old footprint.
R(98,402,406,164,'#3d5654');R(100,404,400,160,'#b78b57');R(102,406,396,2,'#e5bf81');
for(let y=418;y<556;y+=20)for(let x=114;x<490;x+=28)R(x,y,2,2,'#9d784c');
for(const [x,h,col] of [[120,36,'#b75f47'],[181,52,'#547e8a'],[240,36,'#d2b261'],[300,60,'#6d9480'],[361,42,'#b66f57']]){
 R(x,421,5,h,'#52675e');R(x-1,422,7,12,col);R(x-5,421+h,15,6,col);R(x-4,422+h,12,1,'#e2c58a');
}
// A wound extension lead and small storage bins provide a believable workshop cluster.
for(let i=0;i<4;i++){R(423+i*3,458+i*3,34-i*6,2,'#836246');R(423+i*3,482-i*3,34-i*6,2,'#d8b675');L(423+i*3,460+i*3,423+i*3,481-i*3,'#d8b675');L(456-i*3,460+i*3,456-i*3,481-i*3,'#836246');}
for(let i=0;i<4;i++){R(122+i*37,536,31,21,['#426b74','#ae6651','#bb9b60','#607d6e'][i]);R(126+i*37,540,23,5,'#e9d6a5');R(127+i*37,542,15,1,'#7b795d');}
// Workbench/contact plane remains at the original platform coordinates.
P([[374,568],[386,560],[678,560],[666,568]],'#deb57c');R(374,568,292,7,'#b58453');R(374,568,292,2,'#f0cc91');R(374,575,292,3,'#4c4c44');
R(382,578,6,86,'#4c6362');R(382,578,2,84,'#9ab0a0');R(650,578,6,86,'#4c6362');R(650,578,2,84,'#9ab0a0');L(387,640,650,640,'#6d8578');
R(414,550,51,17,'#3e646e');R(416,551,47,2,'#8db3ab');R(430,551,15,6,'#e6c37e');
R(534,532,42,32,'#4c5f62');R(536,534,38,26,'#e8d6ab');R(540,537,29,19,'#335567');R(542,539,25,1,'#80aaa7');R(552,560,13,4,'#bdac89');
// Keep the small stationary lab cart at its old painted position, with better metal volume.
P([[660,608],[679,597],[799,597],[780,608]],'#bbc4aa');P([[780,608],[799,597],[799,637],[780,648]],'#50686b');R(660,608,120,40,'#849a91');R(660,608,120,2,'#d1d2b3');R(672,572,60,36,'#345566');R(678,578,16,12,'#e6bd6e');
for(const x of [668,760]){R(x,644,12,12,'#35464c');R(x+2,642,8,16,'#35464c');R(x+4,646,4,5,'#798c83');}
// Large matte club board, replacing only the old decorative drivetrain drawing.
R(816,240,330,168,'#3a5555');R(818,242,326,164,'#d6ad73');R(822,246,318,152,'#335b56');R(824,248,314,2,'#62877a');R(816,404,334,4,'#a17a50');
for(const [x,y,w,c] of [[841,262,104,'#e7d9b0'],[841,267,72,'#a6bfa2'],[841,293,56,'#c4d3ae'],[841,314,89,'#c4d3ae'],[841,335,75,'#c4d3ae'],[841,356,100,'#c4d3ae']])R(x,y,w,2,c);
for(const y of [294,315,336,357]){R(832,y,4,4,'#d5bd80');}
// An original chalk route doodle gives the board character without adding UI.
L(984,298,1015,279,'#e0c282');L(1015,279,1052,307,'#e0c282');L(1052,307,1094,286,'#e0c282');L(984,298,1002,340,'#9ebba6');L(1002,340,1053,352,'#9ebba6');L(1053,352,1094,327,'#9ebba6');
for(const [x,y] of [[984,298],[1015,279],[1052,307],[1094,286],[1002,340],[1053,352],[1094,327]]){R(x-2,y-2,5,5,'#d8d7ac');R(x-1,y-1,3,3,'#56766a');}
// Component drawers retain their existing footprint beneath that board.
for(let j=0;j<3;j++)for(let i=0;i<6;i++){const x=934+i*36,y=424+j*28;R(x,y,32,24,['#507f8b','#b36957','#b59a60'][j]);R(x+1,y,30,2,'#d8c69a');R(x+5,y+5,22,7,'#ece0b7');R(x+8,y+16,16,2,'#455e5b');}
// Existing freight-lift shaft silhouette stays clearly industrial and uncluttered.
R(1200,74,168,614,'#29434d');R(1200,74,5,614,'#8ca49a');R(1363,74,5,614,'#293e49');
for(let y=91;y<682;y+=44){R(1205,y,158,2,'#2e454e');R(1205,y+2,158,1,'#5d7778');}
for(const x of [1215,1278,1343])R(x,77,2,603,'#4d696c');
// Clipped native chunks: bounded authoring work, no pixel resampling.
for(let cy=0;cy<2;cy++)for(let cx=0;cx<3;cx++){
 const key=`club-plane-${cx}-${cy}`,ox=cx*498,oy=cy*344;ops.push({op:'asset.create',library:'room',key,w:498,h:344});
 for(const d of draw){const q={...d,library:'room',key};
  if(d.op==='rect'){
   const [x,y,w,h]=d.args,l=Math.max(x,ox),t=Math.max(y,oy),r=Math.min(x+w,ox+498),b=Math.min(y+h,oy+344);if(r<=l||b<=t)continue;q.args=[l-ox,t-oy,r-l,b-t];
  }else if(d.args){const a=d.args;if(Math.max(a[0],a[2])<ox||Math.min(a[0],a[2])>=ox+498||Math.max(a[1],a[3])<oy||Math.min(a[1],a[3])>=oy+344)continue;q.args=[a[0]-ox,a[1]-oy,a[2]-ox,a[3]-oy];}
  else{if(Math.max(...d.points.map(p=>p[0]))<ox||Math.min(...d.points.map(p=>p[0]))>=ox+498||Math.max(...d.points.map(p=>p[1]))<oy||Math.min(...d.points.map(p=>p[1]))>=oy+344)continue;q.points=d.points.map(([x,y])=>[x-ox,y-oy]);}
  ops.push(q);
 }
 ops.push({op:'item.add',room:'clubroom',id:key,set:{asset:key,x:ox/2,y:oy/2,w:249,h:172,layer:'back'}});
}
// Editable material palettes on the existing retro equipment.
for(const [key,colors] of Object.entries({
 'light-fixture':{'#777e78':'#425a5b','#7e8984':'#6e8981','#c5c9b2':'#d3c69a','#f4e8ba':'#fff0be','#a3a795':'#a1b096'},
 'shelf-club':{'#9c9977':'#b99863','#d6c2a3':'#eed1a0','#a68576':'#b86e56','#797f8e':'#557d8d','#c4b395':'#c9b777','#9c8b73':'#93805a','#b7a88b':'#c4b58a','#716f65':'#405e5a','#bd9c77':'#d0a16b','#7a6050':'#654d42'},
 'crt-station':{'#5e6064':'#3b5259','#a6a7a0':'#d9d2ac','#4c625d':'#294d4e','#91a79b':'#93bda2','#718f84':'#568c79','#777b78':'#8b9b89','#a8b992':'#d5e5a7','#858a83':'#617c72','#a9a798':'#c5c19d','#877568':'#a57950','#b29b7c':'#e0b576','#554f51':'#344851','#776b63':'#6c5e49','#947f6b':'#b48c5c','#6f6259':'#4d5249'},
 'cable':{'#797674':'#355159','#6b6260':'#283d47','#8b7b6c':'#a18a63','#74706d':'#537571'}
}))ops.push({op:'palette.map',library:'room',key,colors});
// After-school pennant; a new sprite preserves native texel scale at its existing placement.
const banner='club-after-school';ops.push({op:'asset.create',library:'room',key:banner,w:200,h:50});
for(const [a,c] of [[[0,0,200,44],'#315c62'],[[1,1,198,2],'#ebc88d'],[[0,44,200,3],'#203f4a'],[[4,4,2,36],'#749c91'],[[194,4,4,36],'#234b55']])ops.push({op:'rect',library:'room',key:banner,args:a,color:c});
const font={A:['010','101','111','101','101'],F:['111','100','110','100','100'],T:['111','010','010','010','010'],E:['111','100','110','100','111'],R:['110','101','110','101','101'],S:['111','100','111','001','111'],C:['111','100','100','100','111'],H:['101','101','111','101','101'],O:['111','101','101','101','111'],L:['100','100','100','100','111'],' ':['000','000','000','000','000']};
const pattern=Array.from({length:5},(_,row)=>[...'AFTER SCHOOL'].map(c=>font[c][row].replaceAll('1','X').replaceAll('0','.').split('').map(v=>v.repeat(3)).join('')).join('...')).flatMap(row=>[row,row,row]);
ops.push({op:'cluster',library:'room',key:banner,x:29,y:15,pattern,colors:{X:'#f5d798'}});
ops.push({op:'item.set',room:'clubroom',id:'banner',set:{asset:banner}});
// Three small original photo prints above, clear of the live map/rules/notice panels.
const photos='club-photos';ops.push({op:'asset.create',library:'room',key:photos,w:114,h:64});
for(let i=0;i<3;i++){const x=i*38;for(const [a,c]of[[[x+2,3,33,58],'#49675f'],[[x,0,33,58],'#f0dcb0'],[[x+3,3,27,39],['#85ada7','#8a929d','#c49b6b'][i]],[[x+3,42,27,1],'#d0bb90']])ops.push({op:'rect',library:'room',key:photos,args:a,color:c});ops.push({op:'polygon',library:'room',key:photos,points:[[x+3,31],[x+13,19+i*4],[x+22,27],[x+30,19],[x+30,42],[x+3,42]],color:['#487d6b','#4d6979','#8a6855'][i]});}
ops.push({op:'item.set',room:'clubroom',id:'club-photos',set:{asset:photos,x:30,y:88,w:57,h:32,depth:0}});
const db=C.load(),job={ops};job.expect=C.report(db,C.plan(db,job)).sourceHash;fs.writeFileSync(__dirname+'/jobs/club-evening-v2.json',JSON.stringify(job,null,2)+'\n');console.log(JSON.stringify({operations:ops.length}));
