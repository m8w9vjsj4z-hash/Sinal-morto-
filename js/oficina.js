/* Sinal Morto (v35) — Oficina de munição completa (SMOF).
   - Bancada libera assim que o tempo termina (lote pronto fica guardado p/ teste/coleta)
   - Mestre pode testar, entregar ou liberar qualquer lote (inclusive já testado)
   - Fila multi-vaga (até 5 lugares) com ordem, tempo individual e promoção automática
   - Escolha de lotes dentro de "Nova produção" (−1, +1, +5, Máx por sucata e slots)
   - Lista curta: Favoritos + Disponíveis primeiro; Bloqueados recolhidos
   - Resumo pré-produção claro + explicação passo a passo da DT
   - Regras editáveis de [Calibrada] e [Improvisada]
   - Preços de campanha: Nv. 2 = 700.000 · Nv. 3 = 1.200.000 · manutenção reajustada */
var SMOF=(()=>{
const {AMMO,CARGOS,TIER,P,T}=SMCAT;

const OF_DT=23,OF_BANCADAS=2,OF_SOLO=2,OF_SEG=1.3,OF_MAX_QUEUE=5;

const OF_LVS={
 1:{l:"Improvisada",dt:0, vel:1.00,custo:0,      desc:"Bancada básica de campanha."},
 2:{l:"Equipada",   dt:-2,vel:0.85,custo:700000, desc:"DT −2 na qualidade · 15% mais rápida · 1 especialização."},
 3:{l:"Industrial", dt:-4,vel:0.70,custo:1200000,desc:"DT −4 na qualidade · 30% mais rápida · 2 especializações."}
};

const OF_SPECS={
 rapida:   {l:"Linha Rápida",       vel:0.85,dt:0, cost:1.00,crit:0,   desc:"−15% no tempo de produção."},
 precisao: {l:"Bancada de Precisão",vel:1.00,dt:-2,cost:1.00,crit:0.05,desc:"DT −2 · +5% balas extras no 20 nat."},
 economica:{l:"Prensa Econômica",   vel:1.00,dt:0, cost:0.85,crit:0,   desc:"−15% no custo de sucata."}
};

const OF_MODES={
 normal:  {l:"Padrão",    vel:1.00,dt:0, crit:0.20,wear:0, desc:"Ritmo equilibrado. 20 nat. rende +20% balas [Calibrada]."},
 pressa:  {l:"Com pressa",vel:0.55,dt:3, crit:0.10,wear:5, desc:"45% mais rápida · DT +3 · desgasta +5% extra."},
 precisao:{l:"Cuidadosa", vel:1.40,dt:-3,crit:0.25,wear:-2,desc:"40% mais lenta · DT −3 · +25% [Calibrada] no 20 nat."}
};

const COND_PEN={fraturado:3,panico:3,envenenado:2,exausto:2,sangrando:2};
const DEF_RULES={
 cal:"+1 no teste de ataque (ou menor chance de falha, conforme combinado na mesa).",
 imp:"Risco de travar em 1–2 no d20 e faz mais barulho ao disparar."
};

let C=null;
const WPN_MODS=[
 {id:"mira",l:"Mira Tática",custo:2500,wpn:["arma","unica"],eff:"+1 no teste de ataque à distância"},
 {id:"emp",l:"Empunhadura Firme",custo:1800,wpn:["arma","branca","unica"],eff:"Mais controle em rajada / contra-ataque"},
 {id:"fio",l:"Fio Reforçado",custo:2000,wpn:["branca","unica"],eff:"+1 dano corpo a corpo / risco de sangramento"},
 {id:"carg",l:"Carregador Estendido",custo:2200,wpn:["arma","unica"],eff:"+50% munição antes de recarregar"},
 {id:"coro",l:"Coronha Compacta",custo:3000,wpn:["arma","unica"],eff:"−1 slot de peso na mochila",slotDelta:-1},
 {id:"fosco",l:"Acabamento Fosco",custo:1500,wpn:["arma","branca","unica"],eff:"Menos reflexo e barulho em furtividade"}
];
let ofSub="muni",ofn=1,oftier=0,ofp=null,ofh="",ofm="normal",ofdest="",ofSearch="";
let ofMat=null,ofOrderId=null,lastPid=null;
let rForm={cal:"",imp:"",dirty:false};
let endBusy=false,ti=null,clockBooted=false,autoPromBusy=false;
const colBusy=new Set(),readySeen=new Set();

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const tmpl=n=>T.find(x=>x[0]==n);
const jobsOf=o=>o.jobs||[];
const ordersOf=o=>o.ofOrders||[];
const bpsOf=o=>Array.isArray(o.ofBlueprints)?o.ofBlueprints:[];
const wk=j=>[j.by,j.help].filter(Boolean);

/* fila multi-vaga com migração transparente da antiga ofQueue única */
function queueOf(o){
 const arr=Array.isArray(o?.ofQueues)?o.ofQueues:[];
 if(o?.ofQueue&&!arr.some(x=>x.id==o.ofQueue.id))return [o.ofQueue,...arr];
 return arr;
}
/* APENAS lotes ainda produzindo (tempo > 0 e sem resultado) ocupam bancada e trabalhadores! */
const activeJobsOf=(o,now=Date.now())=>jobsOf(o).filter(j=>!j.res&&now<j.t0+j.dur);
const readyJobsOf=(o,now=Date.now())=>jobsOf(o).filter(j=>j.res||now>=j.t0+j.dur);
const busyIds=(o,now=Date.now())=>activeJobsOf(o,now).flatMap(wk);
const bancOf=o=>o.bancadas??OF_BANCADAS;
const freeBanc=(o,now=Date.now())=>Math.max(0,bancOf(o)-busyIds(o,now).length);
const lvOf=o=>clamp(o.ofLv||1,1,3);
const userLvOf=(o,pid)=>{const v=(o?.ofUserLv||{})[pid];return v>=1&&v<=3?v:0};
const lvFor=(o,pid)=>userLvOf(o,pid)||lvOf(o);
const intOf=o=>typeof o.ofInt==="number"?clamp(Math.round(o.ofInt),0,100):100;
const saldoOf=o=>(o.base||0)+(o.log||[]).reduce((a,x)=>a+x.v,0);
const cargoOf=id=>{const g=C?C.grp():{};const c=(g.cargos||{})[id];return CARGOS[c]?c:"membro"};
const isTech=id=>{const c=cargoOf(id);return c=="armeiro"||c=="engenheiro"};
const isLogi=id=>{const c=cargoOf(id);return c=="armeiro"||c=="engenheiro"||c=="intendente"||c=="lider"};
const segBala=R=>Math.ceil(R.cost/R.lote*OF_SEG);

function ammoRules(o){
 const r=(o||(C?C.grp():{})).ammoRules||{};
 return{cal:r.cal||DEF_RULES.cal,imp:r.imp||DEF_RULES.imp};
}

/* ---------- favoritos de calibre (por personagem no localStorage) ---------- */
const favKey=pid=>"smof-fav:"+(pid||"anon");
function getFavs(pid){
 try{const a=JSON.parse(localStorage.getItem(favKey(pid))||"[]");return new Set(Array.isArray(a)?a:[])}catch(_){return new Set()}
}
function toggleFav(pid,name){
 const s=getFavs(pid);
 if(s.has(name))s.delete(name);else s.add(name);
 try{localStorage.setItem(favKey(pid),JSON.stringify([...s]))}catch(_){}
}

/* ---------- projetos raros (Especiais / Tier 3) ---------- */
function bpUnlocked(R,o){
 if(!R||R.tier<3)return true;
 return bpsOf(o||C.grp()).includes(R.n);
}

/* ---------- especializações de bancada (Nv. 2 e Nv. 3) ---------- */
function activeSpecs(o){
 const g=o||(C?C.grp():{}),lv=lvOf(g),out=[];
 if(lv>=2&&g.ofSpec2&&OF_SPECS[g.ofSpec2])out.push(g.ofSpec2);
 if(lv>=3&&g.ofSpec3&&OF_SPECS[g.ofSpec3]&&!out.includes(g.ofSpec3))out.push(g.ofSpec3);
 return out;
}
function specMods(o){
 const sp=activeSpecs(o);
 let vel=1,dt=0,cost=1,crit=0;
 for(const k of sp){
  const s=OF_SPECS[k];
  vel*=s.vel;dt+=s.dt;cost*=s.cost;crit+=s.crit;
 }
 return{sp,vel,dt,cost,crit};
}

/* ---------- maestria por calibre (lenta e difícil) ---------- */
function masteryThresholds(pid){return isTech(pid)?[15,40]:[30,75]}
function masteryOf(pid,ammoName,dOverride){
 const d=dOverride||(C&&pid?C.plain()[pid]:null);
 const pts=Math.max(0,Math.floor(d?.ofExp?.[ammoName]||0));
 const [tExp,tEsp]=masteryThresholds(pid);
 if(pts>=tEsp)return{lv:2,l:"Especialista",pts,next:null,dt:-2,vel:0.90,cls:"ok"};
 if(pts>=tExp)return{lv:1,l:"Experiente",pts,next:tEsp,dt:-1,vel:1.00,cls:"gold"};
 return{lv:0,l:"Novato",pts,next:tExp,dt:0,vel:1.00,cls:"dim"};
}

/* ---------- custos, tempos, desgaste e DT com explicação ---------- */
function costOf(R,id,n,o){
 const sm=specMods(o);
 return Math.ceil(R.cost*n*(1-CARGOS[cargoOf(id)].d/100)*sm.cost);
}
const wearOf=(R,n,modeKey)=>{
 const M=OF_MODES[modeKey]||OF_MODES.normal;
 return clamp(4+R.tier*2+Math.min(6,Math.floor((n-1)*1.5))+M.wear,3,25);
};
const wearDtOf=intg=>intg<20?4:intg<40?2:0;
/* manutenção reajustada: um pouco mais cara que antes */
const repCostOf=(intg,pid)=>Math.max(250,Math.ceil((100-intg)*(isTech(pid)?30:45)));

function reset(){
 ofp=null;ofh="";ofm="normal";ofdest="";ofMat=null;ofOrderId=null;
}

function durOf(R,n,duo,lv=1,modeKey="normal",pid=null,o=null){
 const L=OF_LVS[lv]||OF_LVS[1];
 const M=OF_MODES[modeKey]||OF_MODES.normal;
 const sm=specMods(o);
 const mast=pid?masteryOf(pid,R.n):{vel:1};
 return Math.max(15000,Math.round(R.lote*n*segBala(R)*(duo?1:OF_SOLO)*L.vel*M.vel*sm.vel*mast.vel*1000));
}

function dtOf(ids,lv=1,modeKey="normal",intg=100,ammoName="",o=null){
 const L=OF_LVS[lv]||OF_LVS[1];
 const M=OF_MODES[modeKey]||OF_MODES.normal;
 const sm=specMods(o);
 const wPen=wearDtOf(intg);
 const mast=ids.length&&ammoName?masteryOf(ids[0],ammoName):{dt:0,l:"Novato",lv:0};
 let tired=false,condMap={};
 if(C){
  const pl=C.plain();
  for(const k of ids){
   const d=pl[k];if(!d)continue;
   if(C.sleepState&&C.sleepState(d,k).effLv>=2)tired=true;
   if(C.condsOf){
    const cs=C.condsOf(d);
    const infSt=C.infStageOf?C.infStageOf(cs):0;
    if(infSt>0)condMap.infectado=Math.max(condMap.infectado||0,infSt);
    for(const c of cs){
     const b=C.condBase?C.condBase(c):c;
     if(COND_PEN[b])condMap[b]=Math.max(condMap[b]||0,COND_PEN[b]);
    }
   }
  }
 }
 const condList=Object.entries(condMap).map(([k,v])=>({k,v,l:C&&C.condLabel?C.condLabel(k=="infectado"?"infectado"+v:k):k}));
 const cPen=Math.min(8,condList.reduce((a,x)=>a+x.v,0));
 const parts=[{l:"Base",v:OF_DT,raw:true}];
 if(L.dt)parts.push({l:"Oficina Nv."+lv,v:L.dt});
 if(sm.dt)parts.push({l:"Módulo",v:sm.dt});
 if(M.dt)parts.push({l:M.l,v:M.dt});
 if(wPen)parts.push({l:"Desgaste",v:wPen});
 if(tired)parts.push({l:"Cansaço",v:2});
 if(cPen)parts.push({l:"Condições",v:cPen});
 if(mast.dt)parts.push({l:mast.l,v:mast.dt});
 const dt=Math.max(5,OF_DT+L.dt+M.dt+sm.dt+mast.dt+wPen+(tired?2:0)+cPen);
 return{dt,tired,wPen,cPen,condList,mast,specDt:sm.dt,parts};
}

/* ---------- repetir último lote ---------- */
const lastKey=pid=>"smof-last:"+pid;
function getLastJob(pid){
 if(!pid)return null;
 try{const v=JSON.parse(localStorage.getItem(lastKey(pid))||"null");return v&&v.n?v:null}catch(_){return null}
}
function saveLastJob(pid,cfg){
 if(!pid)return;
 try{localStorage.setItem(lastKey(pid),JSON.stringify(cfg))}catch(_){}
}

/* ---------- promoção automática da fila multi-vaga ---------- */
function promoteQueue(o,now=Date.now()){
 let qList=[...queueOf(o)];
 if(!qList.length)return o;
 let cur={...o,ofQueue:null,ofQueues:qList};
 let moved=false;
 let i=0;
 while(i<qList.length){
  const q=qList[i];
  const bz=busyIds(cur,now),need=q.help?2:1;
  if(freeBanc(cur,now)>=need&&!bz.includes(q.by)&&!(q.help&&bz.includes(q.help))){
   const lv=lvOf(cur),intg=intOf(cur);
   const R=AMMO.find(x=>x.n==q.n);
   const wear=R?wearOf(R,q.lotes||1,q.mode||"normal"):5;
   const active={...q,lv,intg,t0:now};
   qList.splice(i,1);
   cur={
    ...cur,
    ofQueue:null,
    ofQueues:[...qList],
    ofInt:clamp(intg-wear,0,100),
    jobs:[...jobsOf(cur).filter(x=>x.id!=active.id),active]
   };
   moved=true;
   continue;
  }
  i++;
 }
 return moved?cur:o;
}

/* ---------- avaliação exata de resultado ---------- */
function evalRoll(dice,mods,dt,techHelp){
 const tots=dice.map((d,i)=>d+mods[i]);
 if(dice.length==1){
  const d=dice[0],r=tots[0];
  if(d===1)return{wi:0,r,nat1:true,nat20:false,pct:100};
  if(d===20)return{wi:0,r,nat1:false,nat20:true,pct:0};
  return{wi:0,r,nat1:false,nat20:false,pct:clamp((dt-r)*5,0,100)};
 }
 if(techHelp){
  if(dice.every(d=>d===1))return{wi:0,r:tots[0],nat1:true,nat20:false,pct:100};
  let wi=0;
  for(let i=1;i<dice.length;i++){
   const bestIs1=dice[wi]===1,curIs1=dice[i]===1;
   if(bestIs1&&!curIs1)wi=i;
   else if(!bestIs1&&!curIs1&&(dice[i]===20&&dice[wi]!==20||tots[i]>tots[wi]))wi=i;
  }
  const r=tots[wi],nat20=dice[wi]===20||(dice.includes(20)&&r>=dt);
  if(nat20)return{wi,r,nat1:false,nat20:true,pct:0};
  return{wi,r,nat1:false,nat20:false,pct:clamp((dt-r)*5,0,100)};
 }
 if(dice.includes(1)){
  const wi=dice.indexOf(1);
  return{wi,r:tots[wi],nat1:true,nat20:false,pct:100};
 }
 const wi=tots.indexOf(Math.min(...tots)),r=tots[wi];
 if(dice.includes(20)&&r>=dt)return{wi,r,nat1:false,nat20:true,pct:0};
 return{wi,r,nat1:false,nat20:false,pct:clamp((dt-r)*5,0,100)};
}

function calcOdds(ids,dt,techHelp){
 const mods=ids.map(k=>C.atrOf(k)[3]);
 const needs=mods.map(m=>clamp(dt-m,2,20));
 let perf=0,crit=0,total=0;
 if(mods.length==1){
  total=20;
  for(let d=1;d<=20;d++){
   const ev=evalRoll([d],mods,dt,false);
   if(ev.pct===0)perf++;
   if(ev.nat20)crit++;
  }
 }else{
  total=400;
  for(let d1=1;d1<=20;d1++){
   for(let d2=1;d2<=20;d2++){
    const ev=evalRoll([d1,d2],mods,dt,techHelp);
    if(ev.pct===0)perf++;
    if(ev.nat20)crit++;
   }
  }
 }
 return{mods,needs,perfPct:Math.round(perf/total*100),critPct:Math.round(crit/total*100)};
}

const fmtDur=ms=>{
 const s=Math.max(0,Math.ceil(ms/1000));
 const h=Math.floor(s/3600),m=Math.floor(s%3600/60);
 return h?h+"h "+String(m).padStart(2,"0")+"min":m?m+"min "+String(s%60).padStart(2,"0")+"s":s+"s";
};

function readyCount(){
 if(!C)return 0;
 const now=Date.now(),grp=C.grp(),master=C.master(),me=C.me();
 if(master)return readyJobsOf(grp,now).length;
 if(!me)return 0;
 return readyJobsOf(grp,now).filter(j=>j.by==me).length;
}
const readyMine=()=>readyCount()>0;

function recycleRate(pid){return isTech(pid)?0.85:0.70}

/* ---------- pedido rápido direto pela mochila (#14) ---------- */
async function quickOrder(ammoName,lotes=1){
 if(!C)return false;
 const pid=C.who(),grp=C.grp();
 const R=AMMO.find(x=>x.n==ammoName);
 if(!R||!pid){C.say("Este calibre não está na Oficina.");return false}
 if(!bpUnlocked(R,grp)){C.say("Projeto especial ainda trancado na Oficina.");return false}
 const n=clamp(lotes,1,20),qty=R.lote*n;
 const ord={id:C.uid(),n:R.n,lotes:n,qty,by:pid,at:Date.now()};
 const ok=await C.txG(o=>{
  const list=ordersOf(o);
  if(list.some(x=>x.by==pid&&x.n==R.n&&x.lotes==n))return "Você já tem um pedido igual aberto na Oficina.";
  return{...o,ofOrders:[ord,...list].slice(0,12)};
 });
 if(ok)C.say(`Pedido de ${C.N(qty)}× ${R.n} enviado para a Oficina!`,3500);
 return ok;
}

/* ---------- desconto com materiais da mochila (comp e vazio) ---------- */
function matUnitDisc(it,pid){
 if(!it)return 0;
 if(it.c=="vazio")return Math.max(35,Math.round((it.v||5)*8));
 if(it.c=="comp")return Math.max(50,Math.round((it.v||300)*(isTech(pid)?0.85:0.70)));
 return 0;
}
function matInfo(d,pid,baseCost){
 const mats=(d?.items||[]).filter(i=>(i.c=="vazio"||i.c=="comp")&&i.q>0);
 const maxDisc=Math.floor(baseCost*0.5);
 if(!ofMat)return{mats,sel:null,qty:0,disc:0,maxQ:0,maxDisc};
 const sel=mats.find(x=>x.id==ofMat.id);
 if(!sel){ofMat=null;return{mats,sel:null,qty:0,disc:0,maxQ:0,maxDisc}}
 const unit=matUnitDisc(sel,pid);
 const maxQ=Math.min(sel.q,Math.max(1,Math.ceil(maxDisc/Math.max(1,unit))));
 const qty=clamp(ofMat.q||1,1,maxQ);
 ofMat.q=qty;
 const disc=Math.min(maxDisc,qty*unit);
 return{mats,sel,qty,disc,maxQ,maxDisc,unit};
}

/* calcula máximo de lotes possíveis por sucata e slots (#7) */
function calcMaxBatches(R,pid,dest,d,grp){
 const sal=saldoOf(grp);
 const unitCost=Math.max(1,costOf(R,pid,1,grp));
 let byScrap=Math.floor(sal/unitCost);
 /* considera desconto de material selecionado */
 if(ofMat){
  const curMat=(d?.items||[]).find(x=>x.id==ofMat.id);
  if(curMat){
   const disc=Math.min(Math.floor(unitCost*20*0.5),(ofMat.q||1)*matUnitDisc(curMat,pid));
   byScrap=Math.floor((sal+disc)/unitCost);
  }
 }
 let bySlots=20;
 const destD=dest&&C.plain()[dest]?C.plain()[dest]:(dest==pid?d:null);
 const slPerBatch=C.r2((tmpl(R.n)?.[2]||0)*R.lote);
 if(destD&&slPerBatch>0){
  const avail=Math.max(0,C.free(destD)+3);
  bySlots=Math.floor((avail+1e-6)/slPerBatch);
 }
 return clamp(Math.min(20,byScrap,bySlots),1,20);
}

/* ---------- recolher / entregar lote concluído (também pelo Mestre #4) ---------- */
function collectJob(jid,forceMaster=false){
 const grp=C.grp(),j=jobsOf(grp).find(x=>x.id==jid),pid=C.who(),master=C.master();
 if(!j||!j.res||colBusy.has(jid))return;
 if(!forceMaster&&j.by!=pid&&!master)return;
 const m=tmpl(j.n),good=j.res.good||0,improv=j.res.improv||0,cal=!!j.res.cal;
 if(!m)return;

 const rules=ammoRules(grp);
 const histEntry={
  id:j.id,n:j.n,qty:j.qty,good,improv,cal,lost:j.res.lost||0,bonus:j.res.bonus||0,
  by:j.by,help:j.help||null,dest:j.dest||j.by,mode:j.mode||"normal",at:Date.now()
 };
 const finishJob=()=>C.txG(o=>{
  const next={
   ...o,
   jobs:jobsOf(o).filter(x=>x.id!=jid),
   ofHist:[histEntry,...(o.ofHist||[]).filter(x=>x.id!=jid)].slice(0,10)
  };
  return promoteQueue(next);
 });

 if(good<=0&&improv<=0){
  C.say("Tudo quebrou. Não sobrou munição.",5000);
  colBusy.add(jid);
  finishJob().finally(()=>colBusy.delete(jid));
  return;
 }

 const baseIt={n:m[0],c:m[1],s:m[2],v:m[5]||0,fo:0,se:0};
 const goodIt=cal?{...baseIt,qual:"cal",desc:"[Calibrada] "+rules.cal}:baseIt;
 const impIt={...baseIt,qual:"imp",desc:"[Improvisada] "+rules.imp};
 const owner=j.by,dest=j.dest&&P[j.dest]?j.dest:owner;

 const grantMastery=(d,whoId)=>{
  d.ofExp={...(d.ofExp||{})};
  const before=masteryOf(whoId,j.n,d).lv;
  d.ofExp[j.n]=(d.ofExp[j.n]||0)+1;
  const after=masteryOf(whoId,j.n,d);
  return after.lv>before?after.l:"";
 };

 const diaryNote=()=>{
  if(C.logDiary){
   const parts=[];
   if(good)parts.push(`${good}× ${cal?"[Calibrada] ":""}${j.n}`);
   if(improv)parts.push(`${improv}× [Improvisada]`);
   C.logDiary("prod",`${P[owner]} fabricou ${parts.join(" + ")}${dest!=owner?" para "+P[dest]:""}.`);
  }
 };

 /* Se mestre está entregando em nome de outro OU destinatário != quem está recolhendo -> envia via Entregas */
 const sendViaDelivery=dest!==pid||(master&&forceMaster&&dest!==pid);
 if(sendViaDelivery){
  colBusy.add(jid);
  let ok=false;
  C.enq(async()=>{
   if(good>0)await C.db().doc("entregas/"+C.uid()).set({from:owner,to:dest,qty:good,item:goodIt});
   if(improv>0)await C.db().doc("entregas/"+C.uid()).set({from:owner,to:dest,qty:improv,item:impIt});
   ok=true;
  }).then(()=>{
   if(!ok){C.say("Falha ao enviar o lote. Tente novamente.",5000);return}
   let upLab="";
   if(owner===pid){
    C.mod(d=>{
     if((d.col||[]).includes(jid))return;
     d.col=[...(d.col||[]),jid].slice(-30);
     upLab=grantMastery(d,owner);
     C.note(d,`Fabricou p/ ${P[dest]}: ${good?good+"× "+(cal?"[Calibrada] ":""):""}${improv?(good?"+ ":"")+improv+"× [Improvisada] ":""}${j.n}`);
    });
   }
   diaryNote();
   return finishJob().then(()=>{
    const parts=[];
    if(good)parts.push(`${C.N(good)}× ${cal?"[Calibrada] ":""}${j.n}`);
    if(improv)parts.push(`${C.N(improv)}× [Improvisada] ${j.n}`);
    C.say(`Enviado para ${P[dest]}: ${parts.join(" + ")}!${upLab?" Subiu para "+upLab+"!":""}`,4800);
   });
  }).finally(()=>colBusy.delete(jid));
  return;
 }

 const totalSlots=C.r2(baseIt.s*(good+improv));
 const rm=C.noRoom(C.plain()[pid],totalSlots);
 if(rm){C.say(rm);return}

 colBusy.add(jid);
 setTimeout(()=>colBusy.delete(jid),8000);
 let upLab="";
 C.mod(d=>{
  if((d.col||[]).includes(jid))return;
  const r=C.noRoom(d,totalSlots);
  if(r)return r;
  if(good>0)C.put(d,goodIt,good);
  if(improv>0)C.put(d,impIt,improv);
  d.col=[...(d.col||[]),jid].slice(-30);
  upLab=grantMastery(d,pid);
  const parts=[];
  if(good)parts.push(`${good}× ${cal?"[Calibrada] ":""}${j.n}`);
  if(improv)parts.push(`${improv}× [Improvisada]`);
  const extra=j.res.bonus?` (+${j.res.bonus} crít.)`:j.res.lost?` (${j.res.lost} quebraram)`:"";
  C.note(d,"Fabricou "+parts.join(" + ")+extra);
 },()=>{
  diaryNote();
  finishJob().finally(()=>colBusy.delete(jid));
  const parts=[];
  if(good)parts.push(`${C.N(good)}× ${cal?"[Calibrada] ":""}${j.n}`);
  if(improv)parts.push(`${C.N(improv)}× [Improvisada]`);
  C.say(`Recolheu ${parts.join(" + ")}.${upLab?" Subiu para "+upLab+" neste calibre!":""}`,4500);
 });
}

/* ---------- regras editáveis de [Calibrada] e [Improvisada] (#13) ---------- */
function rulesCard(grp,master){
 const r=ammoRules(grp);
 if(!rForm.dirty){rForm.cal=r.cal;rForm.imp=r.imp}
 return `<div class="card"><details class="m-list" data-dk="of-rules" style="border:0;margin:0;padding:0">
  <summary>Regras de qualidade ([Calibrada] / [Improvisada])</summary>
  <div class="of-rule-box">
   <p><span class="tag cal-tag">CALIBRADA</span> ${C.E(r.cal)}</p>
   <p><span class="tag imp-tag">IMPROVISADA</span> ${C.E(r.imp)}</p>
  </div>
  ${master?`<div class="lab" style="font-size:11px;margin-top:8px">Editar regras (Mestre)</div>
   <input data-ofr="cal" maxlength="140" placeholder="Regra de [Calibrada]" value="${C.E(rForm.cal)}">
   <input data-ofr="imp" maxlength="140" placeholder="Regra de [Improvisada]" value="${C.E(rForm.imp)}">
   <button class="p" data-of="rsave" style="width:100%;margin-top:4px">Salvar regras</button>`:""}
 </details></div>`;
}

/* ---------- painel de estoque de munição do grupo ---------- */
function stockCard(pid){
 const grp=C.grp(),pl=C.plain(),master=C.master(),canDetail=master||isLogi(pid);
 const stockSrc={...(grp.ammoStock||{})};
 for(const[k,d]of Object.entries(pl)){
  if(!d)continue;
  const map={};
  for(const it of(d.items||[])){if(it.c=="muni"&&it.q>0)map[it.n]=(map[it.n]||0)+it.q}
  stockSrc[k]=map;
 }
 const totals={},byWho={};
 for(const[k,m]of Object.entries(stockSrc)){
  if(!P[k]||!m)continue;
  for(const[nm,q]of Object.entries(m)){
   if(!q)continue;
   totals[nm]=(totals[nm]||0)+q;
   if(!byWho[nm])byWho[nm]=[];
   byWho[nm].push(`${P[k]}: ${q}`);
  }
 }
 const entries=Object.entries(totals).sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0],"pt-BR"));
 const lowCnt=entries.filter(([,q])=>q<10).length;
 return `<div class="card"><details class="m-list" data-dk="of-stock" style="border:0;margin:0;padding:0">
  <summary>Estoque de munição do grupo (${entries.length}${lowCnt?` · ${lowCnt} baixo${lowCnt==1?"":"s"}`:""})</summary>
  <p class="dim" style="margin:6px 0">Soma apenas as munições nas mochilas do grupo (outros itens seguem privados). Calibres abaixo de 10 ficam em alerta.</p>
  ${entries.length?entries.map(([nm,q])=>{
   const low=q<10,R=AMMO.find(x=>x.n==nm);
   const Cg=CARGOS[cargoOf(pid)],unlocked=R&&bpUnlocked(R,grp),canMake=R&&unlocked&&(master||R.tier<=Cg.t);
   return `<div class="cod"><div class="g"><b class="${low?"red":""}">${C.E(nm)}</b> <span class="tag${low?" red":""}">×${C.N(q)}</span>${canDetail&&byWho[nm]?.length?`<br><span class="dim" style="font-size:11px">${C.E(byWho[nm].join(" · "))}</span>`:""}</div>${canMake?`<button class="mini-b" data-of="prep" data-id="${C.E(nm)}">Fabricar</button>`:R&&!unlocked?`<span class="dim" style="font-size:11px">Projeto</span>`:""}</div>`;
  }).join(""):`<p class="dim">Nenhuma munição registrada nas mochilas ainda.</p>`}
 </details></div>`;
}

