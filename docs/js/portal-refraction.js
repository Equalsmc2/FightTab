/* Spatial Refraction: a local presentation transition, independent of simulation ticks.
   Compose the GL environment and 2D fighter in the same render callback before GL clears.
   Two bounded snapshots, a concentric optical mesh, no second live world. */
(function(g){
  'use strict';
  const FT=g.FT;
  const COLLAPSE=280,EXPAND=280,REDUCED=100,MAX_SIDE=1280,BANDS=12;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const ease=x=>x*x*(3-2*x);
  const sceneIds=new Set(['training','track','bots','online','gatewayBack','exit','host','join','mass','identity','feedback','settings','invite']);
  let state=null,layer=null,ctx=null;
  function begin(game,anchor,color,commit,valid){
    if(!g.document?.body||!game?.cv||state)return false;
    const reduced=!!(game.settings?.reduceMotion||g.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    state={game,anchor:{x:clamp(anchor?.x??.5,0,1),y:clamp(anchor?.y??.5,0,1)},color,commit,valid,reduced,approach:clamp((game.local?.()?.vx||0)/12,-1,1),phase:'capture',start:0,source:null,target:null};
    return true;
  }
  function canvas(w,h){const c=g.document.createElement('canvas');c.width=w;c.height=h;return c;}
  function snapshot(game){
    const cv=game.cv,k=Math.min(1,MAX_SIDE/Math.max(cv.width,cv.height)),w=Math.max(1,Math.round(cv.width*k)),h=Math.max(1,Math.round(cv.height*k));
    const out=canvas(w,h),c=out.getContext('2d',{alpha:false});c.fillStyle='#15131a';c.fillRect(0,0,w,h);
    const gl=FT.NonCannonGL;if(gl?.visible&&gl.canvas)c.drawImage(gl.canvas,0,0,w,h);
    c.drawImage(cv,0,0,w,h);return out;
  }
  function setup(src){if(!layer){layer=canvas(src.width,src.height);layer.id='portal-refraction';layer.setAttribute('aria-hidden','true');layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:30;pointer-events:auto;touch-action:none;';g.document.body.append(layer);ctx=layer.getContext('2d',{alpha:false});}if(layer.width!==src.width||layer.height!==src.height){layer.width=src.width;layer.height=src.height;}}
  function finish(arrived=false){if(!state)return;const {game,color,reduced}=state;state=null;FT.Audio?.portalEnvelope?.(0);layer?.remove();layer=ctx=null;FT.Input?.clear();if(game)game.acc=0;if(arrived&&!reduced){const f=game.local?.();if(f){if(game.hub?.noncannon)FT.NonCannon?.pulse?.(f.x,0,.65);else if(!game.hubOverlay)game.renderers?.[0]?.arrivalRipple?.(f.x,f.y,f.room,color);}}}
  // The aperture is a true circle in screen pixels, not a scaled rectangle.
  // Every nested disc uses a bounded source transform. Sampling gradually shifts
  // from the original anchor to the center so even edge portals have no holes.
  function aperture(w,h,anchor,a){const cx=anchor.x*w,cy=anchor.y*h,far=Math.hypot(Math.max(cx,w-cx),Math.max(cy,h-cy));return {cx,cy,r:far*(1-a)+Math.max(2,Math.min(w,h)*.004)*a};}
  function paint(src,a,anchor,color,reduced,approach=0){
    setup(src);const w=layer.width,h=layer.height,{cx,cy,r}=aperture(w,h,anchor,a);
    ctx.fillStyle='#100c19';ctx.fillRect(0,0,w,h);
    if(reduced){ctx.globalAlpha=1-a;ctx.drawImage(src,0,0,w,h);ctx.globalAlpha=1;return;}
    if(a<=.001){ctx.drawImage(src,0,0,w,h);return;}
    const blend=ease(clamp(a*1.7,0,1)),sx=clamp(cx+(w/2-cx)*blend+approach*w*.045*Math.sin(Math.PI*a),0,w),sy=cy+(h/2-cy)*blend;
    const scaleFor=(radius)=>Math.max(.004,Math.min(radius,cx)/Math.max(1,sx),Math.min(radius,w-cx)/Math.max(1,w-sx),Math.min(radius,cy)/Math.max(1,sy),Math.min(radius,h-cy)/Math.max(1,h-sy));
    ctx.imageSmoothingEnabled=true;
    // Outer circle remains perfectly circular as the optical mesh pulls inward.
    // The inner discs progressively compress the image, bending floor lines.
    const base=scaleFor(r),pinch=.42*Math.sin(Math.PI*a)*.8+.14*a;
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();
    for(let i=BANDS;i>=1;i--){const q=i/BANDS,rad=r*q,scale=Math.max(scaleFor(rad),base*(1-pinch*(1-q)*(1-q)));ctx.save();ctx.beginPath();ctx.arc(cx,cy,rad+.6,0,Math.PI*2);ctx.clip();ctx.translate(cx,cy);ctx.scale(scale,scale);ctx.drawImage(src,-sx,-sy,w,h);ctx.restore();}
    // Dark translucent material edge, with a fine color-matched seam, not a flash.
    const edge=Math.min(16,r*.22)*Math.sin(Math.PI*a);if(edge>.3){const grad=ctx.createRadialGradient(cx,cy,Math.max(0,r-edge),cx,cy,r);grad.addColorStop(0,'rgba(16,12,25,0)');grad.addColorStop(.78,'rgba(16,12,25,.32)');grad.addColorStop(1,'rgba(16,12,25,.88)');ctx.fillStyle=grad;ctx.fillRect(cx-r,cy-r,r*2,r*2);}
    ctx.restore();ctx.save();ctx.globalAlpha=.20*Math.sin(Math.PI*a)+.22*a;ctx.strokeStyle=color||'#bca3e0';ctx.lineWidth=Math.min(2,r*.40);ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  function advance(now){
    const s=state;if(!s)return;
    try{
      if((s.phase==='capture'||s.phase==='collapse')&&!s.valid()){finish();return;}
      if(s.phase==='capture'){s.source=snapshot(s.game);s.start=now;s.phase='collapse';FT.Audio?.portalCue?.('in');}
      if(s.phase==='collapse'){
        const p=clamp((now-s.start)/(s.reduced?REDUCED:COLLAPSE),0,1);const a=ease(p);FT.Audio?.portalEnvelope?.(a);paint(s.source,a,s.anchor,s.color,s.reduced,s.approach);
        if(p===1){s.phase='destination';s.commit();s.source=null;}
        return;
      }
      if(s.phase==='destination'){s.target=snapshot(s.game);s.start=now;s.phase='expand';FT.Audio?.portalCue?.('out');}
      const p=clamp((now-s.start)/(s.reduced?REDUCED:EXPAND),0,1);const a=1-ease(p);FT.Audio?.portalEnvelope?.(a);paint(s.target,a,s.anchor,s.color,s.reduced,-s.approach*.5);
      if(s.game.hubOverlay&&layer)layer.style.opacity=String(1-ease(clamp((p-.72)/.28,0,1)));
      if(p===1)finish(true);
    }catch(e){console.warn('Portal refraction fallback',e);const commit=s.phase==='capture'||s.phase==='collapse';finish();if(commit&&s.valid())s.commit();}
  }
  FT.PortalRefraction={begin,advance,aperture,sceneIds,active:()=>!!state,phase:()=>state?.phase||'idle',holdingFrame:()=>state?.phase==='collapse'||state?.phase==='expand',timing:{collapse:COLLAPSE,expand:EXPAND,reduced:REDUCED}};
})(typeof window!=='undefined'?window:globalThis);
