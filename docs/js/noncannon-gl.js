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
  // Expand the same material for each paired body on WebGL 1, where sampler indexing is restricted.
  const paired=code=>code+'\n'+code.replace(/uBub|uNum|bubR|bubble/g,name=>name+'Twin');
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
uniform sampler2D uPanorama;
uniform float uMedia;
uniform float uLight;
uniform float uStudy; // art-only: chamber, vastness, continuity, original purple
uniform float uTravel;  // translation of the camera along the gallery
uniform vec4 uTemporal; // center, radius, progress in GL pixels
uniform float uBallBack; // 1: playground slime behind gallery destinations
uniform vec4 uWave[${WAVES}]; // world x, depth z, age (s), amplitude
uniform vec4 uOrb[${ORBS}];   // screen x, y, radius px, depth z
uniform vec4 uOrbD[${ORBS}];  // squash x, squash y, glow, wobble
uniform vec4 uOrbF[${ORBS}];  // world x, depth z, floor screen y, identity
uniform vec4 uOrbM[${ORBS}]; // membrane half extents, corner, opening
uniform vec2 uOrbMC[${ORBS}]; // membrane center
uniform vec4 uOrbK[${ORBS}];  // directional dent: unit direction (centre to contact) x, y, depth, sharpness
uniform vec3 uOrbA[${ORBS}];
uniform vec3 uOrbB[${ORBS}];
uniform vec4 uShock;    // screen x, y, age (s), strength
uniform vec4 uFlood;    // rgb, amount
uniform vec4 uFloodC;   // screen x, y, radius px, unused
uniform vec4 uCharR;    // reflection texture rect (GL px): x, y, w, h
uniform vec4 uFighter;  // screen x, feet y, presence, relative actor scale
uniform sampler2D uChar;
// Slime bubble (slime.js): a soft body whose outline is r(θ)=R0(1+a0+Σ a_k cos kθ + b_k sin kθ), k=2..6.
${paired(`uniform vec4 uBub;      // screen x, centre y, R0 px, presence
uniform vec4 uBub2;     // seam copy x offset px, copy presence, floor screen y under it, height above floor (R0 units)
uniform vec4 uBubM[3];  // (a2,b2,a3,b3) (a4,b4,a5,b5) (a6,b6,a0,internal spin)
uniform vec4 uBubE;     // internal disturbance, number alpha, streak ended 0..1, hit pulse`)}

uniform sampler2D uNum;
uniform sampler2D uNumTwin; // the streak number, drawn once per change