/* ---------- especializações de bancada ---------- */
function specsBlock(grp,lv,pay,master){
 if(lv<2)return "";
 const s2=grp.ofSpec2&&OF_SPECS[grp.ofSpec2]?grp.ofSpec2:"";
 const s3=lv>=3&&grp.ofSpec3&&OF_SPECS[grp.ofSpec3]&&grp.ofSpec3!=s2?grp.ofSpec3:"";
 const slotHtml=(slotNum,cur,other)=>{
  if(cur&&!master){
   return `<div class="of-spec-row"><span class="tag ok">Módulo ${slotNum}: ${C.E(OF_SPECS[cur].l)}</span><span class="dim" style="font-size:11.5px">${C.E(OF_SPECS[cur].desc)}</span></div>`;
  }
  return `<div class="of-spec-pick"><div class="lab" style="font-size:11px">Módulo Nv. ${slotNum}${cur?" (mestre pode trocar)":" — escolha 1 especialização"}</div>
   <div class="chips">${Object.entries(OF_SPECS).map(([k,v])=>{
    const dis=k==other;
    return `<button data-of="spec" data-id="${slotNum}|${k}" class="${cur==k?"on":""}"${dis?" disabled":""}>${C.E(v.l)}</button>`;
   }).join("")}</div>
   ${cur?`<p class="dim" style="margin:0 0 4px;font-size:11.5px">${C.E(OF_SPECS[cur].desc)}</p>`:`<p class="dim" style="margin:0 0 4px;font-size:11.5px">${Object.values(OF_SPECS).map(v=>v.l+": "+v.desc).join(" · ")}</p>`}
  </div>`;
 };
 return `<div class="of-specs">${slotHtml(2,s2,s3)}${lv>=3?slotHtml(3,s3,s2):""}</div>`;
}

