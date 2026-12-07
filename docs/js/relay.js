(function(global){
  "use strict";
  // One latest world snapshot and a small reliable event history survive coalesced Firestore notifications.
  class Writer {
    constructor(write,interval,failed) {
      this.write=write;this.interval=interval;this.failed=failed;this.events=[];this.frame=null;this.lobbyFrame=null;
      this.serial=0;this.eventId=0;this.pending=false;this.last=0;this.busy=false;this.closed=false;this.timer=0;this.previousInput=-1;
    }
    push(m) {
      if(this.closed)return;
      if(m.t==="i"){
        if(this.previousInput===m.d && !m.p)return;
        this.previousInput=m.d;
      }
      if(m.t==="massPoses")this.lobbyFrame=m;
      else if(["state","ncPose","ncState"].includes(m.t))this.frame=m;
      else if(m.t!=="pulse"){
        if(m.t==="start"||m.t==="ncReturn"){this.events=this.events.filter(row=>row[1].t==="chatMessage");this.frame=null;this.lobbyFrame=null;}
        this.events.push([++this.eventId,m]);if(this.events.length>16)this.events.shift();
      }
      this.pending=true;this.schedule();
    }
    schedule() {
      if(this.closed||this.busy||this.timer||!this.pending)return;
      this.timer=setTimeout(()=>{this.timer=0;this.flush();},Math.max(0,this.interval-(Date.now()-this.last)));
    }
    async flush() {
      if(this.closed||this.busy||!this.pending)return;
      this.busy=true;this.pending=false;this.last=Date.now();
      const payload={n:++this.serial,e:this.events.slice(),f:this.frame,...(this.lobbyFrame?{l:this.lobbyFrame}:{})};
      let packet=JSON.stringify(payload);
      // Preserve reliable control messages before optional frames; the relay's storage is finite.
      if(packet.length>32000&&payload.l){delete payload.l;packet=JSON.stringify(payload);}
      if(packet.length>32000&&payload.f){payload.f=null;packet=JSON.stringify(payload);}
      while(packet.length>32000&&payload.e.length){payload.e.shift();packet=JSON.stringify(payload);}

      try{await this.write(packet);this.errors=0;}
      catch(err){if(!this.closed){this.pending=true;this.errors=(this.errors||0)+1;
        if(this.errors>=3){this.close();this.failed(err);}}}
      finally{this.busy=false;this.schedule();}
    }
    close(){this.closed=true;clearTimeout(this.timer);}
  }
  class Reader {
    constructor(){this.serial=0;this.eventId=0;}
    take(text,handle) {
      if(typeof text!=="string"||text.length>32000)return false;
      let data;try{data=JSON.parse(text);}catch{return false;}
      if(!data||!Number.isSafeInteger(data.n)||data.n<=this.serial||!Array.isArray(data.e)||data.e.length>16)return false;
      this.serial=data.n;
      for(const row of data.e){
        if(!Array.isArray(row)||!Number.isSafeInteger(row[0])||row[0]<=this.eventId||typeof row[1]?.t!=="string")continue;
        this.eventId=row[0];handle(row[1]);
      }
      if(["state","ncPose","ncState"].includes(data.f?.t))handle(data.f);
      if(data.l?.t==="massPoses")handle(data.l);
      return true;
    }
  }
  global.FTRelay={Writer,Reader};
})(globalThis);
