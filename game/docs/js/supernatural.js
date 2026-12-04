/* Framebuffer-only supernatural presentation. No simulation writes, no pixel readback. */
(function(g){
'use strict';
const FT=g.FT, MAX=4, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const profiles=Object.freeze({spin:1,exchange:2,resume:3});
// World-space inputs, converted only at the render boundary. No HUD sampling.
function collect(world,view,room,anchors,events,settings={},clock=0,frozenViewer=false){
  if(settings.supernatural===false)return null;
  const strength=settings.intense===false||settings.intense===0||settings.flashes===false||settings.flashes===0?0.42:1;
  const effects=[], within=(x,y,r)=>x+r>=view.x&&x-r<=view.x+view.w&&y+r>=view.y&&y-r<=view.y+view.h;
  const add=(kind,x,y,r,a,angle,phase,priority,reveal=0)=>{if(a>.003&&within(x,y,r))effects.push({kind,x,y,r,a:clamp(a)*strength,angle,phase,priority,reveal});};
  // Watch charge and stored-charge presentation no longer create local distortion lenses.
  // Full time stop is now environment-only; the watch itself is handled in render.js
  // with cheap authored sparks, which reads cleaner and saves FPS on low-power laptops.
  for(const e of events){if(e.room!==room)continue;const age=clamp(e.age/e.duration),tail=(1-age)**2;
    if(e.t==='woodexchange'){
      const dx=e.tx-e.x,dy=e.ty-e.y,mag=Array.isArray(e.before)&&Array.isArray(e.after)?Math.hypot(e.after[0]-e.before[0],e.after[1]-e.before[1]):8;
      const force=clamp(mag/16,.25,1);add(2,(e.x+e.tx)/2,(e.y+e.ty)/2,Math.max(100,Math.hypot(dx,dy)*.65+110),tail*(.42+.58*force),Math.atan2(dy,dx),age,2+force);
    }else if(e.t==='resume'&&!e.roomStillStopped&&e.kind!=='full'){add(3,e.x??view.x+view.w/2,e.y??view.y+view.h/2,Math.hypot(view.w,view.h),tail*.8,0,age,3);}
  }
  const stop=(world.stops||[]).find(s=>s.room===room&&s.t>0&&s.kind==='full');
  let time=null;if(stop){const f=world.fighters.find(f=>f.id===stop.owner),age=Math.max(0,(world.tick-stop.start)/60);time={x:f?.x??view.x+view.w/2,y:(f?.y??view.y+view.h/2)-40,age,amount:frozenViewer?1:smooth(age/.23),progress:frozenViewer?1:clamp(age/(FT.ENTRY_TRANSITION_FRAMES?FT.ENTRY_TRANSITION_FRAMES/60:.4)),strength,start:stop.start,world,room};}
  effects.sort((a,b)=>b.priority-a.priority);effects.length=Math.min(MAX,effects.length);
  return effects.length||time?{effects,time}:null;
}
function event(e){if(e.t==='woodexchange'&&[e.x,e.y,e.tx,e.ty].every(Number.isFinite))return {...e,age:0,duration:.48};if(e.t==='resume'&&!e.roomStillStopped&&e.kind!=='full')return {...e,age:0,duration:.42};return null;}
const vert=`attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}`;
const frag=`precision mediump float;
uniform sampler2D scene;uniform vec2 size;uniform vec4 lens[4];uniform vec4 data[4];uniform vec4 stop;uniform float stopStrength;
const float PI=3.14159265;
vec3 sampleScene(vec2 p){return texture2D(scene,clamp(p/size,vec2(.5)/size,vec2(1.)-vec2(.5)/size)).rgb;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y),q=p; vec2 split=vec2(0.);float gold=0.,teal=0.,seam=0.;
 for(int i=0;i<4;i++){
  vec4 l=lens[i],d=data[i]; if(l.w<=0.||l.z<=0.)continue;
  vec2 v=p-l.xy;float r=length(v)/l.z;float fall=1.-smoothstep(.08,1.,r);float k=l.w*fall;float angle=atan(v.y,v.x);float phase=d.z;
  if(d.x<2.5){   // Signed axial compression and rebound; no rotational/time-style tint.
   vec2 axis=vec2(cos(d.y),sin(d.y)),normal=vec2(-axis.y,axis.x);float along=dot(v,axis),across=dot(v,normal);
   float band=exp(-pow(across/(l.z*.29),2.));float pulse=cos(phase*7.5);q+=axis*along*k*.52*band*pulse-normal*across*k*.21*band;
   split+=axis*k*band*4.;teal+=band*k*.18;seam+=pow(max(0.,sin(along/l.z*12.-phase*9.)),12.)*band*k*.22;
  }else{
   float ring=exp(-pow((r-phase*.95)/.075,2.));q+=normalize(v+vec2(.001))*ring*l.w*8.;split+=vec2(ring*l.w*2.,0.);
  }
 }
 float t=stop.z; if(t>0.){vec2 v=p-stop.xy;float r=length(v)/length(size);float ring=exp(-pow((r-stop.w*3.2)/.065,2.));float onset=1.-smoothstep(.13,.46,stop.w);q+=normalize(v+vec2(.001))*ring*onset*stopStrength*12.;split+=normalize(v+vec2(.001))*ring*onset*stopStrength*3.;}
 vec3 rgb=sampleScene(q);if(length(split)>.05){rgb.r=sampleScene(q+split).r;rgb.b=sampleScene(q-split).b;}
 // Still Hour: photographic negative in an ink-violet/ivory palette. Stable, no strobe.
 if(t>0.){float lum=dot(rgb,vec3(.299,.587,.114));vec3 neg=mix(vec3(.12,.095,.23),vec3(.83,.89,.95),1.-lum);neg+=vec3(.08,.035,.10)*(1.-rgb);rgb=mix(rgb,neg,t*.90);}
 rgb=mix(rgb,vec3(1.,.76,.27),clamp(gold,0.,.36));rgb=mix(rgb,vec3(.45,.96,.88),clamp(teal+seam,0.,.35));gl_FragColor=vec4(clamp(rgb,0.,1.),1.);
}`;
let gpu,failed=false, fallback,scratch,lastBackend="idle";
function init(){
  if(failed||!g.document)return null;if(gpu)return gpu;
  try{const cv=document.createElement('canvas'),gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL unavailable');
    const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
    const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);for(const [key,val] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,val);
    const u={};for(const name of ['size','lens[0]','data[0]','stop','stopStrength','scene'])u[name]=gl.getUniformLocation(program,name);gl.uniform1i(u.scene,0);
    gpu={cv,gl,u,program,buf,tex};cv.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null;failed=true;});return gpu;
  }catch(e){console.warn("Supernatural WebGL unavailable:",e.message);failed=true;return null;}
}
// Bounded local lens tiles: never repeatedly copy the whole viewport for a local power.
// Full-scene palette is one pass; local transforms operate on a small padded crop.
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
      const pulse=Math.cos(e.phase*7.5);for(let j=0;j<4;j++){const t=j/4,rr=r*(1-t*.8),k=e.a*smooth(t+.12);c.save();c.translate(x,y);c.rotate(e.angle);c.beginPath();c.ellipse(0,0,rr,rr*.38,0,0,Math.PI*2);c.clip();c.scale(1+k*.48*pulse,1-k*.18);c.rotate(-e.angle);paint();c.restore();}
      c.save();c.translate(x,y);c.rotate(e.angle);c.strokeStyle=`rgba(126,246,223,${e.a*.30})`;c.lineWidth=Math.max(1,r*.009);c.beginPath();c.ellipse(0,0,r*.67,r*.22,0,0,Math.PI*2);c.stroke();c.restore();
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
  gl.uniform2f(u.size,w,h);gl.uniform4fv(u['lens[0]'],lens);gl.uniform4fv(u['data[0]'],data);const t=plan.time;gl.uniform4f(u.stop,t?x(t.x):0,t?y(t.y):0,t?t.amount:0,t?Math.min(t.age,.6):0);gl.uniform1f(u.stopStrength,t?.strength??0);
  try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);return cv;}catch(e){console.warn("Supernatural WebGL draw:",e.message);failed=true;gpu=null;lastBackend="canvas2d";return fallbackRender(src,plan,view);}
}
// Still Hour: a single clean optical front over the original pixel-art scene.
// Cache only the environment, never fighters. No feedback, geometry overlays,
// offscreen transition downsampling, or per-frame distortion during the hold.
const COLOR_GRADE='invert(90%) sepia(28%) hue-rotate(192deg)';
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
FT.Supernatural={profiles,collect,event,apply,reverse,entry,gold,background,reuseBackground,gradeForeground,transitionTarget,drawBubble,bubbleMetrics,recipe:Object.freeze({version:2,palette:0,distortion:'bubble-front',construction:false}),backend:()=>lastBackend,MAX};
})(globalThis);