/* ---------- quadro de encomendas entre jogadores ---------- */
function ordersCard(pid){
 const grp=C.grp(),ords=ordersOf(grp);
 if(!ords.length)return "";
 const master=C.master(),Cg=CARGOS[cargoOf(pid)];
 return `<div class="card of-ord-card"><div class="lab">Pedidos para a Oficina (${ords.length})</div>
  ${ords.map(o=>{
   const R=AMMO.find(x=>x.n==o.n);
   const canTake=R&&bpUnlocked(R,grp)&&(master||R.tier<=Cg.t);
   const canDel=master||o.by==pid;
   return `<div class="it">${C.ic({n:o.n,c:"muni"})}<div class="g">
    <b>${C.N(o.qty)}× ${C.E(o.n)}</b> <span class="tag">×${o.lotes} lote${o.lotes==1?"":"s"}</span><br>
    <span class="dim">Pedido por ${C.E(P[o.by]||"Sobrevivente")}${o.at?" · "+C.E(new Date(o.at).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})):""}</span>
   </div><div class="col">
    ${canTake?`<button class="p" data-of="takeord" data-id="${C.E(o.id)}">Assumir</button>`:""}
    ${canDel?`<button data-of="delord" data-id="${C.E(o.id)}">Cancelar</button>`:""}
   </div></div>`;
  }).join("")}
 </div>`;
}

/* ---------- fila de espera multi-vaga (até 5 lugares #6) ---------- */
function queueCard(pid,now){
 const grp=C.grp(),qList=queueOf(grp);
 if(!qList.length)return "";
 const master=C.master(),bz=busyIds(grp,now);
 const actEnds=activeJobsOf(grp,now).map(j=>Math.max(0,(j.t0+j.dur)-now)).sort((a,b)=>a-b);
 let estWait=actEnds.length&&freeBanc(grp,now)<=0?actEnds[0]:0;
 return `<div class="card of-q-card"><div class="lab">Fila de espera (${qList.length}/${OF_MAX_QUEUE})</div>
  ${qList.map((q,idx)=>{
   const canAct=master||q.by==pid;
   const names=wk(q).map(k=>P[k]).join(" e ");
   const destTxt=q.dest&&q.dest!=q.by&&P[q.dest]?` · para ${P[q.dest]}`:"";
   const canStartNow=freeBanc(grp,now)>=(q.help?2:1)&&!bz.includes(q.by)&&!(q.help&&bz.includes(q.help));
   const waitTxt=canStartNow?"Bancada livre agora!":(estWait>0?"início em ~"+fmtDur(estWait):"aguardando bancada");
   estWait+=q.dur;
   return `<div class="it">${C.ic({n:q.n,c:"muni"})}<div class="g">
    <span class="tag gold">#${idx+1}</span> <b>${C.N(q.qty)}× ${C.E(q.n)}</b> <span class="tag">${C.E((OF_MODES[q.mode]||OF_MODES.normal).l)}</span><br>
    <span class="dim">${C.E(names)}${C.E(destTxt)} · duração ${fmtDur(q.dur)}</span><br>
    <span class="dim">${waitTxt}</span>
   </div><div class="col">
    ${canAct&&canStartNow?`<button class="p" data-of="qstart" data-id="${C.E(q.id)}">Iniciar</button>`:""}
    ${master&&idx>0?`<button data-of="qup" data-id="${C.E(q.id)}" aria-label="Subir na fila">↑</button>`:""}
    ${canAct?`<button data-of="qcancel" data-id="${C.E(q.id)}">Cancelar</button>`:""}
   </div></div>`;
  }).join("")}
 </div>`;
}

