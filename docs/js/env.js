/* Prop art fallback on the current low-resolution framebuffer (not an alternate campus style). */
(function (g) {
  "use strict";
  const FT = g.FT, INK = "#221c26";
  function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function ink(ctx, x, y, w, h, lw = 2) { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); }
  function prop(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y - p.h / 2);
    ctx.rotate(p.ang || 0);
    const K = FT.KINDS[p.kind], w = K[0], h = K[1];
    ctx.lineJoin = "round";
    const box = (c, x = -w / 2, y = -h / 2, ww = w, hh = h) => { rect(ctx, x, y, ww, hh, c); ink(ctx, x, y, ww, hh, 2); };
    switch (p.kind) {
      case "chair": {
        const c = p.variant === "lawn" ? "#3b8f6a" : "#2d6fb0";
        ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-10, 18); ctx.lineTo(-10, 0); ctx.lineTo(12, 0); ctx.lineTo(12, 18); ctx.moveTo(-10, 0); ctx.lineTo(-12, -18); ctx.stroke();
        ctx.strokeStyle = "#7d8792"; ctx.lineWidth = 2.5; ctx.stroke();
        box(c, -13, -2, 28, 5); box(c, -15, -19, 7, 18);
        break;
      }
      case "courtyardtable": {
        for(const x of [-w/2+12,w/2-17]){box("#53636a",x,-h/2+8,5,h-8);box("#53636a",x-4,h/2-4,13,4);}
        box("#789491",-w/2,-h/2,w,7);rect(ctx,-w/2+2,-h/2+1,w-4,2,"#c8d7cf");break;
      }
      case "desk": {
        const lunch = p.variant === "lunch", table = p.variant === "table";
        ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-26, -14); ctx.lineTo(-26, 20); ctx.moveTo(26, -14); ctx.lineTo(26, 20); ctx.stroke();
        ctx.strokeStyle = "#7d8792"; ctx.lineWidth = 3; ctx.stroke();
        box(lunch ? "#e8ecf0" : table ? "#8a6a4a" : "#c49a6c", -32, -20, 64, 8);
        if (!lunch && !table) box("#9aa3ad", -24, -10, 48, 10);
        break;
      }
      case "book": box(["#7a2335", "#2d3f66", "#3b6e4f", "#c9a24a"][p.id % 4]); rect(ctx, -w / 2 + 2, -1, w - 4, 2, "#f3eee1"); break;
      case "can": box(p.variant === "paint" ? "#e2772d" : ["#c0392b", "#2d6fb0", "#3b8f6a"][p.id % 3]); rect(ctx, -w / 2, -h / 2, w, 3, "#cfd4da"); break;
      case "paint": box("#d9d2c3"); rect(ctx, -w / 2, -2, w, 6, ["#e2772d", "#5ec4e8", "#7a2335"][p.id % 3]); break;
      case "tray": box("#e2772d"); break;
      case "trashcan": box("#5d6570"); rect(ctx, -w / 2 - 2, -h / 2, w + 4, 5, "#7d8792"); ctx.fillStyle = "rgba(0,0,0,.25)"; for (let i = -9; i <= 9; i += 6) ctx.fillRect(i - 1, -h / 2 + 8, 2, h - 12); break;
      case "cone": ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-13, 15); ctx.lineTo(13, 15); ctx.lineTo(3, -16); ctx.lineTo(-3, -16); ctx.closePath(); ctx.fill(); ctx.fillStyle = p.variant === "wet" ? "#f5c542" : "#f08a2c"; ctx.beginPath(); ctx.moveTo(-11, 13.5); ctx.lineTo(11, 13.5); ctx.lineTo(2, -14.5); ctx.lineTo(-2, -14.5); ctx.closePath(); ctx.fill(); rect(ctx, -6, -2, 12, 4, "#fff"); break;
      case "ball": ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill(); ctx.fillStyle = "#e2702d"; ctx.beginPath(); ctx.arc(0, 0, 6.6, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6.6, 0); ctx.lineTo(6.6, 0); ctx.moveTo(0, -6.6); ctx.lineTo(0, 6.6); ctx.stroke(); break;
      case "lacrosse": ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill(); ctx.fillStyle = "#f4f4f6"; ctx.beginPath(); ctx.arc(0, 0, 5.6, 0, 7); ctx.fill(); break;
      case "vending": {
        box(p.school ? "#e2772d" : "#c0392b");
        rect(ctx, -w / 2 + 6, -h / 2 + 8, 36, 64, "#2c2f36");
        for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) rect(ctx, -w / 2 + 9 + c * 11, -h / 2 + 12 + r * 15, 8, 11, ["#5ec4e8", "#f5c542", "#7cf29b", "#f07aa0"][(r + c) % 4]);
        rect(ctx, w / 2 - 18, -h / 2 + 14, 10, 30, "#d9d2c3"); rect(ctx, -w / 2 + 6, h / 2 - 22, 40, 12, "#1d1b20");
        break;
      }
      case "locker": box("#2d3f66"); ctx.fillStyle = "rgba(0,0,0,.25)"; for (let k = 0; k < 4; k++) ctx.fillRect(-12, -h / 2 + 10 + k * 5, 24, 2); break;
      case "cart": {
        const food = p.variant === "food";
        box(food ? "#c9cfd6" : "#7d8792", -w / 2, -h / 2, w, h - 10);
        if (food) { rect(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, 6, "#e8ecf0"); } else { for (let i = 0; i < 3; i++) { ctx.fillStyle = "#e2702d"; ctx.beginPath(); ctx.arc(-20 + i * 20, -h / 2 - 6, 8, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(); } }
        for (const wx of [-w / 2 + 10, w / 2 - 10]) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(wx, h / 2 - 5, 5, 0, 7); ctx.fill(); }
        break;
      }
      case "bookcart": {
        box(p.variant === "supply" ? "#3b8f6a" : "#8a6a4a", -w / 2, -h / 2, w, h - 10);
        for (let i = 0; i < 6; i++) rect(ctx, -w / 2 + 6 + i * 8, -h / 2 + 4, 6, 18, ["#7a2335", "#2d3f66", "#c9a24a", "#3b6e4f"][i % 4]);
        for (const wx of [-w / 2 + 10, w / 2 - 10]) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(wx, h / 2 - 5, 5, 0, 7); ctx.fill(); }
        break;
      }
      case "toolbox": box(p.variant === "case" ? "#2c2f36" : "#c0392b"); rect(ctx, -8, -h / 2 - 4, 16, 4, "#7d8792"); break;
      case "robot": box("#2d3f66", -w / 2, -h / 2, w, h - 8); rect(ctx, -w / 2 + 6, -h / 2 + 6, 10, 8, "#f5c542"); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-w / 2 + 10, h / 2 - 5, 6, 0, 7); ctx.arc(w / 2 - 10, h / 2 - 5, 6, 0, 7); ctx.fill(); rect(ctx, w / 2 - 8, -h / 2 - 10, 4, 10, "#7d8792"); break;
      case "stand": ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -h / 2 + 12); ctx.lineTo(0, h / 2); ctx.moveTo(-10, h / 2); ctx.lineTo(10, h / 2); ctx.stroke(); box("#3b3f48", -13, -h / 2, 26, 14); rect(ctx, -10, -h / 2 + 3, 20, 7, "#f3eee1"); break;
      case "easel": ctx.strokeStyle = "#8a6a4a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, h / 2); ctx.lineTo(0, -h / 2); ctx.lineTo(14, h / 2); ctx.stroke(); box("#fbd9c4", -14, -h / 2 + 6, 28, 26); break;
      case "trombone": if (p.flip) ctx.scale(-1, 1); FT.Char.drawTrombone(ctx, p.ext ? -15 : 3, -5, 0, p.ext, 1); break;
      case "led": FT.Char.ledPiece(ctx, 0, 0, p.variant, 1.1, 0, 0); break;
      case "debris": rect(ctx, -w / 2, -h / 2, w, h, p.variant === "glass" ? "rgba(200,230,245,.9)" : p.variant === "metal" ? "#7d8792" : "#8a6a4a"); break;
    }
    ctx.restore();
  }
  FT.Env = { prop };
})(globalThis);
