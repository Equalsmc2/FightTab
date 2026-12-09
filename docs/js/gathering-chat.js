/* Gathering: host-authenticated, bounded conversation and a quiet material overlay. */
(function(g){'use strict';
const FT=g.FT, G=()=>FT.Game, channels=['lobby','match','team'];
const clean=v=>typeof v==='string'?Array.from(v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim()).slice(0,240).join(''):'';
const member=(n,id)=>id===0?!!n.profile:!!n.slots?.[id]&&n.room.slots.includes(id);
const team=(n,id)=>n.massMatchTeams?.[id];
const active=(n,id)=>n.activeSlots?.has(id)===true;
const state=n=>n.chat||(n.chat={serial:0,history:[],rates:new Map(),typing:new Map()});
function allowed(n,id,ch){return member(n,id)&&channels.includes(ch)&&(ch==='lobby'||active(n,id));}
function audience(n,id,ch){if(ch==='lobby')return n.room.slots.filter(k=>member(n,k));if(ch==='match')return n.room.slots.filter(k=>active(n,k));return n.room.slots.filter(k=>active(n,k)&&team(n,k)===team(n,id));}
let model={messages:[],seen:new Set(),muted:new Set(),typing:new Map(),bubbles:new Map(),channel:'lobby',opened:false,unread:0,pending:new Map(),seq:0};
let el,log,input,tabbar,button,status,typingNode,form,follow=true,lastNet,lastMode,lastTyping=0,dirty=false;
function reset(){model={messages:[],seen:new Set(),muted:new Set(),typing:new Map(),bubbles:new Map(),channel:'lobby',opened:false,unread:0,pending:new Map(),seq:0};lastNet=null;lastMode=null;follow=true;dirty=true;if(el){el.hidden=true;el.classList.remove('open');input.value='';log.replaceChildren();}FT.Input?.clear?.();}
function route(n,packet,ids){for(const id of ids){if(id===0)receive(n,packet);else n.room.sendPrivate(id,packet);}}
function ack(n,id,nonce,error){const m={t:'chatAck',nonce,error};if(id===0)receive(n,m);else n.room.sendPrivate(id,m);}
function hostReceive(n,id,m,now=Date.now()){
 if(!n.mass||!n.host||!member(n,id))return false;const st=state(n),ch=m.channel;
 if(m.t==='chatTyping'){if(ch!=='lobby'||active(n,id))return false;const prev=st.typing.get(id)||0;if(now-prev<1800)return false;st.typing.set(id,now);const p={t:'chatTyping',slot:id,name:id===0?n.profile.name:n.slots[id].name};n.room.broadcast(p);receive(n,p);return true;}
 const nonce=m.nonce,txt=clean(m.text);if(!Number.isSafeInteger(nonce)||nonce<1)return false;
 const rate=st.rates.get(id)||{last:-Infinity,window:now,count:0,nonce:0};if(nonce<=rate.nonce)return false;rate.nonce=nonce;st.rates.set(id,rate);
 if(!allowed(n,id,ch)||!txt){ack(n,id,nonce,'Channel unavailable or message empty.');return false;}
 if(now-rate.window>=10000){rate.window=now;rate.count=0;}
 if(now-rate.last<700||rate.count>=6){ack(n,id,nonce,'Slow down a little.');return false;}rate.last=now;rate.count++;
 const p={t:'chatMessage',id:++st.serial,slot:id,name:id===0?n.profile.name:n.slots[id].name,channel:ch,text:txt,round:n.round||0};
 st.history.push(p);if(st.history.length>80)st.history.shift();
 if(ch==='lobby'){n.room.broadcast(p);receive(n,p);}else route(n,p,audience(n,id,ch));ack(n,id,nonce,'');return true;
}
function system(n,text){if(!n?.mass||!n.host)return;const p={t:'chatMessage',id:++state(n).serial,slot:-1,name:'Gathering',channel:'lobby',text:clean(text),round:n.round||0};n.room.broadcast(p);receive(n,p);}
function receive(n,m){if(!n?.mass)return false;
 if(m.t==='chatAck'){const pending=model.pending.get(m.nonce);if(pending){model.pending.delete(m.nonce);if(status)status.textContent=m.error||'';if(m.error&&input&&!input.value)input.value=pending.text;}return true;}
 if(m.t==='chatTyping'){if(!Number.isSafeInteger(m.slot)||m.slot===n.room.local||model.muted.has(m.slot)||!G()?.hub?.online)return false;model.typing.set(m.slot,{name:clean(m.name),until:Date.now()+2500});return true;}
 if(m.t!=='chatMessage'||!Number.isSafeInteger(m.id)||!Number.isSafeInteger(m.slot)||!channels.includes(m.channel)||!clean(m.text)||model.seen.has(m.id))return false;
 if(m.channel!=='lobby'&&(G()?.hub?.online||m.round!==(n.round||0)))return false;
 model.seen.add(m.id);if(model.seen.size>300)model.seen.delete(model.seen.values().next().value);
 if(model.muted.has(m.slot))return false;const msg={...m,text:clean(m.text),name:clean(m.name),at:Date.now()};model.messages.push(msg);if(model.messages.length>100)model.messages.shift();model.typing.delete(m.slot);
 if(m.channel==='lobby'&&m.slot>=0){model.bubbles.set(m.slot,msg);if(model.bubbles.size>100)model.bubbles.delete(model.bubbles.keys().next().value);}
 if(m.slot!==n.room.local&&(!model.opened||model.channel!==m.channel)){model.unread++;if(el&&m.text.toLowerCase().includes('@'+String(n.profile.name).toLowerCase())){el.classList.remove('mention');void el.offsetWidth;el.classList.add('mention');}}
 dirty=true;return true;
}
function send(text,ch=G()?.hub?.online?'lobby':model.channel){const n=G()?.net,txt=clean(text);if(!n?.mass||!txt)return false;if(model.pending.size>=8){if(status)status.textContent='Waiting for the host to acknowledge messages.';return false;}const nonce=++model.seq,m={t:'chatSend',channel:ch,text:txt,nonce};model.pending.set(nonce,{text:txt,at:Date.now()});if(n.host)hostReceive(n,0,m);else n.room.send(0,m);return true;}
function node(tag,cls,txt){const v=g.document.createElement(tag);if(cls)v.className=cls;if(txt!==undefined)v.textContent=txt;return v;}
function build(){if(el||!g.document?.body)return;el=node('section','gather-chat');el.hidden=true;el.setAttribute('aria-label','Gathering chat');button=node('button','gc-toggle','Chat · Enter');button.type='button';button.onclick=()=>model.opened?close():open();el.append(button);
 const panel=node('div','gc-panel');tabbar=node('div','gc-tabs');tabbar.setAttribute('aria-label','Chat channel');for(const ch of channels){const t=node('button','gc-tab',ch==='lobby'?'Lobby':ch==='match'?'Match':'Team');t.type='button';t.dataset.channel=ch;t.onclick=()=>{model.channel=ch;follow=true;dirty=true;render();input.focus();};tabbar.append(t);}panel.append(tabbar);
 log=node('div','gc-log');log.setAttribute('role','log');log.setAttribute('aria-live','polite');log.tabIndex=0;log.onscroll=()=>{follow=log.scrollHeight-log.scrollTop-log.clientHeight<28;};panel.append(log);
 typingNode=node('div','gc-typing');panel.append(typingNode);form=node('form','gc-form');input=node('input','gc-input');input.type='text';input.maxLength=240;input.autocomplete='off';input.placeholder='Say something…';input.setAttribute('aria-label','Chat message');const sendButton=node('button','gc-send','Send');sendButton.type='submit';form.append(input,sendButton);panel.append(form);status=node('div','gc-status');status.setAttribute('role','status');panel.append(status);el.append(panel);g.document.body.append(el);
 form.onsubmit=e=>{e.preventDefault();const txt=input.value;if(!clean(txt))return;input.value='';if(send(txt)){form.classList.remove('sent');void form.offsetWidth;form.classList.add('sent');}else input.value=txt;input.focus();};
 input.oninput=()=>{const n=G()?.net,now=Date.now();if(n?.mass&&G()?.hub?.online&&model.channel==='lobby'&&now-lastTyping>2000){lastTyping=now;const m={t:'chatTyping',channel:'lobby'};if(n.host)hostReceive(n,0,m);else n.room.send(0,m);}};
 g.addEventListener('keydown',e=>{if(!G()?.net?.mass||e.isComposing)return;const inChat=!!e.target?.nodeType&&el.contains(e.target);if(e.key==='Escape'&&model.opened){e.preventDefault();e.stopImmediatePropagation();close();return;}if(e.key==='Enter'&&!inChat&&!['INPUT','TEXTAREA','SELECT','BUTTON'].includes(e.target?.tagName)&&!FT.UI?.blocking?.()){e.preventDefault();e.stopImmediatePropagation();open();return;}if(inChat&&e.target!==input&&!["Enter"," ","Tab"].includes(e.key)){e.stopImmediatePropagation();}},true);
}
function open(){build();if(!el||!G()?.net?.mass)return;model.opened=true;model.unread=0;el.classList.add('open');FT.Input?.clear?.();follow=true;dirty=true;render();input.focus();}
function close(){model.opened=false;el?.classList.remove('open');input?.blur();FT.Input?.clear?.();dirty=true;}
function render(){if(!el)return;const n=G()?.net;if(!n?.mass)return;const match=!G()?.hub?.online;
 if(!match&&model.channel!=='lobby')model.channel='lobby';for(const t of tabbar.children){t.hidden=t.dataset.channel!=='lobby'&&!match;t.setAttribute('aria-pressed',String(t.dataset.channel===model.channel));}
 button.textContent=model.opened?'Close · Esc':`Chat${model.unread?' · '+Math.min(model.unread,99):' · Enter'}`;
 const prior=log.scrollTop;log.replaceChildren();const rows=model.messages.filter(m=>m.channel===model.channel&&(m.channel==='lobby'||m.round===n.round)&&!model.muted.has(m.slot));
 for(const m of (model.opened?rows:rows.slice(-4))){const row=node('div','gc-message'+(m.slot<0?' gc-system':''));row.dataset.at=m.at;const name=node('strong','gc-name',m.name+(m.slot<0?'':': ')),txt=node('span','gc-text',m.text);row.append(name,txt);
 if(m.slot>=0&&m.slot!==n.room.local){const actions=node('span','gc-actions');const reply=node('button','gc-action','Reply');reply.type='button';reply.onclick=()=>{open();input.value='@'+m.name+' '+input.value;input.focus();};const mute=node('button','gc-action','Mute');mute.type='button';mute.onclick=()=>{model.muted.add(m.slot);model.bubbles.delete(m.slot);model.typing.delete(m.slot);status.textContent=m.name+' muted for this session.';dirty=true;render();};actions.append(reply,mute);row.append(actions);}log.append(row);}
 if(follow||!model.opened)log.scrollTop=log.scrollHeight;else log.scrollTop=prior;dirty=false;}
let next=0;function sync(){const n=G()?.net;if(!n?.mass){if(el&&!el.hidden)reset();return;}if(!g.document?.body)return;build();if(!el)return;if(lastNet!==n){lastNet=n;lastMode=null;dirty=true;}el.hidden=false;const mode=G()?.hub?.online?'lobby':'match';if(lastMode!==mode){lastMode=mode;model.channel=mode==='match'?'match':'lobby';close();dirty=true;}el.classList.toggle('combat',mode==='match');if(dirty)render();const now=Date.now();if(now<next)return;next=now+200;
 for(const [id,v] of model.typing)if(v.until<now)model.typing.delete(id);for(const [id,v] of model.bubbles)if(now-v.at>6500)model.bubbles.delete(id);for(const [id,v] of model.pending)if(now-v.at>12000){model.pending.delete(id);status.textContent='Message not acknowledged. Try again.';if(!input.value)input.value=v.text;}
 const names=[...model.typing.values()].map(x=>x.name);typingNode.textContent=mode==='lobby'&&names.length?names.slice(0,3).join(', ')+' typing…':'';for(const row of log.children)row.classList.toggle('old',now-Number(row.dataset.at)>8500);}
function bubble(c,x,y,id){if(model.muted.has(id))return;const m=model.bubbles.get(id),typing=model.typing.get(id),now=Date.now();if(!m&&(!typing||typing.until<now))return;const age=m?now-m.at:0;if(m&&age>6500)return;const txt=m?Array.from(m.text).slice(0,54).join('')+(m.text.length>54?'…':''):'···';c.save();c.globalAlpha*=m?Math.min(1,Math.max(0,(6500-age)/800)):0.7;c.font='11px system-ui';const w=Math.min(330,c.measureText(txt).width+16);c.fillStyle='rgba(29,19,46,.88)';c.strokeStyle='rgba(205,178,247,.48)';c.beginPath();if(c.roundRect)c.roundRect(x-w/2,y-22,w,20,7);else c.rect(x-w/2,y-22,w,20);c.fill();c.stroke();c.fillStyle='#f3eaff';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,x,y-12,w-12);c.restore();}
FT.GatheringChat={clean,audience,allowed,hostReceive,receive,system,send,reset,sync,bubble,focused:()=>model.opened,model:()=>model};
})(globalThis);
