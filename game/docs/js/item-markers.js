/* Per-viewport navigation badges. Presentation only: no simulation/network mutations.
   A target provider supplies stable keys, world coordinates and an icon identifier.
   New items can reuse collect/layout/draw without creating new HUD machinery. */
(function(g){
  'use strict';
  const FT=g.FT, {clamp}=FT.util;
  const icons={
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
    const c=p.carrier&&w.fighter(p.carrier);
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
    for(const t of targets){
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
  function draw(ctx,w,me,view,scale,W,H,opt){const items=layout(collect(w,me),view,scale,W,H,opt);for(const t of items)badge(ctx,t);return items;}
  FT.ItemMarkers={collect,layout,draw};
})(globalThis);
