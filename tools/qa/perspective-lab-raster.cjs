const fs=require('fs'),assert=require('assert/strict'),path=require('path'),{Canvas}=require('skia-canvas');
const root=path.resolve(__dirname,'../..');
const out=path.join(root,'review/perspective-lab');fs.mkdirSync(out,{recursive:true});
global.window=global;
global.document={createElement:tag=>{if(tag!=='canvas')throw Error('Unexpected '+tag);return new Canvas(1,1);}};
global.innerWidth=1280;global.innerHeight=720;global.devicePixelRatio=1;global.location={search:'?ncgl=0&nccamera=1',protocol:'file:'};
const files=['perf-intelligence','config','util','campus','moves','sim','script','janny','fighter','bot','char','canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','anim-core','canary-anim','carry','env','pixkit','art-studio-core','art-studio-assets','art-direction-core','room-art-assets','spatial-art-core','room-art','interior-art','pixcampus','flag-cloth','supernatural','render','hub-world','hub-art','hub','slime','recess','noncannon'];
for(const f of files)require(path.join(root,'docs/js',f+'.js'));
const FT=global.FT,noop=()=>{},N=FT.NonCannon,B=FT.util.B;
FT.Input={clear:noop,keys:()=>[{left:['KeyA'],right:['KeyD'],jump:['Space'],light:['KeyJ'],medium:['KeyK'],heavy:['KeyL'],pass:['KeyB']}],label:s=>s.replace('Key','')};FT.UI={clearStack:noop,show:noop};FT.Audio={resetEffects:noop,music:noop,urgency:noop,interfaceSound:noop,fx:{ready:()=>false},sync:noop,consume:noop};
const cv=new Canvas(1280,720);cv.clientWidth=1280;cv.clientHeight=720;
const G=FT.Game={endNet:noop,settings:{char:'dummy',school:0,supernatural:true,intense:1,flashes:1,shake:0,spatialArt:true,volumeRig:true,spatialCloth:true},cv,renderPacer:{reset:noop},local(){return this.world.fighters[0];}};
N.enter();assert.equal(G.hub.virtualCamera,true);
const ctx=cv.getContext('2d');const labels=[];const old=ctx.fillText.bind(ctx);ctx.fillText=(t,x,y,m)=>{if(N.roomTargets(G.hub).some(o=>o.upper===t))labels.push({t,x,y,m});return old(t,x,y,m);};
const r=G.renderers[0];r.ctx=ctx;
// Regression gate: verify the native fighter drawing transform AND its final canvas
// blit, not just the projection function. A scale about the world origin used to
// move the fighter out of this cropped canvas as x increased.
let capture=null,blit=null;const origFighter=FT.drawFighter,origBlit=ctx.drawImage.bind(ctx);
FT.drawFighter=(k,f,o)=>{capture={m:k.getTransform(),f,canvas:k.canvas};return origFighter(k,f,o);};
ctx.drawImage=(im,...args)=>{if(capture&&im===capture.canvas&&args.length===2)blit={x:args[0],y:args[1],m:ctx.getTransform()};return origBlit(im,...args);};
function anchorCheck(f,layer){capture=blit=null;draw();assert(capture&&blit,'fighter crop must be drawn');
 const frame=N.layout.virtualCameraFrame(cv.width,cv.height,layer),pr=N.layout.virtualPlane(frame,f.x,layer),m=capture.m;
 assert(Math.abs(blit.x+m.a*f.x+m.e-pr.x)<.01,JSON.stringify({x:f.x,layer,blit,m,pr,actual:blit.x+m.a*f.x+m.e}));
 assert(Math.abs(blit.y+m.d*f.y+m.f-(pr.fy+pr.scale*f.y))<.01,'fighter y anchor');
 assert(Math.abs(m.a-pr.scale)<.01&&Math.abs(m.d-pr.scale)<.01,'same scale as native hitboxes and effects');
}

