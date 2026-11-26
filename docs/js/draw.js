(function(global){
  "use strict";
  const R=FT.R, {rect,line,poly,disk,diamond,star,type}=FTPixel;
  const colors=["#ff9b77","#92ddff","#ffda79","#b3eed0"], art=global.FightTabArt, imgs=new Map();
  function bitmap(src){if(!src)return null;if(!imgs.has(src)){const im=new Image();im.src=src;imgs.set(src,im);}
    const im=imgs.get(src);return im.complete&&im.naturalWidth?im:null;}
  function inkText(g,str,x,y,color,z=1){type(g,str,x+1,y+1,"#263341",z);type(g,str,x,y,color,z);}
  function ring(g,x,y,r,col,step=20){
    let ax=x+r,ay=y;
    for(let i=1;i<=step;i++){const angle=i*Math.PI*2/step, bx=Math.round(x+Math.cos(angle)*r),by=Math.round(y+Math.sin(angle)*r);
      line(g,col,ax,ay,bx,by);ax=bx;ay=by;}
  }
  function clock(g,x,y,r,t,ready){
    ring(g,x,y,r,ready?"#673b55":"#826659");
    ring(g,x,y,r-2,ready?"#ffe29a":"#e6cb89");
    for(let i=0;i<4;i++){const a=i*Math.PI/2;rect(g,"#fff1b5",x+Math.round(Math.cos(a)*(r-3)),y+Math.round(Math.sin(a)*(r-3)),2,2);}
    const a=t/13;line(g,"#413d53",x+1,y+1,x+1+Math.round(Math.cos(a)*(r-4)),y+1+Math.round(Math.sin(a)*(r-4)));
    line(g,"#fff1b5",x,y,x+Math.round(Math.cos(a)*(r-4)),y+Math.round(Math.sin(a)*(r-4)));
    line(g,"#fff1b5",x,y,x-2,y-4);diamond(g,"#fdbe77",x,y,2);
  }
  function drawSprite(g,p) {
    const seat=art.fighters?.[p.slot],spec=seat?.image?seat:art.characters?.[p.fighter];
    const im=bitmap(spec?.image),anim=spec?.animations?.[p.pose]||spec?.animations?.idle;
    if(!im||!anim?.frames?.length){FTSprite(g,p);return;}
    const tick=p.attack?p.age:p.anim, index=Math.floor(tick/Math.max(1,anim.ticks||6)),frames=anim.frames;
    const f=frames[(anim.loop??!p.attack)?index%frames.length:Math.min(index,frames.length-1)];
    const w=spec.frameWidth,h=spec.frameHeight,z=spec.scale||1,cols=spec.columns||Math.floor(im.width/w);
    g.drawImage(im,(f%cols)*w,Math.floor(f/cols)*h,w,h,-spec.anchorX*z,-spec.anchorY*z,w*z,h*z);
  }
  function fighter(g,p,debug,local,stop){
    if(!p.stocks||p.respawn||p.offline)return;
    const x=Math.round(p.x),y=Math.round(p.y),frozen=stop&&stop.owner!==p.slot;
    if(p.surface>=0){g.save();g.globalAlpha=.28;rect(g,"#3f3a4a",x-10,y-1,20,2);g.restore();}
    g.save();g.translate(x,y);g.scale(p.face,1);if(p.inv&&p.anim%8<3)g.globalAlpha=.48;drawSprite(g,p);g.restore();
    const py=Math.max(-40,y-47);
    rect(g,"#304456",x-6,py,13,8);rect(g,colors[p.slot],x-6,py,2,8);type(g,"P"+(p.slot+1),x-3,py+1,colors[p.slot]);
    if(p.slot===local)poly(g,colors[p.slot],[x-2,py+8,x+3,py+8,x,py+11]);
    if(frozen){rect(g,"#fff2b1",x+9,py+2,1,4);rect(g,"#fff2b1",x+12,py+2,1,4);}
    if(p.wind)clock(g,x+p.face*12,y-35,6,12-p.wind,false);
    if(debug){
      const h=FT.hurtbox(p),a=FT.activeBox(p);g.lineWidth=1;g.strokeStyle="#00d5ee";g.strokeRect(Math.floor(h.x)+.5,Math.floor(h.y)+.5,h.w,h.h);
      if(a&&!stop){g.fillStyle="#ff776878";g.fillRect(a.x,a.y,a.w,a.h);g.strokeStyle="#e74346";g.strokeRect(Math.floor(a.x)+.5,Math.floor(a.y)+.5,a.w,a.h);}
    }
  }
  function effects(g,s){
    for(const m of s.marks){
      const x=Math.round(m.x),y=Math.round(m.y);
      if(!m.delay&&m.life<25&&m.life%8<3)continue;
      clock(g,x,y,m.delay?7:9,m.delay?3:s.worldTick,true);
      if(!m.delay){const r=FT.tempo.radius;for(const v of [[r,0],[-r,0],[0,r],[0,-r]])rect(g,"#e9c483",x+v[0],y+v[1],2,1);}
    }
    for(const e of s.events){
      const age=(e.kind==="stop"||e.kind==="wind")?s.tick-e.t:s.worldTick-e.world;
      if(age<0||age>18)continue;
      const x=Math.round(e.x),y=Math.round(e.y);
      if(e.kind==="blink"){
        const sx=Math.round(e.fromX),sy=Math.round(e.fromY-16),n=age;
        if(n<11){g.save();g.globalAlpha=(11-n)/14;
          for(let j=-2;j<=2;j++)line(g,j%2?"#f9add1":"#5e355c",sx-j*3,sy+j*3,x-j*3,y+j*3);
          g.restore();}
        for(const [ex,ey] of [[sx,sy],[x,y]]){line(g,"#70466b",ex-6+n/4,ey+11-n/2,ex+5+n/4,ey-12+n/2,2);
          star(g,n<8?"#fff0cc":"#dc91ad",ex+3,ey-6,Math.max(1,5-Math.floor(n/4)));}
      } else if(e.kind==="hit" && age<11){
        for(const [dx,dy] of [[1,1],[-1,-1],[-1,1],[1,-1],[1,0],[-1,0]]){
          const d=4+age;line(g,age<4?"#fff6c2":"#b66861",x+dx*d,y+dy*d,x+dx*(d+4),y+dy*(d+4),age<4?2:1);}
      } else if(e.kind==="seal"){ring(g,x,y,8+age,"#ffe899");for(let i=0;i<4;i++)star(g,"#fff6c4",x+Math.round(Math.cos(i*1.6+age/7)*(9+age)),y+Math.round(Math.sin(i*1.6+age/7)*(9+age)),2);}
      else if(e.kind==="ko" && age<14){star(g,"#f8d399",Math.max(12,Math.min(628,x)),Math.max(9,Math.min(350,y)),10-age/2);}
    }
  }
  function paint(canvas,s,debug,local){
    const g=canvas.getContext("2d");g.imageSmoothingEnabled=false;g.save();
    const img=bitmap(art.stage);
    if(img){g.drawImage(img,0,0,640,360);if(debug)for(const f of R.platforms)rect(g,"#a4f98e",f.x,f.y-1,f.w,1);}
    else FTCourt.draw(g,s.worldTick||0,debug);
    if(s.stop){g.fillStyle="rgba(43,38,83,.38)";g.fillRect(0,0,640,360);
      const owner=s.players.find(p=>p.slot===s.stop.owner);
      if(owner)clock(g,Math.round(owner.x),Math.round(owner.y-18),25,s.stop.left,true);
      rect(g,"#343046",257,12,126,14);rect(g,"#e8c276",257,12,126,1);
      inkText(g,"TIME STOP",267,16,"#ffdfa0");for(let i=0;i<10;i++)rect(g,i<Math.ceil(s.stop.left/6)?"#f0cb79":"#606066",313+i*6,17,4,3);
    }
    effects(g,s);for(const f of s.players)fighter(g,f,debug,local,s.stop);
    for(const p of s.players)if(p.stocks&&!p.respawn&&(p.x<5||p.x>635||p.y<10||p.y>355)){
      const x=Math.max(15,Math.min(625,p.x)),y=Math.max(12,Math.min(350,p.y-12));
      rect(g,"#334250",x-10,y-7,20,12);type(g,"P"+(p.slot+1),x-4,y-3,colors[p.slot]);
    }g.restore();
  }
  global.FTDraw={paint,colors};
})(globalThis);