/* ---------- lista de calibres curta: favoritos + disponíveis primeiro; bloqueados recolhidos (#8) ---------- */
function renderCalRow(r,pid,sal,lv,grp,favs){
 const master=C.master(),Cg=CARGOS[cargoOf(pid)];
 const qty=r.lote,cost=costOf(r,pid,1,grp),full=r.cost;
 const unlocked=bpUnlocked(r,grp),roleOk=master||r.tier<=Cg.t,ok=unlocked&&roleOk;
 const sl=C.r2((tmpl(r.n)?.[2]||0)*qty);
 const quem=Object.values(CARGOS).filter(c=>c.t>=r.tier).map(c=>c.l).join(", ");
 const mast=masteryOf(pid,r.n);
 const isFav=favs.has(r.n);
 const mastTag=mast.lv>0
  ?`<span class="tag ${mast.cls}">${mast.l}${mast.next?` ${mast.pts}/${mast.next}`:" [MAX]"}</span>`
  :(mast.pts>0?`<span class="tag dim">Novato ${mast.pts}/${mast.next}</span>`:"");
 const bpBtn=(master&&r.tier==3?`<button data-of="bptog" data-id="${C.E(r.n)}">${unlocked?"Trancar":"Liberar"}</button>`:"")
  +(master?`<div class="two"><button data-of="mexp" data-id="${C.E(r.n)}|-5" title="Diminuir maestria">M−5</button><button data-of="mexp" data-id="${C.E(r.n)}|5" title="Aumentar maestria">M+5</button></div>`:"");
 return `<div class="it${ok?"":" locked"}">${C.ic({n:r.n,c:"muni"})}<div class="g">
  <div class="row" style="gap:4px"><b class="g">${C.E(r.n)}</b><button class="fav-btn${isFav?" on":""}" data-of="fav" data-id="${C.E(r.n)}" aria-label="Favoritar"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-star"/></svg></button></div>
  <span class="tag">${C.E(TIER[r.tier])}</span>${!unlocked?' <span class="tag red">PROJETO</span>':""}${mastTag}<br>
  <span class="dim">1 lote = ${C.N(qty)} balas · ${C.N(sl)} slots</span><br>
  <span class="tag${cost>sal?" red":""}">${C.N(cost)} sucata</span>
  ${cost<full?`<span class="tag dim"><s>${C.N(full)}</s></span>`:""}
  <span class="tag">${fmtDur(durOf(r,1,true,lv,"normal",pid,grp))} em dupla</span>
  ${!unlocked?`<br><span class="dim">Projeto desconhecido · encontre na exploração.</span>`:roleOk?"":`<br><span class="dim">Exige: ${C.E(quem)}</span>`}
 </div><div class="col">${ok
  ?`<button class="p" data-of="prep" data-id="${C.E(r.n)}">Preparar</button>`
  :unlocked?`<button data-of="order" data-id="${C.E(r.n)}">Pedir</button>`:`<button disabled>Trancado</button>`}${bpBtn}</div></div>`;
}

function listHtml(pid,sal,lv){
 const grp=C.grp(),master=C.master(),Cg=CARGOS[cargoOf(pid)],favs=getFavs(pid);
 const nq=SMICON.norm(ofSearch);
 const filtered=AMMO.filter(r=>(!oftier||r.tier==oftier)&&(!nq||SMICON.norm(r.n).includes(nq)||SMICON.norm(TIER[r.tier]).includes(nq)));
 if(!filtered.length)return `<p class="dim">Nenhuma munição encontrada para "${C.E(ofSearch)}".</p>`;

 const avail=[],blocked=[];
 for(const r of filtered){
  const ok=bpUnlocked(r,grp)&&(master||r.tier<=Cg.t);
  if(ok)avail.push(r);else blocked.push(r);
 }
 avail.sort((a,b)=>(favs.has(b.n)?1:0)-(favs.has(a.n)?1:0)||a.tier-b.tier||a.n.localeCompare(b.n,"pt-BR"));
 blocked.sort((a,b)=>a.tier-b.tier||a.n.localeCompare(b.n,"pt-BR"));

 const availHtml=avail.length
  ?avail.map(r=>renderCalRow(r,pid,sal,lv,grp,favs)).join("")
  :`<p class="dim">Nenhum calibre disponível nesse filtro.</p>`;
 const blockedHtml=blocked.length
  ?`<div class="card"><details class="m-list" data-dk="of-locked" style="border:0;margin:0;padding:0"${nq?" open":""}>
    <summary>Bloqueados / Projetos trancados (${blocked.length})</summary>
    ${blocked.map(r=>renderCalRow(r,pid,sal,lv,grp,favs)).join("")}
   </details></div>`
  :"";
 return availHtml+blockedHtml;
}

/* ---------- reciclagem de munição da mochila ---------- */
function recycleCard(pid,d){
 const ammos=(d.items||[]).filter(i=>i.c=="muni"&&(i.v||0)>0);
 if(!ammos.length)return "";
 const rate=recycleRate(pid),pct=Math.round(rate*100);
 return `<div class="card"><details class="m-list" data-dk="of-rec" style="border:0;margin:0;padding:0">
  <summary>Reciclar munição da mochila (${pct}% de sucata)</summary>
  <p class="dim" style="margin:6px 0">Converte munição sobrando de ${C.E(P[pid])} em sucata para o grupo.</p>
  ${ammos.map(i=>{
   const q5=Math.min(5,i.q),v1=Math.max(1,Math.floor(i.v*rate)),v5=Math.max(1,Math.floor(i.v*q5*rate));
   return `<div class="it">${C.ic(i)}<div class="g"><b>${C.E(i.n)}</b> <span class="tag">×${C.N(i.q)}</span>${i.qual=="cal"?' <span class="tag cal-tag">CALIBRADA</span>':i.qual=="imp"?' <span class="tag imp-tag">IMPROVISADA</span>':""}<br>
    <span class="dim">+${C.N(v1)} sucata/un.${q5>1?` · +${C.N(v5)} por ×${q5}`:""}</span></div>
    <div class="col"><button data-of="rec1" data-id="${C.E(i.id)}">−1 (+${C.N(v1)})</button>
    ${q5>1?`<button data-of="rec5" data-id="${C.E(i.id)}">−${q5} (+${C.N(v5)})</button>`:""}</div></div>`;
  }).join("")}
 </details></div>`;
}


/* ---------- sub-aba Armas: melhorias táticas em armas da mochila (v36) ---------- */
function weaponsView(pid,d,grp,master,pay){
 const wpns=(d.items||[]).filter(i=>i.c=="arma"||i.c=="branca"||i.c=="unica");
 const sal=saldoOf(grp);
 return `<div class="card"><div class="lab">Bancada de armas · ${C.E(P[pid])}</div>
  <p class="dim">Instale melhorias táticas em armas da mochila usando sucata do grupo${master?" (Mestre aplica de graça)":""}. Armas comuns aceitam até 2 melhorias; armas Únicas aceitam 1 ajuste fino.</p>
  <div class="stat"><div><b>${C.N(sal)}</b><span>Sucata</span></div><div><b>${wpns.length}</b><span>Armas na ficha</span></div><div><b>${C.E(CARGOS[cargoOf(pid)].l)}</b><span>Cargo</span></div></div>
 </div>
 ${wpns.length?wpns.map(w=>{
  const curMods=Array.isArray(w.mods)?w.mods:[];
  const lim=w.c=="unica"?1:2;
  const disc=CARGOS[cargoOf(pid)].d||0;
  const avail=WPN_MODS.filter(m=>m.wpn.includes(w.c)&&!curMods.includes(m.id));
  return `<div class="card">
   <div class="it" style="margin:0;border:0;padding:0">${C.ic(w)}<div class="g"><b>${C.E(w.n)}</b> <span class="tag">${curMods.length}/${lim} melhorias</span>${w.eq?' <span class="tag gold">NA MÃO</span>':""}<br><span class="dim">${C.N(w.s)} slots</span>${w.desc?`<div class="it-desc">${C.E(w.desc)}</div>`:""}</div></div>
   ${curMods.length?`<div class="chips" style="margin-top:8px">${curMods.map(mid=>{const mm=WPN_MODS.find(x=>x.id==mid);return `<button data-of="wrem" data-id="${C.E(w.id)}|${mid}" title="Toque para remover">${C.E(mm?.l||mid)} ×</button>`}).join("")}</div>`:""}
   ${curMods.length<lim&&avail.length?(pay?`<details class="m-list" data-dk="wm-${w.id}" style="margin-top:6px"><summary>Instalar melhoria (${avail.length} opções)</summary>
    ${avail.map(m=>{
     const custo=master?0:Math.ceil(m.custo*(1-disc/100));
     return `<div class="cod"><div class="g"><b>${C.E(m.l)}</b> <span class="tag${custo>sal?" red":""}">${master?"Grátis (Mestre)":C.N(custo)+" sucata"}</span><br><span class="dim" style="font-size:11.5px">${C.E(m.eff)}</span></div><button class="p mini-b" data-of="wmod" data-id="${C.E(w.id)}|${m.id}">Instalar</button></div>`;
    }).join("")}
   </details>`:`<p class="dim" style="margin-top:6px;font-size:12px">Peça ao mestre ou a quem tem acesso à sucata para instalar melhorias.</p>`):`<p class="dim" style="margin-top:6px;font-size:12px">Limite de melhorias desta arma atingido.</p>`}
  </div>`;
 }).join(""):`<div class="card"><p class="dim">${C.E(P[pid])} não tem nenhuma arma na mochila agora.</p></div>`}`;
}

