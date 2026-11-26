/* Special-move objects live in the same snapshot as fighters, seals, and the match clock. */
(function(global){
  "use strict";
  const rules=global.FT_RULES, specs=global.FTFighters.props;
  function release(s,p,kind) {
    // A fresh exam or pass replaces this student's previous copy.
    s.props=s.props.filter(o=>o.owner!==p.slot || o.kind!==kind);
    const quiz=kind==="quiz";
    s.props.push({id:++s.propId,kind,owner:p.slot,x:p.x+p.face*(quiz?16:9),y:p.y-(quiz?12:19),
      vx:quiz?0:p.face*specs[kind].speed,vy:0,face:p.face,age:0,hits:0,returning:false,landed:false,arm:quiz?specs.quiz.arm:0});
  }
  function onReturn(o){o.returning=true;o.hits=0;}
  function fly(o,spec,owner,solid,overlaps) {
    if(o.kind==="disc"){
      if(!o.returning && o.age>=spec.turn)onReturn(o);
      if(o.returning){
        const dx=owner.x-o.x,dy=owner.y-18-o.y,d=Math.hypot(dx,dy);
        if(d<=spec.returnSpeed+2)return false;
        o.vx=dx/d*spec.returnSpeed;o.vy=dy/d*spec.returnSpeed;
      }
    }
    const nx=o.x+o.vx,ny=o.y+o.vy;
    const box={x:nx-spec.w/2,y:ny-spec.h/2,w:spec.w,h:spec.h};
    if(overlaps(box,solid)){
      if(o.kind==="disc"&&!o.returning){onReturn(o);return true;}
      return false;
    }
    o.x=nx;o.y=ny;return true;
  }
  function drop(o,spec) {
    if(o.landed){if(o.arm>0)o.arm--;return;}
    const bottom=o.y+spec.h/2;o.vy=Math.min(7,o.vy+.34);o.y+=o.vy;
    let floor=Infinity;
    for(const platform of rules.platforms){
      if(o.x>=platform.x && o.x<=platform.x+platform.w && bottom<=platform.y && o.y+spec.h/2>=platform.y)
        floor=Math.min(floor,platform.y);
    }
    if(Number.isFinite(floor)){o.landed=true;o.y=floor-spec.h/2;o.vy=0;}
  }
  function advance(s,hits,hurtbox,overlaps,emit) {
    const deck=rules.platforms[0],solid={x:deck.x,y:deck.y,w:deck.w,h:deck.depth};
    s.props=s.props.filter(o=>{
      const owner=s.players.find(p=>p.slot===o.owner);
      if(!owner||!owner.stocks||owner.offline||owner.respawn)return false;
      const spec=specs[o.kind],quiz=o.kind==="quiz";
      if(++o.age>spec.life)return false;
      if(quiz)drop(o,spec);else if(!fly(o,spec,owner,solid,overlaps))return false;
      const b=rules.blast;
      if(o.x<b.left||o.x>b.right||o.y<b.top||o.y>b.bottom)return false;
      if(quiz&&(!o.landed||o.arm))return true;
      const area={x:o.x-spec.w/2,y:o.y-spec.h/2,w:spec.w,h:spec.h};
      let touched=false;
      for(const target of s.players){
        if(target===owner||!target.stocks||target.offline||target.respawn||target.inv||(o.hits&(1<<target.slot)))continue;
        const h=hurtbox(target);
        const dx=Math.max(h.x-o.x,0,o.x-(h.x+h.w)),dy=Math.max(h.y-o.y,0,o.y-(h.y+h.h));
        if(quiz?Math.hypot(dx,dy)>spec.radius:!overlaps(area,h))continue;
        const face=quiz?(Math.sign(target.x-o.x)||o.face):(Math.sign(o.vx)||o.face);
        hits.push({a:owner,b:target,face,move:spec,trap:true});
        o.hits|=1<<target.slot;touched=true;
      }
      if(touched&&quiz)emit(s,"quizPop",owner,{x:o.x,y:o.y});
      return !touched || o.kind==="disc";
    });
  }
  global.FTProps={release,advance};
  if(typeof module!=="undefined")module.exports=global.FTProps;
})(globalThis);
