/* Maple Junction High, 3:07 PM. The school is scenery; the pep-rally risers follow the collision map. */
(function(global){
  "use strict";
  const {rect:r,line:l,poly:p,disk,diamond,star,type}=FTPixel;
  let background,risers;
  function cloud(c,x,y,w){
    const col="#f7e7c4",shadow="#b7cfc9";
    for(const [a,b,s,h] of [[0,7,26,5],[12,4,23,8],[24,1,23,11],[32,-2,18,14],[43,3,22,9],[60,6,14,6]]){
      r(c,shadow,x+Math.round(a*w),y+b+2,Math.round(s*w),h);r(c,col,x+Math.round(a*w),y+b,Math.round(s*w),h);
    }
  }
  function tree(c,x,y,scale){
    const z=scale;
    r(c,"#645c62",x-2*z,y,4*z,19*z);
    for(const [dx,dy,b] of [[-7,2,7],[4,0,9],[0,-7,8],[-7,-4,5],[9,-4,4],[-1,4,9]]){
      disk(c,"#66867a",x+dx*z,y+dy*z,b*z);disk(c,"#88a387",x+(dx-1)*z,y+(dy-2)*z,(b-1)*z);
      r(c,"#a9b997",x+(dx-3)*z,y+(dy-4)*z,4*z,z);
    }
  }
  function school(c){
    r(c,"#a5827b",93,141,448,77);r(c,"#c89780",97,145,442,68);
    for(let y=147;y<210;y+=5){
      r(c,"#bc8979",98,y,442,1);
      for(let x=98+(y%2)*6;x<539;x+=12)r(c,"#ba8b7e",x,y,1,5);
    }
    r(c,"#74868a",88,138,460,4);r(c,"#e6c9a3",90,141,456,3);
    for(const y of [150,177])for(let x=104;x<536;x+=24){
      r(c,"#967e79",x-1,y-1,17,18);r(c,"#d6b69c",x,y,15,16);r(c,"#728d95",x+1,y+1,13,13);
      p(c,"#9ab1b0",[x+2,y+2,x+10,y+2,x+2,y+10]);r(c,"#c9b9a4",x+7,y+1,1,14);
      r(c,"#bdb7a4",x+1,y+8,13,1);r(c,"#d9bea1",x-2,y+16,19,2);
    }
    // Gym entrance and its varsity letter.
    p(c,"#657a83",[207,148,207,127,251,102,299,126,299,148]);
    p(c,"#ddc5a6",[205,130,251,104,302,129,300,133,251,110,207,134]);
    p(c,"#ab877e",[211,132,251,112,295,132,295,151,211,151]);
    r(c,"#daae94",214,133,78,18);r(c,"#627f85",221,136,63,11);type(c,"WEST GYM",225,139,"#f5ddab",1);
    disk(c,"#758488",251,125,7);disk(c,"#f3dab0",251,125,5);l(c,"#6e6c75",251,125,248,122);l(c,"#6e6c75",251,125,254,124);
    for(const x of [214,286]){r(c,"#ddbd9d",x,151,5,58);r(c,"#b18f82",x+5,151,2,58);}
    r(c,"#a4867b",229,164,45,47);r(c,"#778a8d",232,167,39,41);
    for(const x of [234,253]){r(c,"#96a9a7",x,169,15,25);r(c,"#cdc0a8",x+13,193,2,5);}
    // Flag and its street-side pole.
    r(c,"#75818a",306,84,2,73);disk(c,"#dfbb83",307,82,2);
    p(c,"#c17779",[309,85,321,86,331,84,332,96,321,98,309,96]);
    for(let i=0;i<3;i++){l(c,"#ecd7b8",309,88+i*3,319,89+i*3);l(c,"#ecd7b8",319,89+i*3,329,87+i*3);}
    r(c,"#637d94",309,85,9,7);r(c,"#dacdb6",311,87,1,1);r(c,"#dacdb6",314,89,1,1);
  }
  function bus(c,x,y){
    p(c,"#777c78",[x,y+8,x+6,y+3,x+71,y+3,x+79,y+10,x+81,y+22,x,y+22]);
    r(c,"#dfb56d",x+1,y+9,78,12);r(c,"#ecc982",x+7,y+4,61,4);
    for(let i=0;i<8;i++){r(c,"#75888b",x+5+i*8,y+8,7,6);r(c,"#9dada5",x+5+i*8,y+8,4,2);}
    r(c,"#756f6d",x+2,y+16,66,2);r(c,"#81766d",x+4,y+20,75,2);
    for(const dx of [13,66]){disk(c,"#62666b",x+dx,y+22,5);disk(c,"#a6a49a",x+dx,y+22,2);}
  }
  function stand(c,x,y){
    for(let i=0;i<4;i++){
      const sx=x-i*5, w=72+i*10;
      r(c,"#87969a",sx,y+i*5,w,3);r(c,"#bfbbac",sx,y+i*5,w,1);
      for(let j=2;j<w;j+=13)r(c,"#84948e",sx+j,y+i*5+3,2,4);
    }
  }
  function backgroundLayer(){
    const cv=document.createElement("canvas");cv.width=640;cv.height=360;const c=cv.getContext("2d");
    const sky=["#75b2c9","#87bdcf","#a2cdd3","#bcd6d0","#d6ddd0","#e7debd","#ead5ad"];
    [0,23,48,73,101,130,159].forEach((y,i)=>r(c,sky[i],0,y,640,205-y));
    disk(c,"#e4dbaa",502,74,36);disk(c,"#fae7b6",502,74,29);disk(c,"#ffedc6",500,72,25);
    for(const [x,y,w] of [[-20,40,1.55],[142,28,.74],[340,53,1.12],[539,28,.89],[52,85,.88],[463,96,1.35],[233,65,.74]])cloud(c,x,y,w);
    for(let i=0;i<30;i++){
      const x=i*24-5,y=131-((i*17+9)%28),w=16+i*7%19;
      r(c,"#a7b8ad",x,y,w,63);r(c,"#9aacaa",x+2,y-2,w-4,3);
      for(let wx=x+3;wx<x+w-2;wx+=6)for(let wy=y+5;wy<150;wy+=7)r(c,"#bbcab7",wx,wy,2,3);
    }
    for(let i=0;i<20;i++)tree(c,i*35-5,158+(i%3)*2,1);
    school(c);
    r(c,"#a1aa8c",0,208,640,35);r(c,"#c2b9a1",0,219,640,13);r(c,"#a2a397",0,230,640,3);
    bus(c,467,187);bus(c,554,187);tree(c,77,174,2);tree(c,578,166,2);tree(c,624,174,2);
    // Backstops, chain-link fence, courtside bleachers.
    for(let x=0;x<640;x+=6){l(c,"#a4afa0",x,211,x+6,217);l(c,"#a4afa0",x+6,211,x,217);}
    r(c,"#899b96",0,210,640,1);for(let x=4;x<640;x+=37)r(c,"#8c9b98",x,207,2,15);
    stand(c,12,213);stand(c,550,216);
    r(c,"#809496",65,177,2,34);r(c,"#92a4a3",55,164,24,15);r(c,"#d9d4be",57,166,20,10);
    r(c,"#b6877e",64,170,8,6);r(c,"#bb776a",63,176,12,2);
    for(let i=0;i<4;i++)l(c,"#c6cabb",64+i*3,178,66+i*2,183);
    p(c,"#c8b49c",[0,237,640,231,640,303,0,298]);p(c,"#c2a48e",[0,254,640,244,640,276,0,293]);
    l(c,"#dbc6a7",0,273,192,249,2);l(c,"#d7c6aa",452,249,640,269,2);
    p(c,"#859f8a",[0,294,640,273,640,360,0,360]);p(c,"#759387",[0,312,640,291,640,360,0,360]);
    for(let i=0;i<96;i++){const x=(i*101+53)%638,y=300+(i*43)%60;r(c,i%3?"#8ca594":"#6c897d",x,y,3+i%5,1);}
    // Side scoreboard. No match data is printed on the scenery.
    r(c,"#768780",43,160,3,34);r(c,"#768780",89,160,3,34);r(c,"#637d7e",34,143,67,20);r(c,"#ddc59b",35,144,65,1);
    type(c,"MAPLE JCT",43,148,"#e6ccb0");type(c,"HOME",42,156,"#b0c5b2");type(c,"AWAY",75,156,"#b0c5b2");
    return cv;
  }
  function deck(c,s,index){
    const {x,y,w,depth:h}=s;
    const edge="#344851",dark="#40565b",red="#a45156",gold="#edc77b";
    if(!index){
      for(const a of [x+9,x+w-32]){
        p(c,dark,[a,y+11,a+15,y+13,a+7,y+37,a+3,y+37]);
        l(c,"#899b8e",a+3,y+21,a+11,y+16,2);
      }
      p(c,edge,[x,y,x+w,y,x+w,y+h-5,x+w-10,y+h,x+10,y+h,x,y+h-5]);
      r(c,"#657b79",x+4,y+9,w-8,4);r(c,"#4b605e",x+12,y+13,w-24,3);
      for(let a=x+17;a<x+w-16;a+=34){r(c,"#8d9690",a,y+10,3,2);r(c,"#394e53",a+5,y+10,14,2);}
      r(c,"#f0cd91",x,y,w,3);r(c,"#a86a59",x+1,y+3,w-2,5);
      for(let a=x+10;a<x+w-10;a+=28){r(c,"#c29369",a,y+4,17,1);r(c,"#7e594e",a+17,y+4,1,4);}
      r(c,red,x+161,y+8,98,11);r(c,"#f0c894",x+164,y+9,92,1);type(c,"MAPLE JUNCTION",x+184,y+12,"#ffe2a5");
    }else{
      p(c,edge,[x,y,x+w,y,x+w,y+h,x+w-5,y+h+4,x+5,y+h+4,x,y+h]);
      r(c,index===3?"#c88171":"#689094",x+1,y+2,w-2,3);r(c,"#fcdb98",x,y,w,2);
      r(c,index===3?red:"#446c74",x+4,y+5,w-8,2);
      for(const a of [x+5,x+w-11]){r(c,gold,a,y+3,6,1);r(c,"#9fada0",a+2,y+7,3,2);}
    }
  }
  function draw(c,t,debug){
    if(!background)background=backgroundLayer();c.drawImage(background,0,0);
    // A folded note loops over the school and stops on the exact simulated time-stop frame.
    const f=(t%640)/640,x=Math.floor(-16+f*680),y=Math.floor(75-20*Math.sin(f*12)+6*Math.cos(f*25));
    p(c,"#587a89",[x,y,x+17,y-4,x+8,y+4,x+6,y+8,x+5,y+3]);
    p(c,"#fff1c9",[x,y,x+16,y-4,x+7,y+2]);p(c,"#bbd2c8",[x+7,y+2,x+15,y-3,x+6,y+6]);
    // Two spectators at the bleachers. A clamshell phone and an enthusiastic foam finger.
    const bob=Math.floor(t/16)%2;
    r(c,"#68556a",24,210,3,7);r(c,"#68556a",29,211,3,6);r(c,"#c7b3a2",23,216,5,2);r(c,"#c7b3a2",29,216,5,2);
    p(c,"#9a6470",[23,202,29,201,32,206,31,212,23,212,21,207]);r(c,"#c79377",24,198,6,6);
    p(c,"#655962",[23,197,29,196,31,199,31,201,28,201,27,199,23,201]);
    l(c,"#bd917c",28,205,31,206+bob,2);r(c,"#645d73",32,201+bob,3,5);r(c,"#b5ccd0",32,202+bob,2,2);
    r(c,"#657b72",567,215,3,6);r(c,"#62736e",572,214,3,7);r(c,"#ccaf8c",567,204,7,8);
    p(c,"#6a5d64",[566,205,567,202,573,202,576,205,572,206,566,206]);r(c,"#8b6666",566,211,9,6);
    const cheer=Math.floor(t/48)%2;r(c,"#b67879",563,204+cheer,3,9);r(c,"#d69e88",563,201+cheer,2,6);
    // School pennants tied between light standards, above the playable space.
    for(const [a,b] of [[0,135],[506,639]]){
      for(let i=a;i<b;i+=3){const u=(i-a)/(b-a),h=37+Math.round(22*4*u*(1-u));
        r(c,"#70888b",i,h,4,1);
        if((i-a)%15===6){const sway=Math.floor(1.4*Math.sin(t/19+i));p(c,(i%2?"#bf7979":"#efd49a"),[i,h+1,i+8,h+2,i+3+sway,h+11]);}
      }
    }
    if(!risers){
      risers=document.createElement("canvas");risers.width=640;risers.height=360;
      const layer=risers.getContext("2d");FT.R.platforms.forEach((s,i)=>deck(layer,s,i));
    }
    c.drawImage(risers,0,0);
    if(debug)for(const s of FT.R.platforms)r(c,"#a4f98e",s.x,s.y-1,s.w,1);
  }
  global.FTCourt={draw};
})(globalThis);
