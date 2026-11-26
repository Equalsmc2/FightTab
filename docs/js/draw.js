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
  function moveTrail(g,p){
    const m=FT.moveFor(p);
    if(!m || p.age<m.startup || p.age>=m.startup+m.active)return;
    const frame=p.age-m.startup;
    if(p.fighter==="lotte" && p.attack==="sideSpecial"){
      const ex=28+[0,6,10,7,2][frame],ey=-31+frame*4;
      line(g,"#4b4051",12,-22,23,-19,2);line(g,"#4b4051",23,-19,ex,ey,2);
      line(g,"#ffe295",12,-23,23,-20);line(g,"#ffe295",23,-20,ex,ey);
      clock(g,ex,ey,5,p.age*4,true);
    }
    if(p.fighter==="ines" && p.attack==="sideSpecial"){
      line(g,"#f5c7c7",-6,-4,-17-frame,-3);line(g,"#b989a1",-7,-8,-13-frame,-8);
    }
    if(p.fighter==="ines" && p.attack==="upSpecial"){
      poly(g,"#724c76",[-12,2,1,-15,14,-35,10,-15,-2,-1]);
      line(g,"#e8acc8",-10,1,2,-14,2);line(g,"#ffdbd0",2,-14,14,-34);
    }
  }
  function drawProp(g,o,debug){
    const x=Math.round(o.x),y=Math.round(o.y),spec=FTFighters.props[o.kind];
    g.save();g.translate(x,y);
    if(o.kind==="pass"){
      g.scale(o.face,1);
      poly(g,"#4e5659",[-7,-3,6,-3,7,1,3,4,-7,3]);
      poly(g,"#ffeab0",[-6,-2,5,-2,6,0,2,2,-6,2]);
      line(g,"#c35e58",-4,-1,0,-1);line(g,"#ac8e66",0,1,4,-1);
      line(g,"#f9ecbf",-10,1,-8,1);
    }else if(o.kind==="disc"){
      const tilt=Math.floor(o.age/3)%3,th=tilt===1?1:2;
      poly(g,"#473c58",[-7,0,-3,-th-2,3,-th-2,7,-1,6,th+1,1,th+3,-5,th+1]);
      poly(g,"#d8d0d4",[-5,-1,-2,-th-1,3,-th-1,6,-1,4,th,0,th+1,-4,th]);
      line(g,"#83c9cb",-4,-1,-1,-th);line(g,"#e8a8c4",1,th,4,0);
      rect(g,"#5f5269",0,-1,2,2);rect(g,"#fff1ca",3,-th,2,1);
    }else{
      const ink="#54465a",cream="#ffebae",armed=o.landed&&!o.arm;
      poly(g,ink,[-9,-2,-7,-4,6,-4,9,1,9,3,-9,3]);
      poly(g,cream,[-8,-1,-6,-3,5,-3,7,1,-7,1]);
      rect(g,"#ad5859",-7,1,14,2);rect(g,"#8e8f80",-3,-2,6,1);
      if(armed){
        const h=Math.floor(o.age/10)%2;
        rect(g,ink,-1,-12-h,3,5);rect(g,"#fff3ad",0,-12-h,1,4);rect(g,ink,-1,-6-h,3,2);
      }
    }
    g.restore();
    if(debug){
      g.strokeStyle="#ef6a54";
      if(o.kind==="quiz"&&o.landed&&!o.arm)ring(g,x,y,spec.radius,"#de684f");
      else g.strokeRect(Math.floor(o.x-spec.w/2)+.5,Math.floor(o.y-spec.h/2)+.5,spec.w,spec.h);
    }
  }
  function fighter(g,p,debug,local,stop){
    if(!p.stocks||p.respawn||p.offline)return;
    const x=Math.round(p.x),y=Math.round(p.y),frozen=stop&&stop.owner!==p.slot;
    if(p.surface>=0){g.save();g.globalAlpha=.28;rect(g,"#3f3a4a",x-10,y-1,20,2);g.restore();}
    g.save();g.translate(x,y);g.scale(p.face,1);if(p.inv&&p.anim%8<3)g.globalAlpha=.48;moveTrail(g,p);drawSprite(g,p);g.restore();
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
  function effects(g,s,debug){
    for(const prop of s.props)drawProp(g,prop,debug);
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
      if(e.kind==="special" && e.move==="upSpecial" && s.players.find(p=>p.slot===e.slot)?.fighter==="lotte" && age<15){
        const foot=y+14,open=age<5?7:3;
        poly(g,"#44577a",[x-11,foot+1,x,foot-open,x+11,foot-2,x+11,foot+2,x,foot+6,x-11,foot+4]);
        line(g,"#fff0ad",x-10,foot,x,foot-open,2);line(g,"#fff0ad",x,foot-open,x+10,foot-3,2);
        for(const dx of [-6,3])rect(g,"#e6b768",x+dx,foot-open-4-age/3,2,2);
      }else if(e.kind==="stomp"&&age<9){
        for(const dir of [-1,1]){
          const step=dir*(4+age*2);
          line(g,"#936680",x+step,y-1,x+step+dir*7,y-5,2);
          line(g,"#fbd7bd",x+step,y-2,x+step+dir*5,y-5);
        }
      }else if(e.kind==="quizPop"&&age<13){
        for(let i=0;i<5;i++){
          const a=i*1.25,reach=4+age*1.3,xx=x+Math.cos(a)*reach,yy=y+Math.sin(a)*reach-age/2;
          rect(g,"#b97867",xx,yy,4,3);rect(g,"#ffe6ac",xx,yy,3,2);
        }
      }else if(e.kind==="blink"){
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
    effects(g,s,debug);for(const f of s.players)fighter(g,f,debug,local,s.stop);
    for(const p of s.players)if(p.stocks&&!p.respawn&&(p.x<5||p.x>635||p.y<10||p.y>355)){
      const x=Math.max(15,Math.min(625,p.x)),y=Math.max(12,Math.min(350,p.y-12));
      rect(g,"#334250",x-10,y-7,20,12);type(g,"P"+(p.slot+1),x-4,y-3,colors[p.slot]);
    }g.restore();
  }
  global.FTDraw={paint,colors};
})(globalThis);
