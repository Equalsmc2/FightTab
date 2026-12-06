/* Canary Reforged renderer.
   A compact 3D skeleton (fixed bone lengths, yaw, lean) keeps anatomy and depth order consistent;
   everything is then painted as flat pixel art by an integer rasteriser at the campus art scale
   (1 art pixel = 1.5 world units). No anti-aliasing, no blur, no pixelation filter.
   Pose selection lives in canary-anim.js; this file only turns a pose into pixels. */
(function (g) {
  "use strict";
  const FT = g.FT, D = Math.PI / 180;
  const PX = 1.5;
  const CUSHION_ART=FT.CushionArt=Object.freeze({inflated:Object.freeze(["......ooooo......", "....ooddddoo.....", "...odhhhhhddo....", "..odhHHhhhMddo...", ".odhHHhhMMMMddo..", ".odhHhMMMMMMmdo..", "odhHhMMSSMMMmmdo.", "odhhMMSssMMMmmdo.", "odhhMMMMMMmmmsdo.", ".odMMMMMmmmssdo..", "..odmmmmsssddo...", "...oodddddoo.....", ".....oooDdo......", "........oddo.....", ".........oooo...."]),flat:Object.freeze(["....ooooooooo....", "..oodhhhhhhddoo..", ".odhHHhMMMmmmddo.", "odhhMMSSMMMMmmsdo", "odMMMMMmmmmssdddo", ".ooddddddddddooo.", "...ooooooooo....."]),palette:Object.freeze({"o": "#422633", "d": "#95394c", "h": "#ec7881", "H": "#ffc4ac", "M": "#da596a", "m": "#b7475c", "s": "#813047", "S": "#f3a496", "D": "#6c2e40"})});
  // Bone lengths in art pixels. They never change, so limbs cannot stretch.
  const BONE = { thigh: 9.5, shin: 9.5, torso: 10, upper: 6.5, fore: 6, hipZ: 2.4, shZ: 3.6, neck: 1.5, head: 8 };
  const W = 104, H = 92, OX = 52, OY = 70;   // cel buffer; feet at (OX, OY)

  // ------------------------------------------------------------------ colour helpers
  const cache32 = new Map();
  function c32(hex) {
    let v = cache32.get(hex); if (v !== undefined) return v;
    const h = hex.replace("#", ""), n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
    v = (255 << 24 | (n & 255) << 16 | ((n >> 8) & 255) << 8 | (n >> 16) & 255) >>> 0;
    cache32.set(hex, v); return v;
  }

  // ------------------------------------------------------------------ integer rasteriser
  class Ras {
    constructor(w, h, density = 1) {
      this.w = w * density; this.h = h * density; this.density = density;
      this.u = new Uint32Array(this.w * this.h);
    }
    point(p) { return this.density === 1 ? p : [p[0] * this.density, p[1] * this.density]; }
    pixel(x,y,c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.u[y * this.w + x] = c; }
    filled(x,y) { return this.u[Math.floor(y*this.density)*this.w+Math.floor(x*this.density)]; }
    clear() { this.u.fill(0); }
    px(x, y, c) { this.pixel(Math.floor(x * this.density), Math.floor(y * this.density), c); }
    // Pixels whose centres lie within r of segment ab.
    cap(a, b, r, c) {
      a = this.point(a); b = this.point(b); r *= this.density;
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - r - 1)), x1 = Math.min(this.w - 1, Math.ceil(Math.max(a[0], b[0]) + r + 1));
      const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - r - 1)), y1 = Math.min(this.h - 1, Math.ceil(Math.max(a[1], b[1]) + r + 1));
      const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, r2 = r * r;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5 - a[0], py = y + 0.5 - a[1];
        const t = L ? Math.max(0, Math.min(1, (px * dx + py * dy) / L)) : 0;
        const ex = px - dx * t, ey = py - dy * t;
        if (ex * ex + ey * ey <= r2) this.u[y * this.w + x] = c;
      }
    }
    disc(p, r, c) { this.cap(p, p, r, c); }
    poly(pts, c) {
      if (pts.length < 3) return;
      if (this.density !== 1) pts = pts.map(p => this.point(p));
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(this.w - 1, Math.ceil(x1)); y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(this.h - 1, Math.ceil(y1));
      const n = pts.length, xs = [];
      for (let y = y0; y <= y1; y++) {
        const cy = y + 0.5;xs.length=0;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const a = pts[i], b = pts[j];
          if ((a[1] > cy) !== (b[1] > cy)) xs.push(a[0] + (cy - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        }
        xs.sort((p, q) => p - q);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const s = Math.max(x0, Math.ceil(xs[k] - 0.5)), e = Math.min(x1, Math.floor(xs[k + 1] - 0.5));
          if(e>=s)this.u.fill(c,y*this.w+s,y*this.w+e+1);
        }
      }
    }
    // Filled polygon with a one-pixel ink rim (rim drawn by dilating the fill).
    inkPoly(pts, c, ink) {
      const d=this.density;
      const tmp=this.mask ||= new Ras(this.w/d,this.h/d,d);
      tmp.clear(); tmp.poly(pts,1);
      const left=Math.max(0,Math.floor(Math.min(...pts.map(p=>p[0]))*d)-1);
      const right=Math.min(this.w-1,Math.ceil(Math.max(...pts.map(p=>p[0]))*d)+1);
      const top=Math.max(0,Math.floor(Math.min(...pts.map(p=>p[1]))*d)-1);
      const bottom=Math.min(this.h-1,Math.ceil(Math.max(...pts.map(p=>p[1]))*d)+1);
      for(let y=top;y<=bottom;y++) for(let x=left;x<=right;x++){
        const i=y*this.w+x;
        if(tmp.u[i]) this.u[i]=c;
        else if((x>0&&tmp.u[i-1])||(x<this.w-1&&tmp.u[i+1])||(y>0&&tmp.u[i-this.w])||(y<this.h-1&&tmp.u[i+this.w])) this.u[i]=ink;
      }
    }
    line(a, b, c) {
      a=this.point(a); b=this.point(b);
      let x0 = Math.floor(a[0]), y0 = Math.floor(a[1]); const x1 = Math.floor(b[0]), y1 = Math.floor(b[1]);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (let k = 0; k < 400; k++) { this.pixel(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    }
    // Hand-drawn grid sprite. flip mirrors horizontally; rot is a quarter-turn count (lossless).
    sprite(grid, colors, x, y, flip, rot, pivot, pitch=0) {
      // Inverse nearest-neighbour sampling at native pixel centres. The old
      // exact quarter-turn path is retained for unarticulated sprites.
      if(pitch){
        const a=(rot*90+pitch)*D, c=Math.cos(a), sn=Math.sin(a), sign=flip?-1:1;
        const w=Math.max(...grid.map(r=>r.length)), h=grid.length, cx=x*this.density,cy=y*this.density;
        const corners=[[-pivot[0]-.5,-pivot[1]-.5],[w-pivot[0]-.5,-pivot[1]-.5],[-pivot[0]-.5,h-pivot[1]-.5],[w-pivot[0]-.5,h-pivot[1]-.5]].map(([u,v])=>[cx+u*sign*c-v*sn,cy+u*sign*sn+v*c]);
        const loX=Math.max(0,Math.floor(Math.min(...corners.map(v=>v[0])))-1),hiX=Math.min(this.w-1,Math.ceil(Math.max(...corners.map(v=>v[0])))+1);
        const loY=Math.max(0,Math.floor(Math.min(...corners.map(v=>v[1])))-1),hiY=Math.min(this.h-1,Math.ceil(Math.max(...corners.map(v=>v[1])))+1);
        for(let j=loY;j<=hiY;j++)for(let i=loX;i<=hiX;i++){
          const dx=i-cx,dy=j-cy, q=Math.round((dx*c+dy*sn)*sign+pivot[0]),r=Math.round(-dx*sn+dy*c+pivot[1]);
          const col=colors[grid[r]?.[q]];if(col!==undefined)this.pixel(i,j,col);
        }return;
      }
      x *= this.density; y *= this.density;
      const gh = grid.length;
      for (let r = 0; r < gh; r++) for (let q = 0; q < grid[r].length; q++) {
        const ch = grid[r][q]; if (ch === ".") continue;
        const col = colors[ch]; if (col === undefined) continue;
        let lx = (q - pivot[0]) * (flip ? -1 : 1), ly = r - pivot[1];
        for (let k = 0; k < (rot & 3); k++) { const t = lx; lx = -ly; ly = t; }
        this.pixel(Math.floor(x + lx), Math.floor(y + ly), col);
      }
    }
  }

  // Map a painted cel between its two sewn/hinged attachment points. Sample
  // texels once at integer destination centres, including when the limb folds.
  // Indexed texture -> colour lookup tables, keyed by the exact palette object and texture (v1.15.4).
  // table[r][q] === colors[rows[r][q]] (0 where that is undefined/falsy), so `if(pixel)` is unchanged.
  const colorTables=new WeakMap();
  // A cache entry stays valid only while every source row is the same string (editors may replace rows in place).
  const sameRows=(src,rows)=>{if(src.length!==rows.length)return false;for(let i=0;i<rows.length;i++)if(src[i]!==rows[i])return false;return true;};
  function colorTable(rows,colors){
    let byRows=colorTables.get(colors);if(!byRows){byRows=new WeakMap();colorTables.set(colors,byRows);}
    let e=byRows.get(rows);if(e&&sameRows(e.src,rows))return e.t;
    const t=rows.map(row=>{const a=new Array(row.length);for(let q=0;q<row.length;q++){const c=colors[row[q]];a[q]=c?c:0;}return a;});
    byRows.set(rows,{src:rows.slice(),t});return t;
  }
  function fabric(ras, rows, colors, start, end, first, last, width=1, flip=false) {
    const dx=(end[0]-start[0])*2, dy=(end[1]-start[1])*2;
    const length=Math.hypot(dx,dy), ux=length>.2?dx/length:0, uy=length>.2?dy/length:1;
    const sx=start[0]*2, sy=start[1]*2, step=Math.max(.24,length/(last-first));
    const hw=rows[0].length/2, scale=width*(flip?-1:1);
    const ext=Math.abs(scale)*hw+1;
    const lo=-first*step, hi=(rows.length-first)*step;
    const x0=Math.max(0,Math.floor(sx+Math.min(ux*lo,ux*hi)-Math.abs(uy)*ext-1));
    const y0=Math.max(0,Math.floor(sy+Math.min(uy*lo,uy*hi)-Math.abs(ux)*ext-1));
    const x1=Math.min(ras.w,Math.ceil(sx+Math.max(ux*lo,ux*hi)+Math.abs(uy)*ext+1));
    const y1=Math.min(ras.h,Math.ceil(sy+Math.max(uy*lo,uy*hi)+Math.abs(ux)*ext+1));
    const table=colorTable(rows,colors),u=ras.u,W=ras.w;
    // Per-row clip (v1.15.4): only x where the texel row/column index can be in range, padded by one
    // texel in texture space and two pixels on screen; the original per-pixel test still decides.
    const ka=ux/step,kb=uy/scale,clip=Number.isFinite(ka)&&Number.isFinite(kb)&&scale!==0&&step>0;
    let wmax=0;if(clip)for(let r=0;r<rows.length;r++)if(rows[r].length>wmax)wmax=rows[r].length;
    const aLo=-first-1,aHi=rows.length-first+1,bLo=-hw-1,bHi=wmax-hw+1;
    const span=(k,c,lo,hi)=>{if(Math.abs(k)<1e-9)return c>=lo&&c<=hi?[-Infinity,Infinity]:null;const p=(lo-c)/k,q=(hi-c)/k;return p<q?[p,q]:[q,p];};
    for(let y=y0;y<y1;y++){let xa=x0,xb=x1;
      if(clip){const ry=y+.5-sy,A=span(ka,ry*uy/step,aLo,aHi),B=span(kb,-ry*ux/scale,bLo,bHi);if(!A||!B)continue;
        const lo=Math.max(A[0],B[0]),hi=Math.min(A[1],B[1]);if(!(lo<=hi))continue;
        xa=Math.max(x0,Math.floor(lo+sx-.5)-2);xb=Math.min(x1,Math.ceil(hi+sx-.5)+3);}
      for(let x=xa;x<xb;x++){
      const rx=x+.5-sx,ry=y+.5-sy;
      const row=table[Math.floor(first+(rx*ux+ry*uy)/step)];
      if(!row)continue;
      const pixel=row[Math.floor(hw+(rx*uy-ry*ux)/scale)];
      if(pixel)u[y*W+x]=pixel;
    }}
  }
  function triangle(ras,rows,colors,a,b,c,ta,tb,tc){
    const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],det=bx*cy-by*cx;
    if(Math.abs(det)<.01)return;
    const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(ras.w,Math.ceil(Math.max(a[0],b[0],c[0])));
    const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(ras.h,Math.ceil(Math.max(a[1],b[1],c[1])));
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const rx=x+.5-a[0],ry=y+.5-a[1],u=(rx*cy-ry*cx)/det,v=(bx*ry-by*rx)/det;
      if(u<0||v<0||u+v>1)continue;
      const sx=Math.floor(ta[0]+u*(tb[0]-ta[0])+v*(tc[0]-ta[0]));
      const sy=Math.floor(ta[1]+u*(tb[1]-ta[1])+v*(tc[1]-ta[1]));
      const color=colors[rows[sy]?.[sx]];if(color)ras.u[y*ras.w+x]=color;
    }
  }
  const pigments=new WeakMap();
  function inks(U,far){
    if(!pigments.has(U)){
      const base={...FT.CanaryArt.pigments,k:'#363044',T:U.top,D:U.topD,
        L:U.topL,i:'#30323f',o:'#424754',q:'#555b68',w:'#b9a8ab',W:'#e9dbc9',Q:'#fff0d5',d:'#857c91',c:'#dbb678'};
      const turn={...base,k:'#443347',T:U.topD,D:'#44384d',L:U.top,
        i:'#282a35',o:'#373b48',q:'#454956',w:'#958b9d',W:'#bcadb2',Q:'#dccbbf',S:'#e7ad96',s:'#cd9288',
        H:'#dfa054',Y:'#f3bc69',h:'#c78458',a:'#91565a'};
      const convert=p=>Object.fromEntries(Object.entries(p).map(([k,v])=>[k,c32(v)]));
      pigments.set(U,[convert(base),convert(turn),convert(FT.CanaryArt.pigments),
        convert({...base,T:U.skirt,D:U.skirtD,L:U.pleat,w:U.topL}),
        convert({...base,L:FT.CanaryArt.pigments.L,T:U.top===FT.CanaryArt.UNIFORMS[0].top?"#344b79":"#874257",B:U.top===FT.CanaryArt.UNIFORMS[0].top?"#202d4a":"#54273a"})]);
    }
    return pigments.get(U)[far];
  }

  // ------------------------------------------------------------------ skeleton
  // Angles in degrees: 0 points straight down, positive swings toward the facing direction.
  // Knee/elbow values are relative bends added to the parent angle.
  function skeleton(p) {
    const lean = p.lean || 0, yaw = (p.yaw || 0) * D, cy = Math.cos(yaw), sy = Math.sin(yaw);
    const hip = [p.x || 0, p.y, 0];
    const up = [Math.sin(lean * D), Math.cos(lean * D)], fwd = [Math.cos(lean * D), -Math.sin(lean * D)];
    const sh = [hip[0] + up[0] * BONE.torso, hip[1] + up[1] * BONE.torso, 0];
    const L = (z, ab) => {
      const r = [hip[0], hip[1], z * BONE.hipZ];
      const k = [r[0] + Math.sin(ab[0] * D) * BONE.thigh, r[1] - Math.cos(ab[0] * D) * BONE.thigh, r[2]];
      const f = [k[0] + Math.sin((ab[0] + ab[1]) * D) * BONE.shin, k[1] - Math.cos((ab[0] + ab[1]) * D) * BONE.shin, r[2]];
      return { r, k, f, a: ab[0], b: ab[1] };
    };
    const A = (z, ab) => {
      const r = [sh[0] - up[0] * 1.2, sh[1] - up[1] * 1.2, z * BONE.shZ];
      const e = [r[0] + Math.sin(ab[0] * D) * BONE.upper, r[1] - Math.cos(ab[0] * D) * BONE.upper, r[2]];
      const h = [e[0] + Math.sin((ab[0] + ab[1]) * D) * BONE.fore, e[1] - Math.cos((ab[0] + ab[1]) * D) * BONE.fore, r[2]];
      return { r, e, h, a: ab[0], b: ab[1] };
    };
    const neck = [sh[0] + up[0] * BONE.neck, sh[1] + up[1] * BONE.neck, 0];
    const neckAngle=(lean+Math.max(-24,Math.min(24,p.neckPitch||0)))*D;
    const neckJoint=[sh[0]+Math.sin(neckAngle)*BONE.neck,sh[1]+Math.cos(neckAngle)*BONE.neck,0];
    const baseHead=!p.slideGround&&!p.uprightHead&&Math.abs(lean)>50?Math.round(lean/90)*90:0;
    const headAngle=(baseHead+Math.max(-36,Math.min(36,p.headPitch||0)))*D;
    const headJoint=[neckJoint[0]+Math.sin(headAngle)*BONE.head,neckJoint[1]+Math.cos(headAngle)*BONE.head,0];
    const result = { hip, sh, neck, neckJoint, headJoint, up, fwd, cy, sy, nl: L(1, p.nl), fl: L(-1, p.fl), na: A(1, p.na), fa: A(-1, p.fa) };
    // Optional independent spatial segment directions, in body-local space.
    // Pitch is measured from down; azimuth rotates the horizontal component
    // about the vertical axis. The physical chain remains fixed-length.
    for(const [key,angles] of Object.entries(p.limb3||{})){
      const l=result[key];if(!['na','fa','nl','fl'].includes(key)||!Array.isArray(angles)||angles.length!==4||!angles.every(Number.isFinite))continue;
      const arm=key.endsWith('a'), mid=arm?'e':'k',tip=arm?'h':'f';
      const segment=(root,pitch,yaw,len)=>[root[0]+Math.sin(pitch*D)*Math.cos(yaw*D)*len,root[1]-Math.cos(pitch*D)*len,root[2]+Math.sin(pitch*D)*Math.sin(yaw*D)*len];
      l[mid]=segment(l.r,angles[0],angles[1],arm?BONE.upper:BONE.thigh);
      l[tip]=segment(l[mid],angles[2],angles[3],arm?BONE.fore:BONE.shin);
      l.spatial=angles;
    }

    // Woodrow's alternating ribcage rotation follows the real shoulder line.
    // Rotate both fixed-length arm chains around the spine, not the camera.
    if(p.woodShoulder){const a=p.woodShoulder*D,c=Math.cos(a),sn=Math.sin(a),axis=[up[0],up[1],0];
      const turn=v=>{const d=v.map((x,i)=>x-sh[i]),dot=d[0]*axis[0]+d[1]*axis[1],cross=[axis[1]*d[2],-axis[0]*d[2],axis[0]*d[1]-axis[1]*d[0]];return d.map((x,i)=>sh[i]+x*c+cross[i]*sn+axis[i]*dot*(1-c));};
      for(const n of ['na','fa'])for(const k of ['r','e','h'])result[n][k]=turn(result[n][k]);
    }
    if(p.heroSway){const a=p.heroSway*D,c=Math.cos(a),s=Math.sin(a);const turn=v=>{const y=v[1]-hip[1],z=v[2];return [v[0],hip[1]+y*c-z*s,y*s+z*c];};for(const j of ["sh","neck","neckJoint","headJoint"])result[j]=turn(result[j]);for(const j of ["na","fa"])for(const k of ["r","e","h"])result[j][k]=turn(result[j][k]);}
    if (p.climbGrip) {
      // 3D two-bone contact solve. The knee points toward the climbing surface,
      // not sideways; elbows fold down and back. Keep both limb lengths fixed.
      function contactLimb(root, target, a, b, pole) {
        const dot=(u,v)=>u.reduce((sum,x,i)=>sum+x*v[i],0);
        const sub=(u,v)=>u.map((x,i)=>x-v[i]), mag=u=>Math.hypot(...u);
        const delta=sub(target,root), raw=mag(delta)||1, dir=delta.map(v=>v/raw);
        const d=Math.max(Math.abs(a-b)+.01,Math.min(a+b-.01,raw));
        let bend=sub(pole,dir.map(v=>v*dot(pole,dir)));
        if(mag(bend)<.001) bend=sub([0,0,1],dir.map(v=>v*dir[2]));
        const len=mag(bend)||1; bend=bend.map(v=>v/len);
        const along=(a*a+d*d-b*b)/(2*d), height=Math.sqrt(Math.max(0,a*a-along*along));
        return {mid:root.map((v,i)=>v+dir[i]*along+bend[i]*height),tip:root.map((v,i)=>v+dir[i]*d)};
      }
      const g=p.climbGrip;
      for (const [i,side,leg,arm] of [[0,1,result.nl,result.na],[1,-1,result.fl,result.fa]]) {
        const hz=g.hz?g.hz[i]:5.4, fz=g.fz?g.fz[i]:3.2;
        const h=contactLimb(arm.r,[hip[0]+(g.hx?.[i]??4.2),g.hands[i],side*hz],BONE.upper,BONE.fore,[-1,-.65,side*.08]);
        arm.e=h.mid;arm.h=h.tip;
        const k=contactLimb(leg.r,[hip[0]+(g.fx?.[i]??3.4),g.feet[i],side*fz],BONE.thigh,BONE.shin,[1,.06,side*.04]);
        leg.k=k.mid;leg.f=k.tip;leg.a=0;leg.b=0;
      }
    }
    if(p.tromboneGrip)solveTromboneGrip(result,p.tromboneGrip);
    return result;
  }
  // Rigid two-hand contact: the instrument is a single plane with fixed brace
  // points. Correct unreachable centres as a pair, never stretch either arm.
  function solveTromboneGrip(s,g){
    const [x,y,angle,z]=g.path,t=angle*D,co=Math.cos(t),sn=Math.sin(t);
    const local=(x,y,z)=>[s.hip[0]+x*s.cy+z*s.sy,y,-x*s.sy+z*s.cy];
    const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
    // Camera-space axes converted to model space. A shallow depth tilt gives
    // both hands distinct grip positions, without distorting the brass shape.
    const U=[co*s.cy, -sn, -co*s.sy],V=[sn*s.cy,co,-sn*s.sy];
    const depthAxis=[s.sy,0,s.cy],tilt=.30*Math.sin(t),u=add(mul(U,Math.sqrt(1-tilt*tilt)),mul(depthAxis,tilt)),v=V;
    const shX=(s.sh[0]-s.hip[0])*s.cy-s.sh[2]*s.sy;
    let mid=local(shX+x,s.sh[1]+y,z),sep=mul(u,5/PX),near=s.na,far=s.fa;
    // Grip assignment remains anatomical, not camera-near/far. Midpoint is
    // projected into the intersection of the two arm reach spheres.
    const offsets=[mul(sep,-1),sep],arms=[near,far],limit=BONE.upper+BONE.fore-.025;
    for(let j=0;j<10;j++)for(let i=0;i<2;i++){const d=sub(add(mid,offsets[i]),arms[i].r),l=Math.hypot(...d);if(l>limit)mid=add(mid,mul(d,(limit-l)/l));}
    const contacts=[];
    for(let i=0;i<2;i++){const a=arms[i],goal=add(mid,offsets[i]),target=goal.map((v,j)=>a.h[j]+(v-a.h[j])*g.weight),d=sub(target,a.r),l=Math.hypot(...d)||1,n=mul(d,1/l),len=Math.max(.51,Math.min(limit,l)),pole=local( i===0?0:-1,-1,i===0?4:-4);pole[0]-=s.hip[0];let bend=sub(pole,mul(n,dot(pole,n)));if(Math.hypot(...bend)<.001)bend=sub([0,0,1],mul(n,n[2]));const q=Math.hypot(...bend)||1,along=(BONE.upper**2+len**2-BONE.fore**2)/(2*len),height=Math.sqrt(Math.max(0,BONE.upper**2-along**2));a.e=add(a.r,add(mul(n,along),mul(bend,height/q)));a.h=add(a.r,mul(n,len));const angleFor=v=>[Math.atan2(Math.hypot(v[0],v[2]),-v[1])/D,Math.atan2(v[2],v[0])/D];a.spatial=[...angleFor(sub(a.e,a.r)),...angleFor(sub(a.h,a.e))];contacts.push(goal);}
    s.trombone={origin:sub(mid,add(mul(u,5/PX),mul(v,4.5/PX))),u:mul(u,1/PX),v:mul(v,1/PX),contacts};
  }
  // Two-bone IK with the fixed arm lengths: elbows bend down/back like a real arm. If a target is
  // out of reach the arm points straight at it (never stretches); tests keep every grip in reach.
  function ikArm(r, t) {
    const u = BONE.upper, f = BONE.fore, dx = t[0] - r[0], dy = t[1] - r[1];
    const d = Math.max(Math.abs(u - f) + 0.2, Math.min(u + f - 0.01, Math.hypot(dx, dy)));
    const aT = Math.atan2(dx, -dy) / D;
    const alpha = Math.acos(Math.max(-1, Math.min(1, (u * u + d * d - f * f) / (2 * u * d)))) / D;
    const au = aT - alpha, e = [r[0] + Math.sin(au * D) * u, r[1] - Math.cos(au * D) * u];
    const af = Math.atan2(t[0] - e[0], -(t[1] - e[1])) / D;
    return [Math.round(au * 2) / 2, Math.round((af - au) * 2) / 2];
  }
  // Leg IK with fixed thigh/shin lengths; the knee bends forward like a real knee.
  function ikLeg(r, t) {
    const u = BONE.thigh, f = BONE.shin, dx = t[0] - r[0], dy = t[1] - r[1];
    const d = Math.max(Math.abs(u - f) + 0.2, Math.min(u + f - 0.01, Math.hypot(dx, dy)));
    const aT = Math.atan2(dx, -dy) / D;
    const alpha = Math.acos(Math.max(-1, Math.min(1, (u * u + d * d - f * f) / (2 * u * d)))) / D;
    const au = aT + alpha, k = [r[0] + Math.sin(au * D) * u, r[1] - Math.cos(au * D) * u];
    const af = Math.atan2(t[0] - k[0], -(t[1] - k[1])) / D;
    return [Math.round(au * 4) / 4, Math.round((af - au) * 4) / 4];
  }
  // Contact targets in rig space: `plant` keeps a stance foot fixed on the floor while a stepped cel is
  // held (the body keeps moving smoothly); `feet` puts feet on walls, ledges and obstacles.
  function solveFeet(pose) {
    const out = Object.assign({}, pose);
    if(out.limb3){out.limb3={...out.limb3};if(pose.plant)delete out.limb3[pose.plant.leg];for(const k of Object.keys(pose.feet||{}))delete out.limb3[k];}
    const s0=skeleton(out);
    if (pose.plant) { const k = pose.plant.leg, f0 = s0[k].f; out[k] = ikLeg(s0[k].r, [f0[0] + pose.plant.dx, f0[1]]); }
    if (pose.feet) for (const k of ["nl", "fl"]) if (pose.feet[k]) out[k] = ikLeg(s0[k].r, pose.feet[k]);
    delete out.plant; delete out.feet;
    return out;
  }
  function solveReach(pose) {
    const out = Object.assign({}, pose);
    if(out.limb3){out.limb3={...out.limb3};for(const k of Object.keys(pose.reach||{}))delete out.limb3[k];}
    const s0=skeleton(out);
    for (const k of ["na", "fa"]) { const t = pose.reach[k]; if (t) out[k] = ikArm(s0[k].r, t); }
    delete out.reach;
    return out;
  }
  // 3D -> cel pixels (y down). Yaw rotates around the vertical axis through the hip.
  function projector(s, p) {
    const hx = s.hip[0];
    return v => [OX + hx + (v[0] - hx) * s.cy - v[2] * s.sy, OY - v[1]];
  }
  const depth = (s, v) => (v[0] - s.hip[0]) * s.sy + v[2] * s.cy;
  function hull(pts) {
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  }

  function preparePose(pose) {
    if (pose.ground !== false && !pose.flat) {
      // Plant the lowest foot (or a kneeling knee) on the floor line, so poses never sink or hover.
      const s0 = skeleton(pose);
      const need = Math.max(1.6 - Math.min(s0.nl.f[1], s0.fl.f[1]), 2.4 - Math.min(s0.nl.k[1], s0.fl.k[1]));
      pose = Object.assign({}, pose, { y: pose.y + need });
    }
    if (pose.fit) {
      // Rolls: rest the lowest point of the curled body (head included) on the floor.
      const s0 = skeleton(pose), head = [s0.neck[0] + s0.up[0] * 7, s0.neck[1] + s0.up[1] * 7];
      const low = Math.min(s0.nl.f[1], s0.fl.f[1], s0.nl.k[1], s0.fl.k[1], s0.na.h[1], s0.fa.h[1], s0.hip[1] - 2, head[1] - 8);
      pose = Object.assign({}, pose, { y: pose.y + (1 - low) });
    }
    if (pose.plant || pose.feet) pose = solveFeet(pose);
    if (pose.reach) pose = solveReach(pose);
    return pose;
  }
  function headLayout(pose,s,P,native=false) {
    const A=FT.CanaryArt;
    // head placement (needed early for tails)
    const sideOn = Math.abs(s.cy) > 0.36;
    let headKind = sideOn ? (pose.face || "side") : (s.sy > 0 ? "front" : "back");
    const grid = A.HEADS[headKind] || A.HEADS.side, pivot = A.NECK[headKind] || [9, 15];
    const flipHead = sideOn ? s.cy < 0 : false;
    const rot = !pose.slideGround && !pose.uprightHead && Math.abs(pose.lean || 0) > 50 ? ((Math.round((pose.lean || 0) / 90) % 4) + 4) % 4 : 0;
    const neckP = P(native ? s.neckJoint : s.neck);
    // Seat the native anime head four native texels closer to the shoulders.
    // Move along the projected spine, not global screen-down, so rolls and
    // inverted poses keep the same anatomical attachment. Legacy art stays put.
    const seat = native ? Math.max(0,Math.min(2,pose.headSeat ?? 2)) : 0;
    const snap = native&&(pose.headPitch||pose.neckPitch)?v=>Math.round(v*2)/2:Math.round;
    const hx = snap(neckP[0] + (pose.hd ? pose.hd[0] * (flipHead ? -1 : 1) : 0) - s.up[0]*s.cy*seat),
          hy = snap(neckP[1] + 1 + (pose.hd ? pose.hd[1] : 0) + s.up[1]*seat);
    // tail roots: high at the back of the head, either side of the crown
    const backX = flipHead ? 1 : -1;
    const pitch=native?Math.max(-36,Math.min(36,pose.headPitch||0))*s.cy:0;
    const rotV = v => { let [x,y]=v; for(let k=0;k<rot;k++){const t=x;x=-y;y=t;}if(!pitch)return [x,y];const a=pitch*D;return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]; };
    const rootOff = rotV([backX * 5.6, -7]);
    const tailRoot = side => { const z = side * 6.6, zx = -z * s.sy; const off=sideOn?(pitch?rotV([backX*5.6,-7+(side<0?-1:0)]):[rootOff[0],rootOff[1]+(side<0?-1:0)]):(native&&pitch?rotV([zx,-9]):[zx,-9]); return [hx+off[0],hy+off[1]]; };

    return {sideOn, headKind, grid, pivot, flipHead, rot, hx, hy, rotV, tailRoot, seat,pitch};
  }
  const TAIL_RAD = [1.4, 2.1, 2.5, 2.8, 2.5, 1.9, 1.2, 0.4];
  function tailRest(root, side, s, layout, pose, physical=false) {
    const t=physical?[0,0]:(pose.tail||[0,0]), sway=t[0], lift=t[1], swing=physical?0:(pose.tailSwing||0);
    const dirx=layout.sideOn?(s.cy>=0?-1:1):-side*Math.sign(s.sy||1);
    const o1=layout.rotV([dirx*(3.5-sway*2)+side*0.6,7-lift*3]), o2=layout.rotV([dirx*(3.5-sway*6+swing*8)+side*1.2,18-lift*7-Math.abs(swing)*4]);
    const c1=[root[0]+o1[0],root[1]+o1[1]], tip=[root[0]+o2[0],root[1]+o2[1]], pts=[];
    for(let i=0;i<TAIL_RAD.length;i++){const u=i/(TAIL_RAD.length-1);pts.push([(1-u)*(1-u)*root[0]+2*u*(1-u)*c1[0]+u*u*tip[0],(1-u)*(1-u)*root[1]+2*u*(1-u)*c1[1]+u*u*tip[1]]);}
    return {pts,dirx};
  }
  // OG capsule geometry, E palette and one native-texel outline. Each
  // segment is drawn directly between the physical nodes, just like 1.9.21.
  // Internal strand shading follows the local tangent, not a fixed curl.
  function paintNativeLock(ras,pts,farSide,dirx,U,material){
    const col=inks(U,+farSide), edge=col.a, fill=col.H, shade=col.h, light=col.Y;
    for(let i=1;i<pts.length;i++)ras.cap(pts[i-1],pts[i],TAIL_RAD[i]+.5,edge);
    for(let i=1;i<pts.length;i++)ras.cap(pts[i-1],pts[i],TAIL_RAD[i],fill);
    function strand(i,offset){
      const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],p=pts[i];
      const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
      return [p[0]+dirx*dy/len*offset,p[1]-dirx*dx/len*offset];
    }
    for(let i=2;i<pts.length-2;i++)ras.cap(strand(i,-1.05),strand(i+1,-.8),.38,shade);
    if(!farSide)for(let i=1;i<3;i++){const row=material?.rows[Math.floor(i*material.rows.length/pts.length)];const tint=row?.includes("L")?c32(FT.CanaryArt.pigments.L):light;ras.cap(strand(i,.8),strand(i+1,.8),.35,tint);}
  }
  // Convert the existing head sockets to world art pixels, solve once, then project back.
  function hairFor(f,pose,o) {
    const HP=FT.HairPhysics, state=o.hairState;
    if(!HP||!state||o.hairPhysics===false)return null;
    const profile=HP.PROFILES[f.char||"canary"]; if(!profile)return null;
    const p=preparePose(pose), s=skeleton(p), layout=headLayout(p,s,projector(s,p),!o.legacyArt);
    const face=f.face||1, bx=f.x/PX, by=f.y/PX;
    const toWorld=q=>[bx+(q[0]-OX)*face,by+q[1]-OY];
    if((o.spatialHair??o.spatialCloth)===true&&!o.legacyArt&&FT.SpatialSecondary){
      const world=v=>[bx+(v[0]-s.hip[0])*s.cy*face-v[2]*s.sy*face+s.hip[0]*face,-by+v[1],depth(s,v)];
      const obstacles=[{a:world(s.hip),b:world(s.sh),r:3.7},{a:world(s.neckJoint),b:world(s.headJoint),r:5.2},...['na','fa'].map(k=>({a:world(s[k].r),b:world(s[k].e),r:2.2}))];
      const specs=profile.locks.map((config,i)=>{const side=i===0?-1:1,root=layout.tailRoot(side),z=-5.6*s.sy+side*5.6*s.cy;
        const a=[bx+(root[0]-OX)*face,-by+OY-root[1],z];
        const rest=Array.from({length:TAIL_RAD.length},(_,j)=>{const t=j/(TAIL_RAD.length-1),x=-3.8*t-1.2*t*t,y=-17.5*t,zz=side*(2.1*t+1.2*t*t);return [a[0]+(x*s.cy-zz*s.sy)*face,a[1]+y,a[2]+x*s.sy+zz*s.cy];});
        return {id:config.id,rest,obstacles};});
      const locks=FT.SpatialSecondary.hair(state,specs,o.hairTime??o.t??0,o.hairDt,!!(f.frozen||f.hitstop>0||o.hairFrozen)),result={depth:{},lengths:{}};
      for(let i=0;i<specs.length;i++){const side=i===0?-1:1,l=locks[specs[i].id],root=layout.tailRoot(side);if(!l)continue;
        result[side]=l.pts.map(q=>[root[0]+Math.round((q[0]-l.pts[0][0])*face*2)/2,root[1]-Math.round((q[1]-l.pts[0][1])*2)/2]);
        result.depth[side]=l.pts.map(q=>Math.round(q[2]*2)/2);result.lengths[side]=l.pts.slice(1).map((q,j)=>Math.hypot(...q.map((v,k)=>v-l.pts[j][k])));}
      return result;
    }
    const specs=profile.locks.map((config,i)=>{const side=i===0?-1:1;return {id:config.id,config,rest:tailRest(layout.tailRoot(side),side,s,layout,p,true).pts.map(toWorld)};});
    HP.update(state,specs,o.hairTime??o.t??0,o.hairDt,!!(f.frozen||f.hitstop>0||o.hairFrozen),String(f.char||"canary"));
    const result={};
    for(let i=0;i<specs.length;i++){
      const side=i===0?-1:1,root=layout.tailRoot(side),pts=HP.points(state,specs[i].id);if(!pts)continue;
      const anchor=pts[0];
      result[side]=pts.map(q=>[root[0]+Math.round((q[0]-anchor[0])*face*2)/2,root[1]+Math.round((q[1]-anchor[1])*2)/2]);
    }
    return result;
  }

  function girlHair(f,pose,o){
    const HP=FT.HairPhysics,A=FT.NewGirlArt,state=o.hairState;
    const p=preparePose(pose),sk=skeleton(p),l=headLayout(p,sk,projector(sk,p),true),face=f.face||1;
    const bx=f.x/PX,by=f.y/PX, toW=q=>[bx+(q[0]-OX)*face,by+q[1]-OY];
    const side=sk.cy, spread=.62+.38*Math.abs(sk.sy), rearBias=-side*3.5;
    const specs=A.locks.map((k,i)=>{const off=l.rotV([k.center*.5*spread+rearBias,-8.0]);const root=[l.hx+off[0],l.hy+off[1]];return {id:k.id,config:{gravity:.10,damping:.9,shape:.034,bend:.07},rest:Array.from({length:9},(_,j)=>toW([root[0]+(-side*.9+j*.10*Math.sign(k.center))*j/8,root[1]+j*2]))};});
    if(state&&o.hairPhysics!==false)HP.update(state,specs,o.hairTime??o.t??0,o.hairDt,!!(f.frozen||f.hitstop>0||o.hairFrozen),'newgirl');
    return {loose:true,spread,locks:specs.map(q=>(state&&o.hairPhysics!==false?HP.points(state,q.id):q.rest).map(a=>[Math.round((OX+(a[0]-bx)*face)*2)/2,Math.round((OY+a[1]-by)*2)/2]))};
  }
  function paintGirlHair(ras,hair,colors){
    if(!hair?.loose)return;
    const A=FT.NewGirlArt;
    for(let i=0;i<A.locks.length;i++){
      const k=A.locks[i],pts=hair.locks[i];if(!pts)continue;
      // Inverse-sample the texture at destination pixel centres so bends
      // cannot create holes from forward-rounded texel positions.
      const den=ras.density, width=k.width*hair.spread;
      for(let j=0;j<pts.length-1;j++){
        const a=pts[j].map(v=>v*den),b=pts[j+1].map(v=>v*den),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=dy/len,ny=-dx/len;
        const pad=width/2+1.5, x0=Math.max(0,Math.floor(Math.min(a[0],b[0])-pad)),x1=Math.min(ras.w-1,Math.ceil(Math.max(a[0],b[0])+pad));
        const y0=Math.max(0,Math.floor(Math.min(a[1],b[1])-pad)),y1=Math.min(ras.h-1,Math.ceil(Math.max(a[1],b[1])+pad));
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
          const px=x+.5-a[0],py=y+.5-a[1],u=(px*dx+py*dy)/(len*len),v=px*nx+py*ny;
          if(u<-(j===0?0:.18)||u>1+(j===pts.length-2?0:.18)||Math.abs(v)>=width/2)continue;
          const q=Math.max(0,Math.min(k.width-1,Math.floor(v/width*k.width+k.width/2)));
          const row=Math.max(0,Math.min(k.rows.length-1,Math.round((j+Math.max(0,Math.min(1,u)))/(pts.length-1)*(k.rows.length-1))));
          const col=colors[k.rows[row][q]];if(col!==undefined)ras.pixel(x,y,col);
        }
      }
    }
  }
  // Use the same presentation clock as hair; independent per-fighter state.
  function clothFor(f,pose,o) {
    const C=FT.UniformCloth,state=o.clothState;if(!C||!state||o.clothPhysics===false)return null;
    const face=f.face||1,p=preparePose(pose),s=skeleton(p),P=projector(s,p),waist=P(s.hip),shoulder=P(s.sh);
    C.update(state,{time:o.hairTime??o.t??0,dt:o.hairDt,x:f.x/PX,y:f.y/PX,
      vx:(f.vx||0)/PX,vy:(f.vy||0)/PX,anchor:[(waist[0]-OX)*face,waist[1]-OY,(shoulder[0]-OX)*face,shoulder[1]-OY],face,frozen:!!(f.frozen||f.hitstop>0||o.hairFrozen),outdoor:!!FT.campus?.rooms?.[f.room]?.outdoor});
    // Match the presentation facing, including reversals and wall kicks.
    const sample=C.sample(state,face);
    if(o.spatialCloth===true&&FT.SpatialSecondary){const time=o.hairTime??o.t??0,frozen=!!(f.frozen||f.hitstop>0||o.hairFrozen);sample.spin=Math.round(FT.SpatialSecondary.spin(state,(p.yaw||0)*D,time,o.hairDt,frozen,face)*32)/32;
      sample.contact=FT.SpatialSecondary.contact(state,s,p,sample,time,o.hairDt,frozen);sample.sweep=state.spatialContact?.sweep;}

    return sample;
  }

  // ------------------------------------------------------------------ painting
  // One directional decision for both face and torso. No front plate in profile.
  function nativeView(s) {
    const ca=Math.abs(s.cy);
    return ca<=.36?(s.sy>0?"front":"rear"):ca<.85&&s.sy>0?"quarter":"profile";
  }
  function jacketPlate(view,plates){return ({front:plates.varsity,quarter:plates.quarterJacket,profile:plates.profileJacket,rear:plates.backJacket})[view];}
  function skirtPlate(view,plates){return ({front:plates.frontSkirt,quarter:plates.quarterSkirt,profile:plates.profileSkirt,rear:plates.rearSkirt})[view] || plates.skirt;}
  // Contact envelope: waist is pinned, the raised thigh displaces the hem on
  // its own side. Live spring deformation expands the authored envelope, but
  // cannot shrink it through the legs. Coordinates remain logical rig pixels.
  // Native 2.5D volume: cross-sections follow the actual 3D bone, not the
  // shortened screen-space strip. All raster operations use integer texels.
  // The existing plates supply both the material and the silhouette profile.
  // Painted [first,last+1) interval of each texture row; rows are immutable plates, cached by identity.
  const spanCache=new WeakMap();
  function rowSpans(rows){const e=spanCache.get(rows);if(e&&sameRows(e.src,rows))return e.v;const v=rows.map(row=>{const l=row.search(/[^.]/),r=row.length-1-row.split('').reverse().join('').search(/[^.]/);return l<0?null:[l,r+1];});spanCache.set(rows,{src:rows.slice(),v});return v;}
  // Resampled spatial-skirt texture, cached by the source plate's identity.
  const skirtRowsCache=new WeakMap();
  function spatialSkirtRows(src){const e=skirtRowsCache.get(src);if(e&&sameRows(e.src,src))return e.v;const v=src.map(row=>{const a=row.replace(/^\.+|\.+$/g,'');return Array.from({length:24},(_,i)=>a[Math.min(a.length-1,Math.floor(i*a.length/24))]||'D').join('');});skirtRowsCache.set(src,{src:src.slice(),v});return v;}
  const compositeMasks=new Map();
  function compositeMask(ras){let m=compositeMasks.get(ras.u.length);if(!m){m=new Ras(ras.w/2,ras.h/2,2);compositeMasks.set(ras.u.length,m);}else m.clear();return m;}
  // Precompute capsule invariants once per projected body/hair segment. The
  // margin makes the broad phase conservative; the original exact depth test remains.
  function capsuleView(A,B,r){const ax=A[0]/2,ay=A[1]/2,bx=B[0]/2,by=B[1]/2,dx=(B[0]-A[0])/2,dy=(B[1]-A[1])/2;return {ax,ay,dx,dy,l:dx*dx+dy*dy,z:A[2],dz:B[2]-A[2],r2:r*r,minX:Math.min(ax,bx)-r-1e-7,maxX:Math.max(ax,bx)+r+1e-7,minY:Math.min(ay,by)-r-1e-7,maxY:Math.max(ay,by)+r+1e-7};}
  function capsuleDepth(v,x,y){if(x<v.minX||x>v.maxX||y<v.minY||y>v.maxY)return -Infinity;const rx=x-v.ax,ry=y-v.ay,t=v.l>1e-8?Math.max(0,Math.min(1,(rx*v.dx+ry*v.dy)/v.l)):0,q=(rx-t*v.dx)**2+(ry-t*v.dy)**2;return q<=v.r2?v.z+v.dz*t+Math.sqrt(v.r2-q):-Infinity;}
  // The exact angle table is immutable; no change to ring tessellation.
  const ringAngles=Array.from({length:12},(_,j)=>{const theta=j*Math.PI*2/12;return [Math.cos(theta),Math.sin(theta)];});
  class LimbVolume {
    constructor(ras,s){this.ras=ras;this.s=s;this.P=projector(s);this.z=new Float32Array(ras.u.length);this.z.fill(-Infinity);this.u=new Uint32Array(ras.u.length);this.owner=new Uint8Array(ras.u.length);this.proximal=new Uint8Array(ras.u.length);this.stats={segments:0,visible:0,occluded:0};this.lo=Infinity;this.hi=-1;}
    // Re-initialise a pooled instance to exactly the state the constructor produces.
    reset(ras,s){this.ras=ras;this.s=s;this.P=projector(s);this.z.fill(-Infinity);this.u.fill(0);this.owner.fill(0);this.proximal.fill(0);this.stats={segments:0,visible:0,occluded:0};this.lo=Infinity;this.hi=-1;delete this.fullVolume;return this;}
    view(v){const p=this.P(v);return [p[0]*2,p[1]*2,depth(this.s,v)];}
    pixel(x,y,z,c,id,protectedThigh=false){if(!c||x<0||y<0||x>=this.ras.w||y>=this.ras.h)return;const i=y*this.ras.w+x;if(z>=this.z[i]){if(i<this.lo)this.lo=i;if(i>this.hi)this.hi=i;this.z[i]=z;this.u[i]=c;this.owner[i]=id;this.proximal[i]=+protectedThigh;}}
    tri(a,b,c,ua,ub,uc,rows,col,id,longitudinal=null,cap=null){
      const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],det=bx*cy-by*cx;if(Math.abs(det)<1e-6)return;
      const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(this.ras.w,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(this.ras.h,Math.ceil(Math.max(a[1],b[1],c[1])));
      // table[r][q] is colors[rows[r][q]] or 0 (same truthiness; pixel() ignores falsy colours).
      const table=colorTable(rows,col);
      for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
        const rx=x+.5-a[0],ry=y+.5-a[1],u=(rx*cy-ry*cx)/det,v=(bx*ry-by*rx)/det;if(u< -1e-6||v< -1e-6||u+v>1.000001)continue;
        const row=table[Math.max(0,Math.min(rows.length-1,Math.floor(ua[1]+u*(ub[1]-ua[1])+v*(uc[1]-ua[1]))))];
        let q=Math.max(0,Math.min(row.length-1,Math.floor(ua[0]+u*(ub[0]-ua[0])+v*(uc[0]-ua[0]))));
        // A ring may interpolate across a tapered transparent edge. Clamp
        // to the actual painted interval rather than punch a hole in cloth.
        if(!row[q]){let lo=q,hi=q;while(lo>=0||hi<row.length){if(lo>=0&&row[lo]){q=lo;break;}if(hi<row.length&&row[hi]){q=hi;break;}lo--;hi++;}}
        let pixel=row[q];
        if(cap){const r=cap.rows[Math.floor((y+.5-cap.y0)*cap.sy)],ch=r?.[Math.floor((x+.5-cap.x0)*cap.sx)];if(ch&&ch!=="."&&col[ch])pixel=col[ch];}
        this.pixel(x,y,a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]),pixel,id,!!longitudinal&&(longitudinal[0]+u*(longitudinal[1]-longitudinal[0])+v*(longitudinal[2]-longitudinal[0]))<=.40);
      }
    }
    tube(a,b,rows,col,first,last,width,id,normal,protect=false,capArt=null){
      const A=this.view(a),B=this.view(b),v=[(B[0]-A[0])/2,(B[1]-A[1])/2,B[2]-A[2]],len=Math.hypot(...v);if(len<.01)return;
      const d=v.map(x=>x/len),flat=Math.hypot(d[0],d[1]);
      let n=flat>1e-6?[d[1]/flat,-d[0]/flat,0]:[1,0,0];
      if(normal){const z=normal[0]*d[0]+normal[1]*d[1]+normal[2]*d[2],q=normal.map((x,i)=>x-z*d[i]),l=Math.hypot(...q);if(l>1e-6)n=q.map(x=>x/l);}

      // Cross product gives a second surface axis, perpendicular to bone.
      const m=[d[1]*n[2]-d[2]*n[1],d[2]*n[0]-d[0]*n[2],d[0]*n[1]-d[1]*n[0]];
      const spans=rowSpans(rows);
      const start=spans.findIndex(Boolean),end=spans.findLastIndex(Boolean);if(start<0)return;
      const N=12,rings=[],uv=[],ts=[];
      for(let i=start;i<=end+1;i++){
        const lo=spans[Math.max(start,i-1)]||spans[Math.min(end,i)],hi=spans[Math.min(end,i)]||lo,span=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2];
        const t=(i-first)/(last-first),center=[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t];
        const rad=(span[1]-span[0])*width/4,offset=((span[0]+span[1])/2-rows[0].length/2)*width/2;
        const ring=[],tex=[];for(let j=0;j<N;j++){
          const [side,round]=ringAngles[j],cross=offset+rad*side,thick=rad*.82*round;
          ring.push([center[0]+2*(n[0]*cross+m[0]*thick),center[1]+2*(n[1]*cross+m[1]*thick),center[2]+n[2]*cross+m[2]*thick]);
          tex.push([span[0]+(span[1]-span[0])*(side+1)/2-.001,Math.max(start+.01,Math.min(end+.99,i-.001))]);
        }rings.push(ring);uv.push(tex);ts.push(t);
      }
      for(let i=0;i<rings.length-1;i++)for(let j=0;j<N;j++){
        const k=(j+1)%N,a=rings[i][j],b=rings[i][k],c=rings[i+1][j],e=rings[i+1][k],ta=uv[i][j],tb=uv[i][k],tc=uv[i+1][j],te=uv[i+1][k];
        this.tri(a,b,e,ta,tb,te,rows,col,id,protect?[ts[i],ts[i],ts[i+1]]:null);this.tri(a,e,c,ta,te,tc,rows,col,id,protect?[ts[i],ts[i+1],ts[i+1]]:null);
      }
      // Close both ends: a limb pointing directly into the camera still has
      // a cross-section, even when its projected joint spacing is zero.
      for(const i of [0,rings.length-1]){const ring=rings[i],tex=uv[i],c=ring.reduce((a,b)=>a.map((x,k)=>x+b[k]/N),[0,0,0]),t=[(Math.min(...tex.map(x=>x[0]))+Math.max(...tex.map(x=>x[0])))/2,tex[0][1]];let cap=null;
        if(capArt&&((d[2]>=0&&i===rings.length-1)||(d[2]<0&&i===0))){const x0=Math.min(...ring.map(v=>v[0])),x1=Math.max(...ring.map(v=>v[0])),y0=Math.min(...ring.map(v=>v[1])),y1=Math.max(...ring.map(v=>v[1]));if(x1-x0>.1&&y1-y0>.1){const rr=capArt.rows;cap={rows:rr,x0,y0,sx:rr[0].length/(x1-x0),sy:rr.length/(y1-y0)};}}
        for(let j=0;j<N;j++)this.tri(c,ring[j],ring[(j+1)%N],t,tex[j],tex[(j+1)%N],rows,col,id,protect?[ts[i],ts[i],ts[i]]:null,cap);}
      this.stats.segments++;
    }
    // A material axis comes from authored pitch and azimuth, not screen
    // direction; texture does not turn over when a bone crosses end-on.
    axis(pitch,yaw){const a=pitch*D,b=yaw*D,x=Math.cos(a)*Math.cos(b),y=Math.sin(a),z=Math.cos(a)*Math.sin(b);return [x*this.s.cy-z*this.s.sy,-y,x*this.s.sy+z*this.s.cy];}
    // A sprite cannot reach further than its grid diagonal from the pivot, so only that window of the
    // stamp is visited, then re-zeroed (the stamp is otherwise all zero). Same texels, same order (v1.15.4).
    sprite(rows,col,point,flip,rot,pivot,id){const tmp=this.stamp ||= new Ras(this.ras.w/2,this.ras.h/2,2);const p=this.P(point);tmp.sprite(rows,col,...p,flip,rot,pivot);const z=depth(this.s,point);
      const gw=Math.max(...rows.map(r=>r.length)),R=Math.ceil(Math.hypot(gw,rows.length))+3,cx=p[0]*2,cy=p[1]*2,wx0=Math.max(0,Math.floor(cx-R)),wx1=Math.min(tmp.w-1,Math.ceil(cx+R)),wy0=Math.max(0,Math.floor(cy-R)),wy1=Math.min(tmp.h-1,Math.ceil(cy+R));
      if(!(wx0<=wx1&&wy0<=wy1)||!Number.isFinite(cx+cy)){for(let i=0;i<tmp.u.length;i++)if(tmp.u[i]){const x=i%tmp.w,y=Math.floor(i/tmp.w),r=Math.hypot(x+.5-p[0]*2,y+.5-p[1]*2)/2;this.pixel(x,y,z+Math.sqrt(Math.max(0,2.2**2-r*r)),tmp.u[i],id);}tmp.clear();return;}
      for(let y=wy0;y<=wy1;y++)for(let x=wx0;x<=wx1;x++){const i=y*tmp.w+x;if(tmp.u[i]){const r=Math.hypot(x+.5-p[0]*2,y+.5-p[1]*2)/2;this.pixel(x,y,z+Math.sqrt(Math.max(0,2.2**2-r*r)),tmp.u[i],id);tmp.u[i]=0;}}}
    // Approximate the depth of existing authored body artwork with capsules.
    // Used only where a pixel is actually painted; never creates new body art.
    proxy(a,b,r,x,y){const A=this.view(a),B=this.view(b),dx=(B[0]-A[0])/2,dy=(B[1]-A[1])/2,rx=x-A[0]/2,ry=y-A[1]/2,l=dx*dx+dy*dy,t=l>1e-8?Math.max(0,Math.min(1,(rx*dx+ry*dy)/l)):0;const q=(rx-t*dx)**2+(ry-t*dy)**2;return q<=r*r?A[2]+(B[2]-A[2])*t+Math.sqrt(r*r-q):-Infinity;}
    // Same arithmetic as proxy(), with both endpoint projections computed once per composite
    // instead of once per texel (v1.15.4, exact output).
    proxyView(A,B,r,x,y){const dx=(B[0]-A[0])/2,dy=(B[1]-A[1])/2,rx=x-A[0]/2,ry=y-A[1]/2,l=dx*dx+dy*dy,t=l>1e-8?Math.max(0,Math.min(1,(rx*dx+ry*dy)/l)):0;const q=(rx-t*dx)**2+(ry-t*dy)**2;return q<=r*r?A[2]+(B[2]-A[2])*t+Math.sqrt(r*r-q):-Infinity;}
    composite(pose,layout,cloth,skipNear,skipFar,garment,hair,male=false){
      const s=this.s,P=this.P,ras=this.ras,spatial=pose.limb3||{},front=s.cy>=0,proxies=[];
      const add=(a,b,r)=>proxies.push([a,b,r]);
      add(s.hip,s.sh,3.65);add(s.neckJoint,s.headJoint,6.0);
      for(const key of ['na','fa','nl','fl']){
        const l=s[key],arm=key.endsWith('a'),near=(key[0]==='n')===front;if((spatial[key]&&(!arm||this.fullVolume))||(arm&&(near?skipNear:skipFar)))continue;
        const mid=l[arm?'e':'k'],tip=l[arm?'h':'f'];add(l.r,mid,2.5);add(mid,tip,2.35);add(tip,tip,arm?2.2:2.6);
      }
      // Use the same live skirt coverage envelope and pin upper thighs behind
      // its fabric; distal kicks can pass in front, unlike a fixed limb layer.
      const mask=male?null:compositeMask(ras);if(mask)mask.poly(skirtGeometry(s,pose,cloth,P).outline,1);
      const skirtD=Math.max(5.5,...['nl','fl'].map(k=>depth(s,s[k].r.map((v,i)=>v+(s[k].k[i]-v)*.60))+2.9));
      const headZ=depth(s,s.headJoint)+5.4;
      const views=proxies.map(([a,b,r])=>capsuleView(this.view(a),this.view(b),r));
      // Only [lo,hi] can hold written texels (all writes go through pixel()).
      for(let i=Math.max(0,this.lo);i<=this.hi;i++)if(this.u[i]){
        const x=(i%ras.w+.5)/2,y=(Math.floor(i/ras.w)+.5)/2;let z=-Infinity;
        if(ras.u[i]){
          for(const v of views)z=Math.max(z,capsuleDepth(v,x,y));
          if(garment?.u[i])z=Math.max(z,garment.z[i]);else if(!garment&&mask?.u[i])z=Math.max(z,skirtD);
          if(hair?.depth)for(const side of [-1,1]){const pts=hair[side],zs=hair.depth[side];if(!pts||!zs)continue;for(let j=1;j<pts.length;j++){const a=pts[j-1],b=pts[j],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1))),d2=(x-a[0]-t*dx)**2+(y-a[1]-t*dy)**2,r=TAIL_RAD[j];if(d2<r*r)z=Math.max(z,zs[j-1]+t*(zs[j]-zs[j-1])+Math.sqrt(r*r-d2));}}
          // Head plate is wider than the physical neck/head chain; include
          // the crown and facial pixels without flattening the entire limb.
          if(Math.abs(x-layout.hx)<7.5&&y<layout.hy+.5&&y>layout.hy-16)z=Math.max(z,headZ);
        }
        if(this.z[i]+.08>=z){ras.u[i]=this.u[i];this.stats.visible++;if(!male&&garment&&this.owner[i]<=2){if(this.proximal[i])this.stats.visibleShorts=(this.stats.visibleShorts||0)+1;else if(garment.u[i])this.stats.distalInFront=(this.stats.distalInFront||0)+1;}}else this.stats.occluded++;
      }
      return this.stats;
    }
  }

  // Male uniform: closed, indexed cloth surfaces, not independent hinged plates.
  // Texture coordinates are attached to the sewn rings in body space. The
  // knee/elbow shares a cross-section, so bends do not expose separate cuffs.
  // Presentation-only articulated necktie. Four equal-length links, bounded
  // damped angular springs; collar socket follows the torso and the free end
  // lags behind. The front half-space is a conservative jacket envelope.
  const MaleTie=(()=>{
    const N=4,L=2.32,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),q=x=>Math.round(x*32)/32;
    function create(){return {time:null,root:null,vx:0,vy:0,yaw:0,face:1,acc:0,p:Array(N).fill(.08),s:Array(N).fill(0),pv:Array(N).fill(0),sv:Array(N).fill(0)};}
    function sample(s){return {p:s.p.map(q),s:s.s.map(q)};}
    function update(s,o){
      const {time,x,y}=o;if(![time,x,y].every(Number.isFinite)||s.time===time)return sample(s);
      let gap=s.time===null?0:time-s.time;
      if(!s.root||gap<0||(!o.frozen&&gap>.25)||Math.hypot(x-s.root[0],y-s.root[1])>48){Object.assign(s,create());gap=0;s.yaw=(o.yaw||0)*D;s.face=o.face===-1?-1:1;}
      const dt=clamp(Number.isFinite(o.dt)?o.dt:gap,0,.10),vx=clamp(o.vx||0,-16,16),vy=clamp(o.vy||0,-16,16),yaw=(o.yaw||0)*D,face=o.face===-1?-1:1,lean=(o.lean||0)*D;
      const ax=clamp(vx-s.vx,-7,7),ay=clamp(vy-s.vy,-7,7),turn=clamp(Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw)),-.9,.9);
      const flip=s.root&&s.face!==face;
      s.time=time;s.root=[x,y];s.vx=vx;s.vy=vy;s.yaw=yaw;s.face=face;
      if(o.frozen){s.acc=0;return sample(s);}
      // A facing reversal transforms lateral displacement, not cloth length.
      if(flip){for(let i=0;i<N;i++){s.s[i]*=-1;s.sv[i]*=-1;}}
      const forward=-vx*face*Math.cos(yaw),side=vx*face*Math.sin(yaw),kick=-ax*face*Math.cos(yaw),sideKick=ax*face*Math.sin(yaw);
      const air=o.outdoor?.07*Math.sin(time*4+x*.03):0;
      const target=clamp(.06+Math.sin(lean)*.82+forward*.052+Math.max(0,Math.abs(vx)-3)*.085+kick*.095+vy*.035+ay*.045+air,0,1.29);
      const lateral=clamp(side*.065+sideKick*.10+turn*.6+air,-.72,.72);
      s.acc+=dt*60;const steps=Math.min(6,Math.floor(s.acc+1e-8));s.acc-=steps;
      for(let k=0;k<steps;k++)for(let i=0;i<N;i++){
        const p=i===0?target:s.p[i-1]*.76+target*.24, a=i===0?lateral:s.s[i-1]*.78+lateral*.22;
        s.pv[i]=clamp((s.pv[i]+(p-s.p[i])*(.22-i*.025))*.77,-.36,.36);
        s.sv[i]=clamp((s.sv[i]+(a-s.s[i])*(.19-i*.02))*.78,-.30,.30);
        const np=s.p[i]+s.pv[i],ns=s.s[i]+s.sv[i];s.p[i]=clamp(np,0,1.35);s.s[i]=clamp(ns,-.78,.78);
        if(np!==s.p[i])s.pv[i]=0;if(ns!==s.s[i])s.sv[i]=0;
      }
      return sample(s);
    }
    return {create,update,sample,N,L};
  })();
  function tieFor(f,pose,o){
    if(!o.clothState||o.clothPhysics===false)return null;
    const state=o.clothState.maleTie||(o.clothState.maleTie=MaleTie.create());
    return MaleTie.update(state,{time:o.hairTime??o.t??0,dt:o.hairDt,x:f.x/PX,y:f.y/PX,vx:(f.vx||0)/PX,vy:(f.vy||0)/PX,face:f.face||1,yaw:pose.yaw,lean:pose.lean+(pose.woodHem||0)*5,frozen:!!(f.frozen||f.hitstop>0||o.hairFrozen),outdoor:!!FT.campus?.rooms?.[f.room]?.outdoor});
  }
  const maleGarment=(()=>{
    const N=12, TAU=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
    const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]), mul=(a,k)=>a.map(x=>x*k), mix=(a,b,t)=>add(a,mul(sub(b,a),t));
    const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const unit=(v,f=[0,-1,0])=>{const n=Math.hypot(...v);return n>1e-7?mul(v,1/n):f;};
    const frame=(t,ref)=>{let n=sub(ref,mul(t,dot(t,ref)));if(Math.hypot(...n)<.15){const a=Math.abs(t[0])<.8?[1,0,0]:[0,0,1];n=sub(a,mul(t,dot(t,a)));}n=unit(n);return [n,unit(cross(t,n))];};
    const atlas=Object.freeze({
      // Front from left lapel to right lapel; outer faces/back are separate fabric panels.
      jacket:Object.freeze([
        'DDDTTTTTTDDD',
        'DDTTLwwLTTDD',
        'DTLLwWWwLLTD',
        'TLLDwWWwDLLT',
        'TLLDwWWwDLLT',
        'TLLTDWWDTLLT',
        'TLTTDWWDTTLT',
        'TLTTDWWDTTLT',
        'TLTTDWWDTTLT',
        'TLTTDWWDTTLT',
        'TLTTDWWDTTLT',
        'TLTTDWWDTTLT',
        'TLDcDWWDcDLT',
        'TTDTDWWDTDTT',
        'TTDTDWWDTDTT',
        'TTDTDWWDTDTT',
        'TDDTDWWDTDTT',
        'TDDTDwwDTDTT',
        'DDTLTTTTLTDD',
        'DDTTTTTTTTDD',
        'DDccccccccDD',
        'DDDDDDDDDDDD',
      ].map((front,y)=>{
        const back=y<3?'DDDDTTTTDDDD':y<5?'DTLLLTTLTLDD':y<7?'DTLTTTTLTLDD':y<9?'DTTDDDDTTTDD':y<12?'DTLTTDTTTLDD':y<15?'DTLTTDTTTTDD':y<18?'DDTLTDTLTTDD':y<20?'DDTTTTDDTTDD':y===20?'DDccccccccDD':'DDDDDDDDDDDD';
        return back.slice(6)+front.replace(/v/g,"w").replace(/V/g,"W")+back.slice(0,6);
      })),
      pelvis:Object.freeze(['iiiooooooiii','iiooqqoooiii','iioooooooiii','iiiooooooiii','iiiiooooiiii'].map(r=>r+r)),
    });
    const texCache=new Map();
    function limbTexture(arm,bent){const key=arm+':'+bent;if(texCache.has(key))return texCache.get(key);
      const rows=Array.from({length:32},(_,y)=>{
        const r=Array.from({length:24},(_,x)=>{
          // Wide, contiguous light planes and one long seam; not random per-pixel noise.
          const l=Math.cos((x+.5)/24*TAU-1.8), main=arm?'T':'o', dark=arm?'D':'i', light=arm?'L':'q';
          const q=(x+2)%24;
          let c=l>.40?light:l<-.36?dark:main;
          // Fold clusters run diagonally across one material face and stop
          // before the outer contour. The long leg crease breaks at the knee.
          if(!arm){
            if(y>=4&&y<=12&&q>=6&&q<=10)c=q===6?'i':'q';
            if(y>=19&&y<=27&&q>=7&&q<=11)c=q===7?'i':'q';
            if(y>=12&&y<=19&&q>=4&&q<=12){const fold=13+Math.floor((q-4)/3);if(y===fold)c='i';else if(y===fold+1)c='q';}
            if(y>=26&&y<=30&&q>=4&&q<=14){const fold=27+Math.floor((q-4)/5);if(y===fold)c='i';else if(y===fold+1)c='q';}
          }else{
            if(y<9&&q>=5&&q<=12)c=q>=7&&q<=10?'L':'T';
            if(y>=9&&y<14&&q>=7&&q<=10)c=q===10?'T':'L';
            if(y>=23&&y<=26&&q>=4&&q<=9)c=y===25?'D':'T';
          }
          if(bent&&y>=12&&y<=20&&q>=6&&q<=15){const k=13+Math.floor((q-6)/4);if(y===k||y===k+4)c=dark;else if(y===k+1||y===k+5)c=light;}
          if(arm&&y>=27)c=y===28?'c':y===29?'D':y===30?'W':y===31?'w':'T';
          return c;
        });return r.join('');});texCache.set(key,rows);return rows;
    }
    // Opaque cloth atlas: resolve its palette once per mesh, not once per
    // triangle. The generic volume rasterizer supports transparent source
    // plates and protected thighs; neither is necessary on these surfaces.
    function clothTri(v,a,b,c,ua,ub,uc,table,id){
      const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],det=bx*cy-by*cx;if(Math.abs(det)<1e-6)return;
      const W=v.ras.w,H=v.ras.h,x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(W,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(H,Math.ceil(Math.max(a[1],b[1],c[1])));
      const ux=ub[0]-ua[0],uy=ub[1]-ua[1],vx=uc[0]-ua[0],vy=uc[1]-ua[1],dz=b[2]-a[2],ez=c[2]-a[2],h=table.length,w=table[0].length;
      for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
        const rx=x+.5-a[0],ry=y+.5-a[1],u=(rx*cy-ry*cx)/det,t=(bx*ry-by*rx)/det;if(u< -1e-6||t< -1e-6||u+t>1.000001)continue;
        const z=a[2]+u*dz+t*ez,i=y*W+x;if(z<v.z[i])continue;
        const r=table[clamp(Math.floor(ua[1]+u*uy+t*vy),0,h-1)],q=clamp(Math.floor(ua[0]+u*ux+t*vx),0,w-1),color=r[q];if(!color)continue;
        v.z[i]=z;v.u[i]=color;v.owner[i]=id;if(i<v.lo)v.lo=i;if(i>v.hi)v.hi=i;
      }
    }
    function surface(v,sections,rows,col,id){
      const rings=sections.map(({c,n,m,r,w,uv,flatSole})=>Array.from({length:N},(_,j)=>{const a=j*TAU/N-Math.PI,co=Math.cos(a),height=flatSole&&co<-.35?-1:co;return v.view(add(c,add(mul(n,height*r),mul(m,Math.sin(a)*w))));}));
      const width=rows[0].length,height=rows.length,table=colorTable(rows,col);
      for(let i=0;i<rings.length-1;i++)for(let j=0;j<N;j++){
        const k=(j+1)%N,a=rings[i][j],b=rings[i][k],c=rings[i+1][j],d=rings[i+1][k],x=j*width/N,X=(j+1)*width/N-.0001,y=sections[i].uv*height,Y=Math.min(height-.0001,sections[i+1].uv*height);
        clothTri(v,a,b,d,[x,y],[X,y],[X,Y],table,id);clothTri(v,a,d,c,[x,y],[X,Y],[x,Y],table,id);
      }
      for(const i of [0,rings.length-1]){const r=rings[i],c=v.view(sections[i].c),y=Math.min(height-.001,sections[i].uv*height);for(let j=0;j<N;j++){const x=j*width/N,X=(j+1)*width/N-.0001;clothTri(v,c,r[j],r[(j+1)%N],[(x+X)/2,y],[x,y],[X,y],table,id);}}
    }
    // One body-local basis and one garment envelope for jacket and tie.
    // Never offset the anatomy toward the camera as yaw changes.
    function torsoShape(s,pose){
      const up=unit(sub(s.sh,s.hip)),side=unit(sub(s.na.r,s.fa.r),[0,0,1]);
      const m=unit(sub(side,mul(up,dot(side,up))),[0,0,1]),n=unit(cross(up,m),[1,0,0]);
      const len=Math.hypot(...sub(s.sh,s.hip));
      const swing=clamp((pose.nl[0]+pose.fl[0])*.0035,-.22,.22);
      const specs=[[1.20,1.45,1.7],[1.13,2.02,3.4],[1.05,2.82,4.65],[.94,3.46,5.04],[.80,3.62,5.13],[.63,3.48,4.95],[.46,3.25,4.75],[.23,3.03,4.52],[.03,2.90,4.45],[-.12,2.94,4.47],[-.22,2.76,4.32]];
      const sections=specs.map(([t,r,w],i)=>({c:add(mix(s.hip,s.sh,t),mul(n,(t<.16?swing*(.16-t)-(pose.woodHem||0)*(.16-t):0)+(pose.woodSpine||0)*.15*Math.sin(Math.PI*clamp(t,0,1)))),n,m,r,w,t,uv:i/(specs.length-1)}));
      const front=t=>{for(let i=0;i<sections.length-1;i++){const a=sections[i],b=sections[i+1];if(t<=a.t&&t>=b.t){const q=(a.t-t)/(a.t-b.t);return a.r+(b.r-a.r)*q+dot(sub(mix(a.c,b.c,q),mix(s.hip,s.sh,t)),n);}}return t>sections[0].t?sections[0].r:sections.at(-1).r;};
      return {up,n,m,len,sections,front,point:(t,f,z=0)=>add(mix(s.hip,s.sh,t),add(mul(n,f),mul(m,z)))};
    }
    function torso(v,s,pose,col,id=5){
      const shape=torsoShape(s,pose);surface(v,shape.sections,atlas.jacket,col,id);return shape;
    }
    function necktie(v,s,sample,col,shape,id=7){
      const {up,n,m,len,front,point}=shape;
      const rootT=1.025,root=point(rootT,front(rootT)+.76);
      const ps=[root],angles=sample?.p||[.08,.08,.08,.08],sides=sample?.s||[0,0,0,0];
      // Solve a fixed length link with the smallest outward correction that
      // keeps its entire span outside the actual front of the jacket.
      for(let i=0;i<MaleTie.N;i++){
        const b=clamp(sides[i]||0,-.78,.78),p=ps[i];
        const h=dot(sub(p,s.hip),up)/len,f=dot(sub(p,s.hip),n);
        // At rest the free blade drapes inward along the receding chest.
        // Positive spring deflection still lifts it away during motion.
        const drape=Math.asin(clamp((front(h-MaleTie.L/len)+.76-f)/MaleTie.L,-.55,.55));
        const a=clamp(drape+(angles[i]||0),-.58,1.35);
        let dir;for(let k=0;k<=32;k++){
          const angle=a+(1.50-a)*k/32,dy=-Math.cos(angle)*Math.cos(b),dx=Math.sin(angle);
          dir=add(mul(n,dx),add(mul(up,dy),mul(m,Math.cos(angle)*Math.sin(b))));
          const end=h+dy*MaleTie.L/len;
          const samples=[1,...shape.sections.filter(q=>q.t<h&&q.t>end).map(q=>(q.t-h)/(end-h))];
          if(samples.every(u=>f+dx*MaleTie.L*u>=front(h+dy*MaleTie.L*u/len)+.70))break;
        }
        ps.push(add(p,mul(dir,MaleTie.L)));
      }
      // The sewn knot starts at the actual collar, outside its sloping face.
      const knotTop=point(1.115,front(1.115)+.72);
      const widths=[.65,.76,1.03,1.40,.08],table=[[col.k,col.v,col.V,col.v,col.v,col.k],[col.k,col.v,col.V,col.v,col.v,col.k]];
      // Shared cross-sections at every hinge eliminate seams between links.
      function ring(p,tangent,halfWidth,twist){
        let side=unit(sub(m,mul(tangent,dot(tangent,m))),m);
        if(dot(cross(side,tangent),n)<0)side=mul(side,-1);
        const normal=unit(cross(side,tangent),n),r=add(mul(side,Math.cos(twist)),mul(normal,Math.sin(twist))),th=.32;
        return [add(add(p,mul(r,-halfWidth)),mul(normal,th)),add(add(p,mul(r,halfWidth)),mul(normal,th)),add(add(p,mul(r,halfWidth)),mul(normal,-th)),add(add(p,mul(r,-halfWidth)),mul(normal,-th))].map(x=>v.view(x));
      }
      function strip(A,B){for(let j=0;j<4;j++){const k=(j+1)%4,face=j%2===0?table:[[col.v,col.v],[col.v,col.v]],X=face[0].length-.001;
        clothTri(v,A[j],A[k],B[k],[0,0],[X,0],[X,1.99],face,id);clothTri(v,A[j],B[k],B[j],[0,0],[X,1.99],[0,1.99],face,id);}}
      const rings=ps.map((p,i)=>ring(p,unit(sub(ps[Math.min(ps.length-1,i+1)],ps[Math.max(0,i-1)]),mul(up,-1)),widths[i],i===0?0:(sides[i-1]||0)*.35));
      strip(ring(knotTop,unit(sub(root,knotTop)),.77,0),rings[0]);
      for(let i=0;i<rings.length-1;i++)strip(rings[i],rings[i+1]);
      return ps;
    }
    function pelvis(v,s,col,id=6){const up=unit(sub(s.sh,s.hip)),m=unit(sub(s.nl.r,s.fl.r),[0,0,1]),n=unit(cross(up,m),[1,0,0]);const specs=[[.7,2.4,3.5],[-.45,2.65,4.25],[-1.65,2.25,3.85]];surface(v,specs.map(([y,r,w],i)=>({c:add(s.hip,mul(up,y)),n,m,r,w,uv:i/2})),atlas.pelvis,col,id);}
    function limb(v,l,arm,col,id){const a=l.r,b=arm?l.e:l.k,c=arm?l.h:l.f,d=unit(sub(b,a)),e=arm?unit(sub(c,b),d):unit(sub(c,b),d),angle=clamp(dot(d,e),-1,1),bend=(1-angle)/2;
      const tangent=unit(add(d,e),d),ref=[0,0,1],w1=l.deform?.width1??1,w2=l.deform?.width2??1;
      // A shared bevel at the bend and taper toward the ankle/wrist.
      // Outer folds lengthen; inner folds bunch, with no detached knee plate.
      const specs=arm?[
        // Broader sleeve head and a gentler taper make the upper arm read as
        // a sewn jacket sleeve instead of a detached tube. The first rings sit
        // deeper under the torso so a shoulder cap can overlap them cleanly.
        [add(a,mul(d,-1.82)),d,1.44*w1,0],[add(a,mul(d,-.90)),d,2.50*w1,.04],[mix(a,b,.07),d,2.68*w1,.11],[mix(a,b,.22),d,2.72*w1,.18],[mix(a,b,.42),d,2.60*w1,.29],[mix(a,b,.66),d,2.38*w1,.40],[mix(a,b,.88),d,2.05*w1,.50],
        [b,tangent,1.95*Math.min(w1,w2)*(1+.13*bend),.58],[mix(b,c,.18),e,1.94*w2,.68],[mix(b,c,.50),e,1.79*w2,.82],[mix(b,c,.80),e,1.60*w2,.94],[mix(b,c,.97),e,1.44*w2,1]
      ]:[
        [add(a,mul(d,-.75)),d,2.65*w1,0],[mix(a,b,.18),d,2.68*w1,.12],[mix(a,b,.56),d,2.53*w1,.32],[mix(a,b,.86),d,2.23*w1,.44],
        [b,tangent,2.17*Math.min(w1,w2)*(1+.13*bend),.50],[mix(b,c,.19),e,2.23*w2,.60],[mix(b,c,.59),e,2.37*w2,.78],[mix(b,c,.86),e,2.32*w2,.92],[add(c,mul(e,.12)),e,2.11*w2,1]
      ];
      let prev=null;const sections=specs.map(([c,t,r,uv])=>{let [n,m]=frame(t,prev||ref);if(prev&&dot(n,prev)<0){n=mul(n,-1);m=mul(m,-1);}prev=n;return {c,n,m,r,w:r*(arm?.87:.91),uv};});
      surface(v,sections,limbTexture(arm,bend>.17),col,id);
    }
    const shoeRows=Object.freeze(['zzZZZZZZZZzz','zzZZJJJZZZzz','zzZZJZJZZZzz','zzZZJJJZZZzz','zzZZJJZZZZzz','zzZZJJJZZZzz','zzZZZZZZZZzz']);
    function shoe(v,l,pose,s,col,id){
      const planted=l.f[1]<2.2&&!pose.flat,pointed=pose.point?.includes(l===s.nl?'n':'f')&&!planted;
      const shin=unit(sub(l.f,l.k),[0,-1,0]);
      let d=pointed?shin:planted?[1,0,0]:unit([-shin[1],shin[0],0],[1,0,0]);
      if(!pointed&&d[0]<0)d=mul(d,-1);
      // Woodrow's authored ankle articulation: flat contact, rolling toe-off,
      // relaxed recovery, and a gradual return to a level landing shoe.
      const ankle=pose.woodAnkle?.[l===s.nl?'nl':'fl'];
      if(ankle){const pitch=Math.atan2(d[1],d[0]),target=ankle[0]*D;
        const a=pitch+(target-pitch)*ankle[1];d=[Math.cos(a),Math.sin(a),0];}
      const side=unit(cross(d,[0,1,0]),[0,0,1]),up=unit(cross(side,d),[0,1,0]);
      // Flat sole at -1.55 from the ankle; rounded heel, broad toe box,
      // then a short bevel, not an elongated pointed tip.
      const specs=[[-1.85,.65,.95],[-1.52,1.48,1.86],[-.48,1.78,2.10],[.80,1.67,2.12],[2.20,1.35,2.20],[3.55,1.03,2.12],[4.35,.83,1.78],[4.55,.64,1.34]];
      const sections=specs.map(([t,r,w],i)=>({c:add(add(l.f,mul(d,t)),mul(up,r-1.55)),n:up,m:side,r,w,flatSole:true,uv:i/(specs.length-1)}));
      surface(v,sections,shoeRows,col,id);
    }
    // One native-pixel silhouette rim. Interior ring/triangle seams never ink.
    function outline(v,ink,tieInk=ink){const u=v.u,W=v.ras.w,H=v.ras.h;for(let i=Math.max(0,v.lo);i<=v.hi;i++)if(u[i]){const x=i%W,y=(i/W)|0;if(!x||x===W-1||!y||y===H-1||!u[i-1]||!u[i+1]||!u[i-W]||!u[i+W])u[i]=v.owner[i]===7?tieInk:ink;}}
    function blit(v,ras,depthTarget){for(let i=Math.max(0,v.lo);i<=v.hi;i++)if(v.u[i]){if(depthTarget)depthTarget.pixel(i%ras.w,(i/ras.w)|0,v.z[i],v.u[i],v.owner[i]);else ras.u[i]=v.u[i];}}
    return {torso,pelvis,limb,necktie,shoe,outline,blit,torsoShape};
  })();

  function skirtGeometry(s,pose,cloth,P=projector(s,pose)) {
    const ring=(c,r,n)=>Array.from({length:n},(_,i)=>{const t=i/n*Math.PI*2;return [c[0]+Math.cos(t)*r,c[1],Math.sin(t)*r];});
    const waist=[s.hip[0]+s.up[0]*1.0,s.hip[1]+s.up[1]*1.0,0];
    const drop=6,center=[s.hip[0]-s.up[0]*drop*.55,s.hip[1]-drop*Math.max(.35,s.up[1]),0];
    const base=ring(center,5.6+(pose.flare||0)*.42,12).map(v=>{
      for(const l of [s.nl,s.fl]){
        const k=Math.max(0,Math.min(1,(Math.abs(l.a)-25)/55)),dir=Math.sign(Math.sin(l.a*D));
        if(k&&(Math.sign(v[0]-s.hip[0])===dir||Math.abs(v[0]-s.hip[0])<1)){v[1]+=k*3.2;v[0]+=dir*k*1.4;}
      }return v;
    });
    const live=cloth&&FT.UniformCloth?FT.UniformCloth.hem(base,s,pose,cloth):base;
    const contacts=[];
    for(const l of [s.nl,s.fl]){
      // Cover the actual upper-thigh fabric contact, not the exposed knee.
      // The source thigh is up to 11 native texels wide (scaled 1.1).
      for(const t of [.20,.40,.60]){
        const q=P(l.r.map((a,i)=>a+(l.k[i]-a)*t));
        // Include the physical sleeve radius in the screen-plane silhouette.
        for(let i=0;i<8;i++){const a=i*Math.PI/4;contacts.push([q[0]+Math.cos(a)*3.0,q[1]+Math.sin(a)*3.0]);}
      }
    }
    return {outline:hull(ring(waist,3.3,10).map(P).concat(base.map(P),live.map(P),contacts)),contacts,base,live,waist:P(waist)};
  }
  // Re-sample the original E pleat texture inside the deformed silhouette.
  // Alpha in the old flat texture must not punch holes in the contact envelope.
  function paintContactSkirt(ras,rows,colors,geom,mirror){
    const mask=ras.mask ||= new Ras(ras.w/ras.density,ras.h/ras.density,ras.density);mask.clear();mask.poly(geom.outline,1);
    const d=ras.density,ys=geom.outline.map(q=>q[1]*d),y0=Math.max(0,Math.floor(Math.min(...ys))),y1=Math.min(ras.h-1,Math.ceil(Math.max(...ys)));
    const xs=geom.outline.map(q=>q[0]*d),x0=Math.max(0,Math.floor(Math.min(...xs))-1),x1=Math.min(ras.w-1,Math.ceil(Math.max(...xs))+1);
    for(let y=y0;y<=y1;y++){
      let lo=x1+1,hi=-1;for(let x=x0;x<=x1;x++)if(mask.u[y*ras.w+x]){lo=Math.min(lo,x);hi=x;}
      if(hi<lo)continue;
      const v=Math.min(rows.length-1,Math.max(0,Math.floor((y-y0)/Math.max(1,y1-y0+1)*rows.length))),row=rows[v];
      for(let x=lo;x<=hi;x++){
        const i=y*ras.w+x;if(!mask.u[i])continue;
        const edge=x===lo||x===hi||y===0||y===ras.h-1||!mask.u[i-ras.w]||!mask.u[i+ras.w];
        const u=(x-lo+.5)/(hi-lo+1),q=Math.min(row.length-1,Math.floor((mirror?1-u:u)*row.length));
        ras.u[i]=edge?colors.k:(colors[row[q]]||colors.T);
      }
    }
  }

  function spatialSkirt(ras,s,pose,cloth,U,volume,sourceRows){
    const geom=FT.SpatialSecondary.skirt(s,pose,cloth||{}),mesh=acquireVolume(ras,s),rows=spatialSkirtRows(sourceRows||FT.CanaryArt.parts.profileSkirt),col=inks(U,3),N=geom.rings[0].length;
    const tex=(j,i)=>[1+(i%12)/12*(rows[0].length-2),1+j/3*(rows.length-2.01)];
    for(let j=0;j<3;j++)for(let i=0;i<N;i++){
      const k=(i+1)%N,a=mesh.view(geom.rings[j][i]),b=mesh.view(geom.rings[j][k]),c=mesh.view(geom.rings[j+1][i]),d=mesh.view(geom.rings[j+1][k]),ta=tex(j,i),tb=[1+((i%12)+1)/12*(rows[0].length-2),ta[1]],tc=tex(j+1,i),td=[tb[0],tc[1]];
      mesh.tri(a,b,d,ta,tb,td,rows,col,5);mesh.tri(a,d,c,ta,td,tc,rows,col,5);
    }
    // No screen-space skin masking: physical skirt panels and fitted shorts
    // share the ordinary camera depth test. Shorts are intended to show at
    // a lifted hem. Record overlap for review, not as automatic leakage.
    let proximalTexels=0,visibleShorts=0;
    if(volume){const colors=new Set([0,1].flatMap(j=>['i','o','q'].map(k=>inks(U,j)[k])));const lo=colors.has(0)?0:Math.max(0,volume.lo),hi=colors.has(0)?volume.u.length-1:volume.hi;for(let i=lo;i<=hi;i++)if(colors.has(volume.u[i])&&(volume.owner[i]<=2||volume.owner[i]===6)){proximalTexels++;if(!mesh.u[i]||volume.z[i]>=mesh.z[i])visibleShorts++;}}
    geom.coverage={proximalTexels,visibleShorts,mode:'geometry-only'};
    // Preserve the outline and inked pleats without outlining every triangle.
    const w=ras.w,h=ras.h;
    for(let i=Math.max(0,mesh.lo);i<=mesh.hi;i++)if(mesh.u[i]){
      const x=i%w,y=Math.floor(i/w);if(!x||x===w-1||!y||y===h-1||!mesh.u[i-1]||!mesh.u[i+1]||!mesh.u[i-w]||!mesh.u[i+w])mesh.u[i]=col.k;
      ras.u[i]=mesh.u[i];
    }
    return {mesh,geom};
  }

  // Render both 3D hair chains against the actual painted body. The native
  // lock brush and E pigments are unchanged; each texel gets a depth from
  // its closest segment instead of assigning an entire tail to one layer.
  // Scratch buffers reused between calls (contents fully reset before use).
  const hairScratch=new Map();
  // Only the index range written by the previous call can differ from the reset state, so only it is reset (v1.15.4).
  function hairBuffers(ras){let b=hairScratch.get(ras.u.length);if(!b){b={zbuf:new Float32Array(ras.u.length).fill(-Infinity),pixels:new Uint32Array(ras.u.length),scratch:new Ras(ras.w/2,ras.h/2,2),lo:Infinity,hi:-1};hairScratch.set(ras.u.length,b);}
    else if(b.hi>=b.lo){b.zbuf.fill(-Infinity,b.lo,b.hi+1);b.pixels.fill(0,b.lo,b.hi+1);}b.lo=0;b.hi=ras.u.length-1;return b;} // full range until the caller records what it wrote
  function compositeSpatialHair(ras,s,layout,hair,U,garment,volume,skipNear,skipFar,art,choice){
    const proxy=garment||volume||acquireVolume(ras,s),body=[[s.hip,s.sh,3.7],[s.neckJoint,s.headJoint,5.4]],front=s.cy>=0;
    for(const j of ['na','fa','nl','fl']){const l=s[j],arm=j.endsWith('a'),near=(j[0]==='n')===front;if(arm&&(near?skipNear:skipFar))continue;body.push([l.r,l[arm?'e':'k'],arm?2.25:2.65],[l[arm?'e':'k'],l[arm?'h':'f'],2.2]);}
    const bodyViews=body.map(([a,b,r])=>capsuleView(proxy.view(a),proxy.view(b),r)),roots=[layout.tailRoot(-1),layout.tailRoot(1)];
    const hb=hairBuffers(ras),{zbuf,pixels,scratch}=hb;let visible=0,occluded=0,lo=Infinity,hi=-1;
    for(const side of [-1,1]){
      const pts=hair[side],zs=hair.depth[side];if(!pts||!zs)continue;
      const far=zs.reduce((a,b)=>a+b,0)/zs.length<0;
      // Segment geometry is constant across all texels of this lock.
      const segments=[];for(let j=1;j<pts.length;j++){const a=pts[j-1],b=pts[j],dx=b[0]-a[0],dy=b[1]-a[1],r=TAIL_RAD[j]+.55;segments.push({a,dx,dy,L:dx*dx+dy*dy||1,r2:r*r,z:zs[j-1],dz:zs[j]-zs[j-1]});}
      scratch.clear();paintNativeLock(scratch,pts,far,pts.at(-1)[0]>=pts[0][0]?1:-1,U,art?(choice?.hair?art.get("hair/lock/"+choice.hair):art.hairMaterial(pts,far)):null);
      const xs=pts.map(p=>p[0]*2),ys=pts.map(p=>p[1]*2),x0=Math.max(0,Math.floor(Math.min(...xs)-7)),x1=Math.min(ras.w,Math.ceil(Math.max(...xs)+7)),y0=Math.max(0,Math.floor(Math.min(...ys)-7)),y1=Math.min(ras.h,Math.ceil(Math.max(...ys)+7));
      for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=y*ras.w+x;if(!scratch.u[i])continue;const X=(x+.5)/2,Y=(y+.5)/2;let z=-Infinity;
        for(let j=0;j<segments.length;j++){const q=segments[j],a=q.a,dx=q.dx,dy=q.dy,t=Math.max(0,Math.min(1,((X-a[0])*dx+(Y-a[1])*dy)/q.L)),d2=(X-a[0]-t*dx)**2+(Y-a[1]-t*dy)**2;if(d2<=q.r2)z=Math.max(z,q.z+q.dz*t+Math.sqrt(q.r2-d2));}
        if(!Number.isFinite(z))continue;if(z>=zbuf[i]){zbuf[i]=z;pixels[i]=scratch.u[i];if(i<lo)lo=i;if(i>hi)hi=i;}
      }
    }
    hb.lo=lo;hb.hi=hi;
    // Only texels written above can be non-zero; scan that index range in the original order.
    for(let i=lo;i<=hi;i++)if(pixels[i]){const x=(i%ras.w+.5)/2,y=(Math.floor(i/ras.w)+.5)/2;let z=-Infinity;
      if(ras.u[i]){for(const v of bodyViews)z=Math.max(z,capsuleDepth(v,x,y));if(garment?.u[i])z=Math.max(z,garment.z[i]);if(volume?.u[i])z=Math.max(z,volume.z[i]);
        // Preserve the hand-painted crown, face and hair ties. Free hair may
        // swing around them, not overwrite the readable character expression.
        if(Math.abs(x-layout.hx)<7.4&&y<layout.hy+.5&&y>layout.hy-16)z=Math.max(z,depth(s,s.headJoint)+6.5);
        if(roots.some(q=>Math.hypot(x-q[0],y-q[1])<2.1))z=Infinity;
      }
      if(zbuf[i]>=z){ras.u[i]=pixels[i];visible++;}else occluded++;
    }return {visible,occluded};
  }

  // Depth/colour buffers for LimbVolume are pooled per paint() call (v1.15.4). No instance escapes
  // paint(): only plain stats/geometry objects are returned, so reuse after paint() is exact.
  const volumePool=[];let volumeTop=0;
  function acquireVolume(ras,s){const v=volumePool[volumeTop];if(v&&v.u.length===ras.u.length){volumeTop++;return v.reset(ras,s);}const n=new LimbVolume(ras,s);volumePool[volumeTop++]=n;return n;}
  function paint(ras, pose, U, opt) {const mark=volumeTop;try{return paintBody(ras,pose,U,opt);}finally{volumeTop=mark;}}
  const malePalettes=new WeakMap();
  function maleInks(U,far){if(!malePalettes.has(U)){const src=FT.MaleArt.palettes[U===FT.CanaryArt.UNIFORMS[1]?"suncrest":"northfield"];const p={...src,v:U===FT.CanaryArt.UNIFORMS[1]?"#8d3048":"#254a88",V:U===FT.CanaryArt.UNIFORMS[1]?"#d66a78":"#649bd2",Y:"#c89c64",H:"#e9bf83",h:"#9c704a",R:"#b84645"};malePalettes.set(U,[0,1].map(d=>Object.fromEntries(Object.entries(p).map(([k,v])=>[k,c32(d?shadeMale(v):v)]))));}return malePalettes.get(U)[+!!far];}
  function shadeMale(v){return "#"+[1,3,5].map(i=>Math.round(parseInt(v.slice(i,i+2),16)*.78).toString(16).padStart(2,"0")).join("");}
  // Permanent, anatomical right-wrist mechanism. A finite 3D disc is attached
  // to the forearm's local basis, not the currently camera-near hand.
  const watchDot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
  const watchUnit=a=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n);};
  const watchCross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const watchAdd=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k);
  function watchMount(s){
    const a=s.na,axis=watchUnit(a.h.map((v,i)=>v-a.e[i]));
    let normal=[0,0,1];normal=watchAdd(normal,axis,-watchDot(normal,axis));
    if(Math.hypot(...normal)<.08)normal=watchAdd([0,1,0],axis,-axis[1]);
    normal=watchUnit(normal);const side=watchUnit(watchCross(axis,normal));
    // Sit higher on the forearm so the hand stays readable during charge and props.
    // Slightly bias the housing back toward the elbow: the Spin reads as a forearm
    // mechanism rather than a wristwatch covering the hand silhouette.
    const mountT=.40,wrist=a.e.map((v,i)=>v+(a.h[i]-v)*mountT),center=watchAdd(wrist,normal,2.08);
    return {wrist,center,axis,side,normal,socket:watchAdd(watchAdd(watchAdd(center,axis,-.18),side,3.02),normal,.42)};
  }
  function spinCharge(f,world){
    if(f.char==='dummy')return 0;
    const cap=FT.fighters.canary.stop.frames,stop=world?.stops?.find(s=>s.owner===f.id&&s.kind==='full'&&s.t>0);
    return Math.max(0,Math.min(1,stop?Math.max(.25,stop.t/cap):(f.stopCharge||0)/cap));
  }
  // Angular advance is in turns per second, deliberately below the 60-Hz
  // aliasing range. The asymmetric rotor never has a threefold strobe lock.
  const spinRate=k=>k<=0?0:.55+8.45*k*k;
  const orbitRate=k=>k<=0?0:.48+1.82*k;
  const fullWatch=(f,world)=>f.char!=="dummy"&&spinCharge(f,world)>=1;
  function trackWatch(a,f,dt,world){
    if(f.char==='dummy'||f.frozen||f.hitstop>0||!(dt>0))return;
    const k=spinCharge(f,world),rate=spinRate(k);
    const step=Math.min(dt,.1);
    a.watchPhase=((a.watchPhase||0)+step*rate)%1;
    a.watchOrbit=((a.watchOrbit||0)+step*orbitRate(k))%1;
    const stored=(f.stopCharge||0)>=FT.fighters.canary.stop.frames;
    a.watchFullAge=stored?(a.watchWasStored?Math.min(2,(a.watchFullAge??0)+step):0):-1;
    a.watchWasStored=stored;a.watchLastState=f.state;
  }
  function watchVisual(f,o={}){
    if(f.char==='dummy')return null;
    const k=spinCharge(f,o.world),sf=Math.max(0,f.sf||0),cap=FT.fighters.canary.stop.frames;
    // Pure fallback for editor/studio renders with no tracked motion context.
    const t=sf/60, ramp=Math.min(sf,cap)/cap;
    const turns=o.anim?.watchPhase??(f.state==='stopwind'?(.55*t+8.45*(Math.min(t,cap/60)*ramp*ramp/3+Math.max(0,t-cap/60))):t*spinRate(k));
    const full=fullWatch(f,o.world);
    return {phase:k>0?Math.floor(((turns%1+1)%1)*48):0,level:Math.round(k*12),active:k>0,full,orbit:k>0?Math.floor(((o.anim?.watchOrbit??(t*orbitRate(k)))%1+1)%1*48)/48:0};
  }
  // A true golden logarithmic spiral grows by phi per quarter revolution.
  const WATCH_PHI=(1+Math.sqrt(5))/2,WATCH_GROWTH=2*Math.log(WATCH_PHI)/Math.PI;
  const goldenRadius=(r,theta)=>r*Math.exp(WATCH_GROWTH*theta);
  const watchColors=['#302630','#68452e','#a3733e','#e4b65a','#ffe8a1','#fff6d0','#302a2b','#63503b','#9a794a','#ad7441','#f9ca69','#463b38','#897368'].map(c32);
  // Golden rectangle subdivision: each remaining rectangle is a scaled,
  // quarter-turned copy. The familiar quarter-circle diagram is distinct
  // from the exact logarithmic golden spiral on the physical rotor.
  function goldenConstruction(){
    const tiles=[],outline=[[0,0],[WATCH_PHI,0],[WATCH_PHI,1],[0,1],[0,0]];
    let origin=[0,0],u=[1,0],v=[0,1],h=1;
    const at=(x,y)=>[origin[0]+x*u[0]+y*v[0],origin[1]+x*u[1]+y*v[1]];
    for(let i=0;i<8;i++){
      const line=[at(h,0),at(h,h)],arc=[];
      for(let j=0;j<=24;j++){const t=j/24*Math.PI/2;arc.push(at(h-h*Math.cos(t),h-h*Math.sin(t)));}
      tiles.push({size:h,line,arc});
      origin=at(h*WATCH_PHI,0);const old=u;u=v;v=old.map(x=>-x);h/=WATCH_PHI;
    }
    const pole=at(h*.5,h*.5),shift=p=>[p[0]-pole[0],p[1]-pole[1]];
    return {outline:outline.map(shift),tiles:tiles.map(t=>({size:t.size,line:t.line.map(shift),arc:t.arc.map(shift)}))};
  }
  FT.WatchSpin={mount:watchMount,charge:spinCharge,rate:spinRate,track:trackWatch,visual:watchVisual,phi:WATCH_PHI,goldenRadius,construction:goldenConstruction,orbitRate};
  // Continuous, asymmetric spiral flow. The tilted orbital plane is derived
  // from the anatomical mount; a shallow camera-facing bias preserves readability
  // edge-on. Front half is intentionally composited over the jacket, rear half
  // behind the silhouette. Protect the face, fists and actual watch face.
  function paintSpinWatch(ras,s,P,spin,opt,volume,garment,out,near,far){
    const mount=watchMount(s),{wrist,center,axis,side,normal}=mount,den=ras.density;
    const layer=opt.layer||'all',isNear=near.a===s.na;
    if((isNear&&(layer==='back'||opt.skipNearArm))||(!isNear&&(layer==='front'||opt.skipFarArm)))return;
    const k=spin.level/12,theta=spin.phase/48*Math.PI*2,frontNormal=depth(s,watchAdd(center,normal))-depth(s,center);
    const parts=[[s.hip,s.sh,3.9],[s.neckJoint,s.headJoint,5.1],[s.nl.r,s.nl.k,2.6],[s.nl.k,s.nl.f,2.3],[s.fl.r,s.fl.k,2.6],[s.fl.k,s.fl.f,2.3],[s.fa.r,s.fa.e,2.25],[s.fa.e,s.fa.h,2.25],[s.na.r,s.na.e,2.3],[s.na.e,s.na.h,1.85]];
    // A small local depth buffer: no extra full-cel buffer or geometry pass.
    const C=P(center),radius=9,loX=Math.max(0,Math.floor((C[0]-radius)*den)),hiX=Math.min(ras.w-1,Math.ceil((C[0]+radius)*den)),loY=Math.max(0,Math.floor((C[1]-radius)*den)),hiY=Math.min(ras.h-1,Math.ceil((C[1]+radius)*den)),width=hiX-loX+1;
    if(width<=0||hiY<loY)return;
    const local=new Float32Array(width*(hiY-loY+1));local.fill(-Infinity);
    const views=parts.map(([a,b,r])=>{const pa=P(a),pb=P(b),dx=pb[0]-pa[0],dy=pb[1]-pa[1];return [pa,depth(s,a),depth(s,b),r*r,dx,dy,dx*dx+dy*dy];});
    const colors=watchColors,handViews=[P(s.na.h),P(s.fa.h)];
    let visible=0,occluded=0;
    function pixel(x,y,z,col,fx=false){
      if(x<loX||x>hiX||y<loY||y>hiY)return;
      const i=y*ras.w+x,j=(y-loY)*width+x-loX;if(z<local[j])return;
      if(ras.u[i]){
        // Orbit ink is deliberately secondary to a readable gripping fist.
        if(fx&&handViews.some(h=>Math.hypot((x+.5)/den-h[0],(y+.5)/den-h[1])<1.65)){occluded++;return;}
        let limit=local[j];
        if(limit===-Infinity){const X=(x+.5)/den,Y=(y+.5)/den;
          for(const [a,za,zb,r2,dx,dy,L] of views){const t=L?Math.max(0,Math.min(1,((X-a[0])*dx+(Y-a[1])*dy)/L)):0,q=(X-a[0]-t*dx)**2+(Y-a[1]-t*dy)**2;if(q<r2)limit=Math.max(limit,za+(zb-za)*t+Math.sqrt(r2-q));}
          if(volume?.u[i])limit=Math.max(limit,volume.z[i]);if(garment?.u[i])limit=Math.max(limit,garment.z[i]);
        }
        if(z+.035<limit){occluded++;return;}
      }
      local[j]=z;ras.u[i]=colors[col];if(!fx)visible++;return true;
    }
    // Inverse-map each small planar patch, including side-on foreshortening.
    function plane(origin,u,v,extent,shade,fx=false){
      const o=P(origin),pu=P(watchAdd(origin,u)),pv=P(watchAdd(origin,v)),ux=pu[0]-o[0],uy=pu[1]-o[1],vx=pv[0]-o[0],vy=pv[1]-o[1],det=ux*vy-uy*vx,zu=depth(s,watchAdd(origin,u))-depth(s,origin),zv=depth(s,watchAdd(origin,v))-depth(s,origin),z0=depth(s,origin);
      if(Math.abs(det)<.035)return;
      const rx=extent*(Math.abs(ux)+Math.abs(vx)),ry=extent*(Math.abs(uy)+Math.abs(vy));
      for(let y=Math.max(loY,Math.floor((o[1]-ry)*den));y<=Math.min(hiY,Math.ceil((o[1]+ry)*den));y++)for(let x=Math.max(loX,Math.floor((o[0]-rx)*den));x<=Math.min(hiX,Math.ceil((o[0]+rx)*den));x++){
        const dx=(x+.5)/den-o[0],dy=(y+.5)/den-o[1],a=(dx*vy-dy*vx)/det,b=(dy*ux-dx*uy)/det,col=shade(a,b);if(col>=0)pixel(x,y,z0+a*zu+b*zv,col,fx);
      }
    }
    // Strap wraps fully around the limb in 8 small facets; casing has thickness.
    for(let i=0;i<8;i++){const ang=(i+.5)*Math.PI/4,radial=watchAdd(normal.map(v=>v*Math.cos(ang)),side,Math.sin(ang)),tangent=watchAdd(normal.map(v=>-v*Math.sin(ang)),side,Math.cos(ang));
      plane(watchAdd(wrist,radial,1.95),axis,tangent,1.7,(a,b)=>Math.abs(a)>1.02||Math.abs(b)>.79?-1:Math.abs(a)>.68?0:Math.cos(ang)>.2?12:11);}
    const shell=2.95;
    for(let i=0;i<12;i++){const ang=(i+.5)*Math.PI/6,radial=watchAdd(axis.map(v=>v*Math.cos(ang)),side,Math.sin(ang)),tangent=watchAdd(axis.map(v=>-v*Math.sin(ang)),side,Math.cos(ang));
      plane(watchAdd(watchAdd(center,normal,.28),radial,shell*.966),tangent,normal,1.1,(a,b)=>Math.abs(a)>.83||Math.abs(b)>.53?-1:Math.abs(b)>.36?0:Math.sin(ang)>.1?2:1);}
    // The bezel is stationary; the recessed enamel face makes the single
    // asymmetric golden spiral readable even at native gameplay size.
    const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),goldenAngle=Math.PI*(3-Math.sqrt(5));
    const faceOuter=3.05,wellOuter=2.30,hubRing=wellOuter/WATCH_PHI**2,hub=hubRing/WATCH_PHI;
    plane(watchAdd(center,normal,.82),axis,side,3.15,(a,b)=>{
      const r=Math.hypot(a,b),ang=Math.atan2(b,a),lit=a*.7+b*.65;
      if(r>faceOuter)return -1;
      if(r>2.80)return 0;
      if(r>2.52)return lit>.15?4:lit>-.7?3:2;
      if(r>wellOuter)return Math.abs(wrap(ang+Math.PI/2))<.18?5:1;
      if(frontNormal<0)return 1;
      if(r<hub)return 5;
      if(r<hubRing*.80)return 3;
      // theta(r) = ln(r/r0) / growth; one quarter turn multiplies r by phi.
      // Approximate perpendicular distance, rather than angular width, keeps
      // the spiral legible and gives it a constant-weight metallic ribbon.
      const d=Math.abs(wrap(ang-theta-Math.log(Math.max(.22,r)/hubRing)/WATCH_GROWTH))*r*WATCH_GROWTH/Math.hypot(1,WATCH_GROWTH);
      if(d<.17)return 5;
      if(d<.32)return 4;
      if(d<.43)return 2;
      // Deliberately asymmetric radial highlight for readable rotation.
      if(r>1.24&&r<2.15&&Math.abs(wrap(ang-theta+.30))<.44)return r>1.84?5:10;
      if(r>1.55&&r<2.16&&Math.abs(wrap(ang-theta-goldenAngle))<.18)return 10;
      return r>2.03?7:6;
    });
    // Small watch-local rotating spiral, depth-tested on the same native cel.
    // No framebuffer warp, golden rectangle, or extra full-screen pass.
    let envelopePixels=0;
    if(spin.active&&spin.level>0){
      const zc=depth(s,center),turn=(spin.orbit||0)*Math.PI*2;
      const span=1.7*Math.PI, reach=4.2+3.3*k;
      for(let i=0;i<=64;i++){
        const u=i/64,angle=turn+u*span,r=3.22+(reach-3.22)*u;
        const x=Math.round((C[0]+Math.cos(angle)*r)*den),y=Math.round((C[1]+Math.sin(angle)*r*.73)*den);
        const z=zc+Math.sin(angle)*2.6+.9;
        if(Math.hypot((x+.5)/den-C[0],(y+.5)/den-C[1])<3.12)continue;
        if(pixel(x,y,z,u>.77?5:u>.38?4:2,true))envelopePixels++;
        if(k>.55&&u>.65)pixel(x,y+1,z,3,true);
      }
    }
    // Ripcord exits the stationary crown, at the perimeter, not the rotor.
    plane(mount.socket,axis,side,.80,(a,b)=>Math.abs(a)>.54||Math.abs(b)>.55?-1:Math.abs(a)>.32?0:Math.abs(b)<.18?5:3);
    out.spinWatch={center:C,wrist:P(wrist),socket:P(mount.socket),phase:spin.phase,level:spin.level,visible,occluded,normal:frontNormal,full:!!spin.full,orbit:spin.orbit??0,diagramTiles:0,envelopePixels};

  }
  function paintBody(ras, pose, U, opt) {
    const A = FT.CanaryArt, B = A.BODY, ink = c32(B.ink);
    pose = preparePose(pose);
    const physical = skeleton(pose), native=ras.density===2;
    const deform=native?opt.deform||pose.deform:null;
    const s = visualSkeleton(physical,deform), P = projector(s, pose);
    const front = s.cy >= 0;                       // which body side faces the viewer
    const near = front ? { l: s.nl, a: s.na } : { l: s.fl, a: s.fa };
    const far = front ? { l: s.fl, a: s.fa } : { l: s.nl, a: s.na };
    if (pose.ik) for (const k of ["na", "fa"]) if (pose.ik[k]) Object.assign(s[k], pose.ik[k]);
    const out = { hands: {}, joints: {} };
    const layer = opt.layer || "all";
    const back = layer !== "front", fore = layer !== "back";

    const male=opt.char==="dummy", M=male?FT.MaleArt.rows:null;
    const plates=male?{...A.parts,sleeve:M.upperArm,fore:M.forearm,thigh:M.thigh,shin:M.shin,fist:M.fist,palm:M.palm}:A.parts, art=!male&&native&&opt.spriteArt?FT.CanarySpatial:null, mask=art?(opt.spriteArt&255):0;
    const colors=male?(far=>maleInks(U,far)):(far=>inks(U,far));
    const boots=male?M.bootColumns:A.bootColumns;
    const choice=opt.artSelection||null; // authoring-only explicit candidate overrides
    const material=(name,a,b,base)=>art&&(mask&4)?art.plate(name,choice?.limbView||art.localView(s,a,b),base):base;
    const foldState=art&&(mask&32)?choice?.fold||art.foldState(opt.cloth,pose):null;
    const spatialCloth=!male&&native&&opt.spatialCloth===true&&!!FT.SpatialSecondary,spatialHair=!male&&native&&layer==='all'&&(opt.spatialHair??opt.spatialCloth)===true&&!!opt.hair?.depth;let garment=null;
    // Split/carry drawing retains its original ordering; full native spatial
    // cels opt into volumes. No change for ordinary locomotion or old artwork.
    const volume=native&&layer==='all'&&pose.limb3&&Object.keys(pose.limb3).length&&(opt.volume===true||spatialCloth||male)?acquireVolume(ras,s):null;
    if(volume)volume.fullVolume=opt.volume===true||male;
    // Reuse one local mesh buffer per male cel; a separate torso buffer is
    // retained for depth occlusion of independently spatial strikes.
    const maleScratch=male&&native?acquireVolume(ras,s):null;
    function malePart(draw,col,target=null){
      const v=maleScratch;if(v.hi>=v.lo){const lo=v.lo,hi=v.hi+1;v.u.fill(0,lo,hi);v.z.fill(-Infinity,lo,hi);v.owner.fill(0,lo,hi);v.proximal.fill(0,lo,hi);v.lo=Infinity;v.hi=-1;}draw(v);maleGarment.outline(v,col.k,col.v);maleGarment.blit(v,ras,target);if(target)target.stats.segments+=2;
    }
    function dressedLeg(l,farSide){
      const hip=P(l.r), knee=P(l.k), ankle=P(l.f), col=colors(+farSide);
      const d=l.deform,thigh=material(spatialCloth?"shortsThigh":"thigh",l.r,l.k,spatialCloth?plates.shortsThigh:plates.thigh),shin=material("shin",l.k,l.f,plates.shin);
      if(volume&&l.spatial){
        const id=l===s.nl?1:2;if(male)malePart(v=>maleGarment.limb(v,l,false,col,id),col,volume);else {volume.tube(l.r,l.k,thigh,col,2,17,1.1*(d?.width1??1),id,volume.axis(...l.spatial.slice(0,2)),true);volume.tube(l.k,l.f,shin,col,2,18,d?.width2??1,id,volume.axis(...l.spatial.slice(2,4)));}
        const dir=l.f.map((v,i)=>v-l.k[i]);const pointed=pose.point?.includes(l===s.nl?'n':'f')&&l.f[1]>=2.2;
        const flat=l.f[1]<2.2&&!pose.flat;let foot=pointed?dir:flat?[1,0,0]:[dir[1],-dir[0],dir[2]*.25];
        if(!pointed&&!flat&&foot[0]<0)foot=foot.map(x=>-x);const L=Math.hypot(...foot)||1;const toe=l.f.map((v,i)=>v+foot[i]*4.1/L);
        const cap=art&&(mask&1)?(choice?.shoe?art.get("shoe/neutral/"+choice.shoe):art.shoe(s,l.f,toe)):null;
        if(male)malePart(v=>maleGarment.shoe(v,l,pose,s,col,id),col,volume);else volume.tube(l.f,toe,boots,col,5,13,.93,id,null,false,cap);return {knee,foot:ankle};
      }
      if(male)malePart(v=>maleGarment.limb(v,l,false,col,l===s.nl?1:2),col);
      else if(d||l.spatial) connectedFabric(ras,thigh,shin,col,hip,knee,ankle,[2,17],[2,18],1.1*(d?.width1??1),d?.width2??1,true);
      else {fabric(ras,thigh,col,hip,knee,2,17,1.1);fabric(ras,shin,col,knee,ankle,2,18);}
      if(male){malePart(v=>maleGarment.shoe(v,l,pose,s,col,l===s.nl?1:2),col);return {knee,foot:ankle};}
      let angle=l.a+l.b+90;
      if(pose.point?.includes(l===s.nl?'n':'f'))angle-=90;
      if(l.f[1]<2.2&&!pose.flat)angle=90;
      const spatialPoint=l.spatial&&pose.point?.includes(l===s.nl?'n':'f')&&l.f[1]>=2.2;
      const vx=spatialPoint?ankle[0]-knee[0]:Math.sin(angle*D)*s.cy, vy=spatialPoint?ankle[1]-knee[1]:Math.cos(angle*D);
      // The shoelace plate is painted heel-to-toe. Its sole sits at the
      // original support height even when the contacting foot points toward us.
      const length=Math.hypot(vx,vy), dir=length>.25?[vx/length,vy/length]:[s.cy<0?-1:1,0];
      const toe=[ankle[0]+dir[0]*4.1,ankle[1]+dir[1]*4.1];
      const shoe=boots;
      fabric(ras,shoe,col,ankle,toe,5,13,.93,dir[0]>0);
      return {knee,foot:ankle};
    }
    function specialHandProp(a){
      if(male||!pose.specialProp)return;
      const kind=pose.specialProp,off=kind==="popbox";
      if(a!==(off?s.fa:s.na))return;
      const h=P(a.h),e=P(a.e),dx=h[0]-e[0],dy=h[1]-e[1],len=Math.hypot(dx,dy)||1;
      const anchor=[h[0]+dx/len*1.3,h[1]+dy/len*1.3],clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
      const pal={o:c32("#302632"),r:c32("#c53e41"),R:c32("#ef6751"),y:c32("#f4d34e"),Y:c32("#ffe88b"),w:c32("#fff8e9"),d:c32("#a9485f"),p:c32("#e7798c"),P:c32("#ffd0c1"),n:c32("#9c7f52"),N:c32("#d8c39a"),g:c32("#dcaa4f"),G:c32("#ffdf86"),b:c32("#a36a36"),s:c32("#96909c")};
      if(off){
        // Open carton, fingers painted afterwards. The far arm and box can
        // be occluded by the torso/near hand, including in mirrored views.
        const rows=["..oooooo..",".oYYYYYYo.","owwwwwwwyo","oRRrrrrryo","orwwowwryo","orwrrrwryo","oryyyyyyyo","oywwowwyyo","oyyyyyyyyo","oyyyyyyyyo","oooooooooo"];
        ras.sprite(rows,pal,anchor[0],anchor[1]-1,false,0,[2,7],clamp(Math.atan2(dx,-dy)/D-45,-27,27));
      }else if(kind==="cushion"){
        const inks=Object.fromEntries(Object.entries(CUSHION_ART.palette).map(([k,v])=>[k,c32(v)]));
        ras.sprite(CUSHION_ART.inflated,inks,...anchor,false,0,[8,7],clamp(Math.atan2(dy,dx)/D,-70,70));
      }else if(kind==="clicker"){
        ras.sprite([".ooo.","orsso","oswso","ossso","ossso",".ooo."],pal,...anchor,false,0,[2,4],clamp(Math.atan2(dx,-dy)/D-25,-35,35));
      }else if(kind==="net"){
        ras.sprite(["..onoo...",".oNNnNo..","onNnNNNo.","oNNnNnNNo","onNNNNnNo",".oNnNNNo.","..onNoo..","...oo...."],pal,...anchor,false,0,[2,4],clamp(Math.atan2(dy,dx)/D,-65,65));

      }
    }
    // A hand whose wrist is at floor height lies flat on it (palm down, fingers forward), exactly like a planted foot.
    // Authored hero hands, held props and grips keep their own art; poses can opt out with pose.noHandPlant.
    const handPlanted=a=>!pose.noHandPlant&&!pose.climbGrip&&!pose.bundle&&!pose.heroHands&&!pose.tromboneGrip&&a.h[1]<2.4;
    function dressedArm(a,farSide){
      const sh=P(a.r),el=P(a.e),hand=P(a.h),c=colors(+farSide);
      const d=a.deform,sleeve=material("sleeve",a.r,a.e,plates.sleeve),forearm=material("fore",a.e,a.h,plates.fore);
      if(volume&&(opt.volume===true||male)&&a.spatial){
        const id=a===s.na?3:4;if(male){malePart(v=>maleGarment.limb(v,a,true,c,id),c,volume);}else {volume.tube(a.r,a.e,sleeve,c,3,12,1.03*(d?.width1??1),id,volume.axis(...a.spatial.slice(0,2)));volume.tube(a.e,a.h,forearm,c,1,12,d?.width2??1,id,volume.axis(...a.spatial.slice(2,4)));}
        const handArt=heroHandArt(a)||(art&&(mask&2)?(choice?.hand?art.get("hand/"+choice.hand):art.hand(pose,s,a)):null);
        volume.sprite(handArt?.rows||(pose.climbGrip||pose.reach||pose.bundle||(pose.tromboneGrip?.release&&pose.tromboneGrip.weight>.6)?plates.palm:plates.fist),c,a.h,handArt?false:s.cy<0,rot,handArt?.pivot||[4,3],id);return hand;
      }
      if(male){malePart(v=>maleGarment.limb(v,a,true,c,a===s.na?3:4),c);}
      else if(d||a.spatial) connectedFabric(ras,plates.sleeve,forearm,c,sh,el,hand,[3,12],[1,12],1.03*(d?.width1??1),d?.width2??1,false);
      else {fabric(ras,sleeve,c,sh,el,3,12,1.03);fabric(ras,forearm,c,el,hand,1,12);}
      const open=pose.climbGrip||pose.reach||pose.bundle|| (pose.tromboneGrip?.release&&pose.tromboneGrip.weight>.6);
      const handArt=heroHandArt(a)||(art&&(mask&2)&&choice?.hand?art.get("hand/"+choice.hand):null);
      specialHandProp(a);
      if(handPlanted(a)){
        // Palm down on the floor, fingers forward, built from rig primitives the way a planted foot is (no plate art).
        const fx=s.cy<0?-1:1,heel=[hand[0]-fx*1.1,hand[1]],toe=[hand[0]+fx*3.3,hand[1]];
        ras.cap(heel,toe,1.55,c.k);ras.cap(heel,toe,1.0,c.S);ras.cap([heel[0]+fx*.4,heel[1]+.45],[toe[0]-fx*.5,toe[1]+.45],.45,c.s);ras.px(toe[0]+fx*.2,toe[1]-.1,c.S);
        return hand;
      }
      ras.sprite(handArt?.rows||(open?plates.palm:plates.fist),c,...hand,handArt?false:s.cy<0,rot,handArt?.pivot||[4,3]);
      return hand;
    }
    function drawCurl(root,side,farSide){
      const rest=tailRest(root,side,s,{sideOn,rotV},pose);
      const pts=opt.hair?.[side]||rest.pts;
      // Restore the OG tapered chain silhouette. No offset centreline, fixed
      // curl or textured rail can resist the live solver's bending motion.
      paintNativeLock(ras,pts,farSide,rest.dirx,U,art&&(mask&16)?(choice?.hair?art.get("hair/lock/"+choice.hair):art.hairMaterial(pts,farSide)):null);
      // Ribbons are composited once, at the visible root, after the head.
      // The lock itself contains no ribbon pixels.
    }
    function jacketAndSkirt(){
      const sh=P(s.sh), hip=P(s.hip), neck=P(s.neck), cloth=opt.cloth||{};
      const mirror=s.cy<0;
      const c=inks(U,0);
      if(male){
        const col=colors(0);
        malePart(v=>maleGarment.pelvis(v,s,col),col);
        if(volume){garment=acquireVolume(ras,s);const shape=maleGarment.torso(garment,s,pose,col);out.secondary={tie:maleGarment.necktie(garment,s,opt.tie,col,shape)};maleGarment.outline(garment,col.k,col.v);maleGarment.blit(garment,ras);}
        else malePart(v=>{const shape=maleGarment.torso(v,s,pose,col);out.secondary={tie:maleGarment.necktie(v,s,opt.tie,col,shape)};},col);
        return;
      }
      // The old pale sailor-collar flap is not part of the E varsity jacket.
      // Retain cloth simulation and express its flap as a short jacket-colored
      // fold at the sewn shoulder, not a detached light triangle.
      const backEdge=mirror?1:-1;
      const lift=Math.min(1.2,Math.abs(cloth.flap||0)*.28),drop=Math.min(1.0,Math.abs(cloth.flapDown||0)*.3);
      if(lift>.1||drop>.1){
        const root=[sh[0]+backEdge*2.4,sh[1]+1];
        ras.poly([root,[root[0]+backEdge*lift,root[1]+1.6+drop],
          [sh[0]+backEdge*1.8,sh[1]+3.1]],c.D);
      }
      if(spatialCloth){const g=spatialSkirt(ras,s,pose,opt.cloth,U,volume,foldState?art.fold(plates.profileSkirt,"fold/skirt/"+foldState):null);garment=g.mesh;out.secondary={skirt:g.geom,hair:opt.hair?.depth?{depth:opt.hair.depth,lengths:opt.hair.lengths}:null};}
      else {const geom=skirtGeometry(s,pose,opt.cloth,P);const original=skirtPlate(view,plates);paintContactSkirt(ras,foldState?art.fold(original,"fold/skirt/"+foldState):original,inks(U,3),geom,mirror);}
      // Draw the jacket above the pinned waist so extreme kick poses do not
      // put a pleat across the upper torso.
      const jacket=jacketPlate(view,plates);fabric(ras,foldState?art.fold(jacket,"fold/jacket/"+foldState):jacket,c,sh,hip,1,19,view==="profile"?1.02:view==="quarter"?1.08:1.18,mirror);
      // The loose waist now follows the attached skirt mesh. Do not overlay an
      // independent pointed triangle on the jacket: it had no garment depth.

    }

    // --- legs: thigh (skin), knee-high sock, loafer.  Far side uses the shade ramp.
    function legPaint(l, isFar) {
      if(native)return dressedLeg(l,isFar);
      const r = P(l.r), k = P(l.k), f = P(l.f);
      const skin = c32(isFar ? B.skinD : B.skin), sock = c32(isFar ? B.sockD : B.sock);
      const sockTop = [k[0] + (f[0] - k[0]) * 0.12, k[1] + (f[1] - k[1]) * 0.12];
      ras.cap(r, k, 2.9, ink); ras.cap(k, f, 2.6, ink);
      ras.cap(r, k, 1.9, skin); ras.cap(k, sockTop, 1.7, skin); ras.cap(sockTop, f, 1.65, sock);
      // shoe: points along the foot. Flat on the floor when planted.
      let dir = l.a + l.b + 90; if (pose.point && pose.point.includes(l === s.nl ? "n" : "f")) dir = l.a + l.b;
      if (l.f[1] < 2.2 && !pose.flat) dir = 90;
      const fx = Math.sin(dir * D) * s.cy, fy = Math.cos(dir * D);
      const heel = [f[0] - fx * 1.2, f[1] + fy * 1.2], toe = [f[0] + fx * 3.6, f[1] + fy * 3.6];
      ras.cap(heel, toe, 2.4, ink); ras.cap(heel, toe, 1.45, c32(isFar ? B.shoeD : B.shoe));
      ras.px(toe[0] - fx * 0.6, toe[1] - 1 + fy * 0.4, c32(isFar ? B.shoe : B.shoeL));
      if(native&&!isFar){
        const shin=[f[0]-sockTop[0],f[1]-sockTop[1]];
        const pt=t=>[sockTop[0]+shin[0]*t-.5,sockTop[1]+shin[1]*t];
        ras.line(pt(.24),pt(.65),c32("#fbf3e7"));
        ras.line([heel[0],heel[1]+.65],[toe[0],toe[1]+.65],c32(B.shoeL));
      }
      return { knee: k, foot: f };
    }
    // --- one-tick smear: the limb's swept arc from its previous key to this cel, as one solid shape.
    function smearPaint(limbKey, from, style) {
      // Spatial strikes already have a real connected silhouette and a traced
      // trajectory. Do not draw their obsolete sagittal-plane smear underneath.
      if(style?.spatialPath||style?.trombone)return;
      const isArm = limbKey[1] === "a", z = limbKey[0] === "n" ? 1 : -1;
      const cur = pose[limbKey];
      const chain = ab => isArm ? skeleton(Object.assign({}, pose, { [limbKey]: ab }))[limbKey] : skeleton(Object.assign({}, pose, { [limbKey]: ab }))[limbKey];
      // Optional authored ribbon: taper around the actual limb-tip sweep. Legacy two-value smears
      // stay pixel-identical; this is only used by explicitly approved new recipes.
      if (style?.kind === "ribbon") {
        const width = Math.max(1,Math.min(8,style.width ?? 4)), trail = Math.max(.2,Math.min(1,style.trail ?? 1)), curve = Math.max(-90,Math.min(90,style.curve ?? 0));
        const outer=[],inner=[],glint=[],root=P(s[limbKey].r);
        for(let i=0;i<=12;i++){
          const t=1-trail+trail*i/12,ab=[from[0]+(cur[0]-from[0])*t+Math.sin(Math.PI*t)*curve,from[1]+(cur[1]-from[1])*t],c=chain(ab),tip=P(isArm?c.h:c.f);
          const dx=tip[0]-root[0],dy=tip[1]-root[1],len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
          const taper=Math.max(.1,Math.sin(Math.PI*(.08+.86*i/12))),th=width*taper;
          // Bold cels extend the tapered sweep beyond the real limb tip as deliberate
          // drawn exaggeration. It is a single authored silhouette, never a particle trail.
          const ext=style.bold?.95:.24, inside=style.bold?1.12:1;
          outer.push([tip[0]+ux*th*ext,tip[1]+uy*th*ext]);inner.push([tip[0]-ux*th*inside,tip[1]-uy*th*inside]);glint.push([tip[0]+ux*th*(style.bold?.58:-.12),tip[1]+uy*th*(style.bold?.58:-.12)]);
        }
        const fill=c32(style.palette==='cloth'?(isArm?U.topL:B.sock):'#f8e8be'),edge=c32(style.palette==='cloth'?(isArm?U.topD:B.sockD):'#936a48');
        ras.inkPoly(outer.concat(inner.reverse()),fill,edge);
        const fx=art&&(mask&128)?art.get("fx/"+(choice?.fx||(style.palette==="cloth"?"cloth-sweep":isArm?"hand-sweep":"shoe-sweep"))):null;
        for(let i=1;i<glint.length;i++){const row=fx?.rows[Math.floor(i*fx.rows.length/glint.length)];const pigment=row?.replace(/\./g,"")[0];ras.line(glint[i-1],glint[i],pigment?inks(U,0)[pigment]||c32("#fff9e8"):c32("#fff9e8"));}
        if(style.bold)for(let i=2;i<glint.length-1;i++){const a=glint[i-1],b=glint[i];ras.line([a[0]-.4,a[1]+1],[b[0]-.4,b[1]+1],c32(isArm?B.skin:'#f5f3e4'));}
        return;
      }
      const tips = [], mids = [];
      for (let i = 0; i <= 6; i++) { const t = i / 6, ab = [from[0] + (cur[0] - from[0]) * t, from[1] + (cur[1] - from[1]) * t], c = chain(ab); tips.push(P(isArm ? c.h : c.f)); mids.push(P(isArm ? c.e : c.k)); }
      const root = P(isArm ? s[limbKey].r : s[limbKey].r);
      const shape = [root].concat(mids.slice(0, 2), tips, mids.slice(-1));
      ras.inkPoly(hull(shape), c32(isArm ? U.top : B.sock), ink);
      // a lighter streak along the leading edge, and a darker trailing band near the root
      for (let i = 1; i < tips.length - 1; i++) ras.line(tips[i], tips[i + 1], c32(isArm ? U.topL : "#ffffff"));
      ras.line(mids[0], mids[2], c32(isArm ? U.topD : B.sockD));
    }
    // --- arms: sleeve to the wrist, then a small hand.
    function armPaint(a, isFar) {
      if(native)return dressedArm(a,isFar);
      const r = P(a.r), e = P(a.e), h = P(a.h);
      const sleeve = c32(isFar ? U.topD : U.top), skin = c32(isFar ? B.skinD : B.skin);
      const cuff = [e[0] + (h[0] - e[0]) * 0.78, e[1] + (h[1] - e[1]) * 0.78];
      ras.cap(r, e, 2.75, ink); ras.cap(e, h, 2.5, ink); ras.disc(h, 2.6, ink);
      ras.cap(r, e, 1.75, sleeve); ras.cap(e, cuff, 1.55, sleeve);
      if (!isFar) { const o = [0, -0.9]; ras.line([r[0] + o[0], r[1] + o[1]], [e[0] + o[0], e[1] + o[1]], c32(U.topL)); }
      ras.px(cuff[0], cuff[1], c32(isFar ? U.collarD : U.collar));
      specialHandProp(a);
      ras.disc(h, 1.6, skin);
      if (!isFar) ras.px(h[0] - 0.5, h[1] - 1, c32(B.skin));
      return h;
    }
    // --- hair tails: capsule chains with a light strand and a shaded underside.
    function tailPaint(root, isFar, side) {
      if(opt.char==="newgirl")return;
      if(male)return;
      if(native){if(!spatialHair)return drawCurl(root,side,isFar);return;}
      const rest=tailRest(root,side,s,{sideOn,rotV},pose), dirx=rest.dirx;
      const pts=(opt.hair && opt.hair[side])||rest.pts, rad=TAIL_RAD;
      for (let i = 1; i < pts.length; i++) ras.cap(pts[i - 1], pts[i], rad[i] + 1, ink);
      const fill = c32(isFar ? B.hairD : B.hair), light = c32(B.hairL), shade = c32(B.hairD);
      for (let i = 1; i < pts.length; i++) ras.cap(pts[i - 1], pts[i], rad[i], fill);
      if (!isFar) {
        // one shaded strand on the inner edge, one highlight strand near the root
        for (let i = 2; i < pts.length - 2; i++) ras.cap([pts[i][0] - dirx * 1.4, pts[i][1]], [pts[i + 1][0] - dirx * 1.2, pts[i + 1][1]], 0.5, shade);
        ras.line([pts[1][0] + dirx * 1, pts[1][1] + 1], [pts[3][0] + dirx * 1.2, pts[3][1]], light);
      }
      // ribbon tie at the root: two small loops and a knot
      const bow = c32(U.bow), bowD = c32(U.bowD);
      const r0 = [root[0], root[1] + 1];
      if (ras.density===2) {
        const loops=["rR...","rrRrr",".rRrR","..R.r"];
        ras.sprite(loops,{r:bowD,R:isFar?bowD:bow},r0[0],r0[1],side<0,0,[2,2]);
        return;
      }
      ras.cap([r0[0] - 2, r0[1] - 1], [r0[0] + 2, r0[1] + 1], 1.9, ink);
      ras.px(r0[0] - 1.5, r0[1] - 1, isFar ? bowD : bow); ras.px(r0[0] + 1.5, r0[1] + 1, isFar ? bowD : bow); ras.px(r0[0] - 1.5, r0[1], bowD); ras.px(r0[0], r0[1], bowD);
    }

    const layout=headLayout(pose,s,P,native);
    const {sideOn, headKind, flipHead, rot, hx, hy, rotV, tailRoot}=layout;
    const view=nativeView(s);
    const heroViews=["front","quarter-right","profile-right","rear-quarter-right","rear","rear-quarter-left","profile-left","quarter-left"];
    const heroView=heroViews[((Math.round((90-(pose.yaw||0))/45)%8)+8)%8];
    const heroHandArt=a=>{const spec=pose.heroHands?.[a===s.na?"na":"fa"];if(!spec||!art||!(mask&2))return null;const [gesture,base]=spec.split("/");const index=heroViews.indexOf(base);const v=heroViews[((Math.max(0,index)+Math.round(((pose.heroBaseYaw??90)-(pose.yaw||0))/45))%8+8)%8];return art.get("hand/"+gesture+"/"+v);};
    const faces=A.plates[view];
    const originalGrid=native?(faces[(pose.face||"side").replace(/^front_/,"")]||faces.side):layout.grid;
    const headArt=art&&(mask&8)&&(pose.heroHead||choice?.head)?art.get(pose.heroHead?pose.heroHead.split("/").slice(0,2).join("/")+"/"+heroView:choice.head):null;
    const newGirl=opt.char==="newgirl";
    const emap={side:"neutral",focus:"determined",smirk:"smile",hurt:"hurt",blink:"blink",ko:"ko",angry:"grit"};
    const e=opt.newExpression||emap[(pose.face||"side").replace(/^front_/,"")]||"neutral";
    const newArt=newGirl?FT.NewGirlArt.assets[heroView+"/"+e+"/"+(opt.newPitch||"level")]:null;
    const helmet=male&&FT.WoodHelmetArt?.assets[heroView];
    const grid=helmet?helmet.rows:newArt?newArt.rows:male?FT.MaleArt.heads[view]:art&&(mask&8)?headArt?.rows||art.face(pose,s,view,originalGrid):originalGrid;
    const pivot=native?(helmet?.pivot||newArt?.pivot||headArt?.pivot||[16,31]):layout.pivot;
    const headColors=helmet?Object.fromEntries(Object.entries(FT.WoodHelmetArt.palette).map(([k,v])=>[k,c32(v)])):newGirl?Object.fromEntries(Object.entries(FT.NewGirlArt.palette).map(([k,v])=>[k,c32(v)])):male?colors(0):native?inks(U,2):Object.fromEntries(Object.entries(A.COLORS).map(([k,v])=>[k,c32(v)]));

    const sm = pose.smear || (male ? pose.woodSmear : null);
    const smNear = sm && ((sm[0][0] === "n") === front);
    if (back) {
      if(newGirl&&s.sy>=0)paintGirlHair(ras,opt.hair,headColors);
      tailPaint(tailRoot(-1), sideOn || s.sy < 0, -1); if (!sideOn && s.sy > 0) tailPaint(tailRoot(1), false, 1);
      if (sm && !smNear) smearPaint(sm[0], sm[1], sm[2]);
      if(spatialCloth){
        // Closed fitted hip panel joins the two shorts legs; it shares the pelvis frame and depth buffer.
        const a=[s.hip[0]+s.up[0]*1.0,s.hip[1]+s.up[1]*1.0,0],b=[s.hip[0]-s.up[0]*1.6,s.hip[1]-s.up[1]*1.6,0];
        if(volume)volume.tube(a,b,plates.shortsWaist,inks(U,0),0,7,1.15,6);
        else fabric(ras,plates.shortsWaist,inks(U,0),P(a),P(b),0,7,1.15);
      }
      out.joints.farFoot = legPaint(far.l, true).foot;
      if (!opt.skipFarArm) out.hands.far = armPaint(far.a, true);
      out.joints.nearFoot = legPaint(near.l, false).foot;
      if(spatialCloth&&sm&&smNear&&sm[0][1]==='l'){smearPaint(sm[0],sm[1],sm[2]);if(!volume||!near.l.spatial)legPaint(near.l,false);}
      if(native)jacketAndSkirt();
      else {
      // --- torso: projected box between waist and chest, hull-filled, with a shaded back strip.
      const box = (c, d, w) => { const o = []; for (const sd of [-1, 1]) for (const sz of [-1, 1]) o.push(P([c[0] + s.fwd[0] * d * sd, c[1] + s.fwd[1] * d * sd, sz * w])); return o; };
      const waist = [s.hip[0] + s.up[0] * 1.5, s.hip[1] + s.up[1] * 1.5, 0];
      const chest = [s.sh[0] - s.up[0] * 0.6, s.sh[1] - s.up[1] * 0.6, 0];
      const torso = hull(box(waist, 2.8, 3).concat(box(chest, 3.2, 3.7)));
      ras.inkPoly(torso, c32(U.top), ink);
      // back shading strip and sailor collar on the shoulders
      const backStrip = hull([P([chest[0] - s.fwd[0] * 3.2, chest[1] - s.fwd[1] * 3.2, 3.7]), P([chest[0] - s.fwd[0] * 1.8, chest[1] - s.fwd[1] * 1.8, 3.7]), P([waist[0] - s.fwd[0] * 1.6, waist[1] - s.fwd[1] * 1.6, 3]), P([waist[0] - s.fwd[0] * 2.8, waist[1] - s.fwd[1] * 2.8, 3])]);
      if(sideOn)ras.poly(backStrip,c32(U.topD));
      if(native) {
        const a=P(chest), b=P(waist), shadow=c32(U.topD), light=c32(U.topL);
        const x=s.cy>=0?1:-1;
        ras.poly([[a[0]+x,a[1]+2],[a[0]+2*x,a[1]+2.5],[b[0]+x,b[1]-.5],[b[0],b[1]-1.5]],shadow);
        ras.line([a[0]-x,a[1]+2],[a[0]-x-.5,a[1]+4],light);
      }
      const sc = P(chest), nk = P(s.neck), cloth=opt.cloth;
      if (sideOn) {
        const bx = -1 * (s.cy >= 0 ? 1 : -1);
        // Both neckline corners are sewn down. The outer lower edge can lift
        // away from the back, never cross through the chest.
        const flap=cloth?.flap||0, drop=cloth?.flapDown||0;
        const inner=[sc[0]+bx*(1.5+flap*.4),sc[1]+3.5+drop*.55];
        const outer=[sc[0]+bx*(4.8+flap),sc[1]+4.5+drop];
        ras.poly([[nk[0]+bx*4.6,nk[1]+.5],[nk[0]+bx*.5,nk[1]],inner,outer],c32(U.collar));
        if(cloth&&(flap||drop))ras.line([outer[0]-bx*.8,outer[1]-1],[inner[0]+bx*.5,inner[1]-1],c32(U.trim));
        else ras.line([sc[0]+bx*4,sc[1]+3.5],[sc[0]+bx*2,sc[1]+2.5],c32(U.trim));
        if(flap>=1.5)ras.line([nk[0]+bx*4,nk[1]+1.5],[outer[0]-bx*.7,outer[1]-1.2],c32(U.collarD));
        // neck ribbon at the front of the chest
        const fx = s.cy >= 0 ? 1 : -1;
        ras.px(sc[0] + fx * 2.2, sc[1] + 2, c32(U.tie)); ras.px(sc[0] + fx * 2.2, sc[1] + 3, c32(U.tie)); ras.px(sc[0] + fx * 1.2, sc[1] + 2, c32(U.tie));
      } else {
        const backView=s.sy<0, swing=backView?Math.max(-1.5,Math.min(1.5,cloth?.sway||0)):0;
        ras.poly([[nk[0]-3.5,nk[1]],[nk[0]+3.5,nk[1]],[sc[0]+swing,sc[1]+4.5+(backView?(cloth?.flapDown||0):0)]],c32(s.sy>0?U.collar:U.collarD));
        if (s.sy > 0) { ras.px(sc[0], sc[1] + 3, c32(U.tie)); ras.px(sc[0] - 1, sc[1] + 2, c32(U.tie)); ras.px(sc[0] + 1, sc[1] + 2, c32(U.tie)); }
      }
      // --- skirt: a cone from the waist to the hem, lifted locally by a raised thigh.
      const ring = (c, r, n) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; o.push([c[0] + Math.cos(t) * r, c[1], Math.sin(t) * r]); } return o; };
      const flare = pose.flare || 0;
      const wc = [s.hip[0] + s.up[0] * 1.2, s.hip[1] + s.up[1] * 1.2, 0];
      const hemDrop = 6, hemR = 6 + flare * 0.5;
      const lift = l => Math.max(0, Math.min(1, (Math.abs(l.a) - 25) / 55));
      const hem = ring([s.hip[0] - s.up[0] * hemDrop * 0.55 - s.fwd[0] * 0.2, s.hip[1] - hemDrop * Math.max(0.35, s.up[1]), 0], hemR, 12).map(v => {
        for (const l of [s.nl, s.fl]) { const k = lift(l); if (!k) continue; const dir = Math.sign(Math.sin(l.a * D)); if (Math.sign(v[0] - s.hip[0]) === dir || Math.abs(v[0] - s.hip[0]) < 1) { v[1] += k * 3.2; v[0] += dir * k * 1.4; } }
        return v;
      });
      const liveHem=cloth&&FT.UniformCloth?FT.UniformCloth.hem(hem,s,pose,cloth):hem;
      // Preserve the authored coverage envelope. No fabric can lift above it
      // or expose the waist even on high kicks, rolls or inversions.
      const skirtPts = hull(ring(wc, 3.3, 10).map(P).concat(hem.map(P),liveHem.map(P)));
      ras.inkPoly(skirtPts, c32(U.skirt), ink);
      // pleats on the visible side and a trim line near the hem
      for (let i = 0; i < liveHem.length; i += 2) { const v = liveHem[i]; if (depth(s, v) < -0.5) continue; const a = P([wc[0] + (v[0] - wc[0]) * 0.35, wc[1] + (v[1] - wc[1]) * 0.35, v[2] * 0.35]), b = P(v); ras.line([a[0], a[1] + 1], [b[0], b[1] - 2], c32(U.skirtD)); }
      // a lighter fold catching light on the upper front of the skirt
      const fr = P([wc[0] + s.fwd[0] * 2.4, wc[1] - 1.2, 1.5]); ras.px(fr[0], fr[1], c32(U.pleat)); ras.px(fr[0], fr[1] + 1, c32(U.pleat));
      // The head pivot is the chin, not the centre of the neck. With a leaned
      // torso the shoulder polygon can end a pixel or two before the chin.
      // Bridge only transparent pixels, preserving existing collar/head ink.
      // This runs for the studio and the live game, including rotated cels.
      const chin=[hx+.5,hy+.5], collar=P([s.sh[0]-s.up[0]*1.2,s.sh[1]-s.up[1]*1.2,0]);
      const neckGap=Array.from({length:5},(_,i)=>{const t=(i+1)/6;const x=Math.floor(collar[0]+(chin[0]-collar[0])*t),y=Math.floor(collar[1]+(chin[1]-collar[1])*t);return x>=0&&x<ras.w&&y>=0&&y<ras.h&&!ras.filled(x,y);}).some(Boolean);
      if(neckGap){
        const bridge = ras.bridge ||= new Ras(ras.w/ras.density,ras.h/ras.density,ras.density);
        bridge.clear();
        bridge.cap(collar,chin,1.65,ink);bridge.cap(collar,chin,.85,c32(B.skin));
        for(let i=0;i<bridge.u.length;i++)if(!ras.u[i]&&bridge.u[i])ras.u[i]=bridge.u[i];
      }
      }
      if(native){
        // Sew the head to the jacket with a continuous, visible neck, not a
        // transparent-pixel bridge. A dark horizontal rim at the bottom of
        // the head previously made the neck look like a detached skin patch.
        const collar=P([s.sh[0]-s.up[0]*.65,s.sh[1]-s.up[1]*.65,0]);
        const v=rotV([0,-1.4]), chin=[hx+v[0],hy+v[1]];
        // The lowered sprite overlaps the collar. Keep only a tiny bridge
        // when a deliberate head offset exposes a gap; never paint an extra
        // neck over the jacket in ordinary upright stances.
        const gap=Math.hypot(chin[0]-collar[0],chin[1]-collar[1]);
        if(male){
          const bridge=ras.bridge ||= new Ras(ras.w/ras.density,ras.h/ras.density,ras.density);
          const neck=P(s.neckJoint),c=colors(0),den=ras.density;bridge.cap(neck,chin,1.0,c.k);bridge.cap(neck,chin,.64,c.Y);
          const x0=Math.max(0,Math.floor((Math.min(neck[0],chin[0])-2)*den)),x1=Math.min(ras.w,Math.ceil((Math.max(neck[0],chin[0])+2)*den)),y0=Math.max(0,Math.floor((Math.min(neck[1],chin[1])-2)*den)),y1=Math.min(ras.h,Math.ceil((Math.max(neck[1],chin[1])+2)*den));
          for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=y*ras.w+x;if(!ras.u[i]&&bridge.u[i])ras.u[i]=bridge.u[i];bridge.u[i]=0;}
        }else if(layout.seat===0 || (gap>1.2 && (chin[0]-collar[0])*s.up[0]*s.cy-(chin[1]-collar[1])*s.up[1]>0)){
        ras.cap(collar,chin,1.45+.4*(1-layout.seat/2),c32(A.pigments.a));
        ras.cap(collar,chin,1.05+.2*(1-layout.seat/2),c32(A.pigments.s));
        // The front-facing half of the neck catches the same light as the jaw.
        const dx=chin[0]-collar[0],dy=chin[1]-collar[1],len=Math.hypot(dx,dy)||1;
        const side=flipHead?-1:1, off=[-dy/len*.42*side,dx/len*.42*side];
        ras.cap([collar[0]+off[0],collar[1]+off[1]],[chin[0]+off[0],chin[1]+off[1]],.61,c32(A.pigments.S));
        }
      }
      // When climbing the hands are on a plane behind the head. Paint the
      // near arm before the head rather than over the face/hair.
      if (pose.climbGrip && !opt.skipNearArm) out.hands.near=armPaint(near.a,false);
      // --- head (hand-drawn sprite), then the near tail on top
      if(native && (sideOn || s.sy<0))tailPaint(tailRoot(1),false,1);
      ras.sprite(grid, headColors, hx, hy, helmet||newGirl||headArt?false:flipHead, rot, pivot,headArt&&(pose.heroHead||choice?.head||"").startsWith("head-pitch/")?0:layout.pitch);
      if(newGirl&&s.sy<0)paintGirlHair(ras,opt.hair,headColors);
      if(native&&!male&&!newGirl){
        // In profile only the near bow is visible. In the other views each
        // visible tie belongs to its own physics root, never to the head plate.
        const ribbon=art&&(mask&16)?(choice?.ribbon?art.get("hair/ribbon/"+choice.ribbon):art.ribbon(view)):null;
        if(!sideOn)ras.sprite(ribbon?.rows||plates.ribbon,inks(U,4),...tailRoot(-1),tailRest(tailRoot(-1),-1,s,layout,pose).dirx>0,rot,[5,4],layout.pitch);
        ras.sprite(ribbon?.rows||plates.ribbon,inks(U,4),...tailRoot(1),tailRest(tailRoot(1),1,s,layout,pose).dirx>0,rot,[5,4],layout.pitch);
      }
      else if (sideOn || s.sy < 0) tailPaint(tailRoot(1), false, 1);
      if (!helmet && opt.hair && sideOn && !native) {
        // A swinging near lock may pass in front of the crown, but not obscure the readable face.
        const faceColors={}; for(const k of "SsEeQr mBDP".replace(/ /g,"")) faceColors[k]=headColors[k];
        ras.sprite(grid,faceColors,hx,hy,flipHead,rot,pivot);
      }
      // seat marker on the near sleeve (keeps player identification)
      out.headSocket=[hx,hy];
      out.head = native&&layout.pitch ? [hx+rotV([0,-8])[0],hy+rotV([0,-8])[1]] : [hx, hy - 8];
    }
    if (fore && sm && smNear && sm[0][1] === "a") smearPaint(sm[0], sm[1], sm[2]);
    if (back && !spatialCloth && sm && smNear && sm[0][1] === "l") { smearPaint(sm[0], sm[1], sm[2]); if(!volume||!near.l.spatial)legPaint(near.l, false); }
    if (fore && !opt.skipNearArm && !pose.climbGrip) {
      out.hands.near = armPaint(near.a, false);
      if (pose.watch&&!male&&!opt.watchSpin) {
        const e = P(near.a.e), h = P(near.a.h), w = [e[0] + (h[0] - e[0]) * 0.7, e[1] + (h[1] - e[1]) * 0.7];
        const wa=art&&(mask&64)?art.get("watch/"+(choice?.watch||(pose.cord?"rev":"idle"))):null;
        if(wa)ras.sprite(wa.rows,inks(U,0),...w,s.cy<0,rot,wa.pivot);
        else {ras.disc(w, 2.2, ink); ras.disc(w, 1.3, c32(B.watch)); ras.px(w[0], w[1], c32(B.watchD));}
        if (pose.cord && !pose.revCord) ras.line(w, P(far.a.h), c32(B.cord));
      }
      if (pose.bundle) {
        // folded gym net: a knotted rope bundle in the hand (or held up in both hands)
        const hn = P(near.a.h), hf = P(far.a.h), c = pose.bundle === "high" ? [(hn[0] + hf[0]) / 2, (hn[1] + hf[1]) / 2 - 1] : [hn[0] - 1, hn[1] - 1];
        const rope = c32("#d8c39a"), knot = c32("#9c7f52");
        ras.disc(c, 3.6, ink); ras.disc(c, 2.7, rope);
        for (const [dx, dy] of [[-1, -1], [1, 0], [0, 2], [-2, 1], [2, -2]]) ras.px(c[0] + dx, c[1] + dy, knot);
        ras.disc(hn, 1.6, c32(B.skin));
      }
      if (pose.ropes) {
        // entangling net ropes wrapped over arms and body
        const rope = c32("#cdb489"), shR = P(s.sh), hp = P(s.hip), nh = P(near.a.h), fk = P(far.l.k), nk = P(near.l.k);
        for (const [a, b] of [[[shR[0] - 6, shR[1] - 2], [hp[0] + 6, hp[1] + 3]], [[shR[0] + 6, shR[1]], [hp[0] - 6, hp[1] + 2]], [[nh[0] - 3, nh[1]], [fk[0] + 3, fk[1]]], [[nk[0] - 4, nk[1] - 2], [nk[0] + 4, nk[1] + 3]]]) { ras.line([a[0], a[1] + 1], [b[0], b[1] + 1], ink); ras.line(a, b, rope); }
      }
      if(art&&(mask&64)&&choice?.cuff){const ca=art.get("cuff/"+choice.cuff);if(ca){const h=P(near.a.h),e=P(near.a.e);ras.sprite(ca.rows,inks(U,0),e[0]+.8*(h[0]-e[0]),e[1]+.8*(h[1]-e[1]),s.cy<0,rot,ca.pivot);}}
      if (opt.seatCol) { const e = P(near.a.r), q = P(near.a.e); ras.px((e[0] + q[0]) / 2, (e[1] + q[1]) / 2, c32(opt.seatCol)); }
    }
    if (!out.hands.near) out.hands.near = P(near.a.h);
    if (!out.hands.far) out.hands.far = P(far.a.h);
    if(volume)out.volume=volume.composite(pose,layout,opt.cloth,opt.skipNearArm,opt.skipFarArm,garment,spatialHair?null:opt.hair,male);
    if(!male&&opt.watchSpin)paintSpinWatch(ras,s,P,opt.watchSpin,opt,volume,garment,out,near,far);
    if(!male&&pose.watch&&pose.cord&&pose.revCord&&layer==='all'){
      const a=opt.watchSpin?watchMount(s).socket:near.a.e.map((v,i)=>v+(near.a.h[i]-v)*.7),b=opt.watchSpin?s.fa.h:far.a.h;
      const proxy=garment||volume||acquireVolume(ras,s),A=P(a),B=P(b),den=ras.density;
      const dx=B[0]-A[0],dy=B[1]-A[1],n=Math.max(1,Math.ceil(Math.hypot(dx,dy)*den*2)),seen=new Set();
      const parts=[[s.hip,s.sh,4.1],[s.neckJoint,s.headJoint,5.5],[near.a.r,near.a.e,2.25],[near.a.e,near.a.h,2.1],[far.a.r,far.a.e,2.25],[far.a.e,far.a.h,2.1]];
      const views=parts.map(([u,v,r])=>[proxy.view(u),proxy.view(v),r]);let visible=0,occluded=0;
      for(let j=0;j<=n;j++){const t=j/n,x=Math.floor((A[0]+dx*t)*den),y=Math.floor((A[1]+dy*t)*den);if(x<0||x>=ras.w||y<0||y>=ras.h)continue;const i=y*ras.w+x;if(seen.has(i))continue;seen.add(i);
        const z=depth(s,a)+(depth(s,b)-depth(s,a))*t+1.25,X=(x+.5)/den,Y=(y+.5)/den;let front=-Infinity;
        if(ras.u[i]){for(const [u,v,r] of views)front=Math.max(front,proxy.proxyView(u,v,r,X,Y));if(volume?.u[i])front=Math.max(front,volume.z[i]);if(garment?.u[i])front=Math.max(front,garment.z[i]);}
        // Let the watch and fist retain their authored pixels at the endpoints.
        if((t<.12||t>.88)&&ras.u[i]||z<front){occluded++;continue;}
        ras.u[i]=c32(FT.CanaryArt.BODY.cord);visible++;
      }out.watchCord={visible,occluded,from:A,to:B};
    }
    if(spatialHair){out.secondary??={};out.secondary.hair??={depth:opt.hair.depth,lengths:opt.hair.lengths};out.secondary.hair.visibility=compositeSpatialHair(ras,s,layout,opt.hair,U,garment,volume,opt.skipNearArm,opt.skipFarArm,mask&16?art:null,choice);}
    if(!male&&pose.specialProp==='trombone'&&s.trombone&&FT.TromboneArt&&layer==='all'){
      const a=FT.TromboneArt.get(false),g=s.trombone,den=ras.density,O=P(g.origin),u=P(g.origin.map((v,i)=>v+g.u[i])),v=P(g.origin.map((v,i)=>v+g.v[i])),ux=u[0]-O[0],uy=u[1]-O[1],vx=v[0]-O[0],vy=v[1]-O[1],det=ux*vy-uy*vx;
      const z0=depth(s,g.origin),zu=depth(s,g.origin.map((v,i)=>v+g.u[i]))-z0,zv=depth(s,g.origin.map((v,i)=>v+g.v[i]))-z0;
      const limbs=[[s.hip,s.sh,4.4],[s.neckJoint,s.headJoint,5.4],[s.na.r,s.na.e,2.1],[s.na.e,s.na.h,1.9],[s.fa.r,s.fa.e,2.1],[s.fa.e,s.fa.h,1.9]];
      const views=limbs.map(([a,b,r])=>[P(a),P(b),depth(s,a),depth(s,b),r]),hands=[P(s.na.h),P(s.fa.h)],colors=a.colors.map(c32);
      let visible=0,hidden=0;
      if(Math.abs(det)>.001){const corners=[[a.x0,a.y0],[a.x0+a.w*a.step,a.y0],[a.x0,a.y0+a.h*a.step],[a.x0+a.w*a.step,a.y0+a.h*a.step]].map(([x,y])=>[O[0]+ux*x+vx*y,O[1]+uy*x+vy*y]);
        const loX=Math.max(0,Math.floor(Math.min(...corners.map(q=>q[0]))*den)),hiX=Math.min(ras.w-1,Math.ceil(Math.max(...corners.map(q=>q[0]))*den)),loY=Math.max(0,Math.floor(Math.min(...corners.map(q=>q[1]))*den)),hiY=Math.min(ras.h-1,Math.ceil(Math.max(...corners.map(q=>q[1]))*den));
        for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){const X=(x+.5)/den,Y=(y+.5)/den,dx=X-O[0],dy=Y-O[1],aX=(dx*vy-dy*vx)/det,aY=(dy*ux-dx*uy)/det,ix=Math.floor((aX-a.x0)/a.step),iy=Math.floor((aY-a.y0)/a.step);if(ix<0||ix>=a.w||iy<0||iy>=a.h)continue;const col=a.px[iy*a.w+ix];if(col<0)continue;const i=y*ras.w+x,z=z0+aX*zu+aY*zv;let front=-Infinity;
          if(ras.u[i]){for(const [p,q,pz,qz,r] of views){const dx=q[0]-p[0],dy=q[1]-p[1],L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((X-p[0])*dx+(Y-p[1])*dy)/L)):0,d=(X-p[0]-t*dx)**2+(Y-p[1]-t*dy)**2;if(d<r*r)front=Math.max(front,pz+(qz-pz)*t+Math.sqrt(r*r-d));}if(garment?.u[i])front=Math.max(front,garment.z[i]);if(volume?.u[i])front=Math.max(front,volume.z[i]);if(hands.some(h=>Math.hypot(X-h[0],Y-h[1])<1.8)||z<front){hidden++;continue;}}
          ras.u[i]=colors[col];visible++;
        }
      }out.trombone={origin:O,grips:g.contacts.map(P),hands,visible,hidden};
    }
    if(native && deform?.bodyY && deform.bodyY!==1) squashBody(ras,out,deform.bodyY);
    return { out, s:physical, visual:s, P };
  }

  // Visual deformation is downstream of IK and never mutates the physical rig.
  // scale1/2 are along the bones; turn1/2 are local parent/child rotations.
  const DEFORM_LIMBS=['na','fa','nl','fl'];
  const dClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function validDeform(d){
    if(!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).some(k=>!['bodyY','limbs'].includes(k)))return false;
    if(d.bodyY!==undefined&&(!Number.isFinite(d.bodyY)||d.bodyY<.85||d.bodyY>1.1))return false;
    if(d.limbs!==undefined&&(!d.limbs||typeof d.limbs!=='object'||Array.isArray(d.limbs)))return false;
    return Object.entries(d.limbs||{}).every(([j,c])=>DEFORM_LIMBS.includes(j)&&c&&typeof c==='object'&&!Array.isArray(c)&&Object.entries(c).every(([k,v])=>Number.isFinite(v)&&(['scale1','scale2'].includes(k)?v>=.78&&v<=1.55:['turn1','turn2'].includes(k)?Math.abs(v)<=24:k==='volume'?v>=0&&v<=1:['width1','width2'].includes(k)?v>=.75&&v<=1.25:false)));
  }
  function deformMix(a,b,u){
    if(!a&&!b)return undefined;const d={bodyY:1+((a?.bodyY??1)-1)*(1-u)+((b?.bodyY??1)-1)*u,limbs:{}};
    for(const j of DEFORM_LIMBS)if(a?.limbs?.[j]||b?.limbs?.[j]){const c={};for(const [k,n] of Object.entries({scale1:1,scale2:1,turn1:0,turn2:0,volume:.55,width1:1,width2:1}))c[k]=(a?.limbs?.[j]?.[k]??n)*(1-u)+(b?.limbs?.[j]?.[k]??n)*u;d.limbs[j]=c;}return d;
  }
  function visualSkeleton(s,d){
    if(!d?.limbs||!validDeform(d))return s;const v={...s};
    for(const j of DEFORM_LIMBS){const c=d.limbs[j];if(!c)continue;const l=s[j],arm=j.endsWith('a'),mid=arm?'e':'k',tip=arm?'h':'f';
      const a=c.scale1??1,b=c.scale2??1,t=c.turn1??0;
      // Keep elbows/knees within the ordinary bend envelope even under local rotation.
      const bend=c.turn2?dClamp(l.b+c.turn2,arm?0:-120,arm?155:0):l.b,t2=bend-l.b;
      if(a===1&&b===1&&t===0&&t2===0&&(c.width1??1)===1&&(c.width2??1)===1)continue;
      const rotate=(from,to,scale,angle)=>{const x=to[0]-from[0],y=to[1]-from[1],co=Math.cos(angle*D),sn=Math.sin(angle*D);return [(x*co-y*sn)*scale,(y*co+x*sn)*scale,(to[2]-from[2])*scale];};
      const add=(p,q)=>p.map((x,i)=>x+q[i]);const m=add(l.r,rotate(l.r,l[mid],a,t)),end=add(m,rotate(l[mid],l[tip],b,t+t2));
      const vol=c.volume??.55;v[j]={...l,[mid]:m,[tip]:end,a:l.a+t,b:bend,deform:{width1:a**(-vol)*(c.width1??1),width2:b**(-vol)*(c.width2??1)}};
    }return v;
  }
  // A shared cross-section at the elbow/knee: inverse-sampled texture strips
  // with matching seam vertices. Overlapping source texels cover cuffs and skin.
  // At sharp bends a bounded bevel is safer than an unbounded miter.
  function connectedFabric(ras,A,B,col,r,m,t,uvA,uvB,w1,w2,leg){
    const unit=(a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],len=Math.hypot(x,y)||1;return [x/len,y/len];};
    const u=unit(r,m),v=unit(m,t),n=[u[1],-u[0]],o=[v[1],-v[0]],sum=[n[0]+o[0],n[1]+o[1]],L=Math.hypot(...sum);
    const j=L>.35?sum.map(x=>x/L):n;
    const shared=Math.min(A[0].length*w1,B[0].length*w2)/4;
    const seam=j.map(x=>x*shared);
    // A small material-colored joint underlay is occluded by the original
    // indexed textures; prevents holes at tapered source edges.
    const radius=leg?1.55:1.7;
    ras.disc(m,radius,col.k);ras.disc(m,radius-.45,leg?col.S:col.T);
    function strip(rows,start,end,normal,other,first,last,width,atEnd){
      const dir=unit(start,end),len=Math.hypot(end[0]-start[0],end[1]-start[1]);if(len<.25)return;
      const hw=rows[0].length*width/4,step=len/(last-first),edges=[];
      for(let i=0;i<=rows.length;i++){
        const z=(i-first)/(last-first),base=[start[0]+dir[0]*(i-first)*step,start[1]+dir[1]*(i-first)*step];
        const near=atEnd?dClamp((z-.65)/.35,0,1):dClamp((.35-z)/.35,0,1);
        const side=[normal[0]*hw*(1-near)+other[0]*near,normal[1]*hw*(1-near)+other[1]*near];
        edges.push([base.map((x,k)=>(x-side[k])*2),base.map((x,k)=>(x+side[k])*2)]);
      }
      const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      if(edges.slice(0,-1).some(([a,b],i)=>{const [c,d]=edges[i+1];return cross(a,b,d)<=.001||cross(a,d,c)<=.001;})){fabric(ras,rows,col,start,end,first,last,width);return;}
      for(let i=0;i<rows.length;i++){const [a,b]=edges[i],[c,d]=edges[i+1],w=rows[i].length;triangle(ras,rows,col,a,b,d,[0,i],[w,i],[w,i+1]);triangle(ras,rows,col,a,d,c,[0,i],[w,i+1],[0,i+1]);}
    }
    // For a severe fold use overlapping ordinary texture plates plus joint
    // underlay rather than inverted quadrilaterals.
    if(L<.75){fabric(ras,A,col,r,m,...uvA,w1);fabric(ras,B,col,m,t,...uvB,w2);return;}
    strip(A,r,m,n,seam,...uvA,w1,true);strip(B,m,t,o,seam,...uvB,w2,false);
  }
  function squashBody(ras,out,scale){
    if(!Number.isFinite(scale)||scale<.85||scale>1.1)return;
    // Keep the whole shoe/support band fixed. Y-only squash avoids sliding
    // planted feet sideways; hair, face, clothing and arms share one warp.
    const pivot=(OY-3.5)*ras.density,src=ras.u.slice();
    for(let y=0;y<ras.h;y++){const sy=y>=pivot?y:Math.floor(pivot+(y+.5-pivot)/scale);for(let x=0;x<ras.w;x++)ras.u[y*ras.w+x]=sy>=0&&sy<ras.h?src[sy*ras.w+x]:0;}
    const map=p=>p&&[p[0],p[1]>=OY-3.5?p[1]:OY-3.5+(p[1]-(OY-3.5))*scale];
    for(const k of Object.keys(out.hands))out.hands[k]=map(out.hands[k]);for(const k of Object.keys(out.joints))out.joints[k]=map(out.joints[k]);out.head=map(out.head);if(out.spinWatch)for(const k of ["center","wrist","socket"])out.spinWatch[k]=map(out.spinWatch[k]);
  }
  // Fit a bounded visual chain against the measured active box. Do not force
  // exact coverage if the needed stretch exceeds the artistic safety budget.
  function fitDeformation(f,raw,boxes){
    const r=contactReach(f,raw,boxes)[0];if(!r||!['hand','foot'].includes(r.joint))return {deform:{limbs:{}},reason:'no supported distal reach gap',residual:null};
    const p=preparePose(raw),s=skeleton(p),P=projector(s,p),l=s[r.limb],arm=r.joint==='hand',key=arm?'h':'f';
    // Do not stretch a planted/support leg or any explicit world contact.
    if(p.climbGrip||raw.feet||raw.plant||raw.reach||(!arm&&p.ground!==false&&l.f[1]<3))return {deform:{limbs:{}},reason:'contact locked',residual:null};
    const axis=r.dir==='forward'?0:1,sign=Math.sign(r.target[axis]-r.anchor[axis])||1;
    const target=r.target.slice();target[axis]-=sign*(arm?2:3.6); // real fist or shoe covers this final distance
    const dist=q=>Math.hypot(q[0]-target[0],q[1]-target[1]);
    let best={cost:dist(r.anchor),residual:dist(r.anchor),deform:{limbs:{}}};
    const initial=best.residual;
    for(const a of [1,1.1,1.2,1.3,1.4,1.5,1.55])for(const b of [1,1.1,1.2,1.3,1.4,1.5,1.55])for(const t of [-18,-9,0,9,18])for(const z of [-12,0,12]){
      const d={limbs:{[r.limb]:{scale1:a,scale2:b,turn1:t,turn2:z,volume:.48}}},q=P(visualSkeleton(s,d)[r.limb][key]);
      const residual=dist(q),cost=residual+2.3*((a-1)**2+(b-1)**2)+.018*(Math.abs(t)+Math.abs(z));
      if(cost<best.cost)best={cost,residual,deform:d};
    }
    return {...best,initial,target,limb:r.limb,reason:best.residual>2?'bounded fit; residual remains':'within visual tolerance'};
  }
  // Only benchmark moves opt in; locomotion and all existing IK stay unchanged.
  // Fixed artist-tuned curves rather than a per-render optimizer.
  function runtimeDeform(f,p){
    if(f.carry||f.heldBy||f.banner>=0||f.chain?.some(x=>['throw','throwprop','throwally','throwbanner'].includes(x)))return null;
    const sf=f.sf||0;
    if(f.state==='land'&&(f.landSpeed||0)>10&&sf<4)return {bodyY:[.92,.88,.94,.985][sf]};
    if(f.state!=='attack'||!['5L','5H'].includes(f.move))return null;
    const m=FT.fighters.canary.moves[f.move],t=sf-m.s,j=f.move==='5L'?'na':'nl';
    const strength=t===-2?-.18:t===-1?.12:t===0?1:t===1?.7:t<m.a&&t>=2?.34:0;
    if(!strength||p.climbGrip||p.feet||p.plant||p.reach||p.ik)return null;
    if(j==='nl'&&p.ground!==false&&skeleton(preparePose(p))[j].f[1]<3)return null;
    const a=f.move==='5L'?.48:.36,b=f.move==='5L'?.55:.42;
    return {limbs:{[j]:{scale1:1+a*strength,scale2:1+b*strength,turn1:0,turn2:0,volume:.30}}};
  }

  // Contact reach is a separate, visual-only cel layer. World hitbox units
  // are converted to logical raster coordinates exactly once, including mirror
  // and the snapped sprite origin. No mutation of poses or collision boxes.
  const strikeProfiles = {
    '8L':['up','hand','arc'], '8M':['up','elbow','arc'], '8H':['up','hand','arc'],
    acM3:['up','hand','arc'],liftPalm:['up','hand','arc'],
    j8L:['up','foot','arc'],j8M:['up','foot','arc'],j8H:['up','foot','arc'],ajM3:['up','foot','arc'],flightKnee:['up','knee','arc'],
    j2L:['down','foot','line'],j2M:['down','foot','line'],j2H:['down','foot','arc'],ajH3:['down','foot','arc'],flightMeteor:['down','foot','arc'],
    '5M':['forward','elbow','line'],acL3:['forward','elbow','line'],ajM2:['forward','elbow','arc'],
    '6M':['forward','knee','line'],acM2:['forward','knee','line'],jL:['forward','knee','line'],
    '6H':['forward','shoulder','line'], '5H':['forward','foot','arc'],jH:['forward','foot','arc'],flightSpin:['forward','foot','arc'],
    '2M':['forward','foot','arc'],acH2:['forward','hand','arc'],ajH2:['forward','hand','arc']
  };
  function contactReach(f,raw,boxes){
    if(f.state!=='attack'||f.chain?.some(x=>['throw','throwally','throwbanner','throwprop'].includes(x)))return [];
    const m=FT.fighters[f.char||'canary']?.moves[f.move];if(!m)return [];
    const sf=f.sf??0;if(sf<m.s||sf>=m.s+m.a)return [];
    const live=(boxes||m.hit).filter(h=>h.f0<=sf&&h.f1>=sf);if(!live.length)return [];
    const authored=FT.CanaryAnim.celFor({...f,sf:m.s-1},{}).pose.smear;
    const limb=authored?.[0];if(!limb)return [];
    const [dir,joint,shape]=strikeProfiles[f.move]||['forward',limb.endsWith('a')?'hand':'foot','line'];
    const pose=preparePose(raw),s=skeleton(pose),P=projector(s,pose),l=s[limb];if(!l)return [];
    const anchor=P(joint==='shoulder'?l.r:joint==='elbow'?l.e:joint==='knee'?l.k:joint==='hand'?l.h:l.f);
    const facing=f.face||1,visual=pose.faceOverride||facing, x=f.x||0,y=f.y||0;
    const bx=Math.round(x/PX)*PX,by=Math.round(y/PX)*PX;
    // Left-facing canvas has its right edge one logical pixel beyond origin.
    const local=(wx,wy)=>[OX+(wx-bx-(visual<0?PX:0))*visual/PX,OY+(wy-by)/PX];
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    const ax=dir==='forward'?0:1,sign=dir==='up'?-1:dir==='down'?1:facing*visual;
    const widthBase=joint==='shoulder'?3.0:joint==='knee'||joint==='elbow'?2.3:joint==='foot'?2.0:1.65;
    const result=[];
    for(const h of live){
      const a=local(x+facing*h.x0,y+h.y0),b=local(x+facing*h.x1,y+h.y1),lo=a.map((v,i)=>Math.min(v,b[i])),hi=a.map((v,i)=>Math.max(v,b[i]));
      const edge=sign>0?hi[ax]:lo[ax],gap=(edge-anchor[ax])*sign;
      // Don't fill the box's entire width or pick a backwards corner. The
      // physical shoe/hand/joint already covers the first few logical pixels.
      const physical=joint==='foot'?4:joint==='shoulder'?3:2.5;
      if(gap<=physical+1.4)continue;
      const cross=1-ax,target=anchor.slice();target[ax]=edge-sign*.65;
      const pad=Math.min(2.0,(hi[cross]-lo[cross])*.22);
      target[cross]=clamp(anchor[cross],lo[cross]+pad,hi[cross]-pad);
      // A slight diagonal toward the center on upward/downward sweeping attacks
      // is more readable than a vertical line well outside the striking foot.
      if(shape==='arc')target[cross]=target[cross]*.83+(lo[cross]+hi[cross])*.085;
      const d=[target[0]-anchor[0],target[1]-anchor[1]],len=Math.hypot(...d);if(len<1)continue;
      const u=d.map(v=>v/len),n=[-u[1],u[0]];
      const chamber=authored[1],old=skeleton({...pose,[limb]:chamber})[limb];
      const oldTip=P(joint==='shoulder'?old.r:joint==='elbow'?old.e:joint==='knee'?old.k:joint==='hand'?old.h:old.f);
      const sweep=(anchor[0]-oldTip[0])*n[0]+(anchor[1]-oldTip[1])*n[1];
      const bend=shape==='arc'?Math.sign(sweep||1)*Math.min(3.6,len*.17):0;
      const phase=clamp((sf-h.f0)/Math.max(1,h.f1-h.f0),0,1);
      const width=Math.min(4.2,widthBase+(m.lvl-1)*.48+Math.min(.65,(gap-physical)*.035))*(1-.46*phase);
      result.push({limb,joint,dir,shape,anchor,target,lo,hi,width,bend,level:m.lvl,gap});
    }
    return result;
  }
  // ------------------------------------------------------------------ cel cache + blit
  const cels = new Map(), hairCels = new Map(), tieCels = new Map();
  const scratch = new Map(), uploads = new Map(), canvasContexts=new WeakMap();
  function celFor(pose, U, opt) {
    const density=opt.density || 1;
    const dynamic=opt.hair||opt.cloth||opt.tie;
    const cache=opt.char==="dummy"&&opt.tie?tieCels:dynamic?hairCels:cels;
    const limit=cache===tieCels?32:dynamic?64:240;
    const key = JSON.stringify([opt.char||"canary",opt.newExpression||null,opt.newPitch||null,density,!!opt.recycle,pose, U.top, opt.layer || "", opt.seatCol || "", opt.skipNearArm ? 1 : 0,opt.skipFarArm?1:0,opt.hair||null,opt.cloth||null,opt.char==="dummy"?opt.tie||null:null,opt.deform||null,!!opt.volume,!!opt.spatialCloth,!!opt.spatialHair,...(opt.watchSpin?[opt.watchSpin]:[]),...(opt.spriteArt?[opt.spriteArt,opt.artSelection||null]:[])]);
    let c = cache.get(key);
    if (c) return c;
    if (!scratch.has(density)) scratch.set(density,new Ras(W,H,density));
    const ras=scratch.get(density);
    ras.clear();
    const r = paint(ras, pose, U, opt);
    let cv = null;
    if (g.document) {
      // Canvas backing stores are expensive. Recycle only the evicted entry,
      // and stage uploads in one ImageData per density (putImageData copies).
      if(cache.size >= limit){
        const oldest=cache.keys().next().value, previous=cache.get(oldest);
        cache.delete(oldest);
        if(previous.recyclable)cv=previous.cv;
      }
      if(!cv)cv=g.document.createElement("canvas");
      if(cv.width!==ras.w)cv.width=ras.w;
      if(cv.height!==ras.h)cv.height=ras.h;
      let cx=canvasContexts.get(cv);if(!cx){cx=cv.getContext("2d");canvasContexts.set(cv,cx);}
      let upload=uploads.get(density);
      if(!upload){const img=cx.createImageData(ras.w,ras.h);upload={img,words:new Uint32Array(img.data.buffer)};uploads.set(density,upload);}
      upload.words.set(ras.u);cx.putImageData(upload.img,0,0);
    }
    c = { cv, out: r.out, u: g.document ? null : ras.u.slice(), recyclable: !!opt.recycle };
    if (cache.size >= limit) cache.delete(cache.keys().next().value);
    cache.set(key, c);
    return c;
  }
  // Cel pixels -> world coordinates for a fighter at (fx, fy) facing `face`.
  function toWorld(f, q) {
    const bx = Math.round(f.x / PX), by = Math.round(f.y / PX), face = f.face || 1;
    const lx = q[0] - OX, ly = q[1] - OY;
    return [(bx + lx * face + (face < 0 ? 0 : 0)) * PX, (by + ly) * PX];
  }
  function draw(ctx, f, o = {}) {
    const A = FT.Anim || FT.CanaryAnim;
    const hero=!o.reforgedPose&&!f.carry&&!(f.banner>=0)&&!f.heldBy?FT.TimePoses?.frame(f,o):null;
    const pose = o.reforgedPose || hero?.pose || A.pose(f, o);
    if(hero){
      const key=`${f.timePose.cast}:${hero.phase}:${hero.index}:${!!f.grounded}`;
      let still=o.anim?.timePoseStill;
      if(!still||still.key!==key){
        const fresh={...o,hairState:FT.HairPhysics?.create(),clothState:FT.UniformCloth?.create(),spatialCloth:true,spatialHair:true,hairFrozen:false,hairTime:0,hairDt:1/60};
        const actor={...f,face:1,vx:0,vy:0,frozen:false,hitstop:0};
        still={key,hair:hairFor(actor,pose,fresh),cloth:clothFor(actor,pose,fresh),phase:o.anim?.watchPhase??0,orbit:o.anim?.watchOrbit??0};
        if(o.anim)o.anim.timePoseStill=still;
      }
      o={...o,legacyArt:false,volume:true,spriteArt:(o.spriteArt||0)|10,spatialCloth:true,spatialHair:true,hairFrozen:true,hairOverride:still.hair,clothOverride:still.cloth,anim:{...o.anim,watchPhase:still.phase,watchOrbit:still.orbit}};
    }
    const deform=o.legacyArt||hero?null:(pose.deform||runtimeDeform(f,pose));
    // Presentation-only facing (e.g. a skid drawn toward the travel direction while the simulation
    // already faces the new input). Hitboxes and gameplay always use f.face.
    if (pose.faceOverride && pose.faceOverride !== f.face) f = Object.assign({}, f, { face: pose.faceOverride });
    const U = FT.CanaryArt.UNIFORMS[o.uniform ?? f.uniform ?? f.team ?? 0] || FT.CanaryArt.UNIFORMS[0];
    const seatCol = o.seat !== undefined && FT.Char ? FT.Char.SEAT_COLORS[o.seat % 8] : "";
    const male=f.char==="dummy";
    const newGirl=f.char==="janny"||o.newGirl===true;
    const hair=male?null:newGirl?girlHair(f,pose,o):o.hairOverride!==undefined?o.hairOverride:hairFor(f,pose,o);
    const cloth=male?null:o.clothOverride!==undefined?o.clothOverride:clothFor(f,pose,o);
    const tie=male?tieFor(f,pose,o):null;
    const paintPose=o.externalSmear&&pose.smear?{...pose,smear:undefined}:pose;
    const cel = celFor(paintPose, U, { char:newGirl?"newgirl":male?"dummy":"canary",newExpression:o.newExpression,newPitch:o.newPitch, density: o.legacyArt&&!male&&!newGirl ? 1 : 2, layer: o.layer, seatCol, skipNearArm: o.skipNearArm, hair, cloth, tie, deform, volume:o.volume===true, spatialCloth:o.spatialCloth===true, spatialHair:(o.spatialHair??o.spatialCloth)===true, spriteArt:o.spriteArt||0, artSelection:o.artSelection, watchSpin:newGirl||o.watchSpin===false?null:watchVisual(f,o), recycle: true });
    const bx = Math.round(f.x / PX), by = Math.round(f.y / PX), face = f.face || 1;
    if (cel.cv && ctx) {
      ctx.save(); if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha; ctx.imageSmoothingEnabled = false;
      if (face > 0) ctx.drawImage(cel.cv, (bx - OX) * PX, (by - OY) * PX, W * PX, H * PX);
      else { ctx.translate((bx + OX + 1) * PX, 0); ctx.scale(-1, 1); ctx.drawImage(cel.cv, 0, (by - OY) * PX, W * PX, H * PX); }
      ctx.restore();
    }
    const w = q => { const lx = q[0] + 0.5 - OX, ly = q[1] + 0.5 - OY; return [(bx + lx * face) * PX, (by + ly) * PX]; };
    const hand = w(cel.out.hands.near || [OX, OY - 30]);
    return { headSocket:cel.out.headSocket?w(cel.out.headSocket):null, sprite:cel.cv&&!o.layer?{cv:cel.cv,x:(face>0?bx-OX:bx+OX+1)*PX,y:(by-OY)*PX,w:W*PX,h:H*PX,face}:null, hero:hero?{index:hero.index,phase:hero.phase}:null, hand, farHand: w(cel.out.hands.far || [OX, OY - 30]), head: w(cel.out.head || [OX, OY - 40]), pose, secondary:cel.out.secondary||null, spinWatch:cel.out.spinWatch?{...cel.out.spinWatch,center:w(cel.out.spinWatch.center),socket:w(cel.out.spinWatch.socket)}:null };
  }
  // Reproduce the authored smear's limb-tip sweep, in actual world coordinates.
  // This is metadata only: no changes to the character pixels or the attack pose.
  function attackTrace(f, raw) {
    if(!raw?.smear)return null;
    const pose=preparePose(raw), [limb,from,style={}]=pose.smear||raw.smear;
    if(!['na','fa','nl','fl'].includes(limb)||!Array.isArray(from))return null;
    const s=skeleton(pose), P=projector(s,pose), cur=pose[limb], arm=limb[1]==='a';
    if(style.trombone&&raw.tromboneGrip){
      const end=FT.fighters.canary.specials.trombone.s-1,points=[];
      for(let i=0;i<=12;i++){const p=preparePose(FT.CanaryAnim.celFor({...f,state:'toss',sf:end-2+2*i/12},{}).pose),k=skeleton(p);points.push(toWorld(f,projector(k,p)(k.na.h)));}
      return {limb:'na',points};
    }
    if(Array.isArray(style.spatialPath)&&style.spatialPath.length===13)return {limb,points:style.spatialPath.map(q=>toWorld({...f,face:pose.faceOverride||f.face},[OX+q[0],OY+q[1]]))};
    const trail=Math.max(.2,Math.min(1,style.trail??1)),curve=Math.max(-90,Math.min(90,style.curve??0));
    const points=[];
    for(let i=0;i<=12;i++){
      const t=1-trail+trail*i/12;
      const ab=[from[0]+(cur[0]-from[0])*t+Math.sin(Math.PI*t)*curve,from[1]+(cur[1]-from[1])*t];
      const c=skeleton({...pose,[limb]:ab})[limb], tip=P(arm?c.h:c.f);
      points.push(toWorld({...f,face:pose.faceOverride||f.face},tip));
    }
    return {limb,points};
  }
  function attackTip(f,raw,limb,joint){
    if(!raw||!Array.isArray(raw[limb]))return null;
    const pose=preparePose(raw),s=skeleton(pose),P=projector(s,pose),l=s[limb];
    if(!l)return null;
    return toWorld({...f,face:pose.faceOverride||f.face},P(l[joint]||(limb[1]==='a'?l.h:l.f)));
  }
  FT.drawFighter = draw;
  FT.CharReforged = { MaleTie,tieFor,maleTorsoShape:maleGarment.torsoShape,LimbVolume, contactReach, validDeform, deformMix, visualSkeleton, fitDeformation, runtimeDeform, draw, attackTrace, attackTip, paint, skeleton, ikArm, ikLeg, solveFeet, solveReach, preparePose, Ras, BONE, W, H, OX, OY, PX, celFor, c32, girlHair, hairFor, clothFor, headLayout, nativeView, jacketPlate, skirtPlate, skirtGeometry, paintNativeLock, clearCache: () => { cels.clear(); hairCels.clear(); tieCels.clear(); } };
})(globalThis);
