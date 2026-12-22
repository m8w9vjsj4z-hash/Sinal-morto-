/* Sinal Morto (v34) — Oficina de munição avançada (SMOF).
   - Maestria por calibre (progressão lenta/difícil, mais lenta para cargos não técnicos)
   - Projetos raros desbloqueáveis na exploração (Especiais / Nv. 3)
   - Qualidade na ficha ([Calibrada] no 20 natural, [Improvisada] salva de falhas parciais)
   - Painel de estoque de munição do grupo (com alerta de calibre baixo)
   - Especializações de bancada (1 escolha no Nv. 2 + 2ª no Nv. 3)
   - Atalho Repetir último lote + Fila de espera (1 trabalho engatilhado com início automático)
   - Níveis, ritmos, dupla técnica, desgaste/manutenção, materiais, pedidos, busca, reciclagem e histórico */
var SMOF=(()=>{
const {AMMO,CARGOS,TIER,P,T}=SMCAT;

const OF_DT=23,OF_BANCADAS=2,OF_SOLO=2,OF_SEG=1.3;

const OF_LVS={
 1:{l:"Improvisada",dt:0, vel:1.00,custo:0,    desc:"Bancada básica de campanha."},
 2:{l:"Equipada",   dt:-2,vel:0.85,custo:8000, desc:"DT −2 na qualidade · 15% mais rápida · 1 especialização."},
 3:{l:"Industrial", dt:-4,vel:0.70,custo:22000,desc:"DT −4 na qualidade · 30% mais rápida · 2 especializações."}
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

let C=null;
let ofn=1,oftier=0,ofp=null,ofh="",ofm="normal",ofdest="",ofSearch="";
let ofMat=null,ofOrderId=null,lastPid=null;
let endBusy=false,ti=null,clockBooted=false;
const colBusy=new Set(),readySeen=new Set();

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const tmpl=n=>T.find(x=>x[0]==n);
const jobsOf=o=>o.jobs||[];
const ordersOf=o=>o.ofOrders||[];
const bpsOf=o=>Array.isArray(o.ofBlueprints)?o.ofBlueprints:[];
const wk=j=>[j.by,j.help].filter(Boolean);
const busyIds=o=>jobsOf(o).flatMap(wk);
const bancOf=o=>o.bancadas??OF_BANCADAS;
const freeBanc=o=>bancOf(o)-busyIds(o).length;
const lvOf=o=>clamp(o.ofLv||1,1,3);
const intOf=o=>typeof o.ofInt==="number"?clamp(Math.round(o.ofInt),0,100):100;
const saldoOf=o=>(o.base||0)+(o.log||[]).reduce((a,x)=>a+x.v,0);
const cargoOf=id=>{const g=C?C.grp():{};const c=(g.cargos||{})[id];return CARGOS[c]?c:"membro"};
const isTech=id=>{const c=cargoOf(id);return c=="armeiro"||c=="engenheiro"};
const isLogi=id=>{const c=cargoOf(id);return c=="armeiro"||c=="engenheiro"||c=="intendente"||c=="lider"};
const segBala=R=>Math.ceil(R.cost/R.lote*OF_SEG);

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

/* ---------- maestria por calibre (lenta e difícil: muito tempo como Novato) ----------
   Cargos técnicos (Armeiro/Engenheiro): Experiente = 15 produções, Especialista = 40 produções.
   Outros cargos: Experiente = 30 produções, Especialista = 75 produções. */
function masteryThresholds(pid){
 return isTech(pid)?[15,40]:[30,75];
}
function masteryOf(pid,ammoName,dOverride){
 const d=dOverride||(C&&pid?C.plain()[pid]:null);
 const pts=Math.max(0,Math.floor(d?.ofExp?.[ammoName]||0));
 const [tExp,tEsp]=masteryThresholds(pid);
 if(pts>=tEsp)return{lv:2,l:"Especialista",pts,next:null,dt:-2,vel:0.90,cls:"ok"};
 if(pts>=tExp)return{lv:1,l:"Experiente",pts,next:tEsp,dt:-1,vel:1.00,cls:"gold"};
 return{lv:0,l:"Novato",pts,next:tExp,dt:0,vel:1.00,cls:"dim"};
}

/* ---------- custos, tempos, desgaste e DT ---------- */
function costOf(R,id,n,o){
 const sm=specMods(o);
 return Math.ceil(R.cost*n*(1-CARGOS[cargoOf(id)].d/100)*sm.cost);
}
const wearOf=(R,n,modeKey)=>{
 const M=OF_MODES[modeKey]||OF_MODES.normal;
 return clamp(4+R.tier*2+Math.min(6,Math.floor((n-1)*1.5))+M.wear,3,25);
};
const wearDtOf=intg=>intg<20?4:intg<40?2:0;
const repCostOf=(intg,pid)=>Math.max(50,Math.ceil((100-intg)*(isTech(pid)?15:25)));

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
 return{
  dt:Math.max(5,OF_DT+L.dt+M.dt+sm.dt+mast.dt+wPen+(tired?2:0)+cPen),
  tired,wPen,cPen,condList,mast,specDt:sm.dt
 };
}

/* ---------- repetir último lote (por sobrevivente) ---------- */
const lastKey=pid=>"smof-last:"+pid;
function getLastJob(pid){
 if(!pid)return null;
 try{const v=JSON.parse(localStorage.getItem(lastKey(pid))||"null");return v&&v.n?v:null}catch(_){return null}
}
function saveLastJob(pid,cfg){
 if(!pid)return;
 try{localStorage.setItem(lastKey(pid),JSON.stringify(cfg))}catch(_){}
}

/* ---------- promoção automática da fila de espera (1 trabalho) ---------- */
function promoteQueue(o){
 const q=o.ofQueue;
 if(!q)return o;
 const bz=busyIds(o),need=q.help?2:1;
 if(freeBanc(o)<need)return o;
 if(bz.includes(q.by)||(q.help&&bz.includes(q.help)))return o;
 const lv=lvOf(o),intg=intOf(o);
 const R=AMMO.find(x=>x.n==q.n);
 const wear=R?wearOf(R,q.lotes||1,q.mode||"normal"):5;
 const active={...q,lv,intg,t0:Date.now()};
 return{
  ...o,
  ofQueue:null,
  ofInt:clamp(intg-wear,0,100),
  jobs:[...jobsOf(o).filter(x=>x.id!=active.id),active]
 };
}

/* ---------- avaliação exata de resultado (usada tanto no teste quanto na prévia %) ---------- */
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

function readyMine(){
 if(!C||!C.me())return false;
 const me=C.me();
 return jobsOf(C.grp()).some(j=>j.by==me&&(j.res||Date.now()>=j.t0+j.dur));
}

function recycleRate(pid){return isTech(pid)?0.85:0.70}

/* ---------- desconto opcional com materiais da mochila (comp e vazio) ---------- */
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

/* ---------- recolher lote concluído (com Calibrada / Improvisada, Maestria e promoção da fila) ---------- */
function collectJob(jid){
 const grp=C.grp(),j=jobsOf(grp).find(x=>x.id==jid),pid=C.who();
 if(!j||!j.res||j.by!=pid||colBusy.has(jid))return;
 const m=tmpl(j.n),good=j.res.good||0,improv=j.res.improv||0,cal=!!j.res.cal;
 if(!m)return;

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
 const goodIt=cal?{...baseIt,qual:"cal",desc:"[Calibrada] Munição de alta precisão · bônus combinado na mesa."}:baseIt;
 const impIt={...baseIt,qual:"imp",desc:"[Improvisada] Munição instável · risco de falha ou mais barulho no combate."};
 const dest=j.dest&&P[j.dest]?j.dest:pid;

 const grantMastery=(d)=>{
  d.ofExp={...(d.ofExp||{})};
  const before=masteryOf(pid,j.n,d).lv;
  d.ofExp[j.n]=(d.ofExp[j.n]||0)+1;
  const after=masteryOf(pid,j.n,d);
  return after.lv>before?after.l:"";
 };

 if(dest!==pid){
  colBusy.add(jid);
  let ok=false;
  C.enq(async()=>{
   if(good>0)await C.db().doc("entregas/"+C.uid()).set({from:pid,to:dest,qty:good,item:goodIt});
   if(improv>0)await C.db().doc("entregas/"+C.uid()).set({from:pid,to:dest,qty:improv,item:impIt});
   ok=true;
  }).then(()=>{
   if(!ok){C.say("Falha ao enviar o lote. Tente novamente.",5000);return}
   let upLab="";
   C.mod(d=>{
    if((d.col||[]).includes(jid))return;
    d.col=[...(d.col||[]),jid].slice(-30);
    upLab=grantMastery(d);
    C.note(d,`Fabricou p/ ${P[dest]}: ${good?good+"× "+(cal?"[Calibrada] ":""):""}${improv?(good?"+ ":"")+improv+"× [Improvisada] ":""}${j.n}`);
   });
   return finishJob().then(()=>{
    const parts=[];
    if(good)parts.push(`${C.N(good)}× ${cal?"[Calibrada] ":""}${j.n}`);
    if(improv)parts.push(`${C.N(improv)}× [Improvisada] ${j.n}`);
    C.say(`Enviado para ${P[dest]}: ${parts.join(" + ")}!${upLab?" ★ Subiu para "+upLab+"!":""}`,4800);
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
  upLab=grantMastery(d);
  const parts=[];
  if(good)parts.push(`${good}× ${cal?"[Calibrada] ":""}${j.n}`);
  if(improv)parts.push(`${improv}× [Improvisada]`);
  const extra=j.res.bonus?` (+${j.res.bonus} crít.)`:j.res.lost?` (${j.res.lost} quebraram)`:"";
  C.note(d,"Fabricou "+parts.join(" + ")+extra);
 },()=>{
  finishJob().finally(()=>colBusy.delete(jid));
  const parts=[];
  if(good)parts.push(`${C.N(good)}× ${cal?"[Calibrada] ":""}${j.n}`);
  if(improv)parts.push(`${C.N(improv)}× [Improvisada]`);
  C.say(`Recolheu ${parts.join(" + ")}.${upLab?" ★ Subiu para "+upLab+" neste calibre!":""}`,4500);
 });
}

/* ---------- painel de estoque de munição do grupo ---------- */
function stockCard(pid){
 const grp=C.grp(),pl=C.plain(),master=C.master(),canDetail=master||isLogi(pid);
 const stockSrc={...(grp.ammoStock||{})};
 /* sobrepõe dados locais mais recentes das fichas abertas */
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
  const canPick=master||(pay&&!cur);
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

/* ---------- fila de espera (1 trabalho engatilhado) ---------- */
function queueCard(pid){
 const grp=C.grp(),q=grp.ofQueue;
 if(!q)return "";
 const master=C.master(),canAct=master||q.by==pid;
 const names=wk(q).map(k=>P[k]).join(" e ");
 const destTxt=q.dest&&q.dest!=q.by&&P[q.dest]?` · para ${P[q.dest]}`:"";
 const bz=busyIds(grp),canStartNow=freeBanc(grp)>=(q.help?2:1)&&!bz.includes(q.by)&&!(q.help&&bz.includes(q.help));
 return `<div class="card of-q-card"><div class="lab">Fila de espera (1/1)</div>
  <div class="it">${C.ic({n:q.n,c:"muni"})}<div class="g">
   <b>${C.N(q.qty)}× ${C.E(q.n)}</b> <span class="tag">${C.E((OF_MODES[q.mode]||OF_MODES.normal).l)}</span><br>
   <span class="dim">${C.E(names)}${C.E(destTxt)} · ${fmtDur(q.dur)}</span><br>
   <span class="dim">${canStartNow?"Bancada livre! Pronto para iniciar.":"Inicia sozinho assim que uma bancada liberar."}</span>
  </div><div class="col">
   ${canAct&&canStartNow?`<button class="p" data-of="qstart">Iniciar agora</button>`:""}
   ${canAct?`<button data-of="qcancel">Cancelar</button>`:""}
  </div></div>
 </div>`;
}

/* ---------- lista de calibres (re-renderizável na busca sem perder foco) ---------- */
function listHtml(pid,n,sal,lv){
 const grp=C.grp(),master=C.master(),Cg=CARGOS[cargoOf(pid)];
 const nq=SMICON.norm(ofSearch);
 const list=AMMO.filter(r=>(!oftier||r.tier==oftier)&&(!nq||SMICON.norm(r.n).includes(nq)||SMICON.norm(TIER[r.tier]).includes(nq)));
 if(!list.length)return `<p class="dim">Nenhuma munição encontrada para "${C.E(ofSearch)}".</p>`;
 return list.map(r=>{
  const qty=r.lote*n,cost=costOf(r,pid,n,grp),full=r.cost*n;
  const unlocked=bpUnlocked(r,grp),roleOk=master||r.tier<=Cg.t,ok=unlocked&&roleOk;
  const sl=C.r2((tmpl(r.n)?.[2]||0)*qty);
  const quem=Object.values(CARGOS).filter(c=>c.t>=r.tier).map(c=>c.l).join(", ");
  const mast=masteryOf(pid,r.n);
  const mastTag=mast.lv>0
   ?`<span class="tag ${mast.cls}">${mast.l}${mast.next?` ${mast.pts}/${mast.next}`:" ★"}</span>`
   :(mast.pts>0?`<span class="tag dim">Novato ${mast.pts}/${mast.next}</span>`:"");
  const bpBtn=master&&r.tier==3?`<button data-of="bptog" data-id="${C.E(r.n)}">${unlocked?"Trancar projeto":"Desbloquear"}</button>`:"";
  return `<div class="it${ok?"":" locked"}">${C.ic({n:r.n,c:"muni"})}<div class="g">
   <b>${C.E(r.n)}</b> <span class="tag">${C.E(TIER[r.tier])}</span>${!unlocked?' <span class="tag red">PROJETO</span>':""}${mastTag}<br>
   <span class="dim">${C.N(qty)} balas · ${C.N(sl)} slots</span><br>
   <span class="tag${cost>sal?" red":""}">${C.N(cost)} sucata</span>
   ${cost<full?`<span class="tag dim"><s>${C.N(full)}</s></span>`:""}
   <span class="tag">${fmtDur(durOf(r,n,true,lv,"normal",pid,grp))} em dupla</span>
   ${!unlocked?`<br><span class="dim">Projeto desconhecido · encontre na exploração para liberar.</span>`:roleOk?"":`<br><span class="dim">Exige: ${C.E(quem)}</span>`}
  </div><div class="col">${ok
   ?`<button class="p" data-of="prep" data-id="${C.E(r.n)}">Preparar</button>`
   :unlocked?`<button data-of="order" data-id="${C.E(r.n)}">Pedir</button>`:`<button disabled>Trancado</button>`}${bpBtn}</div></div>`;
 }).join("");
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

/* ---------- tela principal da Oficina ---------- */
function view(){
 const pid=C.who(),d=pid&&C.plain()[pid];
 if(lastPid&&lastPid!==pid)reset();
 lastPid=pid||null;
 if(!d)return `<div class="card"><p class="dim">Abra uma ficha para usar a Oficina.</p></div>`;

 const grp=C.grp(),master=C.master(),Cg=CARGOS[cargoOf(pid)];
 const n=clamp(ofn,1,20),sal=saldoOf(grp),pay=master||C.canPay(pid);
 const now=Date.now(),J=jobsOf(grp),busy_=busyIds(grp);
 const lv=lvOf(grp),L=OF_LVS[lv],nextLv=OF_LVS[lv+1],sm=specMods(grp);
 const intg=intOf(grp),wPen=wearDtOf(intg),repCost=repCostOf(intg,pid);
 const intCls=intg<20?"red":intg<40?"gold":"ok";
 const intBg=intg<20?"var(--red)":intg<40?"var(--acc)":"var(--ok)";
 const repItems=(d.items||[]).filter(i=>(i.c=="comp"||i.c=="ferr")&&i.q>0);
 const lastCfg=getLastJob(pid);
 const lastR=lastCfg&&AMMO.find(x=>x.n==lastCfg.n);
 const canRepeat=lastR&&bpUnlocked(lastR,grp)&&(master||lastR.tier<=Cg.t);
 const t3Total=AMMO.filter(r=>r.tier==3).length,t3Open=AMMO.filter(r=>r.tier==3&&bpUnlocked(r,grp)).length;

 const jobs=J.map(j=>{
  const end=j.t0+j.dur,left=end-now,mine=j.by==pid;
  const names=wk(j).map(k=>P[k]).join(" e ");
  const destTxt=j.dest&&j.dest!=j.by&&P[j.dest]?` · para ${P[j.dest]}`:"";
  const mLab=(OF_MODES[j.mode]||OF_MODES.normal).l;
  const techTag=j.help&&isTech(j.help)?` <span class="tag ok">DUPLA TÉCNICA</span>`:"";
  let st,btn="";
  if(j.res){
   const parts=[];
   if(j.res.good)parts.push(`${C.N(j.res.good)} ${j.res.cal?"[Calibrada]":"boas"}`);
   if(j.res.improv)parts.push(`${C.N(j.res.improv)} [Improvisada]`);
   if(j.res.bonus)parts.push(`+${j.res.bonus} crít.`);
   else if(j.res.lost)parts.push(`${j.res.lost} quebraram`);
   st=`Teste feito: ${parts.join(" · ")||"tudo quebrou"}.`;
   btn=mine?`<button class="p" data-of="col" data-id="${C.E(j.id)}">${j.dest&&j.dest!=j.by?"Enviar lote":"Recolher"}</button>`:"";
  }else if(left>0){
   st=`Produzindo · <span data-of-end="${end}" data-of-t0="${j.t0}" data-of-k="txt">faltam ${fmtDur(left)}</span>`;
  }else{
   st="Pronta. Falta o teste de qualidade.";
   btn=mine?`<button class="p" data-of="end" data-id="${C.E(j.id)}">Testar qualidade</button>`:"";
  }
  const pg=clamp((now-j.t0)/j.dur*100,0,100);
  return `<div class="it">${C.ic({n:j.n,c:"muni"})}<div class="g">
   <b>${C.N(j.qty)}× ${C.E(j.n)}</b> <span class="tag">${C.E(mLab)}</span>${techTag}<br>
   <span class="dim">${C.E(names)} · ${wk(j).length>1?"em dupla":"sozinho"}${C.E(destTxt)}</span><br>
   <span class="dim">${st}</span>
   ${!j.res&&left>0?`<div class="bar"><i data-of-end="${end}" data-of-t0="${j.t0}" style="width:${pg}%"></i></div>`:""}
   ${!mine?`<br><span class="dim">Só ${C.E(P[j.by])} finaliza.</span>`:""}
  </div><div class="col">${btn}${master&&!j.res&&left>0?`<button data-of="now" data-id="${C.E(j.id)}">Concluir agora</button>`:""}${master&&!j.res?`<button data-of="cancel" data-id="${C.E(j.id)}">Cancelar</button>`:""}</div></div>`;
 }).join("");

 const R0=ofp&&AMMO.find(x=>x.n==ofp);
 const panel=R0?(()=>{
  const q=R0.lote*n,baseCost=costOf(R0,pid,n,grp);
  const mi=matInfo(d,pid,baseCost),c=Math.max(0,baseCost-mi.disc);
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
   :`Maestria em ${C.E(R0.n)}: <b class="ok">Especialista ★</b> (${mast.pts} prod. · DT −2 · −10% tempo)`;
  const oddsDetail=workers.length==1
   ?`Sua INT: <b>${fmtMod(odds.mods[0])}</b> · Precisa tirar <b>${odds.needs[0]}+</b> no d20`
   :`${workers.map((k,i)=>`${C.E(P[k])} (INT ${fmtMod(odds.mods[i])}, ${odds.needs[i]}+)`).join(" · ")} · <b>${techHelp?"Melhor vale":"Pior vale"}</b>`;
  const needBanc=duo?2:1;
  const workerBusy=busy_.includes(pid)||(duo&&busy_.includes(ofh));
  const mustQueue=workerBusy||freeBanc(grp)<needBanc;
  const queueFull=!!grp.ofQueue;
  const critBonusPct=Math.round(((OF_MODES[ofm]||OF_MODES.normal).crit+sm.crit)*100);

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

  return `<div class="card editing" id="of-panel"><div class="lab">${ofOrderId?"Assumindo pedido":"Nova produção"}</div>
   <p><b>${C.N(q)}× ${C.E(R0.n)}</b> · ${mi.disc?`<s>${C.N(baseCost)}</s> <b class="ok">${C.N(c)}</b>`:`<b>${C.N(c)}</b>`} sucata · ${C.N(slNeed)} slots · <b>${fmtDur(dur)}</b> · <span class="dim">−${wear}% bancada</span></p>
   <p class="dim" style="margin:0 0 6px;font-size:12px">${mastBar}</p>
   <div class="of-odds of-odds-${oddsCls}">
    <div class="row"><span class="g">DT ${dtInfo.dt} · ${oddsDetail}</span><b>${odds.perfPct}% perfeito</b></div>
    <small>Crítico (20 nat.): ${odds.critPct}% → +${critBonusPct}% balas [Calibrada]${techHelp?" · Ajuda técnica ativa!":""}</small>
   </div>
   <div class="lab" style="font-size:11px;margin-top:6px">Quem fabrica</div>
   <div class="chips">
    <button data-of="help" data-id="" class="${duo?"":"on"}">Sozinho · ${fmtDur(durOf(R0,n,false,lv,ofm,pid,grp))}</button>
    ${others.map(k=>`<button data-of="help" data-id="${k}" class="${ofh==k?"on":""}">Com ${C.E(P[k])}${isTech(k)?" ★":""}${busy_.includes(k)?" (ocup.)":""} · ${fmtDur(durOf(R0,n,true,lv,ofm,pid,grp))}</button>`).join("")}
   </div>
   ${others.some(isTech)?`<p class="dim" style="margin:0 0 6px;font-size:11.5px">★ Ajudante Armeiro/Engenheiro: em dupla vale o <b>melhor</b> resultado dos dois.</p>`:""}
   <div class="lab" style="font-size:11px;margin-top:6px">Ritmo de trabalho</div>
   <div class="chips">
    ${Object.entries(OF_MODES).map(([k,v])=>`<button data-of="mode" data-id="${k}" class="${ofm==k?"on":""}">${C.E(v.l)}</button>`).join("")}
   </div>
   <p class="dim" style="margin:4px 0 6px">${C.E((OF_MODES[ofm]||OF_MODES.normal).desc)}</p>
   <div class="lab" style="font-size:11px;margin-top:6px">Entregar para</div>
   <div class="chips">
    ${Object.keys(P).map(k=>`<button data-of="dest" data-id="${k}" class="${dest==k?"on":""}">${k==pid?P[k]+" (eu)":C.E(P[k])}</button>`).join("")}
   </div>
   ${matSection}
   ${dtInfo.wPen?`<div class="of-warn">Bancadas desgastadas (${intg}%): DT +${dtInfo.wPen}. Faça manutenção antes para melhorar a chance.</div>`:""}
   ${dtInfo.tired?`<div class="over-rp sleep-rp" style="margin:6px 0">Privação de sono ativa em quem fabrica: DT +2 no teste de qualidade.</div>`:""}
   ${dtInfo.cPen?`<div class="of-warn">Condições de RP (${dtInfo.condList.map(x=>C.E(x.l)+" +"+x.v).join(", ")}): DT +${dtInfo.cPen} no teste.</div>`:""}
   ${noFitOwn?`<div class="of-warn">Aviso: hoje faltam slots na sua mochila para ${C.N(slNeed)} slots. Libere espaço antes de recolher ou mande para outro sobrevivente.</div>`:""}
   <p class="dim">Qualidade: 20 nat. gera lote <b>[Calibrada]</b> com bônus; falha parcial salva metade das perdas como <b>[Improvisada]</b>; 1 nat. quebra tudo.</p>
   <div class="row">${mustQueue
    ?(queueFull?`<button class="g" disabled>Bancadas e fila (1/1) ocupadas</button>`:`<button class="p g" data-of="queue">Colocar na fila (1 vaga)</button>`)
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

 return `<div class="card">${C.av(pid,"ph")}<div class="lab">Oficina de munição <span class="of-lv">NV.${lv} ${C.E(L.l)}</span></div>
  <p class="dim">${C.E(P[pid])} é <b>${C.E(Cg.l)}</b>. ${C.E(Cg.x)} ${C.E(L.desc)}${master?" Como mestre, você fabrica qualquer nível.":""}</p>
  <div class="stat">
   <div><b>${C.N(sal)}</b><span>Sucata do grupo</span></div>
   <div><b>${C.N(Math.max(0,C.free(d)))}</b><span>Slots livres</span></div>
   <div><b>${freeBanc(grp)}/${bancOf(grp)}</b><span>Bancadas livres</span></div>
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
  ${nextLv&&pay?`<button class="of-up" data-of="up" style="width:100%;margin-top:8px">Melhorar para Nv. ${lv+1} (${C.E(nextLv.l)}) · ${C.N(nextLv.custo)} sucata</button>`:""}
  ${master?`<div class="row" style="margin-top:6px">
   <button data-of="bn" data-id="-1" aria-label="Menos bancadas">−</button>
   <span class="g dim" style="text-align:center">Bancadas: ${bancOf(grp)}</span>
   <button data-of="bn" data-id="1" aria-label="Mais bancadas">+</button>
  </div>
  <div class="row" style="margin-top:6px">
   <button data-of="lv" data-id="-1" aria-label="Diminuir nível">−Nv</button>
   <span class="g dim" style="text-align:center">Nível (mestre): ${lv}/3</span>
   <button data-of="lv" data-id="1" aria-label="Aumentar nível">+Nv</button>
  </div>
  <div class="row" style="margin-top:6px">
   <button data-of="int" data-id="-20">−20% desg.</button>
   <span class="g dim" style="text-align:center">Desgaste (mestre)</span>
   <button data-of="int" data-id="100">100%</button>
  </div>
  <div class="row" style="margin-top:6px">
   <span class="g dim" style="font-size:12px">Projetos Especiais: <b>${t3Open}/${t3Total}</b></span>
   <button class="mini-b" data-of="bpall" data-id="${t3Open<t3Total?"1":"0"}">${t3Open<t3Total?"Liberar todos":"Trancar todos"}</button>
  </div>`:""}
  <div class="row" style="margin-top:6px">
   <button data-of="q" data-id="-1" aria-label="Menos lotes">−</button>
   <span class="g dim" style="text-align:center">Lotes: ×${n}</span>
   <button data-of="q" data-id="1" aria-label="Mais lotes">+</button>
  </div>
 </div>
 ${stockCard(pid)}
 ${ordersCard(pid)}
 ${J.length?`<div class="card"><div class="lab">Em produção</div>${jobs}</div>`:""}
 ${queueCard(pid)}
 ${panel}
 <input data-of-s placeholder="Filtrar calibre (ex.: 9mm, 12, perfurante…)" value="${C.E(ofSearch)}" autocomplete="off">
 <div class="chips">${[[0,"Todas"],[1,"Básica"],[2,"Pesada"],[3,"Especial"]].map(([k,l])=>`<button data-of="t" data-id="${k}" class="${oftier==k?"on":""}">${l}</button>`).join("")}</div>
 <div id="of-list">${listHtml(pid,n,sal,lv)}</div>
 ${recycleCard(pid,d)}
 ${histCard}`;
}

/* ---------- eventos ---------- */
document.addEventListener("input",e=>{
 if(!C)return;
 if(e.target?.dataset?.ofS!==undefined){
  ofSearch=e.target.value;
  const box=document.getElementById("of-list");
  if(box){
   const pid=C.who(),grp=C.grp();
   if(pid)box.innerHTML=listHtml(pid,clamp(ofn,1,20),saldoOf(grp),lvOf(grp));
  }
 }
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
 const lv=lvOf(grp),mode=OF_MODES[ofm]?ofm:"normal";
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
  if(saldoOf(o)<custo)return "Sucata insuficiente: precisa de "+C.N(custo)+" e o grupo tem "+C.N(saldoOf(o))+".";
  const matTxt=matUsed?` · material: ${matUsed.q}× ${matUsed.n} (−${C.N(matUsed.disc)})`:"";
  if(isQueue){
   if(o.ofQueue)return "A fila de espera (1/1) já está ocupada.";
   return{
    ...o,
    ofQueue:job,
    ofOrders:takeOrderId?ordersOf(o).filter(x=>x.id!=takeOrderId):ordersOf(o),
    log:[...(o.log||[]).filter(x=>x.id!=job.id),{
     id:job.id,
     t:`Fila da Oficina (${OF_MODES[mode].l}): ${qty}× ${R.n} (${P[pid]}${help?" e "+P[help]:""})${matTxt}`,
     v:-custo
    }]
   };
  }
  const bz=busyIds(o);
  if(bz.includes(pid))return P[pid]+" já está trabalhando numa bancada.";
  if(help&&bz.includes(help))return P[help]+" já está ocupado numa bancada.";
  if(freeBanc(o)<(help?2:1))return "Sem bancada livre. Coloque na fila ou espere uma produção terminar.";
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
  C.say(isQueue?"Lote engatilhado na fila! Inicia sozinho quando a bancada liberar.":"Produção iniciada. Pronta em "+fmtDur(job.dur)+".",5000);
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
 if(a=="t"){oftier=+id||0;C.draw();return}
 if(a=="prep"){ofp=id;ofh="";ofm="normal";ofdest=pid||"";ofMat=null;ofOrderId=null;C.draw();document.getElementById("of-panel")?.scrollIntoView({behavior:"smooth",block:"nearest"});return}
 if(a=="x"){reset();C.draw();return}
 if(a=="help"){ofh=id;C.draw();return}
 if(a=="mode"){ofm=OF_MODES[id]?id:"normal";C.draw();return}
 if(a=="dest"){ofdest=P[id]?id:pid;C.draw();return}
 if(a=="mat"){ofMat=id?{id,q:1}:null;C.draw();return}
 if(a=="matq"){if(ofMat){ofMat.q=Math.max(1,(ofMat.q||1)+(+id||0));C.draw()}return}
 if(a=="bn"){if(!master)return;C.txG(o=>({...o,bancadas:clamp(bancOf(o)+(+id||0),1,8)}));return}
 if(a=="lv"){if(!master)return;C.txG(o=>({...o,ofLv:clamp(lvOf(o)+(+id||0),1,3)}));return}
 if(a=="int"){if(!master)return;const d=+id||0;C.txG(o=>({...o,ofInt:d>=100?100:clamp(intOf(o)+d,0,100)}));return}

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

 /* --- fila de espera --- */
 if(a=="qstart"){
  const ok=await C.txG(o=>{
   if(!o.ofQueue)return "A fila está vazia.";
   const nxt=promoteQueue(o);
   if(nxt===o)return "Ainda não há bancada ou trabalhador livre.";
   return nxt;
  });
  if(ok)C.say("Produção da fila iniciada!",3500);
  return;
 }
 if(a=="qcancel"){
  const q=grp.ofQueue;if(!q)return;
  if(!master&&q.by!=pid)return;
  if(!C.sure("qcancel"))return;
  await C.txG(o=>{
   if(!o.ofQueue)return "A fila já está vazia.";
   const qq=o.ofQueue;
   return{
    ...o,ofQueue:null,
    log:[...(o.log||[]).filter(x=>x.id!="rfq"+qq.id),{id:"rfq"+qq.id,t:"Fila cancelada: reembolso de "+qq.qty+"× "+qq.n,v:qq.custo}]
   };
  });
  C.say("Fila cancelada e sucata reembolsada.",3000);
  return;
 }

 /* --- quadro de encomendas --- */
 if(a=="order"){
  const R=AMMO.find(x=>x.n==id);if(!R||!pid||!bpUnlocked(R,grp))return;
  const n=clamp(ofn,1,20),qty=R.lote*n;
  const ord={id:C.uid(),n:R.n,lotes:n,qty,by:pid,at:Date.now()};
  const ok=await C.txG(o=>{
   const list=ordersOf(o);
   if(list.some(x=>x.by==pid&&x.n==R.n&&x.lotes==n))return "Você já tem um pedido igual aberto.";
   return{...o,ofOrders:[ord,...list].slice(0,12)};
  });
  if(ok)C.say(`Pedido de ${C.N(qty)}× ${R.n} enviado para a Oficina!`,3500);
  return;
 }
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

 /* --- upgrade de nível da Oficina --- */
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
  if(ok)C.say(`Oficina melhorada para ${next.l}! Escolha sua especialização.`,4500);
  return;
 }

 if(a=="go"){await startOrQueue(false);return}
 if(a=="queue"){await startOrQueue(true);return}

 /* --- teste de qualidade --- */
 if(a=="end"){
  const j=jobsOf(grp).find(x=>x.id==id);
  if(!j||j.res||j.by!=pid||endBusy)return;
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
  const rollEv={who:pid,k:"Qualidade: "+j.n,x,r:ev.r,a:dice,v:dice[ev.wi],s:20,t:Date.now()};

  const ok=await C.txG(o=>{
   const jj=jobsOf(o).find(y=>y.id==j.id);
   if(!jj)return "Esta produção não existe mais.";
   if(jj.res)return "O teste desta produção já foi feito.";
   return{...o,jobs:jobsOf(o).map(y=>y.id==j.id?{...y,res:{good,improv,cal,lost,bonus,pct}}:y)};
  });
  endBusy=false;
  if(!ok)return;
  C.pushRoll(pid,rollEv,P[pid],()=>{C.draw();collectJob(j.id)});
  return;
 }

 if(a=="col"){collectJob(id);return}
 if(a=="now"){if(!master)return;C.txG(o=>({...o,jobs:jobsOf(o).map(x=>x.id==id?{...x,t0:Date.now()-x.dur-1000}:x)}));return}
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

/* ---------- relógio global das bancadas ---------- */
function startClock(){
 clearInterval(ti);
 ti=setInterval(()=>{
  if(document.hidden||!C)return;
  let re=false,dingMe=false;
  const now=Date.now(),J=jobsOf(C.grp()),me=C.me(),master=C.master();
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

return{init,view,readyMine,cargoOf,reset};
})();
