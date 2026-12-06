/* 2.5D treatment for the layered interiors (bathroom, custodial closet).
   Reuses the existing spatial tools: projected floor plane, ceiling cutaway, oblique box faces, window recesses,
   window light beams and dynamic floor shadows. These are synthetic scenes (code, not room-library entries):
   the flat wall art stays in the art library; everything with depth is projected at bake time. */
(function(g){'use strict';
const FT=g.FT||(g.FT={});
// Palettes override the hall-beige defaults in RoomArt.volumeBase / volumeRecess.
const PAL={
  bathroom:{floor:['#536b68','#5d7774','#42595a','#6b8582'],skirt:['#2f4c47','#9bb9aa'],ceil:['#526764','#3b4f4c','#c3d2b6'],beam:['#4a625f','#6f8d86'],recess:['#3d5b60','#8fb0a6','#cfe0d3','#5a7d7b'],grid:30},
  vent:{floor:['#6d787e','#78848a','#47535a','#8a979d'],skirt:['#3a454b','#a9b8bf'],ceil:['#566269','#3e4a50','#aebcc2'],beam:['#434f55','#6a767d'],recess:['#2f3b3f','#6f8189','#9db3bf','#3d4d58'],grid:24,ceilDepth:5},
  custodial:{floor:['#716f64','#7b786c','#4a4b45','#8a867a'],skirt:['#3b4543','#8c8f7b'],ceil:['#3b4543','#2c3331','#8c8f7b'],beam:['#38413f','#5b6460'],recess:['#2f3b3f','#6f8189','#9db3bf','#3d4d58'],grid:40}
};
const scenes={
  bathroom:{theme:'bathroom',world:'any',light:'noon',pal:PAL.bathroom,bounds:[0,0,600,240],
    spatial:{floor:240,sunAngle:.25,windows:[25,227,430].map((x,i)=>({id:'frost-'+i,x,y:30,w:145,h:35,cols:4})),occluders:[{x:211,y:115,w:142,h:81},{x:406,y:115,w:165,h:108}]},
    volume:{floorDepth:66,windowDepth:10,furnitureDepth:20,columns:[]},items:[]},
  custodial:{theme:'custodial',world:'any',light:'noon',pal:PAL.custodial,bounds:[0,0,400,300],
    spatial:{floor:300,sunAngle:.25,windows:[{id:'frost-0',x:84,y:44,w:56,h:28,cols:2}],occluders:[{x:133,y:100,w:100,h:189},{x:260,y:167,w:93,h:122}]},
    volume:{floorDepth:100,windowDepth:9,furnitureDepth:22,columns:[]},items:[]}
};
// Furniture with real depth: [x,y,w,h, topColor, sideColor, railColor, depthScale] in room art units (front face is in the flat art).
const BOXES={
  bathroom:[[211,186,142,10,'#cfe3da','#3d5b60','#8fb0a6',.7],[406,115,80,108,'#b4c7b9','#3d5c59','#6f8c83',.6],[493,115,80,108,'#b4c7b9','#3d5c59','#6f8c83',.6]],
  custodial:[[133,100,100,189,'#b6c7cf','#2a373f','#6a808c',.9],[260,167,93,122,'#b6c7cf','#2a373f','#6a808c',.8],[0,196,42,100,'#566a72','#1d2629','#3a4a52',.7]]
};
const interior=r=>!!(r&&r.layer&&(scenes[r.theme]||r.theme==='vent'));
// Ducts share one theme but differ per room: each grate is a light anchor over its own x.
const ductCache=new Map();
function sceneFor(r){if(r.theme!=='vent')return scenes[r.theme];let s=ductCache.get(r.id);if(s)return s;
  const w=(r.x1-r.x0)/1.5,h=(r.y1-r.y0)/1.5,wins=(FT.campus?.vents||[]).filter(v=>v.duct.room===r.id).map(v=>({id:'grate-'+v.id,x:(v.x-r.x0)/1.5-14,y:7,w:28,h:3,cols:1}));
  s={theme:'vent',world:'any',light:'noon',pal:PAL.vent,bounds:[0,0,w,h],spatial:{floor:h,sunAngle:.25,windows:wins,occluders:[]},volume:{floorDepth:22,windowDepth:0,furnitureDepth:0,columns:[]},items:[]};ductCache.set(r.id,s);return s;}
// Floor plane + ceiling cutaway. Custodial art leaves the floor/ceiling bands empty, so this runs before the wall art;
// the bathroom art carries its own bands, so this covers them after it.
function base(pen,Q,r){if(interior(r))FT.RoomArt?.volumeBase?.(pen,Q,r);}
function after(pen,Q,r){if(!interior(r)||r.theme==='vent')return;const s=scenes[r.theme];
  for(const a of s.spatial.windows)FT.RoomArt?.volumeRecess?.(pen,Q,r,Q.L+a.x,Q.T+a.y,a.w,a.h);
  for(const [x,y,w,h,top,side,rail,k] of BOXES[r.theme])FT.RoomArt?.volumeBox?.(pen,r,Q.L+x,Q.T+y,w,h,[top,side,rail],k);}
FT.InteriorArt={scenes,PAL,BOXES,interior,sceneFor,base,after};
if(typeof module==='object')module.exports=FT.InteriorArt;
})(globalThis);
