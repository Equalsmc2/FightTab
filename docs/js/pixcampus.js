/* Campus Reforged — pixel-art environment for all 17 areas.
   Static room art is painted once into world-aligned caches (art-pixel grid, PX = 1.5 world units).
   Physical objects (platform surfaces, doors, glass, ladders, lift, anchors, props) are painted from the
   real simulation data and keep an outlined "interactive" look; wall-plane decoration is flat,
   un-outlined and lower contrast so it never reads as something you can use. Render-only. */
(function (g) {
  "use strict";
  const FT = g.FT, C = FT.campus, K = FT.PixKit, { P, hash, Pen, M, foliage } = K;
  const X = v => Math.round(v / K.PX);
  const roomOf = (x, y) => C.rooms.findIndex(r => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1);
  const N = 0, S = 1;
  // School looks: same geometry, different architecture.
  const LOOK = [
    { name: "north", wall: P.plasterN, trim: P.wood, accent: P.navy, accent2: P.steel, floorHall: "terrazzo", metal: P.steel, crest: "owl" },
    { name: "south", wall: P.stucco, trim: P.orange, accent: P.orange, accent2: P.burg, floorHall: "concrete", metal: P.steel, crest: "cat" }
  ];
  // ------------------------------------------------------------------ shared pieces
  function windowPane(pen, x, y, w, h, school, opts = {}) {

    if (school === N) {
      pen.r(x - 3, y - 3, w + 6, h + 6, P.wood[1]); pen.r(x - 2, y - 2, w + 4, h + 4, P.wood[3]); pen.h(x - 2, y - 2, w + 4, P.wood[5]);
      pen.clear(x,y,w,h);
      // double-hung sashes: cream muntins
      const mid = y + Math.floor(h * 0.48);
      pen.r(x, mid - 1, w, 3, P.cream); pen.h(x, mid + 2, w, P.plasterN[1]);
      const cols = opts.cols || Math.max(2, Math.round(w / 18));
      for (let i = 1; i < cols; i++) pen.v(x + Math.round(w * i / cols), y, h, P.cream);
      pen.h(x, y + Math.floor(h * 0.24), w, P.cream); pen.h(x, y + Math.floor(h * 0.74), w, P.cream);
      if (opts.arch) for (let i = 0; i <= w; i++) { const t = (i / w) * 2 - 1, a = Math.round(Math.sqrt(1 - t * t) * 8); pen.v(x + i, y - 3 - a, a, P.wood[3]); if (i % 4 === 0) pen.p(x + i, y - 4 - a, P.wood[5]); }
      pen.r(x - 4, y + h + 3, w + 8, 3, P.cream); pen.h(x - 4, y + h + 6, w + 8, P.plasterN[0]);
    } else {
      pen.r(x - 2, y - 2, w + 4, h + 4, P.steel[1]);
      pen.clear(x,y,w,h);
      const cols = opts.cols || Math.max(1, Math.round(w / 34));
      for (let i = 1; i < cols; i++) { pen.r(x + Math.round(w * i / cols) - 1, y, 2, h, P.steel[1]); pen.h(x + Math.round(w * i / cols) - 1, y, 2, P.orange[4]); }
      if (h > 40) pen.r(x, y + Math.floor(h * 0.62), w, 2, P.steel[1]);
      pen.r(x - 2, y + h + 2, w + 4, 2, P.steel[3]);
    }
    if(opts.opaque){
      pen.r(x,y,w,h,"#69869b");pen.r(x,y,w,Math.floor(h*.45),"#819cac");
      pen.r(x,y+h-4,w,4,"#425c76");
      const cols=opts.cols||Math.max(2,Math.round(w/18));
      for(let i=1;i<cols;i++)pen.r(x+Math.round(w*i/cols),y,school===N?1:1.5,h,"#576e81");
      pen.r(x,y+Math.floor(h*.48),w,1.5,school===N?"#9a8a78":"#586576");
    }
    // Fine native-texel reflections inside the actual glass opening.
    for(let y0=0;y0<h;y0+=.5){
      const sx=x+3+Math.round(y0*1.2)*.5;
      if(sx+1.5<x+w)pen.r(sx,y+y0,1.5,.5,"rgba(229,237,244,.38)");
      if(sx+7<x+w)pen.r(sx+6,y+y0,.5,.5,"rgba(229,237,244,.24)");
    }
    pen.r(x,y,w,h,school===N?"rgba(255,226,170,.10)":"rgba(255,210,160,.08)");
  }
  function sunShaft(pen,x,y,w,h,floorY,col="rgba(255,232,180,.11)") {
    const drop=floorY-y-h;
    for(let j=0;j<drop;j+=.5)pen.r(x+Math.round(j*1.1)*.5,y+h+j,w,.5,col);
    pen.r(x+Math.round(drop*1.1)*.5,floorY-8,w,8,"rgba(255,240,205,.16)");
  }
  function aoBands(pen,x,y,w,h) {
    [.22,.16,.11,.07,.04].forEach((a,i)=>pen.r(x,y+10+i,w,1,`rgba(20,14,26,${a})`));
    [.05,.09,.14].forEach((a,i)=>pen.r(x,y+h-15+i,w,1,`rgba(20,14,26,${a})`));
  }

  function crest(pen, cx, cy, school, s = 1) {
    if (school === N) { // owl: navy shield, ice owl face
      pen.r(cx - 9 * s, cy - 10 * s, 18 * s, 16 * s, P.navy[2]); for (let i = 0; i < 6 * s; i++) pen.h(cx - 9 * s + i, cy + 6 * s + i, 18 * s - 2 * i, P.navy[2]);
      pen.r(cx - 8 * s, cy - 9 * s, 16 * s, 1 * s, P.navy[6]);
      pen.disc(cx - 4 * s, cy - 2 * s, 3 * s, P.navy[7]); pen.disc(cx + 4 * s, cy - 2 * s, 3 * s, P.navy[7]);
      pen.r(cx - 5 * s, cy - 3 * s, 2 * s, 2 * s, P.gold[3]); pen.r(cx + 3 * s, cy - 3 * s, 2 * s, 2 * s, P.gold[3]);
      pen.r(cx - 1 * s, cy + 1 * s, 2 * s, 3 * s, P.gold[4]);
      pen.r(cx - 9 * s, cy - 13 * s, 3 * s, 3 * s, P.navy[2]); pen.r(cx + 6 * s, cy - 13 * s, 3 * s, 3 * s, P.navy[2]);
    } else { // wildcat: orange sunburst disc, burgundy cat head
      for (let a = 0; a < 12; a++) { const ang = a / 12 * 6.283; pen.line(cx, cy, cx + Math.cos(ang) * 13 * s, cy + Math.sin(ang) * 13 * s, P.gold[3], s); }
      pen.disc(cx, cy, 9 * s, P.orange[3]); pen.disc(cx, cy + 1 * s, 6 * s, P.burg[3]);
      pen.r(cx - 6 * s, cy - 7 * s, 3 * s, 4 * s, P.burg[3]); pen.r(cx + 3 * s, cy - 7 * s, 3 * s, 4 * s, P.burg[3]);
      pen.r(cx - 3 * s, cy, 2 * s, 1 * s, P.gold[4]); pen.r(cx + 1 * s, cy, 2 * s, 1 * s, P.gold[4]); pen.r(cx - 1 * s, cy + 2 * s, 2 * s, 1 * s, P.orange[6]);
    }
  }
  function banner(pen, x, y, w, h, bg, fg, label, s = 1) {
    pen.r(x - 1, y - 2, w + 2, 2, P.steel[2]);
    pen.r(x, y, w, h, bg); pen.v(x, y, h, fg); pen.v(x + w - 1, y, h, fg);
    for (let i = 0; i < 4; i++) pen.h(x + i, y + h + i, w - 2 * i, bg);
    if (label) { const lines = label.split("|"); lines.forEach((t, i) => pen.textC(t, x + w / 2, y + 4 + i * 7 * s, fg, s)); }
  }
  function poster(pen, x, y, w, h, bg, fg, label) {
    pen.r(x, y, w, h, bg); pen.h(x, y, w, fg); pen.r(x + 2, y + 3, w - 4, Math.floor(h * 0.45), fg);
    pen.r(x + 3, y + 4, w - 6, Math.floor(h * 0.45) - 2, bg); if (label) pen.textC(label, x + w / 2, y + h - 7, fg);
    pen.p(x + Math.floor(w / 2), y - 1, P.steel[4]);
  }
  function corkboard(pen, x, y, w, h, frame, seed) {
    pen.r(x - 2, y - 2, w + 4, h + 4, frame[1]); pen.r(x - 1, y - 1, w + 2, h + 2, frame[3]);
    M.speckle(pen, x, y, w, h, "#b88a57", ["#a3784a", "#c99a62"], 0.3, seed);
    const notes = ["#f6efa0", "#bfe2f7", "#f7c6d6", "#d3f0bc", "#fbfbf6", "#ffd8a0"];
    for (let i = 0; i < Math.floor(w * h / 120); i++) {
      const nx = x + 2 + Math.floor(hash(i, seed) * (w - 12)), ny = y + 2 + Math.floor(hash(i, seed, 5) * (h - 12)), c = notes[i % notes.length];
      const nw = 7 + Math.floor(hash(i, seed, 2) * 4), nh = 8 + Math.floor(hash(i, seed, 3) * 4);
      pen.r(nx + 1, ny + 1, nw, nh, "rgba(0,0,0,0.25)"); pen.r(nx, ny, nw, nh, c); pen.h(nx + 1, ny + 3, nw - 3, "#8d8572"); pen.h(nx + 1, ny + 5, nw - 4, "#8d8572");
      pen.p(nx + Math.floor(nw / 2), ny, P.red[2]);
    }
  }
  function lockerBank(pen, x, floorY, w, h, ramp, school, seed) {
    const lw = 9; const y = floorY - h;
    const rr=C.rooms[roomOf((x+w/2)*K.PX,(y+4)*K.PX)]; if(!FT.RoomArt?.volumeBox?.(pen,rr,x,y-3,w,h+3,[ramp[4],ramp[1],ramp[3]],1)&&FT.RoomArt?.scene(rr)?.spatial){for(let j=1;j<=5;j++)pen.r(x+j,y-3-j,w,1,j===5?ramp[4]:ramp[3]);pen.r(x+w,y-4,3,h+3,ramp[1]);}
    pen.r(x - 1, y - 3, w + 2, 3, ramp[1]);
    for (let i = 0; i * lw < w; i++) {
      const lx = x + i * lw, c = ramp[3 + (i % 2 === 0 ? 0 : 0)];
      pen.r(lx, y, lw - 1, h, c); pen.v(lx + lw - 1, y, h, ramp[1]); pen.v(lx, y, h, ramp[4]);
      for (let k = 0; k < 3; k++) pen.h(lx + 2, y + 3 + k * 2, lw - 4, ramp[1]);
      pen.r(lx + lw - 3, y + Math.floor(h * 0.45), 1, 4, P.steel[5]);
      pen.h(lx + 2, y + Math.floor(h * 0.5) + 6, 3, ramp[2]);
      if (hash(i, seed) > 0.86) pen.r(lx + 2, y + 14, 4, 5, ["#f6efa0", "#f39bbb", "#bfe2f7"][i % 3]);
    }
    pen.h(x, floorY - 1, w, P.ink2);
  }
  function plant(pen, cx, floorY, ramp, potC) {
    pen.r(cx - 5, floorY - 9, 10, 9, potC[2]); pen.h(cx - 6, floorY - 10, 12, potC[3]); pen.h(cx - 5, floorY - 1, 10, potC[1]);
    foliage(pen, cx, floorY - 17, 8, ramp, cx);
  }
  function exitSign(pen, x, y) { pen.r(x, y, 19, 8, P.ink); pen.r(x + 1, y + 1, 17, 6, "#b5262b"); pen.text("EXIT", x + 2, y + 2, "#ffe3e3"); }
  // ------------------------------------------------------------------ gameplay-layer art (from physics data)
  function slopeY(p, x) { if (p.x1 === p.x0) return p.y0; return p.y0 + (p.y1 - p.y0) * (x - p.x0) / (p.x1 - p.x0); }
  // standable surfaces always get a bright lip so players can read where they can land
  function lip(pen, x, y, w, col) { pen.h(x, y, w, col); }
  // ------------------------------------------------------------------ staircases (1.5.2)
  // One renderer for every flight. The walking line (collision) is never moved: each tread is centred on
  // it, so feet always land on a tread within half a riser. A style says what the flight is made of and
  // what holds it up: a closed under-stair wall (interior), a masonry base (traditional exterior) or open
  // steel on footed columns (modern exterior / fire stair).
  const STAIR_STYLES = {
    nInterior: { rise: 5, tread: P.wood[4], treadHi: P.wood[6], nosing: P.navy[4], riser: "#d9ccb2", riserLo: "#c4b597", support: "wall", infill: P.plasterN[2], infillLine: P.plasterN[1], panel: P.wood[2], stringer: P.wood[1], rail: P.wood[3], railHi: P.wood[5], baluster: "#efe7d6", newel: P.wood[2], guard: "balusters" },
    sInterior: { rise: 5, tread: P.concrete[4], treadHi: P.concrete[5], nosing: P.yellow[2], riser: P.concrete[3], riserLo: P.concrete[2], support: "wall", infill: "#a39b8f", infillLine: "#8c8479", block: true, stringer: P.steel[2], rail: P.orange[3], railHi: P.orange[5], baluster: P.steel[3], newel: P.steel[1], guard: "mesh" },
    nExterior: { rise: 5, tread: P.concrete[5], treadHi: "#ddd6c8", nosing: P.concrete[3], riser: P.concrete[4], riserLo: P.concrete[3], support: "masonry", stringer: P.concrete[4], rail: "#2a2a33", railHi: "#4a4a55", baluster: "#2a2a33", newel: "#2a2a33", guard: "balusters" },
    sExterior: { rise: 5, tread: P.steel[4], treadHi: P.steel[5], nosing: P.steel[2], riser: null, riserLo: null, support: "columns", stringer: P.orange[3], stringerLo: P.orange[2], rail: P.orange[3], railHi: P.orange[5], baluster: P.steel[3], newel: P.steel[2], column: P.steel[2], columnHi: P.steel[4], guard: "mesh" }
  };
  // Continuous stepped slab, separate from the smooth walking surface.
  function stairFlight(pen,p,S,floorY){
    const xa=X(p.x0),xb=X(p.x1),ya=X(p.y0),yb=X(p.y1),run=xb-xa,n=Math.max(4,Math.round(Math.abs(yb-ya)/3.5));
    const lineY=x=>ya+(yb-ya)*(x-xa)/run;
    for(let x=xa;x<xb;x++){
      const k=Math.min(n-1,Math.floor((x-xa)*n/run)),top=Math.round(lineY(xa+(k+.5)*run/n)),bottom=Math.round(lineY(x))+10;
      pen.v(x,top,bottom-top,S.riser||S.stringer);pen.v(x,top,2,S.tread);pen.p(x,top,S.treadHi);
      pen.v(x,bottom-3,3,S.stringer);pen.p(x,bottom,S.riserLo||P.steel[1]);
    }
    for(let x=xa+4;x<xb;x+=11){const y=Math.round(lineY(x))-24;pen.v(x,y+2,22,S.baluster);}
    for(let x=xa;x<=xb;x++){const y=Math.round(lineY(x))-24;pen.p(x,y,S.railHi);pen.v(x,y+1,2,S.rail);}
    for(const x of [xa,xb-1]){const y=Math.round(lineY(x))-24;pen.r(x-1,y-1,3,25,S.newel);pen.h(x-1,y-1,3,S.railHi);}
  }
  function stairTower(pen,plats,school,floorY,outdoor){
    const mid=plats.find(p=>p.kind===(outdoor?"firelanding":"stairlanding"));if(!mid)return;
    const fs=plats.filter(p=>p.kind===(outdoor?"firestairs":"stairs"));
    const l=X(Math.min(mid.x0,...fs.map(p=>p.x0))),r=X(Math.max(mid.x1,...fs.map(p=>p.x1))),near=school===N?l:r,far=school===N?r:l,top=X(-540),half=X(-270);
    const frame=outdoor?(school===N?"#41454b":"#596172"):(school===N?"#9e927e":"#858b91"),light=outdoor?"#a7aeb6":"#d1c3a9";
    for(const [x,start] of [[near,top+8],[far+(school===N?-3:3),half+8]]){pen.r(x-3,start,7,floorY-start,frame);pen.v(x-2,start,floorY-start,light);pen.r(x-6,floorY-5,13,5,P.concrete[3]);pen.h(x-6,floorY-5,13,light);}
    pen.r(l,half+7,r-l,5,frame);pen.h(l,half+7,r-l,light);
    for(const x of [near,far]){const d=x===near?(school===N?1:-1):(school===N?-1:1);pen.line(x,half+34,x+d*23,half+9,frame,3);}
    if(outdoor){const wall=school===N?l-X(110):r+X(110);pen.r(Math.min(wall,near),top+8,Math.abs(wall-near),5,frame);pen.line(near,top+35,wall,top+12,frame,3);}
  }
  function stairLanding(pen,p,school,outdoor){
    const x=X(p.x0),y=X(p.y0),w=X(p.x1)-x,dark=outdoor?P.steel[1]:P.concrete[2],face=outdoor?P.steel[3]:P.concrete[4],rail=school===N?P.navy[2]:P.orange[3];
    pen.r(x,y,w,10,dark);pen.r(x,y,w,7,face);pen.h(x,y,w,P.concrete[5]);pen.h(x,y+7,w,P.steel[2]);
    for(let i=3;i<w;i+=10)pen.v(x+i,y-23,23,P.steel[3]);pen.r(x,y-25,w,3,rail);pen.r(x,y-25,3,25,dark);pen.r(x+w-3,y-25,3,25,dark);
  }
  // Decks, walkways and landings: a real slab or deck with a fascia, a guard and something holding it up.
  function deck(pen, p, school, floorY, kind) {
    const x0 = X(p.x0), x1 = X(p.x1), w = x1 - x0, y = X(p.y0);
    const steel = kind === "fire" || school === S, face = kind === "loft" ? P.wood : steel ? P.steel : P.wood;
    // slab edge / deck fascia
    pen.r(x0, y, w, 7, face[2]); pen.h(x0, y, w, face[5]); pen.h(x0, y + 1, w, face[4]); pen.h(x0, y + 7, w, P.ink);
    if (kind !== "loft") for (let i = 0; i < w; i += 4) pen.p(x0 + i, y + 4, face[1]);
    // supports: columns with footings down to the floor below (or brackets on short drops)
    if (floorY !== undefined && floorY - y > 12) {
      const col = kind === "fire" ? (school === N ? "#2a2a33" : P.steel[2]) : school === N ? P.wood[1] : P.steel[2];
      for (const cx of [x0 + 3, x1 - 4].concat(w > 160 ? [Math.round((x0 + x1) / 2)] : [])) {
        pen.r(cx - 1, y + 8, 3, floorY - y - 8, col); pen.v(cx, y + 8, floorY - y - 8, P.steel[4]);
        pen.r(cx - 3, floorY - 3, 7, 3, P.concrete[3]); pen.h(cx - 3, floorY - 3, 7, P.concrete[5]);
      }
      if (kind === "fire") { pen.line(x0 + 3, y + 26, x0 + 22, y + 8, school === N ? "#2a2a33" : P.steel[1]); pen.line(x1 - 4, y + 26, x1 - 23, y + 8, school === N ? "#2a2a33" : P.steel[1]); }
    }
    // guard rail
    const rc = kind === "loft" ? P.wood[3] : kind === "fire" && school === N ? "#2a2a33" : school === S ? P.orange[3] : P.wood[3];
    pen.h(x0, y - 21, w, rc); pen.h(x0, y - 20, w, P.ink2);
    if (school === S && kind !== "loft") { for (let x = x0; x < x1; x++) for (let yy = y - 18; yy < y - 1; yy++) if ((x + yy) % 3 === 0) pen.p(x, yy, P.steel[3]); }
    else for (let x = x0 + 1; x < x1; x += 4) pen.v(x, y - 19, 19, kind === "fire" ? "#2a2a33" : "#efe7d6");
    pen.r(x0, y - 23, 3, 23, rc); pen.r(x1 - 3, y - 23, 3, 23, rc);
  }
  // Gym bleachers: telescoping seat rows on a steel frame, with an aisle stair (half-height steps on the
  // walking line) and an aisle handrail. Short X-braces per bay instead of long diagonals.
  function bleachers(pen,p,school,floorY){
    const xa=X(p.x0),xb=X(p.x1),ya=X(p.y0),yb=X(p.y1),dir=ya>yb?1:-1,lo=dir>0?xa:xb,low=Math.max(ya,yb),run=xb-xa,rise=Math.abs(yb-ya),rows=10,rr=run/rows,rh=rise/rows;
    const mat=school===N?P.wood:P.steel,frame=school===N?P.navy:P.steel,accent=school===N?P.navy:P.orange,lineY=x=>low-(x-lo)*dir*rise/run;
    for(let x=xa;x<xb;x++){const k=Math.min(rows-1,Math.floor(Math.abs(x-lo)/rr)),y=Math.round(low-k*rh-rh*.55);pen.v(x,y,Math.max(0,Math.min(floorY-y,Math.round(rh))),mat[2]);}
    for(let k=0;k<rows;k++){
      const a=Math.round(lo+dir*k*rr),b=Math.round(lo+dir*(k+1)*rr),x=Math.min(a,b),w=Math.abs(a-b),y=Math.round(low-(k+.55)*rh),back=dir>0?b-5:b;
      pen.r(x,y,w,5,mat[4]);pen.h(x,y,w,mat[5]);pen.h(x,y+5,w,mat[1]);pen.r(x+2,y+10,Math.max(1,w-4),Math.round(rh)-14,frame[2]);pen.r(back,y-12,5,14,mat[3]);pen.h(back,y-12,5,mat[5]);pen.r(x+2,y+8,Math.max(1,w-4),3,accent[3]);
      const sx=dir>0?x+3:x+w-5;pen.r(sx,y+16,3,Math.max(0,floorY-y-16),frame[2]);pen.v(sx,y+16,Math.max(0,floorY-y-16),frame[3]);pen.r(sx-2,floorY-3,7,3,mat[2]);
      // Sparse diagonal bracing under the seating, not a conspicuous square grid.
      if(k%3===1 && floorY-y>rh+28){
        const top=y+Math.round(rh)+5,bot=floorY-5;
        pen.line(x+3,bot,x+w-4,top,frame[1],2);
        pen.line(x+3,top,x+w-4,bot,frame[2],2);
      }
    }
    const n=Math.round(rise/3.5);
    for(let x=xa;x<xb;x++){const k=Math.min(n-1,Math.floor((x-xa)*n/run)),y=Math.round(lineY(xa+(k+.5)*run/n)),bottom=Math.round(lineY(x))+7;pen.v(x,y,bottom-y,mat[3]);pen.p(x,y,mat[5]);pen.v(x,bottom-2,2,mat[1]);}
    for(let x=xa+5;x<xb;x+=24){const y=Math.round(lineY(x));pen.v(x,y-21,21,P.steel[2]);}for(let x=xa;x<xb;x++){const y=Math.round(lineY(x))-22;pen.p(x,y,P.steel[5]);pen.p(x,y+1,P.steel[2]);}
  }
  function paintPlat(pen, p, school, floorY) {
    if (floorY === undefined) floorY = X(0);
    if (p.hub && FT.HubArt && FT.HubArt.plat(pen, p, floorY)) return;
    const x0 = X(p.x0), x1 = X(p.x1), w = x1 - x0, y = X(p.y0), Lk = LOOK[school];
    switch (p.kind) {
      case "stairlanding": case "firelanding": stairLanding(pen,p,school,p.kind==="firelanding"); break;
      case "bleachers": bleachers(pen, p, school, floorY); break;
      case "stairs": stairFlight(pen, p, STAIR_STYLES[school === N ? "nInterior" : "sInterior"], floorY); break;
      case "firestairs": {
        const st = STAIR_STYLES[school === N ? "nExterior" : "sExterior"];
        stairFlight(pen, p, st, floorY); break;
      }
      case "balcony": case "walkway": case "fire": case "loft": deck(pen, p, school, p.kind === "loft" ? undefined : floorY, p.kind); break;
      case "trophy": break; // drawn as the trophy case in the room art
      case "lift": break;
      default: {
        // generic furniture tops (shelf, counter, bench, hoop ledge, tank, tree branch, street furniture) get a lip
        if (["shelf", "counter", "bench", "hoop", "tank"].includes(p.kind)) { pen.r(x0, y, w, 2, P.ink); lip(pen, x0, y, w, "#f2e6c9"); }
      }
    }
  }
  // Fixtures remain as environmental artwork; obsolete grappling target markers are not painted.
  function paintAnchor(pen, a, school) {
    const x = X(a.x), y = X(a.y);
    switch (a.kind) {
      case "light": {
        pen.v(x, y - 30, 30, P.steel[1]);
        if (school === N) { pen.r(x - 9, y + 2, 18, 3, P.navy[2]); pen.r(x - 7, y + 1, 14, 1, P.navy[3]); for (let i = 0; i < 4; i++) pen.h(x - 9 - i, y + 5 + i, 18 + i * 2, i < 2 ? P.navy[2] : P.navy[3]); pen.h(x - 11, y + 9, 22, "#ffe9b3"); }
        else { pen.r(x - 12, y + 2, 24, 4, P.steel[2]); pen.h(x - 12, y + 6, 24, "#fff4d6"); pen.h(x - 12, y + 2, 24, P.orange[4]); }
        // pool of light under the fixture (dither, baked)
        for(let j=0;j<40;j+=.5){
          pen.r(x-11-j*.44,y+12+j,22+j*.88,.5,"rgba(255,229,187,.12)");
          if(j<19)pen.r(x-6-j*.23,y+12+j,12+j*.46,.5,"rgba(255,238,204,.11)");
        }
        break;
      }
      case "chandelier": pen.v(x, y - 34, 34, P.gold[1]); pen.h(x - 16, y + 6, 33, P.gold[2]); for (const d of [-16, -8, 0, 8, 16]) { pen.v(x + d, y + 2, 4, P.gold[2]); pen.r(x + d - 1, y + 7, 3, 3, "#fff0c4"); } break;
      case "projector": pen.v(x, y - 22, 22, P.steel[1]); pen.r(x - 10, y + 2, 20, 8, P.steel[5]); pen.h(x - 10, y + 2, 20, P.steel[6]); pen.r(x + 5, y + 4, 4, 4, P.ink); break;
      case "pipe": pen.r(x - 50, y - 2, 100, 5, P.steel[3]); pen.h(x - 50, y - 2, 100, P.steel[5]); pen.h(x - 50, y + 3, 100, P.steel[1]); pen.r(x - 2, y - 26, 5, 24, P.steel[2]); for (const d of [-40, 40]) pen.r(x + d, y - 3, 3, 7, P.steel[1]); break;
      case "rope": { const end=X(-26)-y; for (let j=-290;j<end;j++) pen.r(x - 1, y + j, 3, 1, j % 4 < 2 ? "#c9a15c" : "#a88143"); pen.r(x - 2, y+end,5,4, "#a88143"); break; }
      case "crane": pen.v(x, y - 6, 18, P.steel[1]); pen.r(x - 2, y + 12, 6, 2, P.steel[3]); pen.r(x + 2, y + 14, 2, 5, P.steel[3]); pen.r(x - 1, y + 18, 3, 2, P.steel[3]); break;
      case "rail": pen.r(x - 1, y - 2, 3, 26, P.steel[2]); break;
      case "hoop": break; // the real hoop sprite is part of the gym art
      case "rooflight": {
        // a proper rooftop lamp post: footing, pole, gooseneck arm, shaded head and a soft cone of light on the deck
        const gy = X(a.y + 200) - 1;
        pen.r(x - 5, gy - 4, 11, 4, P.steel[2]); pen.h(x - 5, gy - 4, 11, P.steel[4]); pen.r(x - 3, gy - 8, 7, 4, P.steel[3]);
        pen.r(x - 1, y, 3, gy - y - 8, P.steel[2]); pen.v(x - 1, y, gy - y - 8, P.steel[4]); pen.v(x + 1, y, gy - y - 8, P.steel[1]);
        for (let i = 0; i < 12; i++) pen.p(x + 2 + Math.round(Math.sqrt(i) * 3.4), y - Math.round(Math.sqrt(i) * 1.2) + 2, P.steel[3]);
        pen.r(x + 5, y - 1, 3, 3, P.steel[2]);
        pen.r(x + 3, y + 3, 15, 3, school === N ? P.navy[3] : P.orange[3]); pen.h(x + 3, y + 3, 15, school === N ? P.navy[4] : P.orange[4]); pen.h(x + 4, y + 6, 13, "#fff2c0");
        for (let j = 0; j < 150; j += .5) pen.r(x + 10 - 6 - j * .45, y + 7 + j, 12 + j * .9, .5, "rgba(255,236,190,.075)");
        break;
      }
      case "antenna": case "flag": case "branch": case "lamp": case "signal": break; // drawn with their host objects
      case "edge": case "ladder": return; // ledge ends and ladder tops: their own geometry is the cue
    }
  }
  // ------------------------------------------------------------------ room painters
  function ctxRoom(r) {
    const L = X(r.x0), T = X(r.y0), R = X(r.x1), F = X(r.y1);
    return { L, T, R, F, W: R - L, H: F - T, school: r.school === 1 ? S : N, theme: r.theme, id: r.id };
  }
  // back wall + floor + ceiling, themed per school
  function shell(pen, Q, opts) {
    const { L, T, W, F, school } = Q, H = F - T;
    const floorH = 12;
    if (school === N) {
      M.plaster(pen, L, T, W, H, opts.wall || P.plasterN, Q.id);
      // crown molding + ceiling soffit
      pen.r(L, T, W, 7, P.plasterN[1]); pen.h(L, T + 7, W, P.wood[4]); pen.h(L, T + 8, W, P.wood[2]); pen.dither(L, T + 9, W, 3, P.plasterN[1], 2);
      // oak wainscot with raised panels
      const wy = F - floorH - (opts.wainscot ?? 40);
      if (opts.wainscot !== 0) {
        pen.r(L, wy, W, F - wy, P.wood[2]); pen.h(L, wy, W, P.wood[5]); pen.h(L, wy + 1, W, P.wood[4]); pen.r(L, wy + 2, W, 2, P.wood[3]);
        for (let x = L + 3; x < L + W - 10; x += 26) { pen.r(x, wy + 7, 22, F - floorH - wy - 13, P.wood[1]); pen.r(x + 1, wy + 8, 20, F - floorH - wy - 15, P.wood[3]); pen.h(x + 1, wy + 8, 20, P.wood[4]); pen.v(x + 1, wy + 8, F - floorH - wy - 15, P.wood[4]); }
      }
    } else {
      M.cinder(pen, L, T, W, H, opts.wall ? opts.wall[3] : P.stucco[3], P.stucco[2], Q.id);
      pen.r(L, T, W, 8, P.steel[5]); for (let x = L + 6; x < L + W; x += 40) pen.r(x, T + 2, 24, 3, "#fffbe8"); pen.h(L, T + 8, W, P.steel[3]);
      // supergraphic stripes at shoulder height (school colours)
      if (opts.stripe !== false) { const sy = F - floorH - (opts.stripeY || 46); pen.r(L, sy, W, 4, P.orange[3]); pen.r(L, sy + 4, W, 2, P.burg[3]); pen.r(L, sy + 7, W, 1, P.gold[3]); }
      pen.r(L, F - floorH - 5, W, 5, P.steel[2]); pen.h(L, F - floorH - 5, W, P.steel[4]);
    }
    // Recessed lower wall panels add depth while keeping the fight plane quiet.
    if (school===N && opts.wainscot===0) {
      const base=F-18,rail=base-47;
      pen.r(L,rail,W,47,"#a7a095");
      pen.r(L,rail,W,2,"#8d7869");
      pen.r(L,rail+.5,W,.5,"#d1b69a");
      pen.r(L,base-4,W,5,"#877264");
      for(let x=L+9;x<L+W-24;x+=42) {
        pen.r(x,rail+7,30,30,"#938981");
        pen.r(x+.5,rail+7.5,29,28,"#b2a999");
        pen.r(x+1,rail+8,28,.5,"#c5b8a6");
      }
    }
    // ceiling structure and wall rhythm (school-specific architecture)
    if (opts.ceiling !== false) {
      if (school === N) {
        for (let x = L + 30; x < L + W - 10; x += 120) { const top = T + 12, bot = F - floorH - (opts.wainscot ?? 40); pen.r(x, top, 5, bot - top, P.plasterN[4]); pen.v(x + 5, top, bot - top, P.plasterN[1]); pen.r(x - 2, top, 9, 5, P.plasterN[4]); pen.h(x - 2, top + 5, 9, P.plasterN[1]); pen.r(x - 2, bot - 4, 9, 4, P.plasterN[4]); }
        for (let x = L + 10; x < L + W; x += 60) { pen.r(x, T, 7, 15, P.wood[2]); pen.v(x, T, 15, P.wood[4]); pen.h(x, T + 15, 7, P.wood[0]); }
      } else {
        pen.r(L, T, W, 16, "#5f646d"); for (let x = L; x < L + W; x += 10) { pen.line(x, T + 2, x + 5, T + 13, P.steel[2]); pen.line(x + 5, T + 13, x + 10, T + 2, P.steel[2]); } pen.h(L, T + 2, W, P.steel[3]); pen.h(L, T + 13, W, P.steel[3]);
        pen.r(L, T + 17, W, 9, P.steel[4]); pen.h(L, T + 17, W, P.steel[5]); pen.h(L, T + 25, W, P.steel[2]); for (let x = L + 40; x < L + W; x += 90) pen.r(x, T + 17, 3, 9, P.steel[3]);
        for (let x = L + 20; x < L + W - 30; x += 110) { pen.r(x, T + 28, 30, 2, P.steel[2]); pen.h(x, T + 30, 30, "#fffbe8"); }
        for (let x = L + 80; x < L + W - 10; x += 220) { pen.r(x, T + 26, 8, F - floorH - T - 26, P.orange[3]); pen.v(x, T + 26, F - floorH - T - 26, P.orange[4]); pen.v(x + 7, T + 26, F - floorH - T - 26, P.orange[2]); }
      }
    }
    // Long, muted lighting bands connect fixtures to the room instead of adding noise.
    if(opts.ceiling!==false) {
      for(let x=L+40;x<L+W-48;x+=school===N?180:220){
        const y=T+(school===N?20:32);
        pen.r(x-2,y-1,46,2,"#5e5a61");
        pen.r(x,y,42,1.5,"#f1dfc2");
        pen.r(x+3,y+1.5,36,.5,"rgba(255,238,203,.4)");
      }
    }
    // floor surface (visible depth band)
    const fy = F - floorH;
    switch (opts.floor) {
      case "maple": M.maple(pen, L, fy, W, floorH, school === N ? P.maple : ["#8a5a2c", "#ad7a40", "#c99a5a", "#ddb576", "#ecca90", "#f6dba8"], Q.id); break;
      case "terrazzo": M.speckle(pen, L, fy, W, floorH, "#cdbfa3", ["#9e9078", "#e8dcc4", P.navy[4]], 0.2, Q.id); pen.h(L, fy + 3, W, P.navy[3]); break;
      case "carpet": M.speckle(pen, L, fy, W, floorH, P.navy[2], [P.navy[3], P.navy[1]], 0.25, Q.id); break;
      case "vct": for (let x = L; x < L + W; x += 8) for (const [ry, rh] of [[fy, 6], [fy + 6, floorH - 6]]) { const k = Math.floor((x - L) / 8) + (ry > fy ? 1 : 0); pen.r(x, ry, 8, rh, k % 2 ? "#d8d0bd" : "#bfb6a1"); pen.v(x, ry, rh, "#ada48f"); } if (true) for (let x = L + 40; x < L + W; x += 136) pen.r(x, fy + 7, 6, 2, "#c4bba6"); break;
      case "shop": M.speckle(pen, L, fy, W, floorH, P.concrete[3], [P.concrete[2], P.concrete[4]], 0.15, Q.id); pen.h(L, fy + 2, W, P.yellow[1]); break;
      case "concrete": M.speckle(pen, L, fy, W, floorH, "#a69f95", ["#8f887f", "#bcb5aa"], 0.14, Q.id); for (let x = L; x < L + W; x += 60) pen.v(x, fy, floorH, "#8a8379"); pen.h(L, fy + 1, W, "#d2ccc1"); break;
      case "tile": for (let x = L; x < L + W; x += 10) for (const [ry, rh] of [[fy, 6], [fy + 6, floorH - 6]]) { const k = Math.floor((x - L) / 10) + (ry > fy ? 1 : 0); pen.r(x, ry, 10, rh, k % 2 ? P.orange[5] : "#efe6d4"); pen.v(x, ry, rh, "#cfc4b0"); } break;
      // 1.5.2 materials: hallway VCT with school accent tiles, stair landings, sealed art-room concrete, band-room oak
      case "vctS": for (let x = L; x < L + W; x += 8) for (const [ry, rh] of [[fy, 6], [fy + 6, floorH - 6]]) { const k = Math.floor((x - L) / 8) + (ry > fy ? 1 : 0); pen.r(x, ry, 8, rh, k % 7 === 0 ? P.orange[4] : k % 7 === 3 ? P.burg[4] : k % 2 ? "#d9d3c7" : "#c8c1b3"); } pen.h(L, fy + 6, W, "#b3ab9c"); break;
      case "landingN": M.speckle(pen, L, fy, W, floorH, "#c9bba0", ["#a99a80", "#e4d8bf", P.navy[4]], 0.18, Q.id); for (let x = L; x < L + W; x += 48) pen.v(x, fy, floorH, "#b79a58"); pen.h(L, fy + floorH - 2, W, P.navy[3]); break;
      case "landingS": M.speckle(pen, L, fy, W, floorH, "#9d978e", ["#86807a", "#b5afa6"], 0.12, Q.id); pen.r(L, fy + floorH - 3, W, 2, P.yellow[2]); for (let x = L; x < L + W; x += 40) pen.v(x, fy, floorH - 3, "#837d74"); break;
      case "sealed": M.speckle(pen, L, fy, W, floorH, "#b4ada2", ["#9e978c", "#cac4b9"], 0.1, Q.id); for (let i = 0; i < W / 18; i++) { const x = L + Math.floor(hash(i, Q.id + 7) * W), y = fy + 2 + Math.floor(hash(i, Q.id + 9) * (floorH - 4)); pen.r(x, y, 2, 1, [P.orange[4], P.blue[1], P.pink ? P.pink[1] : P.burg[4], P.yellow[2]][i % 4]); } break;
      case "stage": for (let y = fy; y < fy + floorH; y += 3) pen.r(L, y, W, 3, (y - fy) % 6 ? P.wood[4] : P.wood[3]); for (let x = L; x < L + W; x += 31) pen.v(x + ((x / 31) % 2) * 9, fy, floorH, P.wood[2]); break;
      default: M.speckle(pen, L, fy, W, floorH, P.concrete[3], [P.concrete[2]], 0.1, Q.id);
    }
    // tile rows read as a receding plane; a baseboard / cove base seats the wall on the floor
    if (["vct", "tile", "terrazzo"].includes(opts.floor)) pen.h(L, fy + 6, W, "rgba(20,14,26,0.18)");
    if (opts.floor !== "maple") { pen.r(L, fy - 3, W, 3, school === N ? P.wood[1] : "#3b3540"); pen.h(L, fy - 3, W, school === N ? P.wood[3] : "#5a5262"); }
    // floor depth: seams converge slightly, a soft reflection under the baseboard, crisp front edge
    for (let x = L; x < L + W; x += 24) pen.line(x, fy + 1, x - 3, fy + floorH - 1, "rgba(0,0,0,0.12)");
    pen.r(L, fy, W, 2, "rgba(20,14,26,0.28)"); pen.r(L, fy + 2, W, 1, "rgba(255,255,255,0.10)");
    pen.r(L, F - 1, W, 1, "rgba(20,14,26,0.35)");
    FT.RoomArt?.volumeBase?.(pen,Q,C.rooms[Q.id]);
    return fy;
  }
  function decorateGym(pen, Q, plats) {
    const { L, T, R, F, W, school } = Q;
    const fy = shell(pen, Q, { floor: "maple", wainscot: 0, stripe: false });
    const north = school === N, ramp = north ? P.navy : P.orange, dark = north ? P.navy[1] : P.burg[2];
    // upper wall: muted brick (N) / insulated metal panels (S); lower: painted block with a school stripe
    const blockTop = fy - 130;
    if (north) M.brick(pen, L, T + 10, W, blockTop - T - 10, P.brickN, P.mortarN, Q.id);
    else { pen.r(L, T + 10, W, blockTop - T - 10, P.stucco[2]); for (let x = L; x < R; x += 6) pen.v(x, T + 10, blockTop - T - 10, x % 12 ? P.stucco[3] : P.stucco[1]); }
    M.cinder(pen, L, blockTop, W, fy - blockTop, north ? "#cfc4ab" : "#e2ddd2", north ? "#b9ad92" : "#cbc5b9", 4);
    pen.r(L, blockTop, W, 5, ramp[3]); pen.h(L, blockTop + 5, W, north ? P.steel[4] : P.gold[3]);
    // padded wall protection at floor level
    pen.r(L, fy - 30, W, 30, ramp[2]); pen.h(L, fy - 30, W, ramp[4]); for (let x = L + 10; x < R; x += 24) pen.v(x, fy - 29, 29, ramp[1]);
    // free wall areas left/right of the real bleachers decide where decoration goes (works mirrored)
    const bl = plats.find(p => p.kind === "bleachers"), bx0 = bl ? X(Math.min(bl.x0, bl.x1)) : L, bx1 = bl ? X(Math.max(bl.x0, bl.x1)) : L;
    const big = bx0 - L > R - bx1 ? [L, bx0] : [bx1, R], small = big[0] === L ? [bx1, R] : [L, bx0];
    const gx = Math.round((big[0] + big[1]) / 2);
    pen.textC(north ? "NORTHFIELD" : "SUNCREST", gx, blockTop + 18, ramp[3], 3);
    pen.textC(north ? "OWLS" : "WILDCATS", gx, blockTop + 38, dark, north ? 6 : 4);
    crest(pen, gx, blockTop - 150, school, 2);
    // clerestory windows high up + light falling across the court
    const wy = T + 22;
    for (let x = L + 40; x + 90 < R - 10; x += 140) { windowPane(pen, x, wy, 90, 46, school, { cols: 3, arch: north }); sunShaft(pen, x + 10, wy, 70, 46, fy, "rgba(255,232,180,0.07)"); }
    // championship banners hang just above the block line
    const bc = north ? [P.navy[2], P.navy[7]] : [P.burg[3], P.gold[4]];
    const labels = north ? ["STATE|CHAMPS|2016", "LAX|REGION|2018", "GIRLS|BBALL|2017", "SWIM|LEAGUE|2015", "TRACK|DISTRICT|2019"] : ["STATE|FINAL|2017", "TRACK|CHAMPS|2018", "VOLLEY|BALL|2016", "WRESTL|ING|2019", "SOCCER|DISTRICT|2018"];
    const bw = Math.min(5, Math.floor((big[1] - big[0] - 30) / 40));
    labels.slice(0, bw).forEach((t, i) => banner(pen, gx - bw * 20 + i * 40 + 4, blockTop - 72, 32, 40, bc[0], bc[1], t));
    // scoreboard (wall-plane, flat) in the other free area, above the hoop clearance
    const sbx = Math.round((small[0] + small[1]) / 2) - 48, sby = blockTop - 190;
    pen.r(sbx, sby, 96, 48, P.ink); pen.r(sbx + 2, sby + 2, 92, 44, "#22252d"); pen.textC("HOME", sbx + 22, sby + 6, P.gold[4]); pen.textC("GUEST", sbx + 72, sby + 6, P.gold[4]);
    pen.textC("00", sbx + 22, sby + 17, "#ff5a3c", 2); pen.textC("00", sbx + 72, sby + 17, "#ff5a3c", 2); pen.textC("PER 4", sbx + 47, sby + 36, "#7cf2ff");
    pen.r(sbx, sby - 8, 96, 6, ramp[3]); pen.textC(north ? "GO OWLS" : "GO CATS", sbx + 48, sby - 7, "#fbf8f1");
    // court markings in the floor band and a centre circle hint
    pen.h(L, fy + 8, W, ramp[3]); const mid = L + Math.round(W * 0.5); pen.v(mid, fy + 2, 10, ramp[3]); pen.h(mid - 30, fy + 4, 60, ramp[3]);
    // the real mat-rack ledge (platform) with stacked mats, and the backboard/rim above it
    for (const p of plats) if (p.kind === "hoop") {
      const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0);
      for (const d of [4, x1 - x0 - 6]) pen.r(x0 + d, y + 4, 2, fy - y - 4, P.steel[1]);
      pen.r(x0, y, x1 - x0, 4, P.steel[2]); pen.h(x0, y, x1 - x0, "#f2e6c9"); pen.h(x0, y + 4, x1 - x0, P.ink);
      for (let i = 0; i < 3; i++) { const c = [ramp, P.steel, ramp][i]; pen.r(x0 + 4, y - 9 - i * 9, x1 - x0 - 8, 9, c[2]); pen.h(x0 + 4, y - 9 - i * 9, x1 - x0 - 8, c[4]); for (let k = x0 + 10; k < x1 - 6; k += 14) pen.v(k, y - 9 - i * 9, 9, c[1]); }
      const bx = x0 - 4, by = y - 92;
      pen.r(bx - 7, by - 10, 3, 66, P.steel[2]); pen.r(bx - 7, by - 10, 14, 3, P.steel[2]);
      pen.r(bx, by, 44, 28, "#efece4"); pen.r(bx, by + 26, 44, 2, P.steel[3]); for (const [a, b2, c2, d2] of [[13, 10, 18, 1], [13, 21, 18, 1], [13, 10, 1, 12], [30, 10, 1, 12]]) pen.r(bx + a, by + b2, c2, d2, "#d2412b");
      pen.r(bx + 44, by + 23, 20, 2, "#e2602d"); pen.h(bx + 44, by + 25, 20, "#9c3a1a");
      for (let i = 0; i < 6; i++) pen.line(bx + 45 + i * 4, by + 26, bx + 47 + i * 3, by + 38, "#e9ecef");
    }
  }

  function decorateHall(pen, Q) {
    const { L, T, R, F, W, school } = Q;
    const fy = shell(pen, Q, { floor: school === N ? "terrazzo" : "vctS", wainscot: 0 });
    if (school === N) {
      // high windows over oak-trimmed lockers, notice boards between
      for (let x = L + 30; x + 70 < R; x += 180) { FT.RoomArt?.volumeRecess?.(pen,Q,C.rooms[Q.id],x-3,T+23,76,58); windowPane(pen, x, T + 26, 70, 52, N, { arch: true }); if(!FT.RoomArt?.scene(C.rooms[Q.id])?.spatial) sunShaft(pen, x + 6, T + 26, 50, 52, fy - 60); }
      lockerBank(pen, L + 20, fy, 230, 68, P.navy, N, 3); lockerBank(pen, R - 250, fy, 230, 68, P.navy, N, 4);
      if(!FT.RoomArt?.scene(C.rooms[Q.id])) corkboard(pen, L + 360, T + 140, 90, 52, P.wood, 11);
      pen.textC("CLUBS & ACTIVITIES", L + 405, T + 131, P.wood[1]);
      // water fountain (wall-plane, no outline)
      const fx = L + 285; pen.r(fx, fy - 40, 22, 8, P.steel[4]); pen.h(fx, fy - 40, 22, P.steel[6]); pen.r(fx + 8, fy - 32, 6, 20, P.steel[3]); pen.r(fx + 2, fy - 46, 18, 6, P.steel[3]);
      // portrait honor roll
      for (let i = 0; i < 4; i++) { const px = R - 290 + i * 22; pen.r(px, T + 150, 16, 20, P.gold[2]); pen.r(px + 2, T + 152, 12, 16, P.plasterN[1]); pen.disc(px + 8, T + 158, 3, P.wood[3]); pen.r(px + 4, T + 162, 8, 6, P.navy[3]); }
      pen.textC("HONOR ROLL", R - 247, T + 142, P.wood[1]);
      banner(pen, R - 380, T + 92, 120, 14, P.navy[2], P.navy[7], "GO OWLS");
      exitSign(pen, L + 6, fy - 100); exitSign(pen, R - 26, fy - 100);
    } else {
      // full-height glass wall to the courtyard side: real sky/parallax shows through
      for (let x = L + 20; x + 100 < L + 520; x += 110) { windowPane(pen, x, T + 40, 100, fy - T - 90, S, { cols: 2 }); sunShaft(pen, x + 10, T + 40, 60, fy - T - 90, fy); }
      // student mural on the solid wall
      const mx = L + 540, my = T + 70, mw = 260, mh = 110;
      pen.r(mx, my, mw, mh, "#f6eddc");
      const cols = [P.orange[4], P.gold[4], P.burg[3], P.teal[1], P.pink[1], P.blue[1]];
      for (let i = 0; i < 9; i++) pen.disc(mx + 20 + i * 28, my + 60 + Math.round(Math.sin(i) * 18), 14 + Math.round(hash(i, 3) * 8), cols[i % cols.length]);
      for (let i = 0; i < mw; i += 2) pen.v(mx + i, my + mh - 14 + Math.round(Math.sin(i * 0.2) * 3), 14, P.orange[2]);
      pen.r(mx + 10, my + 8, 120, 14, "#f6eddc"); pen.text("SUNCREST SPIRIT", mx + 14, my + 12, P.burg[3]);
      lockerBank(pen, R - 270, fy, 250, 68, P.orange, S, 6);
      corkboard(pen, mx + 30, T + 205, 80, 40, P.steel, 13);
      plant(pen, L + 530, fy, P.leaf, P.burg); plant(pen, mx + mw + 20, fy, P.leaf, P.burg);
      exitSign(pen, L + 6, fy - 100); exitSign(pen, R - 26, fy - 100);
    }
  }
  function decorateLibrary(pen, Q, plats) {
    const { L, T, R, F, W, school } = Q;
    const fy = shell(pen, Q, { floor: school === N ? "carpet" : "sealed", wainscot: school === N ? 26 : 0 });
    const spines = school === N ? [P.burg[3], P.navy[3], P.green[1], P.gold[2], P.wood[3], "#5b6d8a", P.red[1]] : [P.orange[4], P.teal[1], P.gold[3], P.burg[3], P.blue[1], P.pink[1]];
    const shelf = (x, w, h, seed) => {
      const y = fy - h; pen.r(x - 2, y - 3, w + 4, h + 3, P.wood[1]); pen.r(x, y, w, h, P.wood[0]);
      const rows = Math.max(2, Math.floor(h / 22));
      for (let r = 0; r < rows; r++) {
        const sy = y + Math.round(r * h / rows), sh = Math.round(h / rows);
        let bx = x + 1;
        while (bx < x + w - 2) { const bw = 2 + Math.floor(hash(bx, r, seed) * 3), bh = sh - 4 - Math.floor(hash(bx, r, seed + 1) * 6); if (hash(bx, r, seed + 2) > 0.92) { bx += 3; continue; } pen.r(bx, sy + sh - 2 - bh, bw, bh, spines[Math.floor(hash(bx, r, seed + 3) * spines.length)]); pen.p(bx, sy + sh - bh, "rgba(255,255,255,0.25)"); bx += bw; }
        pen.r(x, sy + sh - 2, w, 2, P.wood[3]); pen.h(x, sy + sh - 2, w, P.wood[5]);
      }
    };
    if (school === N) {
      shelf(L + 20, 140, 104, 1); shelf(L + 175, 120, 116, 2); shelf(R - 190, 170, 116, 3);
      windowPane(pen, L + 320, T + 34, 140, 130, N, { arch: true, cols: 4 }); sunShaft(pen, L + 330, T + 34, 110, 130, fy);
      // reading table with green banker's lamps (background furniture, flat)
      const tx = L + 330; pen.r(tx, fy - 22, 130, 4, P.wood[4]); pen.h(tx, fy - 22, 130, P.wood[5]); pen.r(tx + 6, fy - 18, 4, 18, P.wood[2]); pen.r(tx + 120, fy - 18, 4, 18, P.wood[2]);
      for (const lx of [tx + 30, tx + 90]) { pen.r(lx - 7, fy - 31, 15, 5, P.green[2]); pen.h(lx - 7, fy - 31, 15, P.green[2]); pen.h(lx - 6, fy - 26, 13, "#fff3c4"); pen.v(lx, fy - 26, 4, P.gold[2]); pen.r(lx - 3, fy - 23, 7, 1, P.gold[2]); for (let j = 0; j < 8; j++) pen.dither(lx - 8 - j, fy - 25 + j, 16 + j * 2, 1, "#fff0c0", 1); }
      pen.textC("QUIET PLEASE", L + 390, T + 20, P.wood[1]);
      // card catalogue
      const cx = R - 330; pen.r(cx, fy - 36, 40, 36, P.wood[2]); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { pen.r(cx + 2 + i * 9, fy - 34 + j * 8, 8, 7, P.wood[3]); pen.p(cx + 6 + i * 9, fy - 30 + j * 8, P.gold[4]); }
    } else {
      // Arts Wing: drying racks, framed student work, flat files, kiln
      for (let i = 0; i < 6; i++) { const ax = L + 40 + i * 52, ay = T + 70 + (i % 2) * 12; const cols = [[P.orange[4], P.teal[1]], [P.pink[1], P.gold[3]], [P.blue[1], P.burg[3]]][i % 3]; pen.r(ax, ay, 40, 48, P.steel[1]); pen.r(ax + 2, ay + 2, 36, 44, "#f6eddc"); pen.disc(ax + 14, ay + 18, 8, cols[0]); pen.r(ax + 20, ay + 24, 14, 16, cols[1]); pen.line(ax + 4, ay + 40, ax + 34, ay + 30, P.ink2); }
      pen.r(L + 30, T + 130, 320, 10, "#f6eddc"); pen.text("SPRING SHOWCASE - STUDENT WORK", L + 36, T + 133, P.burg[3]);
      windowPane(pen, R - 230, T + 40, 180, 110, S, { cols: 3 }); sunShaft(pen, R - 220, T + 40, 150, 110, fy);
      const fx = L + 360; pen.r(fx, fy - 30, 90, 30, P.steel[3]); for (let j = 0; j < 4; j++) { pen.h(fx + 2, fy - 28 + j * 7, 86, P.steel[5]); pen.r(fx + 40, fy - 25 + j * 7, 10, 1, P.steel[1]); }
      const kx = R - 300; pen.r(kx, fy - 34, 30, 34, P.steel[2]); pen.r(kx + 4, fy - 30, 22, 18, P.steel[1]); pen.textC("KILN", kx + 15, fy - 40, P.burg[3]); pen.r(kx + 8, fy - 10, 14, 2, P.red[2]);
      plant(pen, L + 470, fy, P.leaf, P.orange);
    }
    // the reading loft and shelf-top platforms come from the physics data
    for (const p of plats) if (p.kind === "shelf") shelf(X(p.x0), X(p.x1) - X(p.x0), fy - X(p.y0), 7);
    for (const p of plats) if (p.kind === "loft") { const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0); for (const d of [6, x1 - x0 - 10]) pen.r(x0 + d, y + 6, 4, fy - y - 6, P.wood[1]); shelf(x0 + 14, x1 - x0 - 28, fy - y - 10, 9); }
  }
  function decorateStair(pen, Q) {
    const { L, T, R, F, W, school } = Q;
    const fy = shell(pen, Q, { floor: school === N ? "landingN" : "landingS", wainscot: 0, stripe: false, wall: school === N ? P.plasterN : P.stucco });
    if (school === N) {
      // painted block lower, cream plaster upper, navy level numbers
      M.cinder(pen, L, fy - 60, W, 60, "#c9c0a8", "#b2a88e", 3);
      for (const [lvl, y] of [["1", fy], ["2", X(C.UP_Y)]]) levelPlate(pen, L + 125, y - 112, lvl);
      windowPane(pen, L + 170, X(-760), 110, 150, N, { arch: true, cols: 3 }); sunShaft(pen, L + 175, X(-760), 90, 150, fy);
    } else {
      // bold supergraphic numerals and a vertical slot window
      for (const [lvl, y] of [["1", fy], ["2", X(C.UP_Y)]]) { pen.r(L + 30, y - 120, 60, 80, P.orange[3]); pen.textC(lvl, L + 60, y - 106, "#fffaf0", 10); }
      windowPane(pen, R - 150, X(-1000), 50, 380, S, { cols: 1 }); sunShaft(pen, R - 150, X(-1000), 40, 380, fy);
      pen.r(L, X(C.UP_Y) - 2, W, 2, P.orange[3]);
    }
    exitSign(pen, L + 10, fy - 110); exitSign(pen, R - 30, X(C.UP_Y) - 110);
    // sprinkler main + conduit along the ceiling, fire extinguisher cabinets, stair rules notice
    pen.r(L, T + 30, W, 4, P.red[1]); pen.h(L, T + 30, W, P.red[3]); for (let x = L + 30; x < R; x += 90) { pen.v(x, T + 34, 6, P.red[1]); pen.r(x - 2, T + 40, 5, 2, P.steel[4]); }
    pen.r(L, T + 40, W, 2, P.steel[3]);
    for (const [x, y] of [[R - 70, fy - 80], [L + 120, X(C.UP_Y) - 80]]) { pen.r(x, y, 20, 30, P.ink); pen.r(x + 1, y + 1, 18, 28, school === N ? P.wood[2] : P.steel[5]); pen.r(x + 4, y + 4, 12, 22, P.glass[2]); pen.r(x + 7, y + 9, 6, 15, P.red[2]); pen.r(x + 8, y + 6, 3, 3, P.ink2); }
    { const sx = school === N ? R - 215 : L + 163, sy = fy - 143; pen.r(sx - 1, sy - 1, 52, 36, P.ink2); pen.r(sx, sy, 50, 34, "#f4efe2"); pen.r(sx, sy, 50, 6, school === N ? P.navy[3] : P.orange[3]); pen.text("WALK", sx + 6, sy + 10, P.ink); pen.text("KEEP", sx + 6, sy + 18, P.ink); pen.text("RIGHT", sx + 6, sy + 26, P.ink); }
    // upper-floor slab edge is a real walkway (painted by the platform pass)
  }
  // Level number plaque for the stairwell: explicit 3x5 bitmaps so the digit always reads (navy plate, cream numeral).
  const DIGITS = { "1": ["010", "110", "010", "010", "111"], "2": ["111", "001", "111", "100", "111"] };
  function levelPlate(pen, cx, y, d) {
    const c = 3, w = 3 * c + 8, h = 5 * c + 8, x0 = Math.round(cx - w / 2);
    pen.r(x0 - 1, y - 1, w + 2, h + 2, P.ink2); pen.r(x0, y, w, h, P.navy[3]); pen.h(x0, y, w, P.navy[4] || P.navy[3]);
    DIGITS[d].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row[i] === "1") pen.r(x0 + 4 + i * c, y + 4 + j * c, c, c, "#f4efe2"); });
  }
  function decorateClassroom(pen, Q, plats) {
    const { L, T, R, F, W, school } = Q;
    const fy = shell(pen, Q, { floor: school === N ? "vct" : "tile", wainscot: school === N ? 30 : 0 });
    if (school === N) {
      // whiteboard with a half-erased lesson, flag, clock-free wall, student work
      const bx = L + 150, by = T + 120; pen.r(bx - 3, by - 3, 236, 86, P.steel[3]); pen.r(bx, by, 230, 80, "#f4f6f5"); pen.h(bx - 6, by + 83, 242, P.steel[2]);
      pen.text("AP US HISTORY", bx + 8, by + 6, P.blue[0]); pen.text("UNIT 6: RECONSTRUCTION", bx + 8, by + 16, P.red[1]); for (let i = 0; i < 4; i++) pen.h(bx + 8, by + 30 + i * 9, 80 + (i * 37) % 90, "#5b6d8a");
      pen.dither(bx + 140, by + 20, 70, 40, "#c9d1d6", 1);
      for (let i = 0; i < 5; i++) { const px = bx + i * 46, py = T + 60; pen.r(px, py, 32, 24, ["#f6efa0", "#bfe2f7", "#f7c6d6", "#d3f0bc", "#ffd8a0"][i]); pen.h(px + 3, py + 6, 26, P.ink2); pen.h(px + 3, py + 10, 20, P.ink2); }
      for (let x = R - 300; x + 60 < R - 60; x += 90) { windowPane(pen, x, T + 40, 60, 90, N); sunShaft(pen, x + 6, T + 40, 46, 90, fy); }
      // flag on a wall staff, pull-down map, teacher's bookcase
      const fx0 = L + 40, fy0 = T + 70; pen.line(fx0, fy0 + 60, fx0 + 34, fy0, P.wood[3], 2); for (let j = 0; j < 7; j++) pen.r(fx0 + 34, fy0 + 2 + j * 3, 34, 3, j % 2 ? "#f4f1ea" : P.red[2]); pen.r(fx0 + 34, fy0 + 2, 15, 11, P.navy[3]); for (let i = 0; i < 6; i++) pen.p(fx0 + 36 + (i % 3) * 4, fy0 + 4 + Math.floor(i / 3) * 4, "#f4f1ea");
      pen.r(L + 400, T + 40, 120, 3, P.wood[1]); pen.r(L + 402, T + 43, 116, 64, "#e8dfc3"); for (let i = 0; i < 6; i++) pen.disc(L + 420 + i * 16, T + 70 + Math.round(Math.sin(i) * 8), 6 + (i % 3) * 2, i % 2 ? "#a9c48a" : "#d8c18f"); pen.r(L + 402, T + 43, 116, 64, "rgba(80,120,170,0.15)"); pen.text("UNITED STATES 1877", L + 406, T + 46, P.navy[2]);
      // background desk row (flat, behind the real desks)
      for (let i = 0; i < 5; i++) { const dx = L + 80 + i * 70; pen.r(dx, fy - 24, 36, 3, P.wood[3]); pen.v(dx + 2, fy - 21, 13, P.steel[2]); pen.v(dx + 33, fy - 21, 13, P.steel[2]); }
    } else {
      // cafeteria: serving line, menu board, tray return, big windows
      const sx = L + 70; pen.r(sx, fy - 46, 210, 46, P.steel[4]); pen.r(sx, fy - 48, 210, 3, P.steel[6]); pen.r(sx + 4, fy - 44, 202, 10, "#cfe6ee");
      for (let i = 0; i < 7; i++) { pen.r(sx + 8 + i * 28, fy - 40, 22, 6, [P.orange[4], P.gold[3], P.green[2], P.red[2]][i % 4]); }
      pen.r(sx, fy - 120, 210, 40, P.steel[1]); pen.r(sx + 2, fy - 118, 206, 36, "#2b2f36"); pen.text("TODAY: TACO TUESDAY", sx + 10, fy - 112, P.gold[4]); pen.text("FRUIT CUP . MILK . SALAD BAR", sx + 10, fy - 102, "#e9eef2"); pen.text("$2.75", sx + 170, fy - 92, P.orange[5]);
      for (let x = R - 320; x + 80 < R - 40; x += 100) { windowPane(pen, x, T + 40, 80, 110, S, { cols: 2 }); sunShaft(pen, x + 8, T + 40, 60, 110, fy); }
      banner(pen, L + 300, T + 40, 150, 14, P.burg[3], P.gold[4], "LUNCH - PERIOD 4");
    }
    // lift shaft frame around the real freight lift
    const lift = C.lifts.find(l => l.rooms && l.rooms[0] === Q.id);
    if (lift) { const x0 = X(lift.x0), x1 = X(lift.x1); pen.r(x0 - 4, T, 4, F - T, P.steel[2]); pen.r(x1, T, 4, F - T, P.steel[2]); pen.r(x0, T, x1 - x0, F - T, "rgba(20,16,26,0.5)"); for (let y = T + 6; y < F; y += 18) pen.h(x0, y, x1 - x0, P.steel[1]); pen.text("FREIGHT", x0 + 4, T + 14, P.yellow[1]); }
  }
  function decorateRobotics(pen, Q, plats) {
    const { L, T, R, F, W, school } = Q;
    const fy = shell(pen, Q, { floor: school === N ? "shop" : "stage", wainscot: 0, stripe: school === S, stripeY: 70 });
    { const gy2 = X(-1012); pen.r(L, gy2, W, 7, school === N ? P.yellow[2] : P.steel[3]); for (let x = L; x < R; x += 10) pen.r(x, gy2, 5, 7, school === N ? P.ink : P.steel[2]); pen.h(L, gy2, W, school === N ? "#fff3b0" : P.steel[5]); pen.h(L, gy2 + 7, W, P.ink); }
    if (school === N) {
      // pegboard of tools, component bins, trophy shelf, competition banner
      const px = L + 50, py = fy - 130; pen.r(px, py, 200, 80, "#c69b62"); for (let j = 3; j < 80; j += 6) for (let i = 3; i < 200; i += 6) pen.p(px + i, py + j, "#9c7342");
      const tools = [P.red[2], P.blue[1], P.steel[4], P.yellow[2], P.green[2], P.orange[4]]; for (let i = 0; i < 12; i++) { const tx = px + 10 + i * 15, th = 18 + (i % 3) * 8; pen.r(tx, py + 10, 3, th, tools[i % 6]); pen.r(tx - 2, py + 10 + th, 7, 3, tools[(i + 2) % 6]); }
      for (let i = 0; i < 3; i++) { pen.disc(px + 172 - i * 3, py + 40 + i * 2, 12 - i * 3, "#b8762c"); pen.disc(px + 172 - i * 3, py + 40 + i * 2, 9 - i * 3, "#c6a062"); }
      for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const bx = R - 280 + i * 18, by = fy - 120 + j * 14; pen.r(bx, by, 16, 12, [P.blue[1], P.red[2], P.yellow[2]][j]); pen.r(bx + 2, by + 2, 12, 4, "#f3efe4"); }
      pen.r(R - 280, fy - 128, 108, 4, P.steel[2]);
      for (let i = 0; i < 4; i++) { const tx = R - 150 + i * 26; pen.r(tx, fy - 150, 10, 2, P.gold[4]); pen.r(tx + 2, fy - 158, 6, 8, P.gold[3]); pen.r(tx + 4, fy - 166, 2, 8, P.gold[4]); pen.r(tx - 2, fy - 148, 14, 4, P.wood[2]); }
      banner(pen, L + 300, fy - 260, 140, 30, P.navy[2], P.gold[4], "OWLBOTICS|TEAM 6328");
      // whiteboard with a drivetrain sketch, parts shelf, cable trays, safety glasses station
      const wbx = L + 410, wby = fy - 210; pen.r(wbx - 2, wby - 2, 164, 84, P.steel[3]); pen.r(wbx, wby, 160, 80, "#f4f6f5"); pen.text("SWERVE V3", wbx + 6, wby + 5, P.blue[0]);
      pen.r(wbx + 20, wby + 22, 70, 40, "rgba(0,0,0,0)"); for (const [a, b2, c2, d2] of [[20, 22, 70, 1], [20, 61, 70, 1], [20, 22, 1, 40], [89, 22, 1, 40]]) pen.r(wbx + a, wby + b2, c2, d2, P.blue[1]); for (const [cx2, cy2] of [[28, 30], [80, 30], [28, 54], [80, 54]]) pen.disc(wbx + cx2, wby + cy2, 4, P.red[2]); pen.line(wbx + 100, wby + 30, wbx + 150, wby + 60, P.ink2); pen.text("6:1", wbx + 110, wby + 50, P.red[1]);
      pen.r(L + 40, T + 60, W - 80, 3, P.steel[2]); for (let x = L + 40; x < R - 40; x += 30) pen.v(x, T + 63, 5, P.steel[2]);
      pen.r(R - 70, fy - 110, 34, 26, P.steel[5]); pen.text("EYES", R - 66, fy - 106, P.red[1]); for (let i = 0; i < 3; i++) pen.r(R - 66 + i * 10, fy - 96, 8, 4, P.ink2);
      // half-built robot on the wall cart (background)
      const rx = L + 330; FT.RoomArt?.volumeBox?.(pen,C.rooms[Q.id],rx,fy-40,60,20,[P.steel[5],P.steel[2],P.steel[3]],.75); pen.r(rx, fy - 40, 60, 20, P.steel[3]); pen.r(rx + 6, fy - 58, 30, 18, P.navy[3]); pen.r(rx + 10, fy - 54, 8, 6, P.yellow[2]); for (const d of [6, 50]) pen.disc(rx + d, fy - 18, 6, P.ink);
      for (let x = L + 420; x + 80 < R - 300; x += 100) { windowPane(pen, x, T + 40, 70, 70, N); sunShaft(pen, x + 6, T + 40, 56, 70, fy); }
    } else {
      // Band Room: acoustic panels, risers, instrument lockers, stacked chairs, music stands silhouettes
      // Slim fabric acoustic baffles instead of large contrasting checkerboard squares.
      for (let i = 0; i < 15; i++) { const ax=L+30+i*27,ay=T+33+(i%3===1?5:0),h=76-(i%3===1?10:0); if(ax+20>R-12)break; pen.r(ax+2,ay+2,20,h,"#b7a99a");pen.r(ax,ay,19,h,"#9f817b");pen.v(ax,ay,h,"#c0a39a");for(let j=3;j<h-2;j+=3)for(let k=3;k<18;k+=3)pen.p(ax+k,ay+j,"#8e746f");pen.h(ax,ay+h-1,19,"#816964"); }
      for (let i = 0; i < 3; i++) pen.r(L + 30 + i * 40, fy - 10 * (i + 1), W - 60 - i * 80, 10 * (i + 1), [P.wood[3], P.wood[2], P.wood[3]][i]);
      for (let i = 0; i < 4; i++) { const lx = R - 200 + i * 36; pen.r(lx, fy - 100, 32, 100, P.wood[1]); pen.r(lx + 2, fy - 98, 28, 46, P.wood[2]); pen.r(lx + 2, fy - 48, 28, 46, P.wood[2]); pen.p(lx + 26, fy - 75, P.gold[4]); pen.p(lx + 26, fy - 25, P.gold[4]); }
      // cello and tuba silhouettes in the lockers' open bays
      pen.disc(R - 182, fy - 70, 8, "#a05a2c"); pen.r(R - 183, fy - 92, 2, 16, P.ink); pen.disc(R - 110, fy - 74, 10, P.gold[3]); pen.r(R - 118, fy - 92, 6, 14, P.gold[2]);
      for (let i = 0; i < 6; i++) { const cx = L + 70 + i * 10; pen.r(cx, fy - 40 - i * 3, 14, 3, P.burg[2]); }
      pen.r(L + 30, T + 140, 180, 12, "#f6eddc"); pen.text("WINTER CONCERT DEC 12", L + 36, T + 144, P.burg[3]);
      pen.r(R - 300, T + 150, 70, 44, P.ink2); for (let j = 0; j < 5; j++) pen.h(R - 296, T + 158 + j * 6, 62, "#e9eef2"); pen.r(R - 280, T + 157, 3, 4, "#e9eef2"); pen.r(R - 262, T + 163, 3, 4, "#e9eef2");
    }
    for (const p of plats) if (p.kind === "bench") { const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0); pen.r(x0, y, x1 - x0, 5, school === N ? P.steel[3] : P.wood[3]); pen.h(x0, y, x1 - x0, "#f2e6c9"); pen.h(x0, y + 5, x1 - x0, P.ink); for (const d of [4, x1 - x0 - 8]) pen.r(x0 + d, y + 5, 4, fy - y - 5, school === N ? P.steel[1] : P.wood[1]); if (school === N) { pen.r(x0 + 20, y - 10, 30, 10, P.navy[3]); pen.r(x0 + 24, y - 8, 6, 5, P.yellow[2]); pen.r(x0 + 80, y - 18, 24, 16, P.ink2); pen.r(x0 + 82, y - 16, 20, 11, P.blue[2]); } else { for (let i = 0; i < 3; i++) pen.r(x0 + 16 + i * 30, y - 8, 20, 8, P.ink2); } }
    const lift = C.lifts.find(l => l.rooms && l.rooms[1] === Q.id);
    if (lift) { const x0 = X(lift.x0), x1 = X(lift.x1); pen.r(x0 - 4, T, 4, F - T, P.steel[2]); pen.r(x1, T, 4, F - T, P.steel[2]); pen.r(x0, T, x1 - x0, F - T, "rgba(20,16,26,0.5)"); for (let y = T + 6; y < F; y += 18) pen.h(x0, y, x1 - x0, P.steel[1]); }
  }
  function decorateCounter(pen, Q, plats) {
    for (const p of plats) if (p.kind === "counter") {
      const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0), fy = Q.F - 12, school = Q.school;
      pen.r(x0, y, x1 - x0, 5, school === N ? P.ink2 : P.steel[5]); pen.h(x0, y, x1 - x0, "#f2e6c9"); pen.h(x0, y + 5, x1 - x0, P.ink);
      pen.r(x0 + 2, y + 6, x1 - x0 - 4, fy - y - 6, school === N ? P.wood[2] : P.steel[3]);
      for (let i = x0 + 6; i < x1 - 10; i += 24) { pen.r(i, y + 12, 18, fy - y - 18, school === N ? P.wood[3] : P.steel[4]); pen.r(i + 8, y + 20, 3, 2, P.steel[6]); }
      if (school === N) { pen.r(x0 + 10, y - 12, 6, 12, P.steel[4]); pen.r(x0 + 30, y - 6, 14, 6, P.glass[2]); }
      else { pen.r(x0 + 10, y - 8, 30, 8, P.orange[4]); pen.r(x0 + 50, y - 10, 10, 10, P.red[2]); }
    }
  }
  function decorateTrophy(pen, Q, plats) {
    for (const p of plats) if (p.kind === "trophy") {
      const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0), fy = Q.F - 12, school = Q.school;
      pen.r(x0, y, x1 - x0, fy - y, P.wood[1]); pen.r(x0 + 3, y + 4, x1 - x0 - 6, fy - y - 22, school === N ? "#cfe0e6" : "#e7eef1");
      pen.r(x0, y, x1 - x0, 3, P.wood[3]); pen.h(x0, y, x1 - x0, "#f2e6c9"); pen.h(x0, y + 3, x1 - x0, P.ink);
      for (let i = 0; i < 5; i++) { const tx = x0 + 10 + i * 20, ty = fy - 40; pen.r(tx, ty, 10, 2, P.gold[4]); pen.r(tx + 1, ty - 10, 8, 10, P.gold[3]); pen.v(tx + 2, ty - 9, 8, P.gold[5]); pen.r(tx + 3, ty + 2, 4, 6, P.gold[2]); pen.r(tx - 1, ty + 8, 12, 3, P.wood[3]); }
      pen.r(x0 + 3, fy - 22, x1 - x0 - 6, 2, P.wood[3]); pen.r(x0 + 3, y + 30, x1 - x0 - 6, 2, P.wood[3]);
      for (let i = 0; i < 3; i++) pen.r(x0 + 12 + i * 32, y + 10, 18, 14, school === N ? P.navy[3] : P.orange[3]);
      pen.r(x0 + 5, y + 6, 3, fy - y - 28, "rgba(255,255,255,0.5)");
      pen.r(x0, fy - 20, x1 - x0, 20, P.wood[2]); pen.h(x0, fy - 20, x1 - x0, P.wood[4]);
    }
  }
  function decorateRoof(pen, Q, plats) {
    const { L, T, R, F, W, school } = Q;
    // nothing on the sky part (parallax shows through); deck + parapet + rooftop gear
    const deckY = F - 10;
    // far parapet along the back edge of the roof, then the deck surface
    if (school === N) { M.brick(pen, L, deckY - 16, W, 16, P.brickN, P.mortarN, 21, 8, 4); pen.r(L, deckY - 19, W, 3, P.concrete[4]); pen.h(L, deckY - 19, W, P.concrete[5]); }
    else { pen.r(L, deckY - 14, W, 14, P.stucco[2]); pen.r(L, deckY - 17, W, 3, P.steel[4]); pen.r(L, deckY - 6, W, 2, P.orange[3]); }
    if (school === N) { M.speckle(pen, L, deckY, W, 10, P.concrete[2], [P.concrete[1], P.concrete[3], "#5d5047"], 0.35, 4); }
    else { pen.r(L, deckY, W, 10, "#d9d6cf"); for (let x = L; x < R; x += 40) pen.v(x, deckY, 10, "#bdb8ae"); pen.h(L, deckY, W, "#f2efe8"); }
    // rooftop sign frame (wall-plane, behind play) and roof drains
    const sx = Math.round(L + W * 0.55); for (const d of [0, 120]) pen.r(sx + d, deckY - 90, 3, 74, P.steel[1]); pen.r(sx - 6, deckY - 96, 132, 4, P.steel[2]); for (let i = 0; i < 132; i += 12) pen.line(sx - 6 + i, deckY - 92, sx + 6 + i, deckY - 18, P.steel[1]);
    pen.textC(school === N ? "NORTHFIELD" : "SUNCREST", sx + 60, deckY - 88, school === N ? P.navy[5] : P.orange[4], 2);
    for (let x = L + 300; x < R; x += 520) { pen.r(x, deckY - 3, 8, 3, P.ink2); pen.h(x + 1, deckY - 3, 6, P.steel[3]); }
    for (const v of [L + 200, L + 1240, L + 2300]) if (v < R - 40) { pen.r(v, deckY - 22, 18, 22, P.steel[3]); pen.r(v - 3, deckY - 26, 24, 4, P.steel[4]); pen.h(v - 3, deckY - 26, 24, P.steel[5]); }
    if (school === S) for (let x = L + 2850; x + 60 < Math.min(R, L + 3300); x += 70) { pen.v(x + 8, deckY - 16, 16, P.ink2); pen.v(x + 48, deckY - 26, 26, P.ink2); pen.line(x, deckY - 16, x + 60, deckY - 32, P.blue[0], 2); for (let i = 0; i < 60; i += 6) pen.line(x + i, deckY - 16 - i * 0.27, x + i, deckY - 14 - i * 0.27, P.ink2); }
    // potted shrubs, a bench and a string of bulbs make the roof a place rather than a slab
    for (const px of [L + 330, L + 1020, L + 2000]) if (px < R - 40) { pen.r(px, deckY - 11, 14, 11, "#a8573a"); pen.h(px - 1, deckY - 12, 16, "#c87558"); pen.h(px, deckY - 1, 14, "#6b3a29"); foliage(pen, px + 7, deckY - 22, 9, P.leaf, px); }
    const bnx = L + 1400; if (bnx + 60 < R) { pen.r(bnx, deckY - 14, 54, 3, P.wood[3]); pen.h(bnx, deckY - 14, 54, "#f2e6c9"); pen.r(bnx, deckY - 24, 54, 3, P.wood[3]); for (const d of [4, 46]) { pen.r(bnx + d, deckY - 11, 3, 11, P.ink2); pen.r(bnx + d, deckY - 24, 2, 10, P.ink2); } }
    // satellite dish and a few lost tennis balls
    const dx = L + 1700; pen.v(dx, deckY - 20, 20, P.steel[2]); pen.disc(dx - 2, deckY - 26, 9, "#e6e9ec"); pen.disc(dx - 3, deckY - 27, 6, "#cfd4da");
    for (const tx of [L + 600, L + 1950]) { pen.r(tx, deckY - 3, 3, 3, "#d8f36a"); pen.p(tx + 1, deckY - 2, "#9eb83c"); }
    // the HVAC block is a real solid; the water tank top is a real platform; antennas host real anchors
    for (const p of plats) if (p.kind === "tank") { const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0); pen.r(x0 + 6, y, x1 - x0 - 12, deckY - y - 26, school === N ? P.wood[2] : P.steel[4]); for (let j = y + 4; j < deckY - 26; j += 6) pen.h(x0 + 6, j, x1 - x0 - 12, school === N ? P.wood[1] : P.steel[3]); pen.r(x0, y, x1 - x0, 3, P.ink2); pen.h(x0, y, x1 - x0, "#f2e6c9"); for (let i = 0; i < 4; i++) pen.r(x0 + 8 + i * Math.floor((x1 - x0 - 20) / 3), deckY - 26, 3, 26, P.steel[1]); }
    for (const a of C.anchors.filter(a => a.kind === "antenna" && roomOf(a.x, a.y + 5) === Q.id)) { const x = X(a.x), y = X(a.y); pen.v(x, y, deckY - y, P.steel[2]); for (let i = 1; i < 4; i++) pen.h(x - 8 + i * 2, y + i * 26, 17 - i * 4, P.steel[2]); pen.p(x, y - 1, P.red[3]); }
  }
  // The street and school entrances share a world-aligned pedestrian corridor.
  const STREET_L = X(C.rooms[8].x0), STREET_R = X(C.rooms[8].x1), ENTRY = 82;
  const outdoorEntry = x => x >= STREET_L - ENTRY && x < STREET_R + ENTRY;
  function pavement(pen, L, R) {
    for (let x = L; x < R; x++) {
      const joint = ((x % 32) + 32) % 32 === 0;
      pen.v(x, -15, 15, joint ? P.concrete[2] : P.concrete[3]);
      pen.p(x, -15, P.concrete[4]);
      if (!joint && hash(x, 92) < .25) pen.p(x, -12 + Math.floor(hash(x, 93) * 10), P.concrete[4]);
    }
  }
  function streetApproach(pen, L, R) {
    if (C.hub) return;
    const a = Math.max(L, STREET_L - ENTRY), b = Math.min(R, STREET_R + ENTRY);
    if (b <= a) return;
    pen.r(a, -21, b-a, 6, P.asphalt[2]);
    for (let x = a; x < b; x++) if (((x % 40)+40)%40 >= 10 && ((x%40)+40)%40 < 28) pen.p(x, -19, "#e8e2cc");
    pavement(pen, a, b);
    for (const x of [STREET_L-ENTRY, STREET_R+ENTRY-1]) if (x >= L && x < R) {
      pen.r(x, -21, 2, 6, P.concrete[4]); pen.v(x, -15, 15, P.concrete[2]);
    }
  }
  function decorateOutdoor(pen, Q, plats) {
    const { L, T, R, F, W, school, theme } = Q;
    if (theme === "street") return decorateStreet(pen, Q, plats);
    // ground: brick pavers (N) or concrete plaza with planting strips (S)
    const gy = F - 10;
    if (school === N) { M.grass(pen, L, gy, W, 10, P.leaf, 5); M.brick(pen, L + 380, gy + 1, 180, 9, ["#5a2a24", "#77382c", "#934732", "#a65640", "#b86a50", "#c88468"], P.mortarN, 9, 6, 3); }
    else { M.speckle(pen, L, gy, W, 10, "#cfc8bb", ["#b7af9f", "#e2dbcf"], 0.15, 8); for (let x = L; x < R; x += 48) pen.v(x, gy, 10, "#a9a193"); M.grass(pen, L + 520, gy + 2, 120, 8, P.leaf, 6); }
    streetApproach(pen, L, R);
    // Keep the complete monument inside its own yard, away from the road entrance.
    const mx = school === N ? Math.min(L + 520, R - ENTRY - 90) : Math.max(L + ENTRY + 35, R - 155);
    if (school === N) { M.brick(pen, mx, gy - 40, 80, 40, P.brickN, P.mortarN, 12); pen.r(mx - 3, gy - 44, 86, 4, P.concrete[4]); pen.r(mx + 10, gy - 34, 60, 24, P.navy[2]); pen.textC("NORTHFIELD", mx + 40, gy - 31, P.navy[7]); pen.textC("EST. 1923", mx + 40, gy - 23, P.gold[4]); pen.textC("ACADEMY", mx + 40, gy - 15, P.navy[7]); }
    else { pen.r(mx, gy - 46, 90, 46, P.stucco[3]); pen.r(mx, gy - 46, 90, 4, P.orange[3]); crest(pen, mx + 22, gy - 24, S, 1); pen.text("SUNCREST", mx + 40, gy - 30, P.burg[3]); pen.text("HIGH", mx + 40, gy - 22, P.burg[3]); }
    // lacrosse goal / shade structure
    if (school === N) { const gx = L + 260; pen.r(gx, gy - 40, 2, 40, "#e9ecef"); pen.r(gx + 50, gy - 40, 2, 40, "#e9ecef"); pen.r(gx, gy - 40, 52, 2, "#e9ecef"); for (let i = 3; i < 50; i += 4) pen.line(gx + i, gy - 38, gx + i - 6, gy, "rgba(255,255,255,0.45)"); }
    else { const sx = L + 250; pen.v(sx, gy - 90, 90, P.steel[2]); pen.v(sx + 140, gy - 70, 70, P.steel[2]); for (let i = 0; i < 140; i++) pen.v(sx + i, gy - 90 + Math.round(i * 0.14), 3, i % 20 < 10 ? P.orange[4] : P.orange[5]); }
    // Recessed bike rack dressing, separate from the physical lunch tables.
    const rackX=school===N?L+204:R-210,rackY=gy+1;
    for(let i=0;i<4;i++){const x=rackX+i*9;pen.r(x,rackY-17,2,17,'#657678');pen.r(x+5,rackY-17,2,17,'#657678');pen.r(x+1,rackY-19,5,2,'#657678');pen.h(x+2,rackY-19,3,'#a5b4b2');pen.v(x+1,rackY-15,13,'#a5b4b2');pen.r(x-1,rackY,4,1,'#58666a');}
    // planters / hedges along the facade
    for (let x = L + 40; x < L + 200; x += 26) foliage(pen, x, gy - 6, 9, P.leaf, x);
    // trees: real branch platform hosts the canopy
    for (const p of plats) if (p.kind === "tree") {
      const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0), cx = Math.round((x0 + x1) / 2);
      pen.r(cx - 6, y, 13, gy - y, P.wood[1]); pen.v(cx - 6, y, gy - y, P.wood[2]); pen.v(cx + 5, y, gy - y, P.wood[0]); for (let j = y + 8; j < gy - 8; j += 9) pen.h(cx - 3 + (j % 4), j, 3, P.wood[0]);
      for (let k = 0; k < 8; k++) { pen.r(cx - 6 - k, gy - 8 + k, 13 + k * 2, 1, P.wood[1]); }
      for (let i = 0; i < (x1 - x0) / 2; i++) { const t = i / ((x1 - x0) / 2), th = Math.max(1, Math.round(5 * (1 - t))); pen.r(cx + 4 + i, y - Math.round(t * 5), 1, th, P.wood[2]); pen.r(cx - 4 - i, y - Math.round(t * 5), 1, th, P.wood[2]); pen.p(cx + 4 + i, y - Math.round(t * 5), P.wood[4]); pen.p(cx - 4 - i, y - Math.round(t * 5), P.wood[4]); }
      // Keep the canopy inside its baked room; clipping a crown at the boundary looks like a seam.
      for(const [offset,dy,rad,seed] of [[0,-40,40,77+school],[-36,-14,22,79],[40,-18,24,81]]){const rr=Math.min(rad,Math.floor((R-L-6)/3));const px=Math.max(L+Math.ceil(rr*1.5)+2,Math.min(R-Math.ceil(rr*1.5)-3,cx+offset));foliage(pen,px,y+dy,rr,P.leaf,seed);}
    }
    // the real bench platform
    for (const p of plats) if (p.kind === "bench") { const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0); pen.r(x0, y, x1 - x0, 3, P.wood[3]); pen.h(x0, y, x1 - x0, "#f2e6c9"); pen.r(x0, y - 12, x1 - x0, 3, P.wood[3]); for (const d of [4, x1 - x0 - 6]) { pen.r(x0 + d, y + 3, 3, gy - y - 3, P.ink2); pen.r(x0 + d, y - 12, 2, 12, P.ink2); } }
  }
  function decorateStreet(pen, Q, plats) {
    const { L, T, R, F, W } = Q, gy = F - 15;
    const sidings = [["#8fa6b5", "#7c93a3", "#5d7383"], ["#c9b490", "#b39d78", "#8f7a58"], ["#a9b98f", "#93a479", "#6f805a"], ["#d8c9c0", "#c2b2a8", "#9c8b80"], ["#b58f84", "#9e7a70", "#7a5a52"]];
    // Fit the entire house, roof, garden and fence within the street cache.
    const houseCount = Math.max(1, Math.floor((W - 100) / 190));
    const spacing = (W - 100) / houseCount;
    for (let i = 0; i < houseCount; i++) {
      const hx = Math.round(L + 50 + i * spacing + (spacing - 150) / 2);
      const sd = sidings[i % sidings.length], hw = 150, hh = 74, base = gy - 14, roofH = 36;
      for (let y = base - hh; y < base; y += 3) pen.r(hx, y, hw, 3, (y / 3) % 2 ? sd[0] : sd[1]);
      for (let k = 0; k < roofH; k++) pen.h(hx - 8 + Math.round(k * (hw / 2 + 8) / roofH), base - hh - k, hw + 16 - 2 * Math.round(k * (hw / 2 + 8) / roofH), k % 3 ? "#4b4a52" : "#5a5962");
      pen.r(hx + 18, base - hh + 14, 26, 22, "#e9e3d0"); pen.r(hx + 20, base - hh + 16, 22, 18, "#3f5a6e"); pen.r(hx + 20, base - hh + 16, 22, 5, "#f3d2a0");
      pen.r(hx + hw - 44, base - hh + 14, 26, 22, "#e9e3d0"); pen.r(hx + hw - 42, base - hh + 16, 22, 18, "#3f5a6e");
      pen.r(hx + hw / 2 - 9, base - 34, 18, 34, ["#7a2335", "#2d3f66", "#2f6b47"][i % 3]); pen.r(hx + hw / 2 - 26, base - 40, 52, 4, sd[2]); for (const d of [-24, 22]) pen.r(hx + hw / 2 + d, base - 36, 3, 36, "#e9e3d0");
      foliage(pen, hx + 10, base - 10, 12, P.leaf, i * 5); foliage(pen, hx + hw - 6, base - 8, 10, P.leaf, i * 5 + 1);
      for (let x = hx - 10; x < hx + hw + 30; x += 5) { pen.r(x, base - 10, 3, 10, "#efe9dc"); pen.p(x + 1, base - 11, "#efe9dc"); } pen.h(hx - 10, base - 7, hw + 40, "#efe9dc");
      pen.r(hx - 20, base, hw + 60, 8, "#6c9a52");
    }
    // Shared sidewalk/road approaches, with globally phased joints and markings.
    streetApproach(pen, L, R);
    const mid = Math.round((L + R) / 2);
    for (let i = -6; i <= 6; i++) pen.r(mid + i * 14 - 5, gy - 6, 9, 6, "#e9e5d8");
    // utility poles + sagging wires (above the playfield), hydrant, mailbox, school signs
    for (const px of [L + 120, R - 120]) { pen.r(px, gy - 220, 5, 220, P.wood[1]); pen.v(px, gy - 220, 220, P.wood[2]); pen.r(px - 16, gy - 210, 37, 3, P.wood[1]); pen.r(px - 14, gy - 214, 3, 4, P.glass[2]); pen.r(px + 15, gy - 214, 3, 4, P.glass[2]); }
    for (let i = 0; i <= R - L - 240; i++) { const t = i / (R - L - 240), sag = Math.round(Math.sin(t * Math.PI) * 18); pen.p(L + 120 + i, gy - 212 + sag, P.ink); pen.p(L + 120 + i, gy - 205 + sag, P.ink2); }
    const hx = mid + 300; pen.r(hx, gy - 14, 8, 14, P.red[2]); pen.r(hx - 2, gy - 10, 12, 3, P.red[2]); pen.r(hx + 1, gy - 17, 6, 3, P.red[3]);
    const bx = mid - 330; pen.r(bx, gy - 22, 3, 22, P.steel[2]); pen.r(bx - 6, gy - 34, 15, 12, P.blue[0]); pen.r(bx - 6, gy - 34, 15, 3, P.blue[1]); pen.text("US", bx - 4, gy - 29, "#e8eef6");
    for (const [sx, t, sc] of [[L + 20, "NORTHFIELD ACADEMY <", N], [R - 120, "> SUNCREST HIGH", S]]) { const ramp = sc === N ? P.navy : P.orange; pen.v(sx + 48, gy - 70, 70, P.steel[2]); pen.r(sx, gy - 86, 98, 16, ramp[2]); pen.h(sx, gy - 86, 98, ramp[5]); pen.text(t, sx + 4, gy - 81, "#fbf8f1"); }
    // real street furniture platforms: parked car, bus shelter roof, billboard
    for (const p of plats) {
      const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0), w = x1 - x0;
      if (p.kind === "car") {
        const cy = gy; pen.r(x0 - 12, y + 2, w + 24, cy - y - 12, "#3f6a9a"); pen.r(x0 + 6, y - 16, w - 30, 18, "#3f6a9a"); pen.r(x0 + 10, y - 13, (w - 40) / 2, 13, P.glass[2]); pen.r(x0 + 14 + (w - 40) / 2, y - 13, (w - 40) / 2, 13, P.glass[1]);
        pen.h(x0 - 12, y + 2, w + 24, "#5e8dc0"); pen.h(x0 + 6, y - 16, w - 30, "#f2e6c9"); pen.r(x0 - 12, cy - 16, w + 24, 4, P.steel[2]);
        for (const d of [x0, x1 - 6]) { pen.disc(d, cy - 8, 7, P.ink); pen.disc(d, cy - 8, 3, P.steel[4]); }
        pen.r(x1 + 8, y + 6, 4, 3, "#ffe9a0"); pen.r(x0 - 12, y + 6, 3, 3, P.red[2]);
      } else if (p.kind === "shelter") {
        pen.r(x0, y, w, 5, P.steel[2]); pen.h(x0, y, w, "#f2e6c9"); pen.h(x0, y + 5, w, P.ink);
        for (const d of [3, w - 6]) pen.r(x0 + d, y + 5, 3, gy - y - 5, P.steel[1]);
        pen.r(x0 + 10, y + 10, w - 20, gy - y - 40, "rgba(190,220,235,0.35)"); pen.r(x0 + 16, y + 14, 34, 46, P.purple[1]); pen.textC("BUS", x0 + 33, y + 20, "#efe9ff"); pen.textC("12", x0 + 33, y + 28, "#efe9ff", 2);
        pen.r(x0 + 12, gy - 24, w - 24, 3, P.wood[3]); pen.r(x0 + 14, gy - 21, 2, 21, P.ink2); pen.r(x1 - 16, gy - 21, 2, 21, P.ink2);
      } else if (p.kind === "billboard") {
        pen.r(x0 - 14, y - 70, w + 28, 70, P.ink); pen.r(x0 - 12, y - 68, w + 24, 66, "#f7efdc");
        pen.r(x0 - 12, y - 68, w + 24, 14, P.navy[3]); pen.textC("MAPLE JUNCTION", (x0 + x1) / 2, y - 64, "#fbf8f1");
        pen.textC("FALL FESTIVAL", (x0 + x1) / 2, y - 46, P.burg[3], 2); pen.textC("OCT 19 . MAIN ST", (x0 + x1) / 2, y - 28, P.orange[2]);
        foliage(pen, x0 + 6, y - 14, 6, P.leaf, 3);
        pen.r(x0, y, w, 4, P.steel[2]); pen.h(x0, y, w, "#f2e6c9"); pen.h(x0, y + 4, w, P.ink);
        for (const d of [Math.round(w * 0.3), Math.round(w * 0.7)]) pen.r(x0 + d, y + 4, 4, gy - y - 4, P.steel[1]);
      }
    }
    // street lamps and the traffic signal host real anchors
    for (const a of C.anchors) if ((a.kind === "lamp" || a.kind === "signal") && roomOf(a.x, a.y) === Q.id) {
      const x = X(a.x), y = X(a.y);
      if (a.kind === "lamp") { pen.r(x - 30, y - 2, 3, gy - y + 2, P.ink2); pen.r(x - 30, y - 4, 32, 3, P.ink2); pen.r(x - 4, y - 2, 10, 4, P.ink2); pen.h(x - 3, y + 2, 8, "#fff2c0"); }
      else { pen.r(x - 2, y - 10, 4, gy - y + 10, P.ink2); pen.r(x - 6, y - 50, 13, 40, P.ink); ["#e25454", "#f5d040", "#7cf29b"].forEach((c, i) => pen.disc(x, y - 43 + i * 12, 4, i === 2 ? c : P.ink2)); }
    }
  }
  // Bake native pixels with the same logical origins as the original campus catalog.
  const layerCanvas = (w,h) => K.canvas(w*K.DENSITY,h*K.DENSITY);
  const MiB=1048576, budgets=new Map(), usage=new WeakMap();
  const clock=()=>g.performance?.now?.()??Date.now();
  const cost=v=>v?.cv?v.cv.width*v.cv.height*4:0;
  function release(v){if(v?.cv){v.cv.width=1;v.cv.height=1;}}
  function evict(cache,key){const v=cache.get(key);cache.delete(key);release(v);}
  function hit(cache,key){const v=cache.get(key);cache.delete(key);cache.set(key,v);if(v)usage.set(v,clock());return v;}
  function remember(cache,key,value,limit,bytes) {
    budgets.set(cache,bytes);let total=cost(value);for(const v of cache.values())total+=cost(v);
    while(cache.size&&(cache.size>=limit||total>bytes)){const k=cache.keys().next().value;total-=cost(cache.get(k));evict(cache,k);}
    cache.set(key,value);if(value)usage.set(value,clock());return value;
  }
  let lastTrim=-Infinity;
  function trimCaches(now=clock()){
    if(now-lastTrim<2000)return;lastTrim=now;
    // Both split-screen viewports touch the same shared cache. Never drop a recently used surface.
    for(const cache of budgets.keys())for(const [key,v] of cache)if(v&&now-(usage.get(v)??now)>15000)evict(cache,key);
  }
  function cacheStats(){const groups={rooms:cache,facades,grounds,solids:solidCache,props:spriteCache};return Object.fromEntries(Object.entries(groups).map(([k,m])=>[k,{count:m.size,bytes:[...m.values()].reduce((a,v)=>a+cost(v),0),limit:budgets.get(m)||0}]));}
  // ------------------------------------------------------------------ public: bake a room layer
  const cache = new Map();
  function bakeRoom(id) {
    if(cache.has(id))return hit(cache,id);
    const r = C.rooms[id], Q = ctxRoom(r);
    const cv = layerCanvas(Q.W, Q.H), pen = new Pen(cv.getContext("2d"), Q.L, Q.T);
    const plats = C.plats.filter(p => { const cx = (p.x0 + p.x1) / 2, cy = Math.min(p.y0, p.y1) - 2; return roomOf(cx, cy) === id || roomOf(cx, (p.y0 + p.y1) / 2 - 2) === id; });
    if (FT.HubArt && FT.HubArt.themes[r.theme]) FT.HubArt.themes[r.theme](pen, Q, plats, r);
    else if (!r.outdoor) {
      switch (r.theme) {
        case "bathroom":
          for(let i=0;i<2;i++)FT.RoomArt.drawItem(pen,Q,{asset:'bathroom-checkpoint-'+i,x:i*300,y:0,w:300,h:240});
          FT.InteriorArt?.base(pen,Q,r);   // projected floor plane + ceiling cutaway cover the flat bands
          pen.textC((r.school===1?'SUNCREST':'NORTHFIELD')+' / RESTROOM',Q.L+300,Q.T+82,'#365854');FT.InteriorArt?.after(pen,Q,r);break;
        case "custodial":
          FT.InteriorArt?.base(pen,Q,r);   // the wall art leaves the floor and ceiling bands open for the projected planes
          for(let i=0;i<2;i++)FT.RoomArt.drawItem(pen,Q,{asset:'custodial-checkpoint-'+i,x:i*200,y:0,w:200,h:300});
          FT.InteriorArt?.after(pen,Q,r);break;
        case "vent":
          FT.InteriorArt?.base(pen,Q,r);   // projected floor plane + ceiling cutaway, then the galvanized back panels
          for(let i=0;i<(r.x1-r.x0)/300;i++)FT.RoomArt.drawItem(pen,Q,{asset:'vent-duct-low',x:i*200,y:0,w:200,h:40});break;
        case "gym": decorateGym(pen, Q, plats); break;
        case "hall": decorateHall(pen, Q); if(!FT.RoomArt?.scene(r)) decorateTrophy(pen, Q, plats); break;
        case "library": decorateLibrary(pen, Q, plats); break;
        case "stair": decorateStair(pen, Q); break;
        case "classroom": decorateClassroom(pen, Q, plats); decorateCounter(pen, Q, plats); break;
        case "robotics": decorateRobotics(pen, Q, plats); break;
      }
      aoBands(pen, Q.L, Q.T, Q.W, Q.H);
    } else if (r.theme === "roof") decorateRoof(pen, Q, plats);
    else decorateOutdoor(pen, Q, plats);
    if(!FT.HubArt?.themes[r.theme]&&(r.theme==="stair"||r.theme==="courtyard"))stairTower(pen,plats,Q.school,Q.F,r.outdoor);
    FT.RoomArt?.paint(pen,Q,r);
    for(const d of C.backgroundDoors||[])for(const a of [d.a,d.b])if(a.room===id){
      const x=X(a.x),y=X(a.y-C.DOOR_H)-14,label=a===d.a?'RESTROOM':'STAIRWELL',w=pen.textW(label)+10;
      // Recess and frame shadow, drawn into the authored room instead of HUD.
      const l=X(a.x-d.width/2),rr=X(a.x+d.width/2),top=X(a.y-C.DOOR_H),bot=X(a.y);
      pen.r(l-5,top-5,rr-l+10,bot-top+5,'#423e38');
      pen.r(l-4,top-4,rr-l+8,bot-top+4,r.school===1?'#77767a':'#9b8870');
      pen.r(l-3,top-3,rr-l+6,bot-top+3,'#373a3c');
      pen.r(x-w/2-1,y-1,w+2,12,P.ink);pen.r(x-w/2,y,w,10,'#2c444b');
      pen.h(x-w/2+1,y+1,w-2,'#617b7b');pen.textC(label,x,y+2,'#f1e4bc');
    }
    // Grates: seen from the room below (ceiling louvres) and from inside the duct (lit slats). The closet's is part of its wall art.
    for(const v of C.vents||[]){
      const gx=X(v.x)-20-Q.L;
      if(v.drop.room===id&&r.theme!=='custodial')FT.RoomArt.drawItem(pen,Q,{asset:'vent-grate',x:gx,y:r.theme==='hall'?3:2,w:40,h:10});
      if(v.duct.room===id)FT.RoomArt.drawItem(pen,Q,{asset:'vent-grate-lit-low',x:gx,y:2,w:40,h:6});
    }
    for(const p of C.passages||[])for(const [rid,dx,dy,label] of [[p.b,46,14,'CUSTODIAL'],[p.a,-45,27,'RESTROOM']])if(rid===id){
      const x=X(p.x+dx),y=X(p.y-C.DOOR_H)-dy,w=pen.textW(label)+10;pen.r(x-w/2,y,w,10,'#2c444b');pen.textC(label,x,y+2,'#f1eedc');
    }
    for (const p of plats) paintPlat(pen, p, Q.school, Q.F);
    for (const a of C.anchors) if (roomOf(a.x, a.y) === id || roomOf(a.x, a.y + 30) === id) paintAnchor(pen, a, Q.school);
    // banner stands (objective markers) are painted as part of the gym floor
    C.stands.forEach((st, team) => { if (C.hub || roomOf(st.x, -30) !== id) return; const x = X(st.x), fy = Q.F - 12; const ramp = team ? P.orange : P.navy; pen.r(x - 27, fy - 4, 54, 4, P.ink2); pen.r(x - 26, fy - 3, 52, 2, ramp[3]); pen.h(x - 26, fy - 3, 52, ramp[5]); for (let i = -36; i <= 36; i += 6) pen.r(x + i, fy + 2, 3, 1, ramp[4]); pen.textC("HOME", x, fy - 12, ramp[3]); });
    const out = { cv, ox: Q.L, oy: Q.T };
    return remember(cache,id,out,7,64*MiB);
  }
  // ------------------------------------------------------------------ facades seen from outdoors
  const facades = new Map();
  // Ground section under each ground-floor room: interior floor slab and foundation, courtyard lawn,
  // Maple Street curb, Sun Court plaza paving. Baked once per room, drawn under the walking line.
  const grounds = new Map();
  const GROUND = { 7: "lawn", 8: "street", 9: "plaza" };
  function groundSection(rid) {
    if (grounds.has(rid)) return hit(grounds,rid);
    const r = C.rooms[rid], L = X(r.x0), R = X(r.x1), W = R - L, Hh = 120, school = r.school === 1 ? S : r.school === 0 ? N : r.x0 > C.TOTAL / 2 ? S : N;
    const cv = layerCanvas(W, Hh), pen = new Pen(cv.getContext("2d"), L, 0), kind = (C.groundKinds || GROUND)[rid] || "interior";
    if (kind.startsWith("hub")) { FT.HubArt.ground(kind, pen, L, R, W, Hh, rid); const hubOut = { cv, ox: L, oy: 0 }; return remember(grounds, rid, hubOut, 8, 12 * MiB); }
    if (kind === "interior") {
      const edge = school === N ? P.wood[2] : "#5a5262";
      pen.r(L, 0, W, 2, edge); pen.r(L, 2, W, 5, P.concrete[4]); pen.h(L, 2, W, P.concrete[5]); pen.h(L, 7, W, P.concrete[2]);
      pen.r(L, 8, W, 9, P.concrete[1]); for (let x = L + 6; x < R; x += 24) pen.p(x, 12, P.concrete[0]); for (let x = L; x < R; x += 96) pen.v(x, 8, 9, P.concrete[0]);
      pen.r(L, 17, W, Hh - 17, "#2b2421"); for (let i = 0; i < W / 9; i++) pen.p(L + Math.floor(hash(i, rid) * W), 38 + Math.floor(hash(i, rid + 3) * 70), "#3a302b");
    } else if (kind === "street") {
      pen.r(L, 0, W, 2, P.concrete[5]); pen.r(L, 2, W, 6, P.concrete[4]); pen.h(L, 8, W, P.concrete[2]); for (let x = L; x < R; x += 40) pen.v(x, 0, 8, P.concrete[3]);
      pen.r(L, 9, W, 8, "#55504a"); for (let x = L; x < R; x += 3) pen.p(x, 10 + (x % 5), "#6e6862");
      pen.r(L, 17, W, Hh - 17, "#3a2e26"); for (let i = 0; i < W / 7; i++) pen.p(L + Math.floor(hash(i, 88) * W), 20 + Math.floor(hash(i, 89) * 90), "#4b3d31");
    } else if (kind === "lawn") {
      pen.r(L, 0, W, 3, P.leaf[3]); for (let x = L; x < R; x += 2) pen.p(x, (x % 3) ? 0 : 1, P.leaf[4]); pen.h(L, 3, W, P.leaf[1]);
      pen.r(L, 4, W, 14, "#5a4030"); for (let i = 0; i < W / 5; i++) pen.p(L + Math.floor(hash(i, 71) * W), 6 + Math.floor(hash(i, 72) * 11), i % 3 ? "#6e5240" : "#8b8274");
      pen.r(L, 18, W, Hh - 18, "#3a2b22");
    } else {
      pen.r(L, 0, W, 4, P.stucco[4] || "#e3d2b8"); for (let x = L; x < R; x += 12) pen.v(x, 0, 4, P.stucco[2] || "#b9a68a"); pen.h(L, 4, W, P.burg[3]);
      pen.r(L, 5, W, 5, "#c9b48f"); pen.r(L, 10, W, Hh - 10, "#3d3028"); for (let i = 0; i < W / 8; i++) pen.p(L + Math.floor(hash(i, 61) * W), 14 + Math.floor(hash(i, 62) * 90), "#4c3d32");
    }
    if (r.outdoor && r.theme !== "roof") {
      // Continuous soil and shared curb cross-section at invisible room boundaries.
      for (let x = L; x < R; x++) {
        pen.v(x, 18, Hh - 18, "#392e27");
        if (hash(x, 101) < .27) pen.p(x, 20 + Math.floor(hash(x,102)*96), "#4b3c31");
        if (C.hub || !outdoorEntry(x)) continue;
        pen.v(x, 0, 2, P.concrete[5]); pen.v(x, 2, 6, P.concrete[4]);
        if (((x%32)+32)%32 === 0) pen.v(x, 0, 8, P.concrete[3]);
        pen.p(x, 8, P.concrete[2]); pen.v(x, 9, 9, "#55504a");
        if (hash(x,103) < .4) pen.p(x, 10 + Math.floor(hash(x,104)*7), "#6e6862");
      }
    }
    if (C.hub) FT.HubArt.groundOverlay(pen, rid, L, R);
    const out = { cv, ox: L, oy: 0 }; return remember(grounds,rid,out,8,12*MiB);
  }
  function bakeFacade(school) {
    if (facades.has(school)) return hit(facades,school);
    if (typeof school === "string") { const o = FT.HubArt.facade(school, layerCanvas, Pen); return remember(facades, school, o, 3, 65 * MiB); }
    const x0w = school ? C.TOTAL - 4400 : 0, x1w = school ? C.TOTAL : 4400;
    const L = X(x0w), R = X(x1w), T = X(C.ROOF_Y), F = 0, W = R - L;
    const cv = layerCanvas(W, F - T), pen = new Pen(cv.getContext("2d"), L, T);
    if (school === N) {
      M.brick(pen, L, T, W, F - T, P.brickN, P.mortarN, 31);
      // limestone base, string courses, cornice with dentils
      pen.r(L, F - 26, W, 26, P.concrete[4]); for (let x = L; x < R; x += 22) pen.v(x, F - 26, 26, P.concrete[3]); pen.h(L, F - 26, W, P.concrete[5]);
      pen.r(L, T, W, 9, P.concrete[4]); pen.h(L, T + 9, W, P.concrete[2]); for (let x = L; x < R; x += 6) pen.r(x, T + 10, 3, 3, P.concrete[4]);
      pen.r(L, X(C.UP_Y) - 4, W, 5, P.concrete[4]); pen.h(L, X(C.UP_Y) + 1, W, P.concrete[2]);
      for (const fy of [X(C.UP_Y) - 6, F - 28]) for (let x = L + 30; x + 50 < R - 40; x += 110) {
        windowPane(pen, x, fy - 150, 50, 120, N, { arch: true, opaque: true });
        pen.r(x + 21, fy - 165, 8, 7, P.concrete[5]); pen.r(x - 6, fy - 26, 62, 4, P.concrete[4]);
      }
      // ivy climbing the brick, downspouts at the bays
      for (let i = 0; i < 18; i++) { const ix = L + 20 + Math.floor(hash(i, 41) * (W - 40)), iy = F - 30 - Math.floor(hash(i, 42) * 200); for (let k = 0; k < 6; k++) foliage(pen, ix + Math.round(Math.sin(k) * 6), iy - k * 14, 5 + (k % 3), P.leaf, i * 9 + k); }
      for (let x = L + 140; x < R; x += 660) { pen.r(x, T + 12, 4, F - T - 38, P.steel[2]); pen.v(x, T + 12, F - T - 38, P.steel[4]); }
      const cx = R - 520; pen.r(cx - 122, T + 28, 244, 38, P.concrete[5]); pen.r(cx - 118, T + 32, 236, 30, P.navy[2]); pen.textC("NORTHFIELD ACADEMY", cx, T + 38, P.navy[7], 2); pen.textC("FOUNDED 1923", cx, T + 52, P.gold[4]);
      crest(pen, cx - 150, T + 48, N, 1); crest(pen, cx + 150, T + 48, N, 1);
    } else {
      pen.r(L, T, W, F - T, P.stucco[3]); for (let y = T + 20; y < F; y += 60) pen.h(L, y, W, P.stucco[2]); for (let x = L; x < R; x += 120) pen.v(x, T, F - T, P.stucco[2]);
      pen.r(L, T, W, 12, P.orange[3]); pen.h(L, T + 12, W, P.burg[3]); pen.r(L, F - 24, W, 24, P.burg[3]); pen.h(L, F - 24, W, P.burg[5]);
      for (const fy of [X(C.UP_Y), F - 24]) {
        for (let x = L + 40; x + 140 < R - 40; x += 200) {
          windowPane(pen, x, fy - 170, 140, 120, S, { cols: 4, opaque: true });
          pen.r(x - 8, fy - 180, 156, 5, P.steel[3]); pen.h(x - 8, fy - 180, 156, P.steel[5]); for (let i = 0; i < 156; i += 8) pen.v(x - 8 + i, fy - 175, 4, P.steel[2]);
          for (const d of [-10, 144]) { pen.r(x + d, fy - 176, 5, 132, P.orange[3]); pen.v(x + d, fy - 176, 132, P.orange[5]); }
        }
      }
      const cx = L + 520; pen.r(cx - 124, T + 26, 248, 44, P.burg[3]); pen.h(cx - 124, T + 26, 248, P.burg[5]); pen.textC("SUNCREST HIGH SCHOOL", cx, T + 34, P.gold[4], 2); pen.textC("HOME OF THE WILDCATS", cx, T + 52, "#fbf8f1"); crest(pen, cx - 154, T + 48, S, 1); crest(pen, cx + 154, T + 48, S, 1);
    }
    const out = { cv, ox: L, oy: T };
    return remember(facades,school,out,2,65*MiB);
  }
  // ------------------------------------------------------------------ parallax backdrop (sky, clouds, town)
  let strips = null;
  function makeStrips() {
    const town = layerCanvas(1400, 120), tp = new Pen(town.getContext("2d"));
    // far layer: cool hills, water tower with "MAPLE JCT", church steeple, rooftops
    for (let x = 0; x < 1400; x++) { const h = 40 + Math.round(Math.sin(x * Math.PI * 4 / 1400) * 10 + Math.sin(x * Math.PI * 8 / 1400) * 5); tp.v(x, 120 - h, h, "#9fb1bf"); }
    for (let i = 0; i < 40; i++) { const x = 16 + Math.floor(hash(i, 1) * 1320), w = 18 + Math.floor(hash(i, 2) * 30), h = 14 + Math.floor(hash(i, 3) * 22); tp.r(x, 120 - h - 20, w, h + 20, "#8ea2b3"); for (let k = 0; k < w / 2; k++) tp.h(x + k, 120 - h - 20 - Math.floor(k * 0.6), w - 2 * k, "#8ea2b3"); }
    const wx = 520; tp.r(wx - 2, 30, 4, 70, "#7d91a3"); tp.r(wx - 14, 30, 4, 70, "#7d91a3"); tp.r(wx + 10, 30, 4, 70, "#7d91a3"); tp.r(wx - 20, 14, 40, 18, "#8ea2b3"); tp.r(wx - 18, 10, 36, 4, "#7d91a3"); tp.textC("MAPLE JCT", wx, 20, "#d9e3ea");
    const sx = 1050; tp.r(sx - 6, 40, 12, 60, "#8ea2b3"); for (let k = 0; k < 6; k++) tp.h(sx - 6 + k, 40 - k * 3, 12 - k * 2, "#8ea2b3"); tp.v(sx, 18, 6, "#8ea2b3");
    const near = layerCanvas(1200, 110), np = new Pen(near.getContext("2d"));
    for (let i = 0; i < 24; i++) { const x = 30 + i * 47 + Math.floor(hash(i, 7) * 12); if (hash(i, 8) > 0.42) { const w = 38 + Math.floor(hash(i, 9) * 20), h = 24 + Math.floor(hash(i, 10) * 16); np.r(x, 110 - h, w, h, "#6f8f7d"); for (let k = 0; k < w / 2 + 4; k++) np.h(x - 4 + k, 110 - h - Math.floor(k * 0.55), w + 8 - 2 * k, "#5f7f6d"); np.r(x + 6, 110 - h + 6, 6, 6, "#a9c2b3"); np.r(x + w - 14, 110 - h + 6, 6, 6, "#a9c2b3"); } else { const tr = 16 + Math.floor(hash(i, 12) * 8), tcy = 104 - Math.round(tr * 0.62) - Math.floor(hash(i, 11) * 6); np.r(x + 18, tcy, 4, 110 - tcy, "#2f4a3a"); foliage(np, x + 20, tcy, tr, ["#2f4a3a", "#3c5c47", "#4a6e55", "#58806a", "#6a957c", "#7fa88f"], i); } }
    np.r(0, 104, 1200, 6, "#5f7f6d");
    const clouds = layerCanvas(1600, 140), cp = new Pen(clouds.getContext("2d"));
    // Two differently shaped cloud banks. Low contrast undersides keep the roof action readable.
    const wisps=[
      [[17,29],[12,39],[7,49],[6,55],[1,62],[0,68],[3,70],[8,63],[14,48]],
      [[24,31],[18,40],[12,47],[9,56],[7,61],[4,67],[0,75],[3,69],[8,51]]
    ];
    for(let i=0;i<9;i++){
      const x=15+Math.floor(hash(i,21)*1450),y=10+Math.floor(hash(i,22)*100);
      const size=.65+hash(i,23)*.5;
      for(const [row,[left,right]] of wisps[i%2].entries()){
        const sy=y+row*size;
        cp.r(x+left*size,sy,(right-left)*size,size,row<5?"#eee2d9":row<7?"#dfd4d3":"#cdbfcc");
      }
    }
    strips = { town, near, clouds };
  }
  // sky bands (each art pixel row picks a colour; dithered seams) — drawn in screen art space
  const skyRGB=P.sky.map(color=>color.slice(1).match(/../g).map(c=>parseInt(c,16)));
  const skyRamp=Array.from({length:96},(_,i)=>{
    const t=(i/95)**1.25*(skyRGB.length-1),lo=skyRGB[Math.floor(t)],hi=skyRGB[Math.ceil(t)],f=t%1;
    return `rgb(${lo.map((n,k)=>Math.round(n+(hi[k]-n)*f)).join(",")})`;
  });
  // Cache the exact integer-row sky ramp as a one-pixel-wide strip. No
  // downsampling: stretching horizontally reproduces the same flat bands.
  const skyStrips=new Map();
  function skyStrip(horizon,height,d){
    const key=horizon+':'+height+':'+d;let cv=skyStrips.get(key);
    if(cv)return cv;
    cv=document.createElement('canvas');cv.width=1;cv.height=height;
    const c=cv.getContext('2d');c.fillStyle=P.sky.at(-1);c.fillRect(0,0,1,height);
    for(let i=0;i<skyRamp.length;i++){
      const top=Math.round(i*horizon*d/skyRamp.length),end=Math.round((i+1)*horizon*d/skyRamp.length);
      if(top>=height)break;if(end<=top)continue;c.fillStyle=skyRamp[i];c.fillRect(0,top,1,end-top);
    }
    if(skyStrips.size>=16)skyStrips.delete(skyStrips.keys().next().value);skyStrips.set(key,cv);return cv;
  }
  function drawBackdrop(ctx, vx, vy, w, h, t) {
    if (!strips) makeStrips();
    const d=K.DENSITY,horizon=Math.max(1,Math.round(h*.7-(vy+h-23)*.22));
    const pen=new Pen(ctx);
    ctx.drawImage(skyStrip(horizon,Math.round(h*d),d),0,0,Math.round(w*d),Math.round(h*d));
    // Low warm sun with a restrained, solid edge.
    const sunX = Math.round(w * 0.18 - vx * 0.006), sunY = horizon - 50;
    pen.disc(sunX,sunY,16,"#fbe1ba");pen.disc(sunX,sunY,12,"#fff0d2");
    // Positive modulo and complete tiling for all camera positions and view sizes.
    const tile = (cv, offset, y) => {
      const start = -(((Math.round(offset * d) % cv.width) + cv.width) % cv.width);
      for (let x = start; x < w * d; x += cv.width) ctx.drawImage(cv, x, Math.round(y*d));
    };
    tile(strips.clouds, vx * .08 + t * 3, Math.round(horizon * .15));
    tile(strips.town, vx * .2, horizon - 100);
    tile(strips.near, vx * .4, horizon - 70);
    ctx.fillStyle = "#4f6f5d"; ctx.fillRect(0, (horizon + 40)*d, w*d, Math.max(0, h - horizon - 40)*d);
  }
  // ------------------------------------------------------------------ cut sections (walls, slabs, ground)
  const solidCache = new Map();
  function solidArt(i) {
    if (solidCache.has(i)) return hit(solidCache,i);
    const s = C.solids[i]; if (s.mat === "air" || s.kind === "ground") { solidCache.set(i, null); return null; }
    const L = X(s.x0), T = X(s.y0), R = X(s.x1), B = X(s.y1), w = Math.min(R - L, 4000), h = Math.min(B - T, 2000);
    const cv = layerCanvas(w, h), pen = new Pen(cv.getContext("2d"), L, T);
    const north = s.school !== undefined ? s.school === 0 : s.x0 < C.TOTAL / 2;
    if (s.hub && FT.HubArt.solid(pen, s, L, T, w, h)) { /* drawn by the hub kit */ }
    else if (s.kind === "hvac") { pen.r(L, T, w, h, P.steel[3]); for (let x = L + 4; x < L + w - 30; x += 5) pen.v(x, T + 6, h - 12, P.steel[1]); pen.disc(L + w - 18, T + h / 2, 12, P.steel[1]); pen.disc(L + w - 18, T + h / 2, 9, P.steel[2]); pen.h(L, T, w, P.steel[5]); pen.r(L, T, w, 1, "#f2e6c9"); }
    else if (s.kind === "parapet") { pen.r(L, T, w, h, north ? P.brickN[3] : P.stucco[2]); pen.r(L, T, w, 3, north ? P.concrete[4] : P.orange[3]); }
    else if (s.kind === "edge") { M.brick(pen, L, T, w, h, north ? P.brickN : ["#8a7a63", "#a6957a", "#bba98b", "#ccbb9c", "#dbcbad", "#e6d8bc"], north ? P.mortarN : ["#9d917e", "#b5a993", "#cbbfa8"], i); }
    else {
      // cross-section: poché fill with a crisp edge; slabs show their floor build-up
      const base = s.kind === "slab" ? P.concrete[1] : north ? "#3e2a2a" : "#4a4340";
      pen.r(L, T, w, h, base);
      for (let k = 0; k < w + h; k += 6) for (let j = 0; j < h; j++) { const x = L + k - j; if (x >= L && x < L + w && (j + k) % 6 === 0) pen.p(x, T + j, s.kind === "slab" ? P.concrete[2] : north ? "#4b3434" : "#57504c"); }
      pen.r(L, T, w, 1, P.ink); pen.r(L, T + h - 1, w, 1, P.ink); pen.v(L, T, h, P.ink); pen.v(L + w - 1, T, h, P.ink);
      if (s.kind === "slab") { pen.h(L, T, w, P.concrete[4]); pen.h(L, T + 1, w, P.concrete[3]); }
    }
    const out = { cv, ox: L, oy: T }; return remember(solidCache,i,out,80,12*MiB);
  }
  // ------------------------------------------------------------------ dynamic gameplay sprites
  function drawDoor(pen, d, st, leafOnly = false) {
    const x = X(d.x0), w = X(d.x1) - x, y = X(d.y0), h = X(d.y1) - y, north = d.school !== 1;
    const wood = north ? P.wood : null;
    if (!leafOnly) {
      pen.r(x - 2, y - 5, w + 4, h + 5, P.ink); pen.r(x - 1, y - 4, w + 2, 3, north ? P.wood[4] : P.steel[4]);
      pen.r(x, y - 1, w, h + 1, P.void);
    }
    if(st.state==="broken"||(st.hp===0&&st.open>=.98))return;
    const open = Number.isFinite(st.open)?st.open:(st.state === "open" || st.state === "swing" ? (st.state === "swing" ? 1 : 0.85) : 0);
    const dw = Math.max(3, Math.round(w * (1 - open * 0.78)));
    const dx = st.dir < 0 ? x + w - dw : x;
    const body = north ? P.wood[3] : P.burg[3], hi = north ? P.wood[5] : P.burg[5], lo = north ? P.wood[1] : P.burg[1];
    pen.r(dx, y, dw, h, body); pen.v(dx, y, h, hi); pen.v(dx + dw - 1, y, h, lo);
    if (dw > 10) { pen.r(dx + 3, y + 8, dw - 6, 20, st.glass===false?P.void:P.glass[1]); if(st.glass!==false)pen.r(dx + 4, y + 9, 2, 18, P.glass[3]); pen.r(dx + dw - 5, y + Math.floor(h * 0.55), 2, 5, P.gold[4]); pen.r(dx + 3, y + h - 22, dw - 6, 1, lo); pen.r(dx + 3, y + h - 12, dw - 6, 8, north ? P.wood[2] : P.steel[3]); }
    if(dw>10){
      pen.r(dx+3,y+8,dw-6,1,P.ink2);
      if(st.glass!==false)pen.line(dx+4,y+25,dx+dw-4,y+11,"rgba(254,246,215,.48)");
      pen.r(dx+dw-6,y+Math.floor(h*.55)+1,3,2,north?"#c4914c":"#d4c2a2");
      for(let i=14;i<h-8;i+=29)pen.r(dx+.5,y+i,1,3,lo);
    }
    if (st.state === "closed" && dw > 10 && FT.doorRule && FT.doorRule(d, "locked")) drawPadlock(pen, dx + dw - 7, y + Math.floor(h * 0.55) + 6, lo);
    if(st.state === "closed") for (let i = Math.round(3 * st.hp / (FT.doorRule ? FT.doorRule(d, "hp") : 3)); i < 3; i++) { pen.line(dx + 2, y + 34 + i * 10, dx + dw - 3, y + 38 + i * 10, P.ink2); pen.p(dx + Math.floor(dw / 2), y + 36 + i * 10, hi); }
  }
  // Locked door: a small brass padlock hanging from a steel staple just under the handle. Hand-placed pixels on the
  // art grid: steel shackle (lit outer edge, shaded inner), brass body with an upper-left highlight cluster, dark
  // base edge, keyhole, and a 1-px contact shadow on the leaf (lo = the leaf's own shadow colour).
  function drawPadlock(pen, ox, oy, lo) {
    const S = P.steel, G = P.gold;
    pen.r(ox + 2, oy - 1, 2, 1, S[1]);                                   // staple plate under the handle
    pen.r(ox + 2, oy, 2, 1, S[5]);                                       // shackle crown
    pen.p(ox + 1, oy + 1, S[4]); pen.p(ox + 1, oy + 2, S[3]);            // shackle legs: lit left,
    pen.p(ox + 4, oy + 1, S[2]); pen.p(ox + 4, oy + 2, S[1]);            //                shaded right
    pen.r(ox, oy + 3, 5, 4, G[3]);                                       // body
    pen.r(ox + 1, oy + 3, 4, 1, G[4]); pen.p(ox, oy + 3, G[5]); pen.p(ox, oy + 4, G[4]);   // highlight cluster
    pen.r(ox + 5, oy + 3, 1, 4, G[1]); pen.r(ox, oy + 7, 6, 1, G[0]);    // shade side + base edge
    pen.p(ox + 2, oy + 5, P.ink); pen.p(ox + 2, oy + 6, G[1]);           // keyhole
    pen.r(ox + 1, oy + 8, 5, 1, lo); pen.r(ox + 6, oy + 4, 1, 4, lo);    // contact shadow on the leaf
  }
  function drawDoorSign(pen, d, side) {
    const other = C.rooms[side === "a" ? d.b : d.a], label = other.short.toUpperCase();
    const w = pen.textW(label) + 8, y = X(d.y0) - 18;
    const x = side === "a" ? X(d.x0) - 4 - w : X(d.x1) + 4;
    pen.r(x, y, w, 11, P.ink); pen.r(x + 1, y + 1, w - 2, 9, "#1f6b45"); pen.text(label, x + 4, y + 3, "#e8fff2");
    const ax = side === "a" ? x + w : x - 4; pen.r(ax, y + 4, 4, 3, "#1f6b45"); pen.p(side === "a" ? ax + 3 : ax, y + 5, "#e8fff2");
  }
  function drawBreakable(pen, k, st) {
    const x = X(k.x0), y = X(k.y0), w = X(k.x1) - x, h = X(k.y1) - y;
    if (st.broken) {
      if (k.mat === "glass") { for (let i = 0; i < w; i += 3) pen.r(x + i, y + (i % 2), 2, 3 + (i % 3), P.glass[2]); for (let i = 0; i < w; i += 4) pen.r(x + i, y + h - 3 - (i % 2), 2, 3, P.glass[1]); }
      else { for (let i = 0; i < w; i += 5) { pen.r(x + i, y, 3, 2 + (i % 3), P.wood[2]); pen.r(x + i, y + h - 2 - (i % 2), 4, 2, P.wood[1]); } }
      return;
    }
    const dmg = 1 - st.hp / C.breakables[k.id].hp;
    if (k.mat === "glass") {
      pen.r(x, y, w, h, P.glass[1]); pen.r(x, y, w, 1, P.ink); pen.r(x, y + h - 1, w, 1, P.ink);
      for (let i = 0; i < h; i++) pen.r(x + 2 + Math.floor(i * 0.5) % Math.max(1, w - 4), y + i, 2, 1, P.glass[3]);
      if (k.kind === "skylight") for (let i = 0; i < w; i += 18) pen.v(x + i, y, h, P.steel[2]);
      pen.r(x, y, w, 1, P.glass[3]);
    } else {
      M.planks(pen, x, y, w, h, P.wood, k.id, 9); pen.h(x, y, w, P.wood[5]); pen.r(x + 6, y + 2, 2, 2, P.wood[0]); pen.r(x + w - 10, y + 3, 2, 2, P.wood[0]);
    }
    if (dmg > 0.04) {
      const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2), n = 3 + Math.floor(dmg * 6), col = k.mat === "glass" ? "#ffffff" : P.wood[0];
      for (let i = 0; i < n; i++) { const a = i * 2.1; pen.line(cx, cy, cx + Math.cos(a) * w * 0.5 * Math.min(1, dmg + 0.3), cy + Math.sin(a) * h * 0.7, col); }
    }
  }
  function drawLadder(pen, l) {
    const x0 = X(l.x0), x1 = X(l.x1), y0 = X(l.y0) - 20, y1 = X(l.y1);
    pen.r(x0 - 1, y0, 3, y1 - y0, P.steel[2]); pen.r(x1 - 1, y0, 3, y1 - y0, P.steel[2]); pen.v(x0 - 1, y0, y1 - y0, P.steel[4]); pen.v(x1 - 1, y0, y1 - y0, P.steel[4]);
    for (let y = y1 - 6; y > y0 + 2; y -= 8) { pen.r(x0, y, x1 - x0, 2, P.steel[3]); pen.h(x0, y, x1 - x0, P.steel[5]); }
    for (let i = 0; i <= x1 - x0; i++) { const t = (i / (x1 - x0)) * 2 - 1; pen.p(x0 + i, y0 - Math.round(Math.sqrt(1 - t * t) * 6), P.steel[3]); }
  }
  function drawLift(pen, l, y) {
    const x0 = X(l.x0), x1 = X(l.x1), yy = X(y), w = x1 - x0;
    for (let i = 0; i < w; i += 6) { pen.r(x0 + i, yy, 3, 6, P.yellow[2]); pen.r(x0 + i + 3, yy, 3, 6, P.ink); }
    pen.h(x0, yy, w, "#fff3b0"); pen.h(x0, yy + 6, w, P.ink);
    pen.v(x0 + 6, yy - 90, 90, P.steel[1]); pen.v(x1 - 7, yy - 90, 90, P.steel[1]); pen.h(x0 + 6, yy - 90, w - 12, P.steel[2]);
    for (let i = 0; i < 3; i++) pen.h(x0 + 6, yy - 30 - i * 28, w - 12, P.steel[1]);
  }
  function drawSwitch(pen, sw, moving) {
    const x = X(sw.x), y = X(sw.y);
    pen.r(x - 6, y - 50, 12, 18, P.ink); pen.r(x - 5, y - 49, 10, 16, P.steel[5]); pen.r(x - 3, y - 46, 6, 9, moving ? P.yellow[2] : P.red[2]); pen.p(x - 2, y - 45, "#ffffff");
    pen.text("LIFT", x - 7, y - 57, P.ink);
  }
  function drawSpill(pen, s) {
    const x0 = X(s.x0), x1 = X(s.x1), y = X(s.y), col = s.kind === "paint" ? P.orange[3] : "#6a3218";
    pen.r(x0 + 4, y - 2, x1 - x0 - 8, 2, col); pen.r(x0 + 10, y - 3, x1 - x0 - 24, 1, col); pen.h(x0 + 12, y - 3, 6, "rgba(255,255,255,0.6)");
  }
  function drawBannerFlag(pen, b, t, carried, cloth) {
    const x = X(b.x), y = X(b.y), ramp = b.team ? P.orange : P.navy, dir = carried ? (b.face || 1) : 1;
    pen.r(x-1,y-48,3,48,"#46404c");pen.r(x-.5,y-48,1,47,"#b8b4bf");
    pen.r(x-.5,y-48,.5,47,"#eee2cc");pen.disc(x+.5,y-48.5,1.5,P.gold[2]);pen.p(x-.5,y-49.5,P.gold[5]);
    if(FT.FlagCloth?.draw(pen,cloth,b.team))return;
    for (let i = 0; i < 20; i++) { const wave = Math.round(Math.sin(t * 6 + i * 0.5) * 1.5); pen.v(x + dir * (i + 1), y - 46 + wave, 18 - (i > 16 ? (i - 16) * 2 : 0), i % 7 === 0 ? ramp[2] : ramp[3]); pen.p(x + dir * (i + 1), y - 46 + wave, ramp[5]); }
    pen.text(b.team ? "S" : "N", x + dir * 8 - 1, y - 40, b.team ? P.gold[5] : P.navy[7]);
  }
  // ------------------------------------------------------------------ prop sprites (outlined: physical, usable)
  const spriteCache = new Map();
  function propSprite(p) {
    const bank=FT.StudioAssets, indexKey=['can','paint','book'].includes(p.kind)?`${p.kind}:${(p.id||0)%(p.kind==='book'?4:3)}`:null, artKey=bank?.[indexKey]?indexKey:p.kind==='vending'?`vending:${p.school??0}`:p.variant&&bank?.[`${p.kind}:${p.variant}`]?`${p.kind}:${p.variant}`:bank?.[`${p.kind}:default`]?`${p.kind}:default`:p.kind;
    const art=bank?.[artKey];
    const key = art?'studio|'+artKey:p.kind + "|" + (p.variant || "") + "|" + (p.school ?? 0) + "|" + (p.ext ? 1 : 0) + "|" + (p.kind === "led" ? 0 : (p.id % 12));
    if (spriteCache.has(key)) return hit(spriteCache,key);
    const KD = FT.KINDS[p.kind]; if (!KD) return null;
    const w = Math.max(3, Math.round(KD[0] / K.PX)), h = Math.max(3, Math.round(KD[1] / K.PX)), pad = 2;
    const cv = layerCanvas(w + pad * 2, h + pad * 2), pen = new Pen(cv.getContext("2d"), -pad, -pad);
    if(art&&FT.ArtStudio&&art.w===cv.width&&art.h===cv.height){FT.ArtStudio.paint(cv.getContext('2d'),art);return remember(spriteCache,key,{cv,w,h,pad},220,4*MiB);}
    const o = P.ink;
    const box = (x, y, ww, hh, fill, hi, lo) => { pen.r(x - 1, y - 1, ww + 2, hh + 2, o); pen.r(x, y, ww, hh, fill); if (hi) pen.h(x, y, ww, hi); if (lo) pen.h(x,y+hh-.5,ww,lo);
      if(ww>=6&&hh>=4&&hi){
        pen.r(x+.5,y+1.5,Math.min(ww-1,7),.5,hi);
        pen.r(x+.5,y+2,.5,Math.min(hh-2,4),hi);
      } };
    switch (p.kind) {
      case "springboard": {box(1,h-3,w-2,3,P.wood[3],P.wood[5]);for(let i=4;i<w-4;i+=7){pen.r(i,3,2,h-6,P.steel[2]);pen.r(i+1,4,2,1,P.steel[5]);}box(0,0,w,3,P.wood[4],P.wood[6]);pen.h(3,1,w-6,P.navy[3]);break;}
      case "scooter": {box(0,1,w,3,P.wood[4],P.wood[6]);pen.h(3,2,w-6,P.red[2]);for(const d of [4,w-5]){pen.disc(d,h-2,2,o);pen.p(d,h-2,P.steel[5]);}break;}
      case "chair": { const c = p.variant === "lawn" ? P.green : P.blue; box(1, Math.floor(h * 0.45), w - 2, 3, c[1], c[2]); box(1, 0, 3, Math.floor(h * 0.48), c[1], c[2]); pen.r(1, Math.floor(h * 0.45) + 4, 1, h - Math.floor(h * 0.45) - 4, o); pen.r(w - 2, Math.floor(h * 0.45) + 4, 1, h - Math.floor(h * 0.45) - 4, o); pen.v(2, Math.floor(h * 0.45) + 4, h - Math.floor(h * 0.45) - 4, P.steel[4]); pen.v(w - 3, Math.floor(h * 0.45) + 4, h - Math.floor(h * 0.45) - 4, P.steel[4]); break; }
      case "courtyardtable": { // Slim school lunch/club table; open slide lane, recessed supports.
        const top=p.variant==='street'?'#788f99':p.school?'#a9a59a':'#7b9692';
        const edge=p.variant==='street'?'#4b606b':p.school?'#6c6257':'#415e60';
        // Far feet are muted and inboard, suggesting depth instead of a thick side wall.
        for(const x of [10,w-13]){pen.r(x,4,2,h-7,'#6e7778');pen.r(x-1,h-4,5,1,'#53616a');}
        // Powder-coated tubular steel legs, compact rubber feet.
        for(const x of [5,w-8]){pen.r(x,4,3,h-5,'#303c46');pen.v(x+1,5,h-7,'#a9b6ba');pen.v(x+2,6,h-8,'#677c83');pen.r(x-1,h-2,5,2,'#32333b');}
        pen.r(1,0,w-2,1,'#d3dcd2');pen.r(0,1,w,2,top);pen.r(0,3,w,1,edge);pen.r(2,4,w-4,1,'#34434b');
        pen.h(3,1,w-6,'#c2d0c8');pen.p(3,2,'#edf1dc');pen.p(w-4,2,'#d8dfd2');
        for(const x of [6,w-7])pen.p(x,4,'#bbc5c2');break;
      }
      case "desk": { const top = p.variant === "lunch" ? ["#dfe6ea", "#f6f9fb"] : p.variant === "table" ? [P.wood[3], P.wood[5]] : [P.wood[4], P.wood[6]]; box(0, 0, w, 4, top[0], top[1], P.wood[2]); if (p.variant !== "lunch" && p.variant !== "table") box(3, 5, w - 6, 5, P.steel[3], P.steel[5]); for (const d of [2, w - 4]) { pen.r(d - 1, 4, 3, h - 4, o); pen.v(d, 4, h - 4, P.steel[4]); } break; }
      case "book": box(0, 0, w, h, [P.red[2], P.navy[3], P.green[1], P.gold[2]][p.id % 4], "rgba(255,255,255,.3)"); pen.h(1, Math.floor(h / 2), w - 2, P.cream); break;
      case "can": box(0, 0, w, h, [P.red[2], P.blue[1], P.green[2]][p.id % 3], P.steel[6]); pen.h(0, 0, w, P.steel[5]); pen.v(1, 2, h - 3, "rgba(255,255,255,.45)"); break;
      case "paint": box(0, 0, w, h, P.steel[5], P.steel[6]); pen.r(0, Math.floor(h / 2), w, 3, [P.orange[3], P.blue[1], P.burg[3]][p.id % 3]); break;
      case "tray": box(0, 0, w, h, P.orange[3], P.orange[5]); break;
      case "trashcan": box(0, 0, w, h, P.steel[2], P.steel[3], P.steel[1]); pen.r(-1, 0, w + 2, 3, P.steel[4]); for (let i = 3; i < w - 2; i += 4) pen.v(i, 4, h - 6, P.steel[1]); break;
      case "cone": { const c = p.variant === "wet" ? P.yellow : P.orange; for (let j = 0; j < h; j++) { const ww = Math.max(2, Math.round(2 + (w - 4) * j / h)); pen.r(Math.round((w - ww) / 2) - 1, j, ww + 2, 1, o); pen.r(Math.round((w - ww) / 2), j, ww, 1, c[2] || c[1]); } pen.r(2, Math.floor(h * 0.5), w - 4, 2, "#ffffff"); pen.r(0, h - 2, w, 2, c[1]); break; }
      case "ball": pen.disc(Math.floor(w / 2), Math.floor(h / 2), Math.floor(w / 2), o); pen.disc(Math.floor(w / 2), Math.floor(h / 2), Math.floor(w / 2) - 1, "#e2702d"); pen.h(1, Math.floor(h / 2), w - 2, o); pen.p(Math.floor(w / 2) - 2, 2, "#ffb07a"); break;
      case "lacrosse": pen.disc(Math.floor(w / 2), Math.floor(h / 2), Math.floor(w / 2), o); pen.disc(Math.floor(w / 2), Math.floor(h / 2), Math.floor(w / 2) - 1, "#f4f4f6"); pen.p(Math.floor(w / 2) - 1, 2, "#ffffff"); break;
      case "vending": { const c = (p.school ?? 0) ? P.orange : P.red; box(0, 0, w, h, c[2], c[3], c[1]); pen.r(3, 4, Math.floor(w * 0.6), Math.floor(h * 0.62), P.ink2); for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) pen.r(5 + i * 6, 6 + j * 8, 4, 6, [P.teal[2], P.gold[4], P.green[2], P.pink[1]][(i + j) % 4]); pen.r(w - 10, 8, 6, 16, P.steel[5]); pen.r(4, h - 12, Math.floor(w * 0.6), 6, P.ink); pen.h(1, 1, w - 2, "rgba(255,255,255,.35)"); break; }
      case "locker": box(0, 0, w, h, P.navy[3], P.navy[4], P.navy[1]); for (let k = 0; k < 4; k++) pen.h(4, 6 + k * 3, w - 8, P.navy[1]); pen.r(w - 6, Math.floor(h / 2), 2, 6, P.steel[5]); break;
      case "cart": { const food = p.variant === "food"; box(0, 0, w, h - 6, food ? P.steel[4] : P.steel[3], P.steel[5], P.steel[1]); if (!food) for (let i = 0; i < 3; i++) { pen.disc(8 + i * 14, -1, 5, o); pen.disc(8 + i * 14, -1, 4, "#e2702d"); } else pen.r(3, 3, w - 6, 3, P.steel[6]); for (const d of [5, w - 6]) { pen.disc(d, h - 3, 3, o); pen.p(d, h - 3, P.steel[4]); } break; }
      case "bookcart": { box(0, 0, w, h - 6, p.variant === "supply" ? P.green[1] : P.wood[2], p.variant === "supply" ? P.green[2] : P.wood[4]); for (let i = 0; i < 7; i++) pen.r(3 + i * 5, 3, 4, 12, [P.red[2], P.navy[3], P.gold[2], P.green[1]][i % 4]); for (const d of [5, w - 6]) { pen.disc(d, h - 3, 3, o); pen.p(d, h - 3, P.steel[4]); } break; }
      case "toolbox": box(0, 2, w, h - 2, p.variant === "case" ? P.ink2 : P.red[2], p.variant === "case" ? P.steel[2] : P.red[3]); pen.r(Math.floor(w / 2) - 4, 0, 8, 2, P.steel[4]); break;
      case "robot": box(0, 0, w, h - 5, P.navy[3], P.navy[5]); pen.r(3, 3, 6, 5, P.yellow[2]); pen.r(w - 4, -3, 2, 4, P.steel[3]); for (const d of [5, w - 6]) { pen.disc(d, h - 3, 3, o); pen.p(d, h - 3, P.steel[4]); } break;
      case "stand": pen.r(Math.floor(w / 2) - 1, 8, 2, h - 8, o); pen.r(1, h - 1, w - 2, 1, o); box(1, 0, w - 2, 8, P.ink2, P.steel[3]); pen.r(3, 2, w - 6, 4, "#f2ecdd"); break;
      case "easel": pen.line(1, h - 1, Math.floor(w / 2), 0, P.wood[2]); pen.line(w - 2, h - 1, Math.floor(w / 2), 0, P.wood[2]); box(2, 4, w - 4, Math.floor(h * 0.45), "#fbd9c4", "#ffffff"); pen.disc(Math.floor(w / 2), 6 + Math.floor(h * 0.2), 3, P.orange[3]); break;
      case "debris": pen.r(0, 0, w, h, p.variant === "glass" ? P.glass[2] : p.variant === "metal" ? P.steel[3] : P.wood[3]); pen.p(0, 0, "#ffffff"); break;
      default: return null; // trombone / LED keep Canary's own art
    }
    const out = { cv, w, h, pad }; return remember(spriteCache,key,out,220,4*MiB);
  }
  // Drop every baked layer (used when the active campus definition is swapped).
  function flush() { for (const c of [cache, facades, grounds, solidCache, spriteCache]) for (const k of [...c.keys()]) evict(c, k); }
  function evictRoom(id) { if (cache.has(id)) evict(cache, id); if (grounds.has(id)) evict(grounds, id); }
  FT.PixCampus = { crest, flush, evictRoom, trimCaches, cacheStats, groundSection, STAIR_STYLES, bakeRoom, bakeFacade, drawBackdrop, solidArt, drawDoor, drawDoorSign, drawBreakable, drawLadder, drawLift, drawSwitch, drawSpill, drawBannerFlag, propSprite, LOOK, X };
})(globalThis);