// The original (1.50) purple room: an indigo-black zenith, a violet-magenta key glow on the horizon behind
// the play area and a small peach core. The 1.51+ cool/warm fields remain as slow flank light.
const vec3 ZENITH=vec3(0.016,0.014,0.042);
const vec3 DEEP=vec3(0.040,0.031,0.098);
const vec3 VIOLET=vec3(0.36,0.20,0.55);
const vec3 MAGENTA=vec3(0.62,0.26,0.48);
const vec3 PEACH=vec3(1.0,0.70,0.55);
const vec3 CYAN=vec3(0.26,0.66,0.80);
const vec3 BLUE=vec3(0.24,0.34,0.80);
const vec3 SA=vec3(0.62,0.93,0.90);
const vec3 SB=vec3(0.30,0.20,0.62);
const float TAU=6.2831853;
float T(){return uCam2.z;}
float pz(float z){return uCam2.x/(uCam2.x+z);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
// A long, continuous chromatic cycle. The two colours breathe independently rather than rotating the entire hue wheel.
float season(){return 0.5+0.5*sin(T()*TAU/180.0*uCam2.w);}
vec3 coolLight(){return mix(CYAN,BLUE,season()*0.7);}
vec3 warmLight(){return mix(PEACH,MAGENTA,season()*0.7);}
vec3 key(){return mix(VIOLET,MAGENTA,0.45+.10*uLight)*(1.0+.07*uLight);}
vec3 horizon(float x){
  float u=(x-uCam.x-uCam2.y)/uRes.y;
  float lx=u+0.62,rx=u-0.60;
  float l=exp(-lx*lx*2.6),r=exp(-rx*rx*2.8);
  // the localized key light: brightest behind the play area, falling off toward the edges of the room
  return DEEP+key()*exp(-u*u*1.35)*0.46+PEACH*exp(-u*u*6.5)*0.12+coolLight()*l*0.09+warmLight()*r*0.10;
}
// Broad silk-like light sheets, with differing curvature and soft thickness. Their reflected image uses
// exactly this same field, so floor displacements actually bend the luminous bands.
vec3 sky(vec2 p){
  vec2 u=(p-vec2(uCam.x+uCam2.y,uCam.z))/uRes.y;
  float h=max(-u.y,0.0),t=T()*TAU/180.0*uCam2.w;
  vec3 c=mix(horizon(p.x),ZENITH,smoothstep(0.0,0.62,h));
  // the glow's vertical body: a low halo behind the spheres with a small warm core at the horizon
  c+=key()*exp(-(u.x*u.x*2.2+h*h*40.0))*0.42+PEACH*exp(-(u.x*u.x*9.0+h*h*160.0))*0.26;
  // Flowing light sheets, kept high in the room so they move behind the destinations rather than through them.
  float fade=smoothstep(0.17,0.30,h)*(1.0-smoothstep(0.62,0.85,h));
  float a=0.36+.012*uLight+0.060*sin(u.x*2.25+t*2.0)+0.030*sin(u.x*5.2-t*3.0);
  float b=0.50+0.075*sin(u.x*1.65-t*2.0+1.4)+0.035*sin(u.x*4.4+t*2.0);
  float d1=(h-a)/0.060,d2=(h-b)/0.095;
  float ribbon1=exp(-d1*d1),ribbon2=exp(-d2*d2);
  float veil=0.5+0.5*sin(u.x*1.8+t*2.0);
  c+=mix(coolLight(),VIOLET,0.35)*ribbon1*fade*(0.09+0.09*veil);
  c+=mix(warmLight(),MAGENTA,0.35)*ribbon2*fade*(0.07+0.09*(1.0-veil));
#ifndef LOW
  float c3=0.60+0.045*sin(u.x*3.1+t*3.0+1.7);
  float d3=(h-c3)/0.034;
  c+=VIOLET*exp(-d3*d3)*fade*0.07;
#endif
  // A broad, curved change in illumination suggests the upper field continues overhead.
  float canopy=h-.52+.047*u.x*u.x+.018*sin(u.x*1.4+t);
  c+=mix(VIOLET,coolLight(),.30)*exp(-canopy*canopy*62.0)*.045;
#ifdef PANORAMA
  if(uMedia>0.0){
    // Cylindrical azimuth and spherical elevation across a small field of an immense panorama.
    float yaw=atan(u.x,1.20)+uTravel*.00009;
    float pitch=atan(h,sqrt(1.44+u.x*u.x));
    vec2 uv=vec2(fract(.5+yaw/TAU),clamp(.50-pitch/3.14159265,0.0,1.0));
    c=mix(c,texture2D(uPanorama,uv).rgb,uMedia*smoothstep(.0,.12,h));
  }
#endif
  if(uStudy>2.5)return c; // original pre-study purple light field
  // Large architectural illumination field. Same sky function feeds the mirror,
  // so the curved volume is reflected by the existing physical ripple surface.
  float vast=step(.5,uStudy)*(1.0-step(1.5,uStudy));
  float continuous=step(1.5,uStudy);
  vec3 tint=mix(vec3(.40,.37,.46),vec3(.25,.34,.56),vast);
  tint=mix(tint,vec3(.27,.46,.47),continuous);
  float arch=h-(.37+.24*vast)+(.23-.125*vast)*u.x*u.x;
  float shell=exp(-arch*arch*(30.0+10.0*vast));
  float shoulder=exp(-pow(abs(arch+.07),2.0)*12.0);
  vec2 areaP=vec2(u.x*.85+.16,h-.22);
  float area=exp(-dot(areaP*areaP,vec2(1.5,7.0)));
  float enclosed=1.0-smoothstep(.04,.24,arch);
  float gray=dot(c,vec3(.2126,.7152,.0722));
  c=mix(c,vec3(gray),.46+.20*continuous)*.73;
  c+=tint*(.12*area+(.25*shell+.035*shoulder)*(1.0-.83*continuous)+.065*enclosed)*(1.0+.12*uLight);
  // Chamber control: a readable luminous shell, directional warmth and a darker upper envelope.
  // The same sky function is sampled in floor reflections. No extra rendering pass.
  float chamber=1.0-step(.5,uStudy);
  float shellEdge=exp(-pow(abs(arch+.018)/.026,2.0));
  float shellSoft=exp(-pow(abs(arch+.035)/.085,2.0));
  float upper=smoothstep(.015,.15,arch);
  float sideLight=exp(-pow(abs(u.x+.42)/.85,2.0)-pow(abs(h-.27)/.30,2.0));
  c=mix(c,c*.68,chamber*upper*.70);
  c+=chamber*(vec3(.69,.55,.64)*(.090*shellEdge+.064*shellSoft)+vec3(.58,.40,.30)*sideLight*.080)*(1.0+.08*uLight);
  return c;
}

// Ripple field on the floor plane: bounded packets that travel, overlap and fade. Returns height and slope.
vec4 waves(vec2 q,vec2 p){
  vec3 acc=vec3(0.0);
  float crest=0.0;
  for(int i=0;i<WAVE_N;i++){
    vec4 w=uWave[i];
    if(w.w<=0.0)continue;
    float lam=20.0+36.0*min(w.w,1.6);
    vec2 d=q-w.xy; float r=length(d)+0.001;
    float x=(r-w.z*380.0)/lam;
    if(abs(x)>3.0)continue;
    float env=exp(-1.7*x*x)*exp(-w.z*0.42)/(1.0+r/(6.0*lam));
    float ph=6.2831853*x;
    float hgt=w.w*sin(ph)*env;
    crest=max(crest,clamp(abs(hgt)*2.8,0.0,1.0));
    float dr=w.w*env*(cos(ph)*6.2831853-sin(ph)*3.4*x)/lam;
    acc+=vec3(hgt,dr*d/r);
  }
  return vec4(acc,crest);
}

// Shared liquid material for the destinations and the bubble, so every soft body in the room is one
// substance under one light. q: unit-disc material coordinates (they deform with the outline), n: normal.
// Internal pigment lobes keep the 1.51+ continuous colour movement; the 1.50 sculpting returns as wrap-lit
// key light from the upper left, a purple bounce from the glowing floor, and a transmitted rim.
vec3 liquid(vec3 n,vec2 q,vec3 A,vec3 B,float id,float glow,float stir,float spin){
  float t=T()*TAU/180.0*uCam2.w+stir;
  float cs=cos(spin),sn=sin(spin);
  vec2 r=vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y);
  vec2 p1=vec2(0.38*sin(t*5.0+id),-0.27+0.26*cos(t*4.0+id));
  vec2 p2=vec2(-0.40*cos(t*4.0+id),0.32*sin(t*3.0-id)+0.25);
  vec2 p3=vec2(0.42*cos(t*3.0+id+2.0),0.33*sin(t*5.0+id));
  vec2 q1=r-p1,q2=r-p2,q3=r-p3;
  float l1=exp(-dot(q1,q1)*3.5),l2=exp(-dot(q2,q2)*2.8),l3=exp(-dot(q3,q3)*3.8);
  vec3 pearl=mix(A,vec3(1.0,0.97,0.94),0.50);
  vec3 accent=mix(A.gbr,A,0.30);
  vec3 col=mix(B*0.92,A,0.30+0.68*l1);
  col=mix(col,accent,l2*0.72);
  col=mix(col,pearl,l3*0.47);
  vec3 L=normalize(vec3(-0.45,-0.62,0.65));
  float dif=clamp((dot(n,L)+0.45)/1.45,0.0,1.0);
  col*=0.46+0.66*dif;
  float under=clamp(n.y,0.0,1.0);
  col+=key()*under*under*0.20;
  float rim=pow(1.0-n.z,2.2);
  col+=mix(A,pearl,0.4)*rim*0.26;
  col+=A*glow*(0.15+0.40*l1);
  return col;
}
// A broad highlight that drifts slowly across the surface (no hard specular dot: that reads as plastic).
float sheen(vec3 n,float id){
  float t=T()*uCam2.w;
  vec3 H=normalize(vec3(-0.22+0.10*sin(t*0.37+id),-0.40+0.07*cos(t*0.29+id*1.3),1.0));
  return pow(max(dot(n,H),0.0),16.0)*0.17;
}
vec2 cm(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}