/* ---------- tela principal da Oficina ---------- */
function view(){
 const pid=C.who(),d=pid&&C.plain()[pid];
 if(lastPid&&lastPid!==pid)reset();
 lastPid=pid||null;
 if(!d)return `<div class="card"><p class="dim">Abra uma ficha para usar a Oficina.</p></div>`;

 const grp=C.grp(),master=C.master(),Cg=CARGOS[cargoOf(pid)];
 const n=clamp(ofn,1,20),sal=saldoOf(grp),pay=master||C.canPay(pid);
 const now=Date.now(),actJ=activeJobsOf(grp,now),rdyJ=readyJobsOf(grp,now),busy_=busyIds(grp,now);
 const gLv=lvOf(grp),uLv=userLvOf(grp,pid),lv=uLv||gLv,L=OF_LVS[lv],nextLv=OF_LVS[gLv+1],sm=specMods(grp);
 const intg=intOf(grp),wPen=wearDtOf(intg),repCost=repCostOf(intg,pid);
 const intCls=intg<20?"red":intg<40?"gold":"ok";
 const intBg=intg<20?"var(--red)":intg<40?"var(--acc)":"var(--ok)";
 const repItems=(d.items||[]).filter(i=>(i.c=="comp"||i.c=="ferr")&&i.q>0);
 const lastCfg=getLastJob(pid);
 const lastR=lastCfg&&AMMO.find(x=>x.n==lastCfg.n);
 const canRepeat=lastR&&bpUnlocked(lastR,grp)&&(master||lastR.tier<=Cg.t);
 const t3Total=AMMO.filter(r=>r.tier==3).length,t3Open=AMMO.filter(r=>r.tier==3&&bpUnlocked(r,grp)).length;

 /* Lotes nas bancadas agora (tempo correndo) */
 const activeHtml=actJ.map(j=>{
  const end=j.t0+j.dur,left=end-now;
  const names=wk(j).map(k=>P[k]).join(" e ");
  const destTxt=j.dest&&j.dest!=j.by&&P[j.dest]?` · para ${P[j.dest]}`:"";
  const mLab=(OF_MODES[j.mode]||OF_MODES.normal).l;
  const techTag=j.help&&isTech(j.help)?` <span class="tag ok">DUPLA TÉCNICA</span>`:"";
  const pg=clamp((now-j.t0)/j.dur*100,0,100);
  return `<div class="it">${C.ic({n:j.n,c:"muni"})}<div class="g">
   <b>${C.N(j.qty)}× ${C.E(j.n)}</b> <span class="tag">${C.E(mLab)}</span>${techTag}<br>
   <span class="dim">${C.E(names)} · ${wk(j).length>1?"em dupla":"sozinho"}${C.E(destTxt)}</span><br>
   <span class="dim">Produzindo · <span data-of-end="${end}" data-of-t0="${j.t0}" data-of-k="txt">faltam ${fmtDur(left)}</span></span>
   <div class="bar"><i data-of-end="${end}" data-of-t0="${j.t0}" style="width:${pg}%"></i></div>
  </div><div class="col">${master?`<button data-of="now" data-id="${C.E(j.id)}">Concluir agora</button><button data-of="cancel" data-id="${C.E(j.id)}">Cancelar</button>`:""}</div></div>`;
 }).join("");

 /* Lotes PRONTOS (bancada já está livre! #4 e #5) */
 const readyHtml=rdyJ.map(j=>{
  const mine=j.by==pid,names=wk(j).map(k=>P[k]).join(" e ");
  const dest=j.dest&&P[j.dest]?j.dest:j.by;
  const destTxt=dest!=j.by?` · para ${P[dest]}`:"";
  const mLab=(OF_MODES[j.mode]||OF_MODES.normal).l;
  let st="",btns="";
  if(j.res){
   const parts=[];
   if(j.res.good)parts.push(`${C.N(j.res.good)} ${j.res.cal?"[Calibrada]":"boas"}`);
   if(j.res.improv)parts.push(`${C.N(j.res.improv)} [Improvisada]`);
   if(j.res.bonus)parts.push(`+${j.res.bonus} crít.`);
   else if(j.res.lost)parts.push(`${j.res.lost} quebraram`);
   st=`Testado: ${parts.join(" · ")||"tudo quebrou"}.`;
   if(mine)btns+=`<button class="p" data-of="col" data-id="${C.E(j.id)}">${dest!=j.by?"Enviar lote":"Recolher"}</button>`;
   else if(master)btns+=`<button class="p" data-of="mcol" data-id="${C.E(j.id)}">Entregar p/ ${C.E(P[dest])}</button>`;
   if(master)btns+=`<button data-of="free" data-id="${C.E(j.id)}">Liberar</button>`;
  }else{
   st="Pronto! Bancada já liberada · falta o teste de qualidade.";
   if(mine||master)btns+=`<button class="p" data-of="end" data-id="${C.E(j.id)}">Testar qualidade</button>`;
   if(master)btns+=`<button data-of="cancel" data-id="${C.E(j.id)}">Cancelar</button>`;
  }
  return `<div class="it of-ready-it">${C.ic({n:j.n,c:"muni"})}<div class="g">
   <b>${C.N(j.qty)}× ${C.E(j.n)}</b> <span class="tag gold">PRONTO</span> <span class="tag">${C.E(mLab)}</span><br>
   <span class="dim">${C.E(names)}${C.E(destTxt)}</span><br>
   <span class="dim">${st}</span>
   ${!mine&&!master?`<br><span class="dim">Aguardando ${C.E(P[j.by])} finalizar.</span>`:""}
  </div><div class="col">${btns}</div></div>`;
 }).join("");

 /* Painel Nova Produção (#7, #9, #10) */
 const R0=ofp&&AMMO.find(x=>x.n==ofp);
 const panel=R0?(()=>{
  const q=R0.lote*n,baseCost=costOf(R0,pid,n,grp);
  const mi=matInfo(d,pid,baseCost),c=Math.max(0,baseCost-mi.disc);
  const leftScrap=sal-c;
  const others=Object.keys(P).filter(k=>k!=pid);
  const duo=!!ofh&&others.includes(ofh);
  const techHelp=duo&&isTech(ofh);
  const workers=duo?[pid,ofh]:[pid];
  const dtInfo=dtOf(workers,lv,ofm,intg,R0.n,grp);
  const odds=calcOdds(workers,dtInfo.dt,techHelp);
  const dest=ofdest&&P[ofdest]?ofdest:pid;
  const dur=durOf(R0,n,duo,lv,ofm,pid,grp);
  const wear=wearOf(R0,n,ofm);
  const slNeed=C.r2((tmpl(R0.n)?.[2]||0)*q);
  const noFitOwn=dest==pid&&C.noRoom(d,slNeed);
  const oddsCls=odds.perfPct>=70?"ok":odds.perfPct>=40?"gold":"red";
  const fmtMod=v=>v>=0?"+"+v:String(v);
  const mast=dtInfo.mast;
  const mastBar=mast.next
   ?`Maestria em ${C.E(R0.n)}: <b>${mast.l}</b> (${mast.pts}/${mast.next} prod.)${mast.dt?` · DT ${mast.dt}`:""}`
   :`Maestria em ${C.E(R0.n)}: <b class="ok">Especialista</b> (${mast.pts} prod. · DT −2 · −10% tempo)`;
  const oddsDetail=workers.length==1
   ?`Sua INT: <b>${fmtMod(odds.mods[0])}</b> · Precisa tirar <b>${odds.needs[0]}+</b> no d20`
   :`${workers.map((k,i)=>`${C.E(P[k])} (INT ${fmtMod(odds.mods[i])}, ${odds.needs[i]}+)`).join(" · ")} · <b>${techHelp?"Melhor vale":"Pior vale"}</b>`;
  const needBanc=duo?2:1;
  const workerBusy=busy_.includes(pid)||(duo&&busy_.includes(ofh));
  const mustQueue=workerBusy||freeBanc(grp,now)<needBanc;
  const qLen=queueOf(grp).length,queueFull=qLen>=OF_MAX_QUEUE;
  const critBonusPct=Math.round(((OF_MODES[ofm]||OF_MODES.normal).crit+sm.crit)*100);
  const maxLotes=calcMaxBatches(R0,pid,dest,d,grp);

  /* explicação simples da DT (#10) */
  const dtExplain=dtInfo.parts.map(p=>p.raw?`<span>${p.l} <b>${p.v}</b></span>`:`<span class="${p.v<0?"ok":"red"}">${p.l} <b>${p.v>0?"+"+p.v:"−"+Math.abs(p.v)}</b></span>`).join(" · ")+` = <b>DT ${dtInfo.dt}</b>`;

  const matSection=mi.mats.length?`
   <div class="lab" style="font-size:11px;margin-top:8px">Materiais da mochila (desconto até 50%)</div>
   <div class="chips">
    <button data-of="mat" data-id="" class="${!mi.sel?"on":""}">Sem material</button>
    ${mi.mats.map(m=>`<button data-of="mat" data-id="${C.E(m.id)}" class="${mi.sel&&mi.sel.id==m.id?"on":""}">${C.E(m.n)} ×${C.N(m.q)} (−${C.N(matUnitDisc(m,pid))})</button>`).join("")}
   </div>
   ${mi.sel?`<div class="row" style="margin-bottom:6px">
    <button data-of="matq" data-id="-1" aria-label="Menos material">−</button>
    <span class="g dim" style="text-align:center">Usar <b>${mi.qty}× ${C.E(mi.sel.n)}</b> · <b class="ok">−${C.N(mi.disc)} sucata</b></span>
    <button data-of="matq" data-id="1" aria-label="Mais material">+</button>
   </div>`:""}`:"";

  return `<div class="card editing" id="of-panel"><div class="lab">${ofOrderId?"Assumindo pedido":"Nova produção"} · ${C.E(R0.n)}</div>
   <div class="lab" style="font-size:11px;margin-top:6px">Quantidade de lotes (${C.N(q)} balas)</div>
   <div class="row of-batch-row">
    <button data-of="q" data-id="-1" aria-label="Menos 1 lote">−1</button>
    <b class="of-batch-n">×${n}</b>
    <button data-of="q" data-id="1">+1</button>
    <button data-of="q" data-id="5">+5</button>
    <button data-of="qmax" data-id="${maxLotes}">Máx (${maxLotes})</button>
   </div>
   <p class="dim" style="margin:4px 0 6px;font-size:12px">${mastBar}</p>

   <div class="of-odds of-odds-${oddsCls}">
    <div class="row"><span class="g">${oddsDetail}</span><b>${odds.perfPct}% perfeito</b></div>
    <small>Crítico (20 nat.): ${odds.critPct}% → +${critBonusPct}% [Calibrada]${techHelp?" · Ajuda técnica!":""}</small>
    <div class="of-dt-exp">${dtExplain}</div>
   </div>

   <div class="lab" style="font-size:11px;margin-top:6px">Quem fabrica</div>
   <div class="chips">
    <button data-of="help" data-id="" class="${duo?"":"on"}">Sozinho · ${fmtDur(durOf(R0,n,false,lv,ofm,pid,grp))}</button>
    ${others.map(k=>`<button data-of="help" data-id="${k}" class="${ofh==k?"on":""}">Com ${C.E(P[k])}${isTech(k)?" [TEC]":""}${busy_.includes(k)?" (ocup.)":""} · ${fmtDur(durOf(R0,n,true,lv,ofm,pid,grp))}</button>`).join("")}
   </div>
   ${others.some(isTech)?`<p class="dim" style="margin:0 0 6px;font-size:11.5px">Ajudante Armeiro/Engenheiro [TEC]: em dupla vale o <b>melhor</b> resultado.</p>`:""}

   <div class="lab" style="font-size:11px;margin-top:6px">Ritmo de trabalho</div>
   <div class="chips">
    ${Object.entries(OF_MODES).map(([k,v])=>`<button data-of="mode" data-id="${k}" class="${ofm==k?"on":""}">${C.E(v.l)}</button>`).join("")}
   </div>
   <p class="dim" style="margin:4px 0 6px;font-size:12px">${C.E((OF_MODES[ofm]||OF_MODES.normal).desc)}</p>

   <div class="lab" style="font-size:11px;margin-top:6px">Entregar para</div>
   <div class="chips">
    ${Object.keys(P).map(k=>`<button data-of="dest" data-id="${k}" class="${dest==k?"on":""}">${k==pid?P[k]+" (eu)":C.E(P[k])}</button>`).join("")}
   </div>
   ${matSection}
   ${dtInfo.wPen?`<div class="of-warn">Bancadas desgastadas (${intg}%): DT +${dtInfo.wPen}.</div>`:""}
   ${dtInfo.tired?`<div class="over-rp sleep-rp" style="margin:6px 0">Privação de sono ativa: DT +2.</div>`:""}
   ${dtInfo.cPen?`<div class="of-warn">Condições de RP (${dtInfo.condList.map(x=>C.E(x.l)+" +"+x.v).join(", ")}): DT +${dtInfo.cPen}.</div>`:""}
   ${noFitOwn?`<div class="of-warn">Aviso: faltam slots na sua mochila para ${C.N(slNeed)} slots.</div>`:""}

   <div class="of-sum">
    <div><b class="${leftScrap<0?"red":""}">${C.N(c)}</b><span>Custo sucata</span></div>
    <div><b class="${leftScrap<0?"red":"ok"}">${C.N(leftScrap)}</b><span>Sucata sobra</span></div>
    <div><b>${fmtDur(dur)}</b><span>Tempo</span></div>
    <div><b class="${noFitOwn?"red":""}">${C.N(slNeed)} sl</b><span>Espaço (${C.N(q)} un.)</span></div>
    <div><b class="${oddsCls}">${odds.perfPct}%</b><span>Chance perfeito</span></div>
    <div><b>−${wear}%</b><span>Desgaste</span></div>
   </div>

   <div class="row" style="margin-top:8px">${mustQueue
    ?(queueFull?`<button class="g" disabled>Bancadas e fila (${OF_MAX_QUEUE}/${OF_MAX_QUEUE}) cheias</button>`:`<button class="p g" data-of="queue">Entrar na fila (#${qLen+1}/${OF_MAX_QUEUE})</button>`)
    :`<button class="p g" data-of="go">Iniciar produção</button>`}<button data-of="x">Cancelar</button></div>
  </div>`;
 })():"";

 const hist=(grp.ofHist||[]).slice(0,8);
 const histCard=hist.length?`<div class="card"><details class="m-list" data-dk="of-hist" style="border:0;margin:0;padding:0">
  <summary>Histórico da Oficina (${hist.length})</summary>
  ${hist.map(h=>`<div class="cod"><div class="g"><b>${C.N(h.good)}× ${C.E(h.n)}</b>${h.cal?` <span class="tag cal-tag">CALIBRADA</span>`:""}${h.bonus?` <span class="tag ok">+${h.bonus} crít.</span>`:""}${h.improv?` <span class="tag imp-tag">+${h.improv} imp.</span>`:""}${h.lost?` <span class="tag red">−${h.lost}</span>`:""}<br>
   <span class="dim">${C.E(P[h.by]||"")}${h.help?" e "+C.E(P[h.help]||""):""}${h.dest&&h.dest!=h.by?" → "+C.E(P[h.dest]||""):""}</span></div>
   <span class="dim">${C.E(new Date(h.at).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}))}</span></div>`).join("")}
 </details></div>`:"";

 const subNav=`<div class="chips"><button data-of="sub" data-id="muni" class="${ofSub=="muni"?"on":""}">Munição${rdyJ.length?` (${rdyJ.length} pronto)`:""}</button><button data-of="sub" data-id="armas" class="${ofSub=="armas"?"on":""}">Melhorias de Armas</button></div>`;
 if(ofSub=="armas")return subNav+weaponsView(pid,d,grp,master,pay);
 return `${subNav}<div class="card">${C.av(pid,"ph")}<div class="lab">Oficina de munição <span class="of-lv">NV.${lv} ${C.E(L.l)}${uLv?" · INDIV.":""}</span></div>
  <p class="dim">${C.E(P[pid])} é <b>${C.E(Cg.l)}</b>. ${C.E(Cg.x)} ${C.E(L.desc)}${master?" Como mestre, você fabrica qualquer nível.":""}</p>
  <div class="stat">
   <div><b>${C.N(sal)}</b><span>Sucata do grupo</span></div>
   <div><b>${C.N(Math.max(0,C.free(d)))}</b><span>Slots livres</span></div>
   <div><b>${freeBanc(grp,now)}/${bancOf(grp)}</b><span>Bancadas livres</span></div>
  </div>
  ${specsBlock(grp,lv,pay,master)}
  <div class="of-int">
   <div class="row"><span class="lab g" style="font-size:11px">Integridade das bancadas${wPen?` (DT +${wPen})`:""}</span><b class="${intCls}">${intg}%</b></div>
   <div class="bar" style="--cap:10"><i style="width:${intg}%;background:${intBg}"></i><b></b></div>
   ${intg<100?`<div class="row" style="margin-top:6px">
    ${pay?`<button class="g" data-of="rep">Manutenção (${C.N(repCost)} sucata)</button>`:""}
   </div>`:""}
   ${intg<100&&repItems.length?`<details class="m-list" data-dk="of-rep"><summary>Reparar +50% com peça da mochila (${repItems.length})</summary>
    <div class="chips" style="margin-top:4px">${repItems.map(i=>`<button data-of="repit" data-id="${C.E(i.id)}">Usar 1× ${C.E(i.n)}</button>`).join("")}</div>
   </details>`:""}
  </div>
  ${canRepeat?`<button class="of-rep-btn" data-of="repeat" style="width:100%;margin-top:8px">↻ Repetir último: ${C.N(lastR.lote*(lastCfg.lotes||1))}× ${C.E(lastR.n)} (${C.E((OF_MODES[lastCfg.mode]||OF_MODES.normal).l)})</button>`:""}
  ${pay?"":`<p class="red">Você não pode mexer na sucata do grupo. Peça ao mestre.</p>`}
  ${nextLv&&pay?`<button class="of-up" data-of="up" style="width:100%;margin-top:8px">Melhorar Oficina (todos) p/ Nv. ${gLv+1} (${C.E(nextLv.l)}) · ${C.N(nextLv.custo)} sucata</button>`:""}
  ${master?`<div class="of-mctrl">
   <div class="lab" style="font-size:11px;margin-bottom:4px">Controles do Mestre (sem gastar sucata)</div>
   <div class="row">
    <span class="dim" style="font-size:12px">Bancadas (todos):</span>
    <button class="mini-b" data-of="bn" data-id="-1">−</button>
    <b>${bancOf(grp)}</b>
    <button class="mini-b" data-of="bn" data-id="1">+</button>
    <button class="mini-b" data-of="bnset" data-id="2" title="Voltar para 2">2</button>
   </div>
   <div class="row" style="margin-top:6px">
    <span class="dim" style="font-size:12px">Nível (todos):</span>
    ${[1,2,3].map(k=>`<button class="mini-b${gLv==k?" p":""}" data-of="lvset" data-id="${k}">Nv.${k}</button>`).join("")}
   </div>
   <div class="row" style="margin-top:6px">
    <span class="dim" style="font-size:12px">Só ${C.E(P[pid])}:</span>
    ${[[0,"Auto"],[1,"Nv.1"],[2,"Nv.2"],[3,"Nv.3"]].map(([k,l])=>`<button class="mini-b${uLv==k?" p":""}" data-of="ulv" data-id="${k}">${l}</button>`).join("")}
   </div>
   <div class="row" style="margin-top:6px">
    <span class="dim" style="font-size:12px">Cargo ${C.E(P[pid])}:</span>
    <select data-cargo="${pid}" class="g" aria-label="Cargo de ${C.E(P[pid])}">${Object.entries(CARGOS).map(([k,v])=>`<option value="${k}" ${k==cargoOf(pid)?"selected":""}>${C.E(v.l)}</option>`).join("")}</select>
   </div>
   <div class="row" style="margin-top:6px">
    <button class="mini-b" data-of="int" data-id="-20">−20% desg.</button>
    <button class="mini-b" data-of="int" data-id="100">Desg. 100%</button>
    <button class="mini-b g" data-of="bpall" data-id="${t3Open<t3Total?"1":"0"}">Proj: ${t3Open}/${t3Total} (${t3Open<t3Total?"Liberar":"Trancar"})</button>
   </div>
  </div>`:""}
 </div>
 ${rdyJ.length?`<div class="card of-ready-card"><div class="lab">Prontos para teste / coleta (${rdyJ.length})</div>${readyHtml}</div>`:""}
 ${actJ.length?`<div class="card"><div class="lab">Nas bancadas agora (${actJ.length})</div>${activeHtml}</div>`:""}
 ${queueCard(pid,now)}
 ${panel}
 ${ordersCard(pid)}
 ${stockCard(pid)}
 <input data-of-s placeholder="Filtrar calibre (ex.: 9mm, 12, perfurante…)" value="${C.E(ofSearch)}" autocomplete="off">
 <div class="chips">${[[0,"Todas"],[1,"Básica"],[2,"Pesada"],[3,"Especial"]].map(([k,l])=>`<button data-of="t" data-id="${k}" class="${oftier==k?"on":""}">${l}</button>`).join("")}</div>
 <div id="of-list">${listHtml(pid,sal,lv)}</div>
 ${rulesCard(grp,master)}
 ${recycleCard(pid,d)}
 ${histCard}`;
}

/* ---------- eventos ---------- */
document.addEventListener("input",e=>{
 if(!C)return;
 const D=e.target?.dataset||{};
 if(D.ofS!==undefined){
  ofSearch=e.target.value;
  const box=document.getElementById("of-list");
  if(box){
   const pid=C.who(),grp=C.grp();
   if(pid)box.innerHTML=listHtml(pid,saldoOf(grp),lvOf(grp));
  }
 }
 if(D.ofr=="cal"||D.ofr=="imp"){rForm[D.ofr]=e.target.value;rForm.dirty=true}
});

async function startOrQueue(isQueue){
 const pid=C.who(),master=C.master(),grp=C.grp();
 const R=AMMO.find(x=>x.n==ofp),cur=pid&&C.plain()[pid];
 if(!R||!cur||!tmpl(R.n))return;
 const Cg=CARGOS[cargoOf(pid)];
 if(!bpUnlocked(R,grp)){C.say("Este projeto especial ainda não foi encontrado na exploração.");return}
 if(!master&&R.tier>Cg.t){C.say("O cargo "+Cg.l+" não fabrica munição "+TIER[R.tier].toLowerCase()+".");return}
 if(!master&&!C.canPay(pid)){C.say("Você não pode mexer na sucata do grupo.");return}
 const n=clamp(ofn,1,20),qty=R.lote*n,baseCost=costOf(R,pid,n,grp);
 const mi=matInfo(cur,pid,baseCost);
 const custo=Math.max(0,baseCost-mi.disc);
 const help=ofh&&ofh!=pid&&P[ofh]?ofh:"";
 const dest=ofdest&&P[ofdest]?ofdest:pid;
 const lv=lvFor(grp,pid),mode=OF_MODES[ofm]?ofm:"normal";
 const intg=intOf(grp),wear=wearOf(R,n,mode);
 const sal=saldoOf(grp);
 if((custo>=10000||custo>sal*.25)&&!C.sure((isQueue?"ofq":"of")+R.n+n+help+mode+custo)){
  C.say("Gastar "+C.N(custo)+" de sucata ("+Math.round(custo/Math.max(1,sal)*100)+"% do saldo)? Toque de novo para confirmar.",5000);
  return;
 }
 const matUsed=mi.sel?{id:mi.sel.id,n:mi.sel.n,q:mi.qty,disc:mi.disc}:null;
 const takeOrderId=ofOrderId;
 const job={
  id:C.uid(),n:R.n,qty,lotes:n,by:pid,help:help||null,dest,
  mode,lv,intg,t0:Date.now(),dur:durOf(R,n,!!help,lv,mode,pid,grp),custo
 };
 const ok=await C.txG(o=>{
  const now_=Date.now();
  if(saldoOf(o)<custo)return "Sucata insuficiente: precisa de "+C.N(custo)+" e o grupo tem "+C.N(saldoOf(o))+".";
  const matTxt=matUsed?` · material: ${matUsed.q}× ${matUsed.n} (−${C.N(matUsed.disc)})`:"";
  if(isQueue){
   const curQ=queueOf(o);
   if(curQ.length>=OF_MAX_QUEUE)return `A fila de espera (${OF_MAX_QUEUE}/${OF_MAX_QUEUE}) está cheia.`;
   const next={
    ...o,
    ofQueue:null,
    ofQueues:[...curQ,job],
    ofOrders:takeOrderId?ordersOf(o).filter(x=>x.id!=takeOrderId):ordersOf(o),
    log:[...(o.log||[]).filter(x=>x.id!=job.id),{
     id:job.id,
     t:`Fila da Oficina (${OF_MODES[mode].l}): ${qty}× ${R.n} (${P[pid]}${help?" e "+P[help]:""})${matTxt}`,
     v:-custo
    }]
   };
   return promoteQueue(next,now_);
  }
  const bz=busyIds(o,now_);
  if(bz.includes(pid))return P[pid]+" já está trabalhando numa bancada.";
  if(help&&bz.includes(help))return P[help]+" já está ocupado numa bancada.";
  if(freeBanc(o,now_)<(help?2:1))return "Sem bancada livre. Coloque na fila ou espere uma produção terminar.";
  return{
   ...o,
   ofInt:clamp(intOf(o)-wear,0,100),
   ofOrders:takeOrderId?ordersOf(o).filter(x=>x.id!=takeOrderId):ordersOf(o),
   jobs:[...jobsOf(o).filter(x=>x.id!=job.id),job],
   log:[...(o.log||[]).filter(x=>x.id!=job.id),{
    id:job.id,
    t:`Fabricação (${OF_MODES[mode].l}): ${qty}× ${R.n} (${P[pid]}${help?" e "+P[help]:""})${matTxt}`,
    v:-custo
   }]
  };
 });
 if(ok){
  if(matUsed){
   C.mod(d=>{
    const x=d.items.find(y=>y.id==matUsed.id);if(!x)return;
    const qUse=Math.min(matUsed.q,x.q);
    x.q-=qUse-1;C.drop(d,x);
    C.note(d,`Usou ${qUse}× ${x.n} na Oficina (−${C.N(matUsed.disc)} sucata)`);
   });
  }
  saveLastJob(pid,{n:R.n,lotes:n,help,mode,dest});
  reset();
  C.say(isQueue?"Lote adicionado à fila! Inicia sozinho quando a bancada liberar.":"Produção iniciada. Pronta em "+fmtDur(job.dur)+".",5000);
 }
}

async function onClick(e){
 const b=e.target.closest&&e.target.closest("[data-of]");
 if(!b||!C)return;
 e.stopPropagation();
 const act=document.activeElement;if(act&&/INPUT|SELECT|TEXTAREA/.test(act.tagName))act.blur();
 const a=b.dataset.of,id=b.dataset.id;
 const pid=C.who(),master=C.master(),grp=C.grp();

 if(a=="q"){ofn=clamp(ofn+(+id||0),1,20);C.draw();return}
 if(a=="qmax"){ofn=clamp(+id||1,1,20);C.draw();return}
 if(a=="t"){oftier=+id||0;C.draw();return}
 if(a=="fav"){toggleFav(pid,id);C.draw();return}
 if(a=="prep"){ofn=1;ofp=id;ofh="";ofm="normal";ofdest=pid||"";ofMat=null;ofOrderId=null;C.draw();document.getElementById("of-panel")?.scrollIntoView({behavior:"smooth",block:"nearest"});return}
 if(a=="x"){reset();C.draw();return}
 if(a=="help"){ofh=id;C.draw();return}
 if(a=="mode"){ofm=OF_MODES[id]?id:"normal";C.draw();return}
 if(a=="dest"){ofdest=P[id]?id:pid;C.draw();return}
 if(a=="mat"){ofMat=id?{id,q:1}:null;C.draw();return}
 if(a=="matq"){if(ofMat){ofMat.q=Math.max(1,(ofMat.q||1)+(+id||0));C.draw()}return}
 if(a=="sub"){ofSub=id=="armas"?"armas":"muni";C.draw();return}
 if(a=="bn"){if(!master)return;C.txG(o=>promoteQueue({...o,bancadas:clamp(bancOf(o)+(+id||0),1,8)}));return}
 if(a=="bnset"){if(!master)return;C.txG(o=>promoteQueue({...o,bancadas:clamp(+id||2,1,8)}));C.say("Bancadas definidas para "+clamp(+id||2,1,8)+".",2500);return}
 if(a=="lvset"){if(!master)return;const nl=clamp(+id||1,1,3);C.txG(o=>({...o,ofLv:nl}));C.say("Oficina de todos definida para Nv. "+nl+".",2500);return}
 if(a=="ulv"){
  if(!master||!pid)return;
  const nl=clamp(+id||0,0,3);
  C.txG(o=>{
   const m={...(o.ofUserLv||{})};
   if(nl===0)delete m[pid];else m[pid]=nl;
   return{...o,ofUserLv:m};
  });
  C.say(nl?`Bancada individual de ${P[pid]} definida para Nv. ${nl}.`:`${P[pid]} voltou a usar o nível geral da Oficina.`,3000);
  return;
 }
 if(a=="mexp"){
  if(!master||!pid)return;
  const[nm,dv]=String(id||"").split("|"),delta=+dv||0;
  C.mod(d=>{
   d.ofExp={...(d.ofExp||{})};
   d.ofExp[nm]=Math.max(0,(d.ofExp[nm]||0)+delta);
   C.note(d,`Maestria em ${nm}: ${d.ofExp[nm]} prod.`);
  });
  return;
 }
 if(a=="wmod"){
  const[wid,mid]=String(id||"").split("|");
  const m=WPN_MODS.find(x=>x.id==mid);if(!m)return;
  const cur=C.plain()[pid],w=cur?.items.find(x=>x.id==wid);if(!w)return;
  const curMods=Array.isArray(w.mods)?w.mods:[],lim=w.c=="unica"?1:2;
  if(curMods.includes(mid)||curMods.length>=lim)return;
  if(!master&&!C.canPay(pid)){C.say("Você não pode mexer na sucata do grupo.");return}
  const disc=CARGOS[cargoOf(pid)].d||0;
  const custo=master?0:Math.ceil(m.custo*(1-disc/100));
  if(custo>0&&!C.sure("wmod"+wid+mid)){C.say(`Instalar ${m.l} em ${w.n} por ${C.N(custo)} sucata? Toque de novo.`,4500);return}
  if(custo>0){
   const ok=await C.txG(o=>{
    if(saldoOf(o)<custo)return "Sucata insuficiente: precisa de "+C.N(custo)+".";
    return{...o,log:[...(o.log||[]),{id:C.uid(),t:`Melhoria de arma: ${m.l} em ${w.n} (${P[pid]})`,v:-custo}]};
   });
   if(!ok)return;
  }
  C.mod(d=>{
   const it=d.items.find(x=>x.id==wid);if(!it)return;
   it.mods=[...(Array.isArray(it.mods)?it.mods:[]),mid];
   if(m.slotDelta)it.s=Math.max(1,C.r2(it.s+m.slotDelta));
   const tag=`[${m.l}: ${m.eff}]`;
   it.desc=it.desc?(it.desc+" · "+tag):tag;
   C.note(d,`Instalou ${m.l} em ${it.n}`);
  },()=>{
   C.logDiary&&C.logDiary("prod",`${P[pid]} instalou ${m.l} em ${w.n}.`);
   C.say(`${m.l} instalada em ${w.n}!`,3500);
  });
  return;
 }
 if(a=="wrem"){
  const[wid,mid]=String(id||"").split("|");
  const m=WPN_MODS.find(x=>x.id==mid);if(!m)return;
  if(!C.sure("wrem"+wid+mid)){C.say(`Remover ${m.l} desta arma? Toque de novo.`,4000);return}
  C.mod(d=>{
   const it=d.items.find(x=>x.id==wid);if(!it||!Array.isArray(it.mods))return;
   if(!it.mods.includes(mid))return;
   it.mods=it.mods.filter(x=>x!=mid);
   if(m.slotDelta)it.s=Math.max(1,C.r2(it.s-m.slotDelta));
   const tag=`[${m.l}: ${m.eff}]`;
   if(it.desc)it.desc=it.desc.replace(" · "+tag,"").replace(tag+" · ","").replace(tag,"").trim();
   C.note(d,`Removeu ${m.l} de ${it.n}`);
  });
  return;
 }
 if(a=="lv"){if(!master)return;C.txG(o=>({...o,ofLv:clamp(lvOf(o)+(+id||0),1,3)}));return}
 if(a=="int"){if(!master)return;const d=+id||0;C.txG(o=>({...o,ofInt:d>=100?100:clamp(intOf(o)+d,0,100)}));return}

 /* --- salvar regras de qualidade (#13) --- */
 if(a=="rsave"){
  if(!master)return;
  const cal=rForm.cal.trim()||DEF_RULES.cal,imp=rForm.imp.trim()||DEF_RULES.imp;
  rForm.dirty=false;
  await C.txG(o=>({...o,ammoRules:{cal,imp}}));
  C.say("Regras de [Calibrada] e [Improvisada] salvas!",3000);return;
 }

 /* --- repetir último lote --- */
 if(a=="repeat"){
  const cfg=getLastJob(pid);if(!cfg)return;
  const R=AMMO.find(x=>x.n==cfg.n);if(!R)return;
  const Cg=CARGOS[cargoOf(pid)];
  if(!bpUnlocked(R,grp)||(!master&&R.tier>Cg.t)){C.say("Este calibre não está disponível agora.");return}
  ofn=clamp(cfg.lotes||1,1,20);
  ofp=R.n;ofh=cfg.help&&cfg.help!=pid&&P[cfg.help]?cfg.help:"";
  ofm=OF_MODES[cfg.mode]?cfg.mode:"normal";
  ofdest=cfg.dest&&P[cfg.dest]?cfg.dest:pid;
  ofMat=null;ofOrderId=null;
  C.draw();
  document.getElementById("of-panel")?.scrollIntoView({behavior:"smooth",block:"nearest"});
  return;
 }

 /* --- projetos raros (mestre) --- */
 if(a=="bptog"){
  if(!master)return;
  const ok=await C.txG(o=>{
   const cur=bpsOf(o),has=cur.includes(id);
   return{...o,ofBlueprints:has?cur.filter(x=>x!=id):[...cur,id]};
  });
  if(ok)C.say((bpsOf(C.grp()).includes(id)?"Projeto desbloqueado: ":"Projeto trancado: ")+id+".",3000);
  return;
 }
 if(a=="bpall"){
  if(!master)return;
  const all3=id=="1"?AMMO.filter(r=>r.tier==3).map(r=>r.n):[];
  await C.txG(o=>({...o,ofBlueprints:all3}));
  C.say(all3.length?"Todos os projetos Especiais liberados!":"Projetos Especiais trancados novamente.",3000);
  return;
 }

 /* --- especialização de bancada --- */
 if(a=="spec"){
  const[slotStr,specKey]=String(id||"").split("|"),slot=+slotStr;
  if(!OF_SPECS[specKey]||(slot!=2&&slot!=3))return;
  const pay=master||C.canPay(pid);
  if(!pay){C.say("Você não tem permissão para configurar a Oficina.");return}
  const ok=await C.txG(o=>{
   if(lvOf(o)<slot)return `A Oficina precisa estar no Nv. ${slot}.`;
   const curKey=slot==2?"ofSpec2":"ofSpec3",otherKey=slot==2?"ofSpec3":"ofSpec2";
   if(!master&&o[curKey])return "Esta especialização já foi escolhida (só o mestre pode trocar).";
   if(o[otherKey]==specKey)return "Escolha um módulo diferente do outro nível.";
   return{...o,[curKey]:specKey};
  });
  if(ok)C.say(`Módulo ativado: ${OF_SPECS[specKey].l}!`,3500);
  return;
 }

 /* --- fila multi-vaga (#6) --- */
 if(a=="qstart"){
  const ok=await C.txG(o=>{
   const qList=queueOf(o),idx=qList.findIndex(x=>x.id==id);
   if(idx<0)return "Item não está mais na fila.";
   const q=qList[idx],now_=Date.now(),bz=busyIds(o,now_),need=q.help?2:1;
   if(freeBanc(o,now_)<need||bz.includes(q.by)||(q.help&&bz.includes(q.help)))return "Ainda não há bancada ou trabalhador livre.";
   const lv=lvOf(o),intg=intOf(o),R=AMMO.find(x=>x.n==q.n),wear=R?wearOf(R,q.lotes||1,q.mode||"normal"):5;
   const active={...q,lv,intg,t0:now_};
   const nextQ=qList.filter(x=>x.id!=id);
   return{...o,ofQueue:null,ofQueues:nextQ,ofInt:clamp(intg-wear,0,100),jobs:[...jobsOf(o).filter(x=>x.id!=active.id),active]};
  });
  if(ok)C.say("Produção da fila iniciada!",3500);
  return;
 }
 if(a=="qup"){
  if(!master)return;
  C.txG(o=>{
   const qList=[...queueOf(o)],idx=qList.findIndex(x=>x.id==id);
   if(idx<=0)return o;
   [qList[idx-1],qList[idx]]=[qList[idx],qList[idx-1]];
   return{...o,ofQueue:null,ofQueues:qList};
  });return;
 }
 if(a=="qcancel"){
  const q=queueOf(grp).find(x=>x.id==id);if(!q)return;
  if(!master&&q.by!=pid)return;
  if(!C.sure("qcancel"+id))return;
  await C.txG(o=>{
   const curQ=queueOf(o),qq=curQ.find(x=>x.id==id);
   if(!qq)return "Item não está mais na fila.";
   return{
    ...o,ofQueue:null,ofQueues:curQ.filter(x=>x.id!=id),
    log:[...(o.log||[]).filter(x=>x.id!="rfq"+qq.id),{id:"rfq"+qq.id,t:"Fila cancelada: reembolso de "+qq.qty+"× "+qq.n,v:qq.custo}]
   };
  });
  C.say("Item removido da fila e sucata reembolsada.",3000);
  return;
 }

 /* --- quadro de encomendas --- */
 if(a=="order"){await quickOrder(id,clamp(ofn,1,20));return}
 if(a=="takeord"){
  const ord=ordersOf(grp).find(x=>x.id==id);if(!ord)return;
  const R=AMMO.find(x=>x.n==ord.n);if(!R)return;
  const Cg=CARGOS[cargoOf(pid)];
  if(!bpUnlocked(R,grp)){C.say("Projeto ainda trancado.");return}
  if(!master&&R.tier>Cg.t){C.say("Seu cargo não pode fabricar este nível.");return}
  ofn=clamp(ord.lotes||1,1,20);
  ofp=ord.n;ofh="";ofm="normal";ofdest=ord.by;ofMat=null;ofOrderId=ord.id;
  C.draw();
  document.getElementById("of-panel")?.scrollIntoView({behavior:"smooth",block:"start"});
  return;
 }
 if(a=="delord"){
  const ord=ordersOf(grp).find(x=>x.id==id);if(!ord)return;
  if(!master&&ord.by!=pid)return;
  C.txG(o=>({...o,ofOrders:ordersOf(o).filter(x=>x.id!=id)}));
  if(ofOrderId==id)ofOrderId=null;
  return;
 }

 /* --- manutenção das bancadas --- */
 if(a=="rep"){
  if(!master&&!C.canPay(pid)){C.say("Você não pode mexer na sucata do grupo.");return}
  const curI=intOf(grp);if(curI>=100)return;
  const ok=await C.txG(o=>{
   const ci=intOf(o);if(ci>=100)return "As bancadas já estão em 100%.";
   const c2=repCostOf(ci,pid);
   if(saldoOf(o)<c2)return "Sucata insuficiente: precisa de "+C.N(c2)+".";
   return{...o,ofInt:100,log:[...(o.log||[]),{id:C.uid(),t:`Manutenção da Oficina (${P[pid]})`,v:-c2}]};
  });
  if(ok){C.popNum("Bancadas 100%","pos",b);C.say("Manutenção concluída! Bancadas em 100%.",3500)}
  return;
 }
 if(a=="repit"){
  const cur=C.plain()[pid],it0=cur?.items.find(x=>x.id==id);
  if(!it0||!(it0.c=="comp"||it0.c=="ferr"))return;
  if(intOf(grp)>=100){C.say("As bancadas já estão em 100%.");return}
  if(!C.sure("repit"+id)){C.say(`Consumir 1× ${it0.n} da mochila para reparar +50% das bancadas? Toque de novo.`,4500);return}
  const ok=await C.txG(o=>{
   const ci=intOf(o);if(ci>=100)return "As bancadas já estão em 100%.";
   return{...o,ofInt:clamp(ci+50,0,100)};
  });
  if(ok){
   C.mod(d=>{const x=d.items.find(y=>y.id==id);if(!x)return;C.drop(d,x);C.note(d,"Usou 1× "+x.n+" na manutenção da Oficina")});
   C.popNum("+50% bancada","pos",b);
   C.say(`Usou 1× ${it0.n} → bancadas reparadas!`,3500);
  }
  return;
 }

 /* --- upgrade de nível da Oficina (700k / 1.2M) --- */
 if(a=="up"){
  if(!master&&!C.canPay(pid)){C.say("Você não pode mexer na sucata do grupo.");return}
  const nextN=lvOf(grp)+1,next=OF_LVS[nextN];
  if(!next)return;
  if(!C.sure("ofup"+nextN)){C.say(`Melhorar Oficina para ${next.l} por ${C.N(next.custo)} sucata? Toque de novo.`,5000);return}
  const ok=await C.txG(o=>{
   if(lvOf(o)>=nextN)return "A oficina já está nesse nível.";
   if(saldoOf(o)<next.custo)return "Sucata insuficiente: precisa de "+C.N(next.custo)+".";
   const lid=C.uid();
   return{...o,ofLv:nextN,ofInt:100,log:[...(o.log||[]),{id:lid,t:`Oficina melhorada: Nv. ${nextN} (${next.l})`,v:-next.custo}]};
  });
  if(ok){
   C.logDiary&&C.logDiary("prod",`Oficina melhorada para Nv. ${nextN} (${next.l}) por ${C.N(next.custo)} sucata.`);
   C.say(`Oficina melhorada para ${next.l}! Escolha sua especialização.`,4500);
  }
  return;
 }

 if(a=="go"){await startOrQueue(false);return}
 if(a=="queue"){await startOrQueue(true);return}

 /* --- teste de qualidade (jogador dono OU mestre #4) --- */
 if(a=="end"){
  const j=jobsOf(grp).find(x=>x.id==id);
  if(!j||j.res||endBusy)return;
  if(!master&&j.by!=pid)return;
  if(Date.now()<j.t0+j.dur){C.say("Ainda está produzindo.");return}
  endBusy=true;
  const d20=()=>1+Math.floor(Math.random()*20);
  const ids=wk(j),dice=ids.map(()=>d20()),mods=ids.map(k=>C.atrOf(k)[3]);
  const techHelp=!!(j.help&&isTech(j.help));
  const modeObj=OF_MODES[j.mode]||OF_MODES.normal;
  const sm=specMods(grp);
  const dtInfo=dtOf(ids,j.lv||lvOf(grp),j.mode||"normal",typeof j.intg==="number"?j.intg:intOf(grp),j.n,grp);
  const ev=evalRoll(dice,mods,dtInfo.dt,techHelp);
  let pct=ev.pct,lost=0,improv=0,bonus=0,good=j.qty,cal=false;

  if(ev.nat1){pct=100;lost=j.qty;good=0}
  else if(ev.nat20){
   bonus=Math.max(1,Math.round(j.qty*(modeObj.crit+sm.crit)));
   good=j.qty+bonus;cal=true;
  }else if(pct>0){
   const rawLost=Math.round(j.qty*pct/100);
   good=j.qty-rawLost;
   improv=Math.floor(rawLost/2);
   lost=rawLost-improv;
  }

  const tags=[dtInfo.tired?"sono":"",dtInfo.cPen?"condições +"+dtInfo.cPen:"",dtInfo.wPen?"desgaste":"",dtInfo.mast.lv?dtInfo.mast.l:"",techHelp?"dupla técnica":""].filter(Boolean).join(", ");
  const resumo=cal?`CRÍTICO! ${good}× [Calibrada] (+${bonus})`
   :pct?`${good} boas`+(improv?`, ${improv} [Improvisada]`:"")+(lost?`, ${lost} quebraram`:"")
   :"nada quebrou";
  const x=ids.map((k,i)=>P[k]+": d20 "+dice[i]+(mods[i]<0?" - ":" + ")+Math.abs(mods[i])+" = "+(dice[i]+mods[i])).join(" · ")
   +` · DT ${dtInfo.dt}${tags?" ("+tags+")":""} · ${resumo}`;
  const rollOwner=j.by||pid;
  const rollEv={who:rollOwner,k:"Qualidade: "+j.n,x,r:ev.r,a:dice,v:dice[ev.wi],s:20,t:Date.now()};

  const ok=await C.txG(o=>{
   const jj=jobsOf(o).find(y=>y.id==j.id);
   if(!jj)return "Esta produção não existe mais.";
   if(jj.res)return "O teste desta produção já foi feito.";
   return promoteQueue({...o,jobs:jobsOf(o).map(y=>y.id==j.id?{...y,res:{good,improv,cal,lost,bonus,pct}}:y)});
  });
  endBusy=false;
  if(!ok)return;
  const autoCollect=j.by==pid;
  C.pushRoll(rollOwner,rollEv,P[rollOwner],()=>{C.draw();if(autoCollect)collectJob(j.id)});
  return;
 }

 if(a=="col"){collectJob(id,false);return}
 if(a=="mcol"){if(!master)return;collectJob(id,true);return}
 if(a=="free"){
  if(!master||!C.sure("offree"+id))return;
  await C.txG(o=>promoteQueue({...o,jobs:jobsOf(o).filter(x=>x.id!=id)}));
  C.say("Lote removido/liberado da Oficina.",3000);return;
 }
 if(a=="now"){if(!master)return;C.txG(o=>promoteQueue({...o,jobs:jobsOf(o).map(x=>x.id==id?{...x,t0:Date.now()-x.dur-1000}:x)}));return}
 if(a=="cancel"){
  if(!master||!C.sure("ofc"+id))return;
  C.txG(o=>{
   const jj=jobsOf(o).find(x=>x.id==id);
   if(!jj)return "Esta produção não existe mais.";
   const next={
    ...o,
    jobs:jobsOf(o).filter(x=>x.id!=id),
    log:[...(o.log||[]).filter(x=>x.id!="rf"+id),{id:"rf"+id,t:"Fabricação cancelada: reembolso de "+jj.qty+"× "+jj.n,v:jj.custo}]
   };
   return promoteQueue(next);
  });
  return;
 }

 if(a=="rec1"||a=="rec5"){
  const cur=C.plain()[pid],i0=cur?.items.find(x=>x.id==id);
  if(!i0||!i0.v)return;
  const qtd=a=="rec5"?Math.min(5,i0.q):1;
  const gain=Math.max(1,Math.floor(i0.v*qtd*recycleRate(pid)));
  C.mod(d=>{
   const it=d.items.find(x=>x.id==id);
   if(!it)return;
   const n=Math.min(qtd,it.q);
   it.q-=n-1;
   C.drop(d,it);
   C.note(d,`Reciclou ${n}× ${it.n} (+${C.N(gain)} sucata)`);
  },()=>{
   const entry={id:C.uid(),t:`Reciclagem: ${qtd}× ${i0.n} (${P[pid]})`,v:gain};
   C.saveG(o=>({...o,log:[...(o.log||[]),entry]}));
   C.popNum("+"+C.N(gain)+" sucata","gold",b);
   C.say(`Reciclou ${qtd}× ${i0.n} → +${C.N(gain)} sucata.`,3000);
  });
 }
}

/* ---------- relógio global das bancadas + promoção automática da fila quando tempo acaba (#5, #11) ---------- */
function startClock(){
 clearInterval(ti);
 ti=setInterval(()=>{
  if(document.hidden||!C)return;
  let re=false,dingMe=false;
  const now=Date.now(),grp=C.grp(),J=jobsOf(grp),me=C.me(),master=C.master();
  const liveIds=new Set();
  for(const j of J){
   liveIds.add(j.id);
   if(!j.res&&now>=j.t0+j.dur){
    if(!readySeen.has(j.id)){
     readySeen.add(j.id);
     if(clockBooted){
      re=true;
      if(!master&&me&&j.by==me)dingMe=true;
     }
    }
   }
  }
  for(const k of [...readySeen])if(!liveIds.has(k))readySeen.delete(k);
  if(me||master)clockBooted=true;

  /* se existe fila e já há bancada livre agora que o tempo acabou, promove automaticamente! */
  const qList=queueOf(grp);
  if((me||master)&&qList.length&&!autoPromBusy){
   const bz=busyIds(grp,now);
   const nextCan=qList.find(q=>freeBanc(grp,now)>=(q.help?2:1)&&!bz.includes(q.by)&&!(q.help&&bz.includes(q.help)));
   if(nextCan&&(master||nextCan.by==me)){
    autoPromBusy=true;
    C.txG(o=>promoteQueue(o,Date.now())).finally(()=>{setTimeout(()=>{autoPromBusy=false},3000)});
   }
  }

  document.querySelectorAll("[data-of-end]").forEach(el=>{
   const end=+el.dataset.ofEnd,t0=+el.dataset.ofT0,left=end-now;
   if(el.dataset.ofK=="txt")el.textContent="faltam "+fmtDur(left);
   else el.style.width=clamp((now-t0)/(end-t0)*100,0,100)+"%";
   if(left<=0)re=true;
  });
  if(dingMe){C.ding&&C.ding();navigator.vibrate?.([40,30,40])}
  if(re)C.draw();
 },1000);
}

function init(ctx){C=ctx;startClock()}
document.addEventListener("click",onClick,true);

return{init,view,readyMine,readyCount,cargoOf,reset,ammoRules,quickOrder};
})();
