// Repeatable demonstration drafts. No new artwork or game patch.
const fs=require('fs'),path=require('path'),A=require('../motion-api.cjs'),W=require('../workshop.cjs');const out=__dirname;
const save=(name,r)=>{fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(r,null,2));const x=A.render(r),c=W.compile({recipe:r});x.meta.frames.forEach((f,i)=>{f.joints=c.frames[i].joints;f.hitboxes=c.frames[i].hitboxes;});x.meta.keys=r.keys.map(k=>k.tick);fs.writeFileSync(path.join(out,name+'.raw'),x.raw);fs.writeFileSync(path.join(out,name+'-frames.json'),JSON.stringify(x.meta));console.log(name,JSON.stringify(x.meta.audit));};
let original=A.preset('kick'),r=W.editKey({recipe:original,tick:9,pose:{lean:-19,yaw:-22,na:[-62,52],fa:[56,66],face:'angry'},targets:{nl:[8,22]},ease:'hold'}).recipe;
r=W.editKey({recipe:r,tick:5,pose:{face:'focus',lean:-10},ease:'hold'}).recipe;
r=W.editKey({recipe:r,tick:12,pose:{face:'angry',hd:[-8,0],flare:2},ease:'hold'}).recipe;
r=W.editKey({recipe:r,tick:14,pose:{face:'focus',flare:1}}).recipe;
r=W.smear({recipe:r,tick:11,limb:'nl',from:[65,-104],to:[101,-27],style:{kind:'ribbon',width:4,trail:1,curve:12,palette:'light'}}).recipe;
r=W.editHitboxes({recipe:r,hitboxes:[{source:0,f0:12,f1:13,x0:8,y0:-48,x1:38,y1:-19},{source:0,f0:14,f1:15,x0:9,y0:-48,x1:46,y1:-20}]}).recipe;
r.name='Workshop kick • chamber, snap, recoil';let no=W.smear({recipe:r,tick:11,remove:true}).recipe;save('original-kick',original);save('workshop-kick',r);save('without-smear',no);
