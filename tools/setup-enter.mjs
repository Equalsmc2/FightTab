import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { join, dirname } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";

export const project="enter-f1c88";
const base="https://firebaserules.googleapis.com/v1/", release="projects/"+project+"/releases/cloud.firestore";
const identity="https://identitytoolkit.googleapis.com/admin/v2/projects/"+project+"/config";
const cache=join(process.env.LOCALAPPDATA||join(homedir(),".cache"),"FightTab");
const fragmentPath=fileURLToPath(new URL("./fighttab.rules.fragment",import.meta.url));
const start="// BEGIN FightTab rooms v2", end="// END FightTab rooms v2";
export function mergeRules(source,fragment){
  const mask=source.replace(/\/\/[^\n\r]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g,s=>s.replace(/[^\r\n]/g," "));
  const matches=[...mask.matchAll(/\bmatch\s+\/databases\/\{([A-Za-z_]\w*)\}\/documents\s*\{/g)];
  if(matches.length!==1)throw Error("Could not identify one Cloud Firestore document rule block. No rules were changed.");
  const m=matches[0],pos=m.index+m[0].length,eol=source.includes("\r\n")?"\r\n":"\n";
  fragment=fragment.replace(/\$\(database\)/g,"$("+m[1]+")");
  const a=source.indexOf(start), b=source.indexOf(end);
  if(a!==-1||b!==-1) {
    if(a<0||b<a||source.indexOf(start,a+start.length)>=0||source.indexOf(end,b+end.length)>=0)
      throw Error("The existing FightTab rule markers are ambiguous. No rules were changed.");
    const old=source.slice(a,b+end.length).replace(/\r\n/g,"\n").trim();
    const expected=fragment.slice(fragment.indexOf(start),fragment.indexOf(end)+end.length).trim();
    if(old===expected){
      const extra=fragment.slice(fragment.indexOf(end)+end.length).trim();if(!extra)return source;
      const ga="// BEGIN FightTab Gathering v1",gb="// END FightTab Gathering v1",i=source.indexOf(ga),j=source.indexOf(gb);
      if(i!==-1||j!==-1){if(i<0||j<i||source.slice(i,j+gb.length).replace(/\r\n/g,"\n").trim()!==extra)throw Error("Gathering rules have local edits. Review before updating.");return source;}
      if(mask.includes("fighttab_gathering_rooms_v1")||mask.includes("fighttab_gathering_v1"))throw Error("Gathering rules exist without managed markers.");
      return source.slice(0,b+end.length)+eol+extra.split(/\r?\n/).join(eol)+source.slice(b+end.length);
    }
    throw Error("The existing FightTab block has local edits. Review it before updating.");
  }
  // Mask comments and strings but keep every character offset unchanged.
  if(mask.includes("fighttab_rooms_v2"))throw Error("This project already defines FightTab rooms without the managed markers.");
  const add=fragment.trimEnd().split(/\r?\n/).join(eol);
  return source.slice(0,pos)+eol+add+eol+source.slice(pos);
}
async function accessToken(){
  const gcloud=process.platform==="win32"?"gcloud.cmd":"gcloud";
  const cli=spawnSync(gcloud,["auth","print-access-token","--quiet"],{encoding:"utf8",shell:process.platform==="win32",windowsHide:true});
  if(cli.status===0&&cli.stdout.trim())return cli.stdout.trim();
  // Install and call the same pinned Firebase CLI for login and token refresh.
  const req=createRequire(join(cache,"cli","package.json"));
  let root;try{root=dirname(req.resolve("firebase-tools/package.json"));}catch{}
  if(!root){
    await mkdir(join(cache,"cli"),{recursive:true});
    console.log("Installing the Firebase CLI for FightTab (first run only).");
    const npm=process.platform==="win32"?"npm.cmd":"npm";
    const i=spawnSync(npm,["install","--no-audit","--no-fund","--prefix",".","firebase-tools@14.22.0"],
      {cwd:join(cache,"cli"),shell:process.platform==="win32",stdio:"inherit"});
    if(i.status!==0)throw Error("Could not install the Firebase CLI. Check Node.js / npm and try again.");
    root=dirname(req.resolve("firebase-tools/package.json"));
  }
  const auth=req(join(root,"lib","auth.js"));
  let account=auth.getGlobalDefaultAccount();
  if(!account){
    console.log("Sign in with the Google account that administers Enter.");
    if(process.argv.includes("--after-login"))throw Error("Firebase sign-in did not establish a default account.");
    const l=spawnSync(process.execPath,[join(root,"lib","bin","firebase.js"),"login"],{stdio:"inherit"});
    if(l.status!==0)throw Error("Firebase sign-in did not finish.");
    // The CLI stores credentials in its own OS user config; reload in a fresh process after interactive login.
    const r=spawnSync(process.execPath,[fileURLToPath(import.meta.url),"--after-login"],{stdio:"inherit"});
    if(r.status!==0)throw Error("Setup did not complete after login.");
    return null;
  }
  const tokens=await auth.getAccessToken(account.tokens.refresh_token,["https://www.googleapis.com/auth/cloud-platform","https://www.googleapis.com/auth/firebase"]);
  if(!tokens.access_token)throw Error("Firebase sign-in did not return an access token.");
  return tokens.access_token;
}
async function run(){
  const token=await accessToken(); if(!token)return;
  async function api(url,method="GET",body){
    const r=await fetch(url,{method,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)});
    const v=await r.json().catch(()=>({}));if(!r.ok)throw Error((v.error?.message||"Google request failed")+" (HTTP "+r.status+")");return v;
  }
  const configPath=fileURLToPath(new URL("../docs/js/config.js",import.meta.url));
  const saved=await readFile(configPath,"utf8");
  const appId=saved.match(/\bappId\s*:\s*"([^"]+)"/)?.[1];
  if(!appId)throw Error("The local Enter web app ID is missing from docs/js/config.js.");
  const live=await api("https://firebase.googleapis.com/v1beta1/projects/"+project+"/webApps/"+encodeURIComponent(appId)+"/config");
  if(live.projectId!==project||live.appId!==appId||!/^AIza[\w-]{30,}$/.test(live.apiKey||""))
    throw Error("Could not verify Enter's registered web app configuration.");
  if(!/\bapiKey\s*:\s*"[^"]+"/.test(saved))throw Error("The local web key entry is missing from docs/js/config.js.");
  const refreshed=saved.replace(/\bapiKey\s*:\s*"[^"]+"/,"apiKey: "+JSON.stringify(live.apiKey));
  if(refreshed!==saved){
    const tmp=configPath+"."+process.pid+".tmp";await writeFile(tmp,refreshed,{flag:"wx"});await rename(tmp,configPath);
    console.log("Refreshed the public Enter web key. Include this folder in your next upload.");
  }
  const current=await api(base+release), currentSet=await api(base+current.rulesetName), original=currentSet.source?.files;
  if(!Array.isArray(original)||!original.length)throw Error("Could not read the currently deployed Firestore rules.");
  const fragment=await readFile(fragmentPath,"utf8");
  const candidates=original.filter(f=>/service\s+cloud\.firestore/.test(f.content));
  if(candidates.length!==1)throw Error("The deployed source has an unexpected layout. No changes were applied.");
  const before=candidates[0], merged=mergeRules(before.content,fragment);
  const files=original.map(f=>f===before?{name:f.name,content:merged}:{name:f.name,content:f.content});
  let idInfo;
  try {idInfo=await api(identity);}
  catch(e){
    if(/CONFIGURATION_NOT_FOUND|not found|SERVICE_DISABLED|has not been used|is disabled/i.test(e.message))
      throw Error("Open https://console.firebase.google.com/project/"+project+"/authentication and click Get started once. Run this BAT again after Firebase Authentication is active.");
    throw e;
  }
  if(merged!==before.content) {
    // Compile at Google before touching the active release.
    const tested=await api(base+"projects/"+project+":test","POST",{source:{files}});
    const errors=(tested.issues||[]).filter(i=>i.severity==="ERROR");
    if(errors.length)throw Error(errors.map(i=>i.description).join("\n"));
    const backups=join(cache,"backups");await mkdir(backups,{recursive:true});
    const dest=join(backups,"enter-rules-"+Date.now()+".json");
    await writeFile(dest,JSON.stringify({release:current,source:original},null,2),{flag:"wx"});
    console.log("Saved the previous Firestore rules to "+dest);
    const created=await api(base+"projects/"+project+"/rulesets","POST",{source:{files}});
    const fresh=await api(base+release);
    if(fresh.rulesetName!==current.rulesetName)throw Error("Enter's live rules changed during setup. Run again to merge the newer version.");
    await api(base+release,"PATCH",{release:{name:release,rulesetName:created.name},updateMask:"rulesetName"});
    const verified=await api(base+release);
    if(verified.rulesetName!==created.name)throw Error("Could not verify the active FightTab rules release.");
    console.log("FightTab room rules are active.");
  }else console.log("FightTab rules are already present.");
  if(!idInfo.signIn?.anonymous?.enabled){
    await api(identity+"?updateMask=signIn.anonymous.enabled","PATCH",{signIn:{anonymous:{enabled:true}}});
    if(!(await api(identity)).signIn?.anonymous?.enabled)throw Error("Anonymous sign-in could not be verified.");
    console.log("Enabled anonymous sign-in in Enter.");
  }else console.log("Anonymous sign-in is already enabled.");
  console.log("Enter is ready. Open an Online room on the FightTab site.");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)run().catch(e=>{console.error("\n"+e.message);process.exitCode=1;});
