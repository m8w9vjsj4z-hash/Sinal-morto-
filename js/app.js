/* Sinal Morto — lógica núcleo (v38 modular).
   players/{id}  {name, salt, hash, iv, ct, v:3}   (cap, items, fome, sede, pv, est, cond, atr, notas, af cifrados)
   group/main    {name, base, log[], veic[], modelos[], saque[], saqueOn, dia, hora, clima, notas[]}
   meta/master   {salt, hash}
   secrets/{id}  {code}  (só mestre lê) */
(()=>{
const {CAT,P,CHAR,DEFCAP,T,HEAL,AV,CARGOS}=SMCAT;
const av=(k,c)=>AV[k]?`<img class="${c}" src="${AV[k]}" alt="" decoding="async">`:"";
const MSALT="c2luYWxtb3J0by1tZXN0cmU=",MHASH="813d8b78f08d4f2722d7f49bcbf54a53c4a1c85c3ccd76ace92a16cc641ca6ba";
const OVERLOAD=3,OVERFEED=3,OVERSLEEP=2;
const CLIMAS={limpo:"Céu limpo",nevoa:"Névoa",chuva:"Chuva",tempestade:"Tempestade",cinzas:"Cinzas"};
const CONDS={
 sangrando:{l:"Sangrando",d:"Perda de sangue · pulso ligado ao PV"},
 infectado:{l:"Infectado",d:"Estágios I, II e III · veias, bulbos e esporos"},
 exausto:{l:"Exausto",d:"Fadiga extrema · piscadas lentas e desfoque"},
 fraturado:{l:"Fraturado",d:"Membro lesionado · teia de vidro trincado"},
 envenenado:{l:"Envenenado",d:"Intoxicação · vapores reativos e tontura"},
 panico:{l:"Em pânico",d:"Tensão extrema · vultos, túnel e zumbido"}
};
const AFST={vivo:"Vivo",desap:"Desaparecido",morto:"Morto"};
const CAMP_Q={relento:{l:"Ao relento",m:-1},improv:{l:"Improvisado",m:0},abrigo:{l:"Abrigo seguro",m:1}};

let mk=null,rawSec={};
async function readSec(){if(!mk)return;const o={};for(const[k,v]of Object.entries(rawSec))try{o[k]=(await SMC.open(mk,v)).code}catch(_){}sec=o;await refresh();draw()}
const WPN=["arma","branca","unica"];
const ONE_HAND=new Set([
 "pistola compacta","pistola 9mm","pistola .45","pistola silenciada","revolver .38",
 "faca de caca","facao","pe de cabra","taco com pregos",
 "garra lynx","vibora negra","vetor-9","bobina tesla-04","pendulo","bastiao"
]);
const TWO_HAND=new Set([
 "revolver magnum","desert eagle","submetralhadora","escopeta","escopeta de cano serrado",
 "carabina","rifle de caca","fuzil de assalto","fuzil de combate","metralhadora leve","fuzil de precisao",
 "machado","marreta","katana",
 "presas do eclipse","colosso","enxame mk-ii","snipe atlas","desert do morpheus"
]);
function handsOf(i){
 if(!i||!WPN.includes(i.c))return 0;
 if(i.h===1||i.h===2)return i.h;
 if(SMCAT.HANDS[i.n])return SMCAT.HANDS[i.n];
 const k=SMICON.norm(i.n);
 if(ONE_HAND.has(k))return 1;
 if(TWO_HAND.has(k))return 2;
 if(/pistola|revolver \.38|faca|adaga|punhal|canivete|escudo/.test(k)&&!/desert|magnum|presas|fuzil|rifle|escopeta|sniper|carabina|metralhadora/.test(k))return 1;
 return 2;
}
const handsUsed=d=>(d?.items||[]).filter(x=>x.eq).reduce((a,x)=>a+handsOf(x),0);
function ammoMatchOf(wpnName){
 const k=SMICON.norm(wpnName);
 if(/9mm|pistola compacta|pistola silenciada|submetralhadora/.test(k))return{rx:/9mm/,def:"Bala 9mm"};
 if(/\.45/.test(k))return{rx:/\.45/,def:"Bala .45"};
 if(/\.38/.test(k))return{rx:/\.38/,def:"Bala .38"};
 if(/magnum/.test(k))return{rx:/magnum|\.357/,def:"Bala Magnum .357"};
 if(/desert|morpheus/.test(k))return{rx:/\.50.*desert|\.50 explosiva/,def:"Bala .50 (Desert Eagle)"};
 if(/escopeta/.test(k))return{rx:/calibre 12|12 slug|12 incendiario/,def:"Cartucho calibre 12"};
 if(/fuzil de assalto|carabina/.test(k))return{rx:/5\.56/,def:"Bala 5.56"};
 if(/fuzil de combate|metralhadora/.test(k))return{rx:/7\.62/,def:"Bala 7.62"};
 if(/rifle de caca|precisao|atlas/.test(k))return{rx:/\.308|\.50 bmg|7\.62/,def:"Bala .308"};
 return null;
}

/* ---------- v38: Slots de Corpo / Vestimenta + Durabilidade APENAS em Colete/Vestimenta (NUNCA em armas) ---------- */
const BODY_SLOTS={colete:"Colete",cabeca:"Cabeça / Rosto",mochila:"Mochila",cinto:"Cinto"};
function bodySlotOf(i){
 if(!i||WPN.includes(i.c))return "";
 if(i.bs&&BODY_SLOTS[i.bs])return i.bs;
 const k=SMICON.norm(i.n);
 if(i.c=="vest"){
  if(/capacete|elmo|mascara/.test(k))return "cabeca";
  if(/mochila|bolsa/.test(k))return "mochila";
  if(/cinto|coldre/.test(k))return "cinto";
  return "colete";
 }
 if(/mascara de gas|capacete/.test(k))return "cabeca";
 if(/lanterna|bussola|walkie/.test(k)&&i.c=="ferr")return "cinto";
 return "";
}
function hasDurability(i){
 if(!i||WPN.includes(i.c))return false;
 if(i.c=="vest")return true;
 if(typeof i.durMax==="number"&&i.durMax>0)return true;
 return /mascara de gas/.test(SMICON.norm(i.n));
}
function durOfItem(i){
 if(!hasDurability(i))return null;
 const max=Math.max(1,Math.round(i.durMax||5));
 const cur=typeof i.dur==="number"?clamp(Math.round(i.dur),0,max):max;
 const lab=cur<=0?"Quebrado":cur<=Math.floor(max*.4)?"Danificado":cur<max?"Gasto":"Inteiro";
 const cls=cur<=0?"red":cur<=Math.floor(max*.4)?"red":cur<max?"gold":"ok";
 return{cur,max,lab,cls};
}
const hasGasMask=d=>(d?.items||[]).some(i=>/mascara de gas/.test(SMICON.norm(i.n))&&i.q>0&&(!hasDurability(i)||(durOfItem(i)?.cur||0)>0));
const packBonusOf=d=>(d?.items||[]).filter(i=>i.worn&&bodySlotOf(i)=="mochila"&&(!hasDurability(i)||(durOfItem(i)?.cur||0)>0)).reduce((a,i)=>a+(i.packCap||6),0);
const capOf=d=>(d?.cap||1)+packBonusOf(d);

/* ---------- v38: Relógio de Infecção (Estágio I->II = 4 dias, Estágio II->III = 5 dias) ---------- */
function infClockOf(d){
 const st=infStageOf(condsOf(d));
 if(!st)return null;
 const defMax=st==1?4:st==2?5:0;
 const max=st<3?Math.max(1,Math.round(d?.infMax||defMax)):0;
 const days=st<3?clamp(Math.round(d?.infDays||0),0,max):0;
 return{stage:st,days,max,held:!!d?.infHold};
}

/* ---------- v38: Traumas, Cicatrizes e Traços ---------- */
const TRACO_TYPES={trauma:"Trauma",cicatriz:"Cicatriz",traco:"Traço"};
const TRACO_PRESETS=[
 {t:"trauma",n:"Claustrofobia",d:"Tensão extrema em ambientes fechados ou escuros."},
 {t:"trauma",n:"Mão trêmula",d:"Dificuldade sob pressão após choque severo."},
 {t:"trauma",n:"Insônia crônica",d:"Sono mais leve; acorda facilmente durante a noite."},
 {t:"cicatriz",n:"Cicatriz profunda",d:"Marca permanente de combate ou sobrevivência."},
 {t:"traco",n:"Olhar atento",d:"Sempre checando saídas e pontos cegos."}
];
let trF={t:"trauma",n:"",d:""};
let gtabP="eqp";

/* ---------- tema claro / escuro manual ---------- */
function getTheme(){
 let v=null;try{v=localStorage.getItem("sm-theme")}catch(_){}
 if(v=="dark"||v=="light")return v;
 return typeof matchMedia=="function"&&matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light";
}
function applyTheme(t){
 if(t=="dark"||t=="light"){
  document.documentElement.dataset.theme=t;
  try{localStorage.setItem("sm-theme",t)}catch(_){}
 }
 const b=document.getElementById("th-btn");
 if(b){
  const cur=getTheme();
  b.innerHTML=cur=="dark"?`<svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-sun"/></svg>`:`<svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-moon"/></svg>`;
  b.title=cur=="dark"?"Mudar para tema claro":"Mudar para tema escuro";
  b.setAttribute("aria-label",b.title);
 }
}
try{const st_=localStorage.getItem("sm-theme");if(st_=="dark"||st_=="light")document.documentElement.dataset.theme=st_}catch(_){}
const $=s=>document.querySelector(s);
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const r2=x=>Math.round(x*100)/100;
const N=x=>(+x||0).toLocaleString("pt-BR",{maximumFractionDigits:2});
const F=x=>parseFloat(String(x).replace(",","."))||0;
const M=x=>{let s=String(x).toLowerCase().replace(/\s/g,""),m=1;
 if(/(milhão|milhao|milhões|milhoes|mi)$/.test(s)){m=1e6;s=s.replace(/(milhão|milhao|milhões|milhoes|mi)$/,"")}
 else if(/(mil|k)$/.test(s)){m=1e3;s=s.replace(/(mil|k)$/,"")}
 s=s.replace(/\.(?=\d{3}(\D|$))/g,"");return F(s)*m};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const clone=o=>JSON.parse(JSON.stringify(o));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const healDie=n=>{if(!n)return 0;if(HEAL[n])return HEAL[n];const k=SMICON.norm(n);for(const[hn,hd]of Object.entries(HEAL))if(SMICON.norm(hn)==k)return hd;return 0};
const GN=()=>!grp.name||grp.name==="Sinal Morto"?"Thomas Group":grp.name;
const grp0=()=>({name:"Thomas Group",base:60000,log:[],veic:[],modelos:[],saque:[],saqueOn:false,hora:14,clima:"limpo",notas:[],blackout:false});
const blankF=(c="alim")=>({n:"",c,s:"",q:"1",v:"",fo:"",se:"",so:"",e:"",ic:"",desc:"",ov:false,h:"",bs:"",durMax:"",eid:"",saveM:false});
const entrSig=(k,e)=>k+(e&&e.back?":b":"");
const todOf=h=>{h=((+h||0)%24+24)%24;return h>=5&&h<=6?"dawn":h>=7&&h<=16?"day":h>=17&&h<=19?"dusk":"night"};
const todLab=h=>{h=((+h||0)%24+24)%24;return h<=4?"Madrugada":h<=6?"Amanhecer":h<=11?"Manhã":h<=16?"Tarde":h<=19?"Entardecer":"Noite"};
const fmtH=h=>String(((+h||0)%24+24)%24).padStart(2,"0")+":00";

let db,ed=null,ready=false,pend=false,msg="",msgT=null,codeVal="",pick=null;
let docs={},plain={},sec={},mh=null,grp=grp0();
let master=false,me=null,myCode=null,sel=Object.keys(P)[0],cat="all",tab="bag",busy=0,dirty=false,q=Promise.resolve(),rid=0;
let f=blankF(),g={t:"",v:"",k:"-",vn:"",vc:"",cc:""},mSearch="",bagSearch="",fxPrev=false,mtab="mesa",gtab="eqp";
let undoSnap=null,undoT=null;
let gaSel=new Set(Object.keys(P)),gaStat="pv",gaCond="sangrando",gaItem="";
let secRoll=false,secRolls=[];
let camp={h:8,q:"improv",roles:{},fire:false},lastRestAt=null,lastEvId=null,lastBlk=null,ghostOffUntil=0,ghostIdx=0;
let evF={type:"eas",to:"akira",title:"",text:"",tlab:""};
try{lastEvId=sessionStorage.getItem("sm-evid")||null}catch(_){}
try{secRolls=JSON.parse(localStorage.getItem("sm-srolls")||"[]");if(!Array.isArray(secRolls))secRolls=[]}catch(_){secRolls=[]}
const saveSecRolls=()=>{try{localStorage.setItem("sm-srolls",JSON.stringify(secRolls.slice(0,15)))}catch(_){}};
const kc={};
const getKey=(id,salt,code)=>kc[id+"|"+salt+"|"+code]||(kc[id+"|"+salt+"|"+code]=SMC.derive(id,code,salt));

/* ---------- controle de revelação dramática nos Afetos ---------- */
const afSeenKey=id=>"smafseen:"+id;
function getAfSeen(id){if(!id)return{};try{return JSON.parse(localStorage.getItem(afSeenKey(id))||"{}")||{}}catch(_){return{}}}
function saveAfSeen(id,o){if(!id)return;try{localStorage.setItem(afSeenKey(id),JSON.stringify(o))}catch(_){}}
function unseenAfCount(id){
 const d=plain[id];if(!d||!Array.isArray(d.af))return 0;
 const m=getAfSeen(id);
 return d.af.filter(x=>(x.st=="morto"||x.st=="desap")&&m[x.id]!==(x.st+":"+(x.stAt||1))).length;
}
let afSlamIds=new Set();


/* ---------- ícones extras ---------- */
function ensureAssets(){
 const defs=document.getElementById("icons");
 if(defs&&!document.getElementById("s-notas")){
  defs.insertAdjacentHTML("beforeend",`<symbol id="s-notas" viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6M9 11h4"/></symbol>`);
 }
 if(defs&&!document.getElementById("s-so")){
  defs.insertAdjacentHTML("beforeend",`<symbol id="s-so" viewBox="0 0 24 24"><path d="M19.5 14.2A7.8 7.8 0 1 1 9.8 4.5a6.2 6.2 0 0 0 9.7 9.7z"/><path d="M15 5h3.5l-3.5 3.5h3.5"/></symbol>`);
 }
}

/* ---------- som minimalista de notificação ---------- */
let nac=null;
function ding(){try{nac=nac||new (window.AudioContext||window.webkitAudioContext)();if(nac.state=="suspended")nac.resume();
 const t=nac.currentTime;[660,880].forEach((fr,i)=>{const o=nac.createOscillator(),gn=nac.createGain();o.type="sine";o.frequency.value=fr;
  gn.gain.setValueAtTime(.07,t+i*.11);gn.gain.exponentialRampToValueAtTime(.001,t+i*.11+.18);o.connect(gn).connect(nac.destination);o.start(t+i*.11);o.stop(t+i*.11+.19)})}catch(_){}}

/* ---------- cálculos ---------- */
const tot=d=>{let s=0,v=0,fo=0,se=0;(d.items||[]).forEach(i=>{s+=(i.eq||i.worn)?0:i.s*i.q;v+=(i.v||0)*i.q;fo+=(i.fo||0)*i.q;se+=(i.se||0)*i.q});return{s:r2(s),v:r2(v),fo:r2(fo),se:r2(se)}};
const saldo=()=>(grp.base||0)+(grp.log||[]).reduce((a,x)=>a+x.v,0);
const same=(a,b)=>["n","c","s","v","fo","se","so","e","eq","worn","ic","desc","ov","qual","h","bs","dur","durMax"].every(k=>(a[k]||"")==(b[k]||""));
const free=d=>r2(capOf(d)-tot(d).s);
const maxFree=d=>r2(capOf(d)+OVERLOAD-tot(d).s);
const isOver=d=>!!(d&&tot(d).s>capOf(d)+1e-6);
const noRoom=(d,need)=>need>maxFree(d)+1e-6?`Limite máximo atingido (+${OVERLOAD} de sobrecarga): faltam ${N(r2(need-maxFree(d)))} slots. Descarte algo antes.`:null;
const note=(d,x)=>{d.h=[...(d.h||[]),{t:Date.now(),x}].slice(-40)};
const drop=(d,i)=>{if(--i.q<=0)d.items=d.items.filter(x=>x!==i)};
const put=(d,it,qty)=>{const ex=d.items.find(x=>same(x,it));if(ex)ex.q=clamp(ex.q+qty,1,999);else d.items.push({...it,id:uid(),q:clamp(qty,1,999)})};
/* só usa máximos salvos na ficha se o mestre tiver customizado (mxCustom); senão usa sempre o catalog.js (5/5 ou 10/10 pro Paulo) */
const maxOf=(d,id,k)=>{const c=CHAR[id]||{};const def=(k=="fomeMax"||k=="sedeMax"||k=="sonoMax")?5:0;if(d?.mxCustom&&typeof d[k]==="number")return d[k];return c[k]??def};
const sleepGain=i=>{if(!i)return 0;if(i.so)return i.so;const k=SMICON.norm(i.n);if(k=="cafe"||k=="energetico")return 2;if(k=="adrenalina")return 3;return 0};
const stimHoursOf=i=>{const sg=sleepGain(i);if(!sg)return 0;const k=SMICON.norm(i.n);if(k=="adrenalina")return 6;if(k=="energetico")return 5;if(k=="cafe")return 4;return Math.min(6,Math.max(2,Math.ceil(sg*2)))};
const sleepGearOf=d=>{const its=(d?.items||[]).filter(x=>x.c!="vazio");return{tent:its.some(x=>/barraca/.test(SMICON.norm(x.n))),blanket:its.some(x=>/cobertor|manta/.test(SMICON.norm(x.n)))}};
const isSleepGear=i=>i.c!="vazio"&&/barraca|cobertor|manta/.test(SMICON.norm(i.n));
const sleepState=(d,id)=>{
 if(!d)return{so:5,soM:5,awake:0,stim:0,rawLv:0,effLv:0,lab:"Alerta"};
 const soM=maxOf(d,id,"sonoMax"),so=d.sono??soM,awake=Math.max(0,Math.round(d.awake||0)),stim=Math.max(0,Math.round(d.stim||0));
 const rawLv=!soM?0:(awake>=36||(so<=0&&awake>=24))?3:(so<=0||awake>=24)?2:(so/soM<=.3||awake>=16)?1:0;
 const effLv=stim>0?0:rawLv;
 const lab=stim>0?`Estimulado (${stim}h)`:rawLv==3?"Delírio":rawLv==2?"Virado":rawLv==1?"Sonolento":so>soM?"Bem descansado":"Alerta";
 return{so,soM,awake,stim,rawLv,effLv,lab};
};
const GHOST_ITEMS=[
 {n:"Chave que não existe",desc:"Você tem certeza que guardou isso… ou não?",ic:"chave"},
 {n:"Rádio chiando no bolso",desc:"Tem alguém sussurrando seu nome baixo.",ic:"radio"},
 {n:"Foto borrada",desc:"O rosto na foto não para de mudar.",ic:"nota"},
 {n:"Passos atrás da porta",desc:"Você jura que ouviu o piso ranger agora.",ic:"bota"}
];
const HALL_LABS=["NÃO FECHE OS OLHOS","TEM ALGUÉM OLHANDO","VOCÊ TRANCOU A PORTA?","OUVIU ESSE BARULHO?","ACORDA…"];
const condsOf=d=>Array.isArray(d?.cond)?d.cond:[];
const isInf=c=>c=="infectado"||c=="infectado1"||c=="infectado2"||c=="infectado3";
const condBase=c=>isInf(c)?"infectado":c;
const infStageOf=cs=>{let m=0;for(const c of cs){if(c=="infectado3")m=Math.max(m,3);else if(c=="infectado2"||c=="infectado")m=Math.max(m,2);else if(c=="infectado1")m=Math.max(m,1)}return m};
const ROM=["","I","II","III"];
const condLabel=c=>c=="infectado1"?"Infectado I":(c=="infectado2"||c=="infectado")?"Infectado II":c=="infectado3"?"Infectado III":(CONDS[c]?.l||c);
const allModels=()=>[
 ...(grp.modelos||[]).map(m=>({id:"c:"+m.id,cid:m.id,custom:true,n:m.n,c:m.c||"outro",s:m.s||0,fo:m.fo||0,se:m.se||0,so:m.so||0,v:m.v||0,e:m.e||"",ic:m.ic||"",desc:m.desc||"",ov:!!m.ov,h:m.h||"",bs:m.bs||"",durMax:m.durMax||0})),
 ...T.map((x,i)=>({id:"t:"+i,custom:false,n:x[0],c:x[1],s:x[2],fo:x[3],se:x[4],so:0,v:x[5]||0,e:x[6]||"",ic:"",desc:x[7]||"",ov:false}))
];

/* ---------- mensagens ---------- */
function say(t,ms=6000){msg=t;clearTimeout(msgT);if(t)msgT=setTimeout(()=>{msg="";draw()},ms);draw()}

let arm={},entr={},snd=null,sending=false,looting=false,seenEntr=null,lastSaqueOn=null;
const taken=new Set();
function markSeenEntr(){seenEntr=new Set(Object.entries(entr).map(([k,e])=>entrSig(k,e)))}
function sure(k){if(arm.k==k&&Date.now()-arm.t<4000){arm={};msg="";return true}arm={k,t:Date.now()};say("Toque de novo para confirmar.",4000);return false}

/* ---------- telas ---------- */
const icId=i=>i.ic&&SMICON.S[i.ic]?i.ic:SMICON.of(i.n,i.c);
const ic=i=>SMICON.render(icId(i));
const uMeta=i=>SMICON.uMeta(icId(i));
const uStyle=i=>{const m=uMeta(i);return m?` style="--uc:${m.c};--ucd:${m.cd};--ug:${m.bg}"`:""};
const uTags=i=>{if(i.c!="unica")return"";const m=uMeta(i);return m?`<span class="tag un-badge">ÚNICA · ${m.atr}</span><span class="tag un-code">${m.code}</span>`:`<span class="tag gold">ÚNICA</span>`};
const qualTag=i=>i.qual=="cal"?`<span class="tag cal-tag">CALIBRADA</span>`:i.qual=="imp"?`<span class="tag imp-tag">IMPROVISADA</span>`:"";
/* raridade: único = dourado; caro = azul; útil = verde */
const rar=i=>i.c=="unica"?"un":(i.v||0)>=2000?"r-r":(i.v||0)>=500?"r-u":"";
const SEEN=new Set();let tabFx=false;
const ACCD={akira:"#d9531e",leo:"#5b8c3a",parke:"#3a7ca5",ash:"#9a5fb0",paulo:"#c4821f"},ACCS=["#d9531e","#c4821f","#5b8c3a","#3a7ca5","#9a5fb0","#c0392b"];
SMCAT.ACC_BASE=ACCD;
const accFor=id=>{let v=null;try{v=localStorage.getItem("smacc:"+id)}catch(_){}return v||SMCAT.ACC[id]||ACCD[id]||ACCS[1]};
const swatches=()=>`<div class="swatches"><span>Sua cor</span>${ACCS.map(c=>`<button class="sw ${c==accFor(me)?"sel":""}" data-a="tema" data-id="${c}" style="background:${c}" aria-label="Cor"></button>`).join("")}</div>`;
let eqFlashId="",lastDia=null;
const barPrev={};

function applyEnv(){
 const h=typeof grp.hora==="number"?grp.hora:14;
 const cl=CLIMAS[grp.clima]?grp.clima:"limpo";
 const tod=todOf(h);
 document.body.dataset.tod=tod;
 document.body.dataset.wx=cl;
 const th=$("#top-h"),tw=$("#top-w");
 if(th)th.textContent=fmtH(h)+" · "+todLab(h);
 if(tw)tw.textContent=CLIMAS[cl];
 return{cl,tod};
}
function fxUpdate(){
 const showPlayerFx=!master&&me&&plain[me];
 const showMasterFx=master&&fxPrev&&plain[sel];
 const fid=showPlayerFx?me:showMasterFx?sel:null;
 const d=fid?plain[fid]:{},B=document.body.classList;
 B.toggle("logged",!!(master||(me&&plain[me])));
 const low=(k,mx)=>!!(fid&&mx>0&&(d[k]??mx)/mx<.3);
 const pvM=maxOf(d,fid,"pvMax"),estM=maxOf(d,fid,"estMax");
 const pvZero=!!(fid&&pvM>0&&d.pv!=null&&d.pv<=0);
 const estZero=!!(fid&&estM>0&&d.est!=null&&d.est<=0);
 const estRatio=fid&&estM>0?clamp((d.est??estM)/estM,0,1):1;
 const estLv=!fid||!estM?0:(estZero||estRatio<=.1)?3:estRatio<.35?2:estRatio<.65?1:0;
 const pvLow=low("pv",pvM),estLow=estLv>=2;
 const fomeLow=low("fome",maxOf(d,fid,"fomeMax"))||low("sede",maxOf(d,fid,"sedeMax"));
 const sl=fid?sleepState(d,fid):{effLv:0,rawLv:0,stim:0};
 const sleepLv=sl.effLv;
 B.toggle("fx-pv",pvLow);B.toggle("fx-est",estLow);B.toggle("fx-fome",fomeLow);
 B.toggle("fx-est-1",estLv==1);B.toggle("fx-est-2",estLv==2);B.toggle("fx-est-3",estLv>=3);
 B.toggle("fx-down",pvZero);B.toggle("fx-colapso",estZero);
 B.toggle("fx-sono-1",sleepLv==1);B.toggle("fx-sono-2",sleepLv==2);B.toggle("fx-sono-3",sleepLv>=3);
 B.toggle("fx-stim",sl.stim>0);
 const csRaw=fid?condsOf(d):[],csBase=csRaw.map(condBase),infSt=infStageOf(csRaw);
 const pvRatio=fid&&pvM>0?clamp((d.pv??pvM)/pvM,0,1):1;
 for(const k of Object.keys(CONDS))B.toggle("fx-c-"+k,csBase.includes(k));
 B.toggle("fx-inf-1",infSt==1);B.toggle("fx-inf-2",infSt==2);B.toggle("fx-inf-3",infSt>=3);
 const R=document.documentElement.style;if(showPlayerFx)R.setProperty("--acc",accFor(me));else R.removeProperty("--acc");
 const blk=!!grp.blackout;
 const blkScreen=blk&&(!master||fxPrev);
 B.toggle("fx-blackout",blkScreen);
 const {cl,tod}=applyEnv();
 document.body.style.setProperty("--dano",Math.max(0,1-2*(pvRatio??1)));SMFX.sync(cl,tod,csBase,pvLow,fomeLow,pvZero,estZero,infSt,pvRatio,fid,sleepLv,estLv);
}
function checkAfReveal(){
 if(master||!me||tab!="afe"||!plain[me])return;
 const d=plain[me],m=getAfSeen(me);
 let changed=false,hadMorto=false,hadDesap=false;
 const fresh=new Set();
 for(const x of(d.af||[])){
  if(x.st=="morto"||x.st=="desap"){
   const sig=x.st+":"+(x.stAt||1);
   if(m[x.id]!==sig){
    m[x.id]=sig;changed=true;fresh.add(x.id);
    if(x.st=="morto")hadMorto=true;else hadDesap=true;
   }
  }
 }
 if(changed){
  saveAfSeen(me,m);
  afSlamIds=fresh;
  if(hadMorto){SMFX.playReveal("morto");navigator.vibrate?.([80,50,140]);SMEV.tremor()}
  else if(hadDesap){SMFX.playReveal("desap");navigator.vibrate?.([40,40,40])}
  setTimeout(()=>{afSlamIds=new Set()},1600);
 }
}
function afterDraw(){
 tabFx=false;
 document.querySelectorAll("[data-iid]").forEach(e=>SEEN.add(e.dataset.iid));
 const tEl=document.querySelector(".tabs"),tOn=tEl&&tEl.querySelector(".on");
 if(tEl&&tOn){
  const tgt=tOn.offsetLeft-tEl.clientWidth/2+tOn.offsetWidth/2;
  tEl.scrollLeft=Math.max(0,tgt);
 }
 const trails=document.querySelectorAll(".btrail[data-to]");
 if(trails.length)requestAnimationFrame(()=>requestAnimationFrame(()=>{trails.forEach(el=>{el.style.width=el.dataset.to+"%"})}));
 fxUpdate();
}
function buildTop(){
 const h=typeof grp.hora==="number"?grp.hora:14,cl=CLIMAS[grp.clima]?grp.clima:"limpo";
 $("#top").innerHTML=`<button id="th-btn" class="th-btn" data-a="theme" type="button" aria-label="Alternar tema"></button>${SMEV.SKY}<h1>Sinal Morto</h1><div class="sub dim">Dia <b id="top-d">${SMRADIO.dia}</b> · <span id="top-h">${fmtH(h)} · ${todLab(h)}</span> · <span id="top-w">${CLIMAS[cl]}</span></div><div class="radio"><i>● RÁDIO</i><q id="rd">${E(SMRADIO.now())}</q></div>`;
 applyTheme();
 applyEnv();
}
setInterval(()=>{const r=$("#rd");if(r&&!document.hidden)r.textContent=SMRADIO.next()},14000);
setInterval(()=>{
 if(document.hidden||(!document.body.classList.contains("fx-sono-2")&&!document.body.classList.contains("fx-sono-3")))return;
 if(Math.random()>(document.body.classList.contains("fx-sono-3")?.72:.42))return;
 const labs=[...document.querySelectorAll(".card>.lab")].filter(el=>!el.dataset.orig);
 if(!labs.length)return;
 const el=labs[Math.floor(Math.random()*labs.length)];
 el.dataset.orig=el.textContent;
 el.textContent=SMEV.pickOne(HALL_LABS);
 el.classList.add("hall-gl");
 setTimeout(()=>{if(el.dataset.orig){el.textContent=el.dataset.orig;delete el.dataset.orig;el.classList.remove("hall-gl")}},1150);
},11000);
/* mochila em grade: cada quadradinho é 1 slot, colorido pela categoria */
function slots(d){const cap=capOf(d),its=[...(d.items||[])].filter(i=>!i.eq&&!i.worn).sort((a,b)=>Object.keys(CAT).indexOf(a.c)-Object.keys(CAT).indexOf(b.c)),used=tot(d).s,n=Math.max(Math.ceil(cap),Math.ceil(used-1e-6)),cells=Array(n).fill(null);
 let pos=0;its.forEach(i=>{const len=i.s*i.q,a=Math.floor(pos+1e-6),b=Math.max(a+1,Math.ceil(pos+len-1e-6));for(let k=a;k<b&&k<n;k++)if(!cells[k])cells[k]=i;pos+=len});
 return `<div class="slots" role="img" aria-label="Mochila: ${N(used)} de ${N(cap)} slots">${cells.map((c,k)=>`<i class="${c?"f c-"+(CAT[c.c]?c.c:"outro"):""}${c&&k>=Math.ceil(cap)?" ov":""}"${c?` title="${E(c.n)}"`:""}></i>`).join("")}</div>`}
const tabs=(items,bdg={})=>`<div class="tabs${items.length>=7?" many8":items.length==6?" many6":""}" style="--n:${items.length}">${items.map(([k,l])=>{const b=bdg[k];return `<button data-a="tab" data-id="${k}" class="${k==tab?"on":""}" aria-label="${l}">${b?`<em class="bdg${b==="dot"?" dot":b==="rdot"?" rdot":""}">${b==="dot"||b==="rdot"?"":b}</em>`:""}<svg class="ti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-${k}"/></svg><span>${l}</span></button>`}).join("")}</div>`;
const isConsumable=i=>!!(i.e||i.fo||i.se||sleepGain(i)||healDie(i.n));
function chips(d){
 const its=d.items||[];
 const quick=["all"];
 if(its.some(i=>i.eq||i.worn))quick.push("_eq");
 if(its.some(isConsumable))quick.push("_use");
 const cs=[...quick,...Object.keys(CAT).filter(k=>its.some(i=>i.c==k)),...[...new Set(its.map(i=>i.c))].filter(k=>!CAT[k])];
 const lab=c=>c=="all"?"Tudo":c=="_eq"?"Equipado":c=="_use"?"Consumíveis":(CAT[c]||c);
 return `<div class="chips">${cs.map(c=>`<button data-a="cat" data-id="${E(c)}" class="${c==cat?"on":""}">${E(lab(c))}</button>`).join("")}</div>`;
}

function itm(i,m){const u=i.c=="unica",um=uMeta(i),hd=healDie(i.n),sg=sleepGain(i),canUse=!!(i.e||i.fo||i.se||sg||hd);
 const qRule=i.qual=="cal"?SMOF.ammoRules().cal:i.qual=="imp"?SMOF.ammoRules().imp:"";
 const descTxt=qRule||(i.desc||"");
 const isCraftMuni=i.c=="muni"&&SMCAT.AMMO.some(x=>x.n==i.n),lowMuni=isCraftMuni&&i.q<=10;
 const bs=bodySlotOf(i),du=durOfItem(i);
 const isRain=grp.clima=="chuva"||grp.clima=="tempestade";
 const kn=SMICON.norm(i.n);
 const canRain=isRain&&i.c=="vazio"&&(kn=="garrafa vazia"||kn=="galao vazio");
 return `<div class="it ${u?"un"+(um?" un-u":""):rar(i)}${i.eq||i.worn?" eq-on":""}${eqFlashId==i.id?" eq-flash":""}${SEEN.has(i.id)?"":" new"}" data-iid="${E(i.id)}" data-s="${i.s*i.q}"${uStyle(i)}>${ic(i)}<div class="g"><b>${E(i.n)}</b> <span class="tag${lowMuni?" red":""}">×${N(i.q)}</span>${uTags(i)}${qualTag(i)}${WPN.includes(i.c)?`<span class="tag hand-tag">${handsOf(i)==1?"1 MÃO":"2 MÃOS"}</span>`:""}${bs?`<span class="tag hand-tag">${E(BODY_SLOTS[bs])}</span>`:""}${i.eq?`<span class="tag gold">${handsOf(i)==1?"NA MÃO (1)":"NA MÃO (2)"}</span>`:""}${i.worn?`<span class="tag gold">VESTINDO</span>`:""}${du?`<span class="tag ${du.cls}">${du.cur}/${du.max} · ${du.lab}</span>`:""}${i.ov?'<span class="tag ovf">SACIA+</span>':""}${hd?`<span class="tag">cura 1d${hd} PV</span>`:""}<br><span class="dim">${N(i.s)} slot${i.s==1?"":"s"}${i.q>1?" · "+N(r2(i.s*i.q))+" no total":""}</span>${descTxt?`<div class="it-desc">${E(descTxt)}</div>`:""}<div>${i.fo?`<span class="tag">+${N(i.fo)} fome</span>`:""}${i.se?`<span class="tag">+${N(i.se)} sede</span>`:""}${sg?`<span class="tag sleep">+${N(sg)} sono</span>`:""}${isSleepGear(i)?`<span class="tag sleep">Descanso</span>`:""}${i.v?`<span class="tag">${N(i.v*i.q)} sucata</span>`:""}</div></div><div class="col">${WPN.includes(i.c)?`<button data-a="eqp" data-id="${E(i.id)}">${i.eq?"Guardar":"Equipar"}</button>`:""}${bs?`<button data-a="wear" data-id="${E(i.id)}">${i.worn?"Tirar":"Vestir"}</button>`:""}${du?`<div class="two"><button data-a="dur-" data-id="${E(i.id)}"${du.cur<=0?" disabled":""}>Dano −1</button><button data-a="dur+" data-id="${E(i.id)}"${du.cur>=du.max?" disabled":""}>${m?"+1":"Reparar"}</button></div>`:""}${canRain?`<button class="p" data-a="rainfill" data-id="${E(i.id)}"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-drop"/></svg> Coletar chuva</button>`:""}${canUse?`<button data-a="eat" data-id="${E(i.id)}">${i.c=="alim"?"Consumir":"Usar"}</button>`:i.c=="muni"?`<div class="two">${m?`<button data-a="q+" data-id="${E(i.id)}">+1</button>`:""}<button data-a="q-" data-id="${E(i.id)}">−1</button><button data-a="q5" data-id="${E(i.id)}">−5</button></div>`:`<div class="two">${m?`<button data-a="q+" data-id="${E(i.id)}" aria-label="Aumentar">+</button>`:""}${m||i.q>1?`<button data-a="q-" data-id="${E(i.id)}" aria-label="Diminuir">−</button>`:""}</div>`}${isCraftMuni&&i.q<=15?`<button class="${lowMuni?"p":""}" data-a="askmuni" data-id="${E(i.n)}">${lowMuni?"Pedir munição!":"Pedir munição"}</button>`:""}${m?`<button data-a="edit" data-id="${E(i.id)}">Editar</button><button data-a="dup" data-id="${E(i.id)}">Duplicar</button>`:""}${m&&i.v?`<button data-a="dis" data-id="${E(i.id)}">Desmontar</button>`:""}${window.SMFITA?.achar(i.n)?`<button class="p" data-a="fita" data-fita="${E(i.n)}">Ouvir fita</button>`:""}${SMICON.norm(i.n)=="polaroide"?`<button class="p" data-a="fita" data-pola="1">Olhar a foto</button>`:""}<button data-a="snd" data-id="${E(i.id)}">Enviar</button><button data-a="del" data-id="${E(i.id)}">Descartar</button></div></div>`}
function sendBox(i){return `<div class="card"><div class="lab">Enviar ${E(i.n)}</div><label class="dim" for="sq">Quantidade (tem ${N(i.q)})</label><input id="sq" data-sq inputmode="numeric" value="${E(snd.q)}"><p class="dim">Para quem?</p><div class="chips">${Object.keys(P).filter(k=>k!=who()).map(k=>`<button data-a="give" data-id="${k}">${P[k]}</button>`).join("")}<button data-a="nosnd">Cancelar</button></div></div>`}

function inbox(){const me_=who(),L=Object.entries(entr).filter(([k,e])=>!e.done&&!taken.has(k)&&(e.to==me_||e.from==me_));
 if(!L.length)return"";
 return `<div class="card"><div class="lab">Entregas</div>${L.map(([k,e])=>{const inc=e.to==me_;return `<div class="it"><div class="g"><b>${N(e.qty)}× ${E(e.item.n)}</b>${qualTag(e.item)}<br><span class="dim">${inc?(e.back?"devolvido por "+E(P[e.from]):"de "+E(P[e.from])):"esperando "+E(P[e.to])} · ${N(r2(e.item.s*e.qty))} slots</span>${e.item.desc?`<div class="it-desc">${E(e.item.desc)}</div>`:""}</div><div class="col">${inc?`<button class="p" data-a="acc" data-id="${E(k)}">Aceitar</button>${e.back?"":`<button data-a="rej" data-id="${E(k)}">Recusar</button>`}`:e.back?"":`<button data-a="undo" data-id="${E(k)}">Cancelar</button>`}</div></div>`}).join("")}</div>`}

function saquePlayer(){
 const S=grp.saque||[];if(!grp.saqueOn||!S.length)return"";
 return `<div class="card loot-on"><div class="lab">Saque disponível</div><p class="dim" style="margin:2px 0 6px">Itens encontrados na cena. Pegue o que couber na sua mochila.</p>
 ${S.map(i=>{const hd=healDie(i.n),um=uMeta(i);return `<div class="it ${rar(i)}${i.c=="unica"&&um?" un-u":""}"${uStyle(i)}>${ic(i)}<div class="g"><b>${E(i.n)}</b> <span class="tag">×${N(i.q)}</span>${uTags(i)}${qualTag(i)}${i.ov?'<span class="tag ovf">SACIA+</span>':""}${hd?`<span class="tag">cura 1d${hd} PV</span>`:""}<br><span class="dim">${N(i.s)} slot${i.s==1?"":"s"}${i.q>1?" · "+N(r2(i.s*i.q))+" no total":""}</span>${i.desc?`<div class="it-desc">${E(i.desc)}</div>`:""}<div>${i.fo?`<span class="tag">+${N(i.fo)} fome</span>`:""}${i.se?`<span class="tag">+${N(i.se)} sede</span>`:""}${i.v?`<span class="tag">${N(i.v*i.q)} sucata</span>`:""}</div></div><div class="col">${i.q>1?`<button class="p" data-a="loot1" data-id="${E(i.id)}">Pegar 1</button><button data-a="loota" data-id="${E(i.id)}">Pegar ×${N(i.q)}</button>`:`<button class="p" data-a="loot1" data-id="${E(i.id)}">Pegar</button>`}</div></div>`}).join("")}</div>`}

function saqueMaster(){
 const S=grp.saque||[],on=!!grp.saqueOn;
 return `<div class="card${on?" loot-on":""}"><div class="row"><div class="g"><div class="lab">Caixa de saque (${S.length})</div><span class="dim">${on?"Aberta · jogadores podem pegar":"Fechada · só você vê"}</span></div><button data-a="sqtog" class="${on?"p":""}">${on?"Aberta":"Fechada"}</button></div>
 ${S.map(i=>{const hd=healDie(i.n),um=uMeta(i);return `<div class="it ${rar(i)}${i.c=="unica"&&um?" un-u":""}"${uStyle(i)}>${ic(i)}<div class="g"><b>${E(i.n)}</b> <span class="tag">×${N(i.q)}</span>${uTags(i)}${qualTag(i)}${i.ov?'<span class="tag ovf">SACIA+</span>':""}${hd?`<span class="tag">cura 1d${hd} PV</span>`:""}<br><span class="dim">${N(i.s)} slot${i.s==1?"":"s"}${i.q>1?" · "+N(r2(i.s*i.q))+" no total":""}</span>${i.desc?`<div class="it-desc">${E(i.desc)}</div>`:""}<div>${i.fo?`<span class="tag">+${N(i.fo)} fome</span>`:""}${i.se?`<span class="tag">+${N(i.se)} sede</span>`:""}${i.v?`<span class="tag">${N(i.v*i.q)} sucata</span>`:""}</div></div><div class="col"><div class="two"><button data-a="sq+" data-id="${E(i.id)}" aria-label="Aumentar">+</button><button data-a="sq-" data-id="${E(i.id)}" aria-label="Diminuir">−</button></div><button data-a="sqx" data-id="${E(i.id)}">Remover</button></div></div>`}).join("")||`<p class="dim" style="margin:8px 0 0">Vazia. Use "Mandar pro saque" acima para adicionar itens.</p>`}
 ${S.length?`<button data-a="sqclr" style="width:100%;margin-top:6px">Esvaziar saque</button>`:""}</div>`}

/* --- barras de atributos do personagem --- */
function barRow(lab,cur,max,kind,id,meta){
 const pc=max>0?Math.min(100,cur/max*100):0;
 const bk=(id||"")+"|"+kind,prev=barPrev[bk];
 barPrev[bk]=pc;
 const trail=typeof prev==="number"&&prev>pc+0.5?`<s class="btrail" style="width:${prev}%" data-to="${pc}"></s>`:"";
 const danger=cur<=0, warn=pc<=30&&kind=="so"||pc<30, over=cur>max&&(kind=="fo"||kind=="se"||kind=="so");
 const bg=over?(kind=="so"?"linear-gradient(90deg,#5b8ad6,var(--gold))":"linear-gradient(90deg,var(--ok),var(--gold))"):warn?"var(--red)":kind=="pv"?"var(--ok)":kind=="so"?"#6284c4":"var(--acc)";
 return `<div class="attr${over?" overfeed":""}${kind=="so"?" wide":""}"><div class="row"><span class="lab g"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-${kind}"/></svg>${lab}${meta?` <em class="sl-meta">${meta}</em>`:""}</span><b>${N(cur)} / ${N(max)}${over?` <em class="ovp">+${N(r2(cur-max))}</em>`:""}</b></div>
  <div class="bar ${danger?"full":""}" style="--cap:${Math.max(1,Math.round(max))}">${trail}<i style="width:${pc}%;background:${bg}"></i><b></b></div>
  ${id?`<div class="two" style="margin-top:6px"><button data-a="${kind}-" data-id="${id}">−</button><button data-a="${kind}+" data-id="${id}">+</button></div>`:""}</div>`}

function warns(d,id){if(!d)return[];const w=[];
 [["pv",maxOf(d,id,"pvMax"),"Ferido","Caído"],["est",maxOf(d,id,"estMax"),"Abalado","Em colapso"],["fome",maxOf(d,id,"fomeMax"),"Com fome","Faminto"],["sede",maxOf(d,id,"sedeMax"),"Com sede","Desidratado"]].forEach(([k,max,low,zero])=>{const v=d[k]??max;if(!max)return;if(v<=0)w.push(zero);else if(v/max<.3)w.push(low)});
 const sl=sleepState(d,id);
 if(sl.rawLv>=3)w.push("Delírio ("+sl.awake+"h)");
 else if(sl.rawLv==2)w.push(sl.awake>=24?"Virado ("+sl.awake+"h)":"Virado");
 else if(sl.rawLv==1)w.push("Com sono");
 if(isOver(d))w.push("Sobrecarregado");
 if(grp.clima=="cinzas"&&!hasGasMask(d))w.push("Sem máscara (Cinzas)");
 return w}
function buffs(d,id){if(!d)return[];const b=[];
 const fm=maxOf(d,id,"fomeMax"),sm=maxOf(d,id,"sedeMax"),som=maxOf(d,id,"sonoMax");
 if((d.fome??fm)>fm)b.push("Muito saciado");
 if((d.sede??sm)>sm)b.push("Bem hidratado");
 if((d.sono??som)>som)b.push("Bem descansado");
 if((d.stim||0)>0)b.push("Estimulado "+Math.round(d.stim)+"h");
 return b}

function statusCard(d,m){
 const wid=who();
 const foMax=maxOf(d,wid,"fomeMax"), seMax=maxOf(d,wid,"sedeMax"), soMax=maxOf(d,wid,"sonoMax");
 const pvMax=maxOf(d,wid,"pvMax"), estMax=maxOf(d,wid,"estMax");
 const fome=d.fome??foMax, sede=d.sede??seMax, sono=d.sono??soMax, pv=d.pv??0, est=d.est??0;
 const sl=sleepState(d,wid),slv=sl.effLv;
 const slMeta=sl.stim>0?`Estim. ${sl.stim}h`+(sl.awake?` · ${sl.awake}h acord.`:``):sl.awake>0?`${sl.awake}h acord. · ${sl.lab}`:sl.lab;
 const cs=condsOf(d),infSt=infStageOf(cs),ccls=[...new Set(cs.map(condBase).filter(x=>CONDS[x]))].map(x=>"sc-"+x).join(" ")+(infSt?" sc-inf-"+infSt:"")+(slv?" sc-sono-"+Math.min(2,slv):"")+(d.pv!=null&&pv<=0?" sc-down":"");
 const ws=warns(d,wid),bs=buffs(d,wid);
 return `<div class="card status-card ${ccls}">${av(wid,"ph")}<div class="lab">${E(P[wid])}</div>${d.pv!=null&&pv<=0?'<div class="stamp">Abatido</div>':""}${d.est!=null&&estMax&&est<=0?'<div class="stamp b">Em colapso</div>':""}
  ${ws.length||bs.length?`<div class="warns" role="status">${ws.map(x=>`<span>${x}</span>`).join("")}${bs.map(x=>`<span class="buff">${x}</span>`).join("")}</div>`:""}
  ${cs.length?`<div class="cond-tags">${cs.map(c=>{const b=condBase(c);return `<span class="ctag${CONDS[b]?" ct-"+b:""}">${E(condLabel(c))}${m?` <button type="button" data-a="cdel" data-id="${E(c)}" aria-label="Remover condição">×</button>`:""}</span>`}).join("")}</div>`:""}
  ${(()=>{
   const icl=infClockOf(d);
   if(!icl)return "";
   const pc=icl.max>0?Math.min(100,icl.days/icl.max*100):100;
   return `<div class="inf-clk">
    <div class="row"><span class="lab g" style="font-size:11px"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-bio"/></svg> Relógio de Infecção · Estágio ${ROM[icl.stage]}</span><b>${icl.stage>=3?"CRÍTICO":`Dia ${icl.days}/${icl.max}`}</b></div>
    ${icl.stage<3?`<div class="bar" style="height:10px;--cap:${icl.max}"><i style="width:${pc}%;background:${pc>=75?"var(--red)":"#5b9928"}"></i><b></b></div>`:""}
    <div class="dim" style="font-size:11px;margin-top:3px">${icl.stage>=3?"Estágio crítico atingido.":icl.held?"Estabilizado hoje (não avança na virada do dia).":`Faltam ${Math.max(1,icl.max-icl.days)} dia(s) para Estágio ${ROM[icl.stage+1]}. Use Antibiótico/Antisséptico para atrasar.`}</div>
   </div>`;
  })()}
  ${(()=>{
   const trs=Array.isArray(d.tracos)?d.tracos:[];
   if(!trs.length)return "";
   return `<div class="tr-tags">${trs.map(x=>`<span class="tr-pill tr-${x.t||"traco"}" title="${E(x.d||"")}"><b>${E(TRACO_TYPES[x.t]||"Traço")}:</b> ${E(x.n)}${m?` <button type="button" data-a="trdel" data-id="${E(x.id)}" aria-label="Remover">×</button>`:""}</span>`).join("")}</div>`;
  })()}
  ${SMEV.ecgStrip(d,wid)}
  <div class="attr-grid" style="clear:both">
   ${barRow("PV",pv,pvMax,"pv",wid)}
   ${barRow("Estabilidade",est,estMax,"est",wid)}
   ${barRow("Fome",fome,foMax,"fo",wid)}
   ${barRow("Sede",sede,seMax,"se",wid)}
   ${barRow("Sono",sono,soMax,"so",wid,slMeta)}
  </div>${m?'<button data-a="fill" style="width:100%;margin-top:8px">Encher fome, sede e sono</button>':swatches()}</div>`}

/* --- visão geral resumida do mestre --- */
function masterAlerts(){
 const alerts=[];
 for(const k of Object.keys(P)){
  const d=plain[k];if(!d)continue;
  const ws=warns(d,k);
  if(ws.length)alerts.push({t:`${P[k]}: ${ws.join(", ")}`,a:"sel",id:k,cls:"red"});
 }
 const rdy=SMOF.readyCount();
 if(rdy)alerts.push({t:`Oficina: ${rdy} lote${rdy==1?"":"s"} pronto${rdy==1?"":"s"}`,a:"tab",id:"ofic",cls:"gold"});
 const stock={...(grp.ammoStock||{})};
 for(const[k,d]of Object.entries(plain)){
  if(!d)continue;
  const m={};for(const it of(d.items||[])){if(it.c=="muni"&&it.q>0)m[it.n]=(m[it.n]||0)+it.q}
  stock[k]=m;
 }
 const totM={};
 for(const m of Object.values(stock)){if(!m)continue;for(const[nm,q]of Object.entries(m))totM[nm]=(totM[nm]||0)+q}
 const lowM=Object.entries(totM).filter(([,q])=>q>0&&q<10).map(([nm,q])=>`${nm} (${q})`);
 if(lowM.length)alerts.push({t:`Munição acabando: ${lowM.slice(0,3).join(", ")}${lowM.length>3?"…":""}`,a:"tab",id:"ofic",cls:"warn"});
 if(!alerts.length)return "";
 return `<div class="card al-card"><div class="lab">Alertas da mesa (${alerts.length})</div><div class="al-list">${alerts.map(x=>`<button class="al-item al-${x.cls}" data-a="${x.a}" data-id="${E(x.id)}"><i>●</i><span class="g">${E(x.t)}</span></button>`).join("")}</div></div>`;
}
function masterOverview(){
 const rows=Object.keys(P).map(k=>{
  const d=plain[k];
  if(!d)return`<button class="ov-row${k==sel?" on":""}" data-a="sel" data-id="${k}">${av(k,"mini")}<span class="g"><b>${E(P[k])}</b></span><span class="dim">${docs[k]?"Trancada":"Sem ficha"}</span></button>`;
  const pvM=maxOf(d,k,"pvMax"),esM=maxOf(d,k,"estMax"),foM=maxOf(d,k,"fomeMax"),seM=maxOf(d,k,"sedeMax"),soM=maxOf(d,k,"sonoMax");
  const pv=d.pv??0,es=d.est??0,fo=d.fome??foM,se=d.sede??seM,so=d.sono??soM,sl=tot(d).s,cap=d.cap||1;
  const bad=(v,m)=>m>0&&(v<=0||v/m<.3);
  const soBad=soM>0&&(so<=0||so/soM<=.3);
  const cs=condsOf(d),ov=isOver(d),hasWarn=warns(d,k).length>0||cs.length>0;
  return `<button class="ov-row${k==sel?" on":""}${hasWarn?" warn":""}" data-a="ovopen" data-id="${k}">
   ${av(k,"mini")}<div class="g"><div class="ov-top"><b>${E(P[k])}</b>${ov?'<em class="ov-c">Peso</em>':""}${so<=0?'<em class="ov-c ct-exausto">Virado</em>':""}${fo>foM||se>seM||so>soM?'<em class="ov-c buff">'+(so>soM&&!(fo>foM||se>seM)?"Descansado":"Saciado")+'</em>':""}${cs.slice(0,2).map(c=>{const b=condBase(c);return `<em class="ov-c${CONDS[b]?" ct-"+b:""}">${E(condLabel(c))}</em>`}).join("")}${cs.length>2?`<em class="ov-c">+${cs.length-2}</em>`:""}</div>
   <div class="ov-st"><span class="${bad(pv,pvM)?"red":""}">PV ${N(pv)}/${N(pvM)}</span><span class="${bad(es,esM)?"red":""}">EST ${N(es)}/${N(esM)}</span><span class="${fo>foM?"ok":bad(fo,foM)?"red":""}">FOM ${N(fo)}/${N(foM)}</span><span class="${se>seM?"ok":bad(se,seM)?"red":""}">SED ${N(se)}/${N(seM)}</span><span class="${so>soM?"ok":soBad?"red":""}">SON ${N(so)}/${N(soM)}</span><span class="${ov?"red":""}">SL ${N(sl)}/${N(cap)}</span></div></div></button>`;
 }).join("");
 const openIds=Object.keys(P).filter(k=>plain[k]);
 const gaOpts=allModels().slice(0,120);
 const gaBlock=openIds.length?`<details class="m-list grp-act" data-dk="grp-act"><summary>Ações em grupo (${[...gaSel].filter(k=>plain[k]).length}/${openIds.length})</summary>
  <div class="chips" style="margin-top:6px"><button data-a="gaall">Todos</button><button data-a="ganone">Nenhum</button>${openIds.map(k=>`<button data-a="gatog" data-id="${k}" class="${gaSel.has(k)?"on":""}">${av(k,"mini")}${P[k]}</button>`).join("")}</div>
  <div class="chips">${[["pv","PV"],["est","EST"],["fome","Fome"],["sede","Sede"],["sono","Sono"]].map(([k,l])=>`<button data-a="gastat" data-id="${k}" class="${gaStat==k?"on":""}">${l}</button>`).join("")}</div>
  <div class="row">${[-5,-2,-1,1,2,5].map(v=>`<button class="g ${v<0?"low":""}" data-a="gaap" data-id="${v}">${v>0?"+"+v:"−"+Math.abs(v)}</button>`).join("")}</div>
  <div class="row" style="margin-top:8px"><select data-ga="cond" aria-label="Condição em grupo" class="g">${Object.entries(CONDS).map(([k,v])=>`<option value="${k}" ${gaCond==k?"selected":""}>${E(v.l)}</option>`).join("")}</select><button data-a="gacadd">Aplicar</button><button data-a="gacrem">Remover</button></div>
  <div class="row" style="margin-top:6px"><select data-ga="item" aria-label="Item para o grupo" class="g"><option value="">Dar item aos selecionados…</option>${gaOpts.map(m=>`<option value="${E(m.id)}" ${gaItem==m.id?"selected":""}>${E(m.n)} (${N(m.s)} sl)</option>`).join("")}</select><button class="p" data-a="gaitem" style="width:auto">Enviar 1×</button></div>
 </details>`:"";
 return `<div class="card ov-card"><div class="row"><div class="lab g">Resumo do grupo</div><span class="dim" style="font-size:11px">Toque para abrir</span></div><div class="ov-list">${rows}</div>${gaBlock}</div>`;
}

function bagListHtml(d,m){
 const ord=Object.keys(CAT),nq=SMICON.norm(bagSearch);
 const its=(d.items||[]).filter(i=>{
  if(cat=="_eq"&&!i.eq&&!i.worn)return false;
  else if(cat=="_use"&&!isConsumable(i))return false;
  else if(cat!="all"&&cat!="_eq"&&cat!="_use"&&i.c!=cat)return false;
  if(nq&&!SMICON.norm(i.n).includes(nq)&&!SMICON.norm(i.desc||"").includes(nq)&&!SMICON.norm(CAT[i.c]||"").includes(nq))return false;
  return true;
 }).sort((a,b)=>((b.eq||b.worn)?1:0)-((a.eq||a.worn)?1:0)||ord.indexOf(a.c)-ord.indexOf(b.c)||a.n.localeCompare(b.n,"pt-BR"));
 const sl=sleepState(d,who());
 const showGhost=(!m||fxPrev)&&sl.effLv>=2&&Date.now()>ghostOffUntil&&cat=="all"&&!nq;
 const gi=showGhost?GHOST_ITEMS[ghostIdx%GHOST_ITEMS.length]:null;
 const ghost=gi?`<div class="it it-ghost" data-a="ghost" role="button" tabindex="0"><svg class="ico" aria-hidden="true"><use href="#i-${gi.ic}"/></svg><div class="g"><b>${E(gi.n)}</b> <span class="tag">×?</span><br><span class="dim">0 slots · ???</span><div class="it-desc">${E(gi.desc)}</div></div></div>`:"";
 return ghost+(its.map(i=>itm(i,m)+(snd&&snd.id==i.id?sendBox(i):"")).join("")||`<p class="dim">${nq?`Nenhum item para "${E(bagSearch)}".`:"Nenhum item."}</p>`);
}
function prepCard(d){
 const its=d.items||[];
 const hasFilter=its.some(i=>/filtro de agua/.test(SMICON.norm(i.n))&&i.q>0);
 const cookables=its.filter(i=>i.c=="alim"&&!i.ov&&i.fo>0&&i.q>0&&!/quente/.test(SMICON.norm(i.n)));
 const hasCoffee=its.some(i=>SMICON.norm(i.n)=="cafe"&&i.q>0);
 const hasWater=its.some(i=>SMICON.norm(i.n)=="agua"&&i.q>0);
 const hasEmptyBottle=its.some(i=>SMICON.norm(i.n)=="garrafa vazia"&&i.q>0);
 const acts=[];
 if(hasFilter&&(hasEmptyBottle||hasWater))acts.push(`<button data-a="prepw">Purificar água (+2 sede · SACIA+)</button>`);
 if(hasCoffee&&hasWater)acts.push(`<button data-a="prepc">Preparar café quente (+3 sono · SACIA+)</button>`);
 for(const c of cookables.slice(0,4))acts.push(`<button data-a="prepm" data-id="${E(c.id)}">Aquecer ${E(c.n)} (+${N(c.fo+1)} fome · SACIA+)</button>`);
 if(!acts.length)return "";
 return `<div class="card"><details class="m-list" data-dk="bag-prep" style="border:0;margin:0;padding:0"><summary>Cozinha e Preparo (${acts.length} opções)</summary>
  <p class="dim" style="margin:6px 0;font-size:12px">Prepare refeições quentes ou purifique água (na cozinha da base ou no acampamento).</p>
  <div class="chips">${acts.join("")}</div>
 </details></div>`;
}
function bag(d,m){const t=tot(d),cap=capOf(d),pBonus=packBonusOf(d),over=t.s>cap+1e-6,full=!over&&r2(cap-t.s)<=0;
 const eqs=(d.items||[]).filter(x=>x.eq),hu=handsUsed(d),dual=eqs.length>=2;
 const worns=(d.items||[]).filter(x=>x.worn);
 const handsBar=eqs.length?`<div class="hands-bar${dual?" dual":""}"><span class="g"><b>Mãos (${hu}/2):</b> ${eqs.map(x=>E(x.n)).join(" + ")}</span>${dual?'<span class="tag gold">EMPUNHADURA DUPLA</span>':hu==1?'<span class="tag ok">+1 mão livre</span>':""}</div>`:"";
 const bodyBar=worns.length?`<div class="hands-bar"><span class="g"><b>Corpo (${worns.length}):</b> ${worns.map(x=>{const du=durOfItem(x);return E(x.n)+(du?` (${du.cur}/${du.max})`:"")}).join(" · ")}</span>${pBonus?`<span class="tag ok">+${pBonus} slots</span>`:""}</div>`:"";
 return `${m?"":saquePlayer()}${inbox()}<div class="card ${over||full?"full":""}"><div class="row"><span class="lab g">Mochila</span><b>${N(t.s)} / ${N(cap)} slots</b></div>
 ${slots(d)}
 ${handsBar}${bodyBar}
 ${over?`<p class="red">Sobrecarregado (+${N(r2(t.s-cap))} / ${OVERLOAD} slots extras): risco de desvantagem em Agilidade e penalidade em Barulho.</p>`:full?`<p class="dim">Mochila no limite · ainda cabe até +${OVERLOAD} slots em sobrecarga de risco.</p>`:`<p class="dim">${N(r2(cap-t.s))} slots livres (+${OVERLOAD} de sobrecarga de risco)</p>`}
 <div class="stat"><div><b>+${N(t.fo)}</b><span>Enche fome</span></div><div><b>+${N(t.se)}</b><span>Enche sede</span></div><div><b>${N(t.v)}</b><span>Sucata</span></div></div></div>
 ${prepCard(d)}<input data-bs placeholder="Buscar na mochila (nome, efeito…)" value="${E(bagSearch)}" autocomplete="off">
 ${chips(d)}<div id="bag-list">${bagListHtml(d,m)}</div>${hist(d)}`}

function hist(d){const h=[...(d.h||[])].reverse().slice(0,30);if(!h.length)return"";
 return `<div class="card"><div class="lab">Histórico</div>${h.map(x=>`<div class="cod"><span class="g">${E(x.x)}</span><span class="dim">${E(new Date(x.t).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}))}</span></div>`).join("")}</div>`}

/* grava o grupo conferindo o estado mais recente; fn devolve o novo estado ou um texto de erro */
async function txG(fn){const r=fn(grp);if(typeof r=="string"){say(r);return false}
 grp=r;applyDia();draw();let ok=false,err=null;
 await enq(async()=>{const ref=db.doc("group/main"),cur=ref.get?await ref.get():null,has=cur&&cur.exists,base=has?{...grp0(),...cur.data()}:grp,x=has?fn(base):base;
  if(typeof x=="string"){err=x;grp=base;return}await ref.set(x);grp=x;ok=true});
 if(err){say(err);draw()}return ok}

function equipeCard(m){
 return `${m?`<div class="card"><div class="lab">Nome do grupo</div><div class="row"><input id="g-gn" data-g="gn" maxlength="40" placeholder="Nome do grupo" value="${E(g.gn===undefined?GN():g.gn)}"><button class="p" data-a="gname" style="width:auto">Salvar</button></div></div>`:""}
 <div class="card"><div class="lab">Equipe e cargos</div>${m?`<p class="dim">O cargo decide que nível de munição cada um fabrica na Oficina e quanto desconto tem.</p>`:""}
 ${Object.keys(P).map(k=>{const c=SMOF.cargoOf(k),C=CARGOS[c];return `<div class="cod">${av(k,"mini")}<div class="g"><b>${E(P[k])}</b><br><span class="dim">${E(C.x)}</span></div>${m?`<select data-cargo="${k}" aria-label="Cargo de ${E(P[k])}" style="width:auto;max-width:44%">${Object.entries(CARGOS).map(([id,v])=>`<option value="${id}" ${id==c?"selected":""}>${E(v.l)}</option>`).join("")}</select>`:`<span class="tag gold">${E(C.l)}</span>`}</div>`}).join("")}${m?`<button data-a="resetcargos" style="width:100%;margin-top:8px">Voltar todos para Membro</button>`:""}</div>`}

function gv(m){const L=[...(grp.log||[])].reverse(),V=grp.veic||[];
 const h=typeof grp.hora==="number"?grp.hora:14,cl=CLIMAS[grp.clima]?grp.clima:"limpo";
 const tempoCard=m?`<div class="card"><div class="lab">Tempo e clima</div><p class="dim">Muda a estética e o áudio do site de todos em tempo real.</p>
  <div class="env-now"><b>Dia ${SMRADIO.dia}</b> · <span>${fmtH(h)} (${todLab(h)})</span> · <span>${CLIMAS[cl]}</span></div>
  <div class="row" style="margin-top:6px"><button data-a="dia-" aria-label="Voltar um dia">−Dia</button><input id="g-dia" data-g="dia" inputmode="numeric" aria-label="Dia da campanha" style="text-align:center" value="${E(g.dia===undefined?SMRADIO.dia:g.dia)}"><button data-a="dia+" aria-label="Avançar um dia">+Dia</button><button data-a="dia">Salvar</button></div>
  <div class="row" style="margin-top:6px"><button class="g" data-a="hr" data-id="-1">−1h</button><button class="g" data-a="hr" data-id="1">+1h</button><button class="g" data-a="hr" data-id="3">+3h</button><button class="g" data-a="hr" data-id="6">+6h</button></div>
  <div class="chips" style="margin-top:6px">${[["Amanhecer",6],["Manhã",9],["Tarde",14],["Entardecer",18],["Noite",22],["Madrugada",2]].map(([l,v])=>`<button data-a="hrset" data-id="${v}" class="${h==v?"on":""}">${l} ${fmtH(v)}</button>`).join("")}</div>
  <div class="lab" style="margin-top:6px">Clima</div>
  <div class="chips">${Object.entries(CLIMAS).map(([k,l])=>`<button data-a="wx" data-id="${k}" class="${cl==k?"on":""}">${l}</button>`).join("")}</div>
  <div class="row" style="margin-top:6px"><button class="g${grp.blackout?" p":""}" data-a="blk">${grp.blackout?"Apagão: ATIVO (Religar luz)":"Modo Apagão (Lanterna)"}</button></div>
  <button class="p" data-a="newday" style="width:100%;margin-top:6px">Virar o dia (−1 fome, sede e sono)</button></div>
  <div class="card camp-card"><div class="lab">Acampamento e sono</div><p class="dim">Controla horas de sono, fogueira, revezamento de vigília, sonhos/pesadelos e interrupções na madrugada.</p>
   <div class="chips">${[[2,"2h Cochilo"],[4,"4h Curto"],[6,"6h Normal"],[8,"8h Completo"]].map(([v,l])=>`<button data-a="camph" data-id="${v}" class="${camp.h==v?"on":""}">${l}</button>`).join("")}</div>
   <div class="chips">${Object.entries(CAMP_Q).map(([k,v])=>`<button data-a="campq" data-id="${k}" class="${camp.q==k?"on":""}">${v.l}</button>`).join("")}<button data-a="campf" class="${camp.fire?"on fire-on":""}"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-fire"/></svg> Fogueira</button></div>
   <div class="lab" style="margin-top:4px;font-size:11px">Turnos (toque p/ alternar: Dormiu → Meio turno → Vigília)</div>
   <div class="camp-roles">${Object.keys(P).map(k=>{const rl=camp.roles[k]||"sleep",lb=rl=="watch"?"Vigília":rl=="half"?"Meio turno":"Dormiu";return `<button data-a="campv" data-id="${k}" class="cr-${rl}">${av(k,"mini")}<span class="g"><b>${P[k]}</b><small>${lb}</small></span></button>`}).join("")}</div>
   <p class="dim" style="margin:6px 0 8px;font-size:12px">${(()=>{const base=camp.h==2?1:camp.h==4?2:camp.h==6?4:5,qm=CAMP_Q[camp.q]?.m||0,fb=camp.fire?1:0,g=Math.max(camp.h>=4?1:0,base+qm)+fb;return`Dormiu: +${g} sono${camp.fire?" (fogueira: risco de luz/fumaça)":""}${camp.q=="abrigo"&&camp.h>=6?" · +1 EST · pode virar Bem descansado":""}${camp.h>=6?" · −1 fome/sede":""}. Meio turno: +${Math.max(1,Math.floor(g/2))} sono.`})()}</p>
   <div class="row"><button class="p g" data-a="campgo">Descansar (+${camp.h}h)</button><button class="camp-amb" data-a="campamb"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-warn"/></svg> Interromper</button></div></div>
  `:"";
 const cenasCard=m?`<div class="card live-card"><div class="lab">Cenas e eventos ao vivo</div><p class="dim">Dispara efeitos cinematográficos sincronizados na tela dos jogadores na hora.</p>
   <div class="chips">${[["eas","Transmissão"],["chapter","Capítulo"],["siren","Alarme / Horda"],["whisper","Sussurro privado"]].map(([k,l])=>`<button data-a="evtype" data-id="${k}" class="${evF.type==k?"on":""}">${l}</button>`).join("")}</div>
   ${evF.type=="whisper"?`<div class="lab" style="font-size:11px;margin-top:4px">Só este sobrevivente vai ver e ouvir</div><div class="chips">${Object.keys(P).map(k=>`<button data-a="evto" data-id="${k}" class="${evF.to==k?"on":""}">${av(k,"mini")}${P[k]}</button>`).join("")}</div><div class="chips">${["Alguém chamou seu nome lá fora…","Você jura que a sombra se mexeu.","Um calafrio sobe pela sua nuca."].map((p,idx)=>`<button data-a="evpre" data-id="${idx}">${E(p.slice(0,22))}…</button>`).join("")}</div>`:`<input data-ev="title" maxlength="60" placeholder="${evF.type=="chapter"?"Título (ex.: CAPÍTULO IV)":evF.type=="siren"?"Alerta (ex.: HORDA NA PORTA)":"Cabeçalho (ex.: SINAL DE EMERGÊNCIA)"}" value="${E(evF.title)}">`}
   <textarea data-ev="text" maxlength="260" rows="2" placeholder="${evF.type=="whisper"?"Mensagem secreta que só ele vai ver…":evF.type=="chapter"?"Subtítulo do episódio (ex.: O Hospital Abandonado)":evF.type=="siren"?"Descrição do perigo…":"Texto da transmissão que vai ser datilografado ao vivo…"}">${E(evF.text)}</textarea>
   <button class="p" data-a="evgo" style="width:100%">${evF.type=="whisper"?"Enviar sussurro só para "+E(P[evF.to]||""):evF.type=="chapter"?"Exibir cartão de capítulo":evF.type=="siren"?"Disparar alarme na mesa":"Transmitir ao vivo"}</button>
   <div class="lab" style="margin-top:12px">Cronômetro de pressão (todos veem)</div>
   <input data-ev="tlab" maxlength="44" placeholder="Motivo (ex.: Horda arrombando a porta)" value="${E(evF.tlab)}">
   <div class="chips">${[[30,"30s"],[60,"1 min"],[120,"2 min"],[300,"5 min"]].map(([s,l])=>`<button data-a="tmgo" data-id="${s}">${l}</button>`).join("")}${grp.timer&&grp.timer.end>Date.now()?`<button data-a="tmstop" class="low">Parar</button>`:""}</div>
  </div>`:"";
 const eqpBlock=`<div class="card" style="text-align:center"><svg class="sig" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6C19 6 11 15 11 27c0 7 3 12 8 15v8h6v-4h4v4h6v-4h4v4h6v-8c5-3 8-8 8-15C53 15 45 6 32 6z"/><circle cx="23" cy="28" r="5"/><circle cx="41" cy="28" r="5"/><path d="M32 34l-3.5 7h7zM3 20a40 40 0 0 0 0 24M8 25a28 28 0 0 0 0 14M61 20a40 40 0 0 1 0 24M56 25a28 28 0 0 1 0 14"/></svg><h2>${E(GN())}</h2><div class="dim">SUCATA DO GRUPO</div><div class="big ${saldo()<0?"red":""}">${N(saldo())}</div></div>
 ${equipeCard(m)}
 <div class="card"><div class="lab">Anotações</div>${m||canPay(me)?`<input id="g-t" data-g="t" placeholder="Ex.: Compramos perna de metal" value="${E(g.t)}"><div class="row"><input id="g-v" data-g="v" placeholder="Valor (10 mil)" value="${E(g.v)}"><select id="g-k" data-g="k"><option value="-" ${g.k=="-"?"selected":""}>Gasto</option><option value="+" ${g.k=="+"?"selected":""}>Ganho</option></select></div><button class="p" data-a="la" style="width:100%">Registrar</button>`:""}
 ${L.filter(x=>m||grp.arvLib||!String(x.id).startsWith("arv-")).map(x=>`<div class="it"><div class="g">${E(x.t)}</div><b class="${x.v<0?"red":"ok"}">${x.v<0?"−":"+"}${N(Math.abs(x.v))}</b>${m?`<button data-a="lx" data-id="${E(x.id)}" aria-label="Remover">×</button>`:""}</div>`).join("")||`<p class="dim">Nenhuma anotação ainda.</p>`}</div>`;
 const baseBlock=SMARV.card()+SMBASE.baseChestCard(m)+SMBASE.vehiclesCard(m);
 const facBlock=SMBASE.factionsCard(m);
 if(!m){
  return `<div class="chips">
   <button data-a="gtabp" data-id="eqp" class="${gtabP=="eqp"?"on":""}">Sucata & Equipe</button>
   <button data-a="gtabp" data-id="base" class="${gtabP=="base"?"on":""}">Base & Veículos</button>
   <button data-a="gtabp" data-id="fac" class="${gtabP=="fac"?"on":""}">Facções (${(grp.faccoes||[]).length})</button>
  </div>${gtabP=="base"?baseBlock:gtabP=="fac"?facBlock:eqpBlock}`;
 }
 return `<div class="chips">
  <button data-a="gtab" data-id="eqp" class="${gtab=="eqp"?"on":""}">Sucata & Equipe</button>
  <button data-a="gtab" data-id="base" class="${gtab=="base"?"on":""}">Base & Veículos</button>
  <button data-a="gtab" data-id="fac" class="${gtab=="fac"?"on":""}">Facções (${(grp.faccoes||[]).length})</button>
  <button data-a="gtab" data-id="tempo" class="${gtab=="tempo"?"on":""}">Tempo & Acamp.</button>
  <button data-a="gtab" data-id="cenas" class="${gtab=="cenas"?"on":""}">Cenas ao Vivo</button>
 </div>${gtab=="base"?baseBlock:gtab=="fac"?facBlock:gtab=="tempo"?tempoCard:gtab=="cenas"?cenasCard:eqpBlock}`}


/* --- afetos com status Vivo / Desaparecido / Morto --- */
const AFL=["Odeia","Detesta","Não suporta","Não gosta","Desconfia","Neutro","Simpatiza","Gosta","Gosta muito","Adora","Ama"];
function otherCountForAf(name,st){
 if(!master)return 0;
 const nk=SMICON.norm(name);let n=0;
 for(const k of Object.keys(P)){
  if(k==sel||!plain[k])continue;
  if((plain[k].af||[]).some(y=>SMICON.norm(y.n)==nk&&(y.st||"vivo")!=st))n++;
 }
 return n;
}
function afv(d){
 checkAfReveal();
 const L=[...(d.af||[])].sort((a,b)=>b.v-a.v||a.n.localeCompare(b.n,"pt-BR"));
 return `<div class="card"><div class="lab">Pontos de afeto</div><p class="dim">De -5 (odeia) a +5 (ama). Só o dono da ficha e o mestre veem.</p>
 <input data-g="an" maxlength="60" placeholder="Nome da pessoa" value="${E(g.an||"")}"><textarea data-g="ad" maxlength="600" rows="3" placeholder="Motivo (opcional)">${E(g.ad||"")}</textarea>
 <button class="p" data-a="afadd" style="width:100%">Adicionar pessoa</button></div>
 ${L.map(x=>{
  const st=x.st=="morto"?"morto":x.st=="desap"?"desap":"vivo";
  const slam=afSlamIds.has(x.id)?" af-slam":"";
  const others=master&&st!="vivo"?otherCountForAf(x.n,st):0;
  return `<div class="card af-card af-${st}${slam}">
   ${st=="morto"?`<div class="af-stamp morto" aria-label="Morto">† MORTO</div>`:st=="desap"?`<div class="af-stamp desap" aria-label="Desaparecido">? DESAPARECIDO</div>`:""}
   <div class="row"><b class="g af-nm">${E(x.n)}</b><span class="big af-val ${x.v<0?"red":x.v>0?"ok":""}">${x.v>0?"+":""}${x.v}</span></div>
   <div class="dim af-sub">${AFL[x.v+5]}${st=="morto"?" · Em memória":st=="desap"?" · Paradeiro desconhecido":""}</div>
   ${master?`<div class="af-st-bar">${[["vivo","Vivo"],["desap","Desaparecido"],["morto","Morto"]].map(([k,l])=>`<button data-a="afst" data-id="${E(x.id)}|${k}" class="${st==k?"on st-"+k:""}">${l}</button>`).join("")}</div>${others?`<button class="af-sync" data-a="afsync" data-id="${E(x.id)}">Marcar "${AFST[st]}" nas outras ${others} ficha${others==1?"":"s"} que conhecem ${E(x.n)}</button>`:""}`:""}
   <div class="row"><button class="g" data-a="af-" data-id="${E(x.id)}" aria-label="Diminuir afeto">−</button><button class="g" data-a="af+" data-id="${E(x.id)}" aria-label="Aumentar afeto">+</button></div>
   <textarea data-ae="${E(x.id)}" maxlength="600" rows="3" aria-label="Motivo" placeholder="${st=="morto"?"Últimas lembranças…":"Por que se sente assim?"}">${E(x.d)}</textarea>
   <button data-a="afx" data-id="${E(x.id)}">Remover</button></div>`;
 }).join("")||`<p class="dim">Ninguém adicionado ainda.</p>`}`;
}

const ATN=["Força","Agilidade","Resistência","Inteligência","Compostura"],ATI=["for","agi","res","int","com"],ATM={"Força":"for","Agilidade":"agi","Resistência":"res","Inteligência":"int","Compostura":"com","Barulho":"bar"};
const ATR={akira:[14,14,6,6,14],parke:[8,12,8,5,3],ash:[0,13,7,14,14],leo:[8,14,8,14,4],paulo:[0,8,6,6,5]};
SMCAT.ATR_BASE=ATR;
/* escala nova: 0 a +3. Fichas salvas na escala antiga (sem atrV) são convertidas ao ler. */
const atrConv=v=>v>=11?3:v>=7?2:v>=3?1:0;
const atrOf=id=>{const d=plain[id],a=d?.atr,ok=Array.isArray(a)&&a.length==5;
 if(!ok&&SMCAT.ATR[id])return SMCAT.ATR[id];
 return ok&&d.atrV==2?a:(ok?a:(SMCAT.ATR[id]||ATR[id]||[0,0,0,0,0])).map(atrConv)};
/* Perícias: não são presas a atributo. Cada perícia vai de 0 a +2. */
const PER=[
 ["porrada","Porrada","briga com as mãos e armas brancas"],
 ["arrombar","Arrombar","portas, grades e tábuas"],
 ["carga","Carga","levantar peso, arrastar um ferido"],
 ["escalada","Escalada","subir muros e prédios em ruína"],
 ["pontaria","Pontaria","armas de fogo, arco e arremesso"],
 ["furtividade","Furtividade","passar sem fazer barulho"],
 ["corrida","Corrida","correr, disparar, perseguir e fugir"],
 ["pilotagem","Pilotagem","carro, moto e barco"],
 ["imunidade","Imunidade","infecção, veneno e comida estragada"],
 ["folego","Fôlego","nadar, prender a respiração e aguentar esforço longo"],
 ["privacao","Privação","fome, sede, frio e sono"],
 ["casca","Casca Grossa","aguentar dor e ferimento"],
 ["medicina","Medicina","estancar, tratar e diagnosticar"],
 ["gambiarra","Gambiarra","mecânica, elétrica e rádio"],
 ["vasculhar","Vasculhar","achar suprimentos e pistas"],
 ["sobrevivencia","Sobrevivência","caça, água, rastros e abrigo"],
 ["nervos","Nervos","aguentar pânico e horror"],
 ["labia","Lábia","negociar, convencer e mentir"],
 ["intimidacao","Intimidação","ameaçar e impor respeito"],
 ["intuicao","Intuição","perceber perigo e mentira"]
];
const PER_PTS=12;
let perPick={},perUse="";
/* escolhas de versões anteriores (sem perV) não valem: o jogador distribui de novo */
const perOf=id=>plain[id]?.perV==2?plain[id].per||{}:{};
const perUsed=()=>Object.values(perPick).reduce((t,v)=>t+v,0);
function perChoice(){
 const d=plain[me];if(!d||(d.perOk&&d.perV==2))return"";
 const left=PER_PTS-perUsed();
 return `<div class="card"><div class="lab">Distribua ${PER_PTS} pontos (restam ${left})</div><p class="dim">Toque para pôr +1, toque de novo para +2, mais uma vez para zerar. Máximo +2 por perícia. Depois de confirmar não dá para trocar.</p>
 ${PER.map(([k,n,x])=>`<button data-a="perpick" data-id="${k}" class="${perPick[k]?"p":""}" style="width:100%;text-align:left;margin-top:6px"><b>${n}${perPick[k]?" +"+perPick[k]:""}</b><br><small>${x}</small></button>`).join("")}
 <button class="p" data-a="perok" style="width:100%;margin-top:10px" ${left==0?"":"disabled"}>Confirmar minhas perícias</button></div>`;
}
function perDice(id){
 const p=perOf(id),mine=PER.filter(([k])=>p[k]),rest=PER.filter(([k])=>!p[k]);
 const chip=([k,n])=>`<button data-a="peruse" data-id="${k}" class="${perUse==k?"on":""}">${n}${p[k]?" +"+p[k]:""}</button>`;
 return `<p class="dim" style="margin:0 0 4px">1. Toque na perícia (se for usar). 2. Toque no atributo.</p>
 <div class="chips" style="flex-wrap:wrap">${mine.map(chip).join("")||'<span class="dim">Nenhuma perícia treinada.</span>'}</div>
 <details class="m-list" data-dk="per-rest"><summary>Outras perícias (sem bônus)</summary><div class="chips" style="flex-wrap:wrap">${rest.map(chip).join("")}</div></details>`;
}
function perMaster(id){
 const p=perOf(id),d=plain[id];
 return `<div class="card"><details class="m-list" data-dk="md-per" style="border:0;margin:0;padding:0"><summary>Perícias de ${E(P[id])} (${Object.keys(p).length})${d?.perOk&&d.perV==2?"":" · jogador ainda não escolheu"}</summary>
 ${PER.map(([k,n,x])=>`<div class="cod"><div class="g"><b>${n}</b><br><span class="dim">${x}</span></div><select data-per="${k}" aria-label="${n}" style="width:auto">${[0,1,2].map(v=>`<option value="${v}" ${(p[k]||0)==v?"selected":""}>${v?"+"+v:"Não tem"}</option>`).join("")}</select></div>`).join("")}</details></div>`;
}
document.addEventListener("change",e=>{
 const k=e.target.dataset?.per;if(!k||!master)return;
 const v=+e.target.value,n=PER.find(x=>x[0]==k)[1];e.target.blur();
 mod(d=>{const per=d.perV==2?{...d.per}:{};if(v)per[k]=v;else delete per[k];if(d.perV!=2)d.perOk=false;d.per=per;d.perV=2;note(d,v?`Perícia ${n}: +${v}`:`Perdeu a perícia ${n}`)});
});
const seen=new Set();let rolls={},dm=0,npcOn=true,dtab="dice";

function dicev(id){
 const a=atrOf(id),pub=Object.values(rolls).flatMap(r=>r.l||[]);
 const L=(master?[...pub,...secRolls]:pub).sort((x,y)=>y.t-x.t).slice(0,25);
 const npc=id=="mestre",d=!npc&&plain[id],ov=!!(d&&isOver(d)),cs=d?condsOf(d):[];
 const sl=d?sleepState(d,id):{effLv:0,rawLv:0,so:5,soM:5,awake:0,stim:0},slv=sl.effLv;
 const secBtn=master?`<button data-a="sroll" class="${secRoll?"p":""}" style="width:100%;margin-bottom:8px">${secRoll?`<svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-lock"/></svg> Rolagem SECRETA (só você vê)`:`<svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-est"/></svg> Rolagem PÚBLICA (mesa vê)`}</button>`:"";
 const fmtMod=v=>v>0?"+"+v:v<0?String(v):"d20",nb=-a[1],fmtNb=nb>0?"+"+nb:nb<0?String(nb):"0";
 const eqs=!npc&&d?(d.items||[]).filter(x=>x.eq):[];
 const hu=eqs.reduce((s,x)=>s+handsOf(x),0),dual=eqs.length>=2;
 const atrIdxMap={FOR:0,AGI:1,RES:2,INT:3,COM:4};
 const wpnCard=eqs.length?`<div class="card eq-dice-card"><div class="row"><div class="lab g">${dual?"Empunhadura dupla":"Arma na mão"} (${hu}/2 mãos)</div>${dual?'<span class="tag gold">2 MÃOS ATIVAS</span>':hu==1?'<span class="tag ok">1 MÃO LIVRE</span>':""}</div>${eqs.map(i=>{
  const um=uMeta(i),ai=um&&atrIdxMap[um.atr]!=null?atrIdxMap[um.atr]:null;
  const am=ammoMatchOf(i.n);
  const amItems=am?(d.items||[]).filter(x=>x.c=="muni"&&x.q>0&&am.rx.test(SMICON.norm(x.n))):[];
  const amTotal=amItems.reduce((s,x)=>s+x.q,0),amFirst=amItems[0];
  const amBadge=am?`<span class="tag${amTotal<=5?" red":amTotal<=12?" gold":" ok"}">Munição: ×${N(amTotal)}</span>`:"";
  const fireBtns=am?(amFirst?`<div class="two"><button data-a="fire1" data-id="${E(amFirst.id)}">Atirar (−1)</button>${amFirst.q>=3?`<button data-a="fire3" data-id="${E(amFirst.id)}">Rajada (−3)</button>`:""}</div>`:"")+(amTotal<=10?`<button data-a="askmuni" data-id="${E(am.def)}">Pedir ${E(am.def)}</button>`:""):"";
  return `<div class="it ${i.c=="unica"?"un"+(um?" un-u":""):rar(i)} eq-on"${uStyle(i)}>${ic(i)}<div class="g"><b>${E(i.n)}</b> ${uTags(i)}<span class="tag hand-tag">${handsOf(i)==1?"1 MÃO":"2 MÃOS"}</span>${amBadge}${i.desc?`<div class="it-desc">${E(i.desc)}</div>`:""}</div><div class="col">${ai!=null?`<button class="p" data-a="roll" data-id="${ai}">Rolar ${um.atr}</button>`:""}${fireBtns}</div></div>`;
 }).join("")}</div>`:"";
 const top=npc?"":`${wpnCard}<div class="card"><div class="lab">Dados de ${E(P[id])}</div>${secBtn}${ov?`<div class="over-rp">Sobrecarregado (+${N(r2(tot(d).s-d.cap))} slots) — risco em Agilidade e Barulho.</div>`:""}${sl.stim>0?`<div class="over-rp stim-rp">Estimulado (${sl.stim}h restantes) — segurando o sono; rebote ao acabar.</div>`:slv>=3?`<div class="over-rp sleep-rp">DELÍRIO DE INSÔNIA (${sl.awake}h acordado) — alucinações ativas, exaustão crítica!</div>`:slv==2?`<div class="over-rp sleep-rp">Virado (${sl.awake?sl.awake+"h acordado · ":""}${N(sl.so)}/${N(sl.soM)} sono) — micro-cochilos e reflexos comprometidos.</div>`:slv==1?`<div class="over-rp sleep-rp">Sonolento (${N(sl.so)}/${N(sl.soM)} sono) — atenção reduzida.</div>`:""}${cs.length?`<div class="cond-tags" style="margin:6px 0">${cs.map(c=>{const b=condBase(c);return `<span class="ctag${CONDS[b]?" ct-"+b:""}">${E(condLabel(c))}</span>`}).join("")}</div>`:""}<div class="chips">${[["Desvantagem",-1],["Normal",0],["Vantagem",1]].map(([n,v])=>`<button data-a="dm" data-id="${v}" class="${dm==v?"on":""}">${n}</button>`).join("")}</div>
 ${perDice(id)}
 <div class="dice">${ATN.map((n,i)=>`<button data-a="roll" data-id="${i}"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-${ATI[i]}"/></svg><span>${n}</span><b>${fmtMod(a[i])}</b></button>`).join("")}<button data-a="roll" data-id="noise" class="noise"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-bar"/></svg><span>Teste de barulho</span><b>${fmtNb}</b></button></div></div>`;
 return `${npc?`<div class="card"><div class="lab">Dado de NPC</div>${secBtn}<input data-g="npc" maxlength="30" placeholder="Nome do NPC (obrigatório)" value="${E(g.npc||"")}"><p class="dim">Vantagem e desvantagem valem no d20.</p><div class="chips">${[["Desvantagem",-1],["Normal",0],["Vantagem",1]].map(([n,v])=>`<button data-a="dm" data-id="${v}" class="${dm==v?"on":""}">${n}</button>`).join("")}</div></div>`:top}
 <div class="card"><div class="lab">Outros dados</div><div class="chips">${[4,6,8,10,12,20,100].map(n=>`<button data-a="free" data-id="1d${n}">d${n}</button>`).join("")}</div><div class="row"><input class="g" data-g="dx" placeholder="Ex.: 3d6+2" value="${E(g.dx||"")}"><button class="p" data-a="free">Rolar</button></div></div>
 <div class="card"><div class="lab">Rolagens da mesa</div>${L.map(r=>`<div class="cod"><span class="ai"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-${ATM[String(r.k).split(" + ")[0]]||(String(r.k).startsWith("Cura")?"pv":"dice")}"/></svg></span><div class="g"><b>${E(r.nm?r.nm+" (NPC)":P[r.who]||"")}</b> ${E(r.k)}${r.sec?' <span class="tag sec-tag">SECRETA</span>':""}<br><span class="dim">${E(r.x)}</span></div>${r.sec&&master?`<button class="mini-b" data-a="revroll" data-id="${E(r.sid||r.t)}">Revelar</button>`:""}<span class="big">${E(r.r)}</span></div>`).join("")||`<p class="dim">Ninguém rolou ainda.</p>`}</div>`}

function pushRoll(id,e,label,cb){
 if(master&&secRoll){
  e.sec=true;e.sid=uid();
  secRolls=[e,...secRolls].slice(0,15);saveSecRolls();
  DICE.play(e,label+" · SECRETA",cb);
  return;
 }
 const l=[e,...(rolls[id]?.l||[])].slice(0,10);rolls[id]={l};seen.add(id+e.t);
 enq(()=>db.doc("rolls/"+id).set({l}));
 DICE.play(e,label,cb);
}
function roll(id,k){const a0=atrOf(id),noise=k=="noise",pk=noise?null:PER.find(x=>x[0]==perUse),pb=pk?perOf(id)[pk[0]]||0:0,mod=noise?-a0[1]:a0[+k]+pb,d=()=>1+Math.floor(Math.random()*20),a=[d()];if(dm)a.push(d());
 /* no barulho, menos é melhor, então a vantagem fica com o menor dado */
 const hi=noise?dm<0:dm>0,v=hi?Math.max(...a):Math.min(...a),r=v+mod;
 const x="d20 "+(dm?"("+a.join(", ")+") ficou "+v:v)+(mod?(mod>0?" + ":" - ")+Math.abs(mod):"")+(dm?dm>0?" · vantagem":" · desvantagem":"");
 const e={who:id,k:noise?"Barulho":ATN[+k]+(pk?" + "+pk[1]:""),x,r,a,v,s:20,t:Date.now()};
 if(!noise)perUse="";
 pushRoll(id,e,P[id],()=>{draw();if(!noise&&v==1)SMEV.tremor()})}

function freeRoll(id,txt){const m=String(txt||"").toLowerCase().replace(/\s/g,"").match(/^(\d*)d(\d+)([+-]\d+)?$/),q=m&&+(m[1]||1),n=m&&+m[2],mod=m?+(m[3]||0):0;
 if(!m||q<1||q>10||n<2||n>1000){say("Escreva assim: 2d6 ou 1d100+5 (até 10 dados).");return}
 const npc=id=="mestre",nm=npc?(g.npc||"").trim():"";
 if(npc&&!nm){say("Escreva o nome do NPC antes de rolar.");return}
 const adv=npc&&dm&&q==1&&n==20,a=[...Array(adv?2:q)].map(()=>1+Math.floor(Math.random()*n)),v=adv?(dm>0?Math.max(...a):Math.min(...a)):null,r=(adv?v:a.reduce((x,y)=>x+y,0))+mod,k=q+"d"+n+(mod?(mod>0?"+":"")+mod:"");
 const e={who:id,k,x:"saiu "+a.join(", ")+(adv?" · ficou "+v+(dm>0?" (vantagem)":" (desvantagem)"):""),r,a,s:n,...(adv?{v}:{}),...(npc?{nm}:{}),t:Date.now()};
 pushRoll(id,e,nm||P[id],draw)}


function searchHtml(q){
 const nq=SMICON.norm(q);if(!nq)return"";
 const hits=allModels().filter(m=>SMICON.norm(m.n).includes(nq)||SMICON.norm(CAT[m.c]||"").includes(nq)||SMICON.norm(m.desc||"").includes(nq)).slice(0,8);
 if(!hits.length)return`<div class="dim ms-empty">Nenhum modelo encontrado.</div>`;
 return hits.map(m=>`<button type="button" data-a="pickm" data-id="${E(m.id)}"><svg class="ms-ico" viewBox="0 0 48 48" aria-hidden="true"><use href="#i-${m.ic&&SMICON.S[m.ic]?m.ic:SMICON.of(m.n,m.c)}"/></svg><span class="g"><b>${E(m.n)}</b>${m.custom?' <em class="tag gold">SALVO</em>':""}</span><span class="dim">${N(m.s)} sl</span></button>`).join("");
}

function md(d){
 if(mtab=="bag")return bag(d,1);
 if(mtab=="criar"){
  const cust=grp.modelos||[];
  const custOpt=cust.length?`<optgroup label="Meus modelos">${cust.map(m=>`<option value="c:${E(m.id)}">${E(m.n)}</option>`).join("")}</optgroup>`:"";
  const opts=custOpt+Object.keys(CAT).map(k=>{const o=T.map((x,i)=>x[1]==k?`<option value="t:${i}">${E(x[0])}</option>`:"").join("");return o?`<optgroup label="${E(CAT[k])}">${o}</optgroup>`:""}).join("");
  const isWpn=WPN.includes(f.c);
  return `<div class="card${f.eid?" editing":""}" id="item-form"><div class="lab">${f.eid?"Editar item de "+E(P[sel]):"Criar item p/ "+E(P[sel])+" ou Saque"}</div>
   <input id="m-search" data-ms placeholder="Buscar no catálogo (ex.: 9mm, lata, INT, adagas…)" value="${E(mSearch)}" autocomplete="off">
   <div id="ms-res" class="ms-res">${searchHtml(mSearch)}</div>
   <select id="modelo" data-t aria-label="Modelo pronto"><option value="">Ou escolher da lista…</option>${opts}</select>
   <input id="f-n" data-f="n" placeholder="Nome do item" value="${E(f.n)}">
   <select id="f-c" data-f="c" aria-label="Categoria">${Object.keys(CAT).map(k=>`<option value="${k}" ${k==f.c?"selected":""}>${E(CAT[k])}</option>`).join("")}</select>
   ${isWpn?`<div class="chips" style="margin-top:4px">${[["","Mãos: Auto"],["1","1 Mão (pode empunhadura dupla)"],["2","2 Mãos"]].map(([v,l])=>`<button data-a="fhands" data-id="${v}" class="${String(f.h||"")==v?"on":""}">${l}</button>`).join("")}</div>`:""}
   ${!isWpn&&(f.c=="vest"||f.c=="equip"||f.c=="ferr")?`<div class="row" style="margin-top:4px"><select data-f="bs" aria-label="Slot de corpo" class="g">${[["","Slot corpo: Auto"],...Object.entries(BODY_SLOTS)].map(([k,l])=>`<option value="${k}" ${f.bs==k?"selected":""}>${E(l)}</option>`).join("")}</select><input data-f="durMax" inputmode="numeric" style="max-width:110px" placeholder="Durab. (ex.: 5)" value="${E(f.durMax)}"></div>`:""}
   <input id="f-desc" data-f="desc" maxlength="160" placeholder="Descrição / efeito / regra (opcional)" value="${E(f.desc)}">
   <input id="f-e" data-f="e" maxlength="60" placeholder="Sobra ao consumir (opcional, ex.: Garrafa vazia)" value="${E(f.e)}">
   <details class="m-list" data-dk="md-icos"><summary>Escolher símbolo (${f.ic||"Auto"})</summary><div class="syms icos" style="margin-top:6px"><button data-a="ico" data-id="" class="${!f.ic?"on":""}"><svg viewBox="0 0 48 48" aria-hidden="true"><use id="auto-use" href="#i-${SMICON.of(f.n,f.c)}"/></svg><span>Auto</span></button>${Object.keys(SMICON.S).map(k=>`<button data-a="ico" data-id="${k}" class="${f.ic==k?"on":""}" aria-label="${k}"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#i-${k}"/></svg><span>${k}</span></button>`).join("")}</div></details>
   <div class="row"><input id="f-s" data-f="s" inputmode="decimal" placeholder="Slots (0,1…)" value="${E(f.s)}"><input id="f-q" data-f="q" inputmode="numeric" placeholder="Qtd" value="${E(f.q)}"><input id="f-v" data-f="v" placeholder="Sucata" value="${E(f.v)}"></div>
   <div class="row"><input id="f-fo" data-f="fo" inputmode="decimal" placeholder="+Fome" value="${E(f.fo)}"><input id="f-se" data-f="se" inputmode="decimal" placeholder="+Sede" value="${E(f.se)}"><input id="f-so" data-f="so" inputmode="decimal" placeholder="+Sono/Energ." value="${E(f.so)}"></div>
   <label class="chk"><input type="checkbox" data-fov ${f.ov?"checked":""}> Comida especial (pode ultrapassar o limite em até +${OVERFEED})</label>
   <label class="chk"><input type="checkbox" data-fsave ${f.saveM?"checked":""}> Salvar nos meus modelos</label>
   ${f.eid?`<div class="row" style="margin-top:6px"><button class="p g" data-a="add">Salvar alterações</button><button data-a="noedit">Cancelar</button></div>`:`<div class="row" style="margin-top:6px"><button class="p g" data-a="add">Adicionar à mochila</button><button data-a="addsq">Mandar pro saque</button></div>`}
   <p class="dim">Cabem ${N(r2(d.cap-tot(d).s))} slots livres (+${OVERLOAD} de sobrecarga de risco).</p>
   ${cust.length?`<details class="m-list" data-dk="md-mod"><summary>Meus modelos salvos (${cust.length})</summary>${cust.map(m=>`<div class="cod"><span class="g"><b>${E(m.n)}</b> <span class="dim">· ${N(m.s)} sl</span></span><button data-a="pickm" data-id="c:${E(m.id)}">Usar</button><button data-a="delm" data-id="${E(m.id)}" aria-label="Remover modelo">×</button></div>`).join("")}</details>`:""}</div>
   ${saqueMaster()}`;
 }
 /* mtab == "stat" */
 const cs=condsOf(d),curAtr=atrOf(sel);
 return `${statusCard(d,1)}
  <div class="card"><div class="row"><div class="lab g">Condições de RP</div><button class="mini-b${fxPrev?" p":""}" data-a="fxprev">${fxPrev?"Prévia: ON":"Ver efeito"}</button></div><p class="dim">Ativam efeitos imersivos na tela e ficha de ${E(P[sel])}.</p>
   <div class="chips">${Object.entries(CONDS).map(([k,v])=>{const isI=k=="infectado",stI=isI?infStageOf(cs):0,on=isI?stI>0:cs.includes(k);return `<button data-a="ctog" data-id="${k}" class="${on?"on":""}">${isI&&stI?v.l+" "+ROM[stI]:v.l}</button>`}).join("")}</div>
   <div class="row"><input class="g" data-g="cc" maxlength="36" placeholder="Outra condição (ex.: Braço ferido)" value="${E(g.cc||"")}"><button data-a="cadd">Adicionar</button></div>
  ${(()=>{
   const icl=infClockOf(d);
   if(!icl||icl.stage>=3)return "";
   return `<div class="inf-mctrl">
    <div class="row"><span class="g" style="font-size:12px"><b>Relógio Infecção (Estágio ${ROM[icl.stage]}):</b> Dia ${icl.days}/${icl.max}${icl.held?" · Estabilizado":""}</span></div>
    <div class="row" style="margin-top:5px">
     <button class="mini-b" data-a="infd" data-id="-1">−1 dia</button>
     <button class="mini-b" data-a="infd" data-id="1">+1 dia</button>
     <button class="mini-b${icl.held?" p":""}" data-a="infhold">${icl.held?"Estabilizado":"Estabilizar"}</button>
     <button class="mini-b" data-a="infm" data-id="-1">Máx −</button>
     <button class="mini-b" data-a="infm" data-id="1">Máx +</button>
    </div>
   </div>`;
  })()}</div>
  <div class="card"><details class="m-list" data-dk="md-tr" style="border:0;margin:0;padding:0"><summary>Traumas, Cicatrizes e Traços (${(d.tracos||[]).length})</summary>
   <div class="chips" style="margin-top:6px">${Object.entries(TRACO_TYPES).map(([k,l])=>`<button data-a="trt" data-id="${k}" class="${trF.t==k?"on":""}">${l}</button>`).join("")}</div>
   <input data-tr="n" maxlength="44" placeholder="Nome (ex.: Claustrofobia, Cicatriz no ombro)" value="${E(trF.n)}">
   <input data-tr="d" maxlength="140" placeholder="Efeito / nota (opcional)" value="${E(trF.d)}">
   <button class="p" data-a="tradd" style="width:100%">Adicionar à ficha</button>
   <div class="lab" style="font-size:11px;margin-top:8px">Atalhos rápidos</div>
   <div class="chips">${TRACO_PRESETS.map((p,idx)=>`<button data-a="trpre" data-id="${idx}">+ ${E(p.n)}</button>`).join("")}</div>
  </details></div>
  <div class="card"><details class="m-list" data-dk="md-atr" style="border:0;margin:0;padding:0"><summary>Atributos e máximos de ${E(P[sel])}</summary>
   <div class="atr-ed">${ATN.map((n,i)=>`<div class="cod"><span class="g">${n}</span><button data-a="at-" data-id="${i}">−</button><b class="atr-v">${curAtr[i]>0?"+"+curAtr[i]:curAtr[i]}</b><button data-a="at+" data-id="${i}">+</button></div>`).join("")}
   ${[["pvMax","PV Máx"],["estMax","Estabilidade Máx"],["fomeMax","Fome Máx"],["sedeMax","Sede Máx"],["sonoMax","Sono Máx"]].map(([k,l])=>`<div class="cod"><span class="g">${l}</span><button data-a="mx-" data-id="${k}">−</button><b class="atr-v">${maxOf(d,sel,k)}</b><button data-a="mx+" data-id="${k}">+</button></div>`).join("")}</div>
   <button data-a="atrreset" style="width:100%;margin-top:6px">Restaurar atributos padrão</button></details></div>
  ${perMaster(sel)}
  <div class="card"><details class="m-list" data-dk="md-cfg" style="border:0;margin:0;padding:0"><summary>Capacidade, sucata e código de ${E(P[sel])}</summary>
   <div class="row" style="margin-top:8px"><label class="g" for="cap">Capacidade da mochila (slots)</label><input id="cap" type="number" min="1" step="0.5" data-cap value="${d.cap}"></div>
   <div class="row" style="margin-top:6px"><span class="g">Mexer na sucata do grupo</span><button data-a="pay" class="${canPay(sel)?"p":""}">${canPay(sel)?"Pode":"Não pode"}</button></div>
   <div class="row" style="margin-top:8px"><div class="g"><span class="dim">CÓDIGO DE ${E(P[sel]).toUpperCase()}</span><br><span class="code">${E(sec[sel]||"—")}</span></div><button data-a="code" data-id="${sel}">${sec[sel]?"Novo código":"Gerar código"}</button></div>
  </details></div>`;
}

function cods(){
 const row=(k,n)=>`<div class="cod"><div class="g"><span class="dim">${E(n)}</span><br><span class="code">${E(sec[k]||"—")}</span></div><button data-a="${k=="mestre"?"mcode":"code"}" data-id="${k}">Novo código</button></div>`;
 return `<div class="card"><div class="lab">Códigos de acesso</div><p class="dim">Só você vê esta lista. Jogadores entram com 4 dígitos; o mestre com 6. Gerar código novo troca a chave da mochila — o antigo para de funcionar.</p>
 ${Object.keys(P).map(k=>row(k,P[k])).join("")}
 <button data-a="mkall" style="width:100%;margin-top:8px">Preparar fichas que faltam</button></div>
 <div class="card"><div class="lab">Proteção da campanha (Backup)</div>
 <p class="dim">Baixe um arquivo JSON com grupo, fichas abertas, pinos do mapa, notas e estações de rádio. Você pode restaurar quando precisar.</p>
 <div class="row"><button class="p g" data-a="bkexp">Baixar Backup</button><label class="btn-file g">Restaurar JSON<input type="file" accept=".json,application/json" data-bkimp hidden></label></div>
 ${(()=>{
  const deadEntr=Object.values(entr).filter(e=>e&&e.done).length;
  const deadPins=Object.values(SMMAP.getPins()).filter(p=>p&&p.del).length;
  const junk=deadEntr+deadPins;
  return `<div class="row" style="margin-top:8px"><span class="dim g" style="font-size:12px">Lixo acumulado no banco: <b>${junk}</b> (${deadEntr} entr., ${deadPins} pinos)</span><button data-a="dbclean" ${junk?"":"disabled"}>Limpar</button></div>`;
 })()}</div>`}

function mv(){const d=plain[sel];
 const body=tab=="ofic"?`<div class="chips">${Object.keys(P).map(k=>`<button data-a="sel" data-id="${k}" class="${k==sel?"on":""}">${av(k,"mini")}${P[k]}</button>`).join("")}</div>${SMOF.view()}`:tab=="gar"?SMGAR.view():tab=="med"?SMMED.view():tab=="map"?SMMAP.view():tab=="radio"?SMRX.panel():tab=="notas"?SMNOTAS.view():tab=="dice"?`<div class="chips"><button data-a="dtab" data-id="dice" class="${dtab=="dice"?"on":""}">Dados</button><button data-a="dtab" data-id="comb" class="${dtab=="comb"?"on":""}${SMCOMB.isActive()?" low":""}">Combate${SMCOMB.isActive()?" ●":""}</button></div>${dtab=="comb"?SMCOMB.view():`<div class="chips"><button data-a="npc" class="${npcOn?"on":""}">NPC</button>${Object.keys(P).map(k=>`<button data-a="sel" data-id="${k}" class="${!npcOn&&k==sel?"on":""}">${av(k,"mini")}${P[k]}</button>`).join("")}</div>${dicev(npcOn?"mestre":sel)}`}`:tab=="grp"?gv(1):tab=="cod"?cods()+SMEDIT.botao():
  (tab=="bag"?(()=>{
   const sqCnt=(grp.saque||[]).length;
   const sub=`<div class="chips">
    <button data-a="mtab" data-id="mesa" class="${mtab=="mesa"?"on":""}">Mesa</button>
    <button data-a="mtab" data-id="stat" class="${mtab=="stat"?"on":""}">Status</button>
    <button data-a="mtab" data-id="bag" class="${mtab=="bag"?"on":""}">Mochila</button>
    <button data-a="mtab" data-id="criar" class="${mtab=="criar"?"on":""}">Criar & Saque${sqCnt?` (${sqCnt})`:""}</button>
   </div>`;
   if(mtab=="mesa")return sub+masterAlerts()+masterOverview()+SMDM.view()+(window.SMFITA?.painel()||"");
   const pBar=`<div class="chips">${Object.keys(P).map(k=>`<button data-a="sel" data-id="${k}" class="${k==sel?"on":""} ${warns(plain[k],k).length?"low":""}">${av(k,"mini")}${P[k]}</button>`).join("")}</div>`;
   const inner=d?md(d):docs[sel]?`<div class="card"><p class="red">Não consegui abrir a ficha de ${E(P[sel])}. Confira o código na aba Códigos.</p></div>`:`<div class="card"><p>${E(P[sel])} ainda não tem ficha.</p><p class="dim">A mochila é cifrada com o código do jogador, então o código nasce junto com a ficha.</p><button class="p" data-a="code" data-id="${sel}">Criar ficha e gerar código</button></div>`;
   return sub+pBar+inner;
  })():`<div class="chips">${Object.keys(P).map(k=>`<button data-a="sel" data-id="${k}" class="${k==sel?"on":""} ${warns(plain[k],k).length?"low":""}">${av(k,"mini")}${P[k]}</button>`).join("")}</div>${d?afv(d):`<div class="card"><p class="dim">${E(P[sel])} ainda não tem ficha aberta.</p></div>`}`);
 return `<div class="row"><b class="g">PAINEL DO MESTRE</b>${grp.blackout?`<button class="mini-b p" data-a="blk" style="margin-right:4px"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-torch"/></svg> APAGÃO ON</button>`:""}<button data-a="out">Sair</button></div>${(()=>{const mb={};const rc=SMOF.readyCount();if(rc)mb.ofic=rc;if(SMCOMB.isActive())mb.dice="rdot";return tabs([["bag","Fichas"],["ofic","Oficina"],["dice","Dados"],["med","Médico"],["gar","Garagem"],["map","Mapa"],["radio","Rádio"],["notas","Notas"],["afe","Afetos"],["grp","Grupo"],["cod","Códigos"]],mb)})()}<div class="${tabFx?"fadein stagger":""}">${body}</div>`}

function lv(){const m=pick=="mestre",n=m?6:4;
 const btn=(k,l)=>`<button data-a="pick" data-id="${k}" class="ava ${k==pick?"on":""}" aria-pressed="${k==pick}" aria-label="${E(l)}" title="${E(l)}">${k=="mestre"?"<b>MESTRE</b>":av(k,"")}</button>`;
 return `<div class="gate"><h2>Quem é você?</h2>
 <div class="who${pick?" has":""}">${Object.keys(P).map(k=>btn(k,P[k])).join("")}${btn("mestre","Mestre")}</div>
 ${pick?`<label for="code">Código de ${E(m?"Mestre":P[pick])} · ${n} dígitos</label><input id="code" maxlength="${n}" inputmode="numeric" autocomplete="off" value="${E(codeVal)}">
 ${m&&ed===false?`<p class="red">Esta conta não tem acesso de edição. Entre pela conta que criou o site.</p>`:""}
 <button class="p" data-a="login">Entrar</button>`:`<p class="dim">Toque na sua foto para digitar o código.</p>`}
 ${msg?`<p class="red" role="alert">${E(msg)}</p>`:""}</div>`}


function view(){
 queueMicrotask(afterDraw);let h="";
 if(!ready)return h+`<svg class="v-load" viewBox="0 0 300 60" aria-hidden="true"><path pathLength="1" d="M0 30h60l10-12 12 26 12-38 12 42 10-18h60l8-10 10 20 8-10h98"/></svg><p class="dim" style="text-align:center">Procurando sinal…</p>`;
 if(master)h+=mv();
 else if(me&&plain[me]){
  const incCount=Object.entries(entr).filter(([k,e])=>!e.done&&!taken.has(k)&&e.to==me).length;
  const lootCount=grp.saqueOn?(grp.saque||[]).length:0;
  const afNew=tab=="afe"?0:unseenAfCount(me);
  const bdg={};
  if(incCount)bdg.bag=incCount;else if(lootCount)bdg.bag="dot";
  if(afNew)bdg.afe="rdot";
  const rc=SMOF.readyCount();
  if(rc)bdg.ofic=rc;
  if(SMMED.abertas())bdg.med=SMMED.abertas();
  if(SMCOMB.isMyTurn())bdg.dice="rdot";
  else if(SMCOMB.isActive())bdg.dice="dot";
  const notifParts=[];
  if(tab!="bag"&&incCount)notifParts.push(`<button class="notif" data-a="tab" data-id="bag"><i>●</i><span class="g">${incCount==1?"1 entrega pendente":incCount+" entregas pendentes"}</span><b>Ver</b></button>`);
  if(tab!="bag"&&!incCount&&lootCount)notifParts.push(`<button class="notif loot" data-a="tab" data-id="bag"><i>●</i><span class="g">Saque disponível (${lootCount} ${lootCount==1?"item":"itens"})</span><b>Abrir</b></button>`);
  if(tab!="ofic"&&rc)notifParts.push(`<button class="notif loot" data-a="tab" data-id="ofic"><i>●</i><span class="g">${rc==1?"1 lote pronto na Oficina":rc+" lotes prontos na Oficina"}</span><b>Abrir</b></button>`);
  if(SMCOMB.isMyTurn()&&(tab!="dice"||dtab!="comb"))notifParts.push(`<button class="notif" data-a="gocomb"><i>●</i><span class="g">É o seu turno no combate!</span><b>Ir</b></button>`);
  const scavBan=SMMAP.openScavBanner(me);
  if(scavBan){bdg.map="dot";if(tab!="map")notifParts.push(scavBan)}
  const notif=notifParts.join("");
 if(tab=="med"&&!SMMED.abertas()||tab=="gar"&&!(me=="akira"&&grp.garagemOn))tab="bag";
  h+=`<div class="row"><b class="g">${E(docs[me]?.name||P[me])}</b><button data-a="out">Sair</button></div>${tabs([["bag","Mochila"],["ofic","Oficina"],["dice","Dados"],...(SMMED.abertas()?[["med","Médico"]]:[]),...(me=="akira"&&grp.garagemOn?[["gar","Garagem"]]:[]),["map","Mapa"],["notas","Notas"],["afe","Afetos"],["grp","Grupo"]],bdg)}${notif}${SMMED.sequela()}${perChoice()}<div class="${tabFx?"fadein stagger":""}">${tab=="ofic"?SMOF.view():tab=="gar"?SMGAR.view():tab=="med"?SMMED.view():tab=="map"?SMMAP.view():tab=="dice"?`<div class="chips"><button data-a="dtab" data-id="dice" class="${dtab=="dice"?"on":""}">Dados</button><button data-a="dtab" data-id="comb" class="${dtab=="comb"?"on":""}${SMCOMB.isActive()?" low":""}">Combate${SMCOMB.isActive()?" ●":""}</button></div>${dtab=="comb"?SMCOMB.view():dicev(me)}`:tab=="notas"?SMNOTAS.view():tab=="grp"?gv(0):tab=="afe"?afv(plain[me]):statusCard(plain[me],0)+bag(plain[me],0)}</div>`;
 }
 else h+=lv();
 if(db===SMDB&&!SMDB.online)h+=`<p class="red">Banco não configurado: salvando só neste aparelho.</p>`;
 if(undoSnap&&undoSnap.id==who()&&Date.now()<undoSnap.exp&&(master||me))h+=`<div class="undo-bar" role="status"><span class="g">${E(undoSnap.label)}</span><button class="p mini-b" data-a="undomod">Desfazer</button></div>`;
 if(msg&&(master||me))h+=`<div class="alert" role="alert" aria-live="polite">${E(msg)}</div>`;
 if(busy>0)h+=`<div class="saving">salvando…</div>`;
 return h}

function detKey(el){return el.dataset.dk||(el.querySelector("summary")?.textContent||"").replace(/\(.*$/,"").trim()}
function renderIntoApp(){
 const appEl=$("#app");
 const openDet=new Set([...appEl.querySelectorAll("details[open]")].map(detKey).filter(Boolean));
 const b=$("#mapbox"),x=b&&b.scrollLeft,y=b&&b.scrollTop;
 appEl.innerHTML=view();
 if(openDet.size)appEl.querySelectorAll("details").forEach(el=>{if(openDet.has(detKey(el)))el.open=true});
 const n=$("#mapbox");if(b&&n){n.scrollLeft=x;n.scrollTop=y}
}
function draw(){const a=document.activeElement;
 if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)&&$("#app").contains(a)){pend=true;return}
 pend=false;renderIntoApp();SMRX.sync()}
addEventListener("focusout",()=>setTimeout(()=>{if(pend)draw()},120));

/* ---------- gravação ---------- */
function enq(fn){busy++;q=q.then(fn).catch(e=>{say("Não foi possível salvar: "+(e.message||e.code||e),8000)}).finally(()=>{busy--;if(!busy&&dirty){dirty=false;refresh()}});return q}
function ammoSummaryOf(d){
 const m={};
 for(const it of(d?.items||[])){if(it.c=="muni"&&it.q>0)m[it.n]=(m[it.n]||0)+it.q}
 return m;
}
function syncAmmoStock(id,d){
 if(!P[id])return;
 const next=ammoSummaryOf(d),cur=(grp.ammoStock||{})[id]||{};
 const keys=new Set([...Object.keys(next),...Object.keys(cur)]);
 let diff=false;
 for(const k of keys){if((next[k]||0)!==(cur[k]||0)){diff=true;break}}
 if(!diff)return;
 saveG(o=>({...o,ammoStock:{...(o.ammoStock||{}),[id]:next}}));
}
function persist(id,d){const own=myCode;let ok=false;return enq(async()=>{const doc=docs[id],code=own||sec[id];
 if(!doc||!code)throw new Error("ficha sem código");
 const k=await getKey(id,doc.salt,code),s=await SMC.seal(k.key,d);
 const nd={name:doc.name,salt:doc.salt,hash:doc.hash,v:3,...s};docs[id]=nd;await db.doc("players/"+id).set(nd);ok=true}).then(()=>{if(ok)syncAmmoStock(id,d);return ok})}
function applyDia(){document.body.dataset.clima=grp.clima||"limpo";if(typeof grp.dia==="number")SMRADIO.setDia(grp.dia);fxUpdate()}
function advanceHours(delta,silent,rested){
 if(!master||!(delta>0))return;
 const curH=typeof grp.hora==="number"?grp.hora:14,curD=SMRADIO.dia;
 let nh=curH+delta,nd=curD;
 while(nh>=24){nh-=24;nd++}
 saveG(o=>({...o,hora:nh,dia:nd}));
 let crashed=[],tired=[];
 for(const k of Object.keys(P)){
  if(!plain[k])continue;
  const d=clone(plain[k]);
  /* viagem de vários dias: dormiu nas noites do caminho, só conta o último dia acordado */
  const slept=rested!=null;
  const oldAw=slept?0:Math.max(0,Math.round(d.awake||0)),newAw=slept?rested:oldAw+delta;
  d.awake=newAw;
  const som=maxOf(d,k,"sonoMax");let cso=d.sono??som;
  const prevStim=Math.max(0,Math.round(d.stim||0));
  if(prevStim>0){
   d.stim=Math.max(0,prevStim-delta);
   if(d.stim===0&&d.stimCrash){
    d.stimCrash=false;cso=clamp(cso-1,0,Math.max(som,cso));d.sono=cso;
    note(d,"Rebote de estimulante: −1 sono");crashed.push(P[k]);
   }
  }else{
   const dropN=Math.floor(newAw/8)-Math.floor(oldAw/8);
   if(dropN>0){
    cso=clamp(cso-dropN,0,Math.max(som,cso));d.sono=cso;
    note(d,`Fadiga (${newAw}h acordado): −${dropN} sono`);tired.push(P[k]);
   }
  }
  plain[k]=d;persist(k,d);
 }
 if(silent)return;
 if(crashed.length)say(`Rebote de cafeína/estimulante em: ${crashed.join(", ")} (−1 sono).`,4500);
 else if(tired.length)say(`+${delta}h · Cansaço bateu em ${tired.join(", ")} (−1 sono).`,3500);
 else if(nd!==curD)say(`Passou para o Dia ${nd} · ${fmtH(nh)}.`,2500);
}
function saveG(fn){grp=fn(grp);applyDia();draw();enq(async()=>{const r=db.doc("group/main"),cur=r.get?await r.get():null;
 await r.set(cur&&cur.exists?fn({...grp0(),...cur.data()}):grp)})}
const who=()=>master?sel:me;
const canPay=id=>grp.pode?.[id]??id!="paulo";
function setUndo(id,prev,label){
 clearTimeout(undoT);
 undoSnap={id,data:clone(prev),label:label||"Alteração na ficha",exp:Date.now()+6500};
 undoT=setTimeout(()=>{undoSnap=null;draw()},6600);
}
function clearUndo(){clearTimeout(undoT);undoSnap=null}
function mod(fn,after,undoLabel){const id=who(),cur=plain[id];if(!cur)return;
 const prev=clone(cur),d=clone(cur);d.items=d.items||[];const err=fn(d);
 if(err){say(err);return}
 if(undoLabel)setUndo(id,prev,undoLabel);
 plain[id]=d;draw();persist(id,d).then(ok=>{if(ok&&after)after(d)});}

function buildItem(){
 const it={n:f.n.trim(),c:f.c,s:Math.max(0,r2(F(f.s))),v:Math.max(0,M(f.v)),fo:Math.max(0,F(f.fo)),se:Math.max(0,F(f.se))};
 const so=Math.max(0,F(f.so));if(so)it.so=so;
 if(f.e.trim())it.e=f.e.trim();
 if(f.ic&&SMICON.S[f.ic])it.ic=f.ic;
 if(f.desc.trim())it.desc=f.desc.trim();
 if(f.ov)it.ov=true;
 if(WPN.includes(f.c)&&(f.h=="1"||f.h=="2"))it.h=+f.h;
 if(!WPN.includes(f.c)&&f.bs&&BODY_SLOTS[f.bs])it.bs=f.bs;
 if(!WPN.includes(f.c)&&parseInt(f.durMax)>0){it.durMax=clamp(parseInt(f.durMax),1,50);it.dur=it.durMax}
 return it;
}
function saveModel(it){
 const m={id:uid(),n:it.n,c:it.c,s:it.s,fo:it.fo||0,se:it.se||0,so:it.so||0,v:it.v||0,e:it.e||"",ic:it.ic||"",desc:it.desc||"",ov:!!it.ov,...(it.h?{h:it.h}:{}),...(it.bs?{bs:it.bs}:{}),...(it.durMax?{durMax:it.durMax}:{})};
 saveG(o=>{const list=[...(o.modelos||[])],ix=list.findIndex(x=>SMICON.norm(x.n)==SMICON.norm(m.n));
  if(ix>=0)list[ix]={...m,id:list[ix].id};else list.unshift(m);return{...o,modelos:list}});
}
function loadModel(id){
 const m=allModels().find(x=>x.id==id);if(!m)return;
 f={...f,n:m.n,c:m.c,s:String(m.s),q:String(clamp(parseInt(f.q)||1,1,999)),v:String(m.v||""),fo:String(m.fo||""),se:String(m.se||""),so:String(m.so||""),e:m.e||"",ic:m.ic||"",desc:m.desc||"",ov:!!m.ov,h:m.h?String(m.h):"",bs:m.bs||"",durMax:m.durMax?String(m.durMax):""};
 mSearch="";pend=false;
 renderIntoApp();
}

/* ---------- código novo (com proteção) ---------- */
async function newCode(k,force=false){
 await enq(async()=>{
  if(k!="mestre"&&!force&&docs[k]?.ct&&!plain[k])
   throw new Error("Abra a ficha primeiro (confira o código antigo) antes de gerar um novo.");
  const len=k=="mestre"?6:4;
  const c=SMC.code(len),salt=SMC.salt(),key=await SMC.derive(k,c,salt);
  const base=plain[k]||CHAR[k]||{cap:DEFCAP[k],items:[]};
  const data={items:base.items||[],cap:base.cap??DEFCAP[k],
   fome:base.fome??CHAR[k]?.fomeMax??5,sede:base.sede??CHAR[k]?.sedeMax??5,sono:base.sono??5,pv:base.pv??CHAR[k]?.pv??0,est:base.est??CHAR[k]?.est??0,
   fomeMax:maxOf(base,k,"fomeMax"),sedeMax:maxOf(base,k,"sedeMax"),sonoMax:maxOf(base,k,"sonoMax"),
   pvMax:maxOf(base,k,"pvMax"),estMax:maxOf(base,k,"estMax"),
   ...(base.mxCustom?{mxCustom:true}:{}),...(base.sequela?{sequela:base.sequela}:{}),...(base.tratos?{tratos:base.tratos}:{}),
   awake:base.awake||0,stim:base.stim||0,stimCrash:!!base.stimCrash,col:base.col||[],ofExp:base.ofExp||{},tracos:base.tracos||[],infDays:base.infDays||0,infMax:base.infMax||0,infHold:!!base.infHold,
   ...(base.k7?{k7:base.k7}:{}),...(base.coz!=null?{coz:base.coz}:{}),h:base.h||[],af:base.af||[],cond:base.cond||[],notas:base.notas||[],...(base.atr?{atr:base.atr}:{}),...(base.atrV?{atrV:base.atrV}:{}),...(base.per?{per:base.per}:{}),...(base.perOk?{perOk:true}:{}),...(base.perV?{perV:base.perV}:{})};
  const s=await SMC.seal(key.key,data),nd={name:P[k],salt,hash:key.hash,v:3,...s};
  await db.doc("secrets/"+k).set(await SMC.seal(mk,{code:c}));sec[k]=c;
  await db.doc("players/"+k).set(nd);docs[k]=nd;plain[k]=data;kc[k+"|"+salt+"|"+c]=Promise.resolve(key)});
 draw()}

async function refresh(){
 if(busy){dirty=true;return}
 const my=++rid,out={},ids=master?Object.keys(P):(me?[me]:[]);
 await Promise.all(ids.map(async id=>{const d=docs[id];if(!d||!d.ct)return;
  const code=master?sec[id]:myCode;if(!code){out[id]=null;return}
  try{out[id]=await SMC.open((await getKey(id,d.salt,code)).key,d)}catch(e){out[id]=null}}));
 if(my!==rid||busy)return;
 for(const k of Object.keys(out)){if(out[k]===null)delete out[k]}
 plain=out;draw();SMMED.sync()}

const remember=(id,code)=>{try{localStorage.setItem("sm2",JSON.stringify({id,code}))}catch(_){}};
async function login(id,code,silent){
 const bad=m=>{if(!silent)say(m,8000);return false};
 if(!id)return bad("Escolha quem você é primeiro.");
 code=String(code||"").trim();
 if(id=="mestre"){
  if(ed===false)return bad("Esta conta não tem acesso de edição. Abra a página pela conta que criou o site.");
  if(!/^\d{6}$/.test(code))return bad("O código do mestre tem 6 dígitos.");
  const km=await SMC.derive("mestre",code,MSALT);if(km.hash!==MHASH)return bad("Código incorreto.");
  mk=km.key;
  master=true;me=null;myCode=null;msg="";codeVal="";pick=null;remember("mestre",code);await readSec();draw();return true}
 const d=docs[id];
 if(!d||!d.hash)return bad("Sua ficha ainda não foi criada pelo mestre.");
 if(!/^\d{4}$/.test(code))return bad("O código tem 4 dígitos.");
 const k=await getKey(id,d.salt,code);
 if(k.hash!==d.hash)return bad("Código incorreto.");
 me=id;myCode=code;master=false;msg="";codeVal="";pick=null;markSeenEntr();remember(id,code);await refresh();draw();return true}
let restored=false;
async function restore(){if(restored||master||me||!ready)return;
 let s=null;try{s=JSON.parse(localStorage.getItem("sm2")||"null")}catch(_){}
 if(!s)return;
 if(s.id!="mestre"&&!docs[s.id])return;
 if(s.id=="mestre"&&ed===false)return;
 const ok=await login(s.id,s.code,true);
 if(ok)restored=true;else{try{localStorage.removeItem("sm2")}catch(_){}}
 draw()}

/* ---------- eventos ---------- */
document.addEventListener("mousedown",e=>{if(e.target.closest&&e.target.closest('[data-a="pickm"]'))e.preventDefault()});
document.addEventListener("input",e=>{const t=e.target,D=t.dataset||{};
 if(t.id=="code"){codeVal=t.value.replace(/\D/g,"").slice(0,pick=="mestre"?6:4);t.value=codeVal}
 if(D.sq!==undefined&&snd)snd.q=t.value;
 if(D.ev!==undefined){evF[D.ev]=t.value;return}
 if(D.tr!==undefined){trF[D.tr]=t.value;return}
 if(D.ms!==undefined){mSearch=t.value;const box=$("#ms-res");if(box)box.innerHTML=searchHtml(mSearch);return}
 if(D.bs!==undefined){bagSearch=t.value;const box=$("#bag-list");const d=plain[who()];if(box&&d)box.innerHTML=bagListHtml(d,master?1:0);return}
 if(D.f==="n"||D.f==="c"){const u=document.getElementById("auto-use");if(u)u.setAttribute("href","#i-"+SMICON.of(D.f==="n"?t.value:f.n,D.f==="c"?t.value:f.c))}
 if(D.f==="c"){f.c=t.value;draw();return}
 if(D.f!==undefined)f[D.f]=t.value;
 else if(D.g!==undefined)g[D.g]=t.value;
 else if(D.t!==undefined){if(t.value)loadModel(t.value)}});
document.addEventListener("change",async e=>{const D=e.target.dataset||{};
 if(D.ga=="cond"){gaCond=e.target.value;return}
 if(D.ga=="item"){gaItem=e.target.value;return}
 if(D.bkimp!==undefined){
  const file=e.target.files?.[0];e.target.value="";if(!file||!master)return;
  try{
   const txt=await file.text(),bk=JSON.parse(txt);
   if(!bk||typeof bk!="object"||(!bk.group&&!bk.players)){say("Arquivo de backup inválido.",5000);return}
   if(!confirm("Restaurar backup de "+(bk.exportedAt?new Date(bk.exportedAt).toLocaleString("pt-BR"):"arquivo")+"? Isso vai sobrescrever grupo, fichas abertas, pinos e rádio.")){return}
   if(bk.group){const ng={...grp0(),...bk.group};grp=ng;await enq(()=>db.doc("group/main").set(ng))}
   if(bk.players&&typeof bk.players=="object"){
    for(const[pid,pdata]of Object.entries(bk.players)){
     if(!P[pid]||!docs[pid]||!sec[pid])continue;
     plain[pid]=pdata;await persist(pid,pdata);
    }
   }
   if(bk.pins&&typeof bk.pins=="object"){
    const nextPins={};
    for(const[pk,pv]of Object.entries(bk.pins)){if(pv&&!pv.del){nextPins[pk]=pv;await enq(()=>db.doc("pins/"+pk).set(pv))}}
    SMMAP.setPins(nextPins);
   }
   if(bk.radio&&typeof bk.radio=="object")SMRX.setData(bk.radio);
   applyDia();draw();say("Backup restaurado com sucesso!",5000);
  }catch(err){say("Erro ao ler backup: "+(err.message||err),6000)}
  return;
 }
 if(D.cargo){if(!master)return;const k=D.cargo,v=e.target.value;e.target.blur();saveG(o=>({...o,cargos:{...(o.cargos||{}),[k]:v}}));return}
 if(D.fsave!==undefined){f.saveM=!!e.target.checked;return}
 if(D.fov!==undefined){f.ov=!!e.target.checked;return}
 if(D.ae){const v=e.target.value;mod(d=>{const x=(d.af||[]).find(y=>y.id==D.ae);if(x)x.d=v});return}
 if(e.target.hasAttribute&&e.target.hasAttribute("data-cap")){const v=Math.max(1,F(e.target.value));
  mod(d=>{const u=tot(d).s;if(v+OVERLOAD<u)return`Capacidade baixa demais para o espaço em uso (${N(u)} slots). Descarte itens primeiro.`;note(d,"Capacidade: "+N(d.cap)+" → "+N(v)+" slots");d.cap=v})}});
document.addEventListener("keydown",e=>{if(e.key=="Enter"&&e.target.id=="code")$('[data-a="login"]')?.click()});

document.addEventListener("click",async e=>{
 const b=e.target.closest("[data-a]");if(!b)return;
 const act=document.activeElement;if(act&&/INPUT|SELECT/.test(act.tagName))act.blur();
 const a=b.dataset.a,id=b.dataset.id;
 if(a=="pick"){pick=id;msg="";codeVal="";draw();$("#code")?.focus();return}
 if(a=="login"){await login(pick,$("#code")?.value);return}
 if(a=="theme"){applyTheme(getTheme()=="dark"?"light":"dark");return}
 if(a=="undomod"){if(!undoSnap||undoSnap.id!=who())return;const snap=undoSnap;clearUndo();plain[snap.id]=snap.data;draw();persist(snap.id,snap.data);say("Ação desfeita.",2500);return}
 if(a=="out"){mk=null;sec={};me=null;myCode=null;master=false;pick=null;tab="bag";plain={};restored=true;msg="";codeVal="";f=blankF();mSearch="";bagSearch="";clearUndo();seenEntr=null;fxPrev=false;afSlamIds=new Set();SMNOTAS.reset(false);try{localStorage.removeItem("sm2")}catch(_){};for(const k in kc)delete kc[k];draw();return}
 if(a=="cat"||a=="tab"||a=="sel"||a=="out")snd=null;
 if(a=="out")SMMED.fechar();
 if(a=="sel"||a=="out"){perPick={};perUse="";g={...g,an:"",ad:"",cc:""};bagSearch="";clearUndo();if(f.eid)f=blankF();SMNOTAS.reset(true);SMOF.reset()}
 if(a=="afadd"){const n=(g.an||"").trim();if(!n){say("Escreva o nome da pessoa.");return}
  const x={id:uid(),n,v:0,d:(g.ad||"").trim()};g={...g,an:"",ad:""};return mod(d=>{d.af=[...(d.af||[]),x]})}
 if(a=="af+"||a=="af-")return mod(d=>{const x=(d.af||[]).find(y=>y.id==id);if(x)x.v=clamp(x.v+(a=="af+"?1:-1),-5,5)});
 if(a=="afx"){if(!sure(a+id))return;return mod(d=>{d.af=(d.af||[]).filter(y=>y.id!=id)})}
 if(a=="afst"){if(!master)return;const[aid,st]=id.split("|");
  return mod(d=>{const x=(d.af||[]).find(y=>y.id==aid);if(!x)return;
   if(st=="vivo"){delete x.st;delete x.stAt;note(d,"Afeto · "+x.n+": voltou para Vivo")}
   else{x.st=st;x.stAt=Date.now();afSlamIds=new Set([x.id]);setTimeout(()=>{afSlamIds=new Set()},1500);
    SMFX.playReveal(st);if(st=="morto")SMEV.tremor();
    note(d,"Afeto · "+x.n+": marcado como "+AFST[st])}
  })}
 if(a=="afsync"){if(!master)return;const x=(plain[sel]?.af||[]).find(y=>y.id==id);if(!x||!x.st)return;
  const nk=SMICON.norm(x.n),st=x.st,ts=x.stAt||Date.now();let cnt=0;
  for(const k of Object.keys(P)){
   if(k==sel||!plain[k])continue;
   const d=clone(plain[k]);let hit=false;
   (d.af||[]).forEach(y=>{if(SMICON.norm(y.n)==nk&&(y.st||"vivo")!=st){y.st=st;y.stAt=ts;hit=true}});
   if(hit){note(d,"Afeto · "+x.n+": marcado como "+AFST[st]);plain[k]=d;persist(k,d);cnt++}
  }
  say(cnt?`"${x.n}" marcado como ${AFST[st]} em mais ${cnt} ficha${cnt==1?"":"s"}.`:"Nenhuma outra ficha precisou atualizar.",3500);
  draw();return}
 if(a=="dm"){dm=+id;draw();return}
 if(a=="dtab"){dtab=id=="comb"?"comb":"dice";draw();return}
 if(a=="mtab"){mtab=id;draw();return}
 if(a=="gtab"){gtab=id;draw();return}
 if(a=="gtabp"){gtabP=id;draw();return}
 /* --- vestimenta (corpo) e durabilidade (só colete/vestimenta, nunca armas) --- */
 if(a=="wear")return mod(d=>{
  const i=d.items.find(x=>x.id==id);if(!i)return;
  const bs=bodySlotOf(i);if(!bs)return;
  if(i.worn){
   const r=noRoom(d,i.s);if(r)return r;
   d.items=d.items.filter(x=>x!==i);
   const{worn,id:_,q,...it}=i;put(d,it,q);
   note(d,"Tirou "+i.n);return;
  }
  if(d.items.some(x=>x.worn&&bodySlotOf(x)==bs))return`Você já está vestindo algo em ${BODY_SLOTS[bs]}. Tire antes.`;
  let nid=i.id;
  if(i.q>1){i.q--;nid=uid();d.items.push({...i,id:nid,q:1,worn:true})}else i.worn=true;
  eqFlashId=nid;setTimeout(()=>{if(eqFlashId==nid)eqFlashId=""},900);
  note(d,"Vestiu "+i.n);
 },null,"Vestimenta alterada");
 if(a=="dur-"||a=="dur+")return mod(d=>{
  const i=d.items.find(x=>x.id==id);if(!i||!hasDurability(i))return;
  const du=durOfItem(i);
  if(a=="dur-"){
   if(du.cur<=0)return"Este item já está quebrado.";
   i.durMax=du.max;i.dur=du.cur-1;
   SMEV.popNum("−1 durab.","neg",b);
   note(d,`${i.n}: durabilidade ${i.dur}/${du.max}`);
  }else{
   if(du.cur>=du.max)return"Já está inteiro.";
   if(!master){
    const tape=d.items.find(x=>/fita adesiva|componente|engrenagem/.test(SMICON.norm(x.n))&&x.q>0);
    if(!tape)return"Precisa de 1× Fita adesiva na mochila para reparar (ou peça ao Mestre).";
    drop(d,tape);
   }
   i.durMax=du.max;i.dur=du.cur+1;
   SMEV.popNum("+1 durab.","pos",b);
   note(d,`Reparou ${i.n} (${i.dur}/${du.max})`);
  }
 },null,"Durabilidade alterada");
 /* --- coletar chuva (efeito prático do clima) --- */
 if(a=="rainfill"){
  if(grp.clima!="chuva"&&grp.clima!="tempestade"){say("Só é possível coletar água na chuva.");return}
  return mod(d=>{
   const i=d.items.find(x=>x.id==id);if(!i)return;
   const kn=SMICON.norm(i.n),targetName=kn=="galao vazio"?"Galão de água":"Água";
   const tm=T.find(x=>x[0]==targetName);if(!tm)return;
   const it={n:tm[0],c:tm[1],s:tm[2],fo:tm[3]||0,se:tm[4]||0,v:tm[5]||0,...(tm[6]?{e:tm[6]}:{})};
   const delta=r2(it.s-i.s);
   if(delta>0){const err=noRoom(d,delta);if(err)return err}
   drop(d,i);put(d,it,1);
   SMEV.popNum("+1 "+it.n,"pos",b);
   note(d,"Coletou chuva: +1 "+it.n);
  },null,"Coletou chuva");
 }
 /* --- cozinha e preparo --- */
 if(a=="prepw")return mod(d=>{
  const flt=d.items.find(i=>/filtro de agua/.test(SMICON.norm(i.n))&&i.q>0);if(!flt)return"Precisa de um Filtro de água.";
  const src=d.items.find(i=>SMICON.norm(i.n)=="garrafa vazia"&&i.q>0)||d.items.find(i=>SMICON.norm(i.n)=="agua"&&i.q>0);
  if(!src)return"Precisa de Garrafa vazia ou Água.";
  const it={n:"Água purificada",c:"alim",s:1,fo:0,se:2,v:45,e:"Garrafa vazia",ov:true,desc:"Purificada com filtro · hidratação extra."};
  const delta=r2(it.s-src.s);if(delta>0){const err=noRoom(d,delta);if(err)return err}
  drop(d,src);put(d,it,1);note(d,"Purificou 1× Água purificada");
 },null,"Purificou água");
 if(a=="prepc")return mod(d=>{
  const cf=d.items.find(i=>SMICON.norm(i.n)=="cafe"&&i.q>0),ag=d.items.find(i=>SMICON.norm(i.n)=="agua"&&i.q>0);
  if(!cf||!ag)return"Precisa de Café e Água na mochila.";
  drop(d,cf);drop(d,ag);
  put(d,{n:"Café quente",c:"alim",s:1,fo:0,se:1,so:3,v:100,e:"Garrafa vazia",ov:true,desc:"Preparado na hora · +3 sono e +1 sede."},1);
  note(d,"Preparou 1× Café quente");
 },null,"Preparou café quente");
 if(a=="prepm")return mod(d=>{
  const i=d.items.find(x=>x.id==id&&x.q>0);if(!i)return;
  const it={n:i.n+" (quente)",c:"alim",s:i.s,fo:r2((i.fo||1)+1),se:i.se||0,v:i.v||0,...(i.e?{e:i.e}:{}),ov:true,desc:"Refeição aquecida · mais nutritiva (SACIA+)."};
  drop(d,i);put(d,it,1);note(d,"Aqueceu 1× "+i.n);
 },null,"Aqueceu refeição");
 /* --- relógio de infecção (Mestre) --- */
 if(a=="infd"){if(!master)return;return mod(d=>{const icl=infClockOf(d);if(!icl||icl.stage>=3)return;d.infDays=clamp(icl.days+(+id||0),0,icl.max);d.infMax=icl.max;note(d,`Relógio Infecção: Dia ${d.infDays}/${icl.max}`)})}
 if(a=="infhold"){if(!master)return;return mod(d=>{d.infHold=!d.infHold;note(d,d.infHold?"Infecção estabilizada hoje":"Estabilização removida")})}
 if(a=="infm"){if(!master)return;return mod(d=>{const icl=infClockOf(d);if(!icl||icl.stage>=3)return;d.infMax=clamp(icl.max+(+id||0),1,15);d.infDays=clamp(icl.days,0,d.infMax);note(d,`Prazo do estágio: ${d.infMax} dias`)})}
 /* --- traumas, cicatrizes e traços (Mestre) --- */
 if(a=="trt"){trF.t=id;draw();return}
 if(a=="tradd"){if(!master)return;const n=trF.n.trim();if(!n){say("Digite o nome do trauma/cicatriz/traço.");return}
  const item={id:uid(),t:TRACO_TYPES[trF.t]?trF.t:"traco",n,d:trF.d.trim()};trF={t:trF.t,n:"",d:""};
  return mod(d=>{d.tracos=[...(d.tracos||[]),item];note(d,`${TRACO_TYPES[item.t]}: ${item.n}`)})}
 if(a=="trpre"){if(!master)return;const p=TRACO_PRESETS[+id];if(!p)return;
  return mod(d=>{if((d.tracos||[]).some(x=>x.n==p.n))return"Já possui este traço.";d.tracos=[...(d.tracos||[]),{id:uid(),...p}];note(d,`${TRACO_TYPES[p.t]}: ${p.n}`)})}
 if(a=="trdel"){if(!master)return;return mod(d=>{d.tracos=(d.tracos||[]).filter(x=>x.id!=id);note(d,"Removeu trauma/traço")})}
 if(a=="ovopen"){sel=id;cat="all";bagSearch="";mtab="bag";draw();return}
 if(a=="fhands"){f.h=id;draw();return}
 if(a=="fire1"||a=="fire3"){
  const qtd=a=="fire3"?3:1,cur=plain[who()],i0=cur?.items.find(x=>x.id==id);if(!i0)return;
  const n=Math.min(qtd,i0.q);
  SMEV.popNum("−"+n+" "+i0.n,"neg",b);
  return mod(d=>{const it=d.items.find(x=>x.id==id);if(!it)return;it.q-=n-1;note(d,`Disparou (−${n} ${it.n})`);drop(d,it)},null,`Disparo (−${n} ${i0.n})`);
 }
 if(a=="gocomb"){tab="dice";dtab="comb";tabFx=true;draw();return}
 if(a=="askmuni"){await SMOF.quickOrder(id,1);return}
 if(a=="resetcargos"){if(!master||!sure("resetcargos"))return;saveG(o=>({...o,cargos:{}}));say("Todos os cargos voltaram para Membro.",3000);return}
 if(a=="fxprev"){if(master){fxPrev=!fxPrev;draw()}return}
 /* ---------- ações em grupo (mestre) ---------- */
 if(a=="gaall"){if(!master)return;gaSel=new Set(Object.keys(P).filter(k=>plain[k]));draw();return}
 if(a=="ganone"){if(!master)return;gaSel=new Set();draw();return}
 if(a=="gatog"){if(!master)return;if(gaSel.has(id))gaSel.delete(id);else gaSel.add(id);draw();return}
 if(a=="gastat"){if(!master)return;gaStat=id;draw();return}
 if(a=="gaap"){if(!master)return;
  const delta=+id||0,targets=[...gaSel].filter(k=>plain[k]);
  if(!targets.length){say("Selecione ao menos um sobrevivente.");return}
  const labs={pv:"PV",est:"Estabilidade",fome:"Fome",sede:"Sede",sono:"Sono"};
  for(const k of targets){
   const d=clone(plain[k]),max=maxOf(d,k,gaStat+"Max"),cur=d[gaStat]??max;
   const extra=(gaStat=="fome"||gaStat=="sede")?OVERFEED:gaStat=="sono"?OVERSLEEP:0;
   const hi=delta>0?max+extra:Math.max(max,cur);
   const nv=clamp(cur+delta,0,hi);
   d[gaStat]=nv;
   note(d,`${labs[gaStat]} (grupo): ${delta>0?"+":"−"}${Math.abs(delta)} → ${nv}/${max}`);
   plain[k]=d;persist(k,d);
  }
  SMEV.popNum((delta>0?"+":"−")+Math.abs(delta)+" "+labs[gaStat]+" (×"+targets.length+")",delta>0?"pos":"neg",b);
  say(`${labs[gaStat]} ${delta>0?"+":"−"}${Math.abs(delta)} aplicado em ${targets.map(k=>P[k]).join(", ")}.`,3500);
  draw();return}
 if(a=="gacadd"||a=="gacrem"){if(!master)return;
  const targets=[...gaSel].filter(k=>plain[k]);
  if(!targets.length){say("Selecione ao menos um sobrevivente.");return}
  const add_=a=="gacadd";
  for(const k of targets){
   const d=clone(plain[k]),cs=condsOf(d);
   if(gaCond=="infectado"){
    const stI=infStageOf(cs),clean=cs.filter(x=>!isInf(x));
    const nxt=add_?Math.min(3,stI+1):0;
    d.cond=nxt?[...clean,"infectado"+nxt]:clean;
    note(d,nxt?"Condição (grupo): Infectado "+ROM[nxt]:"Removeu condição (grupo): Infectado");
   }else{
    d.cond=add_?(cs.includes(gaCond)?cs:[...cs,gaCond]):cs.filter(x=>x!=gaCond);
    note(d,(add_?"Condição (grupo): ":"Removeu condição (grupo): ")+condLabel(gaCond));
   }
   plain[k]=d;persist(k,d);
  }
  say(`${add_?"Aplicou":"Removeu"} "${condLabel(gaCond)}" em ${targets.map(k=>P[k]).join(", ")}.`,3500);
  draw();return}
 if(a=="gaitem"){if(!master)return;
  const targets=[...gaSel].filter(k=>plain[k]);
  if(!targets.length){say("Selecione ao menos um sobrevivente.");return}
  const m=allModels().find(x=>x.id==gaItem);
  if(!m){say("Escolha um item primeiro.");return}
  const it={n:m.n,c:m.c,s:m.s,v:m.v||0,fo:m.fo||0,se:m.se||0,...(m.so?{so:m.so}:{}),...(m.e?{e:m.e}:{}),...(m.ic?{ic:m.ic}:{}),...(m.desc?{desc:m.desc}:{}),...(m.ov?{ov:true}:{}),...(m.h?{h:+m.h}:{}),...(m.bs?{bs:m.bs}:{}),...(m.durMax?{durMax:m.durMax,dur:m.durMax}:{})};
  const okNames=[],fullNames=[];
  for(const k of targets){
   const d=clone(plain[k]);d.items=d.items||[];
   if(noRoom(d,it.s)){fullNames.push(P[k]);continue}
   put(d,it,1);note(d,"Recebeu 1× "+it.n+" (grupo)");
   plain[k]=d;persist(k,d);okNames.push(P[k]);
  }
  say((okNames.length?`Enviou 1× ${it.n} para: ${okNames.join(", ")}.`:"")+(fullNames.length?` Sem espaço: ${fullNames.join(", ")}.`:""),4500);
  draw();return}
 /* ---------- backup e limpeza do banco (mestre) ---------- */
 if(a=="bkexp"){if(!master)return;
  const payload={v:33,exportedAt:new Date().toISOString(),group:grp,players:plain,pins:SMMAP.getPins(),radio:SMRX.getData()};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
  const u=URL.createObjectURL(blob),lk=document.createElement("a");
  lk.href=u;lk.download="sinal-morto-backup-"+new Date().toISOString().slice(0,10)+".json";
  document.body.appendChild(lk);lk.click();lk.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);
  say("Backup baixado!",3000);return}
 if(a=="dbclean"){if(!master||!sure("dbclean"))return;
  const paths=[
   ...Object.entries(entr).filter(([,e])=>e&&e.done).map(([k])=>"entregas/"+k),
   ...Object.entries(SMMAP.getPins()).filter(([,p])=>p&&p.del).map(([k])=>"pins/"+k)
  ];
  if(!paths.length){say("Banco já está limpo!",2500);return}
  let n=0;
  await enq(async()=>{
   if(db.purge)n=await db.purge(paths);
   else for(const p of paths){const r=db.doc(p);if(r&&r.del){await r.del();n++}}
  });
  say(`Limpeza concluída: ${n} registro${n==1?"":"s"} antigo${n==1?"":"s"} removido${n==1?"":"s"}.`,3500);
  draw();return}
 if(a=="sroll"){if(master){secRoll=!secRoll;draw()}return}
 if(a=="revroll"){if(!master)return;
  const r=secRolls.find(x=>String(x.sid||x.t)==id);if(!r)return;
  secRolls=secRolls.filter(x=>x!==r);saveSecRolls();
  const pub={...r};delete pub.sec;delete pub.sid;
  const wid=pub.who||"mestre",l=[pub,...(rolls[wid]?.l||[])].slice(0,10);rolls[wid]={l};
  enq(()=>db.doc("rolls/"+wid).set({l}));say("Rolagem revelada para a mesa.",2500);return}
 if(a=="tema"){try{localStorage.setItem("smacc:"+me,id)}catch(_){}draw();return}
 if(a=="roll"){if(!document.querySelector(".roll"))roll(who(),id);return}
 if(a=="peruse"){perUse=perUse==id?"":id;draw();return}
 if(a=="perpick"){const cur=perPick[id]||0;let nx=(cur+1)%3;
  if(nx&&perUsed()-cur+nx>PER_PTS){nx=0;if(!cur)say("Acabaram os pontos. Tire de outra perícia primeiro.")}
  if(nx)perPick[id]=nx;else delete perPick[id];draw();return}
 if(a=="perok"){const d0=plain[me];if(master||!d0||(d0.perOk&&d0.perV==2)||perUsed()!=PER_PTS||!sure("perok"))return;
  const chosen={...perPick};
  return mod(d=>{const per=d.perV==2?{...d.per}:{};for(const k in chosen)per[k]=Math.max(per[k]||0,chosen[k]);d.per=per;d.perOk=true;d.perV=2;note(d,"Escolheu as perícias")})}
 if(a=="npc"){npcOn=true;draw();return}
 if(a=="sel")npcOn=false;
 if(a=="free"){if(!document.querySelector(".roll"))freeRoll(master&&npcOn?"mestre":who(),id||g.dx);return}
 if(a=="ico"){f.ic=id||"";draw();return}
 if(a=="pickm"){loadModel(id);return}
 if(a=="delm"){if(!sure(a+id))return;saveG(o=>({...o,modelos:(o.modelos||[]).filter(m=>m.id!=id)}));return}
 if(a=="edit"){const i=plain[sel]?.items.find(x=>x.id==id);if(!i)return;
  f={n:i.n,c:i.c,s:String(i.s),q:String(i.q),v:String(i.v||""),fo:String(i.fo||""),se:String(i.se||""),so:String(i.so||""),e:i.e||"",ic:i.ic||"",desc:i.desc||"",ov:!!i.ov,h:i.h?String(i.h):"",bs:i.bs||"",durMax:i.durMax?String(i.durMax):"",eid:i.id,saveM:false};
  mSearch="";mtab="criar";draw();$("#item-form")?.scrollIntoView({behavior:"smooth",block:"start"});return}
 if(a=="dup"){if(!master)return;const i=plain[sel]?.items.find(x=>x.id==id);if(!i)return;
  f={n:i.n,c:i.c,s:String(i.s),q:"1",v:String(i.v||""),fo:String(i.fo||""),se:String(i.se||""),so:String(i.so||""),e:i.e||"",ic:i.ic||"",desc:i.desc||"",ov:!!i.ov,h:i.h?String(i.h):"",bs:i.bs||"",durMax:i.durMax?String(i.durMax):"",eid:"",saveM:false};
  mSearch="";mtab="criar";draw();say("Item copiado no formulário — edite ou adicione!",2500);$("#item-form")?.scrollIntoView({behavior:"smooth",block:"start"});return}
 if(a=="noedit"){f=blankF(f.c);mSearch="";draw();return}
 /* ---------- condições de RP (só mestre) ---------- */
 if(a=="ctog"){if(!master)return;return mod(d=>{const cs=condsOf(d);
  if(id=="infectado"){
   const stI=infStageOf(cs),clean=cs.filter(x=>!isInf(x)),next=(stI+1)%4;
   d.cond=next?[...clean,"infectado"+next]:clean;
   d.infDays=0;d.infHold=false;d.infMax=next==1?4:next==2?5:0;
   note(d,next?"Condição: Infectado "+ROM[next]:"Removeu condição: Infectado");
   return;
  }
  const has=cs.includes(id);
  d.cond=has?cs.filter(x=>x!=id):[...cs,id];note(d,(has?"Removeu condição: ":"Condição: ")+condLabel(id))})}
 if(a=="cadd"){if(!master)return;const txt=(g.cc||"").trim();if(!txt){say("Digite a condição.");return}
  g.cc="";return mod(d=>{const cs=condsOf(d);if(!cs.includes(txt))d.cond=[...cs,txt];note(d,"Condição: "+txt)})}
 if(a=="cdel"){if(!master)return;return mod(d=>{d.cond=condsOf(d).filter(x=>x!=id);note(d,"Removeu condição: "+condLabel(id))})}
 /* ---------- atributos e máximos (só mestre) ---------- */
 if(a=="at+"||a=="at-"){if(!master)return;const ix=+id,dir=a=="at+"?1:-1;
  return mod(d=>{const cur=[...atrOf(sel)];cur[ix]=clamp(cur[ix]+dir,0,3);d.atr=cur;d.atrV=2;note(d,ATN[ix]+": "+(cur[ix]>0?"+":"")+cur[ix])})}
 if(a=="mx+"||a=="mx-"){if(!master)return;const k=id,dir=a=="mx+"?1:-1;
  return mod(d=>{
   if(!d.mxCustom){["pvMax","estMax","fomeMax","sedeMax","sonoMax"].forEach(mk_=>{d[mk_]=maxOf(d,sel,mk_)});d.mxCustom=true}
   const nv=clamp(maxOf(d,sel,k)+dir,1,999);d[k]=nv;
   const ck=k.replace("Max",""),capLim=(k=="fomeMax"||k=="sedeMax")?nv+OVERFEED:k=="sonoMax"?nv+OVERSLEEP:nv;
   if(typeof d[ck]==="number"&&d[ck]>capLim)d[ck]=capLim;
   note(d,ck.toUpperCase()+" máx: "+nv)})}
 if(a=="atrreset"){if(!master||!sure(a+sel))return;
  return mod(d=>{const c=CHAR[sel]||{};delete d.atr;delete d.atrV;delete d.mxCustom;
   d.pvMax=c.pvMax??0;d.estMax=c.estMax??0;d.fomeMax=c.fomeMax??5;d.sedeMax=c.sedeMax??5;d.sonoMax=5;
   d.pv=clamp(d.pv??d.pvMax,0,d.pvMax);d.est=clamp(d.est??d.estMax,0,d.estMax);
   d.fome=clamp(d.fome??d.fomeMax,0,d.fomeMax+OVERFEED);d.sede=clamp(d.sede??d.sedeMax,0,d.sedeMax+OVERFEED);
   d.sono=clamp(d.sono??5,0,5+OVERSLEEP);
   note(d,"Atributos restaurados ao padrão")})}
 /* ---------- tempo, clima e virar o dia (só mestre) ---------- */
 if(a=="hr"||a=="hrset"){if(!master)return;
  const delta=a=="hr"?+id:0;
  if(delta>0){advanceHours(delta);return}
  const curH=typeof grp.hora==="number"?grp.hora:14,curD=SMRADIO.dia;
  let nh=a=="hrset"?+id:curH+delta,nd=curD;
  while(nh>=24){nh-=24;nd++}while(nh<0){nh+=24;nd=Math.max(0,nd-1)}
  saveG(o=>({...o,hora:nh,dia:nd}));
  if(nd!==curD)say(`Passou para o Dia ${nd} · ${fmtH(nh)}.`,2500);
  return}
 if(a=="wx"){if(!master||!CLIMAS[id])return;saveG(o=>({...o,clima:id}));return}
 if(a=="blk"){if(!master)return;const next=!grp.blackout;lastBlk=next;SMFX.playBlackout(next);saveG(o=>({...o,blackout:next}));say(next?"Modo Apagão ATIVADO — jogadores usam a lanterna.":"Energia restaurada.",3000);return}
 if(a=="evtype"){if(!master)return;evF.type=id;draw();return}
 if(a=="evto"){if(!master)return;evF.to=id;draw();return}
 if(a=="evpre"){if(!master)return;const pr=["Alguém chamou seu nome lá fora…","Você jura que a sombra se mexeu.","Um calafrio sobe pela sua nuca."];evF.text=pr[+id]||"";draw();return}
 if(a=="evgo"){if(!master)return;
  const ev={id:uid(),type:evF.type,to:evF.type=="whisper"?evF.to:"",title:evF.title.trim(),text:evF.text.trim(),at:Date.now()};
  if(ev.type=="whisper"&&!ev.text){say("Escreva o sussurro antes de enviar.");return}
  if(ev.type=="chapter"&&!ev.title){say("Escreva o título do capítulo.");return}
  lastEvId=ev.id;try{sessionStorage.setItem("sm-evid",ev.id)}catch(_){}
  saveG(o=>({...o,ev}));
  if(ev.type=="whisper"){say("Sussurro secreto enviado só para "+P[ev.to]+".",3500)}
  else{SMEV.playLiveEvent(ev);SMNOTAS.logDiary("evento",(ev.title||ev.type.toUpperCase())+(ev.text?": "+ev.text.slice(0,90):""))}
  evF={...evF,title:"",text:""};draw();return}
 if(a=="tmgo"){if(!master)return;const dur=+id||60,tm={end:Date.now()+dur*1000,dur,label:(evF.tlab||"").trim()||"PRESSÃO NA CENA"};
  saveG(o=>({...o,timer:tm}));SMEV.syncTimer();say("Cronômetro de "+dur+"s iniciado para toda a mesa.",2500);return}
 if(a=="tmstop"){if(!master)return;saveG(o=>({...o,timer:null}));SMEV.syncTimer();say("Cronômetro encerrado.",2000);return}
 if(a=="newday"){if(!master||!sure(a))return;
  const nextDia=SMRADIO.dia+1;let cnt=0;
  lastDia=nextDia;
  saveG(o=>({...o,dia:nextDia,hora:7}));
  for(const k of Object.keys(P)){
   if(!plain[k])continue;
   const d=clone(plain[k]);
   const fm=maxOf(d,k,"fomeMax"),sm=maxOf(d,k,"sedeMax"),som=maxOf(d,k,"sonoMax");
   const cf=d.fome??fm,cs_=d.sede??sm,cso=d.sono??som;
   d.fome=clamp(cf-1,0,Math.max(fm,cf));
   d.sede=clamp(cs_-1,0,Math.max(sm,cs_));
   d.sono=clamp(cso-1,0,Math.max(som,cso));
   d.awake=Math.max(0,Math.round(d.awake||0))+8;
   if((d.stim||0)>0){d.stim=0;d.stimCrash=false}
   const icl=infClockOf(d);
   if(icl&&icl.stage<3){
    if(d.infHold){
     d.infHold=false;
     note(d,`Infecção Estágio ${ROM[icl.stage]} estabilizada no Dia ${nextDia} (${icl.days}/${icl.max}).`);
    }else{
     const ndays=icl.days+1;
     if(ndays>=icl.max){
      const nextSt=icl.stage+1;
      d.cond=[...condsOf(d).filter(x=>!isInf(x)),"infectado"+nextSt];
      d.infDays=0;d.infMax=nextSt==2?5:0;
      note(d,`Infecção avançou para Estágio ${ROM[nextSt]}!`);
      SMNOTAS.logDiary("ferimento",`${P[k]}: infecção avançou para Estágio ${ROM[nextSt]}!`);
     }else{
      d.infDays=ndays;d.infMax=icl.max;
      note(d,`Relógio de Infecção (Estágio ${ROM[icl.stage]}): Dia ${ndays}/${icl.max}`);
     }
    }
   }
   note(d,`Dia ${nextDia}: −1 fome, −1 sede e −1 sono (${d.awake}h acord.)`);
   plain[k]=d;persist(k,d);cnt++;
  }
  SMNOTAS.logDiary("evento",`Virou para o Dia ${nextDia} (07:00 · ${CLIMAS[grp.clima]||"Céu limpo"}).`);
  SMEV.showDayCut(nextDia,7,grp.clima);
  say(`Virou para o Dia ${nextDia} (07:00). Fome, sede e sono descontados de ${cnt} sobrevivente${cnt==1?"":"s"}.`,5000);
  return}
 /* ---------- acampamento, descanso e turno de vigília (só mestre) ---------- */
 if(a=="ghost"){
  ghostOffUntil=Date.now()+45000;ghostIdx++;
  SMFX.playWhisper();SMEV.popNum("Era só cansaço…","gold",b);
  b.classList.add("ghost-poof");
  setTimeout(draw,260);return}
 if(a=="camph"){if(!master)return;camp.h=+id;draw();return}
 if(a=="campq"){if(!master)return;camp.q=id;draw();return}
 if(a=="campf"){if(!master)return;camp.fire=!camp.fire;draw();return}
 if(a=="campv"){if(!master)return;const cur=camp.roles[id]||"sleep";camp.roles[id]=cur=="sleep"?"half":cur=="half"?"watch":"sleep";draw();return}
 if(a=="campgo"||a=="campamb"){if(!master||!sure(a))return;
  const amb=a=="campamb",hrs=amb?Math.max(1,Math.floor(camp.h/2)):camp.h;
  const curH=typeof grp.hora==="number"?grp.hora:14,curD=SMRADIO.dia;
  let nh=curH+hrs,nd=curD;
  while(nh>=24){nh-=24;nd++}
  const baseGain=camp.h==2?1:camp.h==4?2:camp.h==6?4:5;
  const qm=CAMP_Q[camp.q]?.m||0,now=Date.now();
  const vList=Object.keys(P).filter(k=>camp.roles[k]=="watch");
  const hList=Object.keys(P).filter(k=>camp.roles[k]=="half");
  const restObj={at:now,h:hrs,q:camp.q,fire:camp.fire,ambush:amb,v:vList,half:hList,dia:nd,hora:nh};
  lastDia=nd;lastRestAt=now;
  saveG(o=>({...o,dia:nd,hora:nh,rest:restObj}));
  let cnt=0;
  for(const k of Object.keys(P)){
   if(!plain[k])continue;
   const d=clone(plain[k]);
   const fm=maxOf(d,k,"fomeMax"),sm=maxOf(d,k,"sedeMax"),som=maxOf(d,k,"sonoMax"),em=maxOf(d,k,"estMax");
   const cf=d.fome??fm,cs_=d.sede??sm,cso=d.sono??som,oldAw=Math.max(0,Math.round(d.awake||0));
   const role=camp.roles[k]||"sleep";
   d.stim=0;d.stimCrash=false;
   if(role=="watch"){
    d.awake=oldAw+hrs;
    if(hrs>=4)d.sono=clamp(cso-1,0,Math.max(som,cso));
    if(hrs>=6){d.fome=clamp(cf-1,0,Math.max(fm,cf));d.sede=clamp(cs_-1,0,Math.max(sm,cs_))}
    note(d,amb?`Vigília interrompida (${hrs}h): alertou o grupo!`:`Vigília (${hrs}h · ${d.awake}h acord.): ${hrs>=4?"−1 sono · ":""}${SMEV.pickOne(SMEV.WATCH_LINES)}`);
   }else{
    const gear=sleepGearOf(d);
    const effQ=(camp.q=="relento"&&(gear.tent||camp.fire))?0:qm;
    const bonus=(gear.tent||gear.blanket?1:0)+(camp.fire?1:0);
    let gain=Math.max(camp.h>=4?1:0,baseGain+effQ)+bonus;
    if(role=="half")gain=Math.max(1,Math.floor(gain/2));
    if(amb)gain=Math.max(1,Math.floor(gain/2));
    const allowOver=!amb&&role=="sleep"&&((camp.q=="abrigo"&&camp.h>=6)||gear.tent);
    const lim=allowOver?som+OVERSLEEP:Math.max(som,cso);
    d.sono=clamp(cso+gain,0,lim);
    d.awake=role=="half"?Math.max(0,Math.round(oldAw*.45)):amb?Math.max(0,Math.round(oldAw*.5)):camp.h>=6?0:Math.max(0,oldAw-camp.h*3);
    let extraTxt="";
    const cs=condsOf(d).map(condBase);
    const nightmare=!amb&&role=="sleep"&&(cs.includes("infectado")||cs.includes("panico")||(em>0&&(d.est??em)/em<.35));
    if(!amb&&!nightmare&&role=="sleep"&&camp.q=="abrigo"&&camp.h>=6&&em>0){
     const ce=d.est??em;if(ce<em){d.est=Math.min(em,ce+1);extraTxt+=" · +1 EST"}
    }
    /* Camas da base */
    if(!amb&&camp.q=="abrigo"&&SMARV.fx("camas")){
     const bs=SMARV.val("camas","x1"),bp=SMARV.val("camas","x2");d.sono=clamp(d.sono+bs,0,lim);const pm=maxOf(d,k,"pvMax"),p0=d.pv??pm;if(p0<pm)d.pv=Math.min(pm,p0+bp);
     extraTxt+=" · Camas: +"+bs+" sono, +"+bp+" PV";
    }
    if(hrs>=6){d.fome=clamp(cf-1,0,Math.max(fm,cf));d.sede=clamp(cs_-1,0,Math.max(sm,cs_))}
    const tag=amb?"Sono interrompido":role=="half"?"Meio turno":"Dormiu";
    note(d,`${tag} (${hrs}h · ${CAMP_Q[camp.q].l}): +${gain} sono${extraTxt}${nightmare?" · Pesadelo":""}`);
   }
   plain[k]=d;persist(k,d);cnt++;
  }
  SMNOTAS.logDiary("evento",amb?`Acampamento interrompido na madrugada (+${hrs}h)!`:`Acampamento (${CAMP_Q[camp.q].l}, +${hrs}h${camp.fire?", fogueira":""}).`);
  SMEV.showRestCut(restObj);
  if(!amb)SMFX.pulsePositive("rest");
  say(amb?`Sono interrompido após ${hrs}h! Todos acordaram no susto.`:`Acampamento concluído (+${hrs}h · ${cnt} fichas atualizadas).`,4500);
  return}
 if(a=="snd"){snd={id,q:"1"};draw();return}
 if(a=="nosnd"){snd=null;draw();return}
 if(a=="give"){const from=who(),i=plain[from]?.items.find(x=>x.id==snd?.id);if(!i||sending)return;
  const qty=clamp(parseInt(snd.q)||1,1,i.q),{id:iid,q:_,eq:_eq,worn:_w,...item}=i,eid=uid();let ok=false;sending=true;
  await enq(async()=>{await db.doc("entregas/"+eid).set({from,to:id,qty,item});ok=true});
  if(ok&&who()==from)mod(d=>{const x=d.items.find(y=>y.id==iid);if(!x)return;x.q-=qty-1;note(d,"Enviou "+qty+"× "+x.n+" para "+P[id]);drop(d,x)});
  snd=null;sending=false;draw();return}
 if(a=="acc"){const e=entr[id];if(!e||e.done||taken.has(id)||e.to!=who())return;
  let err=null;mod(d=>{err=noRoom(d,r2(e.item.s*e.qty));if(err)return err;taken.add(id);put(d,e.item,e.qty);note(d,"Recebeu "+e.qty+"× "+e.item.n+" de "+P[e.from])},
   ()=>enq(()=>{const r=db.doc("entregas/"+id);return r&&r.del?r.del():r.set({done:true})}));return}
 if(a=="rej"||a=="undo"){const e=entr[id];if(!e||e.done||taken.has(id))return;
  const back={from:e.to,to:e.from,qty:e.qty,item:e.item,back:true};entr[id]=back;draw();enq(()=>db.doc("entregas/"+id).set(back));return}
 /* ---------- caixa de saque ---------- */
 if(a=="addsq"){if(!f.n.trim()){say("Dê um nome ao item.");return}
  const it=buildItem(),qty=clamp(parseInt(f.q)||1,1,999);
  if(f.saveM)saveModel(it);
  saveG(o=>{const list=clone(o.saque||[]),ex=list.find(x=>same(x,it));
   if(ex)ex.q=clamp(ex.q+qty,1,999);else list.push({...it,id:uid(),q:qty});
   return{...o,saque:list}});
  f=blankF(f.c);mSearch="";say("Item colocado na caixa de saque.",2500);return}
 if(a=="sqtog"){saveG(o=>({...o,saqueOn:!o.saqueOn}));return}
 if(a=="sq+"||a=="sq-"){saveG(o=>{const list=clone(o.saque||[]),it=list.find(x=>x.id==id);if(!it)return o;
  if(a=="sq+")it.q=clamp(it.q+1,1,999);else if(--it.q<=0)return{...o,saque:list.filter(x=>x.id!=id)};
  return{...o,saque:list}});return}
 if(a=="sqx"){saveG(o=>({...o,saque:(o.saque||[]).filter(x=>x.id!=id)}));return}
 if(a=="sqclr"){if(!sure(a))return;saveG(o=>({...o,saque:[],saqueOn:false}));return}
 if(a=="loot1"||a=="loota"){
  if(looting||!me||!plain[me])return;
  const it0=(grp.saque||[]).find(x=>x.id==id);if(!it0)return;
  const want=a=="loota"?it0.q:1;
  const err0=noRoom(plain[me],r2(it0.s*want));
  if(err0){say(err0);return}
  looting=true;let takenQty=0,takenItem=null,failMsg="";
  await enq(async()=>{
   const r=db.doc("group/main"),cur=r.get?await r.get():null;
   const base=cur&&cur.exists?{...grp0(),...cur.data()}:clone(grp);
   const list=clone(base.saque||[]),ix=list.findIndex(x=>x.id==id);
   if(ix<0||!base.saqueOn){failMsg="Este item não está mais disponível no saque.";return}
   const it=list[ix],qty=Math.min(want,it.q);
   const err=noRoom(plain[me],r2(it.s*qty));
   if(err){failMsg=err;return}
   if(it.q>qty)it.q-=qty;else list.splice(ix,1);
   const next={...base,saque:list};
   await r.set(next);grp=next;takenQty=qty;const{id:_id,q:_q,...clean}=it;takenItem=clean;
  });
  looting=false;
  if(failMsg){say(failMsg);draw();return}
  if(takenItem&&takenQty>0){
   mod(d=>{put(d,takenItem,takenQty);note(d,"Pegou "+takenQty+"× "+takenItem.n+" do saque")});
   say("Pegou "+takenQty+"× "+takenItem.n+".",2500);
  }
  draw();return}
 if(a=="cat")cat=id;
 else if(a=="gname"){if(!master)return;const nm=(g.gn||"").trim().slice(0,40);if(!nm){say("Escreva o nome do grupo.");return}
  saveG(o=>({...o,name:nm}));g={...g,gn:undefined};say("Nome do grupo salvo.",2500);return}
 else if(a=="tab"){tab=id;cat="all";msg="";tabFx=true}
 else if(a=="sel"){sel=id;cat="all";msg="";if(e.target.closest(".ov-row"))mtab="bag"}
 else if(a=="code"||a=="mcode"){
  if(!sure(a+id))return;
  await newCode(a=="mcode"?"mestre":id||sel);return}
 else if(a=="mkall"){for(const k of Object.keys(P))if(!docs[k]||!sec[k])await newCode(k);return}
 else if(a=="add"){if(!f.n.trim()){say("Dê um nome ao item.");return}
  const it=buildItem(),qty=clamp(parseInt(f.q)||1,1,999),eid=f.eid,wantSave=f.saveM;let err=null;
  mod(d=>{
   if(eid){
    const ix=d.items.findIndex(x=>x.id==eid);if(ix<0){err="Item não encontrado.";return err}
    const old=d.items[ix],eq=!!(old.eq&&WPN.includes(it.c)&&qty==1);
    const bs=bodySlotOf(it),worn=!!(old.worn&&qty==1&&bs&&!d.items.some(x=>x!==old&&x.worn&&bodySlotOf(x)==bs));
    const delta=r2((eq||worn?0:it.s*qty)-(old.eq||old.worn?0:old.s*old.q));
    if(delta>0){err=noRoom(d,delta);if(err)return err}
    const nw={...it,id:old.id,q:qty,...(eq?{eq:true}:{}),...(worn?{worn:true}:{}),...(old.qual?{qual:old.qual}:{}),...(old.mods?{mods:old.mods}:{})};
    if(hasDurability(nw)&&typeof old.dur=="number"){
     const antes=durOfItem(old),max=durOfItem(nw).max;
     nw.dur=antes&&antes.cur>=antes.max?max:Math.min(old.dur,max);
    }
    d.items[ix]=nw;
    note(d,"Editou "+it.n);
   }else{
    err=noRoom(d,r2(it.s*qty));if(err)return err;
    put(d,it,qty);note(d,"Adicionou "+qty+"× "+it.n);
   }
  });
  if(!err){f=blankF(f.c);mSearch="";if(wantSave)saveModel(it);if(eid)say("Item atualizado.",2500);else draw()}
  return}
 else if(a=="q+")return mod(d=>{const i=d.items.find(x=>x.id==id);if(!i)return;if(i.eq)return"Guarde a arma antes de aumentar.";if(i.worn)return"Tire a peça antes de aumentar.";if(i.q>=999)return"Máximo de 999 por pilha.";const r=noRoom(d,i.s);if(r)return r;i.q++;note(d,"+1 "+i.n)});
 else if(a=="q-"){const i0=plain[who()]?.items.find(x=>x.id==id);if(!i0)return;
  if(i0.q==1&&(i0.c=="unica"||i0.v>10000)&&!sure(a+id))return;
  const run=()=>mod(d=>{const i=d.items.find(x=>x.id==id);if(!i)return;note(d,"−1 "+i.n);drop(d,i)},null,"−1 "+i0.n);
  if(i0.q<=1){SMEV.exitItem(id,run);return}return run()}
 else if(a=="del"){const cur=plain[who()];const i=cur?.items.find(x=>x.id==id);if(!i)return;
  if((i.c=="unica"||i.v>10000)&&!sure(a+id))return;
  SMEV.exitItem(id,()=>mod(d=>{const x=d.items.find(y=>y.id==id);if(x)note(d,"Descartou "+x.q+"× "+x.n);d.items=d.items.filter(y=>y.id!=id)},null,"Descartou "+i.n));
  return}
 else if(a=="q5"){const i0=plain[who()]?.items.find(x=>x.id==id);if(!i0)return;
  const run=()=>mod(d=>{const i=d.items.find(x=>x.id==id);if(!i)return;const n=Math.min(5,i.q);note(d,"−"+n+" "+i.n);i.q-=n-1;drop(d,i)},null,"−"+Math.min(5,i0.q)+" "+i0.n);
  if(i0.q<=5){SMEV.exitItem(id,run);return}return run()}
 else if(a=="fill"){SMEV.popNum("Fome/Sede/Sono cheios","pos",b);return mod(d=>{const fm=maxOf(d,who(),"fomeMax"),sm=maxOf(d,who(),"sedeMax"),som=maxOf(d,who(),"sonoMax");d.fome=Math.max(d.fome??0,fm);d.sede=Math.max(d.sede??0,sm);d.sono=Math.max(d.sono??0,som);d.awake=0;d.stim=0;d.stimCrash=false;note(d,"Fome, sede e sono cheios (descansado)")})}
 else if(a=="eat"){
  if(document.querySelector(".roll"))return;
  const wid=who(),i0=plain[wid]?.items.find(x=>x.id==id);if(!i0)return;
  const run=()=>{
   let healRoll=null,overNote="",popTxt="";
   mod(d=>{
    const i=d.items.find(x=>x.id==id);if(!i)return;
    const h=healDie(i.n),max=maxOf(d,wid,"pvMax"),pv=d.pv??max;
    if(h&&pv>=max)return"PV já está no máximo.";
    const m=i.e?T.find(x=>x[0].toLowerCase()==i.e.toLowerCase()):null;
    const em=i.e?(m?{n:m[0],c:m[1],s:m[2],v:m[5]||0,fo:0,se:0}:{n:i.e,c:"vazio",s:0.1,v:0,fo:0,se:0}):null;
    drop(d,i);
    if(em){const r=noRoom(d,em.s);if(r)return r;put(d,em,1)}
    const fm=maxOf(d,wid,"fomeMax"),sm=maxOf(d,wid,"sedeMax");
    if(i.fo){
     const curF=d.fome??fm,limF=i.ov?fm+OVERFEED:Math.max(fm,curF);
     d.fome=clamp(curF+i.fo,0,limF);
     popTxt+="+"+N(i.fo)+" fome ";
     if(d.fome>fm)overNote="Muito saciado ("+N(d.fome)+"/"+N(fm)+")!";
    }
    if(i.se){
     const curS=d.sede??sm,limS=i.ov?sm+OVERFEED:Math.max(sm,curS);
     d.sede=clamp(curS+i.se,0,limS);
     popTxt+="+"+N(i.se)+" sede ";
     if(d.sede>sm)overNote=(overNote?overNote+" · ":"")+"Bem hidratado ("+N(d.sede)+"/"+N(sm)+")!";
    }
    const sg=sleepGain(i);
    if(sg){
     const som=maxOf(d,wid,"sonoMax"),curSo=d.sono??som,limSo=i.ov?som+OVERSLEEP:Math.max(som,curSo);
     d.sono=clamp(curSo+sg,0,limSo);
     const sh=stimHoursOf(i);
     if(sh){d.stim=Math.min(8,Math.max(0,Math.round(d.stim||0))+sh);d.stimCrash=true}
     popTxt+="+"+N(sg)+" sono"+(sh?" +"+sh+"h estim.":"");
     if(d.sono>som)overNote=(overNote?overNote+" · ":"")+"Bem descansado ("+N(d.sono)+"/"+N(som)+")!";
     else if(sh)overNote=(overNote?overNote+" · ":"")+"Estimulado por "+sh+"h (rebote ao acabar)";
    }
    if(h){
     const extra=SMARV.fx("enfermaria")?1+Math.floor(Math.random()*SMARV.val("enfermaria","x1")):0,n=1+Math.floor(Math.random()*h)+extra;
     d.pv=Math.min(max,pv+n);
     healRoll={who:wid,k:"Cura · "+i.n,x:"1d"+h+(extra?" + 1d"+SMARV.val("enfermaria","x1"):"")+" → +"+n+" PV ("+pv+" → "+d.pv+"/"+max+")",r:n,a:[n],s:h,t:Date.now()};
     note(d,i.n+": +"+n+" PV (1d"+h+(extra?" + 1d"+SMARV.val("enfermaria","x1")+" enfermaria":"")+") → "+d.pv+"/"+max);
    }else{
     note(d,(i.c=="alim"?"Consumiu 1 ":"Usou 1 ")+i.n+(overNote?" · "+overNote:""));
    }
    /* Cozinha da base: comida quente, uma vez por dia */
    if(SMARV.fx("cozinha")&&/ \(quente\)$|^Café quente$/.test(i.n)&&d.coz!==SMRADIO.dia){
     const em2=maxOf(d,wid,"estMax"),p0=d.pv??max;d.coz=SMRADIO.dia;
     const cp=SMARV.val("cozinha","x1"),ce=SMARV.val("cozinha","x2");if(p0<max)d.pv=Math.min(max,p0+cp);
     if(em2>0&&(d.est??em2)<em2)d.est=Math.min(em2,(d.est??em2)+ce);
     overNote=(overNote?overNote+" · ":"")+"Cozinha da base: +"+cp+" PV, +"+ce+" EST";
     note(d,"Cozinha da base: +"+cp+" PV, +"+ce+" EST");
    }
    if(/antibiotico|antisseptico/.test(SMICON.norm(i.n))){
     const icl=infClockOf(d);
     if(icl&&icl.stage<3){
      d.infDays=Math.max(0,icl.days-1);d.infHold=true;
      overNote=(overNote?overNote+" · ":"")+"Infecção estabilizada hoje (−1 dia)";
      note(d,`Tratamento (${i.n}): infecção estabilizada (${d.infDays}/${icl.max})`);
     }
    }
   },null,healDie(i0.n)?null:(i0.c=="alim"?"Consumiu ":"Usou ")+i0.n);
   if(healRoll){
    const l=[healRoll,...(rolls[wid]?.l||[])].slice(0,10);
    rolls[wid]={l};
    enq(()=>db.doc("rolls/"+wid).set({l}));
    DICE.play(healRoll,P[wid],()=>{draw();SMFX.pulsePositive("heal");SMEV.popNum("+"+healRoll.r+" PV","pos")});
   }else{
    if(popTxt.trim())SMEV.popNum(popTxt.trim(),overNote?"gold":"pos",b);
    if(overNote){SMFX.pulsePositive("saciado");say(overNote,3500)}
   }
  };
  const h0=healDie(i0.n),d0=plain[wid],max0=maxOf(d0,wid,"pvMax");
  if(h0&&(d0.pv??max0)>=max0){say("PV já está no máximo.");return}
  if(i0.q<=1&&!h0){SMEV.exitItem(id,run);return}
  run();return}
 else if(a=="eqp")return mod(d=>{const i=d.items.find(x=>x.id==id);if(!i)return;
  if(i.eq){const r=noRoom(d,i.s);if(r)return r;d.items=d.items.filter(x=>x!==i);const{eq,id:_,q,...it}=i;put(d,it,q);note(d,"Guardou "+i.n);return}
  const need=handsOf(i),used=handsUsed(d);
  if(used+need>2){
   if(need==2&&used>0)return"Esta arma exige as 2 mãos. Guarde o que está equipado antes.";
   return"Suas 2 mãos já estão ocupadas. Guarde uma arma antes.";
  }
  let nid=i.id;
  if(i.q>1){i.q--;nid=uid();d.items.push({...i,id:nid,q:1,eq:true})}else i.eq=true;
  eqFlashId=nid;setTimeout(()=>{if(eqFlashId==nid)eqFlashId=""},900);
  note(d,(used==1&&need==1?"Equipou na 2ª mão: ":"Equipou ")+i.n)},null,"Equipamento alterado");
 else if(a=="dis"){const cur=plain[sel];const i=cur?.items.find(x=>x.id==id);if(!i||!i.v)return;
  const run=()=>{SMEV.popNum("+"+N(i.v)+" sucata","gold",b);
   mod(d=>{const it=d.items.find(x=>x.id==id);if(!it)return;note(d,"Desmontou 1 "+it.n);drop(d,it)},
    ()=>{const n={id:uid(),t:"Desmontagem: "+i.n+" ("+P[sel]+")",v:i.v};saveG(o=>({...o,log:[...(o.log||[]).filter(x=>x.id!=n.id),n]}))})};
  if(i.q<=1){SMEV.exitItem(id,run);return}
  run();return}
 else if(a=="pv+"||a=="pv-"||a=="est+"||a=="est-"){
  const kind=a.startsWith("pv")?"pv":"est",dir=a.endsWith("+")?1:-1;
  return mod(d=>{const max=maxOf(d,who(),kind=="pv"?"pvMax":"estMax"),old=d[kind]??0,nv=clamp(old+dir,0,max);
   d[kind]=nv;
   if(nv!==old){
    SMEV.popNum((dir>0?"+":"−")+"1 "+(kind=="pv"?"PV":"EST"),dir>0?"pos":"neg",b);
    if(kind=="pv"&&dir>0&&nv>old&&old<max*.5)SMFX.pulsePositive("heal");
    if(kind=="pv"&&dir<0&&nv<old)SMFX.bleedBurst();
   }
   note(d,(kind=="pv"?"PV ":"Estabilidade ")+nv+" / "+max)},null,(kind=="pv"?"PV ":"EST ")+(dir>0?"+1":"−1"))}
 else if(a=="fo+"||a=="fo-"||a=="se+"||a=="se-"||a=="so+"||a=="so-"){
  const kind=a.startsWith("fo")?"fome":a.startsWith("se")?"sede":"sono",dir=a.endsWith("+")?1:-1;
  const limExtra=kind=="sono"?OVERSLEEP:OVERFEED,lab=kind=="fome"?"Fome":kind=="sede"?"Sede":"Sono";
  return mod(d=>{const max=maxOf(d,who(),kind+"Max"),cur=d[kind]??max;
   const hi=dir>0?(master?max+limExtra:Math.max(max,cur)):Math.max(max,cur),nv=clamp(cur+dir,0,hi);
   d[kind]=nv;
   if(nv!==cur){
    SMEV.popNum((dir>0?"+":"−")+"1 "+lab,nv>max?"gold":dir>0?"pos":"neg",b);
    if(kind=="sono"&&dir>0&&nv>max)SMFX.pulsePositive("rest");
   }
   note(d,lab+" "+nv+" / "+max)},null,lab+" "+(dir>0?"+1":"−1"))}
 else if(a=="pay"){const k=sel,v=!canPay(k);return saveG(o=>({...o,pode:{...(o.pode||{}),[k]:v}}))}
 else if(a=="dia"||a=="dia+"||a=="dia-"){if(!master)return;const cur=SMRADIO.dia,raw=String(g.dia===undefined?cur:g.dia).trim(),n=a=="dia"?(/^\d{1,5}$/.test(raw)?+raw:NaN):cur+(a=="dia+"?1:-1);
  if(!(n>=0&&n<=99999)){say("Digite um dia entre 0 e 99999.");return}g.dia=undefined;
  if(n>cur){lastDia=n;SMEV.showDayCut(n,grp.hora,grp.clima)}else lastDia=n;
  say("Dia "+n+" salvo.",2500);return saveG(o=>({...o,dia:n}))}
 else if(a=="la"){const v=M(g.v);if(!g.t.trim()||!v){say("Preencha a anotação e o valor.");return}
  if(!master&&!canPay(me)){say("Você não pode mexer na sucata do grupo.");return}
  const signed=g.k=="-"?-v:v;
  SMEV.popNum((signed>0?"+":"−")+N(Math.abs(signed))+" sucata",signed>0?"gold":"neg",b);
  const n={id:uid(),t:g.t.trim()+(master?"":" ("+P[me]+")"),v:signed};saveG(o=>({...o,log:[...(o.log||[]).filter(x=>x.id!=n.id),n]}));SMNOTAS.logDiary("gasto",`${n.t} (${signed>0?"+":"−"}${N(Math.abs(signed))} sucata)`);g={...g,t:"",v:""};msg="";return}
 else if(a=="lx"&&!sure(a+id))return;
 else if(a=="lx")return saveG(o=>({...o,log:(o.log||[]).filter(x=>x.id!=id)}));
 else if(a=="va"){if(!g.vn.trim()){say("Dê um nome ao veículo.");return}
  const n={id:uid(),n:g.vn.trim(),cap:Math.max(1,F(g.vc)),fuel:100,intg:100,items:[]};saveG(o=>({...o,veic:[...(o.veic||[]).filter(x=>x.id!=n.id),n]}));g={...g,vn:"",vc:""};msg="";return}
 else if(a=="vx"&&!sure(a+id))return;
 else if(a=="vx")return saveG(o=>({...o,veic:(o.veic||[]).filter(x=>x.id!=id)}));
 draw()});


/* ---------- início ---------- */
(async()=>{
 SMFX.init(SMEV.tremor);
 SMEV.init({P,CLIMAS,CAMP_Q,E,fmtH,todLab,grp:()=>grp,plain:()=>plain,master:()=>master,me:()=>me,maxOf,condsOf,condBase});
 SMMAP.init({db:()=>db,master:()=>master,me:()=>me,grp:()=>grp,plain:()=>plain,saveG,mod,put,note,noRoom,atrOf,pushRoll,allModels,ic,N,r2,clone,CLIMAS,fmtH,advanceHours:(h,r)=>advanceHours(h,true,r),logDiary:SMNOTAS.logDiary,openMap:()=>{tab="map";draw()},draw,enq,say,sure,P,E,uid,clamp});
 const modDe=(id,fn)=>{const cur=plain[id];if(!cur)return;const d=clone(cur);d.items=d.items||[];fn(d);plain[id]=d;draw();persist(id,d)};
 /* ponte para os módulos de fora */
for(const[k,f]of Object.entries({master:()=>master,me:()=>me,grp:()=>grp,plain:()=>plain,db:()=>db,txG:()=>txG,modDe:()=>modDe,put:()=>put,note:()=>note,say:()=>say}))Object.defineProperty(window,k,{get:f,configurable:true});
SMMED.init({db:()=>db,master:()=>master,me:()=>me,grp:()=>grp,plain:()=>plain,P,E,uid,maxOf,note,modDe,txG,draw,say,logDiary:SMNOTAS.logDiary,
  usar:(id,itemId,por)=>modDe(id,d=>{const i=d.items.find(x=>x.id==itemId);if(!i)return;
   const m=i.e?T.find(x=>x[0].toLowerCase()==i.e.toLowerCase()):null;
   drop(d,i);if(i.e){const em=m?{n:m[0],c:m[1],s:m[2],v:m[5]||0,fo:0,se:0}:{n:i.e,c:"vazio",s:.1,v:0,fo:0,se:0};if(!noRoom(d,em.s))put(d,em,1)}
   note(d,"Usou 1 "+i.n+" no "+por)})});
 SMNOTAS.init({master:()=>master,me:()=>me,sel:()=>sel,who,plain:()=>plain,grp:()=>grp,P,E,av,uid,clone,saveG,mod,draw,say,sure,maxOf,dia:()=>SMRADIO.dia});
 SMCOMB.init({master:()=>master,me:()=>me,grp:()=>grp,plain:()=>plain,P,E,N,av,uid,clamp,atrOf,maxOf,saveG,draw,say,sure,logDiary:SMNOTAS.logDiary,openPlayer:k=>{sel=k;tab="bag";mtab="stat";draw()}});
 SMDM.init({master:()=>master,E,uid,clone,clamp,saveG,draw,say,logDiary:SMNOTAS.logDiary});
 SMBASE.init({master:()=>master,who,grp:()=>grp,plain:()=>plain,P,E,N,ic,uid,r2,clamp,clone,canPay,gForm:()=>g,noRoom,put,drop,note,mod,txG,saveG,draw,say,sure,logDiary:SMNOTAS.logDiary});
 SMARV.init({master:()=>master,grp:()=>grp,saveG,say,draw,logDiary:SMNOTAS.logDiary});
 SMOF.init({grp:()=>grp,plain:()=>plain,master:()=>master,me:()=>me,who,canPay,atrOf,sleepState,condsOf,condBase,infStageOf,condLabel,tot,free,noRoom,put,drop,note,mod,txG,saveG,enq,db:()=>db,pushRoll,draw,say,sure,ding,av,ic,uid,N,E,r2,clamp,popNum:SMEV.popNum,logDiary:SMNOTAS.logDiary});
 ensureAssets();buildTop();draw();
 try{const u=await claude.use("user");if(u)ed=!!((await u.canEdit())||(await u.isOwner()))}catch(_){}
 try{db=await claude.use("db")}catch(_){db=SMDB}
 if(!db){ready=true;say("Banco indisponível. Entre com a sua conta e peça acesso ao mestre.",12000);return}
 setTimeout(()=>{if(!ready){ready=true;say("Sem resposta do banco. Peça ao mestre para liberar seu acesso.",12000)}},10000);
 function useBat(){if(master)return"Mestre";if(!me||!plain[me])return null;
 const its=(plain[me].items||[]).filter(x=>x.c!="vazio");
 const it=its.find(x=>/^(pilhas?|bateria)$/.test(SMICON.norm(x.n)))||its.find(x=>/pilha|bateria/.test(SMICON.norm(x.n)));
 if(!it)return null;const nm=it.n;
 mod(d=>{const x=d.items.find(y=>y.id==it.id);if(!x)return;note(d,"Usou 1 "+x.n+" no rádio");drop(d,x)});return nm}
 window.SMFITA?.init({saveG,put,uid,sure,allModels,db:()=>db,master:()=>master,me:()=>me,plain:()=>plain,modDe:()=>modDe,note,pushRoll,atrOf,draw,say,P,E,dia:()=>SMRADIO.dia});
 SMRX.init({db:()=>db,master:()=>master,me:()=>me,draw,enq,say,P,useBat});
 db.collection("players").onSnapshot(s=>{docs={};s.docs.forEach(x=>docs[x.id]=x.data());ready=true;refresh().then(restore).catch(()=>{})},
  er=>{ready=true;say("Sem acesso aos dados ("+er.code+"). Peça ao mestre para liberar seu acesso.",12000)});
 db.collection("entregas").onSnapshot(s=>{
  entr={};s.docs.forEach(x=>entr[x.id]=x.data());
  if(seenEntr===null){markSeenEntr()}
  else if(!master&&me){
   let fresh=false;
   for(const[k,e]of Object.entries(entr)){
    const sig=entrSig(k,e);
    if(!seenEntr.has(sig)){seenEntr.add(sig);if(!e.done&&!taken.has(k)&&e.to==me)fresh=true}
   }
   if(fresh){ding();navigator.vibrate?.([40,30,40])}
  }
  draw()},()=>{});
 db.collection("rolls").onSnapshot(s=>{rolls={};s.docs.forEach(x=>rolls[x.id]=x.data());
  draw()},()=>{});
 db.collection("pins").onSnapshot(s=>{const p={};s.docs.forEach(x=>p[x.id]=x.data());SMMAP.setPins(p);draw()},()=>{});
 db.doc("group/main").onSnapshot(s=>{
  if(s.exists)grp={...grp0(),...s.data()};
  const curD=typeof grp.dia==="number"?grp.dia:SMRADIO.dia;
  const rAt=grp.rest?.at||0;
  let showedRest=false;
  if(lastRestAt!==null&&rAt&&rAt!==lastRestAt&&Date.now()-rAt<20000&&(me||master)){
   SMEV.showRestCut(grp.rest);if(!grp.rest.ambush)SMFX.pulsePositive("rest");showedRest=true;
  }
  lastRestAt=rAt;
  if(!showedRest&&lastDia!==null&&curD>lastDia&&(me||master))SMEV.showDayCut(curD,grp.hora,grp.clima);
  lastDia=curD;
  const ev=grp.ev;
  if(ev&&ev.id&&ev.id!==lastEvId){
   lastEvId=ev.id;try{sessionStorage.setItem("sm-evid",ev.id)}catch(_){}
   if(Date.now()-(ev.at||0)<35000&&(me||master))SMEV.playLiveEvent(ev);
  }
  const blkNow=!!grp.blackout;
  if(lastBlk!==null&&blkNow!==lastBlk&&(me||master))SMFX.playBlackout(blkNow);
  lastBlk=blkNow;
  SMEV.syncTimer();
  const sqNow=!!(grp.saqueOn&&(grp.saque||[]).length);
  if(lastSaqueOn===false&&sqNow&&!master&&me){ding();navigator.vibrate?.([40,30,40])}
  lastSaqueOn=sqNow;
  applyDia();draw();SMMED.sync()},()=>{});
 db.doc("meta/master").onSnapshot(s=>{mh=s.exists?s.data():null;draw()},()=>{});
 if(ed!==false)db.collection("secrets").onSnapshot(s=>{rawSec={};s.docs.forEach(x=>rawSec[x.id]=x.data());readSec()},()=>{});
})();
})();
