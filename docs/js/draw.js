(function(global){
  "use strict";
  const R=FT.R, colors=["#ff815e","#68c6ee","#eac261","#9cd6a3"];
  const ink="#161c25",lines="#343e49",base="#232c36";
  const art=global.FightTabArt, imgs=new Map();
  function bitmap(src) {if(!src)return null;if(!imgs.has(src)){const img=new Image();img.src=src;imgs.set(src,img);}
    const img=imgs.get(src);return img.complete&&img.naturalWidth?img:null;}
  function stage(g,debug) {
    const img=bitmap(art.stage);
    g.fillStyle="#1b222b";g.fillRect(0,0,R.width,R.height);
    if(img)g.drawImage(img,0,0,R.width,R.height);
    else {
      g.fillStyle="#26303b";
      for(let y=16;y<R.height;y+=24)for(let x=8;x<R.width;x+=24)g.fillRect(x,y,1,1);
      g.fillStyle="#39424b";g.fillRect(320,124,1,4);g.fillRect(318,126,5,1);
    }
    if(!img||debug) for(const s of R.platforms) {
      if(!img){
        g.fillStyle=s.solid?"#394451":"#495360";g.fillRect(s.x,s.y,s.w,s.depth);
        g.fillStyle=s.solid?"#737f89":"#7a8691";g.fillRect(s.x,s.y,s.w,2);
        g.fillStyle="#303a45";g.fillRect(s.x+3,s.y+s.depth-3,s.w-6,3);
        if(s.solid){g.fillStyle="#29323c";for(let x=s.x+12;x<s.x+s.w-10;x+=24)g.fillRect(x,s.y+9,11,2);}
      }
      if(debug){g.fillStyle="#b3dba0";g.fillRect(s.x,s.y-1,s.w,1);}
    }
  }
  function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function limb(g,c,ax,ay,bx,by,w) {
    const steps=Math.max(Math.abs(bx-ax),Math.abs(by-ay),1);
    for(let k=0;k<=steps;k++)rect(g,c,ax+(bx-ax)*k/steps-w/2,ay+(by-ay)*k/steps-w/2,w,w);
  }
  function marker(g,p,t) {
    const c=colors[p.slot], pose=p.pose;
    const stride=pose==="run"?(Math.floor(t/5)%2?4:-4):0;
    const duck=pose==="dodge"||pose==="sweep"||pose==="downLight"?6:0;
    const arms=pose==="hit"?[-6,-27]:pose==="rise"||pose==="upLight"||pose==="upSmash"?[5,-37]:
      pose==="spike"?[6,4]:pose==="downLight"||pose==="sweep"?[19,-6]:
      pose==="jab"||pose==="smash"||pose==="burst"||pose==="aerial"?[p.age<(R.moves[p.attack]?.startup||0)?5:21,-18]:[10,-16+duck];
    const air=p.surface<0;
    limb(g,"#687984",-2,-11+duck,-5-stride,air?-5:-2,4);
    limb(g,c,2,-11+duck,5+stride,air?-7:-2,4);
    rect(g,"#556471",-7-stride,air?-5:-2,6,2);rect(g,c,3+stride,air?-7:-2,7,2);
    rect(g,ink,-6,-23+duck,13,15);rect(g,c,-5,-22+duck,11,12);
    rect(g,"#33404a",-5,-13+duck,11,3);rect(g,"#e2e2dc",-4,-22+duck,3,3);
    rect(g,ink,-5,-31+duck,12,10);rect(g,c,-4,-30+duck,10,8);
    rect(g,ink,0,-27+duck,6,3);rect(g,"#f5f0df",3,-27+duck,2,1);
    limb(g,"#84919a",-3,-20+duck,-8,-15+duck,3);
    limb(g,c,3,-19+duck,arms[0],arms[1],4);
    rect(g,"#eee9d9",arms[0]-1,arms[1]-2,4,3);
  }
  function fighter(g,p,t,debug,local) {
    if(!p.stocks||p.respawn||p.offline)return;
    const x=Math.round(p.x), y=Math.round(p.y);
    g.save();g.translate(x,y);g.scale(p.face,1);if(p.inv&&t%8<3)g.globalAlpha=.46;
    const spec=art.fighters?.[p.slot],im=bitmap(spec?.image),anim=spec?.animations?.[p.pose]||spec?.animations?.idle;
    if(im&&anim?.frames?.length){
      const loop=anim.loop??!p.attack,clock=p.attack?p.age:t;
      const index=Math.floor(clock/Math.max(anim.ticks||6,1)),f=anim.frames[loop?index%anim.frames.length:Math.min(index,anim.frames.length-1)];
      const fw=spec.frameWidth,fh=spec.frameHeight,z=spec.scale||1,cols=spec.columns||Math.floor(im.width/fw);
      g.drawImage(im,(f%cols)*fw,Math.floor(f/cols)*fh,fw,fh,-spec.anchorX*z,-spec.anchorY*z,fw*z,fh*z);
    }else marker(g,p,t);
    g.restore();
    g.font="bold 8px monospace";g.textAlign="center";g.fillStyle=colors[p.slot];g.fillText("P"+(p.slot+1),x,Math.max(9,y-38));
    if(p.slot===local) {g.fillRect(x-1,Math.max(10,y-36),3,1);}
    if(debug) {
      const h=FT.hurtbox(p),a=FT.activeBox(p);g.lineWidth=1;
      g.strokeStyle="#7ed7eb";g.strokeRect(Math.floor(h.x)+.5,Math.floor(h.y)+.5,h.w,h.h);
      if(a){g.fillStyle="#ff695859";g.fillRect(a.x,a.y,a.w,a.h);g.strokeStyle="#ff735b";g.strokeRect(Math.floor(a.x)+.5,Math.floor(a.y)+.5,a.w,a.h);}
    }
  }
  function paint(canvas,s,debug,slot) {
    const g=canvas.getContext("2d");g.imageSmoothingEnabled=false;stage(g,debug);
    for(const p of s.players)fighter(g,p,s.tick,debug,slot);
    for(const e of s.events){const age=s.tick-e.t;if(age<0||age>10||e.kind!=="hit")continue;
      const reach=2+Math.floor(age*.8);for(const [dx,dy] of [[1,1],[-1,-1],[-1,1],[1,-1]]){
        rect(g,age<4?"#fff0bb":"#e4b075",e.x+dx*reach,e.y+dy*reach,age<4?3:2,2);
      }
    }
    for(const p of s.players)if(p.stocks&&!p.respawn&&(p.x<5||p.x>635||p.y<10||p.y>355)){
      const x=Math.max(15,Math.min(625,p.x)),y=Math.max(12,Math.min(350,p.y-12));
      rect(g,ink,x-10,y-7,20,12);g.font="bold 8px monospace";g.textAlign="center";g.fillStyle=colors[p.slot];g.fillText("P"+(p.slot+1),x,y+2);
    }
  }
  global.FTDraw={paint,colors};
})(globalThis);
