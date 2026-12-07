/* Resonant Information — music-owned material, independent of simulation and audio routing. */
(function(g){
  'use strict';
  const FT=g.FT;
  const tracks={
    'noncannon-clair-de-lune':{title:'Clair de Lune (Chill-Hop)',artist:'FSM Team · < e s c p > · Claude Debussy',license:'CC BY 4.0',source:'https://www.free-stock-music.com/fsm-team-escp-debussy-clair-de-lune-chill-hop.html',changes:'Unmodified recording',material:'ribbon',color:'#c9b5f2'},
    'boogie-party':{title:'Boogie Party',artist:'Kevin MacLeod',license:'CC BY 4.0',source:'https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN2200002',changes:'Unmodified recording; loop crossfade and volume changes',material:'beads',color:'#f0d6a6'},
    'heavy-battle-1':{title:'Heavy Battle 1',artist:'MintoDog',license:'CC0 1.0',source:'https://opengameart.org/content/heavy-battle-1',changes:'Re-encoded MP3, −1.5 dB',material:'filament',color:'#ffb19b'}
  };
  const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const decoded=new Map(), profiles=new Map();
  function sample(id,t){
    const d=FT.MusicResonanceData?.[id];if(!d||!Number.isFinite(t))return null;
    let b=decoded.get(id);if(!b){try{b=Uint8Array.from(g.atob(d.data),c=>c.charCodeAt(0));if(b.length!==d.count*28)return null;decoded.set(id,b);}catch(_){return null;}}
    const f=clamp(t*d.hz,0,d.count-1),i=Math.floor(f),j=Math.min(i+1,d.count-1),u=f-i;
    const read=k=>mix(b[i*28+k],b[j*28+k],u);
    return {energy:read(0)/255,bass:read(1)/255,mid:read(2)/255,high:read(3)/255,wave:Array.from({length:24},(_,k)=>(read(k+4)-128)/127)};
  }
  // Normalize against each recording's own distribution; quiet songs should not
  // have to compete with a mastered battle theme. This is visual gain only.
  function profile(id){
    if(profiles.has(id))return profiles.get(id);
    if(!decoded.has(id))sample(id,0);
    const b=decoded.get(id);if(!b)return null;
    const bins=Array.from({length:5},()=>new Uint32Array(256));
    for(let i=0;i<b.length;i+=28){
      for(let k=0;k<4;k++)bins[k][b[i+k]]++;
      let e=0;for(let k=4;k<28;k++)e+=((b[i+k]-128)/127)**2;
      bins[4][Math.round(clamp(Math.sqrt(e/24))*255)]++;
    }
    const median=hist=>{let n=0;for(let i=0;i<256;i++){n+=hist[i];if(n>=b.length/56)return i/255;}return 1;};
    const p=bins.map(h=>Math.max(.075,median(h)));profiles.set(id,p);return p;
  }
  function visualSignal(id,s){
    const p=profile(id);if(!p||!s)return null;
    const shape=(v,ref)=>{const x=Math.max(0,v)/ref;return x/(.58+x);};
    const fade=clamp(s.energy/.045); // genuine silence stays silent
    const energy=shape(s.energy,p[0])*fade;
    const waveScale=Math.min(3.2,.48/p[4]);
    return {energy,bass:shape(s.bass,p[1])*fade,mid:shape(s.mid,p[2])*fade,high:shape(s.high,p[3])*fade,
      wave:s.wave.map(v=>Math.tanh(v*waveScale)*fade)};
  }
  function dominant(rows,current){
    const sums={};for(const r of rows)if(tracks[r.id]&&Number.isFinite(r.gain)&&r.gain>0)sums[r.id]=(sums[r.id]||0)+r.gain;
    let best=null;for(const id of Object.keys(sums))if(!best||sums[id]>sums[best])best=id;
    return current&&sums[current]&&sums[current]>=sums[best]*.8?current:best;
  }
  function combined(rows,id){
    let total=0,energy=0,bass=0,mid=0,high=0;const wave=Array(24).fill(0);
    for(const r of rows){if(r.id!==id)continue;const s=sample(id,r.time);if(!s)continue;const w=r.gain;total+=w;energy+=s.energy*w;bass+=s.bass*w;mid+=s.mid*w;high+=s.high*w;for(let k=0;k<24;k++)wave[k]+=s.wave[k]*w;}
    if(!total)return null;const weight=clamp(total/.15);return {energy:energy/total*weight,bass:bass/total*weight,mid:mid/total*weight,high:high/total*weight,wave:wave.map(x=>x/total*weight)};
  }
  function visualCombined(rows,id){
    let total=0;const out={energy:0,bass:0,mid:0,high:0,wave:Array(24).fill(0)};
    for(const r of rows){if(r.id!==id||!(r.gain>0))continue;const v=visualSignal(id,sample(id,r.time));if(!v)continue;
      total+=r.gain;for(const k of ['energy','bass','mid','high'])out[k]+=v[k]*r.gain;
      for(let k=0;k<24;k++)out.wave[k]+=v.wave[k]*r.gain;}
    if(!total)return null;
    // Keep quiet user volume readable, but fade smoothly at track transitions.
    const gain=clamp(total/.065);for(const k of ['energy','bass','mid','high'])out[k]*=gain/total;
    out.wave=out.wave.map(v=>v*gain/total);return out;
  }
  function geometry(w,h,open,motion,animated,phase){
    const x=w-23,y=h/2,span=Math.max(1,x-9),r=13.5;
    const e=animated?motion.energy:0,b=animated?motion.bass:0,m=animated?motion.mid:0,hi=animated?motion.high:0;
    const t=phase||0;
    const wave=u=>{const f=u*24,i=Math.floor(f)%24,j=(i+1)%24;return animated?mix(motion.wave[i],motion.wave[j],f-Math.floor(f)):0;};
    return Array.from({length:49},(_,k)=>{
      const u=k/48,a=u*Math.PI*2,raw=wave(u);
      // Spectrum-driven radial modes + signed recording waveform. At rest the
      // ring's contour remains open in the middle and continuous at the seam.
      const ripple= e*(2.0*Math.sin(a*2-t)+1.35*raw)+b*2.5*Math.cos(a*3+t*.75)+m*2*Math.sin(a*5-t*1.1)+hi*.9*Math.sin(a*9+t*1.5);
      const radius=r+clamp(ripple,-5.5,5.5);
      const rx=x+radius*Math.cos(a),ry=y+radius*Math.sin(a);
      const envelope=Math.sin(Math.PI*u);
      const sy=y+envelope*(raw*(3+e*8)+b*5*Math.sin(a*2-t)+m*4*Math.sin(a*4+t*.8)+hi*2*Math.sin(a*8-t*1.3));
      return [mix(rx,x-span*(1-u),open),mix(ry,sy,open)];
    });
  }
  // One continuous centerline: a curved membrane uncoils from a complete
  // loop into a ribbon. A projected tube cross-section gives it real thickness.
  const materials={
    ribbon:{radius:18,soft:1.0,breath:1.25,body:[120,86,181],light:[231,204,255],core:[176,116,245]},
    beads:{radius:17,soft:.75,breath:.85,body:[153,106,47],light:[255,237,183],core:[236,175,82]},
    filament:{radius:17.5,soft:1.18,breath:.9,body:[100,67,117],light:[255,200,178],core:[255,119,101],cool:[104,163,255]}
  };
  function membraneGeometry(w,h,open,m,active,phase,clock,size,preset,touch){
    const k=size||1,p=preset||materials.ribbon,o=clamp(open),t=phase||0;
    const e=active?m.energy:0,b=active?m.bass:0,mid=active?m.mid:0,hi=active?m.high:0;
    const breath=active?Math.sin((clock||0)*1.7)*p.breath:0;
    const r=(p.radius+breath+e*2.8)*k, angle=2*Math.PI*(1-o),
      length=mix(2*Math.PI*r,Math.max(20,w-23*k),o*o),curvature=angle/length;
    const nodes=[];
    for(let i=0;i<=64;i++){
      const u=i/64,a=2*Math.PI*u,arc=(1-u)*length,theta=angle*(1-u);
      // Tangent at the right end stays horizontal as the arc is unrolled.
      const x=curvature>1e-6?-Math.sin(theta)/curvature:-arc;
      const y=curvature>1e-6?-(1-Math.cos(theta))/curvature:0;
      const f=u*24,j=Math.floor(f)%24,raw=active?mix(m.wave[j],m.wave[(j+1)%24],f-Math.floor(f)):0;
      const ripple=k*p.soft*mix(1,2.8,o)*(raw*(1.5+e*2.9)+b*2.9*Math.cos(a*3+t*.75)+mid*2.1*Math.sin(a*5-t)+hi*.85*Math.cos(a*9+t));
      const pressure=active?Math.sin(a*2-t*.7)*b*.13:0;
      const env=mix(1,Math.sin(Math.PI*u),o);
      nodes.push({x:x*(1+pressure)+Math.sin(theta)*ripple*env,y:y+Math.cos(theta)*ripple*env,u,raw});
    }
    let minX=Math.min(...nodes.map(n=>n.x)),maxX=Math.max(...nodes.map(n=>n.x)),minY=Math.min(...nodes.map(n=>n.y)),maxY=Math.max(...nodes.map(n=>n.y));
    const sx=Math.min(1,(w-20*k)/Math.max(1,maxX-minX)),sy=Math.min(.83+o*.17,(h-19*k)/Math.max(1,maxY-minY));
    const squeeze=active?(b*.11*Math.sin(t*.63)+breath*.018):0;
    for(const n of nodes){
      n.x=w-10*k+(n.x-maxX)*sx; n.y=h/2+(n.y-(minY+maxY)/2)*sy*(1+squeeze);
      n.thickness=k*mix(3.65+e*.95+breath*.2,2.9+e*.7,o)*(1+.13*n.raw);
      if(active&&touch&&touch.strength>0){const dx=n.x-touch.x,dy=n.y-touch.y,d=Math.hypot(dx,dy),weight=Math.exp(-d*d/(2*(12*k)**2))*touch.strength;const push=4.8*k*weight;n.x+=dx/(d+2)*push;n.y+=dy/(d+2)*push;n.thickness*=1-.17*weight;}
      n.x=clamp(n.x,6*k,w-6*k);n.y=clamp(n.y,6*k,h-6*k);
    }
    if(o<1e-5)Object.assign(nodes[64],nodes[0],{u:1});
    return nodes;
  }
  const rgb=(a,b,t)=>a.map((v,i)=>Math.round(mix(v,b[i],t)));
  const css=(c,a=1)=>`rgba(${c.join(',')},${a})`;
  function paintMembrane(ctx,nodes,p,energy,phase,active,open){
    const closed=open<1e-5, N=nodes.length-1;
    const normals=nodes.map((n,i)=>{const a=nodes[i===0?(closed?N-1:0):i-1],b=nodes[i===N?(closed?1:N):i+1];const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1;return [-dy/l,dx/l];});
    // Continuous projected surface bands, not independent glowing outlines.
    // Cross-section normal drives light and dark sides, with a luminous core.
    const point=(i,q)=>{const n=nodes[i],v=normals[i];return [n.x+v[0]*n.thickness*q,n.y+v[1]*n.thickness*q];};
    const trace=(q)=>{for(let i=0;i<=N;i++){const [x,y]=point(i,q);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}};
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();trace(0);ctx.lineWidth=2*nodes[0].thickness+3;ctx.strokeStyle=css(p.core,.16);ctx.stroke();
    const bands=14;
    for(let j=0;j<bands;j++){
      const lo=-1+2*j/bands,hi=-1+2*(j+1)/bands,q=(lo+hi)/2,z=Math.sqrt(Math.max(0,1-q*q));
      ctx.beginPath();trace(lo);for(let i=N;i>=0;i--){const [x,y]=point(i,hi);ctx.lineTo(x,y);}ctx.closePath();
      const dark=rgb(p.body,[21,15,32],.53),base=rgb(dark,p.core,z*.76),lit=rgb(base,p.light,Math.exp(-(((q+.35)/.38)**2))*.65);
      const grad=ctx.createLinearGradient(0,0,Math.max(1,nodes[N].x),Math.max(1,Math.max(...nodes.map(n=>n.y))));
      grad.addColorStop(0,css(rgb(lit,p.body,.15)));grad.addColorStop(.54,css(lit));grad.addColorStop(1,css(rgb(lit,p.cool||p.light,.10+z*.17)));
      ctx.fillStyle=grad;ctx.fill();
    }
    // Localized light travels within the material, never outside the silhouette.
    if(active){for(let i=1;i<N;i++){
      const n=nodes[i],pulse=Math.max(0,Math.sin(n.u*13-(phase||0)*1.2))**4;
      if(pulse<.04)continue;
      const [x,y]=point(i,-.18);ctx.beginPath();ctx.arc(x,y,n.thickness*(.25+.16*energy),0,Math.PI*2);ctx.fillStyle=css(p.light,pulse*(.12+.21*energy));ctx.fill();
    }}
    // Wet membrane glints: thin, discontinuous, directional highlights.
    for(let i=1;i<=N;i++){const n=nodes[i],v=normals[i],shine=clamp(.40+v[0]*.30-v[1]*.45);if(shine<.25)continue;const a=point(i-1,-.58),b=point(i,-.58);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineWidth=.72;ctx.strokeStyle=css(p.light,.24+shine*.54);ctx.stroke();}
    if(!closed){for(const i of [0,N]){const n=nodes[i];ctx.beginPath();ctx.arc(n.x,n.y,n.thickness,0,Math.PI*2);const g=ctx.createRadialGradient(n.x-1,n.y-1,0,n.x,n.y,n.thickness);g.addColorStop(0,css(p.light,.9));g.addColorStop(.6,css(p.core));g.addColorStop(1,css(p.body));ctx.fillStyle=g;ctx.fill();}}
    ctx.restore();
  }
  function createState(){return {id:null,lastAudible:-Infinity,started:-Infinity,announcements:0};}
  function updateState(s,rows,now){
    const id=dominant(rows,s.id);
    if(id){if(id!==s.id||now-s.lastAudible>12000){s.id=id;s.started=now;s.announcements++;}s.lastAudible=now;}
    return !!id;
  }
  FT.MusicCredits={tracks,sample,combined,visualSignal,visualCombined,geometry,membraneGeometry,materials,dominant,createState,updateState,typographyState};
  if(!g.document?.getElementById)return;
  const doc=g.document,root=doc.getElementById('music-resonance');if(!root)return;
  const cv=root.querySelector('canvas'),ctx=cv.getContext('2d'),button=root.querySelector('button'),text=root.querySelector('.music-credit-text'),title=root.querySelector('.music-credit-title'),artist=root.querySelector('.music-credit-artist'),details=root.querySelector('.music-credit-details'),source=details.querySelector('a'),fields=Array.from(details.querySelectorAll('[data-credit]'));
  const state=createState(),motion={open:0,v:0,energy:0,bass:0,mid:0,high:0,wave:Array(24).fill(0)};
  let pinned=false,hover=false,hoverSince=0,previous=0,lastDraw=0,displayId=null;
  const touch={x:0,y:0,strength:0,target:0};
  const contact=e=>{const rect=cv.getBoundingClientRect();touch.x=e.clientX-rect.left;touch.y=e.clientY-rect.top;touch.target=1;};
  button.addEventListener('click',()=>{pinned=!pinned;button.setAttribute('aria-expanded',String(pinned));});
  button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;hoverSince=g.performance.now();contact(e);}});
  button.addEventListener('pointermove',contact);button.addEventListener('pointerdown',contact);
  button.addEventListener('pointerleave',()=>{hover=false;touch.target=0;});
  button.addEventListener('pointercancel',()=>{hover=false;touch.target=0;});
  button.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')touch.target=0;});
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&pinned){pinned=false;button.setAttribute('aria-expanded','false');e.stopPropagation();}});
  function draw(meta,open,reduced,full){
    const w=cv.clientWidth,h=cv.clientHeight,dpr=Math.min(2,g.devicePixelRatio||1);if(!w||!h)return;
    if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const active=full&&!reduced,preset=materials[meta.material]||materials.ribbon;
    const nodes=membraneGeometry(w,h,open,motion,active,motion.phase,motion.clock,motion.size,preset,touch);
    paintMembrane(ctx,nodes,preset,active?motion.energy:0,motion.phase,active,open);
  }
  // The membrane's opening, not raw beat amplitude, drives readable glyph spacing.
  // Once unfolded the glyph positions are fixed; music only affects surface light.
  function typographyState(open,reduced,energy){
    const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
    const reveal=reduced?open:smooth((open-.15)/.63);
    const credit=reduced?open:smooth((open-.29)/.62);
    const strain=reduced?0:Math.sin(Math.PI*reveal);
    return {reveal,credit,titleSpace:.085+.052*strain,artistSpace:.065+.025*strain,light:reduced?.25:.25+clamp(energy)*.5};
  }
  function applyTypography(meta,open,reduced,full){
    const preset=materials[meta.material]||materials.ribbon;
    const t=typographyState(open,reduced,full?motion.energy:0);
    root.style.setProperty('--music-track-rgb',preset.light.join(','));
    root.style.setProperty('--music-core-rgb',preset.core.join(','));
    root.style.setProperty('--music-title-space',t.titleSpace.toFixed(3)+'em');
    root.style.setProperty('--music-artist-space',t.artistSpace.toFixed(3)+'em');
    root.style.setProperty('--music-reveal',t.reveal.toFixed(3));
    root.style.setProperty('--music-credit-reveal',t.credit.toFixed(3));
    root.style.setProperty('--music-surface-light',t.light.toFixed(3));
    root.classList.toggle('music-reduced',reduced);
  }

  function frame(now){
    g.requestAnimationFrame(frame);
    if(doc.hidden)return;
    const game=FT.Game,setting=game?.settings?.musicCredits||'full';
    if(now-lastDraw<(game?.settings?.renderCap==='30'?33:32))return;lastDraw=now;
    const dt=clamp((now-(previous||now-33))/1000,.01,.06);previous=now;
    const rows=FT.Audio?.musicSnapshot?.()||[],audible=updateState(state,rows,now);
    const modal=doc.getElementById('ui')?.classList.contains('on');
    const split=(game?.locals?.length||0)>1;
    const visible=audible&&setting!=='off'&&!modal&&!game?.mapOpen&&!split;
    if(!visible){root.hidden=true;pinned=false;hover=false;touch.strength=touch.target=0;motion.open=motion.v=0;button.setAttribute('aria-expanded','false');return;}
    root.hidden=false;const meta=tracks[state.id];
    if(displayId!==state.id){displayId=state.id;root.dataset.material=meta.material||'ribbon';title.textContent=meta.title;artist.textContent=meta.artist;for(const field of fields)field.textContent=meta[field.dataset.credit]||'';source.href=meta.source;pinned=false;button.setAttribute('aria-expanded','false');motion.open=motion.v=0;button.setAttribute('aria-label','Music credits: '+meta.title+' by '+meta.artist);}
    // Match feed has priority over the top-right music ribbon. Practice panel starts at 70 HUD units.
    const rivalry=game?.world?.opt?.mode==='rivalry'&&!game?.hub;
    const scale=clamp(g.innerHeight/720,.75,1.6)*clamp(Number(game?.settings?.hudScale)||1,.8,1.4);
    const narrow=g.innerWidth/scale<880;
    const feed=Math.min(5,(game?.feed||[]).length);
    const practice=game?.practice&&!game?.world?.opt?.track&&!game?.hub;
    const feedBottom=feed?Math.ceil((rivalry&&narrow?122:14)*scale+feed*24*scale+4):12;
    const offset=practice&&(feed||70*scale<70)?Math.ceil(268*scale):game?.mode==='match'&&!game?.hub&&feed?feedBottom:rivalry&&narrow?Math.ceil(102*scale):12;
    root.style.setProperty('--music-top',offset+'px');
    const reduced=!!game?.settings?.reduceMotion||!!g.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    motion.size=clamp(scale*(narrow?.92:1),.8,1.23);
    root.style.setProperty('--music-size',motion.size.toFixed(3));
    motion.clock=now/1000;
    touch.strength=mix(touch.strength,touch.target,1-Math.exp(-dt*16));
    const open=pinned||(hover&&now-hoverSince>360)||now-state.started<6200;
    const target=open?1:0;
    if(reduced){motion.open=target;motion.v=0;}else{motion.v+=(target-motion.open)*dt*85;motion.v*=Math.exp(-dt*13);motion.open=clamp(motion.open+motion.v*dt);}
    const full=setting==='full',s=full&&!reduced?visualCombined(rows,state.id):null,alpha=1-Math.exp(-dt*15);
    const playhead=rows.find(r=>r.id===state.id)?.time;motion.phase=Number.isFinite(playhead)?playhead*3.5:0;
    for(const k of ['energy','bass','mid','high'])motion[k]=mix(motion[k],s?.[k]||0,alpha);
    for(let k=0;k<24;k++)motion.wave[k]=mix(motion.wave[k],s?.wave[k]||0,1-Math.exp(-dt*45));
    root.style.setProperty('--music-open',motion.open.toFixed(3));
    text.style.visibility=motion.open>.12?'visible':'hidden';details.hidden=!pinned;
    root.classList.toggle('music-minimal',!full);applyTypography(meta,motion.open,reduced,full);draw(meta,motion.open,reduced,full);
  }
  g.requestAnimationFrame(frame);
})(globalThis);
