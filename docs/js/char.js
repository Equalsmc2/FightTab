/* Shared seat colours and existing loose trombone/LED art for the single pixel renderer. */
(function (g) {
  "use strict";
  const FT = g.FT, INK = "#221c26";
  const SEAT_COLORS = ["#f4c430", "#5ec4e8", "#f07aa0", "#7bd389", "#b28cf0", "#f59e5b", "#e8e8e8", "#62e0c7"];
  const TEXEL=.75;
  // Shared original pixel instrument. Coordinates in world units, 0.75-unit texels.
  // +X is the extending slide; the bell stays fixed. All consumers use this art.
  const brass=['#30232a','#795039','#ad7338','#d49a46','#edbb64','#ffe5a0','#fff4ca','#5c3b32','#a9a4a1','#e8dfca'];
  const instruments=new Map();
  function tromboneArt(ext=false){
    if(instruments.has(!!ext))return instruments.get(!!ext);
    const x0=-39,y0=-8,w=ext?148:100,h=35,px=new Int8Array(w*h);px.fill(-1);
    const put=(x,y,c)=>{if(x>=0&&x<w&&y>=0&&y<h)px[y*w+x]=c;};
    const field=(fn)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=fn(x0+(x+.5)*TEXEL,y0+(y+.5)*TEXEL);if(c>=0)put(x,y,c);}};
    const tube=(points,r=1.9,silver=false)=>{field((x,y)=>{let best=1e9,signed=0;for(let i=1;i<points.length;i++){const [ax,ay]=points[i-1],[bx,by]=points[i],dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/L)):0,ex=x-ax-dx*t,ey=y-ay-dy*t,d=Math.hypot(ex,ey);if(d<best){best=d;signed=ey;}}if(best>r)return -1;if(best>r-.65)return 0;if(silver)return signed<-.25?9:8;return signed<-.65?5:signed<.15?4:signed<.75?3:2;});};
    const rect=(l,t,r,b,c)=>field((x,y)=>x>=l&&x<r&&y>=t&&y<b?c:-1);
    // Rear tuning bow and fixed bell tube. Distinct negative space between tubes.
    tube([[2,-4],[-26,-4],[-31,-3],[-34,0],[-34,5],[-31,8],[-26,10],[-10,10]],2.25);
    // Inner slide, mouthpiece receiver and cup, with nickel-silver ferrules.
    tube([[-11,-4],[21,-4]],1.45,true);tube([[-8,4.5],[21,4.5]],1.45,true);
    tube([[-13,-4],[-20,-4]],1.3,true);rect(-22,-6,-19,-2,0);rect(-21.3,-5.4,-19,-2.6,9);
    const d=ext?36:0,tip=30+d;
    tube([[2+d,-4],[tip-5,-4],[tip-2,-3.5],[tip,0],[tip-2,3.8],[tip-5,4.5],[2+d,4.5]],2.15);
    // Fixed and movable cross-braces; both have visible sockets and highlights.
    for(const x of [0,10+d]){tube([[x,-3.8],[x,4.4]],1.45);rect(x-1.6,-5.3,x+1.6,-2,2);rect(x-1,-4.9,x+.2,-2.8,5);rect(x-1.6,3,x+1.6,6,2);rect(x-1,3.4,x+.2,5.4,5);}
    // Trumpet-family flare: narrow throat, curved expansion, dark bell interior.
    field((x,y)=>{if(x< -12||x>12)return -1;const t=(x+12)/24,cy=10-2.5*t,rad=2.1+9.5*t**2.65,q=(y-cy)/rad;if(Math.abs(q)>1)return -1;if(Math.abs(y-cy)>rad-.7)return 0;if(q<-.53)return 5;if(q<-.25)return 4;if(q<.26)return 3;if(q<.65)return 2;return 1;});
    // Elliptical rim and inset opening rather than a solid yellow block.
    field((x,y)=>{const u=(x-12)/2.7,v=(y-7.5)/11.5,q=u*u+v*v;if(q>1)return -1;if(q>.77)return 0;if(q>.53)return v<-.18?5:3;if(q>.40)return 2;return u<-.12?7:0;});
    rect(-10,8.2,-7,9,5);rect(-6,8.2,-2,9,4);
    const runs=[];for(let y=0;y<h;y++)for(let x=0;x<w;){const c=px[y*w+x];let end=x+1;while(end<w&&px[y*w+end]===c)end++;if(c>=0)runs.push([x0+x*TEXEL,y0+y*TEXEL,(end-x)*TEXEL,c]);x=end;}
    const art={x0,y0,w,h,step:TEXEL,px,colors:brass,runs,grips:[[0,4.5],[10,4.5]]};instruments.set(!!ext,art);return art;
  }
  function drawTrombone(ctx,x,y,ang,ext,s=1) {
    const a=tromboneArt(ext);ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(s,s);
    for(const [x,y,w,c] of a.runs){ctx.fillStyle=a.colors[c];ctx.fillRect(x,y,w,a.step);}ctx.restore();
  }
  FT.TromboneArt={get:tromboneArt};
  // Paper-wrapped throw snap. The legacy ledPiece API stays available to tools.
  function ledPiece(ctx, x, y, variant, s = 1, ang = 0, glow = 0) {
    ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(s,s);
    const pixels=["....KK...","...KSK...","....KWK..","...KWWK..","..KWWSSK.",".KWWWSsK.",".KWWSssK.","..KSSsK..","...KKK..."];
    const colors={K:"#665b60",W:"#fff9ed",S:"#ded8d0",s:"#b8aeb0"};
    for(let row=0;row<pixels.length;row++)for(let col=0;col<pixels[row].length;col++){
      const color=colors[pixels[row][col]];if(!color)continue;
      ctx.fillStyle=color;ctx.fillRect((col-4)*TEXEL,(row-4)*TEXEL,TEXEL,TEXEL);
    }
    ctx.restore();
  }
  FT.Char = { SEAT_COLORS, drawTrombone, ledPiece };
})(globalThis);
