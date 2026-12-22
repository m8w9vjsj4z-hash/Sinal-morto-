/* Sinal Morto (v30) — Overlays cinematográficos, ECG, cronômetro, céu e feedback visual (SMEV). */
var SMEV=(()=>{
let C=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const WATCH_LINES=["A fogueira baixou. Algo raspou no metal lá fora.","O rádio chiou uma vez na madrugada e calou.","Você passou horas vigiando as sombras imóveis.","Passos distantes contornaram o perímetro e sumiram."];
const DREAM_LINES=["Você sonhou com vozes conhecidas chamando no escuro.","As paredes pareciam respirar enquanto você dormia.","Você acordou ofegante, sem saber onde estava por um segundo.","O mesmo zumbido de estática ecoou dentro do seu sonho."];
const PEACE_LINES=["Pela primeira vez em dias, o silêncio trouxe descanso.","A noite passou sem incidentes. O amanhecer chegou calmo.","O abrigo segurou o frio até o sol nascer."];
const pickOne=arr=>arr[Math.floor(Math.random()*arr.length)];

const SKY=`<svg class="sky" viewBox="0 0 360 76" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
<g class="sky-cel">
 <circle class="sky-sun dawn" cx="56" cy="56" r="20"/><circle class="sky-sun dusk" cx="304" cy="54" r="22"/>
 <g class="sky-night">
  <path class="sky-moon" d="M312 10a10 10 0 1 0 11 14 8 8 0 1 1-11-14z"/>
  <circle class="st" cx="22" cy="12" r="1"/><circle class="st s2" cx="48" cy="18" r=".9"/><circle class="st" cx="74" cy="9" r="1.2"/>
  <circle class="st s2" cx="118" cy="14" r=".9"/><circle class="st" cx="144" cy="8" r="1"/><circle class="st s2" cx="176" cy="17" r="1.1"/>
  <circle class="st" cx="212" cy="10" r=".9"/><circle class="st s2" cx="258" cy="15" r="1.2"/><circle class="st" cx="282" cy="8" r=".9"/>
  <circle class="st s2" cx="342" cy="13" r="1.1"/>
 </g>
</g>
<path d="M0 74H360"/>
<path class="f" d="M6 74V44l9-5 7 4v31"/><path class="f" d="M26 74V26l6-3 3 5 10-3 4 6v43"/><path d="M32 36h5M32 44h5M32 52h5M42 36h4M42 44h4"/>
<path class="f" d="M56 74V46l8-7 9 7v28"/><path d="M64 39V30M60 30h8"/>
<path class="f" d="M80 74V14l8 5 9-7 8 6v56"/><path d="M86 28h4M96 28h4M86 38h4M96 38h4M86 48h4M96 48h4M86 58h4"/><path d="M92 19l-3 10 5 6-4 9"/>
<path class="f" d="M112 74V44l12-8 14 8v30"/><path d="M118 52h4M128 52h4M118 62h4"/>
<path class="f" d="M146 74V30l7-9 8 6 3-8 9 4v51"/><path d="M152 40h4M162 40h4M152 50h4M152 60h4M162 60h4"/>
<path class="f" d="M180 74V50h20v24"/><path class="f" d="M200 74V36l14-6 12 9v35"/><path d="M206 46h4M216 46h4M206 56h4"/>
<path class="f" d="M236 74V10l9 6 9-4 7 8v54"/><path d="M243 24h4M243 34h4M243 44h4M253 30h4M253 40h4M253 50h4"/><path d="M245 6v-5"/>
<path class="f" d="M268 74V48l10-8v34"/><path class="f" d="M284 74V30l8-5 8 6 7-3v46"/><path d="M290 40h4M290 50h4M300 42h4"/>
<path class="f" d="M312 74V52l12-9 12 9v22"/><path class="f" d="M340 74V38l8-4 12 6v34"/><path d="M346 46h4M346 56h4"/>
<path d="M0 22c60 8 110 8 170 2M170 24c60 8 130 8 190-4" stroke-dasharray="1 3"/><path d="M300 12l4-3 4 3M312 8l4-3 4 3"/>
<path d="M128 22c-4-5 4-8 0-13s4-8 1-12" stroke-dasharray="2 2"/></svg>`;

function tremor(sm){
 const w=document.querySelector(".w");if(!w)return;
 const c=sm?"tremor-sm":"tremor";
 w.classList.remove("tremor","tremor-sm");void w.offsetWidth;w.classList.add(c);
 setTimeout(()=>w.classList.remove(c),sm?380:600);
}

function popNum(txt,cls,el){
 const r=el&&el.getBoundingClientRect?el.getBoundingClientRect():null;
 const x=r&&r.width?r.left+r.width/2:window.innerWidth/2;
 const y=r&&r.height?r.top:window.innerHeight*.32;
 const n=document.createElement("span");
 n.className="fnum "+(cls||"");n.textContent=txt;
 n.style.left=clamp(x,44,window.innerWidth-44)+"px";
 n.style.top=clamp(y,40,window.innerHeight-40)+"px";
 document.body.appendChild(n);
 setTimeout(()=>n.remove(),1000);
}

function exitItem(iid,fn){
 const reduced=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion:reduce)").matches;
 const el=!reduced&&document.querySelector(`.it[data-iid="${CSS.escape?CSS.escape(iid):iid}"]`);
 if(!el){fn();return}
 if(el.classList.contains("it-out"))return;
 el.classList.add("it-out");
 setTimeout(fn,180);
}

function showDayCut(dia,hora,clima){
 if(!C)return;
 document.getElementById("daycut")?.remove();
 const h=typeof hora==="number"?hora:7,cl=C.CLIMAS[clima]?clima:"limpo";
 const o=document.createElement("div");o.id="daycut";o.className="daycut";o.setAttribute("role","status");
 o.innerHTML=`<div class="dc-in"><small>SINAL MORTO</small><b>DIA ${C.E(dia)}</b><i></i><span>${C.fmtH(h)} · ${C.todLab(h)} · ${C.E(C.CLIMAS[cl])}</span></div>`;
 const close=()=>{if(!o.isConnected)return;o.classList.add("out");setTimeout(()=>o.remove(),520)};
 o.onclick=close;
 document.body.appendChild(o);
 SMFX.playDayCut();
 setTimeout(close,2650);
}

function showRestCut(r){
 if(!C)return;
 document.getElementById("daycut")?.remove();
 const P=C.P,master=C.master(),me=C.me(),plain=C.plain();
 const qLab=C.CAMP_Q[r.q]?.l||"Acampamento",vNames=(r.v||[]).map(k=>P[k]).filter(Boolean),hNames=(r.half||[]).map(k=>P[k]).filter(Boolean);
 const onWatch=!master&&me&&(r.v||[]).includes(me);
 const onHalf=!master&&me&&(r.half||[]).includes(me);
 const amb=!!r.ambush;
 const dMe=!master&&me?plain[me]:null;
 const estM=dMe?C.maxOf(dMe,me,"estMax"):0,csMe=dMe?C.condsOf(dMe).map(C.condBase):[];
 const nightmare=!amb&&!onWatch&&dMe&&(csMe.includes("infectado")||csMe.includes("panico")||(estM>0&&(dMe.est??estM)/estM<.35));
 const cls=amb?"daycut ambushcut":onWatch?"daycut watchcut":nightmare?"daycut dreamcut":"daycut restcut";
 const head=amb?"⚠ SONO INTERROMPIDO":onWatch?"TURNO DE VIGÍLIA":onHalf?"MEIO TURNO · REVEZAMENTO":nightmare?"SONO PERTURBADO":"ACAMPAMENTO · "+qLab.toUpperCase()+(r.fire?" · 🔥 FOGUEIRA":"");
 const bigTxt=amb?"PERIGO NA MADRUGADA":"+"+r.h+" HORAS";
 const sub=amb?(onWatch||onHalf?"Você estava acordado quando o barulho estourou lá fora!":"Você acordou no susto! Algo se aproximou do acampamento."):
  onWatch?pickOne(WATCH_LINES):onHalf?"Você dividiu a vigília e conseguiu dormir metade do turno.":
  nightmare?pickOne(DREAM_LINES):(r.q=="abrigo"?pickOne(PEACE_LINES):(vNames.length?"Vigília: "+vNames.join(", "):(hNames.length?"Revezamento: "+hNames.join(", "):"Todos descansaram")));
 const o=document.createElement("div");o.id="daycut";o.className=cls;o.setAttribute("role","status");
 o.innerHTML=`<div class="dc-in"><small>${C.E(head)}</small><b>${C.E(bigTxt)}</b><i></i><span>DIA ${C.E(r.dia)} · ${C.fmtH(r.hora)} (${C.todLab(r.hora)})</span><em class="dc-v">${C.E(sub)}</em></div>`;
 const close=()=>{if(!o.isConnected)return;o.classList.add("out");setTimeout(()=>o.remove(),520)};
 o.onclick=close;
 document.body.appendChild(o);
 if(amb){SMFX.playAmbushWake();SMFX.flashRed(1);tremor();navigator.vibrate?.([130,50,160])}
 else if(nightmare){SMFX.playWhisper();navigator.vibrate?.([50,40,70])}
 else if(onWatch){SMFX.playDayCut()}
 else{SMFX.playRestCut()}
 setTimeout(close,amb?4000:3600);
}

let evTypeT=null;
function playLiveEvent(ev){
 if(!C||!ev||!ev.type)return;
 const master=C.master(),me=C.me(),E=C.E;
 if(ev.to&&!master&&ev.to!==me)return;
 if(ev.type=="whisper"&&master&&ev.to)return;
 document.getElementById("live-ev")?.remove();
 clearInterval(evTypeT);
 const o=document.createElement("div");o.id="live-ev";o.setAttribute("role","alert");
 const close=()=>{clearInterval(evTypeT);if(!o.isConnected)return;o.classList.add("out");setTimeout(()=>o.remove(),480)};
 o.onclick=close;

 if(ev.type=="eas"){
  o.className="lev lev-eas";
  const ttl=(ev.title||"TRANSMISSÃO INTERCEPTADA").toUpperCase(),txt=ev.text||"Sinal detectado na frequência de emergência.";
  o.innerHTML=`<div class="lev-box"><div class="eas-hd"><i>●</i><span>${E(ttl)}</span><i>●</i></div><p class="eas-msg" id="eas-t"></p><small>TOQUE PARA DISPENSAR</small></div>`;
  document.body.appendChild(o);
  SMFX.playEAS();navigator.vibrate?.([90,50,90]);
  const el=o.querySelector("#eas-t");let i=0;
  evTypeT=setInterval(()=>{
   if(!el.isConnected){clearInterval(evTypeT);return}
   i+=2;el.textContent=txt.slice(0,i);
   if(i%4===0)SMFX.playKeyClick();
   if(i>=txt.length)clearInterval(evTypeT);
  },36);
  setTimeout(close,Math.max(6500,txt.length*55+3800));
 }else if(ev.type=="chapter"){
  o.className="lev lev-chap";
  const ttl=ev.title||"NOVO CAPÍTULO",sub=ev.text||"";
  o.innerHTML=`<div class="dc-in"><small>SINAL MORTO</small><b>${E(ttl)}</b><i></i>${sub?`<span>${E(sub)}</span>`:""}</div>`;
  document.body.appendChild(o);
  SMFX.playChapter();
  setTimeout(close,4200);
 }else if(ev.type=="siren"){
  o.className="lev lev-siren";
  const ttl=(ev.title||"PERIGO IMINENTE").toUpperCase(),sub=ev.text||"Movimento hostil detectado nas proximidades.";
  o.innerHTML=`<div class="lev-box siren-box"><small>⚠ ALERTA TÁTICO</small><b>${E(ttl)}</b><p>${E(sub)}</p></div>`;
  document.body.appendChild(o);
  SMFX.playSiren();SMFX.flashRed(1);tremor();navigator.vibrate?.([120,60,120,60,180]);
  setTimeout(()=>{if(o.isConnected)SMFX.flashRed(.85)},1400);
  setTimeout(close,4300);
 }else if(ev.type=="whisper"){
  o.className="lev lev-whisp";
  const txt=ev.text||"Você ouviu algo se mexer no escuro…";
  o.innerHTML=`<div class="whisp-in"><small>SÓ VOCÊ OUVIU…</small><q>${E(txt)}</q></div>`;
  document.body.appendChild(o);
  SMFX.playWhisper();navigator.vibrate?.([40,50,40]);
  setTimeout(close,5200);
 }
}

let tBarIv=null,tLastSec=-1,tEndId=0;
function syncTimer(){
 if(!C)return;
 const tm=C.grp().timer,now=Date.now();
 let bar=document.getElementById("tbar");
 if(!tm||!tm.end){
  if(bar)bar.remove();
  clearInterval(tBarIv);tBarIv=null;tLastSec=-1;
  document.body.classList.remove("has-tbar");
  return;
 }
 const rem=tm.end-now;
 if(rem<=-4000){
  if(bar)bar.remove();
  clearInterval(tBarIv);tBarIv=null;
  document.body.classList.remove("has-tbar");
  return;
 }
 if(!bar){
  bar=document.createElement("div");bar.id="tbar";bar.className="tbar";bar.setAttribute("role","timer");
  document.body.appendChild(bar);
 }
 document.body.classList.add("has-tbar");
 const upd=()=>{
  const t=C.grp().timer;
  if(!t||!t.end){syncTimer();return}
  const ms=t.end-Date.now(),sec=Math.max(0,Math.ceil(ms/1000));
  if(ms<=-3500){syncTimer();return}
  const mm=String(Math.floor(sec/60)).padStart(2,"0"),ss=String(sec%60).padStart(2,"0");
  const pc=t.dur?clamp(ms/(t.dur*1000)*100,0,100):0;
  const urg=sec<=10&&sec>0,done=sec===0;
  bar.className="tbar"+(urg?" urg":"")+(done?" done":"");
  bar.innerHTML=`<div class="tb-in"><i>●</i><span class="g">${C.E(t.label||"CONTAGEM REGRESSIVA")}</span><b>${done?"00:00":mm+":"+ss}</b></div><s style="width:${pc.toFixed(1)}%"></s>`;
  if(sec!==tLastSec){
   tLastSec=sec;
   if(sec>0&&sec<=15&&(C.me()||C.master()))SMFX.playTick(sec<=5);
   if(done&&tEndId!==t.end&&(C.me()||C.master())){
    tEndId=t.end;
    SMFX.playTimerEnd();SMFX.flashRed(.9);tremor();navigator.vibrate?.([140,60,180]);
   }
  }
 };
 upd();
 if(!tBarIv)tBarIv=setInterval(upd,250);
}

function ecgStrip(d,wid){
 const pvM=C.maxOf(d,wid,"pvMax"),pv=d.pv??pvM,soM=C.maxOf(d,wid,"sonoMax"),so=d.sono??soM;
 const cs=C.condsOf(d).map(C.condBase);
 const dead=pvM>0&&d.pv!=null&&pv<=0;
 let cls="ecg-ok",bpm=72,sp="2.4s",lab="ESTÁVEL";
 if(dead){cls="ecg-dead";bpm=0;sp="0s";lab="SEM PULSO"}
 else if(cs.includes("panico")||(cs.includes("sangrando")&&pvM>0&&pv/pvM<.4)){cls="ecg-crit";bpm=142;sp=".88s";lab="CRÍTICO"}
 else if(cs.includes("infectado")){cls="ecg-inf";bpm=116;sp="1.25s";lab="INFECÇÃO"}
 else if(cs.includes("envenenado")){cls="ecg-ven";bpm=98;sp="1.5s";lab="TÓXICO"}
 else if(cs.includes("sangrando")||(pvM>0&&pv/pvM<.45)){cls="ecg-warn";bpm=112;sp="1.2s";lab="ACELERADO"}
 else if(cs.includes("exausto")||(soM>0&&so<=0)){cls="ecg-slow";bpm=52;sp="3.3s";lab="FRACO"}
 const path=dead
  ?"M0 17 H220"
  :"M0 17 H32 L38 17 L43 12 L48 17 H58 L62 21 L68 3 L74 28 L79 17 H92 L98 13 L105 17 H142 L148 12 L153 17 H163 L167 21 L173 3 L179 28 L184 17 H197 L203 13 L210 17 H220";
 return `<div class="ecg ${cls}" style="--ecg-s:${sp}" aria-label="Pulso cardíaco: ${bpm} BPM (${lab})"><svg viewBox="0 0 220 34" preserveAspectRatio="none" aria-hidden="true"><path class="ecg-bg" d="${path}"/><path class="ecg-ln" d="${path}"/></svg><div class="ecg-m"><b>${dead?"00":bpm}</b><span>BPM · ${lab}</span></div></div>`;
}

return{init(ctx){C=ctx},SKY,WATCH_LINES,DREAM_LINES,PEACE_LINES,pickOne,tremor,popNum,exitItem,showDayCut,showRestCut,playLiveEvent,syncTimer,ecgStrip};
})();