function step(bits=0){const w=G.world;w.step({0:FT.Hub.filter(bits,w,G.local())});r.syncMotion(w);r.consume(w.events,w);N.afterStep(w);}
function draw(){labels.length=0;N.draw(G.world,r);assert.equal(labels.length,N.roomTargets(G.hub).length);for(const l of labels){assert(l.x>0&&l.x<cv.width&&l.y>0&&l.y<cv.height,JSON.stringify(l));}}
async function run(){
 for(let i=0;i<20;i++)step();G.local().x=N.center-70;for(let j=0;j<N.studies.length;j++){N.chooseStudy(G.hub,j);draw();await cv.toFile(path.join(out,N.studies[j].name+'_Gallery.png'));}N.chooseStudy(G.hub,0);draw();
 const pulse=(layer,x)=>{N.floorPulse(G.hub,x,layer,.68);G.hub.waves[G.hub.wi].t0-=.32;};
 pulse(0,N.center-180);pulse(1,N.center+230);draw();await cv.toFile(path.join(out,'Gallery_Ripples.png'));G.hub.virtualCamera=false;draw();await cv.toFile(path.join(out,'Classic_Grid.png'));G.hub.virtualCamera=true;for(const v of G.hub.waves)v.amp=0;
  draw();const first=labels.map(l=>[l.t,l.x]);
 for(const x of [N.left+3,900,N.center,N.playRight-3]){G.local().x=x;anchorCheck(G.local(),0);assert.equal(labels.length,first.length);labels.forEach((l,i)=>{assert.equal(l.t,first[i][0]);assert(Math.abs(l.x-first[i][1])<.01);});}
 // Jump without camera motion, and then enter playground.
 G.local().x=800;step(B.jump);for(let i=0;i<18;i++)step();draw();assert.equal(G.hub.travelCamera.x,N.center);
 for(let i=0;i<120;i++)step();step(B.pass);for(let i=0;i<24;i++)step();assert.equal(G.hub.recess.depth,1);const a=FT.Recess.actor(G.hub.recess);const bounds=N.portalBounds(G.hub,G.hub.recess.world);
 for(const x of [bounds.left+65,N.center,bounds.right-65]){a.x=x;anchorCheck(a,1);}
 a.x=N.center;for(let j=0;j<N.studies.length;j++){N.chooseStudy(G.hub,j);draw();await cv.toFile(path.join(out,N.studies[j].name+'_Playground.png'));}N.chooseStudy(G.hub,0);draw();pulse(0,N.center-180);pulse(1,N.center+230);draw();await cv.toFile(path.join(out,'Playground_Ripples.png'));
 // Force a projected intersection, then compare the actual composited pixels.
 const previousPerformance=global.performance;const fixedTime=previousPerformance.now();
 Object.defineProperty(global,'performance',{configurable:true,value:{now:()=>fixedTime}});
 const scene=G.hub.recess.world,ball=scene.props.find(p=>p.kind==='slime');assert(ball);
 a.x=N.center-220;for(const wave of G.hub.waves)wave.amp=0;N.chooseStudy(G.hub,3);draw();
 const target=N.stageDiagnostics(1280,720,1,G.hub).orbs.find(t=>t.id==='track');
 const camera=N.layout.virtualCameraFrame(1280,720,1),back=N.layout.virtualPlane(camera,N.center,1);
 const saved={x:ball.x,y:ball.y,dead:ball.dead};
 ball.x=N.center+(target.x+target.r*.85-back.x)/back.scale;
 ball.y=(target.y-back.fy)/back.scale+18;
 const sample=(x,y)=>Array.from(ctx.getImageData(Math.round(x),Math.round(y),1,1).data);
 ball.dead=true;draw();const absent=sample(target.x+target.r*.85,target.y),outside=sample(target.x+target.r+2,target.y);
 ball.dead=false;draw();const present=sample(target.x+target.r*.85,target.y);
 assert.deepEqual(present,absent,'opaque foreground orb must occlude the playground slime');
 assert.notDeepEqual(sample(target.x+target.r+2,target.y),outside,'uncovered part of slime remains visible');
 await cv.toFile(path.join(out,'Depth_Order_Overlap.png'));
 Object.assign(ball,saved);Object.defineProperty(global,'performance',{configurable:true,value:previousPerformance});
 const play=G.hub.recess,fx=play.fx;fx.consume([{t:'woodbeat',id:a.id,room:0,perfect:true,barrier:40,x:a.x,y:-30,tx:a.x,ty:-30,tick:play.world.tick}],play.world);assert(fx.superEvents.length===1);for(let i=0;i<60;i++)step();assert.equal(fx.superEvents.length,0);G.hub.inspect=true;draw();await cv.toFile(path.join(out,'Spatial_Studies_Inspector.png'));
 console.log(JSON.stringify({renderer:'Skia Canvas2D (real native art, not a browser)',version:FT.version,labels,stationary:true,depthTransition:true,opticalExpiry:true,inspector:true,spriteAnchorsVerified:true},null,2));
}run().catch(e=>{console.error(e);process.exitCode=1;});
