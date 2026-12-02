/* Shared seat colours and existing loose trombone/LED art for the single pixel renderer. */
(function (g) {
  "use strict";
  const FT = g.FT, INK = "#221c26";
  const SEAT_COLORS = ["#f4c430", "#5ec4e8", "#f07aa0", "#7bd389", "#b28cf0", "#f59e5b", "#e8e8e8", "#62e0c7"];
  const TEXEL=.75;
  function drawTrombone(ctx,x,y,ang,ext,s=1) {
    ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(s,s);
    const slide=ext?64:28;
    const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x*TEXEL,y*TEXEL,w*TEXEL,h*TEXEL);};
    const gold="#dcaa4f", shade="#a36a36", light="#ffdf86", rim="#694438";
    const tip=Math.round(slide/TEXEL);
    // The tip retains the original U bend and reaches the same contact point.
    rect(-11,-7,tip+12,6,INK);rect(-11,1,tip+12,6,INK);
    rect(tip-1,-6,5,12,INK);rect(tip+3,-4,3,8,INK);
    rect(-10,-5,tip+12,3,gold);rect(-10,3,tip+12,3,shade);
    rect(tip,-4,3,9,gold);rect(tip+2,-2,2,5,light);
    rect(-9,-5,tip+8,1,light);rect(-9,3,tip+7,1,gold);
    for (const x of [15,tip-6]){rect(x,-6,2,13,rim);rect(x+1,-5,1,11,gold);}
    rect(-41,-7,31,6,INK);rect(-45,-5,7,14,INK);rect(-42,6,41,6,INK);
    rect(-40,-5,30,3,gold);rect(-43,-3,3,11,shade);rect(-40,8,40,2,gold);
    // Flared bell in tapered brass bands and a dark inset lip.
    for(let i=-7;i<=13;i++){
      const top=1-Math.floor(Math.max(0,i+7)*.34);
      const bottom=9+Math.floor(Math.max(0,i+7)*.75);
      rect(i,top,1,bottom-top,INK);
      if(i>-7&&i<12){
        rect(i,top+1,1,bottom-top-2,gold);
        rect(i,top+2,1,2,light);
        rect(i,bottom-4,1,2,shade);
      }
    }
    rect(11,-5,3,28,rim);rect(12,-4,1,25,shade);rect(13,-3,1,23,gold);
    ctx.restore();
  }
  const LEDC = { amber: ["#ffb347", "#8a4b12"], white: ["#f4f6ff", "#6f7591"], red: ["#ff5d5d", "#7a1f1f"], green: ["#7cf29b", "#2c6b3d"] };
  function ledPiece(ctx, x, y, variant, s = 1, ang = 0, glow = 0) {
    const c = typeof variant === "number" ? Object.values(LEDC)[variant % 4] : LEDC[variant] || LEDC.amber;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
    if(glow){
      ctx.save();ctx.globalAlpha*=.24;ctx.fillStyle=c[0];
      ctx.fillRect(-4.5,-3.75,9,6);ctx.fillRect(-3,-5.25,6,9);ctx.restore();
    }
    const pixels=["...KKK...","..KlllK..",".KlWlllk.","KllWlllkK","KllllKlkK","KkkKK.KKK",".K.K...K.","..A.A....","..A..A...","..A...AA."];
    const colors={K:INK,l:c[0],k:c[1],W:"#fff8ec",A:"#a7aebe"};
    for(let row=0;row<pixels.length;row++)for(let col=0;col<pixels[row].length;col++){
      const color=colors[pixels[row][col]];if(!color)continue;
      ctx.fillStyle=color;ctx.fillRect((col-4)*TEXEL,(row-5)*TEXEL,TEXEL,TEXEL);
    }
    ctx.restore();
  }
  FT.Char = { SEAT_COLORS, drawTrombone, ledPiece };
})(globalThis);