// One target sphere. refl=1 evaluates its mirror image in the floor (softer, inverted lighting).
float roundedBox(vec2 d,vec2 h,float r){vec2 q=abs(d)-h+r;return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r;}
vec4 orb(vec2 p,vec4 o,vec4 dd,vec4 of,vec4 dk,vec3 A,vec3 B,vec4 mem,vec2 mc,float refl){
  if(mem.w>0.001){
    vec2 d=p-mc;if(refl>0.5)d.y=2.0*of.z-p.y-mc.y;
    float sd=roundedBox(d,mem.xy,mem.z);
    if(sd>2.0)return vec4(0.0);
    float alpha=1.0-smoothstep(-1.4,0.5,sd);
    // Same portal-derived thickness as membraneGeometry, including reflection pass.
    float rim=min(o.z*(1.0+0.50*mem.w)/(1.0+0.38*mem.w)*0.18,min(min(mem.x,mem.y)*0.17,mem.z*0.40))*mem.w;
    float innerSD=roundedBox(d,mem.xy-vec2(rim),max(0.0,mem.z-rim*0.55));
    vec2 q=clamp(d/mem.xy,-1.0,1.0);vec2 grad=vec2(roundedBox(d+vec2(1.,0.),mem.xy,mem.z)-sd,roundedBox(d+vec2(0.,1.),mem.xy,mem.z)-sd);
    float edge=clamp(1.0+2.0*sd/max(1.0,innerSD-sd),-1.0,1.0);vec2 u=length(grad)>0.001?normalize(grad):vec2(0.0,1.0);
    vec3 n=vec3(u*edge,sqrt(max(0.0,1.0-edge*edge)));
    vec3 col=liquid(n,q,A,B,of.w*1.31,dd.z,0.0,0.0)+vec3(1.0,0.96,0.98)*sheen(n,of.w*1.31);
    col*=0.76+0.24*n.z;col+=mix(A,vec3(1.0,0.96,0.94),0.55)*pow(n.z,3.0)*0.11;
    float inside=(1.0-smoothstep(-1.0,1.0,innerSD))*mem.w;
    col=mix(col,vec3(0.055,0.047,0.086),inside);
    if(refl>0.5)col*=0.72;
    return vec4(col,alpha);
  }
  vec2 c=o.xy;
  if(refl>0.5)c.y=2.0*of.z-c.y;
  vec2 d=(p-c)/o.z;
  if(refl>0.5)d.y=-d.y;
  // Reject outside the small footprint before evaluating material or deformation.
  if(dot(d,d)>2.9)return vec4(0.0);
  d/=dd.xy;
  float r=length(d);
  vec2 u=r>0.0001?d/r:vec2(1.0,0.0);
  float id=of.w*1.31,tm=T()*uCam2.w;
  // Organic silhouette (no atan): 1.6% breathing and slow, asymmetric low-order waves, plus the strike's
  // directional dent (compression on the struck side, the volume bulging gently elsewhere).
  vec2 z2=vec2(u.x*u.x-u.y*u.y,2.0*u.x*u.y),z3=cm(z2,u);
  float R=1.0+0.016*sin(tm*1.6+id);
  R+=0.020*(z2.x*sin(tm*0.70+id)+z2.y*cos(tm*0.53+id*1.7))+0.012*(z3.x*sin(tm*0.90+id*2.3)+z3.y*cos(tm*0.61+id));
  R-=dk.z*(exp((dot(u,dk.xy)-1.0)*dk.w)-0.16);
  R+=dd.w*(z2.x*0.65+z2.y*0.35);
  float rr=r/R;
  float aa=refl>0.5?0.32:2.0/max(o.z,1.0);
  float alpha=1.0-smoothstep(1.0-aa,1.0,rr);
  float glow=dd.z;
  if(alpha<=0.0){
    if(refl>0.5)return vec4(0.0);
    return vec4(A*exp(-max(rr-1.0,0.0)*8.0)*(0.025+0.13*glow),0.0);
  }
  vec2 dn=u*min(rr,1.0);
  vec3 n=vec3(dn,sqrt(max(1.0-dot(dn,dn),0.0)));
  vec3 col=liquid(n,dn,A,B,id,glow,0.0,0.0)+vec3(1.0,0.96,0.98)*sheen(n,id)*(1.0-refl*0.8);
  if(refl>0.5)col*=0.72;
  return vec4(col,alpha);
}

