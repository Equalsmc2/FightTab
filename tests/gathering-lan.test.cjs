const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events');
const root=path.join(__dirname,'..');
test('real LAN HTTP directory: atomic discovery, 32 members, isolated private relay and ordinary seven guest limit',async()=>{
 const proc=spawn(process.execPath,['tools/serve.mjs','--lan','--port','0'],{cwd:root,stdio:['ignore','pipe','pipe']});let out='';
 try{const base=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('LAN server did not start')),5000);proc.stdout.on('data',s=>{out+=s;const m=out.match(/http:\/\/127\.0\.0\.1:\d+/);if(m){clearTimeout(timer);resolve(m[0]);}});proc.once('error',e=>{clearTimeout(timer);reject(e);});});
 const keys='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';const session=i=>keys[i%32].repeat(30)+keys[Math.floor(i/32)%32]+keys[i%32];
 async function req(route,who,method='GET',data){const r=await fetch(base+route,{method,headers:{'X-FightTab-Session':session(who),'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});return {status:r.status,data:await r.json()};}
 const code='ABCDEFGHJKLM',route='/_fighttab/rooms/'+code,dis='/_fighttab/gathering';
 assert.equal((await req(route,0,'POST',{mass:true})).status,201);assert.equal((await req(dis,0,'POST',{code})).data.ok,true);
 const code2='ABCDEFGHJKLN',r2='/_fighttab/rooms/'+code2;assert.equal((await req(r2,40,'POST',{mass:true})).status,201);assert.equal((await req(dis,40,'POST',{code:code2})).data.ok,false);await req(r2,40,'DELETE');
 const claim=async(i,r=route)=>req(r+'/seats',i,'POST',{offer:'',mode:'relay',nonce:session(i).slice(0,20)});
 const seats=await Promise.all(Array.from({length:31},(_,i)=>claim(i+1)));assert.ok(seats.every(s=>s.status===201));assert.equal(new Set(seats.map(s=>s.data.slot)).size,31);
 assert.equal((await req(dis,0,'PATCH',{code,count:32})).status,200);assert.deepEqual((await req(dis,41)).data,{code,count:32});assert.equal((await req(dis,41,'PATCH',{code,count:999})).status,403);
 const a=seats[0].data.slot,b=seats[1].data.slot;
 assert.equal((await req(route+'/seats/'+a,0,'PATCH',{priv:'team-only'})).status,200);assert.equal((await req(route+'/seats/'+a,1)).data.priv,'team-only');assert.equal((await req(route+'/seats/'+a,2)).status,403);assert.equal((await req(route+'/seats/'+b,2)).data.priv,'');assert.ok(!(await req(route,2)).data.down.includes('team-only'));
 const late=await claim(32);assert.equal(late.status,201);assert.equal((await req(route+'/seats/'+a,0,'DELETE',{nonce:session(1).slice(0,20)})).status,200);assert.equal((await req(route+'/seats/'+a,1)).status,403);
 assert.equal((await req(dis,0,'DELETE',{code})).status,200);assert.deepEqual((await req(dis,41)).data,{});assert.equal((await req(route,0,'DELETE')).status,200);
 const ordinary='/_fighttab/rooms/ZZZZZZZZZZZZ';assert.equal((await req(ordinary,0,'POST')).status,201);for(let i=1;i<=7;i++)assert.equal((await claim(i,ordinary)).status,201);assert.equal((await claim(8,ordinary)).status,409);
 }finally{proc.kill();await once(proc,'exit').catch(()=>{});}
});
