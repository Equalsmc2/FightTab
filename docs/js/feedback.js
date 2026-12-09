/* Firebase inbox is opt-in via owner-configured Firestore rules. Local copy is explicitly separate. */
(function(g){
  const FT=g.FT,KEY='fighttab.noncannon.feedback.v1',COL='fighttab_feedback_v1';
  let sdkPromise;
  function normalize(text){text=String(text||'').trim();if(!text||text.length>2000)throw Error('Enter 1–2000 characters.');return text;}
  async function sdk(){if(!sdkPromise)sdkPromise=(async()=>{
    const base='https://www.gstatic.com/firebasejs/10.14.1/';
    const [P,A,F]=await Promise.all(['firebase-app.js','firebase-auth.js','firebase-firestore.js'].map(x=>import(base+x)));
    const conf=g.FightTabConfig,app=P.getApps().find(a=>a.name==='FightTabFeedback')||P.initializeApp({apiKey:conf.apiKey,projectId:conf.projectId,appId:conf.appId,authDomain:conf.projectId+'.firebaseapp.com'},'FightTabFeedback');
    const auth=A.getAuth(app);await A.setPersistence(auth,A.inMemoryPersistence);return {A,F,auth,db:F.getFirestore(app)};
  })().catch(e=>{sdkPromise=null;throw e;});return sdkPromise;}
  function local(){const value=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(value)?value:[];}
  function saveLocal(text){text=normalize(text);const data=local();if(data.length>=500)throw Error('Local inbox full; export it from the viewer first.');data.push({text,version:FT.ReleaseNotes?.version||FT.edition||'unknown',createdAt:new Date().toISOString(),local:true});localStorage.setItem(KEY,JSON.stringify(data));}
  async function send(text){text=normalize(text);const {A,F,auth,db}=await sdk();const user=auth.currentUser||(await A.signInAnonymously(auth)).user;if(!user.isAnonymous)throw Error('Player feedback requires anonymous sign-in.');
    // Use REST create (never overwrite); HTTP acknowledgement distinguishes accepted writes from offline queues.
    const url='https://firestore.googleapis.com/v1/projects/'+g.FightTabConfig.projectId+'/databases/(default)/documents/'+COL;
    const res=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+await user.getIdToken(),'Content-Type':'application/json'},body:JSON.stringify({fields:{text:{stringValue:text},version:{stringValue:String(FT.ReleaseNotes?.version||FT.edition||'unknown')},uid:{stringValue:user.uid},createdAt:{timestampValue:new Date().toISOString()}}}),signal:AbortSignal.timeout(12000)});
    if(!res.ok)throw Error(res.status===403?'Inbox is not enabled or permission was denied.':'Inbox service returned '+res.status+'.');
  }
  async function owner(email,password){const {A,F,auth,db}=await sdk();const u=(await A.signInWithEmailAndPassword(auth,email,password)).user;return u.uid;}
  async function remote(){const {F,auth,db}=await sdk();if(!auth.currentUser||auth.currentUser.isAnonymous)throw Error('Sign in with the configured owner account.');const q=F.query(F.collection(db,COL),F.orderBy('createdAt','desc'),F.limit(200));const snap=await F.getDocsFromServer(q);return snap.docs.map(d=>{const x=d.data();return {id:d.id,text:x.text,version:x.version,createdAt:x.createdAt?.toDate?.().toISOString()||''};});}
  async function signOut(){const {A,auth}=await sdk();await A.signOut(auth);}
  const DRAFT=KEY+'.draft';let draft='',busy=false;const listeners=new Set();const notify=()=>{for(const f of listeners)f();};try{draft=localStorage.getItem(DRAFT)||'';}catch(_){}
  function setDraft(text){draft=String(text??'').slice(0,2000);try{localStorage.setItem(DRAFT,draft);}catch(_){}return draft;}
  async function submitDraft(kind,text){if(busy)throw Error('A submission is already in progress.');const msg=normalize(text);busy=true;notify();try{if(kind==='local')saveLocal(msg);else await FT.Feedback.send(msg);if(draft.trim()===msg)setDraft('');return kind;}finally{busy=false;notify();}}
  FT.Feedback={normalize,local,saveLocal,send,owner,remote,signOut,draft:()=>draft,setDraft,submitDraft,busy:()=>busy,subscribe:f=>{listeners.add(f);return ()=>listeners.delete(f);}};
})(globalThis);
