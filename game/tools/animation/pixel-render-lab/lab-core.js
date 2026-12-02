(function(g){'use strict';
const FT=g.FT,R=FT.CharReforged,A=FT.CanaryAnim,C=FT.AnimCore;
const modes=['original','clean','artistic','motion'];
const labels={original:'Original',clean:'Clean',artistic:'Artistic',motion:'Motion'};
const descriptions={original:'Unmodified native renderer.',clean:'Same-material isolated pixels only. No contour or face edits.',artistic:'Clean + selective upper/left contours on fabric.',motion:'Four subpixel coverage samples; indexed color vote for moving limbs.'};
function sequence(kind){
 const frames=[],anim={},hairState=FT.HairPhysics.create(),clothState=FT.UniformCloth.create();
 const move=FT.fighters.canary.moves['5H'],n=kind==='attack'?move.s+move.a+move.r:kind==='slide'?50:kind==='run'?64:64;
 let x=0;const warm=kind==='run'?48:kind==='idle'?24:0;
 for(let j=0;j<n+warm;j++){
   const t=j-warm;let vx=0,state='stand',sf=j,held=0;
   if(kind==='run'){vx=Math.min(6.3,(j+1)*.5);held=FT.util.B.right;}
   if(kind==='slide'){state='slide';sf=j;vx=Math.max(1.8,9.5-j*.17);held=FT.util.B.right;}
   if(kind==='attack'){state='attack';sf=j;}
   x+=vx; const f={id:0,char:'canary',face:1,x,y:0,vx,vy:0,held,state,sf,grounded:true,banner:-1,move:'5H',room:1};
   anim.dist=(anim.dist||0)+Math.abs(vx);C.track(anim,f,1/60);
   const pose=A.pose(f,{anim,t:j/60});const opt={hairState,clothState,hairTime:j/60,hairDt:1/60};
   const hair=R.hairFor(f,pose,opt),cloth=R.clothFor(f,pose,opt);
   if(t>=0)frames.push({pose,hair,cloth,name:A.celFor(f,{anim,t:j/60}).name});
 }
 return frames;
}
function render(frame,uniform,mode){if(!modes.includes(mode))throw Error('Unknown mode');const ras=new R.Ras(R.W,R.H,2);ras.filterMode=mode;R.paint(ras,frame.pose,FT.CanaryArt.UNIFORMS[uniform],{hair:frame.hair,cloth:frame.cloth});return ras;}
function stats(a,b){let changed=0,shape=0,opaque=0;for(let i=0;i<a.u.length;i++){changed+=a.u[i]!==b.u[i];shape+=!!a.u[i]!==!!b.u[i];opaque+=!!a.u[i];}return {changed,shape,opaque};}
g.PixelRenderLab={modes,labels,descriptions,sequence,render,stats};
})(typeof window==='undefined'?globalThis:window);