// The bubble's outline radius (fraction of R0) and its angular derivative, from complex powers of the
// direction: no trigonometry per fragment.
${paired(`float bubR(vec2 u,out float dR){
  vec2 z2=vec2(u.x*u.x-u.y*u.y,2.0*u.x*u.y),z3=cm(z2,u),z4=cm(z2,z2),z5=cm(z4,u),z6=cm(z3,z3);
  vec4 m0=uBubM[0],m1=uBubM[1],m2=uBubM[2];
  dR=2.0*(m0.y*z2.x-m0.x*z2.y)+3.0*(m0.w*z3.x-m0.z*z3.y)+4.0*(m1.y*z4.x-m1.x*z4.y)+5.0*(m1.w*z5.x-m1.z*z5.y)+6.0*(m2.y*z6.x-m2.x*z6.y);
  return 1.0+m2.z+m0.x*z2.x+m0.y*z2.y+m0.z*z3.x+m0.w*z3.y+m1.x*z4.x+m1.y*z4.y+m1.z*z5.x+m1.w*z5.y+m2.x*z6.x+m2.y*z6.y;
}
// The slime bubble at centre c. refl=1 is its floor image (c already mirrored by the caller).
vec4 bubble(vec2 p,vec2 c,float refl){
  vec2 d=(p-c)/uBub.z;
  if(refl>0.5)d.y=-d.y;
  float l2=dot(d,d);
  if(l2>2.6)return vec4(0.0);
  float l=sqrt(l2);vec2 u=l>0.0001?d/l:vec2(1.0,0.0);
  float dR;float R=bubR(u,dR);float rho=l/R;
  float aa=refl>0.5?0.30:1.7/max(uBub.z,1.0);
  float alpha=1.0-smoothstep(1.0-aa,1.0,rho);
  float e=uBubE.x;
  if(alpha<=0.0){
    if(refl>0.5)return vec4(0.0);
    return vec4(SA*exp(-max(rho-1.0,0.0)*9.0)*(0.02+0.05*e),0.0);
  }
  // The normal bends with the outline: a dent faces its shading toward the contact, so light, rim and
  // reflection all follow the deformation.
  vec2 tg=vec2(-u.y,u.x),q=u*min(rho,1.0);
  vec2 nxy=q*0.97-tg*(dR/R)*rho*rho*0.5;
  vec3 n=normalize(vec3(nxy,sqrt(max(1.0-dot(nxy,nxy),0.04))));
  float spin=uBubM[2].w;
  vec3 col=liquid(n,q,SA,SB,7.3,0.10+0.30*e+0.25*uBubE.w,e*2.2+spin*0.15,spin);
  if(refl<0.5&&uBubE.y>0.0){
    // The streak number is inside the material: drawn in unit-disc space (so it stretches, compresses
    // and shifts with the outline), bent slightly by the surface, and clipped by the silhouette itself.
    // It is a denser pigment suspended in the body (deep violet against the pale gel), so it stays
    // readable through the colour currents; when a streak ends it cools and thins before returning to 0.
    vec2 nu=vec2(0.5)+q*0.55+n.xy*0.03;
    float num=texture2D(uNum,nu).a;
    vec3 ink=mix(vec3(0.17,0.08,0.34),vec3(0.22,0.22,0.40),uBubE.z)+SB*0.12*uBubE.w;
    float depth=0.55+0.45*n.z;
    col=mix(col,ink,num*uBubE.y*0.86*depth*(1.0-0.25*uBubE.z));
    col+=SA*num*uBubE.w*0.10;
  }
  col+=vec3(1.0,0.97,0.98)*sheen(n,7.3)*(1.0-refl*0.8);
  if(refl>0.5)col*=0.7;
  return vec4(col,alpha);
}`)}



