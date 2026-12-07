/* Room service: Firebase (Enter project) signalling + WebRTC data channels, with the
   original Firestore relay fallback and LAN server directory. Ported from FightTab v0.6.0
   rooms.js; the collection, document shape and rules are unchanged so no live rules change
   is required. Client compatibility is enforced by FT.edition in the roster handshake. */
(function (global) {
  "use strict";
  const ABC="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function randomCode(n=12) {
    return Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>ABC[b&31]).join("");
  }
  const normalize=s=>s.toUpperCase().replace(/[\s-]/g,"");
  const display=s=>s.match(/.{1,4}/g)?.join("-")||"";
  const valid=s=>s.length===12&&[...s].every(c=>ABC.includes(c));
  const until=()=>Date.now()+10*60*1000;
  const signalVersion=1;
  function later(ms) {return new Promise(r=>setTimeout(r,ms));}
  function pretty(err) {
    const code=String(err?.code||"");
    if (code.includes("operation-not-allowed")||code.includes("admin-restricted-operation")||code.includes("configuration-not-found"))
      return "Enter needs anonymous sign-in. The project owner can run SETUP_ENTER_ONLINE.bat once.";
    if (code.includes("permission-denied")) return "Enter denied room access. The project owner may need to run SETUP_ENTER_ONLINE.bat once.";
    if (code.includes("unavailable")||code.includes("network-request-failed")||/dynamically imported|module script/i.test(err?.message||""))
      return "Could not reach Enter. Check the connection or use the LAN launcher.";
    return err?.message||"Could not open the room.";
  }
  let firebasePromise;
  async function firebase() {
    if(!firebasePromise) firebasePromise=(async()=>{
      const base="https://www.gstatic.com/firebasejs/10.14.1/";
      const [appLib,A,F]=await Promise.all(["firebase-app.js","firebase-auth.js","firebase-firestore.js"].map(s=>import(base+s)));
      const conf=global.FightTabConfig;
      const app=appLib.getApps().find(a=>a.name==="FightTab")||appLib.initializeApp(
        {apiKey:conf.apiKey,projectId:conf.projectId,appId:conf.appId,authDomain:conf.projectId+".firebaseapp.com"},"FightTab");
      const auth=A.getAuth(app);
      await A.setPersistence(auth,A.inMemoryPersistence);
      const user=auth.currentUser||(await A.signInAnonymously(auth)).user;
      return {F,db:F.getFirestore(app),uid:user.uid,user};
    })().catch(e=>{firebasePromise=undefined;throw e;});
    return firebasePromise;
  }
  async function cloudDirectory(mass=false) {
    const {F,db,uid,user}=await firebase();
    const collection=mass?"fighttab_gathering_rooms_v1":"fighttab_rooms_v2";
    const room=c=>F.doc(db,collection,c);
    const seat=(c,n)=>F.doc(db,collection,c,"seats",String(n));
    const gathering=F.doc(db,"fighttab_gathering_v1","current");
    // createDocument is atomic even when an older project has more permissive rules.
    async function createOnly(collection,id,fields) {
      const url="https://firestore.googleapis.com/v1/projects/"+global.FightTabConfig.projectId+
        "/databases/(default)/documents/"+collection+"?documentId="+encodeURIComponent(id);
      const r=await fetch(url,{method:"POST",headers:{Authorization:"Bearer "+await user.getIdToken(),"Content-Type":"application/json"},
        body:JSON.stringify({fields}),signal:AbortSignal.timeout(12000)});
      if(!r.ok){const reply=await r.json().catch(()=>({}));
        const code=(reply.error?.status||"unavailable").toLowerCase().replaceAll("_","-");
        throw Object.assign(Error(reply.error?.message||"Room service unavailable."),{code});}
    }
    const txt=stringValue=>({stringValue});
    return {
      async create(c) { await createOnly(collection,c,{host:txt(uid),version:{integerValue:String(signalVersion)},open:{booleanValue:true},down:txt(""),expires:{timestampValue:new Date(until()).toISOString()}}); },
      async check(c) {
        const doc=await F.getDocFromServer(room(c));
        if(!doc.exists() || !doc.data().open || doc.data().expires.toMillis()<=Date.now()) throw Error("This room is closed or has expired.");
        if(doc.data().version!==signalVersion) throw Error("Both players need the same FightTab version.");
      },
      async claim(c,data) {
        for(let i=1;i<=(mass?12:7);i++) {
          const n=mass?1+(crypto.getRandomValues(new Uint32Array(1))[0]%999999999):i;
          try { await createOnly(collection+"/"+c+"/seats",String(n),{nonce:txt(data.nonce),offer:txt(data.offer),mode:txt(data.mode),up:txt(""),uid:txt(uid),answer:txt(""),...(mass?{priv:txt("")}:{})}); return n; }
          catch(e) { if(e.code!=="permission-denied"&&e.code!=="already-exists") throw e; }
        }
        throw Error("No open seat. The room may be full, closed, or missing the FightTab rules.");
      },
      async discover(){const d=await F.getDocFromServer(gathering);const v=d.data();return v&&v.expires.toMillis()>Date.now()?{code:v.code,count:v.count}:null;},
      async publish(c){return F.runTransaction(db,async tx=>{const d=await tx.get(gathering),v=d.data();if(v&&v.expires.toMillis()>Date.now())return false;tx.set(gathering,{host:uid,code:c,count:1,expires:F.Timestamp.fromMillis(Date.now()+90000)});return true;});},
      async renew(c,count){await F.runTransaction(db,async tx=>{const d=await tx.get(gathering),v=d.data();if(!v||v.code!==c||v.host!==uid)throw Error("The Mass Lobby host lease ended.");tx.update(gathering,{count,expires:F.Timestamp.fromMillis(Date.now()+90000)});tx.update(room(c),{expires:F.Timestamp.fromMillis(until())});});},
      async unpublish(c){await F.runTransaction(db,async tx=>{const d=await tx.get(gathering);if(d.data()?.code===c&&d.data()?.host===uid)tx.delete(gathering);});},
      privateDown:(c,n,priv)=>F.updateDoc(seat(c,n),{priv}),
      watchSeats(c,fn,fail) {
        return F.onSnapshot(F.collection(room(c),"seats"),snap=>{
          fn(snap.docs.map(d=>({...d.data(),slot:Number(d.id)})));
        },fail);
      },
      watchSeat(c,n,fn,fail) { return F.onSnapshot(seat(c,n),snap=>{if(snap.exists()||!snap.metadata.fromCache)fn(snap.exists()?snap.data():null);},fail); },
      watchRoom(c,fn,fail){return F.onSnapshot(room(c),s=>{if(s.exists()||!s.metadata.fromCache)fn(s.exists()?s.data():null);},fail);},
      up:(c,n,up)=>F.updateDoc(seat(c,n),{up}),
      down:(c,down)=>F.updateDoc(room(c),{down}),
      switchRelay:(c,n)=>F.updateDoc(seat(c,n),{mode:"relay"}),
      async answer(c,n,nonce,answer) {
        await F.runTransaction(db,async tx=>{
          const ref=seat(c,n),d=await tx.get(ref);
          if(d.exists() && d.data().nonce===nonce && !d.data().answer) tx.update(ref,{answer});
        });
      },
      async release(c,n,nonce) {
        await F.runTransaction(db,async tx=>{
          const ref=seat(c,n),d=await tx.get(ref); if(d.exists()&&d.data().nonce===nonce) tx.delete(ref);
        });
      },
      async lock(c) {await F.updateDoc(room(c),{open:false});},
      async destroy(c) {
        await F.updateDoc(room(c),{open:false});
        const docs=await F.getDocsFromServer(F.collection(room(c),"seats"));
        for(let i=0;i<docs.docs.length;i+=400){const batch=F.writeBatch(db);docs.docs.slice(i,i+400).forEach(d=>batch.delete(d.ref));await batch.commit();}await F.deleteDoc(room(c));
      }
    };
  }
  function lanDirectory(mass=false) {
    const key=randomCode(32);
    async function api(c,path="",method="GET",data) {
      const response=await fetch((c==="gathering"?"/_fighttab/gathering":"/_fighttab/rooms/"+c)+path,{method,cache:"no-store",
        headers:{"Content-Type":"application/json","X-FightTab-Session":key},
        body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(10000)});
      const result=await response.json();
      if(!response.ok) throw Error(result.error||"LAN host unavailable.");
      return result;
    }
    function watch(read,fn,fail) {
      let live=true; (async()=>{while(live){try {const v=await read(); if(live)fn(v);}
        catch(e){if(live)fail(e);return;} await later(55);}})(); return ()=>{live=false;};
    }
    return {
      create:c=>api(c,"","POST",mass?{mass:true}:undefined), check:c=>api(c),
      discover:async()=>{const v=await api("gathering");return v.code?v:null;},
      publish:async c=>(await api("gathering","","POST",{code:c})).ok,
      renew:(c,count)=>api("gathering","","PATCH",{code:c,count}),
      unpublish:c=>api("gathering","","DELETE",{code:c}),
      privateDown:(c,n,priv)=>api(c,"/seats/"+n,"PATCH",{priv}),
      claim:async(c,data)=>(await api(c,"/seats","POST",data)).slot,
      watchSeats:(c,fn,fail)=>watch(()=>api(c,"/seats"),fn,fail),
      watchSeat:(c,n,fn,fail)=>watch(()=>api(c,"/seats/"+n),fn,fail),
      watchRoom:(c,fn,fail)=>watch(()=>api(c),fn,fail),
      up:(c,n,up)=>api(c,"/seats/"+n,"PATCH",{up}),
      down:(c,down)=>api(c,"","PATCH",{down}),
      switchRelay:(c,n)=>api(c,"/seats/"+n,"PATCH",{mode:"relay"}),
      answer:(c,n,nonce,answer)=>api(c,"/seats/"+n,"PATCH",{nonce,answer}),
      release:(c,n,nonce)=>api(c,"/seats/"+n,"DELETE",{nonce}),
      lock:c=>api(c,"","PATCH",{open:false}),destroy:c=>api(c,"","DELETE")
    };
  }
  async function ice(lan) {
    if(lan) return [];
    const {iceConfigUrl,iceServers}=global.FightTabConfig;
    if(!iceConfigUrl) return iceServers;
    const u=new URL(iceConfigUrl,location.href);
    if(u.protocol!=="https:") throw Error("The relay configuration URL must use HTTPS.");
    const res=await fetch(u,{cache:"no-store",signal:AbortSignal.timeout(6000)});
    if(!res.ok) throw Error("The configured relay service is unavailable.");
    const result=await res.json();
    if(!Array.isArray(result.iceServers)) throw Error("The relay service returned an invalid ICE configuration.");
    return result.iceServers;
  }
  async function describe(pc,kind) {
    await pc.setLocalDescription(kind==="offer"?await pc.createOffer():await pc.createAnswer());
    if(pc.iceGatheringState!=="complete") {
      await new Promise(resolve=>{
        const done=()=>{clearTimeout(timer);pc.removeEventListener("icegatheringstatechange",update);resolve();};
        const update=()=>{if(pc.iceGatheringState==="complete"||pc.signalingState==="closed")done();};
        const timer=setTimeout(done,6500);pc.addEventListener("icegatheringstatechange",update);update();
      });
    }
    if(pc.signalingState==="closed"||!pc.localDescription) throw Error("Connection closed.");
    return pc.localDescription.sdp;
  }
  class Room {
    constructor(lan,callbacks,profile={},mass=false) {
      this.mass=mass;
      this.fighter=profile; this.fighters={};
      this.lan=lan; this.cb=callbacks; this.slots=[0]; this.local=-1; this.code=""; this.peers=new Map();
      this.closed=false; this.locked=false; this.ownsRoom=false; this.watches=[]; this.timers=new Set();
      this.relaying=false;this.outbox=null;this.beat=null;
    }
    async init() {
      [this.dir,this.servers]=await Promise.all([this.lan?lanDirectory(this.mass):cloudDirectory(this.mass),ice(this.lan).catch(()=>[])]);
      if(this.closed) throw Error("Room closed.");
    }
    timer(fn,ms) {const id=setTimeout(()=>{this.timers.delete(id);if(!this.closed)fn();},ms);this.timers.add(id);return id;}
    untilOpen() {this.expiry=this.timer(()=>{if(!this.locked)this.fail(Error("The room invitation expired. Create a fresh room."));},595000);}
    fail(e) {if(!this.closed)this.cb.error(pretty(e));}
    async host() {
      this.local=0; this.fighters[0]=this.fighter; await this.init(); this.code=randomCode();
      await this.dir.create(this.code); this.ownsRoom=true;
      if(this.closed){await this.dir.destroy(this.code).catch(()=>{});this.ownsRoom=false;return;}
      if(this.mass){if(!await this.dir.publish(this.code)){await this.dir.destroy(this.code).catch(()=>{});this.ownsRoom=false;throw Object.assign(Error("Another player opened Gathering first."),{gatheringRace:true});}this.published=true;if(this.closed){await this.dir.unpublish(this.code).catch(()=>{});await this.dir.destroy(this.code).catch(()=>{});this.ownsRoom=false;return;}this.lease=setInterval(()=>this.refreshMass(),25000);}
      if(this.closed) {await this.dir.destroy(this.code).catch(()=>{});return;}
      this.watches.push(this.dir.watchSeats(this.code,rows=>this.syncSeats(rows),e=>this.fail(e)));
      if(!this.mass)this.untilOpen();this.cb.lobby(this.slots);
    }
    async refreshMass(){if(!this.mass||!this.ownsRoom||this.closed||this.renewing)return;this.renewing=true;try{await this.dir.renew(this.code,this.slots.length);}catch(e){if(!this.closed)this.fail(e);}finally{this.renewing=false;}}
    async join(code) {
      this.code=normalize(code);if(!valid(this.code))throw Error("Enter the twelve characters from the room invitation.");
      await this.init(); await this.dir.check(this.code); if(this.closed)return;
      this.nonce=randomCode(20);
      let peer,offer="";
      if(!this.lan&&typeof RTCPeerConnection==="function"){
        try{peer=this.peer(0,this.nonce,true);offer=await describe(peer.pc,"offer");}catch{this.dropTransport(0);peer=null;}
      }
      if(this.closed)return;
      this.local=await this.dir.claim(this.code,{nonce:this.nonce,offer,mode:peer?"direct":"relay"});
      if(this.closed) {await this.dir.release(this.code,this.local,this.nonce).catch(()=>{});return;}
      if(!peer){this.guestRelay();return;}
      let applying=false;
      const watch=this.dir.watchSeat(this.code,this.local,async row=>{
        if(this.closed||peer.live)return;
        if(!row || row.nonce!==this.nonce){this.fail(Error("That seat was released. Join a new room."));return;}
        if(!row.answer||applying)return;applying=true;
        try{await peer.pc.setRemoteDescription({type:"answer",sdp:row.answer});}catch(e){this.fail(e);}
      },e=>{if(!peer.live)this.fail(e);});
      this.watches.push(watch); if(peer.live)this.stopWatch();
      this.timer(()=>{if(!peer.live&&!this.relaying)this.fallback();},9500);
    }
    async fallback(){
      if(this.closed||this.relaying||this.switching||this.local<1)return;
      this.switching=true;this.stopWatch();this.dropTransport(0);
      try{await this.dir.switchRelay(this.code,this.local);if(!this.closed)this.guestRelay();}
      catch(e){this.fail(e);}
    }
    dropTransport(n){const p=this.peers.get(n);if(p){this.peers.delete(n);clearTimeout(p.bye);p.privateOut?.close();p.pc?.close();}}
    guestRelay(){
      this.relaying=true;this.cb.status(this.lan?"Joining the LAN host…":"Joining through Enter’s relay…");
      const reader=new FTRelay.Reader();this.lastHost=Date.now();
      this.outbox=new FTRelay.Writer(data=>this.dir.up(this.code,this.local,data),this.lan?36:165,e=>this.fail(e));
      this.outbox.push({t:"hello",edition:FT.edition,fighter:this.fighter});
      const disconnected=()=>this.fail(Error("The host left the room."));
      this.watches.push(this.dir.watchRoom(this.code,row=>{
        if(this.closed)return;if(!row){disconnected();return;}
        if(reader.take(row.down,m=>{
          if(m.t==="roster"){this.receiveRoster(m);return;}
          this.cb.message(0,m);
        }))this.lastHost=Date.now();
      },disconnected));
      if(this.mass){const priv=new FTRelay.Reader();this.watches.push(this.dir.watchSeat(this.code,this.local,row=>{if(!row||row.nonce!==this.nonce){disconnected();return;}priv.take(row.priv,m=>this.cb.message(0,m));},disconnected));}
      this.beat=setInterval(()=>{
        if(Date.now()-this.lastHost>45000){this.fail(Error("The host stopped responding."));return;}
        if(Date.now()-this.outbox.last>3500)this.outbox.push({t:"pulse"});
      },2000);
    }
    hostRelay(r){
      this.dropTransport(r.slot);
      const p={relay:true,live:true,nonce:r.nonce,reader:new FTRelay.Reader(),seen:Date.now()};this.peers.set(r.slot,p);
      if(!this.outbox){
        this.outbox=new FTRelay.Writer(data=>this.dir.down(this.code,data),this.lan?40:240,e=>this.fail(e));
        this.beat=setInterval(()=>{
          const relays=[...this.peers].filter(([,v])=>v.relay);
          if(relays.length&&Date.now()-this.outbox.last>3500)this.outbox.push({t:"pulse"});
          for(const [n,guest] of relays)if(Date.now()-guest.seen>45000)this.remove(n,guest,true);
        },2000);
      }
      this.roster();return p;
    }
    syncSeats(rows) {
      if(this.closed)return;
      for(const [n,p] of [...this.peers]) {
        if(!rows.some(r=>r.slot===n&&r.nonce===p.nonce))this.remove(n,p,false);
      }
      for(const r of rows) {
        if(!Number.isSafeInteger(r.slot)||r.slot<1||(!this.mass&&r.slot>7)||r.slot>999999999)continue;
        let existing=this.peers.get(r.slot);
        if(r.mode==="relay"){
          if(!existing?.relay){if(this.locked)continue;existing=this.hostRelay(r);}
          if(existing.reader.take(r.up,m=>this.cb.message(r.slot,m)))existing.seen=Date.now();
          continue;
        }
        if(existing||this.locked||typeof RTCPeerConnection!=="function")continue;
        const p=this.peer(r.slot,r.nonce,false);
        (async()=>{await p.pc.setRemoteDescription({type:"offer",sdp:r.offer});
          const answer=await describe(p.pc,"answer");
          if(!this.closed&&!this.locked&&this.peers.get(r.slot)===p) await this.dir.answer(this.code,r.slot,r.nonce,answer);
        })().catch(()=>{if(!p.live&&this.peers.get(r.slot)===p)this.dropTransport(r.slot);});
        this.timer(()=>{if(!p.live&&this.peers.get(r.slot)===p)this.remove(r.slot,p,true);},34000);
      }
    }
    peer(slot,nonce,initiator) {
      const pc=new RTCPeerConnection({iceServers:this.servers});
      const p={pc,nonce,ctl:null,sim:null,live:false,bye:null};this.peers.set(slot,p);
      const bind=ch=>{
        if(!["commands","frames"].includes(ch.label)){ch.close();return;}
        if(ch.label==="frames")p.sim=ch;else p.ctl=ch;
        ch.onmessage=e=>{
          if(this.closed||!p.live||typeof e.data!=="string"||e.data.length>32768)return;
          try {const m=JSON.parse(e.data);
            if(!m||typeof m.t!=="string")return;
            if(this.local!==0 && m.t==="roster"){
              this.receiveRoster(m);return;
            }
            this.cb.message(slot,m);
          }catch(_){}
        };
        ch.onopen=()=>{
          if(this.closed||p.live||p.ctl?.readyState!=="open"||p.sim?.readyState!=="open")return;
          p.live=true;
          if(this.local===0) this.roster();
          else {this.stopWatch();this.cb.status("Connected. Waiting for the host to start.");this.send(0,{t:"hello",edition:FT.edition,fighter:this.fighter});}
        };
        ch.onclose=()=>this.remove(slot,p,true);
      };
      if(initiator){bind(pc.createDataChannel("commands",{ordered:true}));bind(pc.createDataChannel("frames",{ordered:false,maxRetransmits:0}));}
      else pc.ondatachannel=e=>bind(e.channel);
      pc.onconnectionstatechange=()=>{
        if(pc.connectionState==="failed"||pc.connectionState==="closed")this.remove(slot,p,true);
        if(pc.connectionState==="disconnected"){
          clearTimeout(p.bye);p.bye=this.timer(()=>{if(pc.connectionState==="disconnected")this.remove(slot,p,true);},5500);
        }
      };
      return p;
    }
    remove(n,p,release) {
      if(this.peers.get(n)!==p)return;
      this.peers.delete(n);clearTimeout(p.bye);p.privateOut?.close();p.pc?.close();p.privateOut?.close();
      if(this.closed)return;
      if(this.local===0) {
        if(release&&(p.live||p.relay)&&(!this.locked||p.relay))this.dir.release(this.code,n,p.nonce).catch(()=>{});
        if(p.live){delete this.fighters[n];this.roster();this.cb.left(n);}
      } else if(!p.live&&this.local>0&&!this.locked)this.fallback();
      else this.fail(Error(p.live?"The host left the room.":"The peer connection could not open."));
    }
    receiveRoster(m) {
      if(m.edition!==FT.edition){this.fail(Error("This room was made with a different FightTab build. Everyone should open the same page."));return;}
      if(!Array.isArray(m.slots)||!m.slots.includes(this.local))return;
      this.slots=m.slots;this.fighters=m.fighters||{};this.cb.lobby(this.slots);
    }
    roster() {
      this.slots=[0,...[...this.peers].filter(([,p])=>p.live).map(([n])=>n).sort((a,b)=>a-b)];
      this.broadcast({t:"roster",edition:FT.edition,slots:this.slots,fighters:{...this.fighters}});this.cb.lobby(this.slots);
    }
    sendPrivate(n,m){const p=this.peers.get(n);if(!p?.live)return false;if(!p.relay){this.send(n,m);return true;}if(!this.mass)return false;
      p.privateOut ||= new FTRelay.Writer(data=>this.dir.privateDown(this.code,n,data),this.lan?40:240,()=>{});p.privateOut.push(m);return true;}
    kick(n){const p=this.peers.get(n);if(this.local!==0||!p)return false;this.remove(n,p,true);return true;}
    send(n,m,frames=false) {
      if(this.local>0&&this.relaying){this.outbox?.push(m);return;}
      const peer=this.peers.get(n),ch=frames?peer?.sim:peer?.ctl;
      if(ch?.readyState!=="open" || (frames&&ch.bufferedAmount>65536))return;
      try{ch.send(JSON.stringify(m));}catch(_){}
    }
    broadcast(m,frames=false){
      let relay=false;for(const [n,p] of this.peers){if(p.relay)relay=true;else this.send(n,m,frames);}
      if(relay)this.outbox?.push(m);
    }
    stopWatch(){this.watches.splice(0).forEach(off=>off());}
    async seal() {
      if(this.locked)return;
      await this.dir.lock(this.code);
      if(this.closed)return;
      this.locked=true;
      for(const [n,p] of [...this.peers]) if(!p.live)this.remove(n,p,false);
      if(![...this.peers.values()].some(p=>p.relay)){
        this.stopWatch();this.dir.destroy(this.code).then(()=>{this.ownsRoom=false;}).catch(()=>{});
      }
    }
    close() {
      if(this.closed)return;this.closed=true;clearInterval(this.lease);if(this.published)this.dir.unpublish(this.code).catch(()=>{});this.stopWatch();this.outbox?.close();clearInterval(this.beat);
      for(const id of this.timers)clearTimeout(id);this.timers.clear();
      if(this.ownsRoom&&this.dir) this.dir.destroy(this.code).catch(()=>{});
      else if((!this.locked||this.relaying)&&this.local>0&&this.dir) this.dir.release(this.code,this.local,this.nonce).catch(()=>{});
      for(const [n,p] of [...this.peers])this.remove(n,p,false);
    }
  }
  global.FTNet={Room,pretty,normalize,display,valid,findGathering:async lan=>(await (lan?lanDirectory(true):cloudDirectory(true))).discover()};
})(globalThis);
