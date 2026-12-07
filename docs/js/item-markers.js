/* Per-viewport navigation badges. Presentation only: no simulation/network mutations.
   A target provider supplies stable keys, world coordinates and an icon identifier.
   New items can reuse collect/layout/draw without creating new HUD machinery. */
(function(g){
  'use strict';
  const FT=g.FT, {clamp}=FT.util;
  const equipmentIcons={springboard:{color:'#79c5ec'},scooter:{color:'#e99a83'}};
  // Use the same pixel sprite as the world prop, centered inside the existing compass badge.
  function equipmentIcon(ctx,t){
    const spr=FT.PixCampus?.propSprite({id:0,kind:t.icon});if(!spr)return;
    const w=spr.cv.width,h=spr.cv.height,k=Math.min(31/w,22/h);
    ctx.imageSmoothingEnabled=false;ctx.drawImage(spr.cv,-w*k/2,-h*k/2,w*k,h*k);
  }
  const icons={
    springboard:equipmentIcon,scooter:equipmentIcon,
    sticky(ctx,t){FT.Janny.icon(ctx,t,0,0,24);},
    cushion(ctx,t){const a=FT.CushionArt;if(!a)return;for(let y=0;y<a.inflated.length;y++)for(let x=0;x<a.inflated[y].length;x++){const ink=a.palette[a.inflated[y][x]];if(ink){ctx.fillStyle=ink;ctx.fillRect(x-8,y-7,1,1);}}},
    trombone(ctx){FT.Char.drawTrombone(ctx,1,-2,-.24,false,.39);},
    flag(ctx,t){
      const col=t.team?'#e2772d':'#4f7fd0';
      ctx.strokeStyle='#24222d';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-9,-11);ctx.lineTo(-9,12);ctx.stroke();
      ctx.strokeStyle='#ede5d1';ctx.lineWidth=1.6;ctx.stroke();
      ctx.beginPath();ctx.moveTo(-8,-10);ctx.lineTo(11,-8);ctx.lineTo(8,3);ctx.lineTo(-8,1);ctx.closePath();ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#24222d';ctx.lineWidth=1.4;ctx.stroke();
      ctx.fillStyle='#fff9ea';ctx.font='900 10px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t.team?'S':'N',1,-4);
    }
  };
  function point(w,p){
    const carrier=p.carrier&&w.fighter(p.carrier);
    const c=carrier&&carrier.room!==-99?carrier:null;
    // Same interpolated carrier offset as the renderer. Flag positions are public.
    const x=c&&Number.isFinite(p.cdx)?c.x+p.cdx:p.x;
    const y=c&&Number.isFinite(p.cdy)?c.y+p.cdy:p.y;
    return {x,y:y-(p.h||0)/2};
  }
  function collect(w,me){
    if(!me||me.state==='dead'||me.state==='ko')return [];
    const targets=[];
    // f.tromb is the enduring owner association, unlike p.owner (last attacker).
    // It is also available in guest snapshots. Never scan other players' instruments.
    const p=me.tromb&&w.prop(me.tromb);
    if(p&&p.kind==='trombone'&&!p.dead&&(!p.instrumentOwner||p.instrumentOwner===me.id)&&p.carrier!==me.id)
      targets.push({key:`trombone:${p.id}`,icon:'trombone',color:'#e8b54a',...point(w,p)});
    // kitOwner is the persistent deployer; owner may change when someone strikes the prop.
    for(const gear of w.props||[]){
      const spec=equipmentIcons[gear.kind];
      if(!spec||gear.dead||gear.variant==="recovery"||gear.kitOwner!==me.id||gear.carrier===me.id)continue;
      targets.push({key:`${gear.kind}:${gear.id}`,icon:gear.kind,color:spec.color,...point(w,gear)});
    }
    for(const c of w.cushions||[])if(c.owner===me.id&&!c.spent){const f=c.carrier&&w.fighter(c.carrier);targets.push({key:`cushion:${c.id}`,icon:'cushion',color:'#ef9bae',x:f&&f.room!==-99?f.x+f.face*22:c.x,y:f&&f.room!==-99?f.y-43:c.y});}
    // Every attached twin gets its own colored compass. Recall removes both markers.
    for(const t of FT.Janny?.tracks(w,me)||[])targets.push({...t,key:`sticky:${t.id}`,icon:'sticky',color:FT.Janny.colors[t.slot]});
    if(w.opt.mode==='rivalry')for(const b of w.banners){
      if(!['carried','thrown','dropped'].includes(b.state))continue;
      targets.push({key:`flag:${b.team}`,icon:'flag',team:b.team,color:b.team?'#ffb15c':'#a9cdf5',...point(w,b)});
    }
    return targets.filter(t=>Number.isFinite(t.x)&&Number.isFinite(t.y));
  }
  function layout(targets,view,scale,W,H,opt={}){
    if(!view||!(scale>0)||!Number.isFinite(view.x)||!Number.isFinite(view.y)||W<70||H<70)return [];
    const r=clamp(Math.min(W,H)/28,12,18), m=r+11, gap=2*(r+10)+3;
    // Reserve the existing HUD bands, including the narrow split-screen scoreboard/feed.
    const top=Math.min(H*.43,Math.max(m,opt.top||m));
    const bottom=Math.max(top, H-Math.min(H*.35,Math.max(m,opt.bottom||m)));
    const l=m,rt=W-m,cx=W/2,cy=(top+bottom)/2;
    const placed=[];
    const fits=(x,y)=>x>=l-.01&&x<=rt+.01&&y>=top-.01&&y<=bottom+.01;
    const clear=(x,y)=>placed.every(a=>Math.hypot(a.x-x,a.y-y)>=gap-.01);
    const order=FT.Embodied?.priority||(()=>0);
    for(const t of [...targets].sort((a,b)=>order(a)-order(b))){   // flags first, so crowded markers displace the less urgent ones
      if(!icons[t.icon])continue;
      const tx=(t.x-view.x)*scale,ty=(t.y-view.y)*scale;
      if(!Number.isFinite(tx)||!Number.isFinite(ty))continue;
      const dx=tx-cx,dy=ty-cy;
      const onscreen=tx>=0&&tx<=W&&ty>=0&&ty<=H;
      // In view: sit above the item. Out of view: intersect the ray with the safe inset.
      let x=tx,y=ty-r-18;
      if(!onscreen){
        const k=Math.min(dx>0?(rt-cx)/dx:dx<0?(l-cx)/dx:Infinity,dy>0?(bottom-cy)/dy:dy<0?(top-cy)/dy:Infinity);
        x=cx+dx*k;y=cy+dy*k;
      }
      x=clamp(x,l,rt);y=clamp(y,top,bottom);
      if(!clear(x,y)){
        const candidates=[];
        for(let i=1;i<=3;i++)for(const [a,b] of [[0,i],[0,-i],[i,0],[-i,0],[i,i],[-i,i],[i,-i],[-i,-i]]){
          const nx=clamp(x+a*gap,l,rt),ny=clamp(y+b*gap,top,bottom);
          if(fits(nx,ny)&&clear(nx,ny))candidates.push([nx,ny]);
        }
        candidates.sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y));
        if(candidates.length)[x,y]=candidates[0];
      }
      // If clamping lands directly on the item, move the badge away to keep the arrow meaningful.
      if(Math.hypot(tx-x,ty-y)<r+10){
        for(const [nx,ny] of [[x,y-gap],[x,y+gap],[x-gap,y],[x+gap,y]])if(fits(nx,ny)&&clear(nx,ny)){x=nx;y=ny;break;}
      }
      placed.push({...t,x,y,tx,ty,r,angle:Math.atan2(ty-y,tx-x),onscreen});
    }
    return placed;
  }
  function badge(ctx,t){
    const r=t.r;
    ctx.save();ctx.translate(t.x,t.y);
    // Separate rotating compass needle from the upright, recognizable item image.
    ctx.save();ctx.rotate(t.angle);ctx.beginPath();ctx.moveTo(r-3,-7);ctx.lineTo(r+10,0);ctx.lineTo(r-3,7);ctx.closePath();ctx.fillStyle=t.color;ctx.strokeStyle='#23202a';ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.stroke();ctx.fill();ctx.restore();
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle='#f6f1e7';ctx.fill();ctx.strokeStyle='#23202a';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle=t.color;ctx.lineWidth=2;ctx.stroke();
    ctx.save();ctx.scale(r/18,r/18);icons[t.icon](ctx,t);ctx.restore();ctx.restore();
  }
  // Embodied tracker: a local field of dots that bends toward the real object (direction by alignment and tension, distance by
  // bounded concentration, movement by a short wake, identity by symbol, team by colour AND shape, urgency by restrained rhythm).
  function field(ctx,t,tick){
    const E=FT.Embodied,m=E.trackerMotion(t,tick),dist=Math.hypot(t.tx-t.x,t.ty-t.y),r=t.r,urgent=t.icon==='flag';
    const nx=-Math.sin(t.angle),ny=Math.cos(t.angle),side=m.vx*nx+m.vy*ny;
    const dots=E.fieldDots(dist,tick,Math.max(-6,Math.min(6,side*4)),urgent);
    ctx.save();ctx.translate(t.x,t.y);
    ctx.fillStyle=t.color;
    for(const d of dots){const x=Math.cos(t.angle)*(r+7+d.d)+nx*d.off,y=Math.sin(t.angle)*(r+7+d.d)+ny*d.off;ctx.globalAlpha=Math.max(0,d.a);ctx.beginPath();ctx.arc(x,y,Math.max(.5,d.r),0,Math.PI*2);ctx.fill();}
    const sp=Math.hypot(m.vx,m.vy);
    if(sp>.6&&!E.reduced()){const ux=-m.vx/sp,uy=-m.vy/sp;for(let i=1;i<=4;i++){ctx.globalAlpha=.4-i*.08;ctx.beginPath();ctx.arc(ux*Math.min(16,sp*5)*i/4*1.4,uy*Math.min(16,sp*5)*i/4*1.4,Math.max(.6,2.2-i*.4),0,Math.PI*2);ctx.fill();}}
    ctx.globalAlpha=1;
    // disc (Owls / neutral) or rotated square (Wildcats): team is carried by shape as well as colour
    const sq=t.team===1&&t.icon==='flag';
    ctx.fillStyle='rgba(29,26,34,.86)';ctx.strokeStyle=t.color;ctx.lineWidth=2.2;ctx.beginPath();
    if(sq){ctx.save();ctx.rotate(Math.PI/4);ctx.rect(-r*.82,-r*.82,r*1.64,r*1.64);ctx.restore();}else ctx.arc(0,0,r,0,Math.PI*2);
    ctx.fill();ctx.stroke();
    ctx.save();ctx.scale(r/20,r/20);icons[t.icon](ctx,t);ctx.restore();ctx.restore();
  }
  function draw(ctx,w,me,view,scale,W,H,opt){const targets=collect(w,me).filter(t=>t.icon!=="sticky"||me.stickyHeld>=FT.Janny.hold||((t.x-view.x)*scale<0||(t.x-view.x)*scale>W||(t.y-view.y)*scale<0||(t.y-view.y)*scale>H));const items=layout(targets,view,scale,W,H,opt);const em=FT.Embodied?.active()&&FT.Embodied.mode()!=='classic';for(const t of items)em?field(ctx,t,w.tick):badge(ctx,t);return items;}
  function drawMap(ctx,w,me,X,Y){
    const placed=[];for(const t of collect(w,me)){
      if(t.icon==='flag')continue; // public flags already have their own map icons
      const tx=X(t.x),ty=Y(t.y);let x=tx,y=ty-13;
      while(placed.some(q=>Math.hypot(q.x-x,q.y-y)<22))x+=23;
      ctx.save();ctx.strokeStyle=t.color;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke();ctx.restore();
      const b={...t,x,y,r:10,angle:Math.atan2(ty-y,tx-x)};badge(ctx,b);placed.push(b);
    }return placed;
  }
  FT.ItemMarkers={collect,layout,draw,drawMap};
})(globalThis);