vec3 floorShade(vec2 p){
  float k=max(0.004,(p.y-uCam.z)/max(1.0,uCam.y-uCam.z));
  float z=uCam2.x*(1.0/k-1.0);
  float wx=600.0+(p.x-uCam.x)/(uCam.w*k);
  vec2 q=vec2(wx,z);
  vec4 wv=waves(q,p);
  vec2 slope=wv.yz;
  // the mirror: reflections are displaced by the surface slope (true optical response, not drawn rings)
  vec2 off=vec2(slope.x,slope.y*1.9)*uCam.w*k*43.0;
  vec2 rp=vec2(p.x,2.0*uCam.z-p.y)+off;
  vec3 refl=sky(rp);
  if(uBallBack>0.5){
${paired(`  if(uBub.w>0.0&&p.y>uBub2.z){
    float dy=p.y-uBub2.z,fade=exp(-dy/(uBub.z*2.6))*0.8;
    vec4 bb=bubble(p+off*1.2,vec2(uBub.x,2.0*uBub2.z-uBub.y),1.0);
    refl=mix(refl,bb.rgb*1.1,bb.a*fade*uBub.w);
    if(uBub2.y>0.0){bb=bubble(p+off*1.2,vec2(uBub.x+uBub2.x,2.0*uBub2.z-uBub.y),1.0);refl=mix(refl,bb.rgb*1.1,bb.a*fade*uBub2.y);}
  }
`)}
  }
  for(int i=0;i<${ORBS};i++){
    vec4 o=orb(p+off,uOrb[i],uOrbD[i],uOrbF[i],uOrbK[i],uOrbA[i],uOrbB[i],uOrbM[i],uOrbMC[i],1.0);
    float dy=p.y-uOrbF[i].z;
    refl=mix(refl,o.rgb*1.15,o.a*step(0.0,dy)*0.85*exp(-dy/(uOrb[i].z*3.2)));
  }
  if(uBallBack<=0.5){
${paired(`  if(uBub.w>0.0&&p.y>uBub2.z){
    float dy=p.y-uBub2.z,fade=exp(-dy/(uBub.z*2.6))*0.8;
    vec4 bb=bubble(p+off*1.2,vec2(uBub.x,2.0*uBub2.z-uBub.y),1.0);
    refl=mix(refl,bb.rgb*1.1,bb.a*fade*uBub.w);
    if(uBub2.y>0.0){bb=bubble(p+off*1.2,vec2(uBub.x+uBub2.x,2.0*uBub2.z-uBub.y),1.0);refl=mix(refl,bb.rgb*1.1,bb.a*fade*uBub2.y);}
  }
`)}
  }
  // the fighter's reflection, sampled from the crisp 2D render and bent by the same slope
  if(p.y>uFighter.y&&uFighter.z>0.0){
    vec2 cp=vec2(p.x,2.0*uFighter.y-p.y)+off*1.4;
    vec2 cu=(cp-uCharR.xy)/uCharR.zw;
    if(cu.x>0.0&&cu.x<1.0&&cu.y>0.0&&cu.y<1.0){
      vec4 ch=texture2D(uChar,cu);
      float fade=exp(-(p.y-uFighter.y)/(uCam.w*46.0));
      refl=mix(refl,ch.rgb*0.7,ch.a*fade*0.62);
    }
  }
  float graze=clamp(1.0-k*0.55,0.0,1.0);
  float fres=0.30+0.56*graze*graze;
  fres*=mix(.88,1.0,step(.5,uStudy));
  vec3 base=mix(vec3(0.018,0.015,0.044),vec3(0.032,0.025,0.074),graze);
  vec3 material=mix(vec3(.045,.040,.052),vec3(.036,.054,.088),step(.5,uStudy));
  material=mix(material,vec3(.050,.086,.090),step(1.5,uStudy));
  if(uStudy>2.5){fres=0.3+0.62*graze*graze;}
  else{base=mix(base,material,.70);}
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
  vec2 g=(q+slope*46.0)/28.0;
  g.x+=uTravel/28.0;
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
  // The floor grid is always legible at rest (a quiet structural lattice under the purple key light) and
  // waves brighten and bend it further.
  float near=0.6+0.4*graze;
  col+=mix(coolLight(),warmLight(),0.35)*(dotm*(0.05+energy*0.48)+lattice*(0.085*near+energy*0.30)+contour*energy*0.045)*dist;
  // Soft light below the reflective surface has a longer falloff than a surface marking.
  float sublight=exp(-abs(z-340.0)/580.0);
  col+=mix(VIOLET,coolLight(),.42)*sublight*(.018+.018*graze);
  // glints where the surface tilts toward the horizon light
  col+=mix(PEACH,MAGENTA,0.3)*pow(clamp(-slope.y*7.0,0.0,1.0),2.0)*0.2*dist+CYAN*pow(clamp(slope.y*7.0,0.0,1.0),2.0)*0.06*dist;
  // contact shadows: the fighter, and the bubble (wider and fainter as it rises, flattened under a landing)
  vec2 cs=(p-uFighter.xy)/(vec2(26.0,5.0)*uCam.w*max(.05,uFighter.w));
  col*=1.0-0.55*uFighter.z*exp(-dot(cs,cs));
${paired(`  if(uBub.w>0.0){
    float hb=uBub2.w,spread=1.0+hb*0.22;
    vec2 bs=(p-vec2(uBub.x,uBub2.z))/(vec2(1.15,0.22)*uBub.z*spread);
    float sh=0.62*exp(-hb*0.5)*exp(-dot(bs,bs));
    // the bubble's own transmitted light on the floor just beyond the shadow
    vec2 bp=(p-vec2(uBub.x,uBub2.z))/(vec2(2.4,0.55)*uBub.z*spread);
    col=col*(1.0-sh*uBub.w)+SA*exp(-dot(bp,bp))*0.035*(1.0+uBubE.x)*exp(-hb*0.35)*uBub.w;
    if(uBub2.y>0.0){bs.x=(p.x-uBub.x-uBub2.x)/(1.15*uBub.z*spread);col*=1.0-0.62*exp(-hb*0.5)*exp(-dot(bs,bs))*uBub2.y;}
  }
`)}
  // atmospheric depth toward the horizon
  float fog=1.0-exp(-max(z,0.0)/1500.0);
  col=mix(col,horizon(p.x)*0.9,fog*0.85);
  // Moving grid cells remain legible in the distance, without drawn screen-space rings.
  col+=mix(coolLight(),warmLight(),.35)*(lattice*.23+dotm*.12)*energy*max(.42,dist);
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
  vec3 col=p.y<uCam.z?sky(sp):mix(sky(vec2(sp.x,uCam.z)),floorShade(sp),smoothstep(0.0,12.0*uCam.w,p.y-uCam.z));
  // Playground bodies are farther away than every gallery destination.
  if(uBallBack>0.5){
${paired(`  if(uBub.w>0.0){
    vec4 b=bubble(sp,uBub.xy,0.0);
    col+=b.rgb*(1.0-b.a)*step(b.a,0.0)*uBub.w;
    col=mix(col,b.rgb,b.a*uBub.w);
    if(uBub2.y>0.0){b=bubble(sp,uBub.xy+vec2(uBub2.x,0.0),0.0);col=mix(col,b.rgb,b.a*uBub2.y);}
  }
`)}
  }
  // spheres, far to near (sorted on the CPU)
  for(int i=0;i<${ORBS};i++){
    vec4 o=orb(sp,uOrb[i],uOrbD[i],uOrbF[i],uOrbK[i],uOrbA[i],uOrbB[i],uOrbM[i],uOrbMC[i],0.0);
    col+=o.rgb*(1.0-o.a)*step(o.a,0.0);
    col=mix(col,o.rgb,o.a);
  }
  // A ball in the gallery still draws in front of its own destinations.
  if(uBallBack<=0.5){
${paired(`  if(uBub.w>0.0){
    vec4 b=bubble(sp,uBub.xy,0.0);
    col+=b.rgb*(1.0-b.a)*step(b.a,0.0)*uBub.w;
    col=mix(col,b.rgb,b.a*uBub.w);
    if(uBub2.y>0.0){b=bubble(sp,uBub.xy+vec2(uBub2.x,0.0),0.0);col=mix(col,b.rgb,b.a*uBub2.y);}
  }
`)}
  }
  // the chosen destination floods the room with its colour during the hand-off
  if(uFlood.a>0.0){
    float fd=length(p-uFloodC.xy)-uFloodC.z;
    col=mix(col,uFlood.rgb,uFlood.a*(0.35+0.65*(1.0-smoothstep(-uRes.y*0.2,uRes.y*0.12,fd))));
  }
  // gentle vignette, filmic shoulder and dither (no banding in the dark gradients)
  vec2 v=(p/uRes-0.5)*vec2(1.0,1.15);
  col*=1.0-dot(v,v)*0.55;
  col=col/(1.0+col*0.22);
  col=pow(max(col,0.0),vec3(0.94));
  col+=(hash(p)-0.5)/255.0;
  // The same invert(90%) sepia(28%) hue-rotate(192deg) as Still Hour.
  // Evaluate directly on the native background rather than reading it back.
  if(uTemporal.w>0.0){
    float cover=uTemporal.w>=1.0?1.0:1.0-smoothstep(uTemporal.z-.65,uTemporal.z+.65,length(p-uTemporal.xy));
    vec3 a=vec3(.9)-clamp(col,0.0,1.0)*.8;
    vec3 b=clamp(vec3(dot(a,vec3(.83004,.21532,.05292)),dot(a,vec3(.09772,.91208,.04704)),dot(a,vec3(.07616,.14952,.75668))),0.0,1.0);
    float co=-.9781476,si=-.2079117;
    vec3 hue=vec3(dot(b,vec3(.213+.787*co-.213*si,.715-.715*co-.715*si,.072-.072*co+.928*si)),dot(b,vec3(.213-.213*co+.143*si,.715+.285*co+.140*si,.072-.072*co-.283*si)),dot(b,vec3(.213-.213*co-.787*si,.715-.715*co+.715*si,.072+.928*co+.072*si)));
    col=mix(col,clamp(hue,0.0,1.0),cover);
  }
  gl_FragColor=vec4(col,1.0);
}`;

  let numTex = null, numKey = "", twinTex=null,twinKey="";
  let cv = null, gl = null, prog = null, buf = null, tex = null, U = null, failed = false, lost = false, visible = false;
  let q = 0.70, ema = 16.7, slow = 0, fast = 0, lastNow = 0, frames = 0, skip = false;
  const stats = { frames: 0, q: 0, ema: 0, w: 0, h: 0, tier: 0, fallback: false, reason: "" };
  const wv = new Float32Array(WAVES * 4), ob = new Float32Array(ORBS * 4), od = new Float32Array(ORBS * 4),
    om = new Float32Array(ORBS * 4), omc = new Float32Array(ORBS * 2), of = new Float32Array(ORBS * 4), ok = new Float32Array(ORBS * 4), bm = new Float32Array(12), oa = new Float32Array(ORBS * 3), obb = new Float32Array(ORBS * 3);
  const qMin = 0.40, qMax = 1.0;

  function forced() { try { return new URLSearchParams(g.location.search).get("ncgl") === "0"; } catch (e) { return false; } }
  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) { const e = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error(e); }
    return s;
  }
  // Tier 0 is the full environment; tier 1 (LOW) drops the secondary reflections and half the wave packets.
  // The lighter program is compiled only if a machine cannot hold frame rate at the lowest resolution.
  let tier = 0; const progs = Array(4).fill(null);
  function program(t,panorama=false) {
    const index=t+(panorama?2:0);
    if (progs[index]) return progs[index];
    const vs = compile(gl.VERTEX_SHADER, VS), fs = compile(gl.FRAGMENT_SHADER, (t ? "#define LOW\n" : "") + (panorama ? "#define PANORAMA\n" : "") + FS);
    const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, fs); gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (const n of ["uRes", "uTemporal", "uCam", "uCam2", "uTravel", "uBallBack", "uLight", "uStudy", "uMedia", "uPanorama", "uWave", "uOrb", "uOrbD", "uOrbF", "uOrbM", "uOrbMC", "uOrbK", "uOrbA", "uOrbB", "uShock", "uFlood", "uFloodC", "uCharR", "uFighter", "uChar", "uBub", "uBub2", "uBubM", "uBubE", "uNum"]) u[n] = gl.getUniformLocation(p, n);
    for(const n of ["uBubTwin","uBubTwin2","uBubTwinM","uBubTwinE","uNumTwin"])u[n]=gl.getUniformLocation(p,n);
    gl.useProgram(p);gl.uniform1i(u.uPanorama,3);gl.uniform1i(u.uNumTwin,2); gl.uniform1i(u.uChar, 0); gl.uniform1i(u.uNum, 1);
    // Draw once now so the driver finishes compiling before the player can interact.
    gl.viewport(0, 0, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
    return progs[index] = { p, u };
  }
  function setup() {
    progs.fill(null);
    FT.NonCannonProjection?.reset();
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    // The bubble's number: re-uploaded only when its text or transition changes.
    numTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, numTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); numKey = "";
    twinTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, twinTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); twinKey = "";
    gl.activeTexture(gl.TEXTURE0);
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
      cv.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; prog = buf = tex = numTex = null; progs.fill(null); });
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
      if(!(w.amp>0)||!(w.age>=0)||w.age>8)continue;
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
    skip = s.idle&&!s.temporal ? !skip : false;
    if (skip && visible) return true;
    const cssW = cv.clientWidth || g.innerWidth, cssH = cv.clientHeight || g.innerHeight;
    const W = Math.max(2, Math.round(cssW * q)), H = Math.max(2, Math.round(cssH * q));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    if (!visible) { cv.style.display = "block"; visible = true; }
    const k = W / s.W, c = s.cam;
    const media=FT.NonCannonProjection;
    let opacity=media?.bind(gl,now/1000)||0;
    let selected;
    try{selected=program(tier,opacity>0);}
    catch(error){
      if(!opacity)throw error;
      media.set(null);media.state.error=String(error.message||error);
      opacity=0;selected=program(tier);
    }
    prog=selected.p;U=selected.u;
    gl.viewport(0, 0, W, H); gl.useProgram(prog);
    gl.uniform2f(U.uRes, W, H);
    const tm=s.temporal;gl.uniform4f(U.uTemporal,(tm?.cx||0)*k,(tm?.cy||0)*k,(tm?.radius||0)*k,tm?.progress||0);
    gl.uniform4f(U.uCam, c.cx * k, c.oy * k, c.hy * k, c.S * k);
    gl.uniform4f(U.uCam2, c.F, s.parallax * k, s.time, s.motion);
    if(opacity)gl.uniform1f(U.uMedia,opacity);
    gl.uniform1f(U.uLight,s.light||0);
    gl.uniform1f(U.uStudy,s.study||0);
    gl.uniform1f(U.uTravel,(s.cameraX??600)-600);
    packWaves(s.waves, wv);
    for (let i = 0; i < ORBS; i++) {
      const o = s.orbs[i] || {sx:-100000,sy:-100000,r:1,z:0,sqx:1,sqy:1,glow:0,wob:0,wx:-100000,fy:-100000,id:i,ca:[0,0,0],cb:[0,0,0]}, j = i * 4;
      ob[j] = o.sx * k; ob[j + 1] = o.sy * k; ob[j + 2] = o.r * k; ob[j + 3] = o.z;
      const m=o.membrane;om[j]=(m?.hw||0)*k;om[j+1]=(m?.hh||0)*k;om[j+2]=(m?.corner||0)*k;om[j+3]=m?.open||0;omc[i*2]=(m?.x||0)*k;omc[i*2+1]=(m?.y||0)*k;
      od[j] = o.sqx; od[j + 1] = o.sqy; od[j + 2] = o.glow; od[j + 3] = o.wob;
      ok[j] = o.kx || 0; ok[j + 1] = o.ky || 0; ok[j + 2] = o.dent || 0; ok[j + 3] = o.sharp || 4;
      of[j] = o.wx; of[j + 1] = o.z; of[j + 2] = o.fy * k; of[j + 3] = o.id;
      oa[i * 3] = o.ca[0]; oa[i * 3 + 1] = o.ca[1]; oa[i * 3 + 2] = o.ca[2];
      obb[i * 3] = o.cb[0]; obb[i * 3 + 1] = o.cb[1]; obb[i * 3 + 2] = o.cb[2];
    }
    gl.uniform4fv(U.uWave, wv); gl.uniform4fv(U.uOrb, ob); gl.uniform4fv(U.uOrbD, od); gl.uniform4fv(U.uOrbF, of); gl.uniform4fv(U.uOrbK, ok); gl.uniform4fv(U.uOrbM, om); gl.uniform2fv(U.uOrbMC, omc);
    gl.uniform3fv(U.uOrbA, oa); gl.uniform3fv(U.uOrbB, obb);
    const sh = s.shock; gl.uniform4f(U.uShock, sh.x * k, sh.y * k, sh.age, sh.amp);
    gl.uniform4f(U.uFlood, s.flood[0], s.flood[1], s.flood[2], s.flood[3]);
    gl.uniform4f(U.uFloodC, s.floodAt[0] * k, s.floodAt[1] * k, s.floodAt[2] * k, 0);
    const f = s.fighter; gl.uniform4f(U.uFighter, f.x * k, f.y * k, f.on, f.scale||1);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    if (s.charCanvas && f.on) {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s.charCanvas);
      const r = s.charRect; gl.uniform4f(U.uCharR, r.x * k, r.y * k, r.w * k, r.h * k);
    }
    /* s.bub: {on, x, y, r (2D px), copyDx, copyOn, floorY, height (R0 units), m[12], energy, numA, ended, pulse, canvas, key} */
    function uploadBall(b,twin){
      const unit=twin?gl.TEXTURE2:gl.TEXTURE1, texture=twin?twinTex:numTex;
    if (b && b.on > 0) {
      gl.uniform4f((twin?U.uBubTwin:U.uBub), b.x * k, b.y * k, b.r * k, b.on);
      gl.uniform4f((twin?U.uBubTwin2:U.uBub2), b.copyDx * k, b.copyOn, b.floorY * k, b.height);
      for (let i = 0; i < 12; i++) bm[i] = b.m[i];
      gl.uniform4fv((twin?U.uBubTwinM:U.uBubM), bm); gl.uniform4f((twin?U.uBubTwinE:U.uBubE), b.energy, b.numA, b.ended, b.pulse);
      if (b.canvas && b.key !== (twin?twinKey:numKey)) {
        gl.activeTexture(unit); gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b.canvas); if(twin)twinKey=b.key;else numKey=b.key;
        gl.activeTexture(gl.TEXTURE0);
      }
      gl.activeTexture(unit); gl.bindTexture(gl.TEXTURE_2D, texture); gl.activeTexture(gl.TEXTURE0);
    } else gl.uniform4f((twin?U.uBubTwin:U.uBub), 0, 0, 1, 0);
    }
    gl.uniform1f(U.uBallBack,s.ballBack?1:0);
    uploadBall(s.bub,false);uploadBall(s.twin,true);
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
    if (gl && !gl.isContextLost()) { for (const P of progs) if (P) gl.deleteProgram(P.p); gl.deleteBuffer(buf); gl.deleteTexture(tex); if (numTex) gl.deleteTexture(numTex);if(twinTex)gl.deleteTexture(twinTex);FT.NonCannonProjection?.release(gl); }
    progs.fill(null);
    cv?.remove(); cv = gl = prog = buf = tex = numTex = null; numKey = ""; visible = false; failed = false;
  }
  FT.NonCannonGL = { frame, hide, available, setQuality, setTier, destroy, stats, bench, packWaves, get canvas() { return cv; }, get visible() { return visible; }, rgb };
})(globalThis);
