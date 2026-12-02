import http from "node:http";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";

const root=fileURLToPath(new URL("../docs/",import.meta.url));
const lan=process.argv.includes("--lan");
const host=lan?"0.0.0.0":"127.0.0.1";
const rooms=new Map(), life=600000;
function addresses() {
  try{return Object.values(os.networkInterfaces()).flat().filter(a=>a?.family==="IPv4"&&!a.internal);}
  catch{return [];}
}
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".webp":"image/webp",".woff2":"font/woff2",".ico":"image/x-icon",".json":"application/json",".mp3":"audio/mpeg"};
function reject(status,message){throw Object.assign(Error(message),{status});}
function json(res,code,data) {res.writeHead(code,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(JSON.stringify(data));}
async function body(req) {
  let text=""; for await(const part of req){text+=part;if(text.length>24576)reject(413,"Message too large.");}
  if(!text)return {};try{return JSON.parse(text);}catch{reject(400,"Invalid JSON.");}
}
async function handle(req,res) {
  const url=new URL(req.url,"http://localhost");
  if(url.pathname==="/_fighttab/info"){
    const ips=addresses();
    const ip=ips.find(a=>/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address))||ips[0];
    json(res,200,{lan,inviteBase:lan&&ip?"http://"+ip.address+":"+server.address().port+"/?lan=1":""});return;
  }
  if(url.pathname.startsWith("/_fighttab/rooms/")){
    if(!lan)reject(404,"Start PLAY_LAN.bat to host a LAN room.");
    const origin=req.headers.origin;
    if(origin && new URL(origin).host!==req.headers.host)reject(403,"Use the LAN game page.");
    const m=/^\/_fighttab\/rooms\/([A-HJ-NP-Z2-9]{12})(?:\/(seats)(?:\/([1-7]))?)?$/.exec(url.pathname);
    const key=req.headers["x-fighttab-session"];if(!m||typeof key!=="string"||!/^[A-HJ-NP-Z2-9]{32}$/.test(key))reject(400,"Invalid room or session.");
    const [,code,seats,num]=m, n=Number(num), method=req.method, r=rooms.get(code);
    if(!seats&&method==="POST"){
      if(r&&r.expires>Date.now())reject(409,"Room exists. Try again.");
      if(rooms.size>=256)reject(429,"The LAN server is full.");
      rooms.set(code,{host:key,open:true,down:"",expires:Date.now()+life,seats:new Map()});json(res,201,{});return;
    }
    if(!r || r.expires<=Date.now())reject(404,"This room is closed or has expired.");
    const owner=r.host===key;
    if(!seats) {
      if(method==="GET" && (r.open||owner||[...r.seats.values()].some(s=>s.owner===key))){json(res,200,{open:r.open,down:r.down});return;}
      if(owner && method==="PATCH"){
        const d=await body(req);
        if(d.open===false)r.open=false;
        else if(typeof d.down==="string"&&d.down.length<=32000)r.down=d.down;
        else reject(400,"Invalid host update.");
        if(!r.open)r.expires=Date.now()+120000;
        json(res,200,{});return;
      }
      if(owner && method==="DELETE"){rooms.delete(code);json(res,200,{});return;}
      reject(403,"This room is closed.");
    }
    const publicSeat=s=>({slot:s.slot,nonce:s.nonce,offer:s.offer,answer:s.answer,mode:s.mode,up:s.up});
    if(!num && method==="GET" && owner){json(res,200,[...r.seats.values()].map(publicSeat));return;}
    if(!num && method==="POST" && r.open){
      const d=await body(req);
      if(!r.open||rooms.get(code)!==r)reject(409,"Room has started.");
      if(typeof d.offer!=="string"||d.offer.length>20000||!["direct","relay"].includes(d.mode)||
        (d.mode==="direct"&&!/^v=0/.test(d.offer))||!/^[A-HJ-NP-Z2-9]{20}$/.test(d.nonce))reject(400,"Invalid offer.");
      if([...r.seats.values()].some(s=>s.owner===key)||owner)reject(409,"Already in this room.");
      const slot=[1,2,3,4,5,6,7].find(i=>!r.seats.has(i));if(!slot)reject(409,"This eight-player room is full.");
      r.seats.set(slot,{owner:key,slot,offer:d.offer,nonce:d.nonce,answer:"",mode:d.mode,up:""});json(res,201,{slot});return;
    }
    const s=r.seats.get(n);if(!s||(!owner&&s.owner!==key))reject(403,"Seat unavailable.");
    if(method==="GET"){json(res,200,publicSeat(s));return;}
    const d=await body(req);
    if(r.seats.get(n)!==s)reject(409,"Seat has changed.");
    if(!owner&&method==="PATCH"&&typeof d.up==="string"&&d.up.length<=8000){s.up=d.up;json(res,200,{});return;}
    if(!owner&&method==="PATCH"&&d.mode==="relay"&&r.open){s.mode="relay";json(res,200,{});return;}
    if(s.nonce!==d.nonce)reject(409,"Seat has changed.");
    if(method==="DELETE"){r.seats.delete(n);json(res,200,{});return;}
    if(owner&&method==="PATCH"&&!s.answer&&typeof d.answer==="string"&&d.answer.length<=20000&&d.answer.startsWith("v=0")){
      s.answer=d.answer;json(res,200,{});return;
    }
    reject(403,"Seat update denied.");
  }
  if(req.method!=="GET"&&req.method!=="HEAD")reject(405,"Method unavailable.");
  let filename;try{filename=decodeURIComponent(url.pathname==="/"?"/index.html":url.pathname);}catch{reject(400,"Invalid path.");}
  if(filename.split("/").some(p=>p.startsWith("."))||filename.includes("\\")||filename.includes("\0"))reject(404,"File not found.");
  const f=path.resolve(root,"."+filename), rel=path.relative(root,f);
  if(rel.startsWith(".."+path.sep)||path.isAbsolute(rel))reject(404,"File not found.");
  let data;try{data=await readFile(f);}catch{reject(404,"File not found.");}
  res.writeHead(200,{"Content-Type":mime[path.extname(f)]||"application/octet-stream","Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"});
  res.end(req.method==="HEAD"?undefined:data);
}
const server=http.createServer((req,res)=>{handle(req,res).catch(e=>json(res,e.status||500,{error:e.status?e.message:"Server error."}));});
setInterval(()=>{for(const [k,r] of rooms)if(r.expires<Date.now())rooms.delete(k);},60000).unref();
const portArg=process.argv.indexOf("--port");
const requested=Number(process.env.FIGHTTAB_PORT??(portArg>=0?process.argv[portArg+1]:process.env.PORT)??4173);
function listen(port){
  const retry=e=>{
    server.removeListener("listening",ready);
    if(e.code==="EADDRINUSE"&&port>0&&port<requested+15){listen(port+1);return;}
    console.error(e.message);process.exitCode=1;
  };
  const ready=()=>{
    server.removeListener("error",retry);const p=server.address().port;
    const suffix=process.argv.includes("--perf")?"/?perf":lan?"/?lan=1":"/";const url="http://127.0.0.1:"+p+suffix;
    console.log("FightTab is running at "+url);
    if(lan){console.log("Other devices on the same network can open:");
      const ips=addresses();for(const a of ips)console.log("  http://"+a.address+":"+p+suffix);
      if(!ips.length)console.log("  Use this computer's LAN address and port "+p+".");}
    console.log("Keep this window open while playing. Press Ctrl+C to stop.");
    if(process.argv.includes("--open")&&process.platform==="win32")spawn("rundll32.exe",["url.dll,FileProtocolHandler",url],{stdio:"ignore",detached:true}).unref();
  };
  server.once("error",retry);server.once("listening",ready);server.listen(port,host);
}
listen(requested);
