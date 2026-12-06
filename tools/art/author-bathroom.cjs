const fs=require('fs');const ops=[];let key;
function asset(k,w,h){key=k;ops.push({op:'asset.create',library:'room',key,w,h});}
function rect(x,y,w,h,color){ops.push({op:'rect',library:'room',key,args:[x,y,w,h],color});}
asset('bathroom-checkpoint',600,240);
rect(0,0,600,240,'#b9c9c3');rect(0,0,600,13,'#526764');rect(0,13,600,3,'#e9e9cf');
rect(0,105,600,118,'#67928b');
for(let y=20;y<222;y+=17)for(let x=0;x<600;x+=34){rect(x,y,33,16,y<105?'#cbd6cb':'#7ba49a');rect(x+2,y+2,29,1,y<105?'#e1e4d4':'#95b7a8');}
rect(0,103,600,5,'#315650');rect(0,108,600,2,'#c3d2b6');
rect(0,222,600,18,'#536b68');for(let x=0;x<600;x+=30){rect(x,224,28,6,'#8b9e8f');rect(x+8,232,28,7,'#71897e');}
// High frosted glass and warm fluorescent fixtures.
for(const x of [25,227,430]){rect(x,30,145,35,'#465f63');rect(x+3,33,139,28,'#a5c8c2');rect(x+5,35,135,2,'#e2eee0');for(let i=0;i<140;i+=35)rect(x+i,33,2,28,'#718f8a');}
for(const x of [190,410]){rect(x,17,90,7,'#60736c');rect(x+2,18,85,3,'#fff4ce');}
// Two porcelain sinks, mirrors, exposed chrome drains.
for(const x of [216,286]){rect(x,115,62,64,'#3d5b60');rect(x+3,118,56,57,'#b6d5ce');rect(x+6,120,2,50,'#e7f2df');rect(x+12,125,35,2,'#cedfd7');rect(x+49,133,3,28,'#c8e3d8');rect(x+25,198,5,23,'#465e62');rect(x+28,216,13,4,'#a6bdb4');rect(x-5,186,71,10,'#405958');rect(x-4,183,70,7,'#f0ead6');rect(x+1,187,60,4,'#b5c9ba');rect(x+21,179,4,6,'#e1e6d8');rect(x+21,177,13,3,'#647d7d');rect(x+23,190,3,2,'#526f6b');}
// Stall interiors: doors themselves are live breakable geometry, not baked here.
for(const x of [406,493]){rect(x,118,78,105,'#3d5c59');rect(x+6,122,66,94,'#76958b');rect(x+24,178,33,20,'#e5e4ce');rect(x+28,197,25,18,'#b5c9bb');rect(x+32,215,18,6,'#e0dfca');rect(x+20,176,40,5,'#f2efdb');rect(x+47,161,10,15,'#d3ded0');rect(x,115,80,4,'#bbccba');}
// Towel dispenser and readable wet floor staging area.
rect(363,144,22,29,'#405759');rect(365,146,18,23,'#d4dcd0');rect(368,164,12,2,'#54736e');rect(371,166,7,11,'#f1eedc');
asset('background-bathroom-door',64,110);
rect(0,0,64,110,'#31464a');rect(2,2,60,107,'#a5b7aa');rect(5,5,54,104,'#1f343a');rect(9,7,47,100,'#456c6c');rect(10,8,2,97,'#8bac9e');rect(14,17,33,23,'#243f48');rect(16,19,29,18,'#b5cfc5');rect(18,21,25,2,'#e1e9d5');rect(14,48,33,41,'#365c60');rect(15,49,30,1,'#6c9690');rect(44,56,4,11,'#bbcec0');rect(42,60,8,3,'#ece9ce');rect(10,97,45,8,'#9fae9f');rect(12,98,41,1,'#d4d8c1');
const split=[];for(const o of ops){if(o.key!=='bathroom-checkpoint'){split.push(o);continue;}for(let i=0;i<2;i++){const k='bathroom-checkpoint-'+i;if(o.op==='asset.create'){split.push({...o,key:k,w:300});continue;}const [x,y,w,h]=o.args,lo=Math.max(x,i*300),hi=Math.min(x+w,(i+1)*300);if(hi>lo)split.push({...o,key:k,args:[lo-i*300,y,hi-lo,h]});}}ops.splice(0,ops.length,...split);
fs.mkdirSync('tools/art/jobs' ,{recursive:true});fs.writeFileSync('tools/art/jobs/bathroom-checkpoint.json',JSON.stringify({ops},null,2));console.log(ops.length);
