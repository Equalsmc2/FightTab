/* All coordinates describe editable pixel clusters. The routines draw on integer grid cells. */
(function(g){
  "use strict";
  function rect(c,k,x,y,w,h){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function line(c,k,x0,y0,x1,y1,thick=1){
    x0=Math.round(x0);x1=Math.round(x1);y0=Math.round(y0);y1=Math.round(y1);
    const dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1;
    let e=dx+dy; c.fillStyle=k;
    while(true){c.fillRect(x0,y0,thick,thick);if(x0===x1&&y0===y1)return;
      const e2=2*e;if(e2>=dy){e+=dy;x0+=sx;}if(e2<=dx){e+=dx;y0+=sy;}}
  }
  function poly(c,k,pts) {
    c.fillStyle=k;
    const min=Math.min(...pts.filter((_,i)=>i%2)),max=Math.max(...pts.filter((_,i)=>i%2));
    for(let y=Math.floor(min);y<max;y++){
      const row=y+.5,cut=[];
      for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
        const a=pts[i+1],b=pts[j+1];
        if((a>row)!==(b>row))cut.push(pts[i]+(row-a)*(pts[j]-pts[i])/(b-a));
      }
      cut.sort((a,b)=>a-b);for(let i=0;i+1<cut.length;i+=2){
        const x=Math.ceil(cut[i]-.5);c.fillRect(x,y,Math.ceil(cut[i+1]-.5)-x,1);
      }
    }
  }
  function disk(c,k,cx,cy,r){
    c.fillStyle=k;for(let dy=-r;dy<=r;dy++){const w=Math.floor(Math.sqrt(r*r-dy*dy));c.fillRect(cx-w,cy+dy,2*w+1,1);}
  }
  function diamond(c,k,x,y,r){poly(c,k,[x,y-r,x+r,y,x,y+r,x-r,y]);}
  function star(c,k,x,y,r){line(c,k,x-r,y,x+r,y);line(c,k,x,y-r,x,y+r);if(r>3)diamond(c,k,x,y,2);}
  const glyphs={A:"4aeaa",B:"cacec",C:"68886",D:"caaac",E:"e8c8e",F:"e8c88",G:"68aa6",
    H:"aaeaa",I:"e444e",J:"222a4",K:"aacaa",L:"8888e",M:"aeeaa",N:"aeeea",O:"4aaa4",P:"cac88",
    Q:"4aa62",R:"cacab",S:"6862c",T:"e4444",U:"aaaa6",V:"aaaa4",W:"aaeea",X:"aa4aa",Y:"aa444",Z:"e248e",
    0:"eaaae",1:"4c44e",2:"e2e8e",3:"e2e2e",4:"aae22",5:"e8e2e",6:"e8eae",7:"e2222",8:"eaeae",9:"eae2e",
    ":":"04040",".":"00004","-":"00e00","/":"22488"," ":"00000"};
  function type(c,t,x,y,k,z=1){
    for(const a of t.toUpperCase()){const shape=glyphs[a];if(shape)for(let row=0;row<5;row++)for(let col=0;col<3;col++)
      if(parseInt(shape[row],16)&(8>>col))rect(c,k,x+col*z,y+row*z,z,z);x+=4*z;}
  }
  const people={
    lotte:{ink:"#30283c",skinShadow:"#c37e6d",skin:"#f0b18c",lit:"#ffe0ad",hairDeep:"#995848",hair:"#dc8f46",hairMid:"#fac76b",hairLit:"#fff1a9",eye:"#25488d",eyeLit:"#71d4eb",jacket:"#315184",cloth:"#4775a1",trim:"#dbe8dd",accent:"#f6c659",boot:"#3d344d"},
    ines:{ink:"#211f32",skinShadow:"#834e53",skin:"#b8765f",lit:"#de9d76",hairDeep:"#222034",hair:"#353047",hairMid:"#51475e",hairLit:"#74617a",eye:"#62415d",eyeLit:"#c894b3",jacket:"#333246",cloth:"#504459",trim:"#d5c5c2",accent:"#e493a7",boot:"#302a3c"}
  };
  g.FTPixel={rect,line,poly,disk,star,diamond,type,people};
})(globalThis);
