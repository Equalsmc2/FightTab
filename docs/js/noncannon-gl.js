/* Non-Cannon environment renderer (Kinetic Materialism).
   A single full-screen WebGL fragment pass drawn on its own canvas beneath the 2D game canvas, only while the
   Non-Cannon lobby is on screen. It renders the pocket dimension procedurally (no textures except the fighter's
   reflection): a flowing colour field, a perspective mirror floor whose height field is displaced by bounded
   ripple packets, the six target spheres as shaded volumes (deformation, internal colour flow, light pools,
   reflections), and the refractive shock of a strike. The fighter, labels and text stay on the 2D canvas, so
   pixel art and type remain crisp while this layer runs at an adaptive resolution.
   Lifecycle: created lazily on the first Non-Cannon frame, hidden (and idle) whenever the lobby is not drawing,
   one program + one buffer + one texture for the whole session, released on context loss. */
(function (g) {
  "use strict";
  const FT = g.FT = g.FT || {};
  const WAVES = 16, ORBS = 7;
  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}";
  const FS = `
#ifdef LOW
#define WAVE_N 8
#else
#define WAVE_N ${WAVES}
#endif
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;      // GL pixels
uniform vec4 uCam;      // x of world 600, floor line y, horizon y, pixels per unit at depth 0
uniform vec4 uCam2;     // focal (units), background parallax (px), time, motion scale (reduced motion)
uniform vec4 uWave[${WAVES}]; // world x, depth z, age (s), amplitude
uniform vec4 uOrb[${ORBS}];   // screen x, y, radius px, depth z
uniform vec4 uOrbD[${ORBS}];  // squash x, squash y, glow, wobble
uniform vec4 uOrbF[${ORBS}];  // world x, depth z, floor screen y, identity
uniform vec3 uOrbA[${ORBS}];
uniform vec3 uOrbB[${ORBS}];
uniform vec4 uShock;    // screen x, y, age (s), strength
uniform vec4 uFlood;    // rgb, amount
uniform vec4 uFloodC;   // screen x, y, radius px, unused
uniform vec4 uCharR;    // reflection texture rect (GL px): x, y, w, h
uniform vec4 uFighter;  // screen x, feet y, presence, unused
uniform sampler2D uChar;

const vec3 ZENITH=vec3(0.015,0.020,0.039);
const vec3 DEEP=vec3(0.026,0.039,0.073);
const vec3 VIOLET=vec3(0.39,0.26,0.66);
const vec3 MAGENTA=vec3(0.65,0.24,0.43);
const vec3 PEACH=vec3(0.94,0.57,0.40);
const vec3 CYAN=vec3(0.22,0.68,0.76);
const vec3 BLUE=vec3(0.25,0.39,0.76);
const float TAU=6.2831853;
float T(){return uCam2.z;}
float pz(float z){return uCam2.x/(uCam2.x+z);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
// A long, continuous chromatic cycle. The two colours breathe independently rather than rotating the entire hue wheel.
float season(){return 0.5+0.5*sin(T()*TAU/180.0*uCam2.w);}
vec3 coolLight(){return mix(CYAN,BLUE,season()*0.7);}
vec3 warmLight(){return mix(PEACH,MAGENTA,season()*0.7);}
vec3 horizon(float x){
  float u=(x-uCam.x-uCam2.y)/uRes.y;
  float lx=u+0.48,rx=u-0.44;
  float l=exp(-lx*lx*2.2),r=exp(-rx*rx*2.6);
  return DEEP+coolLight()*l*0.17+warmLight()*r*0.20;
}
// Broad silk-like light sheets, with differing curvature and soft thickness. Their reflected image uses
// exactly this same field, so floor displacements actually bend the luminous bands.
vec3 sky(vec2 p){
  vec2 u=(p-vec2(uCam.x+uCam2.y,uCam.z))/uRes.y;
  float h=max(-u.y,0.0),t=T()*TAU/180.0*uCam2.w;
  vec3 c=mix(horizon(p.x),ZENITH,smoothstep(0.0,0.76,h));
  float fade=smoothstep(0.0,0.075,h)*(1.0-smoothstep(0.45,0.77,h));
  float a=0.21+0.085*sin(u.x*2.25+t*2.0)+0.040*sin(u.x*5.2-t*3.0);
  float b=0.33+0.10*sin(u.x*1.65-t*2.0+1.4)+0.045*sin(u.x*4.4+t*2.0);
  float d1=(h-a)/0.067,d2=(h-b)/0.105;
  float ribbon1=exp(-d1*d1),ribbon2=exp(-d2*d2);
  float veil=0.5+0.5*sin(u.x*1.8+t*2.0);
  c+=coolLight()*ribbon1*fade*(0.20+0.18*veil);
  c+=warmLight()*ribbon2*fade*(0.15+0.18*(1.0-veil));
#ifndef LOW
  float c3=0.48+0.055*sin(u.x*3.1+t*3.0+1.7);
  float d3=(h-c3)/0.036;
  c+=VIOLET*exp(-d3*d3)*fade*0.095;
#endif
  return c;
}

// Ripple field on the floor plane: bounded packets that travel, overlap and fade. Returns height and slope.
vec3 waves(vec2 q){
  vec3 acc=vec3(0.0);
  for(int i=0;i<WAVE_N;i++){
    vec4 w=uWave[i];
    if(w.w<=0.0)continue;
    float lam=16.0+30.0*min(w.w,1.6);
    vec2 d=q-w.xy; float r=length(d)+0.001;
    float x=(r-w.z*165.0)/lam;
    if(abs(x)>3.0)continue;
    float env=exp(-1.7*x*x)*exp(-w.z*0.75)/(1.0+r/(6.0*lam));
    float ph=6.2831853*x;
    float hgt=w.w*sin(ph)*env;
    float dr=w.w*env*(cos(ph)*6.2831853-sin(ph)*3.4*x)/lam;
    acc+=vec3(hgt,dr*d/r);
  }
  return acc;
}

// One target sphere. refl=1 evaluates its mirror image in the floor (softer, inverted lighting).
vec4 orb(vec2 p,vec4 o,vec4 dd,vec4 of,vec3 A,vec3 B,float refl){
  vec2 c=o.xy;
  if(refl>0.5)c.y=2.0*of.z-c.y;
  vec2 d=(p-c)/o.z;
  if(refl>0.5)d.y=-d.y;
  // Reject outside the small footprint before evaluating material or deformation.
  if(dot(d,d)>2.9)return vec4(0.0);
  d/=dd.xy;
  float r=length(d);
  float t=T()*TAU/180.0*uCam2.w;
  // Cartesian deformation avoids an atan per fragment and keeps the outline soft.
  r*=1.0+dd.w*(d.x*d.x-d.y*d.y)*0.65+dd.w*d.x*d.y*0.35;
  float aa=refl>0.5?0.32:2.0/max(o.z,1.0);
  float alpha=1.0-smoothstep(1.0-aa,1.0,r);
  float glow=dd.z;
  if(alpha<=0.0){
    if(refl>0.5)return vec4(0.0);
    return vec4(A*exp(-max(r-1.0,0.0)*8.0)*(0.025+0.13*glow),0.0);
  }
  vec2 dn=d/max(r,1.0);
  float nz=sqrt(max(1.0-dot(dn,dn),0.0));
  // A luminous internal volume, not a directional matte marble. Three large, overlapping
  // pigment lobes travel along smooth paths. The soft boundary remains round and readable.
  float id=of.w*1.31;
  vec2 p1=vec2(0.38*sin(t*5.0+id),-0.27+0.26*cos(t*4.0+id));
  vec2 p2=vec2(-0.40*cos(t*4.0+id),0.32*sin(t*3.0-id)+0.25);
  vec2 p3=vec2(0.42*cos(t*3.0+id+2.0),0.33*sin(t*5.0+id));
  vec2 q1=dn-p1,q2=dn-p2,q3=dn-p3;
  float l1=exp(-dot(q1,q1)*3.5),l2=exp(-dot(q2,q2)*2.8),l3=exp(-dot(q3,q3)*3.8);
  vec3 pearl=mix(A,vec3(1.0,0.97,0.94),0.50);
  vec3 accent=mix(A.gbr,A,0.30);
  vec3 col=mix(B*0.92,A,0.30+0.68*l1);
  col=mix(col,accent,l2*0.72);
  col=mix(col,pearl,l3*0.47);
  // Soft transmitted light at the edge and an interior depth falloff; no specular hotspot.
  float rim=1.0-nz;
  col=col*(0.76+0.24*nz)+mix(A,pearl,0.32)*rim*rim*0.15;
  col+=A*glow*(0.15+0.40*l1);
  if(refl>0.5)col*=0.72;
  return vec4(col,alpha);
}


vec3 floorShade(vec2 p){
  float k=max(0.004,(p.y-uCam.z)/max(1.0,uCam.y-uCam.z));
  float z=uCam2.x*(1.0/k-1.0);
  float wx=600.0+(p.x-uCam.x)/(uCam.w*k);
  vec2 q=vec2(wx,z);
  vec3 wv=waves(q);
  vec2 slope=wv.yz;
  // the mirror: reflections are displaced by the surface slope (true optical response, not drawn rings)
  vec2 off=vec2(slope.x,slope.y*1.9)*uCam.w*k*43.0;
  vec2 rp=vec2(p.x,2.0*uCam.z-p.y)+off;
  vec3 refl=sky(rp);
  for(int i=0;i<${ORBS};i++){
    vec4 o=orb(p+off,uOrb[i],uOrbD[i],uOrbF[i],uOrbA[i],uOrbB[i],1.0);
    float dy=p.y-uOrbF[i].z;
    refl=mix(refl,o.rgb*1.15,o.a*step(0.0,dy)*0.85*exp(-dy/(uOrb[i].z*3.2)));
  }
  // the fighter's reflection, sampled from the crisp 2D render and bent by the same slope
  if(p.y>uCam.y&&uFighter.z>0.0){
    vec2 cp=vec2(p.x,2.0*uCam.y-p.y)+off*1.4;
    vec2 cu=(cp-uCharR.xy)/uCharR.zw;
    if(cu.x>0.0&&cu.x<1.0&&cu.y>0.0&&cu.y<1.0){
      vec4 ch=texture2D(uChar,cu);
      float fade=exp(-(p.y-uCam.y)/(uCam.w*46.0));
      refl=mix(refl,ch.rgb*0.7,ch.a*fade*0.62);
    }
  }
  float graze=clamp(1.0-k*0.55,0.0,1.0);
  float fres=0.3+0.62*graze*graze;
  vec3 base=mix(vec3(0.016,0.023,0.041),vec3(0.026,0.037,0.065),graze);
  vec3 col=mix(base,refl,fres);
  // light pools cast by the spheres onto the floor
  for(int i=0;i<${ORBS};i++){
    vec4 of=uOrbF[i];
    vec2 dv=(q-of.xy)*vec2(1.0,1.6);
    float rr=uOrb[i].z/uCam.w/pz(of.y);
    float pool=exp(-dot(dv,dv)/(rr*rr*6.0));
    col+=uOrbA[i]*pool*(0.018+0.2*uOrbD[i].z);
    vec2 to=of.xy-q; float dl=length(to)+0.001;
    float facing=clamp(dot(slope,to/dl)*9.0,0.0,1.0);
    col+=uOrbA[i]*facing*facing*exp(-dl/(rr*7.0))*(0.1+0.9*uOrbD[i].z);
  }
  // mathematical structure of the surface: a fine lattice that stays near-silent at rest and is revealed
  // (and pushed) by passing waves
  vec2 g=(q+slope*28.0)/28.0;
  vec2 gf=0.5-abs(fract(g)-0.5);
  float px=1.0/(uCam.w*k)/28.0;
  float pzz=uCam2.x/(k*k*(uCam.y-uCam.z))/28.0;
  float aa=max(px,pzz);
  // dots sized in world units (not pixels), faded out where they would fall below a pixel
  float dotm=(1.0-smoothstep(0.085-aa,0.085+aa,length(gf)))*(1.0-smoothstep(0.2,0.5,aa));
  float energy=clamp(abs(wv.x)*2.8+length(slope)*16.0,0.0,1.0);
  float dist=exp(-max(z,0.0)/900.0);
#ifdef LOW
  float contour=0.0;
#else
  float contour=1.0-smoothstep(0.0,0.18,abs(fract(wv.x*2.2+0.5)-0.5)*2.0);
#endif
  // The lattice is a real displaced coordinate field. Reveal it only when wave energy is present.
  vec2 lineD=min(fract(g),1.0-fract(g));
  float lattice=(1.0-smoothstep(0.025,0.025+aa,min(lineD.x,lineD.y)))*(1.0-smoothstep(0.18,0.48,aa));
  col+=mix(coolLight(),warmLight(),0.35)*(dotm*(0.025+energy*0.48)+lattice*energy*0.12+contour*energy*0.045)*dist;
  // glints where the surface tilts toward the horizon light
  col+=mix(PEACH,MAGENTA,0.3)*pow(clamp(-slope.y*7.0,0.0,1.0),2.0)*0.2*dist+CYAN*pow(clamp(slope.y*7.0,0.0,1.0),2.0)*0.06*dist;
  // fighter contact shadow
  vec2 cs=(p-vec2(uFighter.x,uCam.y))/(vec2(26.0,5.0)*uCam.w);
  col*=1.0-0.55*uFighter.z*exp(-dot(cs,cs));
  // atmospheric depth toward the horizon
  float fog=1.0-exp(-max(z,0.0)/1500.0);
  col=mix(col,horizon(p.x)*0.9,fog*0.85);
  return col;
}

void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  // refractive shock from a strike: bends everything behind the sphere for a moment
  vec2 sp=p;
  if(uShock.w>0.0){
    vec2 dv=p-uShock.xy; float r=length(dv)+0.001;
    float front=uShock.z*uCam.w*420.0;
    float x=(r-front)/(uCam.w*34.0);
    sp+=dv/r*exp(-x*x*2.0)*uShock.w*uCam.w*7.0*exp(-uShock.z*2.4);
  }
  vec3 col=p.y<uCam.z?sky(sp):floorShade(sp);
  // spheres, far to near (sorted on the CPU)
  for(int i=0;i<${ORBS};i++){
    vec4 o=orb(sp,uOrb[i],uOrbD[i],uOrbF[i],uOrbA[i],uOrbB[i],0.0);
    col+=o.rgb*(1.0-o.a)*step(o.a,0.0);
    col=mix(col,o.rgb,o.a);
  }
  // the chosen destination floods the room with its colour during the hand-off
  if(uFlood.a>0.0){
    float fd=length(p-uFloodC.xy)-uFloodC.z;
    col=mix(col,uFlood.rgb,uFlood.a*(0.35+0.65*(1.0-smoothstep(-uRes.y*0.2,uRes.y*0.12,fd))));
  }
  // gentle vignette, filmic shoulder and dither (no banding in the dark gradients)
  vec2 v=(p/uRes-0.5)*vec2(1.0,1.15);
  col*=1.0-dot(v,v)*0.45;
  col=col/(1.0+col*0.22);
  col=pow(max(col,0.0),vec3(0.94));
  col+=(hash(p)-0.5)/255.0;
  gl_FragColor=vec4(col,1.0);
}`;

  let cv = null, gl = null, prog = null, buf = null, tex = null, U = null, failed = false, lost = false, visible = false;
  let q = 0.70, ema = 16.7, slow = 0, fast = 0, lastNow = 0, frames = 0, skip = false;
  const stats = { frames: 0, q: 0, ema: 0, w: 0, h: 0, tier: 0, fallback: false, reason: "" };
  const wv = new Float32Array(WAVES * 4), ob = new Float32Array(ORBS * 4), od = new Float32Array(ORBS * 4),
    of = new Float32Array(ORBS * 4), oa = new Float32Array(ORBS * 3), obb = new Float32Array(ORBS * 3);
  const qMin = 0.40, qMax = 1.0;

  function forced() { try { return new URLSearchParams(g.location.search).get("ncgl") === "0"; } catch (e) { return false; } }
  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) { const e = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error(e); }
    return s;
  }
  // Tier 0 is the full environment; tier 1 (LOW) drops the secondary reflections and half the wave packets.
  // The lighter program is compiled only if a machine cannot hold frame rate at the lowest resolution.
  let tier = 0; const progs = [null, null];
  function program(t) {
    if (progs[t]) return progs[t];
    const vs = compile(gl.VERTEX_SHADER, VS), fs = compile(gl.FRAGMENT_SHADER, (t ? "#define LOW\n" : "") + FS);
    const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, fs); gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (const n of ["uRes", "uCam", "uCam2", "uWave", "uOrb", "uOrbD", "uOrbF", "uOrbA", "uOrbB", "uShock", "uFlood", "uFloodC", "uCharR", "uFighter", "uChar"]) u[n] = gl.getUniformLocation(p, n);
    gl.useProgram(p); gl.uniform1i(u.uChar, 0);
    // Draw once now so the driver finishes compiling before the player can interact.
    gl.viewport(0, 0, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
    return progs[t] = { p, u };
  }
  function setup() {
    progs[0] = progs[1] = null;
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const P = program(tier); prog = P.p; U = P.u;
  }
  function setTier(t) { t = t ? 1 : 0; if (!gl || lost) { tier = t; return; } const P = program(t); tier = t; prog = P.p; U = P.u; stats.tier = t; slow = fast = 0; }
  function init() {
    if (gl) return true;
    if (failed || !g.document) return false;
    if (forced()) { failed = true; stats.fallback = true; stats.reason = "ncgl=0"; return false; }
    try {
      cv = g.document.createElement("canvas"); cv.id = "nc-gl"; cv.setAttribute("aria-hidden", "true");
      cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;display:none;pointer-events:none";
      const game = g.document.getElementById("game"); game.parentNode.insertBefore(cv, game);
      const opts = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: "low-power" };
      gl = cv.getContext("webgl", opts) || cv.getContext("experimental-webgl", opts);
      if (!gl) throw new Error("WebGL unavailable");
      setup();
      cv.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; prog = buf = tex = null; progs[0] = progs[1] = null; });
      cv.addEventListener("webglcontextrestored", () => { try { setup(); lost = false; } catch (e) { fail(e); } });
      return true;
    } catch (e) { fail(e); return false; }
  }
  function fail(e) { failed = true; stats.fallback = true; stats.reason = String(e && e.message || e).slice(0, 160); try { gl?.getExtension("WEBGL_lose_context")?.loseContext(); } catch (_) {} cv?.remove(); cv = null; gl = null; }
  function hide() { if (cv && visible) { cv.style.display = "none"; visible = false; } frames = 0; lastNow = 0; }
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  // Adaptive resolution from the real frame interval: drop quickly when frames run long, climb back slowly.
  function adapt(now) {
    if (lastNow) {
      const dt = Math.min(100, now - lastNow); ema += (dt - ema) * 0.08;
      if (ema > 19.5) { slow++; fast = 0; } else if (ema < 17.4) { fast++; slow = 0; } else { slow = fast = 0; }
      if (slow > 18 && q > qMin) { q = Math.max(qMin, q * 0.86); slow = 0; }
      else if (slow > 65 && q <= qMin && tier === 0) { try { setTier(1); } catch (e) { fail(e); } }
      if (fast > 300 && q < qMax) { q = Math.min(qMax, q * 1.08); fast = 0; }
    }
    lastNow = now;
  }
  /* s: { W,H (2D canvas px), cam {cx,oy,hy,S,F}, parallax, time, motion, orbs[7] sorted far→near with
     {sx,sy,r,z,sqx,sqy,glow,wob,wx,fy,id,ca,cb}, waves[16] {x,z,age,amp}, shock {x,y,age,amp}, flood [r,g,b,a],
     charCanvas, charRect {x,y,w,h} (2D px), fighter {x,y,on}, idle } */
  // Pack active events newest-first, keeping the latest eight on LOW instead of whichever
  // slots happen to occupy the first half of the circular buffer. No sorting allocations.
  function packWaves(src, dst) {
    dst.fill(0);
    let count=0;
    for(const w of src){
      if(!(w.amp>0)||!(w.age>=0)||w.age>7)continue;
      let at=count;
      while(at>0&&dst[(at-1)*4+2]>w.age){
        if(at<WAVES)dst.copyWithin(at*4,(at-1)*4,at*4);
        at--;
      }
      if(at<WAVES){const j=at*4;dst[j]=w.x;dst[j+1]=w.z;dst[j+2]=w.age;dst[j+3]=w.amp;}
      count=Math.min(WAVES,count+1);
    }
    return count;
  }
  function frame(s) {
    if (!init() || lost) return false;
    const now = g.performance.now(); adapt(now);
    if (!gl || failed) return false;
    // When paused behind a panel and nothing moves, half rate keeps the room alive at half the cost.
    skip = s.idle ? !skip : false;
    if (skip && visible) return true;
    const cssW = cv.clientWidth || g.innerWidth, cssH = cv.clientHeight || g.innerHeight;
    const W = Math.max(2, Math.round(cssW * q)), H = Math.max(2, Math.round(cssH * q));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    if (!visible) { cv.style.display = "block"; visible = true; }
    const k = W / s.W, c = s.cam;
    gl.viewport(0, 0, W, H); gl.useProgram(prog);
    gl.uniform2f(U.uRes, W, H);
    gl.uniform4f(U.uCam, c.cx * k, c.oy * k, c.hy * k, c.S * k);
    gl.uniform4f(U.uCam2, c.F, s.parallax * k, s.time, s.motion);
    packWaves(s.waves, wv);
    for (let i = 0; i < ORBS; i++) {
      const o = s.orbs[i] || {sx:-100000,sy:-100000,r:1,z:0,sqx:1,sqy:1,glow:0,wob:0,wx:-100000,fy:-100000,id:i,ca:[0,0,0],cb:[0,0,0]}, j = i * 4;
      ob[j] = o.sx * k; ob[j + 1] = o.sy * k; ob[j + 2] = o.r * k; ob[j + 3] = o.z;
      od[j] = o.sqx; od[j + 1] = o.sqy; od[j + 2] = o.glow; od[j + 3] = o.wob;
      of[j] = o.wx; of[j + 1] = o.z; of[j + 2] = o.fy * k; of[j + 3] = o.id;
      oa[i * 3] = o.ca[0]; oa[i * 3 + 1] = o.ca[1]; oa[i * 3 + 2] = o.ca[2];
      obb[i * 3] = o.cb[0]; obb[i * 3 + 1] = o.cb[1]; obb[i * 3 + 2] = o.cb[2];
    }
    gl.uniform4fv(U.uWave, wv); gl.uniform4fv(U.uOrb, ob); gl.uniform4fv(U.uOrbD, od); gl.uniform4fv(U.uOrbF, of);
    gl.uniform3fv(U.uOrbA, oa); gl.uniform3fv(U.uOrbB, obb);
    const sh = s.shock; gl.uniform4f(U.uShock, sh.x * k, sh.y * k, sh.age, sh.amp);
    gl.uniform4f(U.uFlood, s.flood[0], s.flood[1], s.flood[2], s.flood[3]);
    gl.uniform4f(U.uFloodC, s.floodAt[0] * k, s.floodAt[1] * k, s.floodAt[2] * k, 0);
    const f = s.fighter; gl.uniform4f(U.uFighter, f.x * k, f.y * k, f.on, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    if (s.charCanvas && f.on) {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s.charCanvas);
      const r = s.charRect; gl.uniform4f(U.uCharR, r.x * k, r.y * k, r.w * k, r.h * k);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frames++; stats.frames++; stats.q = q; stats.ema = ema; stats.w = W; stats.h = H;
    return true;
  }
  // In-game benchmark for real hardware: open the lobby, then in the console run  await FT.NonCannonGL.bench()
  // (or bench({ripples:true}) to keep 16 waves alive). Reports the real frame interval and the adaptive scale.
  function bench(o = {}) {
    const seconds = o.seconds || 8, t = []; let last = 0, pulse = 0;
    return new Promise(res => {
      const end = g.performance.now() + seconds * 1000;
      const tick = now => {
        if (last) t.push(now - last); last = now;
        if (o.ripples && now > pulse) { pulse = now + 120; FT.NonCannon?.pulse?.(250 + Math.random() * 700, Math.random() * 200 - 50, .6 + Math.random() * .6); }
        if (now < end) { g.requestAnimationFrame(tick); return; }
        t.sort((a, b) => a - b); const avg = t.reduce((a, b) => a + b, 0) / t.length;
        res({ tier, frames: t.length, avgMs: +avg.toFixed(2), fps: +(1000 / avg).toFixed(1), p95Ms: +t[Math.floor(t.length * .95)].toFixed(2), worstMs: +t[t.length - 1].toFixed(1), glScale: +q.toFixed(3), glSize: [cv?.width || 0, cv?.height || 0], webgl: !!gl && visible, ripples: !!o.ripples });
      };
      g.requestAnimationFrame(tick);
    });
  }
  function available() { return init() && !lost; }
  function setQuality(v) { q = Math.max(qMin, Math.min(qMax, v)); slow = fast = 0; }
  function destroy() {
    if (gl && !gl.isContextLost()) { for (const P of progs) if (P) gl.deleteProgram(P.p); gl.deleteBuffer(buf); gl.deleteTexture(tex); }
    progs[0] = progs[1] = null;
    cv?.remove(); cv = gl = prog = buf = tex = null; visible = false; failed = false;
  }
  FT.NonCannonGL = { frame, hide, available, setQuality, setTier, destroy, stats, bench, packWaves, get canvas() { return cv; }, get visible() { return visible; }, rgb };
})(globalThis);
