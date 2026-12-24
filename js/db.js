/* Banco do Sinal Morto (v33): Supabase otimizado. Sem configuração, salva só neste aparelho.
   - Agrupa inscrições iniciais em 1 único poll (em vez de 8 downloads paralelos)
   - Evita polls duplicados em voo (inFlight)
   - doc(p).get() busca só 1 linha no Supabase (?path=eq.xxx)
   - Suporte a del() e purge() reais para não acumular lixo na tabela */
var SMDB=(()=>{
const {url,key}=SM_CONFIG,online=!!(url&&key),subs=[];
let ver=0,pending=0,inFlight=null,bootQueued=false,tag=null;
const api=url.replace(/\/+$/,"")+"/rest/v1/sm_docs";
const head={apikey:key,"Content-Type":"application/json",...(key.startsWith("eyJ")?{Authorization:"Bearer "+key}:{})};
const local=()=>{try{return JSON.parse(localStorage.getItem("smdb")||"{}")}catch(_){return{}}};
const saveLocal=a=>{try{localStorage.setItem("smdb",JSON.stringify(a))}catch(_){}};

async function all(){
 if(!online)return local();
 const r=await fetch(api+"?select=path,data&path=not.like.audio/*",{headers:head,cache:"no-store"});
 if(!r.ok)throw{code:r.status};
 return Object.fromEntries((await r.json()).map(x=>[x.path,x.data]));
}

async function getOne(path){
 if(!online){const a=local();return{exists:path in a,data:()=>a[path]}}
 const r=await fetch(api+"?select=path,data&path=eq."+encodeURIComponent(path),{headers:head,cache:"no-store"});
 if(!r.ok)throw{code:r.status};
 const rows=await r.json();
 if(!rows||!rows.length)return{exists:false,data:()=>undefined};
 return{exists:true,data:()=>rows[0].data};
}

async function set(path,data){
 ver++;pending++;
 try{
  if(!online){const a=local();a[path]=data;saveLocal(a)}
  else{
   const r=await fetch(api,{method:"POST",headers:{...head,Prefer:"resolution=merge-duplicates"},body:JSON.stringify({path,data})});
   if(!r.ok)throw new Error("Supabase "+r.status);
  }
 }finally{pending--}
 poll();
}

async function del(path){
 ver++;pending++;
 try{
  if(!online){const a=local();delete a[path];saveLocal(a)}
  else{
   const r=await fetch(api+"?path=eq."+encodeURIComponent(path),{method:"DELETE",headers:head});
   if(!r.ok)throw new Error("Supabase "+r.status);
  }
 }finally{pending--}
 poll();
}

async function purge(paths){
 if(!paths||!paths.length)return 0;
 ver++;pending++;
 let n=0;
 try{
  if(!online){
   const a=local();
   for(const p of paths){if(p in a){delete a[p];n++}}
   saveLocal(a);
  }else{
   for(const p of paths){
    const r=await fetch(api+"?path=eq."+encodeURIComponent(p),{method:"DELETE",headers:head});
    if(r.ok)n++;
   }
  }
 }finally{pending--}
 poll();
 return n;
}

async function poll(){
 if(inFlight)return inFlight;
 const v=ver;
 inFlight=(async()=>{
  let a,t=null;
  if(online){
   try{const r=await fetch(api.replace("sm_docs","rpc/sm_versao"),{headers:head,cache:"no-store"});if(r.ok)t=await r.text()}catch(_){}
   if(t&&t===tag&&subs.every(s=>s.last!==undefined))return;
  }
  try{a=await all()}catch(e){subs.forEach(s=>s.err&&s.err(e));return}
  if(v!==ver||pending)return;
  for(const s of subs){
   const snap=s.pick(a),j=JSON.stringify(snap);
   if(j===s.last)continue;
   s.last=j;s.send(snap);
  }
  tag=t;
 })().finally(()=>{inFlight=null});
 return inFlight;
}

function scheduleBootPoll(){
 if(bootQueued)return;
 bootQueued=true;
 queueMicrotask(()=>{bootQueued=false;poll()});
}

const add=(pick,send,err)=>{subs.push({pick,send,err});scheduleBootPoll()};
setInterval(()=>{if(!document.hidden&&!pending)poll()},4000);

return{
 online,purge,
 doc:p=>({
  get:()=>getOne(p),
  set:d=>set(p,d),
  del:()=>del(p),
  onSnapshot:(cb,err)=>add(a=>a[p]??null,d=>cb({exists:d!==null,data:()=>d}),err)
 }),
 collection:c=>({
  onSnapshot:(cb,err)=>add(
   a=>Object.entries(a).filter(([k])=>k.startsWith(c+"/")),
   l=>cb({docs:l.map(([k,d])=>({id:k.slice(c.length+1),data:()=>d}))}),
   err
  )
 })
};
})();
