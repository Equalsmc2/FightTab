/* Framebuffer-only supernatural presentation. No simulation writes, no pixel readback. */
(function(g){
'use strict';
const FT=g.FT, MAX=6, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
// Presentation-only combat hierarchy. The authoritative travel rate already
// eases in/out; smoothstep keeps the optical fade continuous. Passing traffic
// (.88) stays cinematic, committed precision travel (.38 or lower) is clear.
const combatClarity=f=>FT.ProjectionFX.combatClarity(f),combatOptics=f=>FT.ProjectionFX.combatOptics(f);
const lensTuning={
  exchange:{radius:1,strength:1,duration:1},
  resume:{radius:1,strength:1,duration:1}
};
const profiles=Object.freeze({spin:1,exchange:2,resume:3});
// Track elasticity on simulation ticks, including one-tick Q/E captures.
function elasticStep(old,f,tick){
  if(f.char!=='dummy'||f.frozen||['dead','ko','grabbed','carried','door','down'].includes(f.state)||(['hit','tumble'].includes(f.state)&&!f.woodAbsorbing))return null;
  const held=f.woodArt?.absorb||0,stored=!!f.woodStored,v=stored?f.woodCaptureVisual:null,actual=stored?Math.hypot(v?.vx||0,v?.vy||0):FT.ProjectionFX.visualSpeed(f),speed=Math.max(actual,held>.03?11+held*12+(f.woodArt?.force||0)*14:0);
  const incoming=held>.03&&Math.hypot(f.woodArt?.x||0,f.woodArt?.y||0)>.01?f.woodArt:null;
  const angle=Math.atan2(incoming?.y??v?.vy??f.vy??0,incoming?.x??v?.vx??f.vx??f.face??1),x=f.x,y=f.y-f.h*.52;
  if(!old||old.room!==f.room||tick<old.tick||tick-old.tick>12||Math.hypot(x-old.x,y-old.y)>Math.max(120,(tick-old.tick)*70))old=null;
  if(old?.tick===tick)return old;
  const dt=old?tick-old.tick:1,active=FT.ProjectionFX.aboveSprint(speed),prev=old?.speed||0;
  let release=Math.max(0,(old?.release||0)-dt/10),capture=0,wake=old?.wake;
  const storedAge=stored?(old?.stored?(old.storedAge||0)+dt:0):0;
  if(stored)capture=old?.stored?Math.min(1,(old.capture||0)+dt/4):.62;
  if(held>.03)capture=Math.max(capture,held*.94);
  else if(old?.stored&&active)release=1;
  if(wake&&tick-wake.tick>=9)wake=null;
  if(active&&!stored&&old&&FT.ProjectionFX.aboveSprint(prev)&&Math.cos(angle-old.angle)<(f.woodSteering?.998:.25)&&(!wake||tick-wake.tick>=5))wake={x:old.x,y:old.y,angle:old.angle,speed:prev,tick};
  const turn=old?Math.atan2(Math.sin(angle-old.angle),Math.cos(angle-old.angle)):0,bend=(old?.bend||0)*.72+(f.woodSteering?clamp(turn*3,-.65,.65):0)*.28;
  return {tick,room:f.room,x,y,angle,speed,stored,storedAge,capture,release,wake,bend};
}
function bubbleExtent(f){const c=clamp(f.capture||0),r=clamp(f.release||0),b=clamp(f.beat||0);return {back:(68+f.speed*4.4)*(1-.76*c)+r*48+b*18,front:(34+f.speed*.93)*(1-.43*c)+r*28+b*8,half:(36+f.speed*.39)*(1-.28*c)+r*5+b*3};}
function timingFragments(e,tier,angle,age,strength,rich){
  // Only called from a confirmed perfect-timing event. Deterministic bounded
  // world-space shards, refracting the scene, not a trailing particle emitter.
  const count=rich?[4,6,8,10][tier]:[3,4,5,6][tier],life=[.23,.32,.40,.49][tier],t=e.age;
  if(t<.023||t>=life)return [];
  const a=t-.023,k=1-t/life,ax=Math.cos(angle),ay=Math.sin(angle);
  return Array.from({length:count},(_,i)=>{const seed=i*2.399+(e.id||0)*.73,side=i%2?1:-1,lane=(Math.floor(i/2)+.45)/(count/2),cross=side*(12+lane*(35+tier*14)+a*(30+lane*80)),along=9+Math.sin(seed)*13+a*(42+30*tier+Math.cos(seed)*36);return {x:e.tx+ax*along-ay*cross,y:e.ty+ay*along+ax*cross,r:(9+tier*3+3*Math.abs(Math.sin(seed)))*(.7+.3*strength),rot:angle+seed+a*(i%2?5:-5),variant:i%4,life:k,max:1,alpha:strength};});
}
// World-space inputs, converted only at the render boundary. No HUD sampling.
function collect(world,view,room,anchors,events,settings={},clock=0,frozenViewer=false,projection=null){
  if(settings.supernatural===false)return null;
  const strength=settings.intense===false||settings.intense===0||settings.flashes===false||settings.flashes===0?0.42:1;
  const effects=[],fields=[],breaks=[],fragments=[],wakes=[], within=(x,y,r)=>x+r>=view.x&&x-r<=view.x+view.w&&y+r>=view.y&&y-r<=view.y+view.h;
  const add=(kind,x,y,r,a,angle,phase,priority,reveal=0)=>{if(a>.003&&within(x,y,r))effects.push({kind,x,y,r,a:clamp(a)*strength,angle,phase,priority,reveal});};
  for(const e of events){if(e.room!==room)continue;const age=clamp(e.age/e.duration),tail=(1-age)**2;
    if(e.t==='woodexchange'){
      const mag=Array.isArray(e.before)&&Array.isArray(e.after)?Math.hypot(e.after[0]-e.before[0],e.after[1]-e.before[1]):8;
      const force=clamp(mag/16,.25,1),v=e.mode?.startsWith('absorb')?e.before:e.after,angle=Math.atan2(v?.[1]||0,v?.[0]||1);
      const quiet=projection?.intro?0:combatOptics(world.fighters.find(f=>f.id===e.id));add(2,e.tx,e.ty,Math.min(128,56+mag*2.35)*lensTuning.exchange.radius,tail*(.42+.68*force)*quiet*quiet*lensTuning.exchange.strength,angle,age,2+force);
    }else if(e.t==='woodbeat'&&e.perfect&&!projection?.intro){
      const f=world.fighters.find(f=>f.id===e.id),v=e.after||[e.dir||1,0],angle=Math.atan2(v[1],v[0]);
      if(age<1&&f?.room===room&&!f.frozen&&within(e.tx,e.ty,650)){
        const tier=FT.ProjectionFX.barrierTier(e.barrier),power=strength*(.45+.55*combatOptics(f));
        breaks.push({tier,x:e.tx,y:e.ty,angle,age,elapsed:e.age,strength:power});
        fragments.push(...timingFragments(e,tier,angle,age,power,strength===1));
      }
    }else if(e.t==='resume'&&!e.roomStillStopped&&e.kind!=='full')add(3,e.x??view.x+view.w/2,e.y??view.y+view.h/2,Math.hypot(view.w,view.h)*lensTuning.resume.radius,tail*.8*lensTuning.resume.strength,0,age,3);
  }
  for(const f of world.fighters||[]){
    if(projection?.intro||f.room!==room||f.char!=='dummy'||f.frozen||!within(f.x,f.y-f.h*.52,500))continue;
    const history=projection?.elastic?.get(f.id)||elasticStep(null,f,world.tick??0),speed=history?.speed||0;if(!FT.ProjectionFX.aboveSprint(speed))continue;
    const angle=history.angle,quiet=combatOptics(f),level=FT.ProjectionFX.overdriveLevel(speed,10,56),base=FT.ProjectionFX.overdriveLevel(speed,10,24);
    const beat=events.filter(e=>e.t==='woodbeat'&&e.perfect&&e.id===f.id&&e.room===room).reduce((best,e)=>Math.max(best,(1-clamp(e.age/.12))**2),0);
    const power=(base*.62+level*.38)*strength*quiet*(history.stored?(1-history.capture*.45)*Math.max(f.woodArt?.absorb||0,1-history.storedAge/10):1);
    if(power>.015)fields.push({x:f.x,y:f.y-f.h*.52,angle,speed,level:power,spectral:FT.ProjectionFX.overdriveLevel(speed,12,40)*strength*quiet,beat:beat*strength*quiet,contact:projection?.contacts?.get(f.id)||0,id:f.id,capture:history.capture,release:history.release,bend:history.bend});
    const wake=history.wake;if(wake){const fade=clamp(1-((world.tick??0)-wake.tick)/9);if(fade>.03&&power>.015)wakes.push({...wake,level:power*fade*.42,spectral:fade*strength*.45,ghost:true,id:f.id});}
  }
  const stop=(world.stops||[]).find(s=>s.room===room&&s.t>0&&s.kind==='full');
  let time=null;if(stop){const f=world.fighters.find(f=>f.id===stop.owner),age=Math.max(0,(world.tick-stop.start)/60);time={x:f?.x??view.x+view.w/2,y:(f?.y??view.y+view.h/2)-40,age,amount:frozenViewer?1:smooth(age/.23),progress:frozenViewer&&!projection?.galleryEntry?1:FT.TemporalCue.entryProgress(age*60),strength,start:stop.start,world,room};}
  effects.sort((a,b)=>b.priority-a.priority);effects.length=Math.min(MAX,effects.length);
  fields.sort((a,b)=>(b.id===projection?.id)-(a.id===projection?.id)||b.level-a.level);fields.length=Math.min(2,fields.length);if(fields.length<2&&wakes.length)fields.push(wakes[0]);
  breaks.sort((a,b)=>b.tier-a.tier||a.age-b.age);breaks.length=Math.min(2,breaks.length);
  if(time||frozenViewer||projection?.intro){fields.length=0;breaks.length=0;fragments.length=0;}
  return effects.length||time||fields.length||breaks.length||fragments.length?{effects,time,fields,breaks,fragments:fragments.slice(0,20)}:null;
}
function event(e){if((e.t==='woodexchange'||e.t==='woodbeat')&&[e.x,e.y,e.tx,e.ty].every(Number.isFinite))return {...e,age:0,duration:e.t==='woodbeat'?(.24+.16*FT.ProjectionFX.barrierTier(e.barrier)):(e.barrier?.48:.20)*lensTuning.exchange.duration};if(e.t==='resume'&&!e.roomStillStopped&&e.kind!=='full')return {...e,age:0,duration:.42*lensTuning.resume.duration};return null;}
const vert=`attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}`;
const frag=`precision mediump float;
uniform sampler2D scene;uniform vec2 size;uniform vec4 lens[6];uniform vec4 data[6];uniform vec4 stop;uniform float stopStrength;uniform vec4 projection;
const float PI=3.14159265;
vec3 sampleScene(vec2 p){return texture2D(scene,clamp(p/size,vec2(.5)/size,vec2(1.)-vec2(.5)/size)).rgb;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y),q=p; vec2 split=vec2(0.);float gold=0.,teal=0.,seam=0.,crimson=0.,azure=0.;
 for(int i=0;i<6;i++){
  vec4 l=lens[i],d=data[i]; if(l.w<=0.||l.z<=0.)continue;
  vec2 v=p-l.xy;float r=length(v)/l.z;float fall=1.-smoothstep(.08,1.,r);float k=l.w*fall;float angle=atan(v.y,v.x);float phase=d.z;
  if(d.x<2.5){   // Signed axial compression and rebound; no rotational/time-style tint.
   vec2 axis=vec2(cos(d.y),sin(d.y)),normal=vec2(-axis.y,axis.x);float along=dot(v,axis),across=dot(v,normal);
   float band=exp(-pow(across/(l.z*.29),2.));float pulse=cos(phase*7.5);q+=axis*along*k*.52*band*pulse-normal*across*k*.21*band;
   split+=axis*k*band*4.;teal+=band*k*.18;seam+=pow(max(0.,sin(along/l.z*12.-phase*9.)),12.)*band*k*.22;
  }else if(d.x<3.5){
   float ring=exp(-pow((r-phase*.95)/.075,2.));q+=normalize(v+vec2(.001))*ring*l.w*8.;split+=vec2(ring*l.w*2.,0.);
  }else if(d.x<4.5){
   vec2 axis=vec2(cos(d.y),sin(d.y)),normal=vec2(-axis.y,axis.x);float along=dot(v,axis),across=dot(v,normal);
   float rear=smoothstep(-1.15,.12,-along/l.z),sheath=exp(-pow(across/(l.z*.16),2.));float rip=.5+.5*sin(along/l.z*18.-phase*8.5);
   q-=axis*rear*sheath*k*(9.+14.*d.w);q+=normal*(rip-.5)*rear*sheath*k*(10.+6.*d.w);
   split+=axis*rear*sheath*k*(10.+8.*d.w)+normal*(rip-.5)*k*2.7;
   azure+=sheath*max(0.,along/l.z)*k*.18;crimson+=rear*sheath*k*(.34+.22*d.w);seam+=pow(rear*sheath,1.4)*k*(.20+.14*d.w);
  }else{
   vec2 axis=vec2(cos(d.y),sin(d.y)),normal=vec2(-axis.y,axis.x);float along=dot(v,axis),across=dot(v,normal);
   float front=smoothstep(-.12,.82,along/l.z),slab=exp(-pow(across/(l.z*.12),2.));float core=exp(-pow(along/(l.z*.18),2.));
   float shard=step(.58,sin((across*9.+along*5.)/l.z+phase*26.)*.5+.5);float burst=(.65*front+.45*core)*slab;
   q+=axis*(6.+14.*d.w)*k*burst+normal*(shard-.5)*(10.+18.*d.w)*k*slab*front;
   split+=axis*(7.+11.*d.w)*k*burst+normal*(shard-.5)*(6.+10.*d.w)*k*slab*front;
   azure+=burst*k*(.42+.18*d.w);crimson+=slab*max(0.,-along/l.z)*k*.10;seam+=pow(burst,1.3)*k*(.42+.16*d.w);
  }
 }
 float t=stop.z; if(t>0.){vec2 v=p-stop.xy;float r=length(v)/length(size);float ring=exp(-pow((r-stop.w*3.2)/.065,2.));float onset=1.-smoothstep(.13,.46,stop.w);q+=normalize(v+vec2(.001))*ring*onset*stopStrength*12.;split+=normalize(v+vec2(.001))*ring*onset*stopStrength*3.;}
 if(projection.x>.001){vec2 axis=vec2(cos(projection.z),sin(projection.z)),normal=vec2(-axis.y,axis.x);vec2 v=p-size*.5;float span=dot(abs(axis),size*.5);float u=dot(v,axis)/max(span,1.);float edge=smoothstep(.08,1.,abs(u));float wav=sin(dot(v,normal)/max(size.y,1.)*12.+projection.w)*.7+sin(u*12.-projection.w*.8)*.3;
 q-=axis*dot(v,axis)*projection.x*.24; q+=normal*wav*edge*projection.x*20.;split+=axis*projection.y*edge*11.;
 azure+=projection.y*smoothstep(-.1,1.,u)*.52;crimson+=projection.y*smoothstep(-.1,1.,-u)*.52;}
 vec3 rgb=sampleScene(q);if(length(split)>.05){rgb.r=sampleScene(q+split).r;rgb.b=sampleScene(q-split).b;}
 // Still Hour: photographic negative in an ink-violet/ivory palette. Stable, no strobe.
 if(t>0.){float lum=dot(rgb,vec3(.299,.587,.114));vec3 neg=mix(vec3(.12,.095,.23),vec3(.83,.89,.95),1.-lum);neg+=vec3(.08,.035,.10)*(1.-rgb);rgb=mix(rgb,neg,t*.90);}
 rgb=mix(rgb,vec3(1.,.76,.27),clamp(gold,0.,.36));rgb=mix(rgb,vec3(.45,.96,.88),clamp(teal+seam*.45,0.,.38));rgb=mix(rgb,vec3(1.,.34,.42),clamp(crimson+seam*.36,0.,.76));rgb=mix(rgb,vec3(.36,.70,1.),clamp(azure+seam*.24,0.,.80));gl_FragColor=vec4(clamp(rgb,0.,1.),1.);
}`;
let gpu,failed=false, fallback,scratch,lastBackend="idle";
function init(){
  if(failed||!g.document)return null;if(gpu)return gpu;
  try{const cv=document.createElement('canvas'),gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL unavailable');
    const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
    const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);for(const [key,val] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,val);
    const u={};for(const name of ['size','lens[0]','data[0]','stop','stopStrength','scene','projection'])u[name]=gl.getUniformLocation(program,name);gl.uniform1i(u.scene,0);
    gpu={cv,gl,u,program,buf,tex};cv.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null;failed=true;});return gpu;
  }catch(e){console.warn("Supernatural WebGL unavailable:",e.message);failed=true;return null;}
}
// One reusable velocity-aligned tile pipeline. The immutable source is the
// environment before fighters/afterimages are painted, so silhouettes stay crisp.
let travelTile,travelWarp,travelEdge,travelSource;
function projectionOrigin(sp,view,w,h){return [Number.isFinite(sp.x)?(sp.x-view.x)*w/view.w:w*.5,Number.isFinite(sp.y)?(sp.y-view.y)*h/view.h:h*.5];}
function travelMap(u,extent,level){
  const t=clamp(Math.abs(u)/Math.max(1,extent)),envelope=Math.sin(Math.PI*t),k=clamp(level);
  return u*(1+(u<0?-.34:.29)*k*envelope*envelope);
}
function canvasSize(cv,w,h){if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;return cv.getContext('2d');}
function reset(c){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.filter='none';c.imageSmoothingEnabled=true;}
function tileSource(src,x,y,angle,back,front,half){
  const tw=Math.ceil(back+front),th=Math.ceil(half*2);travelTile??=document.createElement('canvas');if(travelTile.width<tw||travelTile.height<th){travelTile.width=Math.max(travelTile.width,tw);travelTile.height=Math.max(travelTile.height,th);}
  const c=travelTile.getContext('2d');reset(c);c.clearRect(0,0,tw,th);c.save();c.beginPath();c.rect(0,0,tw,th);c.clip();c.translate(back,half);c.rotate(-angle);c.drawImage(src,-x,-y);c.restore();return {tw,th,back,front,half};
}
function travelField(dst,src,f,view){
  const w=src.width,h=src.height,scale=w/view.w,[x,y]=projectionOrigin(f,view,w,h),k=clamp(f.level),angle=f.angle||0;
  const ex=bubbleExtent(f),back=Math.ceil(ex.back*scale),front=Math.ceil(ex.front*scale),half=Math.ceil(ex.half*scale);
  if(x+back+front<0||x-back-front>w||y-back-front-half>h||y+back+front+half<0)return;
  const {tw,th}=tileSource(src,x,y,angle,back,front,half);travelWarp??=document.createElement('canvas');const c=canvasSize(travelWarp,tw,th);reset(c);c.clearRect(0,0,tw,th);
  const counts=k>.55?[10,5]:[6,4],contact=clamp(f.contact||0),beat=clamp(f.beat||0);
  for(const [start,end,count,extent] of [[-back,0,counts[0],back],[0,front,counts[1],front]])for(let i=0;i<count;i++){
    const u0=start+(end-start)*i/count,u1=start+(end-start)*(i+1)/count,mid=(u0+u1)/2;
    const force=mid<0?k:Math.min(1,k+contact*.18+beat*.12);
    const a=travelMap(u0,extent,force),b=travelMap(u1,extent,force),cross=1;
    const bend=mid<0?(f.bend||0)*half*.65*(mid/back)**2:0,sy=bend;
    // Smooth monotone inverse map; slight overlap avoids sampling seams.
    const sx0=clamp(back+a,0,tw-1),sw=Math.max(.5,Math.min(tw-sx0,b-a+.8));
    const top=clamp(sy,0,th-1),sh=Math.min(th-top,th/cross);
    c.drawImage(travelTile,sx0,top,sw,Math.max(1,sh),back+u0,0,u1-u0+.65,th);
  }
  // Differential edge image: only displaced contrast is tinted; flat colors
  // remain flat. This is Canvas edge separation, not a full-screen color wash.
  const chroma=clamp(f.spectral||0);if(chroma>.035){travelEdge??=document.createElement('canvas');const e=canvasSize(travelEdge,tw,th);reset(e);e.clearRect(0,0,tw,th);e.drawImage(travelWarp,0,0);e.globalCompositeOperation='difference';const shift=Math.max(1,(1+chroma*5.2)*scale);e.drawImage(travelWarp,shift,0);e.globalCompositeOperation='multiply';const g=e.createLinearGradient(0,0,tw,0);g.addColorStop(0,'#ff4038');g.addColorStop(Math.max(.01,back/tw-.12),'#e96258');g.addColorStop(Math.min(.99,back/tw+.04),'#559bff');g.addColorStop(1,'#408dff');e.fillStyle=g;e.fillRect(0,0,tw,th);e.globalCompositeOperation='source-over';c.globalCompositeOperation='screen';c.globalAlpha=chroma*.92;c.drawImage(travelEdge,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';}
  // Bullet-shaped mask: clear taper and rounded nose. Soft inner field with
  // a separately sampled curved rim, all before fighters are composited.
  c.globalCompositeOperation='destination-in';c.save();c.translate(back,half);c.beginPath();bowPath(c,front,-back,half,0,(f.bend||0)*half*.65);c.fillStyle=`rgba(255,255,255,${Math.min(1,.62+k*.34)})`;c.fill();c.restore();c.globalCompositeOperation='source-over';
  c.globalCompositeOperation='destination-in';const edge=c.createLinearGradient(0,0,tw,0);edge.addColorStop(0,'transparent');edge.addColorStop(.18,'white');edge.addColorStop(Math.min(.94,back/tw+.10),'white');edge.addColorStop(1,'rgba(255,255,255,.5)');c.fillStyle=edge;c.fillRect(0,0,tw,th);c.globalCompositeOperation='source-over';
  dst.save();dst.translate(x,y);dst.rotate(angle);dst.drawImage(travelWarp,-back,-half);dst.restore();
}
function bowPath(c,nose,tail,ry,inset=0,bend=0){
  const n=nose-inset,t=tail+inset,r=Math.max(1,ry-inset*.62);
  c.moveTo(t,bend);c.bezierCurveTo(t*.72,-r*.77+bend*.5,-n*.36,-r,n*.16,-r);c.bezierCurveTo(n*.87,-r,n,-r*.38,n,0);c.bezierCurveTo(n,r*.38,n*.87,r,n*.16,r);c.bezierCurveTo(-n*.36,r,t*.72,r*.77+bend*.5,t,bend);c.closePath();
}
function bubbleRim(dst,src,f,view){
  const scale=src.width/view.w,[x,y]=projectionOrigin(f,view,src.width,src.height),ex=bubbleExtent(f),n=ex.front*scale,t=-ex.back*scale,r=ex.half*scale,k=clamp(f.level),angle=f.angle||0;
  if(k<.012||x+(-t+n+r)<0||x-(-t+n+r)>src.width||y+(-t+n+r)<0||y-(-t+n+r)>src.height)return;
  const pad=Math.max(3,Math.ceil(r*.25)),back=Math.ceil(-t)+pad,front=Math.ceil(n)+pad,half=Math.ceil(r)+pad,{tw,th}=tileSource(src,x,y,angle,back,front,half),thick=Math.max(1.2,(2.7+3.6*k+2*(f.beat||0))*scale);
  dst.save();dst.translate(x,y);dst.rotate(angle);
  dst.save();dst.beginPath();bowPath(dst,n,t,r,0,(f.bend||0)*r*.65);bowPath(dst,n,t,r,thick,(f.bend||0)*r*.65);dst.clip('evenodd');dst.globalAlpha=k*.85;dst.scale(1+.09*k,1+.16*k);dst.drawImage(travelTile,0,0,tw,th,-back,-half,tw,th);dst.restore();
  const grad=dst.createLinearGradient(t,0,n,0);grad.addColorStop(0,'rgba(255,85,80,0)');grad.addColorStop(.24,`rgba(255,81,76,${k*.55})`);grad.addColorStop(.63,`rgba(235,166,181,${k*.29})`);grad.addColorStop(.83,`rgba(80,169,255,${k*.85})`);grad.addColorStop(1,`rgba(220,248,255,${k*.96})`);
  dst.beginPath();bowPath(dst,n,t,r,0,(f.bend||0)*r*.65);dst.strokeStyle=grad;dst.lineWidth=Math.max(.7,(1.5+1.7*k)*scale);dst.stroke();dst.restore();
}
function crackPath(c,span,offset=0){c.moveTo(offset-span*.06,-span);c.lineTo(offset+span*.09,-span*.62);c.lineTo(offset-span*.12,-span*.31);c.lineTo(offset+span*.1,0);c.lineTo(offset-span*.08,span*.25);c.lineTo(offset+span*.14,span*.61);c.lineTo(offset,span);}
function breakthrough(dst,src,b,view){
  const scale=src.width/view.w,[x,y]=projectionOrigin(b,view,src.width,src.height),t=clamp(b.age),k=(1-t)**1.5*b.strength,angle=b.angle||0;
  if(k<.01)return;
  // A world-space front propagates after the event, independent of the runner.
  const lead=(b.tier<2?0:b.tier===2?420*b.elapsed:620*b.elapsed)*scale,px=x+Math.cos(angle)*lead,py=y+Math.sin(angle)*lead;
  const span=(b.tier===0?42:b.tier===1?65:b.tier===2?83+75*t:145+60*t)*scale;
  if(px+span*2<0||px-span*2>src.width||py+span*2<0||py-span*2>src.height)return;
  const r=Math.ceil(span*1.8);tileSource(src,px,py,angle,r,r,r);
  dst.save();dst.translate(px,py);dst.rotate(angle);
  if(b.tier===2){
    // One curved compression front with real scene displacement, not debris.
    const width=Math.max(3,(17+15*t)*scale),nose=span*.27;
    dst.save();dst.beginPath();dst.moveTo(-nose,-span);dst.quadraticCurveTo(nose*2,0,-nose,span);dst.quadraticCurveTo(nose*2-width,0,-nose-width,-span);dst.closePath();dst.clip();dst.globalAlpha=k;dst.drawImage(travelTile,0,0,r*2,r*2,-r+width*k,-r,r*2,r*2);dst.restore();
    dst.strokeStyle=`rgba(203,239,255,${k*.65})`;dst.lineWidth=Math.max(.8,2*scale);dst.beginPath();dst.moveTo(-nose,-span);dst.quadraticCurveTo(nose*2,0,-nose,span);dst.stroke();
  }else{
    // Fracture: small seam. Rupture: two displaced panes snap together.
    const gap=(b.tier===0?3:b.tier===1?7:24)*scale*k,reach=(b.tier<2?span*.32:span*.62);
    for(const side of [-1,1]){dst.save();dst.beginPath();crackPath(dst,span);dst.lineTo(side*reach*.45,span*.63);dst.lineTo(side*reach,span*.14);dst.lineTo(side*reach*.84,-span*.24);dst.lineTo(side*reach*.32,-span*.66);dst.closePath();dst.clip();dst.globalAlpha=Math.min(1,k*1.25);dst.drawImage(travelTile,0,0,r*2,r*2,-r+side*gap,-r-side*gap*.16,r*2,r*2);dst.restore();}
    dst.strokeStyle=`rgba(231,249,255,${k*.88})`;dst.lineWidth=Math.max(.7,(b.tier<2?1.5:2.4)*scale);dst.beginPath();crackPath(dst,span);dst.stroke();
    if(b.tier<2){dst.strokeStyle=`rgba(185,225,245,${k*.64})`;dst.lineWidth=Math.max(.6,scale);for(const side of [-1,1]){dst.beginPath();dst.moveTo(0,0);dst.lineTo(side*span*.27,span*.17*side);dst.lineTo(side*span*.65,span*.05*side);dst.stroke();}}
  }dst.restore();
}
function spatialFragment(dst,src,p,view){
  const scale=src.width/view.w,[x,y]=projectionOrigin(p,view,src.width,src.height),k=clamp(p.life/p.max),r=p.r*scale*Math.min(1,k*3),fold=.5+.5*Math.abs(Math.cos(p.rot+(1-k)*1.7));
  if(r<.5||x+r*2<0||x-r*2>src.width||y+r*2<0||y-r*2>src.height)return;
  const angle=p.rot+(1-k)*.32,box=Math.ceil(r*2.4+3);tileSource(src,x,y,angle,box,box,box);
  // Different fracture faces share a small bounded sampler. Not identical
  // rectangles: triangles, asymmetric slivers and broken-edge polygons.
  const shapes=[[[-.85,-.55],[.91,-.2],[-.23,.91]],[[-.42,-.93],[.48,-.42],[.19,.94],[-.64,.24]],[[-.95,-.22],[.18,-.82],[.88,.06],[.08,.3],[-.24,.87]],[[-.61,-.74],[.88,-.42],[.27,.82]]],pts=shapes[p.variant??0]||shapes[0];
  const outline=()=>{dst.beginPath();pts.forEach(([a,b],i)=>i?dst.lineTo(a*r,b*r):dst.moveTo(a*r,b*r));dst.closePath();};
  dst.save();dst.translate(x,y);dst.rotate(angle);dst.scale(fold,1);outline();
  dst.save();dst.clip();dst.globalAlpha=Math.min(1,k*2.5)*.94*(p.alpha??1);dst.drawImage(travelTile,0,0,box*2,box*2,-box+r*.52,-box-r*.28,box*2,box*2);
  const grad=dst.createLinearGradient(-r,-r,r,r);grad.addColorStop(0,'rgba(221,249,255,.42)');grad.addColorStop(.35,'rgba(174,222,244,.04)');grad.addColorStop(1,'rgba(24,57,90,.28)');dst.fillStyle=grad;dst.fill();dst.restore();
  dst.globalAlpha=Math.min(1,k*2.2)*(p.alpha??1);outline();dst.strokeStyle='rgba(183,225,248,.72)';dst.lineWidth=Math.max(.55,scale*.8);dst.stroke();dst.beginPath();dst.moveTo(pts[0][0]*r,pts[0][1]*r);dst.lineTo(pts[1][0]*r,pts[1][1]*r);dst.strokeStyle='rgba(243,252,255,.94)';dst.lineWidth=Math.max(.7,scale*1.2);dst.stroke();dst.restore();
}
// The main travel path is a single native-resolution UV pass. No GPU lens
// stack, per-grain draw calls, frame readback or character sampling. Respect
// hardware acceleration availability; use the bounded Canvas field otherwise.
let travelGPU,travelGPUFailed=false,travelBackend='idle';
const travelFrag=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D scene;uniform vec2 size;
uniform vec4 fields[2],extent[2],pulse[2],breaks[2],breakData[2];
const float PI=3.14159265;
vec4 sampleScene(vec2 p){return texture2D(scene,clamp(p/size,vec2(.5)/size,vec2(1.)-vec2(.5)/size));}
void main(){
 vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y),q=p,red=vec2(0.),blue=vec2(0.);float glint=0.;
 for(int i=0;i<2;i++){
  vec4 f=fields[i],ex=extent[i],a=pulse[i];if(f.w<.003)continue;
  vec2 axis=vec2(cos(f.z),sin(f.z)),normal=vec2(-axis.y,axis.x),v=p-f.xy;
  float u=dot(v,axis),c=dot(v,normal),span=u<0.?ex.x:ex.y,t=abs(u)/max(1.,span);
  c-=u<0.?a.w*ex.z*.65*t*t:0.;float across=abs(c)/max(1.,ex.z);
  if(t>=1.||across>=1.)continue;
  float front=step(0.,u),profile=mix(pow(max(0.,1.-t),.62),sqrt(max(0.,1.-t*t)),front);
  float e=pow(sin(PI*t),2.)*(1.-smoothstep(.12,max(.13,profile),across)),k=f.w*e;
  q+=axis*u*mix(-.46,.40,front)*k-normal*c*mix(.38,-.15,front)*k;
  // Actual foot-contact pulse piggybacks on the same field. A fast localized
  // compression near ground level, followed by the normal trailing stretch.
  float cy=(c-28.*a.z)/(21.*a.z+1.),cx=(u-18.*a.z)/(57.*a.z+1.);float contact=a.x*exp(-cy*cy-cx*cx);
  q+=axis*contact*10.*a.z+normal*contact*c*.13;
  q+=axis*front*a.y*e*13.*a.z;
  float edge=ex.w*e*(4.+15.*a.z);
  red+=axis*edge*(1.-front);blue-=axis*edge*front;
 }
 for(int i=0;i<2;i++){
  vec4 b=breaks[i],d=breakData[i];if(b.w<.003)continue;
  vec2 axis=vec2(cos(b.z),sin(b.z)),normal=vec2(-axis.y,axis.x),v=p-b.xy;
  float u=dot(v,axis),c=dot(v,normal),r=d.y,scale=d.z;
  float edgeFall=1.-smoothstep(.58,1.,abs(c)/max(1.,r));
  if(edgeFall<.001)continue;
  if(d.x>1.5&&d.x<2.5){
    float curve=r*.24*(1.-2.*(c/r)*(c/r)),dist=u-curve,width=(12.+10.*d.w)*scale;
    float z=dist/max(1.,width);float band=exp(-z*z)*edgeFall*b.w;
    q+=axis*band*(20.+18.*d.w)*scale;red+=axis*band*scale*2.;blue-=axis*band*scale*5.;glint+=band*.07;
  }else{
    float seam=scale*(sin(c/(12.*scale+1.))*4.5+sin(c/(24.*scale+1.)+1.4)*7.5),dist=u-seam;
    float reach=r*(d.x>2.5?1.0:.52),side=sign(dist),fall=(1.-smoothstep(0.,reach,abs(dist)))*edgeFall*b.w;
    float jump=(d.x>2.5?24.:7.)*scale;
    q+=axis*side*jump*fall+normal*side*jump*.22*fall;
    red+=axis*fall*scale*(d.x>2.5?4.:2.);blue-=axis*fall*scale*(d.x>2.5?5.:2.);
    float seamLight=1.-smoothstep(.5*scale,2.5*scale+1.,abs(dist));
    if(d.x<1.5){float branch=abs(c-abs(u)*.42);float branch2=abs(c+abs(u)*.6);seamLight=max(seamLight,max(1.-smoothstep(.3,1.7*scale+1.,branch),1.-smoothstep(.3,1.7*scale+1.,branch2))*(1.-smoothstep(0.,r*.55,abs(u)))*.65);}
    glint+=seamLight*edgeFall*b.w*.86;
  }
 }
 vec4 rgba=sampleScene(q);if(length(red)>.15)rgba.r=sampleScene(q+red).r;if(length(blue)>.15)rgba.b=sampleScene(q+blue).b;
 rgba.rgb=mix(rgba.rgb,vec3(.85,.96,1.),clamp(glint,0.,.9));gl_FragColor=rgba;
}`;
function initTravelGPU(){
  if(travelGPUFailed||!g.document)return null;if(travelGPU)return travelGPU;
  try{const cv=g.document.createElement('canvas'),gl=cv.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true,failIfMajorPerformanceCaveat:true});if(!gl)throw Error('accelerated WebGL unavailable');
    const compile=(type,src)=>{const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader;};
    const program=gl.createProgram(),vs=compile(gl.VERTEX_SHADER,vert),fs=compile(gl.FRAGMENT_SHADER,travelFrag);gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const u={};for(const name of ['size','scene','fields[0]','extent[0]','pulse[0]','breaks[0]','breakData[0]'])u[name]=gl.getUniformLocation(program,name);gl.uniform1i(u.scene,0);
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();travelGPU=null;travelGPUFailed=true;});return travelGPU={cv,gl,program,tex,u,buf};
  }catch(e){travelGPUFailed=true;return null;}
}
function shaderTravel(src,plan,view){
  const gpu=initTravelGPU();if(!gpu)return null;
  try{const {cv,gl,program,tex,u}=gpu,w=src.width,h=src.height,scale=w/view.w;
    if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindTexture(gl.TEXTURE_2D,tex);
    const fields=new Float32Array(8),extent=new Float32Array(8),pulse=new Float32Array(8),breaks=new Float32Array(8),data=new Float32Array(8);
    (plan.fields||[]).slice(0,2).forEach((f,i)=>{const [x,y]=projectionOrigin(f,view,w,h);fields.set([x,y,f.angle||0,f.level],i*4);const ex=bubbleExtent(f);extent.set([ex.back*scale,ex.front*scale,ex.half*scale,f.spectral||0],i*4);pulse.set([f.contact||0,f.beat||0,scale,f.bend||0],i*4);});
    (plan.breaks||[]).slice(0,2).forEach((b,i)=>{const [x,y]=projectionOrigin(b,view,w,h),angle=b.angle||0,t=clamp(b.age),lead=(b.tier<2?0:b.tier===2?420*b.elapsed:620*b.elapsed)*scale,span=(b.tier===0?42:b.tier===1?65:b.tier===2?83+75*t:145+60*t)*scale;breaks.set([x+Math.cos(angle)*lead,y+Math.sin(angle)*lead,angle,(1-t)**1.5*b.strength],i*4);data.set([b.tier,span,scale,t],i*4);});
    gl.uniform2f(u.size,w,h);for(const [name,value] of [['fields[0]',fields],['extent[0]',extent],['pulse[0]',pulse],['breaks[0]',breaks],['breakData[0]',data]])gl.uniform4fv(u[name],value);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);if(gl.isContextLost())throw Error('lost context');return cv;
  }catch(e){travelGPUFailed=true;travelGPU=null;return null;}
}
function travel(src,plan,view){
  const fragments=plan?.fragments||[];
  if(!plan?.fields?.length&&!plan?.breaks?.length&&!fragments.length){travelBackend='idle';return src;}
  const hasWarp=!!(plan?.fields?.length||plan?.breaks?.length),gpuResult=hasWarp?shaderTravel(src,plan,view):null;
  travelBackend=gpuResult?'webgl':'canvas2d';
  travelSource??=document.createElement('canvas');const c=canvasSize(travelSource,src.width,src.height);reset(c);c.clearRect(0,0,src.width,src.height);c.drawImage(gpuResult||src,0,0);
  if(!gpuResult){for(const f of plan?.fields||[])travelField(c,src,f,view);for(const b of plan?.breaks||[])breakthrough(c,src,b,view);}
  for(const f of plan?.fields||[])bubbleRim(c,src,f,view);
  for(const p of fragments)spatialFragment(c,src,p,view);
  return travelSource;
}
function fallbackRender(src,plan,view){
  fallback??=document.createElement('canvas');const cv=fallback,w=src.width,h=src.height;if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
  const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.filter='none';c.imageSmoothingEnabled=false;c.globalCompositeOperation='copy';c.drawImage(src,0,0);c.globalCompositeOperation='source-over';
  if(plan.time?.amount>0){c.save();c.globalAlpha=clamp(plan.time.amount);c.filter='invert(90%) sepia(28%) hue-rotate(192deg)';c.drawImage(src,0,0);c.restore();}
  c.filter='none';
  const tile=(x,y,r)=>{
    const pad=Math.ceil(r*1.28+8),left=Math.max(0,Math.floor(x-pad)),top=Math.max(0,Math.floor(y-pad)),right=Math.min(w,Math.ceil(x+pad)),bottom=Math.min(h,Math.ceil(y+pad));
    if(right<=left||bottom<=top)return null;
    scratch??=document.createElement('canvas');const tw=right-left,th=bottom-top;
    // Keep allocation stable as the effect moves. Only the populated region is sampled.
    if(scratch.width<tw||scratch.height<th){scratch.width=Math.max(scratch.width,tw);scratch.height=Math.max(scratch.height,th);}
    const sc=scratch.getContext('2d');sc.globalCompositeOperation='copy';sc.drawImage(cv,left,top,tw,th,0,0,tw,th);sc.globalCompositeOperation='source-over';
    return (dx=-x,dy=-y)=>c.drawImage(scratch,0,0,tw,th,left+dx,top+dy,tw,th);
  };
  for(const e of plan.effects){
    const x=(e.x-view.x)*w/view.w,y=(e.y-view.y)*h/view.h,r=e.r*w/view.w;
    const paint=tile(x,y,r);if(!paint)continue;
    if(e.kind===2){
      // Sample a bounded section of the actual scene through overlapping, soft
      // pressure surfaces. No painted rings/lines and no per-pixel CPU readback.
      const pulse=Math.sin(Math.PI*e.phase)*.65+.35;
      for(let j=0;j<4;j++){const t=j/4,rr=r*(1-t*.20),k=e.a*(.19+.81*t);c.save();c.translate(x,y);c.rotate(e.angle);c.beginPath();c.ellipse(0,0,rr,rr*.55,0,0,Math.PI*2);c.clip();c.globalAlpha=.22+.10*j;c.scale(1+k*.36*pulse,1-k*.12);c.rotate(-e.angle);paint();c.restore();}
    }else if(e.kind===4){
      // Rear wake: long stretched samples trailing behind the runner.
      for(let j=0;j<4;j++){const k=e.a*(.28+j*.22),rr=r*(1-j*.14),dx=-(10+j*7)*k*(1+e.reveal);c.save();c.translate(x,y);c.rotate(e.angle);c.beginPath();c.ellipse(0,0,rr,rr*.28,0,0,Math.PI*2);c.clip();c.globalAlpha=k*.62;c.translate(dx,(j-1.5)*k*3);c.scale(1+k*(.55+j*.14),1-k*.08);c.rotate(-e.angle);paint();c.restore();}
      c.save();c.translate(x,y);c.rotate(e.angle);c.strokeStyle='rgba(255,82,104,'+(.09+e.a*.16)+')';c.lineWidth=1.2;for(let j=-1;j<=1;j++){c.beginPath();c.moveTo(-r*.8,j*9);c.quadraticCurveTo(-r*.18,j*9+(e.phase-.5)*14,r*.22,j*9);c.stroke();}c.restore();
    }else{c.save();c.translate(x,y);const rr=r*e.phase;c.beginPath();c.arc(0,0,rr+12,0,Math.PI*2);c.arc(0,0,Math.max(0,rr-12),0,Math.PI*2,true);c.clip();c.scale(1+e.a*.05,1+e.a*.05);paint();c.restore();}
  }
  if(plan.time&&plan.time.age<.45){const t=plan.time,x=(t.x-view.x)*w/view.w,y=(t.y-view.y)*h/view.h,rr=Math.hypot(w,h)*t.age*3.2,paint=tile(x,y,rr+16);if(paint){c.save();c.translate(x,y);c.beginPath();c.arc(0,0,rr+16,0,Math.PI*2);c.arc(0,0,Math.max(0,rr-16),0,Math.PI*2,true);c.clip();c.scale(1+.10*(1-t.age/.45)*t.strength,1+.10*(1-t.age/.45)*t.strength);paint();c.restore();}}

  return cv;
}
function apply(src,plan,view,useGPU=true){
  if(!plan)return src;
  // Full-stop art is consistent on every browser, including the optional GPU setting.
  // Keep the other supernatural lenses working, then apply the selected legacy palette.
  if(plan.time){
    const input=plan.effects.length?apply(src,{effects:plan.effects,time:null},view,useGPU):src;
    lastBackend="canvas2d";
    const t=plan.time,progress=t.progress??t.amount;
    return progress<1?transition(input,view,{...t,progress},true):goldPalette(input);
  }
  const p=useGPU?init():null;if(!p){lastBackend="canvas2d";return fallbackRender(src,plan,view);}lastBackend="webgl";
  const {cv,gl,u}=p,w=src.width,h=src.height;if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;gl.viewport(0,0,w,h);gl.useProgram(p.program);gl.bindTexture(gl.TEXTURE_2D,p.tex);
  const lens=new Float32Array(MAX*4),data=new Float32Array(MAX*4),x=v=>(v-view.x)*w/view.w,y=v=>(v-view.y)*h/view.h;
  plan.effects.forEach((e,i)=>{lens.set([x(e.x),y(e.y),e.r*w/view.w,e.a],i*4);data.set([e.kind,e.angle,e.phase,e.reveal||0],i*4);});
  gl.uniform2f(u.size,w,h);gl.uniform4fv(u['lens[0]'],lens);gl.uniform4fv(u['data[0]'],data);const t=plan.time;gl.uniform4f(u.stop,t?x(t.x):0,t?y(t.y):0,t?t.amount:0,t?Math.min(t.age,.6):0);gl.uniform1f(u.stopStrength,t?.strength??0);const sp=plan.speed;gl.uniform4f(u.projection,sp?.level||0,sp?.spectral||0,sp?.angle||0,sp?.phase||0);
  try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);return cv;}catch(e){console.warn("Supernatural WebGL draw:",e.message);failed=true;gpu=null;lastBackend="canvas2d";return fallbackRender(src,plan,view);}
}
// Still Hour: a single clean optical front over the original pixel-art scene.
// Cache only the environment, never fighters. No feedback, geometry overlays,
// offscreen transition downsampling, or per-frame distortion during the hold.
const COLOR_GRADE='invert(90%) sepia(28%) hue-rotate(192deg)';
// Outside a frozen time domain, show its boundary on the actual door leaf.
// Do not pre-grade a door when the viewer's own room is already being graded.
function doorStopSignal(world,door,room,campus=FT.campus){
  const a=campus.areaId(door.a),b=campus.areaId(door.b),cur=campus.areaId(room);
  if(a===b)return false;
  const stops=world.stops||[],paused=new Set(stops.filter(s=>s.t>0).map(s=>campus.areaId(s.room)));
  for(const [id,t] of Object.entries(world.resumeRooms||{}))if(t>0)paused.add(campus.areaId(Number(id)));
  if(paused.has(cur))return false;
  if(cur!==a&&cur!==b&&!(campus.areas[cur]?.outdoor&&(campus.rooms[door.a]?.outdoor||campus.rooms[door.b]?.outdoor)))return false;
  return paused.has(a)||paused.has(b);
}
const makeCanvas=()=>document.createElement('canvas');
function sizeCanvas(cv,w,h){if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;return cv;}
function baseContext(cv){const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.filter='none';c.imageSmoothingEnabled=false;return c;}
let paletteCanvas;
function grade(src,cv){sizeCanvas(cv,src.width,src.height);const c=baseContext(cv);c.globalCompositeOperation='copy';c.filter=COLOR_GRADE;c.drawImage(src,0,0);c.filter='none';c.globalCompositeOperation='source-over';return cv;}
function goldPalette(src){paletteCanvas??=makeCanvas();return grade(src,paletteCanvas);}
function bubbleMetrics(view,w,h,x,y,progress){
  const cx=(Number.isFinite(x)?x-view.x:view.w/2)*w/view.w,cy=(Number.isFinite(y)?y-view.y:view.h/2)*h/view.h;
  const max=Math.hypot(Math.max(Math.abs(cx),Math.abs(w-cx)),Math.max(Math.abs(cy),Math.abs(h-cy)))+24;
  const k=clamp(progress),radius=max*(1-Math.pow(1-k,1.45));
  return {cx,cy,radius,k};
}
// Draw directly into display pixels. Nearest-neighbor source sampling preserves
// the existing authored art; Canvas2D clips provide a smooth optical boundary.
function drawBubble(ctx,src,target,view,{x,y,progress=0,strength=1,reverse=false,dx=0,dy=0,w=src.width,h=src.height}={}){
  const k=clamp(reverse?1-progress:progress);
  ctx.save();ctx.translate(dx,dy);ctx.imageSmoothingEnabled=false;ctx.globalAlpha=1;
  ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
  if(k<=0){ctx.drawImage(src,0,0,w,h);ctx.restore();return;}
  target??=goldPalette(src);
  if(k>=1){ctx.drawImage(target,0,0,w,h);ctx.restore();return;}
  const {cx,cy,radius}=bubbleMetrics(view,w,h,x,y,k),pulse=Math.sin(Math.PI*k)*clamp(strength);
  ctx.drawImage(src,0,0,w,h);
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.clip();ctx.drawImage(target,0,0,w,h);ctx.restore();
  // One narrow refracting shell, with a tiny radial displacement only at the front.
  // No whole-frame blur, recursive histories, gradients, or persistent rings.
  if(pulse>.015&&radius>2){
    const band=Math.min(9,3+6*pulse),displace=3.5*pulse,zoom=1+displace/Math.max(radius,16);
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,radius+band*.25,0,Math.PI*2);ctx.arc(cx,cy,Math.max(0,radius-band),0,Math.PI*2,true);ctx.clip();
    ctx.globalAlpha=.65*pulse;ctx.translate(cx,cy);ctx.scale(zoom,zoom);ctx.translate(-cx,-cy);ctx.drawImage(target,0,0,w,h);ctx.restore();
    // Thin, low-opacity glancing light along the moving optical seam, not a UI border.
    ctx.beginPath();ctx.arc(cx,cy,radius-.6,0,Math.PI*2);ctx.strokeStyle='rgba(217,229,255,'+(.29*pulse)+')';ctx.lineWidth=1.25;ctx.stroke();
  }
  ctx.restore();
}
// Non-Cannon already has a separate procedural background. A clean circular
// grade is enough at gallery scale: do not sample/refract the whole framebuffer.
function galleryStop(plan,view,w,h){
  if(!plan?.time||plan.effects?.length||plan.fields?.length||plan.breaks?.length||plan.fragments?.length)return null;
  const t=plan.time,p=clamp(t.progress??t.amount),b=bubbleMetrics(view,w,h,t.x,t.y,p);
  return {cx:b.cx,cy:b.cy,radius:b.radius,progress:p};
}
function galleryGrade(ctx,src,mask,scratch){
  if(!mask||mask.progress<=0)return;
  const w=src.width,h=src.height,sc=baseContext(sizeCanvas(scratch,w,h));
  sc.clearRect(0,0,w,h);sc.drawImage(src,0,0);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  if(mask.progress<1){ctx.beginPath();ctx.arc(mask.cx,mask.cy,mask.radius,0,Math.PI*2);ctx.clip();}
  // Keep transparent overlay pixels transparent; never flatten the GL layer.
  ctx.clearRect(0,0,w,h);ctx.filter=COLOR_GRADE;ctx.drawImage(scratch,0,0);ctx.restore();
  // One inexpensive visible seam over both the native background and 2D layer.
  if(mask.progress<1&&mask.radius>2){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.filter="none";ctx.beginPath();ctx.arc(mask.cx,mask.cy,mask.radius,0,Math.PI*2);ctx.strokeStyle=`rgba(244,222,177,${.53*Math.sin(Math.PI*mask.progress)**.5})`;ctx.lineWidth=1.65;ctx.stroke();ctx.restore();}
}
let bubbleCanvas;
function transition(src,view,options,live=false){
  const k=clamp(options.reverse?1-options.progress:options.progress);
  if(k<=0)return src;
  const target=options.target||goldPalette(src);if(k>=1)return target;
  bubbleCanvas??=makeCanvas();sizeCanvas(bubbleCanvas,src.width,src.height);const c=baseContext(bubbleCanvas);
  drawBubble(c,src,target,view,{...options,w:src.width,h:src.height});return bubbleCanvas;
}
function entry(src,view,options){return transition(src,view,options);}
function reverse(src,view,options){return transition(src,view,{...options,reverse:true});}
const backgrounds=new WeakMap();
function backgroundSignature(view,room,token,strength){return typeof token.signature==='string'?JSON.stringify([token.signature,view.x,view.y,view.w,view.h,room.x0,room.y0,room.x1,room.y1,strength]):null;}
function reuseBackground(src,view,room,key,token,strength=1){
  const p=backgrounds.get(key),signature=backgroundSignature(view,room,token,strength);
  if(signature===null||!p?.cached||p.world!==token.world||p.room!==room.id||p.start!==token.start||p.w!==src.width||p.h!==src.height||p.signature!==signature)return null;
  const c=baseContext(p.target);c.globalCompositeOperation='copy';c.drawImage(p.cached,0,0);c.globalCompositeOperation='source-over';return p.target;
}
function background(src,view,room,key,token,strength=1){
  const reused=reuseBackground(src,view,room,key,token,strength);if(reused)return reused;
  let p=backgrounds.get(key);if(!p||p.world!==token.world||p.room!==room.id||p.start!==token.start||p.w!==src.width||p.h!==src.height){p={world:token.world,room:room.id,start:token.start,w:src.width,h:src.height,target:makeCanvas(),cached:makeCanvas()};backgrounds.set(key,p);}
  grade(src,p.cached);sizeCanvas(p.target,src.width,src.height);const c=baseContext(p.target);c.globalCompositeOperation='copy';c.drawImage(p.cached,0,0);c.globalCompositeOperation='source-over';
  p.signature=backgroundSignature(view,room,token,strength);return p.target;
}
function gradeForeground(dest,fg){const c=baseContext(dest);c.filter=COLOR_GRADE;c.drawImage(fg,0,0,dest.width,dest.height);c.filter='none';return dest;}
function transitionTarget(src,target,view,token){return transition(src,view,{...token,target,progress:token.progress??token.amount},true);}
// Legacy presence hook used by the renderer to avoid old full-stop overlay.
function gold(){}
FT.Supernatural={lensTuning,combatClarity,combatOptics,travelMap,elasticStep,bubbleExtent,travel,travelBackend:()=>travelBackend,projectionOrigin,doorStopSignal,doorColorGrade:COLOR_GRADE,profiles,collect,event,apply,reverse,entry,gold,background,reuseBackground,gradeForeground,transitionTarget,drawBubble,bubbleMetrics,galleryStop,galleryGrade,recipe:Object.freeze({version:2,palette:0,distortion:'bubble-front',construction:false}),backend:()=>lastBackend,MAX};
})(globalThis);
