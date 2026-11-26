/* Pixel puppets face right. Limbs use distinct keyed poses around the feet at (0,0). */
(function(global){
  "use strict";
  const {rect,poly,line,disk,people}=FTPixel;
  function sprite(c,p) {
    const a=people[p.fighter],L=p.fighter==="lotte",t=p.anim||0,pose=p.pose;
    const P=(k,...v)=>poly(c,k,v),R=(k,...v)=>rect(c,k,...v),S=(k,...v)=>line(c,k,...v);
    const ink=a.ink,edge=ink, boot=a.boot;
    const high=["upLight","upSmash","upSpecial"].includes(pose);
    const low=["sweep","downLight","stompLand"].includes(pose) || pose==="sideSpecial"&&!L || pose==="downSpecial"&&L;
    const strike=["jab","blinkJab","smash","aerial","neutralSpecial"].includes(pose) || pose==="sideSpecial"&&L;
    const m=FT.moveFor(p),active=m&&p.age>=m.startup&&p.age<m.startup+m.active+3;
    const prep=m&&p.age<m.startup,run=pose==="run",hop=pose==="jump",fall=pose==="fall";
    const blink=pose==="blink",dodge=pose==="dodge",wind=pose==="wind";
    const stride=[-5,-2,3,6,3,-2][Math.floor(t/4)%6],idle=pose==="idle"?Math.floor(t/18)%2:0;
    let bx=run?2:pose==="hit"?-3:dodge?4:strike&&active?4:prep?-2:0;
    let by=low?6:dodge?8:run?Math.abs(stride)>3?2:0:blink?2:idle;
    let rearK=[-5,-8],rearF=[-7,-2],frontK=[5,-9],frontF=[6,-2];
    if(run){rearK=[-4-stride*.55,-8];rearF=[-4-stride,-2-(stride>0?3:0)];frontK=[4+stride*.6,-9];frontF=[4+stride,-2-(stride<0?3:0)];}
    if(hop||fall||pose==="aerial"||pose==="spike"||pose==="upSpecial"){rearK=[-7,-10];rearF=[-9,-7];frontK=[6,hop?-13:-9];frontF=[8,hop?-9:-4];}
    if(low||dodge){rearK=[-7,-5];rearF=[-9,-2];frontK=[7,-6];frontF=[9,-2];}
    if(pose==="hit"){rearK=[-6,-8];rearF=[-8,-5];frontK=[4,-11];frontF=[9,-8];}
    const kick=!L && active && ["smash","spike","sweep","sideSpecial","upSpecial","downSpecial"].includes(pose);
    if(kick){frontK=pose==="spike"?[6,-6]:[11,-16+by];frontF=pose==="spike"?[8,7]:[22,pose==="sweep"?-3:-21];}
    if(kick&&pose==="upSpecial"){frontK=[8,-21];frontF=[14,-36];rearK=[-5,-8];rearF=[-12,-6];}
    if(kick&&pose==="sideSpecial"){frontK=[12,-5];frontF=[21,-3];}
    if(kick&&pose==="downSpecial"){frontK=[2,-7];frontF=[4,5];rearK=[-6,-12];rearF=[-8,-7];}
    function leg(k,f,front){
      S(edge,bx-1,-13+by,k[0]-1,k[1]-1,5);S(edge,k[0]-1,k[1]-1,f[0]-1,f[1]-1,4);
      S(front?(L?"#515066":"#555069"):"#343648",bx,-13+by,k[0],k[1],3);
      S(front?(L?"#555872":"#51495e"):"#39394c",k[0],k[1],f[0],f[1]-1,2);
      if(!L){R(front?"#ad8895":"#836a80",k[0],k[1]+1,3,1);}
      R(edge,f[0]-1,f[1]-2,4,3);R(edge,f[0]-1,f[1],7,2);R(front?boot:"#393646",f[0],f[1]-1,4,2);
      R(L?"#aa8781":"#c9babe",f[0]+2,f[1]+1,4,1);if(!L)R("#e1cbbd",f[0]+1,f[1]-1,2,1);
    }
    leg(rearK,rearF,false);if(!kick)leg(frontK,frontF,true);
    c.save();c.translate(Math.round(bx),Math.round(by));
    const wave=(run||hop||blink)?-3:Math.floor(t/12)%2;
    // Long twin tails or the goth's uneven black nape trail behind the head.
    if(L){
      P(ink,-3,-29,-7,-33,-11,-31,-12,-26,-12+wave,-20,-15+wave,-15,-10+wave,-16,-12+wave,-12,-6+wave,-17,-4,-25);
      P(a.hair,-5,-29,-9,-31,-10,-28,-10+wave,-22,-13+wave,-17,-9+wave,-19,-10+wave,-15,-6+wave,-20);
      P(a.hairMid,-7,-29,-9,-29,-9,-25,-9+wave,-22,-11+wave,-19,-8+wave,-21,-6,-26);
      R("#78a5b3",-8,-32,3,3);R("#253456",-7,-30,2,3);
      P(ink,4,-29,8,-31,11,-28,10,-22,13+wave,-17,9+wave,-17,10,-14,5,-19,6,-25);
      P(a.hair,6,-28,8,-29,9,-26,8,-22,10+wave,-18,7,-20,6,-24);
    }else{
      P(ink,-6,-31,-1,-34,5,-31,8,-27,6,-21,8,-16,4,-18,4,-15,-2,-19,-8,-15,-7,-20,-10,-18,-7,-25);
      P(a.hair,-6,-27,-4,-30,3,-28,5,-23,4,-20,3,-17,-2,-21,-6,-18,-5,-23,-7,-21);
    }
    // Far arm and the silhouette of the torso.
    const rearHand=wind?[1,-34]:run?[-8,-16]:strike&&active?[-9,-20]:[-6,-16];
    S(ink,-3,-21,rearHand[0]-1,rearHand[1]-1,4);S(a.cloth,-3,-20,rearHand[0],rearHand[1],2);
    R(a.skin,rearHand[0],rearHand[1],2,2);
    P(ink,-5,-23,1,-25,5,-23,6,-18,4,-14,6,-10,-5,-10,-7,-13,-5,-17);
    P(a.jacket,-4,-22,1,-23,4,-21,4,-17,2,-14,-4,-13,-5,-15);
    if(L){
      P(a.cloth,-4,-21,-1,-22,0,-19,-2,-14,-5,-15);
      P("#e3debd",0,-23,4,-22,2,-18,-1,-20);
      R("#b25159",1,-21,2,4);R(a.accent,-2,-16,1,2);
      P(ink,-5,-14,3,-15,7,-10,4,-8,-8,-9,-9,-10);
      P("#566b86",-5,-13,3,-14,6,-10,-7,-10);S("#bbba9f",-4,-12,-5,-10);R("#a6b3af",1,-13,1,3);
    }else{
      R(a.cloth,-4,-21,3,6);R("#d2bac2",0,-20,3,1);R("#e1b5b4",1,-19,1,2);
      P("#8e576a",-5,-15,4,-15,6,-11,3,-12,4,-6,1,-7,-1,-12,-4,-10,-8,-8,-7,-12);
      S("#c07d88",-5,-14,2,-14);R("#62455b",0,-14,1,5);
      R("#cac3be",3,-16,2,1);
    }
    // Jaw, cheek, eye, layered fringe, and a visible hair accessory.
    P(ink,-5,-32,-1,-35,4,-34,7,-31,7,-28,8,-26,6,-25,5,-23,2,-22,-2,-24,-5,-25);
    P(a.skin,-4,-30,0,-33,5,-31,6,-28,7,-26,5,-26,5,-24,2,-23,-1,-24,-3,-27);
    P(a.lit,0,-29,5,-29,5,-26,4,-24,2,-24,0,-26);
    R("#f8e4cb",2,-28,4,2);R(a.eye,4,-28,2,2);R(a.eyeLit,4,-26,1,1);R(ink,2,-29,4,1);
    if(L){
      P(ink,-6,-31,-4,-35,0,-37,5,-36,8,-33,7,-30,5,-30,4,-32,1,-29,-1,-29,-2,-26,-5,-25,-6,-28);
      P(a.hairMid,-5,-30,-3,-34,1,-36,5,-35,7,-32,5,-32,4,-34,1,-31,-1,-30,-3,-27,-3,-30);
      S(a.hairLit,-3,-33,0,-35,2);R(a.hair,-4,-29,2,3);R("#fded91",-5,-32,3,1);
      R("#a35455",4,-24,2,1);
    }else{
      P(ink,-7,-31,-4,-35,1,-36,6,-34,8,-31,7,-27,6,-29,4,-30,1,-28,-2,-25,-4,-22,-5,-26,-7,-23,-6,-28,-9,-26);
      P(a.hair,-6,-30,-3,-34,1,-35,5,-33,7,-31,4,-32,1,-30,-2,-27,-4,-25,-4,-28,-7,-26);
      S(a.hairMid,-5,-32,-1,-34,2);S("#dc98a6",-5,-28,-2,-30);R("#e4cdb9",-3,-24,1,2);
    }
    let elbow=[4,-17], hand=[7,-19];
    if(run){elbow=[4,-18];hand=[stride>0?7:-2,stride>0?-22:-14];}
    if(hop||fall){elbow=[5,-21];hand=[7,-25];}
    if(prep){elbow=[-2,-17];hand=[-4,-21];}
    if(high&&active){elbow=[4,-27];hand=[6,-39];}
    if(low&&active){elbow=[7,-12];hand=[16,-9];}
    if(strike&&active){elbow=[9,-20];hand=[pose==="smash"?22:17,-21];}
    if(pose==="upSpecial"&&active&&!L){elbow=[-3,-17];hand=[-8,-19];}
    if(pose==="sideSpecial"&&active&&L){elbow=[6,-22];hand=[12,-24];}
    if(pose==="downSpecial"&&active&&L){elbow=[7,-15];hand=[12,-12];}
    if(pose==="hit"){elbow=[-5,-24];hand=[-8,-28];}
    if(wind){elbow=[6,-25];hand=[9,-31];}
    if(blink||dodge){elbow=[-4,-16];hand=[-10,-17];}
    S(ink,1,-21,elbow[0]-1,elbow[1]-1,5);S(ink,elbow[0]-1,elbow[1]-1,hand[0]-1,hand[1]-1,4);
    S(a.cloth,2,-21,elbow[0],elbow[1],3);S(L?a.cloth:a.skin,elbow[0],elbow[1],hand[0],hand[1],2);
    R(a.trim,hand[0]-1,hand[1],2,2);R(a.lit,hand[0],hand[1]-1,3,2);
    if(wind){R(ink,hand[0]+1,hand[1]-6,4,6);R("#ffe59c",hand[0]+1,hand[1]-5,3,3);R("#9e6b51",hand[0]+2,hand[1]-4,1,1);}
    c.restore();if(kick)leg(frontK,frontF,true);
  }
  const frames=new Map();
  global.FTSprite=function drawFrame(c,p){
    const t=p.anim||0, m=FT.moveFor(p);
    const part=m?(p.age<m.startup?0:p.age<m.startup+m.active+3?1:2):0;
    const stride=p.pose==="run"?Math.floor(t/4)%6:0;
    const breath=p.pose==="idle"?Math.floor(t/18)%2:0;
    const ribbon=p.fighter==="lotte"?Math.floor(t/12)%2:0;
    const key=[p.fighter,p.pose,part,stride,breath,ribbon].join("/");
    if(!frames.has(key)){
      const frame=document.createElement("canvas");frame.width=72;frame.height=64;
      const surface=frame.getContext("2d");surface.translate(32,48);sprite(surface,p);
      frames.set(key,frame);
    }
    c.drawImage(frames.get(key),-32,-48);
  };
})(globalThis);
