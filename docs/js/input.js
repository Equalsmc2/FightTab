(function(global){
  "use strict";
  const B=FT.B, maps=[
    {KeyA:B.LEFT,KeyD:B.RIGHT,KeyW:B.UP,KeyS:B.DOWN,Space:B.JUMP,KeyF:B.LIGHT,KeyG:B.HEAVY,KeyE:B.ABILITY,KeyH:B.SPECIAL,ShiftLeft:B.DODGE},
    {ArrowLeft:B.LEFT,ArrowRight:B.RIGHT,ArrowUp:B.UP,ArrowDown:B.DOWN,Enter:B.JUMP,KeyJ:B.LIGHT,KeyK:B.HEAVY,KeyI:B.ABILITY,KeyL:B.SPECIAL,ShiftRight:B.DODGE}];
  const keys=new Set(),held=[0,0],edge=[0,0],touch=new Map(),prevPad=[0,0,0,0],padEdge=[0,0,0,0];let touchEdge=0,active=()=>false;
  function refresh(){maps.forEach((map,i)=>{held[i]=0;for(const k of keys)held[i]|=map[k]||0;});}
  addEventListener("keydown",e=>{
    if(!active() || e.ctrlKey || e.metaKey || e.altKey || !maps.some(m=>m[e.code]))return;
    e.preventDefault();if(keys.has(e.code))return;keys.add(e.code);refresh();
    maps.forEach((m,i)=>{const bit=m[e.code]||0;edge[i]|=bit;if(bit&FT.actionMask)edge[i]|=held[i]&FT.directionMask;});
  });
  addEventListener("keyup",e=>{if(keys.delete(e.code)){refresh();if(active())e.preventDefault();}});
  const touchMask=()=>[...touch.values()].reduce((a,b)=>a|b,0);
  document.querySelectorAll("#touch [data-bit]").forEach(btn=>{
    const bit=Number(btn.dataset.bit);
    btn.addEventListener("pointerdown",e=>{e.preventDefault();if(!active())return;btn.setPointerCapture(e.pointerId);touch.set(e.pointerId,bit);touchEdge|=bit;if(bit&FT.actionMask)touchEdge|=touchMask()&FT.directionMask;btn.classList.add("pressed");});
    const off=e=>{touch.delete(e.pointerId);if(!(touchMask()&bit))btn.classList.remove("pressed");};
    for(const type of ["pointercancel","pointerup","lostpointercapture"])btn.addEventListener(type,off);
    btn.addEventListener("contextmenu",e=>e.preventDefault());
  });
  function clear(){keys.clear();held.fill(0);edge.fill(0);touch.clear();touchEdge=0;padEdge.fill(0);
    document.querySelectorAll("#touch .pressed").forEach(b=>b.classList.remove("pressed"));}
  function pads(){let devices=[];try{devices=navigator.getGamepads?.()||[];}catch(_){}
    for(let i=0;i<4;i++){
      const p=devices[i];let m=0;if(p){
        const b=k=>!!p.buttons[k]?.pressed, x=p.axes[0]||0,y=p.axes[1]||0;
        if(x<-.30||b(14))m|=B.LEFT;if(x>.30||b(15))m|=B.RIGHT;if(y<-.4||b(12))m|=B.UP;if(y>.4||b(13))m|=B.DOWN;
        if(b(0))m|=B.JUMP;if(b(2))m|=B.LIGHT;if(b(3))m|=B.HEAVY;if(b(1))m|=B.SPECIAL;if(b(6)||(p.buttons[6]?.value||0)>.5)m|=B.ABILITY;if(b(4)||b(5))m|=B.DODGE;
      }const pressed=m&~prevPad[i];padEdge[i]|=pressed;if(pressed&FT.actionMask)padEdge[i]|=m&FT.directionMask;prevPad[i]=m;
    }
  }
  function sample(device,includePad=false) {
    if(device==="k1"){const m=held[0]|touchMask()|(includePad?prevPad[0]:0),e=edge[0]|touchEdge|(includePad?padEdge[0]:0);
      edge[0]=0;touchEdge=0;if(includePad)padEdge[0]=0;return [m,e];}
    if(device==="k2"){const e=edge[1];edge[1]=0;return [held[1],e];}
    if(device?.startsWith("pad")){const i=Number(device.at(-1)),e=padEdge[i];padEdge[i]=0;return [prevPad[i],e];}
    return [0,0];
  }
  global.FTInput={sample,pads,clear,enable(fn){active=fn;}};
})(globalThis);
