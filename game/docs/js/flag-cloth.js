/* Cosmetic 3D cloth, simulated at 60 Hz in art pixels. The pole stays a rigid
   gameplay object; none of this solver is sent over the network or used for hits. */
(function(g){
  'use strict';
  const FT=g.FT, COLS=8, ROWS=6, W=26, H=19, STEP=1/60;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), id=(u,v)=>v*COLS+u;
  const links=[];
  for(let v=0;v<ROWS;v++)for(let u=0;u<COLS;u++){
    for(const [du,dv,k] of [[1,0,1],[0,1,1],[1,1,.72],[-1,1,.72],[2,0,.12],[0,2,.14]]){
      if(u+du<0||u+du>=COLS||v+dv>=ROWS)continue;
      links.push([id(u,v),id(u+du,v+dv),Math.hypot(du*W/(COLS-1),dv*H/(ROWS-1)),k]);
    }
  }
  function create(){return {nodes:null,time:null,acc:0,phase:0,root:null,target:null};}
  function init(s,x,y,dir){
    s.nodes=[];
    for(let v=0;v<ROWS;v++)for(let u=0;u<COLS;u++){
      const q=u/(COLS-1), X=x+dir*W*q*.89,Y=y+H*v/(ROWS-1)+5*q*q,Z=Math.sin(q*7+v*.25)*3*q;
      s.nodes.push({x:X,y:Y,z:Z,ox:X,oy:Y,oz:Z,pin:u===0});
    }
    s.root=[x,y];s.target=[x,y];s.acc=0;s.phase=0;
  }
  function translate(s,dx,dy){for(const p of s.nodes){p.x+=dx;p.ox+=dx;p.y+=dy;p.oy+=dy;}}
  function pin(s,x,y){for(let v=0;v<ROWS;v++){const p=s.nodes[id(0,v)];p.x=p.ox=x;p.y=p.oy=y+H*v/(ROWS-1);p.z=p.oz=0;}}
  function solve(s,x,y,wind,dir,vx,vy){
    s.phase+=STEP;pin(s,x,y);
    for(let v=0;v<ROWS;v++)for(let u=1;u<COLS;u++){
      const p=s.nodes[id(u,v)], q=u/(COLS-1), phase=s.phase;
      // Air resistance acts in world space: the cloth lags behind the moving pole.
      // Gravity is independent of the pole; breeze and turbulence act in all three axes.
      const gust=wind*(.7+.3*Math.sin(phase*3.7+q*2+v*.21));
      const depth=(.16+wind*.2+Math.min(1,Math.hypot(vx,vy)*.07)*.22)*Math.sin(phase*9-q*5+v*.45);
      const dx=clamp((p.x-p.ox)*.88,-8,8),dy=clamp((p.y-p.oy)*.88,-8,8),dz=clamp((p.z-p.oz)*.86,-6,6);
      p.ox=p.x;p.oy=p.y;p.oz=p.z;
      p.x+=dx+dir*gust*(.65+.35*q);
      p.y+=dy+.18+wind*.07*Math.sin(phase*6-q*3+v*.3);
      p.z+=dz+depth*q-p.z*.018;
    }
    for(let pass=0;pass<9;pass++){
      for(let i=0;i<links.length;i++){
        const [a,b,len,k]=links[i],p=s.nodes[a],q=s.nodes[b];
        let dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z,d=Math.hypot(dx,dy,dz);
        if(d<1e-6)continue;
        const f=(d-len)/d*k, w=(p.pin?0:1)+(q.pin?0:1);if(!w)continue;
        dx*=f/w;dy*=f/w;dz*=f/w;
        if(!p.pin){p.x+=dx;p.y+=dy;p.z+=dz;}
        if(!q.pin){q.x-=dx;q.y-=dy;q.z-=dz;}
      }
      pin(s,x,y);
    }
    s.root=[x,y];
  }
  function update(s,{x,y,time,dt,frozen=false,wind=.16,dir=1,vx=0,vy=0}){
    if(!Number.isFinite(time)||!Number.isFinite(x)||!Number.isFinite(y))return;
    const gap=s.time===null?0:time-s.time;
    const jump=s.target&&Math.hypot(x-s.target[0],y-s.target[1])>64;
    if(!s.nodes||jump||gap<0||(!frozen&&gap>.25)){init(s,x,y,dir);}
    if(s.time===time&&s.target[0]===x&&s.target[1]===y)return;
    s.time=time;
    if(frozen){translate(s,x-s.root[0],y-s.root[1]);s.root=[x,y];s.target=[x,y];s.acc=0;return;}
    s.acc+=clamp(Number.isFinite(dt)?dt:gap,0,.1);
    const steps=Math.min(6,Math.floor((s.acc+1e-8)/STEP));s.acc-=steps*STEP;
    const [rx,ry]=s.root;
    for(let i=1;i<=steps;i++)solve(s,rx+(x-rx)*i/steps,ry+(y-ry)*i/steps,wind,dir,vx,vy);
    s.target=[x,y];
  }
  function points(s){if(!s.nodes)return null;const dx=s.target[0]-s.root[0],dy=s.target[1]-s.root[1];return s.nodes.map(p=>[p.x+dx,p.y+dy,p.z]);}
  // Orthographic pixel rasterizer with a depth buffer. Unlike stacked strips, a
  // turned-over face can occlude the cloth behind it. The crest follows the UVs.
  function draw(pen,mesh,team){
    if(!mesh||mesh.length!==COLS*ROWS)return false;
    const palette=team?['#7b3016','#a9481b','#d26626','#ec8638','#f8a95a']:['#172446','#21335e','#2d457c','#41609e','#6e8fc4'];
    const crest=team?'#fff0a8':'#d7e5f5', ink=team?'#723419':'#192c4f';
    const d=pen.density||1;
    const pts=mesh.map((p,i)=>({x:(p[0]+p[2]*.40)*d,y:(p[1]-p[2]*.18)*d,z:p[2],u:i%COLS/(COLS-1),v:Math.floor(i/COLS)/(ROWS-1)}));
    const x0=Math.floor(Math.min(...pts.map(p=>p.x)))-1,y0=Math.floor(Math.min(...pts.map(p=>p.y)))-1;
    const w=Math.ceil(Math.max(...pts.map(p=>p.x)))-x0+2,h=Math.ceil(Math.max(...pts.map(p=>p.y)))-y0+2;
    if(w<1||h<1||w>140*d||h>140*d)return false;
    const depth=new Float32Array(w*h);depth.fill(-Infinity);const pixels=new Array(w*h);
    const edge=(a,b,x,y)=>(b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x);
    function tri(i,j,k){
      const a=pts[i],b=pts[j],c=pts[k],area=edge(a,b,c.x,c.y);if(Math.abs(area)<.01)return;
      const p=mesh[i],q=mesh[j],r=mesh[k],ax=q[0]-p[0],ay=q[1]-p[1],az=q[2]-p[2],bx=r[0]-p[0],by=r[1]-p[1],bz=r[2]-p[2];
      const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,n=Math.hypot(nx,ny,nz)||1;
      const facing=nz<0?-1:1,light=clamp((-.48*nx-.30*ny+.82*nz)*facing/n,0,1),shade=clamp(Math.round(1+light*3),0,4);
      for(let yy=Math.floor(Math.min(a.y,b.y,c.y));yy<=Math.ceil(Math.max(a.y,b.y,c.y));yy++)for(let xx=Math.floor(Math.min(a.x,b.x,c.x));xx<=Math.ceil(Math.max(a.x,b.x,c.x));xx++){
        const A=edge(b,c,xx+.5,yy+.5)/area,B=edge(c,a,xx+.5,yy+.5)/area,C=1-A-B;if(Math.min(A,B,C)<-1e-6)continue;
        const idx=(yy-y0)*w+xx-x0,z=A*a.z+B*b.z+C*c.z;if(z<depth[idx])continue;depth[idx]=z;
        const u=A*a.u+B*b.u+C*c.u,v=A*a.v+B*b.v+C*c.v;
        let color=palette[shade];
        if(u<.035||u>.975||v<.045||v>.955)color=ink;
        else if(v<.11||v>.89)color=palette[4];
        else if(u>.35&&u<.65&&v>.25&&v<.75){
          const gx=Math.min(2,Math.floor((u-.35)/.30*3)),gy=Math.min(4,Math.floor((v-.25)/.50*5));
          // N uses diagonal strokes; S is a conventional 3x5 block letter.
          const pattern=team?'111100111001111':'101111111101101';
          if(pattern[gy*3+gx]==='1')color=crest;
        }
        pixels[idx]=color;
      }
    }
    for(let v=0;v<ROWS-1;v++)for(let u=0;u<COLS-1;u++){
      const a=id(u,v),b=id(u+1,v),c=id(u,v+1),d=id(u+1,v+1);tri(a,b,c);tri(b,d,c);
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;){const col=pixels[y*w+x];let end=x+1;while(end<w&&pixels[y*w+end]===col)end++;if(col)pen.r((x+x0)/d,(y+y0)/d,(end-x)/d,1/d,col);x=end;}
    return true;
  }
  FT.FlagCloth={create,update,points,draw,COLS,ROWS,W,H};
})(globalThis);
