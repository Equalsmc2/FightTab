/* In-match HUD drawn in screen space. Shows only what the local team could know. */
(function (g) {
  "use strict";
  const FT = g.FT, C = FT.campus;
  const NAVY = "#253a66", ORANGE = "#e2772d", BURG = "#7a2335", INK = "#1d1a22", PAPER = "#f6f1e7";
  const F = (w, s) => `${w} ${s}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
  const FB = s => `italic 900 ${s}px "Arial Black", "Segoe UI Black", "Helvetica Neue", Arial, sans-serif`;
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function fmt(ticks) { const s = Math.max(0, Math.ceil(ticks / 60)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function crest(ctx, x, y, r, team) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = team ? ORANGE : NAVY; ctx.beginPath(); ctx.moveTo(-r, -r); ctx.lineTo(r, -r); ctx.lineTo(r, r * 0.3); ctx.quadraticCurveTo(r, r, 0, r * 1.25); ctx.quadraticCurveTo(-r, r, -r, r * 0.3); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = team ? "#f5c542" : "#bcd6ee"; ctx.stroke();
    ctx.fillStyle = team ? "#fff3dc" : "#e9eef6"; ctx.font = FB(r * 1.1); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(team ? "S" : "N", 0, r * 0.05);
    ctx.restore();
  }
  function bannerText(w, b, team) {
    if (b.state === "stand") return w.flagHomes[b.team].label;
    if (b.state === "carried") { const c = w.fighter(b.carrier); return c ? "taken · " + (c.seat + 1) + " " + (c.label || c.name) : "taken"; }
    return (b.state === "thrown" ? "in flight" : "dropped") + " · " + (C.areas[b.room]?.short || "") + " · " + Math.ceil(b.timer / 60) + "s";
  }
  function draw(ctx, W, H, w, me, opt) {
    const em = FT.Embodied?.mode() || 'classic', s = Math.max(0.75, Math.min(1.6, H / 720)) * Math.max(.8, Math.min(1.4, Number(FT.Game?.settings?.hudScale) || 1));
    ctx.save(); ctx.scale(s, s);
    const VW = W / s, VH = H / s;
    if (me && opt.itemView && FT.ItemMarkers) {
      const rivalry=w.opt.mode==="rivalry", feedCount=Math.min(5,(opt.feed||[]).length);
      const top=Math.max(rivalry?144:30, rivalry&&VW<880?122+24*Math.max(feedCount,w.fighters.filter(f=>f.team===me.team&&f!==me).length)+30:14+24*feedCount+30, opt.practice?268:0);
      FT.ItemMarkers.draw(ctx,w,me,opt.itemView,opt.itemScale/s,VW,VH,{top,bottom:opt.toast?190:157});
    }
    if (w.opt.mode === "rivalry") { if (em === 'embodied') FT.Embodied.ctfBar(ctx, VW, w, me); else scoreboard(ctx, VW, w, me); }
    if (me && !opt.contactTableau && !(w.opt.track&&me.char==="dummy")) {const tall=me.char==="janny", y=VH-(tall?132:me.char==="dummy"?76:104);if (em === 'embodied') FT.Embodied.personal(ctx, 16, VH - 40, w, me, opt); else {playerCard(ctx, 16, y, w, me, opt);} comboCue(ctx,16,em === 'embodied' ? VH - 54 : y-8,me);}
    if (me && w.opt.mode === "rivalry") team(ctx, 16, VW<880?122:14, w, me);
    feed(ctx, VW, w, opt, w.opt.mode==="rivalry"&&VW<880?122:14);
    // Respawn note is live over the frozen viewport, drawn by main.js.
    if (w.opt.track&&me){ctx.save();ctx.fillStyle="rgba(29,26,34,.88)";rr(ctx,16,14,242,108,9);ctx.fill();ctx.textAlign="left";ctx.textBaseline="middle";ctx.font=F(900,10);ctx.fillStyle="#ead7ad";ctx.fillText("ATHLETICS · ENDLESS TRACK",28,28);ctx.font=FB(29);ctx.fillStyle="#fff";ctx.fillText(Math.abs(me.vx).toFixed(1),28,53);ctx.font=F(700,10);ctx.fillText("px / tick",115,58);ctx.fillText("BEST  "+(w.trackPeak||0).toFixed(1)+"  ·  DIST  "+Math.round(w.trackDistance||0)+" px",28,81);ctx.fillStyle="#ddd2bf";ctx.fillText("A/D + Shift · Tab: spawn opponents",28,104);ctx.restore();}
    else if (opt.practice) practice(ctx, VW, VH, w, me, opt);
    if(w.opt.track&&me?.char==='dummy'&&opt.blitzDiagnostics){const mate=w.fighter(me.yoMate),d=mate?FT.YOmotion.forecast(me,mate,me.yoRate||1):null,echoes=(w.residualTrails||[]).filter(e=>e.ownerId===me.id).length;ctx.save();ctx.fillStyle='rgba(29,26,34,.91)';rr(ctx,16,130,280,108,9);ctx.fill();ctx.fillStyle='#e9dfca';ctx.textAlign='left';ctx.textBaseline='middle';ctx.font=F(700,11);const rows=[`YOmotion: ${mate?Math.round(me.yoRate*100)+'% travel':'idle'}  ·  ETA ${d&&Number.isFinite(d.entry)?(d.entry/60).toFixed(2)+'s':'—'}`,`Residual: ${FT.YOmotion.echoReason(w,me)} (${echoes})`, `Prepared: ${me.blitzPrepare?.move||'—'}`,`Last input: ${me.echoFailure||'—'}`];rows.forEach((r,i)=>ctx.fillText(r,28,146+i*22));ctx.restore();}
    if(me){FT.Janny.highlight(ctx,w,me,opt.itemView,opt.itemScale/s,VW,VH);FT.Janny.wheel(ctx,w,me,...FT.Janny.wheelAnchor(me,opt.itemView,opt.itemScale/s,VW,VH),opt.abilityKey);}
    if (opt.toast) toast(ctx, VW, VH, opt.toast);
    ctx.restore();
  }
  function comboCue(ctx,x,y,f) {
    if((f.held&FT.util.NO_AUTO)||f.state!=="attack"||!f.chain?.length||f.chain.some(x=>x.startsWith("throw")))return;
    const P=FT.fighters[f.char], route=[...Object.values(P.autoRoutes),P.pursuitRoute].find(r=>r&&f.chain.length<=r.length&&f.chain.every((v,i)=>v===r[i]));
    if(!route||f.blocked||(!f.hitAny&&f.chain.length===1))return;
    const confirmed=f.chain.length-(f.hitAny?0:1);
    const title=(route===P.pursuitRoute?"PURSUIT":"AUTO COMBO")+"  "+confirmed+" / "+route.length;
    const move=P.moves[f.move]?.name||"";
    ctx.save();ctx.font=F(800,11);ctx.textAlign="left";ctx.textBaseline="middle";
    ctx.fillStyle="rgba(29,26,34,.88)";rr(ctx,x,y-25,Math.max(150,ctx.measureText(title+" · "+move).width+22),25,6);ctx.fill();
    ctx.fillStyle="#f4c430";ctx.fillText(title,x+10,y-12.5);const w=ctx.measureText(title).width;
    ctx.fillStyle="#fff";ctx.fillText(" · "+move,x+10+w,y-12.5);ctx.restore();
  }
  function scoreboard(ctx, VW, w, me) {
    const cx = VW / 2, y = 12, wd = 360;
    ctx.save();
    // two colour blocks meeting at the clock
    ctx.fillStyle = NAVY; rr(ctx, cx - wd / 2, y, wd / 2 + 4, 46, 10); ctx.fill();
    ctx.fillStyle = BURG; rr(ctx, cx - 4, y, wd / 2 + 4, 46, 10); ctx.fill();
    ctx.fillStyle = ORANGE; ctx.fillRect(cx + 40, y + 40, wd / 2 - 50, 6);
    ctx.fillStyle = "#bcd6ee"; ctx.fillRect(cx - wd / 2 + 10, y + 40, wd / 2 - 50, 6);
    ctx.fillStyle = PAPER; rr(ctx, cx - 44, y - 2, 88, 50, 9); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    const low = w.match.time < 60 * 60;
    ctx.fillStyle = low ? "#c0392b" : INK; ctx.font = FB(22); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(fmt(w.match.time), cx, y + 22);
    ctx.font = F(800, 9); ctx.fillStyle = "#6b6570"; ctx.fillText("FIRST TO " + w.opt.captureLimit, cx, y + 39);
    crest(ctx, cx - wd / 2 + 26, y + 20, 13, 0); crest(ctx, cx + wd / 2 - 26, y + 20, 13, 1);
    ctx.font = FB(30); ctx.fillStyle = "#fff"; ctx.fillText(w.match.score[0], cx - 70, y + 22); ctx.fillText(w.match.score[1], cx + 70, y + 22);
    ctx.font = F(800, 10); ctx.fillStyle = "#cfe0f2"; ctx.textAlign = "left"; ctx.fillText("OWLS", cx - wd / 2 + 46, y + 14);
    ctx.textAlign = "right"; ctx.fillStyle = "#ffe0c4"; ctx.fillText("WILDCATS", cx + wd / 2 - 46, y + 14);
    // banner status strips (public objective information)
    ctx.font = F(700, 11); ctx.textBaseline = "middle";
    for (const t of [0, 1]) {
      const b = w.banners[t], txt = bannerText(w, b, t);
      const bx = t ? cx + 6 : cx - wd / 2, by = y + 54, bw = wd / 2 - 6;
      ctx.fillStyle = b.state === "stand" ? "rgba(29,26,34,.72)" : t ? "rgba(226,119,45,.95)" : "rgba(84,130,200,.95)";
      rr(ctx, bx, by, bw, 20, 6); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.fillText((t ? "S: " : "N: ") + txt, bx + bw / 2, by + 10.5, bw-12);
    }
    if(me){
      const enemy=w.banners[1-me.team], home=me.team?"Suncrest Gym":"Northfield Gym", loc=C.areas[enemy.room]?.name||"campus";
      const text=me.banner>=0?`RETURN TO ${home.toUpperCase()} · CARRY TO SCORE`:enemy.state==="carried"?`ESCORT FLAG CARRIER · ${home}`:`${enemy.state==="stand"?"STEAL":"RECOVER"} ENEMY FLAG · ${loc}`;
      ctx.font=F(800,11);const width=Math.min(VW-24,Math.max(200,ctx.measureText(text).width+24));
      ctx.fillStyle="rgba(29,26,34,.84)";rr(ctx,cx-width/2,y+79,width,22,6);ctx.fill();
      ctx.fillStyle=me.banner>=0?"#ffda84":"#fff";ctx.textAlign="center";ctx.fillText(text,cx,y+90,width-16);
    }
    ctx.restore();
  }
  function bar(ctx, x, y, w, h, k, col, back = "rgba(0,0,0,.35)") { ctx.fillStyle = back; rr(ctx, x, y, w, h, h / 2); ctx.fill(); if (k > 0) { ctx.fillStyle = col; rr(ctx, x, y, Math.max(h, w * k), h, h / 2); ctx.fill(); } }
  function powerPanel(ctx,x,y,w,f,opt={}){
    const wood=f.char==='dummy', q=opt.tauntKey||'Q',e=opt.abilityKey||'E',g=f.woodGesture;
    const bank=wood?FT.Woodrow.bank(f):0, mask=wood?0:FT.Janny.display(w,f), preview=wood?f.woodPreview:null;
    const title=wood?(f.woodChain?'CADENCE ×'+f.woodChain+' · '+Math.hypot(f.vx,f.vy).toFixed(1):'CONSERVATION OF MOTION'):'STICKY NOTE PAIRS';
    const col=wood?'#387e79':'#9b713b', accent=wood?'#b6e9d9':'#f5d783';
    ctx.save();ctx.textBaseline='middle';ctx.fillStyle=col;ctx.font=F(900,9);ctx.textAlign='left';ctx.fillText(title,x,y+4);
    ctx.textAlign='right';ctx.fillText(wood?FT.Woodrow.amount(bank)+' P':((mask&255).toString(2).match(/1/g)||[]).length+'/8',x+216,y+4);
    for(let i=0;i<2;i++){
      const held=wood?false:f.stickyMode===i+1,age=wood?0:f.stickyHeld||0,ready=held&&age>=(wood?FT.Woodrow.hold:FT.Janny.hold);
      const xx=x+i*110,ink=(wood&&preview&&((i===0&&preview.external)||(i===1&&!preview.external))&&f.woodPreviewT>0)?'#f4d6a0':ready?'#f4d6a0':accent;
      ctx.fillStyle='rgba(48,42,53,.92)';rr(ctx,xx,y+12,106,26,7);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.05)';rr(ctx,xx+1,y+13,104,9,6);ctx.fill();
      ctx.fillStyle=held||wood&&preview&&((i===0&&preview.external)||(i===1&&!preview.external))&&f.woodPreviewT>0?ink:'#e6dfd2';rr(ctx,xx+5,y+17,17,17,4);ctx.fill();ctx.strokeStyle='rgba(29,26,34,.35)';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle=INK;ctx.font=F(900,11);ctx.textAlign='center';ctx.fillText(i===0?q:e,xx+13.5,y+25,16);
      ctx.textAlign='left';ctx.font=F(900,9);ctx.fillStyle='#fff9eb';ctx.fillText(wood?(i===0?'CAPTURE':'RELEASE'):(i===0?'COPY':'RECALL'),xx+28,y+20);
      ctx.font=F(700,8);ctx.fillStyle=ink;const sub=wood?(i===0?(f.woodAbsorbing?'Absorbing':'Tap on the beat'):(f.woodSteering?'Steering':'Aim · release')):(i===0?'Throw note':'Hold to unfold');ctx.fillText(sub,xx+28,y+30,74);
      if(held){ctx.fillStyle='rgba(82,98,94,.9)';ctx.fillRect(xx+28,y+35,74,3);ctx.fillStyle=ink;ctx.fillRect(xx+28,y+35,74*Math.min(1,age/FT.Janny.hold),3);} else if(wood&&i===0&&f.woodChain&&!f.woodStored){const t=Math.min(1,(f.woodBeatAge||0)/FT.MomentumRecursion.last);ctx.fillStyle='#52625e';ctx.fillRect(xx+28,y+35,74,3);ctx.fillStyle=(f.woodBeatAge>=16)?'#fff1ac':'#9be0ca';ctx.fillRect(xx+28,y+35,74*t,3);ctx.fillStyle='#f4d6a0';ctx.fillRect(xx+87,y+34,1,5);}
    }
    if(wood){
      const labels=['O PUNCH','O→ SCOOT','O↓ CATCH','O↑ BOUNCE'];
      labels.forEach((l,i)=>{ctx.fillStyle=i===3&&f.woodUsed&&!f.grounded?'#aaa1a0':'#514b56';ctx.font=F(800,8);ctx.textAlign='center';ctx.fillText(l,x+27+54*i,y+49,51);});
    }else{
      for(let i=0;i<8;i++){const xx=x+i*18,active=!!(mask&(1<<i)),pending=!!(mask&(1<<(i+8)));ctx.fillStyle='#d5cabc';ctx.fillRect(xx,y+42,13,13);if(active||pending){FT.Janny.paper(ctx,xx+1,y+43,11,i);if(pending){ctx.strokeStyle='#fff8e7';ctx.strokeRect(xx,y+42,13,13);}}}
      ctx.fillStyle='#6b6570';ctx.textAlign='right';ctx.font=F(700,9);ctx.fillText('LINKED PAIRS',x+216,y+49);
    }ctx.restore();
  }
  function playerCard(ctx, x, y, w, f, opt) {
    const P = FT.fighters[f.char];
    const team = f.team;
    ctx.save();
    const cardH=P.sticky?118:P.momentum?64:90;
    ctx.fillStyle = "rgba(246,241,231,.94)"; rr(ctx, x, y, 300, cardH, 12); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = team ? BURG : NAVY; rr(ctx, x, y, 62, cardH, 12); ctx.fill(); ctx.fillRect(x + 40, y, 22, cardH);
    // portrait (live rig, idle pose)
    ctx.save(); ctx.beginPath(); rr(ctx, x, y, 62, cardH, 12); ctx.clip();
    ctx.translate(x + 31, y + 132); ctx.scale(1.55, 1.55);
    FT.drawFighter(ctx, { x: 0, y: 0, face: 1, state: "stand", sf: 0, vx: 0, char: f.char, uniform: f.uniform, team: f.team }, { t: 0, seat: f.seat, uniform: f.uniform, fx: false, px: 2 });
    ctx.restore();
    ctx.fillStyle = FT.Char.SEAT_COLORS[f.seat % 8]; rr(ctx, x + 6, y + 6, 22, 18, 5); ctx.fill();
    ctx.fillStyle = INK; ctx.font = FB(12); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(f.seat + 1, x + 17, y + 15.5);
    ctx.textAlign = "left"; ctx.fillStyle = INK; ctx.font = FB(15); ctx.fillText((f.label || f.name).toUpperCase(), x + 72, y + 16);
    ctx.font = F(700, 10); ctx.fillStyle = "#6b6570"; ctx.fillText(C.areas[f.room] ? C.areas[f.room].name : "", x + 72, y + 31);
    // health
    const hk = f.hp / P.hp;
    bar(ctx, x + 72, y + 40, 216, 13, hk, hk > 0.35 ? (team ? ORANGE : "#4f7fd0") : "#d9534f", "rgba(29,26,34,.18)");
    ctx.fillStyle = INK; ctx.font = F(800, 10); ctx.textAlign = "right"; ctx.fillText(Math.ceil(f.hp), x + 286, y + 33);
    // abilities: time stop + four specials
    const myStop = w.stops.find(s => s.owner === f.id);
    const charging = f.state === "stopwind" || !!f.slideRev;
    const stopK = myStop ? myStop.t / myStop.max : f.stopCharge / P.stop.frames;
    const secs = ((myStop ? myStop.t : f.stopCharge)/60).toFixed(1);
    let icons = [
      ["E", (charging ? "REV " : f.state === "stopcast" ? "SET " : myStop ? "STOP " : f.stopCharge ? "BANK " : "HOLD ") + secs + "s", stopK, !!myStop || charging || f.state === "stopcast" || f.stopCharge >= P.stop.minCharge || f.stopCharge === 0, "#f4c430"],
      ["↓", w.cushions?.some(c=>c.owner===f.id&&c.queued)?"QUEUED":w.cushions?.some(c=>c.owner===f.id)?"POP":"PLANT", null, !w.cushions?.some(c=>c.owner===f.id&&c.queued), "#f4a5ae"],
      ["→", "POP-ITS", null, true, "#ffb347"],
      ["•", f.tromb ? "SLIDE" : "TOSS", null, true, "#e8b54a"],
      ["↑", "NET", null, true, "#c98b3a"]
    ];
    if(P.sticky)powerPanel(ctx,x+72,y+57,w,f,opt);
    else if(!P.momentum) {
    icons.forEach(([k, label, kk, ready, col], i) => {
      const ix = x + 72 + i * 44, iy = y + 60;
      ctx.fillStyle = ready ? INK : "rgba(29,26,34,.35)"; rr(ctx, ix, iy, 40, 24, 6); ctx.fill();
      if (kk !== null && kk > 0) { ctx.fillStyle = col; ctx.globalAlpha = ready ? 1 : 0.8; rr(ctx, ix, iy + 20, 40 * Math.max(0, Math.min(1, kk)), 4, 2); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.fillStyle = ready ? "#fff" : "rgba(255,255,255,.6)"; ctx.font = F(900, 8); ctx.textAlign = "center"; ctx.fillText(label, ix + 20, iy + 9);
      ctx.font = F(900, 9); ctx.fillStyle = ready ? col : "rgba(255,255,255,.5)"; ctx.fillText(k === "E" ? (opt.abilityKey || "E") : "O" + (k === "•" ? "" : k), ix + 20, iy + 17.5);
    });
    }
    if(f.state==="carried"&&f.heldBy){ctx.fillStyle=INK;ctx.font=F(900,12);ctx.textAlign="center";ctx.fillText(w.fighter(f.heldBy)?.team===f.team?"F / JUMP TO DISMOUNT":"MASH TO ESCAPE  "+(f.carryMash||0)+"/10",x+180,y-8);}
    if(f.state==="netted"){ctx.fillStyle=INK;ctx.font=F(900,12);ctx.textAlign="center";ctx.fillText("MASH TO ESCAPE  "+(f.netMash||0)+"/8",x+180,y-8);}
    if (f.banner >= 0) { ctx.fillStyle = f.banner ? ORANGE : NAVY; rr(ctx, x + 200, y + 6, 92, 18, 6); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = F(900, 10); ctx.textAlign = "center"; ctx.fillText("FLAG · I/B THROW", x + 246, y + 15.5); }
    ctx.restore();
  }
  function team(ctx, x, y, w, me) {
    const mates = w.fighters.filter(o => o.team === me.team && o !== me);
    ctx.save(); ctx.font = F(800, 10); ctx.textBaseline = "middle";
    mates.forEach((o, i) => {
      const yy = y + i * 24;
      ctx.fillStyle = "rgba(29,26,34,.62)"; rr(ctx, x, yy, 196, 20, 6); ctx.fill();
      ctx.fillStyle = FT.Char.SEAT_COLORS[o.seat % 8]; rr(ctx, x + 3, yy + 3, 16, 14, 4); ctx.fill();
      ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.fillText(o.seat + 1, x + 11, yy + 10.5);
      ctx.fillStyle = "#fff"; ctx.textAlign = "left";
      const st = o.state === "dead" ? "respawning " + Math.ceil(o.respawn / 60) + "s" : (C.areas[o.room] || {}).short || "";
      ctx.fillText((o.label || o.name).slice(0, 10), x + 24, yy + 10.5);
      ctx.fillStyle = "#cfc8d8"; ctx.textAlign = "right"; ctx.fillText(st, x + 190, yy + 10.5);
      ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(x + 24, yy + 16, 70, 2); ctx.fillStyle = o.hp > 35 ? "#7be07f" : "#ff7a5c"; ctx.fillRect(x + 24, yy + 16, 70 * o.hp / 100, 2);
      if (o.banner >= 0) { ctx.fillStyle = "#f4c430"; ctx.beginPath(); ctx.arc(x + 100, yy + 10, 4, 0, 7); ctx.fill(); }
    });
    ctx.restore();
  }
  function feed(ctx, VW, w, opt, y=14) {
    const items = opt.feed || [];
    ctx.save(); ctx.font = F(800, 11); ctx.textBaseline = "middle"; ctx.textAlign = "right";
    items.slice(-5).forEach((it, i) => {
      const a = Math.min(1, it.life / 40);
      ctx.globalAlpha = a;
      const tw = Math.min(VW<880?Math.max(80,VW-240):Math.max(140,(VW-380)/2-20),ctx.measureText(it.text).width+20);
      ctx.fillStyle = it.team === 1 ? "rgba(122,35,53,.88)" : it.team === 0 ? "rgba(37,58,102,.88)" : "rgba(29,26,34,.8)";
      rr(ctx, VW - 16 - tw, y + i * 24, tw, 20, 6); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillText(it.text, VW - 26, y+10.5+i*24, tw-20);
    });
    ctx.restore();
  }
  function respawnNote(ctx, VW, VH, me) {
    ctx.save(); ctx.fillStyle = "rgba(29,26,34,.8)"; rr(ctx, VW / 2 - 120, VH / 2 - 26, 240, 52, 12); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = FB(18); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("BACK IN " + Math.ceil(me.respawn / 60), VW / 2, VH / 2 - 4);
    ctx.font = F(700, 10); ctx.fillStyle = "#cfc8d8"; ctx.fillText(me.team ? "Respawning in the Suncrest gym" : "Respawning in the Northfield gym", VW / 2, VH / 2 + 15);
    ctx.restore();
  }
  function practice(ctx, VW, VH, w, me, opt) {
    if (!me) return;
    const width=Math.min(314, VW-24), x=VW-width-16, y=70;
    const statsHeight=opt.ledSummary ? 168 : 150;
    ctx.save(); ctx.fillStyle = "rgba(29,26,34,.82)"; rr(ctx, x, y, width, statsHeight, 10); ctx.fill();
    ctx.fillStyle = "#f4c430"; ctx.font = FB(12); ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText("PRACTICE · Tab for tools", x + 12, y + 16);
    ctx.font = F(700, 11); ctx.fillStyle = "#fff";
    const m = me.state === "attack" ? FT.fighters[me.char||"canary"].moves[me.move] : null;
    const lines = [
      "State: " + me.state + "  frame " + me.sf,
      m ? `${me.move} ${m.name}: ${m.s}f start · ${m.a} active · ${m.r} recovery` : "Move: —",
      "Last combo: " + (opt.lastCombo || "—"),
      "Dummy: " + (opt.dummy || "stand") + "  · hitboxes " + (opt.hitboxes ? "on" : "off"),
      "Speed " + Math.abs(me.vx).toFixed(1) + " / " + me.vy.toFixed(1) + " px/f",
      "Room: " + (C.areas[me.room] || {}).name
    ];
    if(opt.ledSummary)lines.splice(3,0,"Pop-it chain: "+opt.ledSummary);
    lines.forEach((l, i) => ctx.fillText(l, x + 12, y + 38 + i * 18,width-24));
    ctx.restore();
    if(opt.practiceControls!==false) practiceKeys(ctx,VW,VH,x,y+statsHeight+8,width,{...opt,normalOnly:FT.fighters[me.char]?.powers===false&&!FT.fighters[me.char]?.momentum, momentum:FT.fighters[me.char]?.momentum,sticky:FT.fighters[me.char]?.sticky});
  }
  // Use the live keyboard mapping rather than hard-coded defaults. Practice only.
  function practiceKeyRows(keys,label){
    const k=a=>(keys?.[a]||[]).map(label).filter(Boolean).join('/')||'—';
    const move=k('left')+'/'+k('right'), dir=k('up')+'/'+k('down'), dash=k('dash'), guard=k('guard'), sp=k('special');
    return [[move+' · '+dir,'Move / aim / climb'],[k('jump'),'Jump / double jump'],[dash+' + direction (hold)','Sprint; tap to dash'],[k('down')+' + direction + '+dash,'Slide'],[guard+' · '+guard+' + '+dash,'Guard / parry · dodge / roll'],[k('light')+' / '+k('medium')+' / '+k('heavy'),'Light / medium / heavy'],[sp+' · '+sp+' + direction','Trombone / pop-its / cushion / net'],[k('ability')+' (hold / release / press)','Rev / bank / stop time'],[k('grab')+' · '+k('interact'),'Grab / throw · F: interact / doors'],[k('env')+' · '+k('pass')+' · '+k('ping'),'Lift / pass / ping'],['Tab · Esc · M','Tools / pause / map']];
  }
  function practiceKeys(ctx,VW,VH,x,y,width,opt){
    const rows=practiceKeyRows(FT.Input?.keys()?.[0],v=>FT.Input?.label(v)||v).filter((_,i)=>!opt.normalOnly||i!==6&&(i!==7||opt.sticky));
    if(opt.sticky){rows[6]=[(opt.tauntKey||"Q")+" / "+(opt.abilityKey||"E"),"Copy note / recall pair (hold: wheel)"];rows[7][1]="Grab / throw · F: doors";}
    if(opt.momentum){rows[6][1]="Kinetic punch / scooter / catch / bounce";rows[7]=[(opt.tauntKey||"Q")+" / "+(opt.abilityKey||"E"),"Tap: capture/release · hold: absorb/steer"];rows[8][1]="Grab banks · F: interact / doors";}
    const compact=VH<590, step=compact?19:23, height=30+rows.length*step;
    // For short windows, use the top-left space when the tools panel is closed.
    if(y+height>VH-16&&!opt.practiceTools&&VW>=width*2+48){x=16;y=70;}
    if(y+height>VH-16){y=Math.max(4,VH-height-8);if(VW>=width*2+48)x=16;}
    ctx.save();ctx.fillStyle='rgba(29,26,34,.86)';rr(ctx,x,y,width,height,10);ctx.fill();ctx.textAlign='left';ctx.textBaseline='middle';
    ctx.fillStyle='#f4c430';ctx.font=FB(12);ctx.fillText('CONTROLS · keyboard',x+12,y+15);
    rows.forEach(([key,desc],i)=>{const yy=y+29+i*step;if(i%2===0){ctx.fillStyle='rgba(255,255,255,.045)';ctx.fillRect(x+7,yy-7,width-14,step);}ctx.font=F(800,compact?10:11);ctx.fillStyle='#f6e6ae';ctx.fillText(key,x+12,yy+1,width*.48-12);ctx.font=F(600,compact?10:11);ctx.fillStyle='#fff';ctx.fillText(desc,x+width*.48,yy+1,width*.52-10);});
    ctx.restore();
  }
  function toast(ctx, VW, VH, t) {
    ctx.save(); ctx.font = F(800, 12); const tw = ctx.measureText(t).width + 28;
    ctx.fillStyle = "rgba(29,26,34,.85)"; rr(ctx, VW / 2 - tw / 2, VH - 150, tw, 28, 8); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(t, VW / 2, VH - 136); ctx.restore();
  }
  // Campus map: factual layout, teammates, public banner state. No enemy positions.
  function map(ctx, W, H, w, me, hoverRoom, layerView = 0) {
    const pad = 40, sx = Math.min((W - pad * 2) / C.TOTAL, (H-160)/(1640*1.6)), sy = sx * 1.6;
    const oy = H / 2 + 1640 * sy / 2 - 40;
    ctx.save();
    ctx.fillStyle = "rgba(20,18,26,.9)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff"; ctx.font = FB(22); ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText("CAMPUS MAP", pad, 26);
    ctx.font = F(600, 12); ctx.fillStyle = "#cfc8d8"; ctx.fillText("Click a room to ping it for your team (optional). Shows teammates, banners and your equipment.", pad, 56);
    const left=(W-C.TOTAL*sx)/2;
    const X = x => left + x * sx, Y = y => oy + y * sy;
    const rooms = [];
    // Hidden layers are drawn where they really are: directly behind the main campus at the same x scale. Layer 1 (interiors)
    // keeps its floor height; layer 2 (ducts) sits just above the interior it runs over. Same x as the foreground, so distances match.
    const LY = FT.Layers, hidden = r => r.layer > 0;
    const lowerOf = r => r.layer === 2 ? C.areaList.find(q => q.layer === 1 && q.x0 === r.x0 && q.x1 === r.x1) : null;
    const span = r => {                       // map-space world rectangle for any room
      if (!hidden(r)) return { y0: r.y0, y1: r.y1 };
      if (r.layer === 1) return { y0: r.y0 - LY.offset(1), y1: r.y1 - LY.offset(1) };
      const low = lowerOf(r), top = low ? low.y0 - LY.offset(1) : r.y0 - LY.offset(2), h = r.y1 - r.y0;
      return { y0: top - h - 6, y1: top - 6 };
    };
    const mapY = (room, y) => { const r = C.rooms[room]; if (!r || !hidden(r)) return y; const sp = span(r); return sp.y1 + (y - r.y1); };
    const hiddenFront = layerView === 1;
    const my = (x, y) => { const r = C.areaList.find(q => q.layer > 0 && x >= q.x0 && x <= q.x1 && y >= q.y0 - 30 && y <= q.y1 + 30); return r ? mapY(r.id, y) : y; };
    const draw = (r, ghost) => {
      const sp = span(r), x0 = X(r.x0), y0 = Y(sp.y0), x1 = X(r.x1), y1 = Y(sp.y1);
      const tint = r.layer === 2 ? "150,170,180" : "110,205,190";
      if (ghost) { ctx.fillStyle = hidden(r) ? `rgba(${tint},.13)` : "rgba(130,130,140,.10)"; }
      else if (hidden(r)) ctx.fillStyle = `rgba(${tint},.42)`;
      else {
        ctx.fillStyle = r.school === 0 ? "rgba(84,130,200,.32)" : r.school === 1 ? "rgba(226,119,45,.32)" : "rgba(160,160,160,.25)";
        if (r.outdoor) ctx.fillStyle = r.school === 0 ? "rgba(84,130,200,.12)" : r.school === 1 ? "rgba(226,119,45,.12)" : "rgba(160,160,160,.12)";
      }
      if (!ghost && hoverRoom === r.id) ctx.fillStyle = "rgba(244,196,48,.45)";
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.save(); if (hidden(r) && ghost) ctx.setLineDash([4, 3]);
      ctx.strokeStyle = hidden(r) ? `rgba(${tint},${ghost ? .55 : .9})` : `rgba(255,255,255,${ghost ? .12 : .35})`; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); ctx.restore();
      if (ghost && !hidden(r)) return;
      ctx.fillStyle = ghost ? "rgba(220,240,236,.7)" : "#fff"; ctx.font = F(800, hidden(r) ? 9 : 10); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(r.theme === "vent" ? "" : r.short, (x0 + x1) / 2, r.theme === "roof" ? (y0+y1)/2 : r.outdoor ? Y(-60) - 12 : (y0 + y1) / 2);
      if (!ghost) rooms.push({ id: r.id, x0, y0, x1, y1 });
    };
    const order = C.areaList.slice().sort((a, b) => (a.layer || 0) - (b.layer || 0));
    // back to front: whatever is not the active view is a faint ghost behind it
    for (const r of order) if (hiddenFront ? !hidden(r) : hidden(r)) draw(r, true);
    for (const r of order) if (hiddenFront ? hidden(r) : !hidden(r)) draw(r, false);
    // vent routes: dashed riser at each grate, crawl time along the duct
    ctx.save(); ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
    const hall = new Map();
    for (const v of C.vents || []) {
      const dr = C.rooms[v.duct.room], dsp = span(dr), lowY = mapY(v.drop.room, v.ceiling), gx = X(v.x);
      ctx.strokeStyle = "#f4c430"; ctx.beginPath(); ctx.moveTo(gx, Y(lowY)); ctx.lineTo(gx, Y((dsp.y0 + dsp.y1) / 2)); ctx.stroke();
      ctx.fillStyle = "#f4c430"; ctx.fillRect(gx - 3, Y(lowY) - 1.5, 6, 3); ctx.beginPath(); ctx.arc(gx, Y((dsp.y0 + dsp.y1) / 2), 2.5, 0, 7); ctx.fill();
      const k = dr.id; if (!hall.has(k)) hall.set(k, []); hall.get(k).push(v);
    }
    ctx.setLineDash([]);
    ctx.font = F(800, 9); ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    const all = (C.vents || []).slice().sort((a, b) => a.x - b.x);
    for (let i = 0; i + 1 < all.length; i++) {
      const a = all[i], b = all[i + 1]; if (b.x - a.x > 900 || a.id >= 3 !== b.id >= 3) continue;
      const mid = (X(a.x) + X(b.x)) / 2, ds = span(C.rooms[b.duct.room]);
      ctx.fillStyle = "#f4c430"; ctx.fillText("~" + Math.max(1, Math.round((b.x - a.x) / FT.CRAWL_SPEED / 60)) + "s", mid, Y(ds.y0) - 2);
    }
    ctx.restore();
    // layer view toggle
    { const bw = 168, bh = 24, bx = W - pad - bw, by = 26;
      ctx.fillStyle = "rgba(255,255,255,.12)"; rr(ctx, bx, by, bw, bh, 6); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = F(800, 11); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(hiddenFront ? "SHOWING: HIDDEN ROOMS" : "SHOWING: MAIN CAMPUS", bx + bw / 2, by + bh / 2 + 1);
      ctx.font = F(600, 10); ctx.fillStyle = "#cfc8d8"; ctx.fillText("click to switch  -  yellow = vents (crawl time)", bx + bw / 2, by + bh + 12);
      rooms.unshift({ id: -2, toggle: true, x0: bx, y0: by, x1: bx + bw, y1: by + bh }); }
    // doors (with state), ladders, lift, breakables
    for (const d of [...C.doors,...(C.backgroundDoorLeaves||[])]) { const st = w.doorState(d); ctx.fillStyle = st.state !== "closed" ? "#f4c430" : "#e9e3d6"; ctx.fillRect(X(d.x0) - 1, Y(my(d.x0, d.y0)), Math.max(3, X(d.x1) - X(d.x0) + 2), Y(d.y1) - Y(d.y0)); }
    for (const l of C.ladders) { ctx.strokeStyle = "#cfc8d8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(l.x0), Y(my(l.x0, l.y0))); ctx.lineTo(X(l.x0), Y(my(l.x0, l.y0) + (l.y1 - l.y0))); ctx.stroke(); }
    for (const p of C.plats) if (p.y0 !== p.y1) { ctx.strokeStyle = "#cfc8d8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(p.x0), Y(my(p.x0, p.y0))); ctx.lineTo(X(p.x1), Y(my(p.x0, p.y0) + (p.y1 - p.y0))); ctx.stroke(); }
    C.breakables.forEach(k => { ctx.fillStyle = w.breaks[k.id].broken ? "#f4c430" : "#8fd1f0"; ctx.fillRect(X(k.x0), Y(my(k.x0, k.y0)), Math.max(3, X(k.x1) - X(k.x0)), Math.max(3, Y(k.y1) - Y(k.y0))); });
    if(w.opt.mode==="rivalry")for(const st of C.stands){const x=X(st.x),y=Y(st.y);ctx.strokeStyle=st.team?ORANGE:"#7fb0f0";ctx.lineWidth=2;ctx.strokeRect(x-6,y-8,12,8);ctx.fillStyle="#fff";ctx.font=F(800,10);ctx.textAlign="center";ctx.fillText("GYM GOAL",x,y+12);}
    // teammates
    for (const o of w.fighters) {
      if (!me || o.team !== me.team || o.state === "dead") continue;
      ctx.fillStyle = FT.Char.SEAT_COLORS[o.seat % 8]; ctx.beginPath(); ctx.arc(X(o.x), Y(mapY(o.room, o.y) - 30), o === me ? 6 : 4.5, 0, 7); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = o === me ? 2 : 1; ctx.stroke();
    }
    if(w.opt.mode==="rivalry")for(const b of w.banners){const x=X(b.x),y=Y(b.y-60)-9;ctx.fillStyle=b.team?ORANGE:"#7fb0f0";ctx.strokeStyle="#201a26";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+13,y-4);ctx.lineTo(x,y+1);ctx.closePath();ctx.stroke();ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x,y+7);ctx.stroke();ctx.font=F(800,10);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.fillText((b.team?"S":"N")+" FLAG",x,y-15);}
    if(w.opt.mode==="rivalry"){ctx.font=F(700,12);ctx.textAlign="left";ctx.fillStyle="#fff";ctx.fillText("FLAG = steal / recover     GYM GOAL = carry enemy flag here",pad,H-35);}
    for (const p of w.pings) if (me && p.team === me.team) { ctx.strokeStyle = "#f4c430"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y + 60), 9, 0, 7); ctx.stroke(); }
    FT.ItemMarkers?.drawMap(ctx,w,me,X,Y);
    ctx.restore();
    return { rooms, toWorld: (px, py) => ({ x: (px - left) / sx, y: (py - oy) / sy }) };
  }
  FT.HUD = { draw, map, fmt, crest, practiceKeyRows, powerPanel, drawPowerCard(ctx,x,y,w,f,opt){ctx.save();ctx.fillStyle="rgba(246,241,231,.96)";rr(ctx,x,y,236,72,9);ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=INK;ctx.stroke();powerPanel(ctx,x+10,y+8,w,f,opt);ctx.restore();}, drawRespawn(ctx,W,H,me){const s=Math.max(.75,Math.min(1.6,H/720));ctx.save();ctx.scale(s,s);respawnNote(ctx,W/s,H/s,me);ctx.restore();} };
})(globalThis);
