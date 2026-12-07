import { isDeepStrictEqual } from "node:util";
import http from "node:http";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { readFile, stat, writeFile, mkdir, readdir, unlink, rename } from "node:fs/promises";
import { existsSync, createReadStream } from "node:fs";
import { spawn } from "node:child_process";

const root=fileURLToPath(new URL("../docs/",import.meta.url));
const lan=process.argv.includes("--lan"), safe=process.argv.includes("--safe"), creator=process.argv.includes("--creator")&&!lan;
const host=lan?"0.0.0.0":"127.0.0.1";
const rooms=new Map(), life=600000;
let gathering=null;
function addresses() {
  try{return Object.values(os.networkInterfaces()).flat().filter(a=>a?.family==="IPv4"&&!a.internal);}
  catch{return [];}
}
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".gif":"image/gif",".mp4":"video/mp4",".webp":"image/webp",".woff2":"font/woff2",".ico":"image/x-icon",".json":"application/json",".mp3":"audio/mpeg"};
function reject(status,message){throw Object.assign(Error(message),{status});}
function json(res,code,data) {res.writeHead(code,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(JSON.stringify(data));}
async function body(req,limit=24576) {
  let text=""; for await(const part of req){text+=part;if(text.length>limit)reject(413,"Message too large.");}
  if(!text)return {};try{return JSON.parse(text);}catch{reject(400,"Invalid JSON.");}
}

/* ---------------------------------------------------------------- Creator Engine (local only)
   Enabled by CREATOR_ENGINE.bat (--creator). Never available with --lan. Writes the canonical
   project tuning file docs/data/tuning.js and keeps timestamped copies in docs/data/history/. */
const dataDir=path.join(root,"data"), tuningFile=path.join(dataDir,"tuning.js"), historyDir=path.join(dataDir,"history");
const TUNING_HEAD="/* FightTab project tuning: canonical values edited by the Creator Engine (Quick Edit) and by AI agents.\n   Format and rules: CREATOR_ENGINE.md and CREATOR_FOR_AGENTS.md. Values marked protected in meta must not be changed\n   without the owner's permission. */\nwindow.FT=window.FT||{};FT.TUNING=\n";
export function serializeTuning(t){return TUNING_HEAD+JSON.stringify(t,null,1)+";\n";}
export function parseTuning(text){const i=text.indexOf("FT.TUNING=");if(i<0)throw Error("No FT.TUNING in file.");return JSON.parse(text.slice(i+10).trim().replace(/;\s*$/,""));}
export function validTuning(t){
  if(!t||typeof t!=="object"||Array.isArray(t))return "Tuning must be an object.";
  if(t.version!==1)return "Unknown tuning version.";
  for(const sec of ["values","meta","variants"])if(t[sec]!==undefined&&(typeof t[sec]!=="object"||Array.isArray(t[sec])))return sec+" must be an object.";
  const pathOk=p=>/^(fighters|anim|vfx|sound|props|place|doors|door|climb|ladder|look|plat|solid|physics|material|breakable|effects|audiomix|script)(\.[A-Za-z0-9_*]+){1,8}$/.test(p);
  for(const [p,v] of Object.entries(t.values||{}))if(!pathOk(p)||typeof v!=="number"||!Number.isFinite(v))return "Bad value at "+p;
  for(const [n,vs] of Object.entries(t.variants||{})){if(n.length>60||typeof vs!=="object")return "Bad variant "+n;for(const [p,v] of Object.entries(vs.values||{}))if(!pathOk(p)||!Number.isFinite(v))return "Bad variant value "+n+":"+p;}
  return "";
}
// Public notes describe committed numeric tuning categories, not private metadata or values.
const notesFile=path.join(dataDir,"release-notes.js"), notesHead="/* Generated player-facing release history. Saved editor changes append grouped notes. */\nwindow.FT=window.FT||{};FT.ReleaseNotes=";
export function summarizeEditorChanges(old,next){
  const before=old?.values||{},after=next?.values||{},counts={};
  for(const k of new Set([...Object.keys(before),...Object.keys(after)])){
    if(Object.is(before[k],after[k]))continue;
    const parts=k.split('.'),head=parts[0];
    const title=head==='fighters'?(parts[2]==='specials'||parts[2]==='stop'||parts[2]==='wood'?'Supernatural abilities':'Character and combat'):({anim:'Animation',vfx:'Visual effects',effects:'Visual effects',sound:'Audio',audiomix:'Audio',look:'Character appearance',plat:'World geometry',solid:'World geometry',place:'World objects',props:'World objects',doors:'Doors and traversal',door:'Doors and traversal',climb:'Doors and traversal',ladder:'Doors and traversal',physics:'Physics',material:'Physics materials',breakable:'Breakable objects',script:'Gameplay rules'})[head]||'Gameplay';
    counts[title]=(counts[title]||0)+1;
  }
  return Object.entries(counts).sort(([a],[b])=>a.localeCompare(b)).map(([name,n])=>`${name}: ${n} saved ${n===1?'property change':'property changes'}.`);
}
async function appendReleaseNotes(old,next){
  const items=summarizeEditorChanges(old,next);if(!items.length)return false;
  const src=await readFile(notesFile,'utf8'),i=src.indexOf('FT.ReleaseNotes=');
  if(i<0)throw Error('Release notes file is malformed.');
  const notes=JSON.parse(src.slice(i+'FT.ReleaseNotes='.length).trim().replace(/;\s*$/,''));
  notes.entries=[{title:'Creator Engine update',date:new Date().toISOString(),items},...notes.entries].slice(0,20);
  await writeFile(notesFile+'.tmp',notesHead+JSON.stringify(notes,null,1)+';\n');await rename(notesFile+'.tmp',notesFile);return true;
}
let pendingSave=Promise.resolve();
async function persistTuning(t,base){
  await mkdir(historyDir,{recursive:true});
  const old=existsSync(tuningFile)?await readFile(tuningFile,"utf8"):null;
  if(base && (!old || !isDeepStrictEqual(parseTuning(old),base)))
    reject(409,"The project changed on disk. Export your tuning and reload before saving again.");
  const text=serializeTuning(t);
  let releaseNotesUpdated=false,releaseNotesWarning="";
  if(old!==text){
    if(old){
      const stamp=new Date().toISOString().replace(/[-:]/g,"").replace("T","-").replace(".","-").replace("Z","");
      let suffix=0;
      for(;;){
        const name="tuning-"+stamp+"-"+String(suffix++).padStart(3,"0")+".js";
        try{await writeFile(path.join(historyDir,name),old,{flag:"wx"});break;}
        catch(error){if(error.code!=="EEXIST")throw error;}
      }
    }
    await writeFile(tuningFile+".tmp",text);
    await rename(tuningFile+".tmp",tuningFile);
    try{releaseNotesUpdated=await appendReleaseNotes(old?parseTuning(old):null,t);}catch(e){releaseNotesWarning=e.message;console.warn("Release notes not updated:",e.message);}
  }
  const hist=(await readdir(historyDir)).filter(n=>/^tuning-.*\.js$/.test(n)).sort();
  for(const n of hist.slice(0,Math.max(0,hist.length-60)))await unlink(path.join(historyDir,n));
  return {saved:true,file:"docs/data/tuning.js",history:Math.min(hist.length,60),releaseNotesUpdated,releaseNotesWarning};
}
async function creatorHandle(req,res,url){
  if(!creator)reject(404,"Start FightTab with CREATOR_ENGINE.bat to save Creator Engine changes.");
  const origin=req.headers.origin;if(origin&&new URL(origin).host!==req.headers.host)reject(403,"Wrong origin.");
  if(url.pathname==="/_fighttab/creator/status"){json(res,200,{creator:true});return;}
  if(url.pathname==="/_fighttab/creator/tuning"&&req.method==="POST"){
    const d=await body(req,1048576),t=d.tuning,err=validTuning(t);if(err)reject(400,err);
    const task=pendingSave.then(()=>persistTuning(t,d.base));
    pendingSave=task.catch(()=>{});
    json(res,200,await task);return;
  }
  if(url.pathname==="/_fighttab/creator/history"&&req.method==="GET"){
    const hist=existsSync(historyDir)?(await readdir(historyDir)).filter(n=>/^tuning-.*\.js$/.test(n)).sort().reverse():[];json(res,200,hist);return;
  }
  const m=/^\/_fighttab\/creator\/history\/(tuning-[0-9-]+\.js)$/.exec(url.pathname);
  if(m&&req.method==="GET"){let text;try{text=await readFile(path.join(historyDir,m[1]),"utf8");}catch{reject(404,"No such version.");}json(res,200,parseTuning(text));return;}
  reject(404,"Unknown creator request.");
}
async function handle(req,res) {
  const url=new URL(req.url,"http://localhost");
  if(url.pathname.startsWith("/_fighttab/creator/")){await creatorHandle(req,res,url);return;}
  if(url.pathname==="/_fighttab/info"){
    const ips=addresses();
    const ip=ips.find(a=>/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address))||ips[0];
    json(res,200,{lan,inviteBase:lan&&ip?"http://"+ip.address+":"+server.address().port+"/?lan=1":""});return;
  }
  if(url.pathname==="/_fighttab/gathering"){
    if(!lan)reject(404,"Run the LAN launcher.");
    const origin=req.headers.origin;if(origin&&new URL(origin).host!==req.headers.host)reject(403,"Use the LAN game page.");
    const key=req.headers["x-fighttab-session"];if(typeof key!=="string"||!/^[A-HJ-NP-Z2-9]{32}$/.test(key))reject(400,"Invalid session.");
    if(gathering&&(gathering.expires<=Date.now()||!rooms.has(gathering.code)))gathering=null;
    if(req.method==="GET"){json(res,200,gathering?{code:gathering.code,count:gathering.count}:{});return;}
    const d=await body(req),r=rooms.get(d.code);
    if(req.method==="POST"&&r?.host===key&&r.mass){if(gathering){json(res,200,{ok:false});return;}gathering={code:d.code,host:key,count:1,expires:Date.now()+90000};json(res,200,{ok:true});return;}
    if(gathering?.host!==key||gathering.code!==d.code||!r?.mass)reject(403,"Not the Mass Lobby host.");
    if(req.method==="PATCH"&&Number.isSafeInteger(d.count)&&d.count>=1){gathering.count=d.count;gathering.expires=Date.now()+90000;r.expires=Date.now()+life;json(res,200,{});return;}
    if(req.method==="DELETE"){gathering=null;json(res,200,{});return;}reject(400,"Invalid Gathering update.");
  }
  if(url.pathname.startsWith("/_fighttab/rooms/")){
    if(!lan)reject(404,"Run PLAY_FIGHTTAB.bat --lan to host a LAN room.");
    const origin=req.headers.origin;
    if(origin && new URL(origin).host!==req.headers.host)reject(403,"Use the LAN game page.");
    const m=/^\/_fighttab\/rooms\/([A-HJ-NP-Z2-9]{12})(?:\/(seats)(?:\/([1-9][0-9]{0,8}))?)?$/.exec(url.pathname);
    const key=req.headers["x-fighttab-session"];if(!m||typeof key!=="string"||!/^[A-HJ-NP-Z2-9]{32}$/.test(key))reject(400,"Invalid room or session.");
    const [,code,seats,num]=m, n=Number(num), method=req.method, r=rooms.get(code);
    if(!seats&&method==="POST"){
      if(r&&r.expires>Date.now())reject(409,"Room exists. Try again.");
      if(rooms.size>=256)reject(429,"The LAN server is full.");
      const d=await body(req);if(rooms.has(code)&&rooms.get(code).expires>Date.now())reject(409,"Room exists. Try again.");
      rooms.set(code,{host:key,open:true,down:"",expires:Date.now()+life,seats:new Map(),mass:d.mass===true,nextSeat:1});json(res,201,{});return;
    }
    if(!r || r.expires<=Date.now())reject(404,"This room is closed or has expired.");
    const owner=r.host===key;
    if(!seats) {
      if(method==="GET" && (r.open||owner||[...r.seats.values()].some(s=>s.owner===key))){json(res,200,{open:r.open,down:r.down});return;}
      if(owner && method==="PATCH"){
        const d=await body(req,70000);
        if(d.open===false)r.open=false;
        else if(typeof d.down==="string"&&d.down.length<=32000)r.down=d.down;
        else reject(400,"Invalid host update.");
        if(!r.open)r.expires=Date.now()+120000;
        json(res,200,{});return;
      }
      if(owner && method==="DELETE"){rooms.delete(code);json(res,200,{});return;}
      reject(403,"This room is closed.");
    }
    const publicSeat=s=>({slot:s.slot,nonce:s.nonce,offer:s.offer,answer:s.answer,mode:s.mode,up:s.up,...(r.mass?{priv:s.priv}: {})});
    if(!num && method==="GET" && owner){json(res,200,[...r.seats.values()].map(publicSeat));return;}
    if(!num && method==="POST" && r.open){
      const d=await body(req);
      if(!r.open||rooms.get(code)!==r)reject(409,"Room has started.");
      if(typeof d.offer!=="string"||d.offer.length>20000||!["direct","relay"].includes(d.mode)||
        (d.mode==="direct"&&!/^v=0/.test(d.offer))||!/^[A-HJ-NP-Z2-9]{20}$/.test(d.nonce))reject(400,"Invalid offer.");
      if([...r.seats.values()].some(s=>s.owner===key)||owner)reject(409,"Already in this room.");
      const slot=r.mass?r.nextSeat++:[1,2,3,4,5,6,7].find(i=>!r.seats.has(i));if(!slot)reject(409,"This eight-player room is full.");
      r.seats.set(slot,{owner:key,slot,offer:d.offer,nonce:d.nonce,answer:"",mode:d.mode,up:"",priv:""});json(res,201,{slot});return;
    }
    if(!r.mass&&n>7)reject(403,"Seat unavailable.");
    const s=r.seats.get(n);if(!s||(!owner&&s.owner!==key))reject(403,"Seat unavailable.");
    if(method==="GET"){json(res,200,publicSeat(s));return;}
    const d=await body(req,70000);
    if(r.seats.get(n)!==s)reject(409,"Seat has changed.");
    if(owner&&r.mass&&method==="PATCH"&&typeof d.priv==="string"&&d.priv.length<=32000){s.priv=d.priv;json(res,200,{});return;}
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
  // Native browser media requests may seek or fetch a bounded byte range.
  if(path.extname(f).toLowerCase()===".mp3"){
    let info;try{info=await stat(f);}catch{reject(404,"File not found.");}
    if(!info.isFile())reject(404,"File not found.");
    const size=info.size, headers={"Content-Type":"audio/mpeg","Accept-Ranges":"bytes","Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"};
    let start=0,end=size-1,code=200;
    if(req.headers.range){
      const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if(m&&(m[1]||m[2])){if(!m[1])start=Math.max(0,size-Number(m[2]));else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}}
      if(!m||!(m[1]||m[2])||start>=size||start>end){res.writeHead(416,{...headers,"Content-Range":`bytes */${size}`});res.end();return;}
      code=206;headers["Content-Range"]=`bytes ${start}-${end}/${size}`;
    }
    headers["Content-Length"]=end-start+1;res.writeHead(code,headers);
    if(req.method==="HEAD"||!size){res.end();return;}
    const stream=createReadStream(f,{start,end});stream.on("error",()=>res.destroy());res.on("close",()=>stream.destroy());stream.pipe(res);return;
  }
  let data;try{data=await readFile(f);}catch{reject(404,"File not found.");}
  res.writeHead(200,{"Content-Type":mime[path.extname(f)]||"application/octet-stream","Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"});
  res.end(req.method==="HEAD"?undefined:data);
}
const server=http.createServer((req,res)=>{handle(req,res).catch(e=>json(res,e.status||500,{error:e.status?e.message:"Server error."}));});
setInterval(()=>{for(const [k,r] of rooms)if(r.expires<Date.now())rooms.delete(k);},60000).unref();
export {server};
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
    const suffix=creator?"/?creator=1":process.argv.includes("--art")?"/art-studio.html":process.argv.includes("--perf2")?"/?perf2":process.argv.includes("--perf")?"/?perf":lan?"/?lan=1":safe?"/?safe=1":"/";const url="http://127.0.0.1:"+p+suffix;
    console.log("FightTab is running at "+url);
    if(lan){console.log("Other devices on the same network can open:");
      const ips=addresses();for(const a of ips)console.log("  http://"+a.address+":"+p+suffix);
      if(!ips.length)console.log("  Use this computer's LAN address and port "+p+".");}
    console.log("Keep this window open while playing. Press Ctrl+C to stop.");
    if(creator)console.log("Creator Engine: saves go to docs/data/tuning.js (history in docs/data/history/).");
    if(process.argv.includes("--open")&&process.platform==="win32"){
      const fallback=()=>spawn("rundll32.exe",["url.dll,FileProtocolHandler",url],{stdio:"ignore",detached:true}).unref();
      if(safe){
        const dirs=[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean);
        const browser=dirs.flatMap(dir=>['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe'].map(f=>path.join(dir,f))).find(existsSync);
        if(browser){
          // Separate profile: never change the user's ordinary browser or its GPU settings.
          const profile=path.join(process.env.LOCALAPPDATA||os.tmpdir(),'FightTab-Safe-Browser');
          const child=spawn(browser,[`--user-data-dir=${profile}`,'--disable-gpu','--no-first-run','--no-default-browser-check','--new-window',url],{stdio:'ignore',detached:true});
          child.on('error',e=>{console.warn('Safe browser could not start:',e.message);fallback();});child.unref();
        }else{console.warn('Chrome/Edge not found; using the default browser with Canvas effects.');fallback();}
      }else fallback();
    }
  };
  server.once("error",retry);server.once("listening",ready);server.listen(port,host);
}
if(!process.env.FIGHTTAB_NO_LISTEN)listen(requested);
