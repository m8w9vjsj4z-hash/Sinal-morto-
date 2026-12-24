/* Sinal Morto — rádio da mesa (v19).
   Doc radio/main: {on, vis{id:bool}, at{x,y}, zones[{id,x,y,r,lv}], base,
     st[{id,f,n,tx,on,morse,loop,x,y,r,dur,exp}], ping, burst, useBat}
   Só o mestre grava. Jogadores sintonizam no próprio aparelho; o sinal depende do mapa, alcance e clima. */
var SMRX=(()=>{
const FMIN=87.5,FMAX=108,AR=1672/941,JUNK="xxxxx xxx xxxx xxxxxx xx xxxxx xxx xxxxxxx xxxx xx xxxxx xxxx xxx xxxxxx xxxx";
const BURST_MS=3500,BAT_MS=15000;
const MORSE={A:".-",B:"-...",C:"-.-.",D:"-..",E:".",F:"..-.",G:"--.",H:"....",I:"..",J:".---",K:"-.-",L:".-..",M:"--",N:"-.",O:"---",P:".--.",Q:"--.-",R:".-.",S:"...",T:"-",U:"..-",V:"...-",W:".--",X:"-..-",Y:"-.--",Z:"--..",0:"-----",1:".----",2:"..---",3:"...--",4:"....-",5:".....",6:"-....",7:"--...",8:"---..",9:"----."};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase();
const R0=()=>({on:false,vis:{},at:null,zones:[],base:45,st:[],ping:0,burst:0,useBat:true,priv:null});

/* gravações que já vêm com o site; a frequência muda sozinha se já houver outra estação perto */
/* v72: Lia e Frank saíram do rádio e viraram itens de fita (js/fitas.js) */
const FIXAS=[];
function fixas(r){
 r.st=(r.st||[]).filter(s=>s.id!="fixa-lia"&&s.id!="fixa-frank");
 for(const x of FIXAS){
  if(r.rem?.[x.id]||r.st.some(s=>s.id==x.id))continue;
  let f=x.f;while(r.st.some(s=>Math.abs(s.f-f)<.6))f=Math.round((f>=107?88:f+.7)*10)/10;
  r.st.push({...x,f,on:true,morse:false,loop:false,to:"",bg:"",voz:"1"});
 }
 return r;
}
let C=null,R=R0(),mode="pin",zs=null,zmv=false,zlv=60,zr=12,ts=null,tr=28;
let SF={id:"",f:"",n:"",tx:"",morse:false,loop:false,dur:"",to:"",au:"",bg:"",voz:"1",arq:""};
let PM={to:"akira",from:"FREQUÊNCIA PRIVADA",tx:""};
let lastPrivId=null,activePriv=null;
let lastOn=null,lastPing=null,lastBurst=null,open=false,ti=null,bti=null,mti=null,AC=null,A=null,tm=null;
let loadedFor=null,tapesOpen=false,rxNotice="",rxNoticeT=null,recFlash=0;
const S={c:0,f:0,v:40,pw:true,sq:false,bat:100,mem:[null,null,null],rec:[]};
const F=()=>clamp(FMIN+(S.c+150)/300*(FMAX-FMIN)+S.f/150,FMIN,FMAX);

/* ---------- memória local por jogador ---------- */
const lsKey=()=>"smrx:"+(C?(C.master()?"mestre":C.me()||"anon"):"anon");
function loadLocal(){
 const k=lsKey();if(loadedFor===k)return;loadedFor=k;
 let d=null;try{d=JSON.parse(localStorage.getItem(k)||"null")}catch(_){}
 S.c=typeof d?.c==="number"?clamp(d.c,-150,150):Math.round(Math.random()*300-150);
 S.f=typeof d?.f==="number"?clamp(d.f,-150,150):0;
 S.v=typeof d?.v==="number"?clamp(d.v,-135,135):40;
 S.sq=!!d?.sq;
 S.bat=typeof d?.bat==="number"?clamp(d.bat,0,100):100;
 S.mem=Array.isArray(d?.mem)&&d.mem.length==3?d.mem:[null,null,null];
 S.rec=Array.isArray(d?.rec)?d.rec.slice(0,12):[];
}
function saveLocal(){
 if(!loadedFor)return;
 try{localStorage.setItem(loadedFor,JSON.stringify({c:Math.round(S.c*10)/10,f:Math.round(S.f*10)/10,v:Math.round(S.v),sq:S.sq,bat:Math.round(S.bat),mem:S.mem,rec:S.rec.slice(0,12)}))}catch(_){}
}
const batUsed=()=>!!(C&&!C.master()&&R.useBat!==false);
const batDead=()=>batUsed()&&S.bat<=0;

/* ---------- sinal, alcance, morse e loop ---------- */
function interf(){
 const a=R.at;if(!a)return R.base;let W=0,T=0;
 for(const z of R.zones){const d=Math.hypot((a.x-z.x)*AR,a.y-z.y),r=z.r/100;if(d>=r)continue;const u=1-d/r,w=u*u*(3-2*u);T+=w*z.lv;W+=w}
 return clamp((T+Math.max(0,1-W)*R.base)/Math.max(1,W),0,100);
}
function distFactor(s){
 if(s.x==null||s.y==null||!R.at)return 1;
 const d=Math.hypot((R.at.x-s.x)*AR,R.at.y-s.y),r=(s.r||25)/100;
 if(d>=r)return 0;
 const u=1-d/r;
 return clamp(Math.pow(u,.65)*1.12,0,1);
}
function stAlive(s,now){return !!(s.on&&(!s.exp||now<s.exp))}
function expFactor(s,now){
 if(!s.exp)return 1;
 const rem=s.exp-now;if(rem<=0)return 0;
 if(rem>=15000)return 1;
 return clamp((rem/15000)*(.35+.65*Math.abs(Math.sin(now/170))),0,1);
}
function burstActive(now){return !!(R.burst&&now-R.burst>=0&&now-R.burst<BURST_MS)}
function stClarity(s,now=Date.now()){
 if(!stAlive(s,now))return 0;
 const I=burstActive(now)?100:interf();
 return clamp(distFactor(s)*expFactor(s,now)*(1-I/100),0,1);
}
function best(f,now=Date.now()){
 const burst=burstActive(now),I=burst?100:interf();
 let s=null,tq=0,df=1,ef=1;
 const me_=C?C.me():null,isM=C?C.master():false;
 for(const x of R.st){
  if(!stAlive(x,now))continue;
  if(x.to&&!isM&&x.to!==me_)continue;
  const d=distFactor(x);if(d<=0)continue;
  const e=expFactor(x,now),q=Math.exp(-Math.pow((f-x.f)/.12,2)),eff=q*d*e;
  if(eff>tq){tq=eff;s=x;df=d;ef=e}
 }
 return{s,tq,I,burst,df,ef,cl:burst?0:tq*(1-I/100)};
}
function mask(t,k,sd){
 if(k>=.95)return t;
 const G="▒░#%/\\|?*+=";let o="";
 for(let i=0;i<t.length;i++){const c=t[i];if(c==" "||c=="\n"){o+=c;continue}
  const h=((i*2654435761)>>>0)%1000/1000;o+=h<k-.03+.06*Math.sin(sd+i)?c:G[(i*7+sd)%G.length]}
 return o;
}

/* Morse: timeline determinística por timestamp */
const mCache=new Map();
function morseData(txt){
 if(mCache.has(txt))return mCache.get(txt);
 const U=110,clean=norm(txt).replace(/[^A-Z0-9\s]/g," ").replace(/\s+/g," ").trim()||"SOS";
 const segs=[];let vis="",tot=0;
 const push=(on,ms)=>{segs.push([on,ms]);tot+=ms};
 for(let i=0;i<clean.length;i++){
  const ch=clean[i];
  if(ch==" "){push(false,U*4);vis+=" / ";continue}
  const code=MORSE[ch];if(!code)continue;
  for(let j=0;j<code.length;j++){
   const dash=code[j]=="-";
   push(true,dash?U*3:U);
   vis+=dash?"−":"·";
   if(j<code.length-1)push(false,U);
  }
  push(false,U*3);vis+=" ";
 }
 push(false,U*10);
 const res={segs,tot:Math.max(1,tot),vis:vis.trim()};
 if(mCache.size>40)mCache.clear();
 mCache.set(txt,res);
 return res;
}
function morseOnAt(txt,now){
 const d=morseData(txt);let t=now%d.tot;
 for(const[on,ms]of d.segs){if(t<ms)return on;t-=ms}
 return false;
}

/* Loop linha por linha */
function loopText(txt,now){
 const lines=String(txt||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(!lines.length)return{gap:true,tx:""};
 const slot=5400,show=4200,tail=2200,cycle=lines.length*slot+tail,pos=now%cycle;
 if(pos>=lines.length*slot)return{gap:true,tx:"··· [repetindo fita] ···"};
 const idx=Math.floor(pos/slot),inSlot=pos%slot;
 if(inSlot>=show)return{gap:true,tx:"···"};
 return{gap:false,tx:lines[idx],idx:idx+1,total:lines.length};
}

/* ---------- áudio ---------- */
function startVoiceMod(){if(tm)return;tm=setInterval(()=>{if(A&&open)A.vm.gain.setTargetAtTime(Math.random()<.6?.4+Math.random()*.6:.06,AC.currentTime,.03)},120)}
function audioOn(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume();if(A){if(open)startVoiceMod();return}
 const n=AC.sampleRate*2,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
 const mk=(f,q)=>{const s=AC.createBufferSource();s.buffer=b;s.loop=true;const p=AC.createBiquadFilter();p.type="bandpass";p.frequency.value=f;p.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(p).connect(g);s.start();return g};
 const out=AC.createGain(),st=mk(2200,.5),vg=mk(950,1.1),vm=AC.createGain(),w=AC.createOscillator(),wg=AC.createGain();
 const mo=AC.createOscillator(),mg=AC.createGain();
 mo.type="sine";mo.frequency.value=740;mg.gain.value=0;mo.connect(mg).connect(out);mo.start();
 out.gain.value=0;wg.gain.value=0;out.connect(AC.destination);st.connect(out);vg.connect(vm).connect(out);w.connect(wg).connect(out);w.start();
 A={out,st,vg,vm,w,wg,mo,mg};clearInterval(tm);tm=null;
 if(open)startVoiceMod()}catch(_){}}
function beep(fr,dur=.06,g=.09){try{audioOn();const t=AC.currentTime,o=AC.createOscillator(),gn=AC.createGain();o.type="triangle";o.frequency.value=fr;
 gn.gain.setValueAtTime(g,t);gn.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(gn).connect(AC.destination);o.start(t);o.stop(t+dur+.01)}catch(_){}}
function mix(r,f,mOn,on,sqMute,loopGap){if(!A)return;const t=AC.currentTime,tc=.05;
 A.out.gain.setTargetAtTime(on?(S.v+135)/270:0,t,.04);
 const stLvl=r.burst?.26:sqMute?.004:.14*(1-r.cl*.85);
 A.st.gain.setTargetAtTime(stLvl,t,tc);
 const isMorse=!!(r.s&&r.s.morse&&r.tq>.25&&!r.burst);
 A.vg.gain.setTargetAtTime(!isMorse&&!loopGap&&!sqMute&&r.s?.5*Math.pow(r.cl,1.3):0,t,tc);
 A.mg.gain.setTargetAtTime(isMorse&&mOn?.22*Math.pow(r.cl,1.05):0,t,.012);
 A.w.frequency.setTargetAtTime(250+(r.s?Math.abs(f-r.s.f):1)*3500,t,.05);
 A.wg.gain.setTargetAtTime(!sqMute&&!r.burst&&r.s?.05*clamp(r.tq*(1-r.tq)*4,0,1):0,t,.05)}
function chime(){try{audioOn();const t=AC.currentTime;[880,660,880].forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f;
 g.gain.setValueAtTime(.15,t+i*.18);g.gain.exponentialRampToValueAtTime(.001,t+i*.18+.15);o.connect(g).connect(AC.destination);o.start(t+i*.18);o.stop(t+i*.18+.16)})}catch(_){}}
function burstSound(){try{audioOn();const t=AC.currentTime,n=Math.floor(AC.sampleRate*.45),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
 const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;g.gain.value=.22;s.connect(g).connect(AC.destination);s.start(t)}catch(_){}}

/* ---------- aparelho ---------- */
const scale=()=>{let h="";for(let f=88;f<=108.01;f+=.5){const p=(f-FMIN)/(FMAX-FMIN)*100,m=Number.isInteger(f);
 h+=`<i class="${m?"mj":""}" style="left:${p}%"></i>`;if(m&&f%2==0)h+=`<em style="left:${p}%">${f}</em>`}return h};
const mt=[-52,-26,0,26,52].map(a=>{const s=Math.sin(a*Math.PI/180),c=Math.cos(a*Math.PI/180);return `<line x1="${60+46*s}" y1="${64-46*c}" x2="${60+53*s}" y2="${64-53*c}"/>`}).join("");
const knob=(id,k,lbl,cls)=>`<div class="kb ${cls}"><div class="kn" id="${id}" tabindex="0" role="slider" aria-label="${lbl}" aria-valuemin="-150" aria-valuemax="150"><i></i></div><small>${lbl}</small></div>`;
const DEV=()=>`<div class="rxo" id="rx" role="dialog" aria-label="Rádio"><div class="rxd">
<div class="rxh"><b>R-47</b><span>FM</span><div class="rxbat" id="rxbat" hidden><span class="rxbw"><i id="rxbf"></i></span><em id="rxbt">100%</em><button type="button" class="rxchg" id="rxchg" data-rx="chg" title="Trocar pilhas da mochila"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-bolt"/></svg></button></div><button class="rxx" data-rx="close" aria-label="Fechar rádio">×</button></div>
<div class="rxw"><div class="rxs">${scale()}<u id="rxn"></u></div><span class="rxg"></span></div>
<div class="rxbar">
 <div class="rxfr"><button type="button" data-rx="f-" aria-label="Diminuir 0,1 MHz">−</button><output id="rxdf">87.5</output><button type="button" data-rx="f+" aria-label="Aumentar 0,1 MHz">+</button></div>
 <div class="rxmem" id="rxmem">${[0,1,2].map(i=>`<button type="button" class="rxm-b" data-mem="${i}" title="Toque: ir · Segure: salvar"><b>M${i+1}</b><span>—</span></button>`).join("")}</div>
</div>
<div class="rxm"><div class="rxv"><svg viewBox="0 0 120 70" aria-hidden="true"><path d="M19 32A52 52 0 0 1 101 32" fill="none" stroke="#1b1912" stroke-width="2"/><g stroke="#1b1912" stroke-width="2">${mt}</g><line id="rxne" x1="60" y1="64" x2="60" y2="16" stroke="#b3200f" stroke-width="2.2" stroke-linecap="round" transform="rotate(-52 60 64)"/><circle cx="60" cy="64" r="5" fill="#1b1912"/></svg><small>SINAL</small></div>
<div class="rxe"><i id="rxey"></i><small>SINTONIA</small><u class="rxmo" id="rxmo" title="Morse"></u></div>
<div class="rxn2"><div class="rxl" id="rxl">${"<i></i>".repeat(10)}</div><small>RUÍDO</small></div></div>
<div class="rxt" aria-live="off"><small id="rxts"></small><p id="rxtx"></p></div>
<div class="rxact">
 <button type="button" id="rxrec" data-rx="rec">● REC</button>
 <button type="button" id="rxtp" data-rx="tapes">REGISTROS (0)</button>
 <button type="button" id="rxsq" data-rx="sq" aria-pressed="false">SQL</button>
</div>
<div class="rxtapes" id="rxtapes" hidden></div>
<div class="rxk">${knob("k1","c","SINTONIA","")}${knob("k2","f","AJUSTE FINO","s")}${knob("k3","v","VOLUME","s")}<button class="rxp" id="rxp" data-rx="pw" aria-label="Liga/desliga" aria-pressed="true"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-power"/></svg></button></div>
<div class="rxsp"></div></div></div>`;

function rotKnob(id,key){
 const el=document.getElementById(id);if(!el)return;
 el.style.transform=`rotate(${S[key]}deg)`;el.setAttribute("aria-valuenow",Math.round(S[key]));
}
function setFreq(tf){
 const f=clamp(Math.round(tf*10)/10,FMIN,FMAX);
 S.c=clamp((f-FMIN)/(FMAX-FMIN)*300-150,-150,150);
 S.f=0;
 rotKnob("k1","c");rotKnob("k2","f");
 saveLocal();tick();
}
function setKnob(id,key,lo,hi,step){const el=document.getElementById(id);let d=null;
 const rot=()=>rotKnob(id,key);
 const ang=e=>Math.atan2(e.clientY-d.y,e.clientX-d.x)*180/Math.PI;
 el.onpointerdown=e=>{audioOn();el.setPointerCapture(e.pointerId);const r=el.getBoundingClientRect();d={x:r.left+r.width/2,y:r.top+r.height/2};d.a=ang(e);e.preventDefault()};
 el.onpointermove=e=>{if(!d)return;const a=ang(e);let q=a-d.a;q=((q+540)%360)-180;d.a=a;S[key]=clamp(S[key]+q,lo,hi);rot();tick()};
 el.onpointerup=el.onpointercancel=()=>{if(d){d=null;saveLocal()}};
 el.onkeydown=e=>{const k=/Right|Up/.test(e.key)?1:/Left|Down/.test(e.key)?-1:0;if(k){S[key]=clamp(S[key]+k*step,lo,hi);rot();saveLocal();tick();e.preventDefault()}};rot()}

function bindMem(){
 const box=document.getElementById("rxmem");if(!box)return;
 [...box.querySelectorAll("[data-mem]")].forEach(btn=>{
  const i=+btn.dataset.mem;let htm=null,held=false;
  const saveSlot=()=>{const cf=Math.round(F()*10)/10;S.mem[i]={f:cf};saveLocal();renderMem();beep(1080,.07,.08);flashNotice(`M${i+1} salva em ${cf.toFixed(1)} MHz`)};
  btn.onpointerdown=e=>{audioOn();held=false;htm=setTimeout(()=>{held=true;saveSlot()},520)};
  btn.onpointerup=()=>{clearTimeout(htm);if(held)return;
   if(S.mem[i]){setFreq(S.mem[i].f);beep(460,.03,.06)}else saveSlot()};
  btn.onpointerleave=btn.onpointercancel=()=>clearTimeout(htm);
  btn.oncontextmenu=e=>{e.preventDefault();clearTimeout(htm);saveSlot()};
 });
 renderMem();
}
function renderMem(){
 const box=document.getElementById("rxmem");if(!box)return;
 [...box.querySelectorAll("[data-mem]")].forEach(btn=>{
  const m=S.mem[+btn.dataset.mem];
  btn.classList.toggle("set",!!m);
  btn.querySelector("span").textContent=m?m.f.toFixed(1):"—";
 });
}
function renderTapes(){
 const btn=document.getElementById("rxtp"),dr=document.getElementById("rxtapes");
 if(btn){btn.textContent=`REGISTROS (${S.rec.length})`;btn.classList.toggle("on",tapesOpen)}
 if(!dr)return;
 dr.hidden=!tapesOpen;
 if(!tapesOpen)return;
 dr.innerHTML=S.rec.length?S.rec.map(x=>`<div class="rxt-i"><div class="rxt-h"><b>${E(x.f)} FM</b><span>${E(x.n)}</span><em>${E(x.t)}</em><button type="button" data-rx="rdel" data-id="${E(x.id)}" aria-label="Apagar gravação">×</button></div><p>${E(x.tx)}</p></div>`).join(""):`<div class="rxt-e">Nenhuma gravação. Toque em ● REC para guardar o trecho atual.</div>`;
}
function flashNotice(t){
 rxNotice=t;clearTimeout(rxNoticeT);
 rxNoticeT=setTimeout(()=>{rxNotice="";tick()},2400);
 tick();
}
function renderBat(){
 const wrap=document.getElementById("rxbat");if(!wrap)return;
 const show=batUsed();wrap.hidden=!show;if(!show)return;
 const p=Math.round(S.bat);
 wrap.classList.toggle("low",p<=20);
 document.getElementById("rxbf").style.width=p+"%";
 document.getElementById("rxbt").textContent=p+"%";
}

function tick(){
 if(!document.getElementById("rx"))return;
 const $=i=>document.getElementById(i),now=Date.now(),f=F(),b=best(f,now);
 const dead=batDead(),on=S.pw&&!dead;
 const r=on?b:{...b,s:null,tq:0,cl:0,burst:false};
 const sqMute=on&&S.sq&&!r.burst&&r.tq<.22;
 const hit=on&&!r.burst&&r.s&&r.tq>.28;
 const isMorse=!!(hit&&r.s.morse);
 const mOn=isMorse?morseOnAt(r.s.tx,now):false;
 const lp=hit&&!isMorse&&r.s.loop?loopText(r.s.tx,now):null;

 $("rxn").style.left=(f-FMIN)/(FMAX-FMIN)*100+"%";
 $("rxdf").textContent=f.toFixed(1);
 const needleDeg=!on?-52:r.burst?-52+Math.random()*95:-52+r.cl*104+(Math.random()-.5)*10*(1-r.cl);
 $("rxne").setAttribute("transform",`rotate(${needleDeg} 60 64)`);
 $("rxey").style.opacity=!on?.1:r.burst?.15+Math.random()*.4:.12+.88*r.tq;
 $("rxmo").classList.toggle("on",isMorse&&mOn&&r.cl>.12);
 $("rxmo").classList.toggle("show",isMorse);
 [...$("rxl").children].forEach((x,i)=>x.classList.toggle("on",on&&i<Math.round(r.I/10)));
 $("rxp").setAttribute("aria-pressed",on);
 $("rxsq").setAttribute("aria-pressed",S.sq);
 $("rxsq").classList.toggle("on",S.sq);
 $("rxrec").classList.toggle("on",now<recFlash);
 renderBat();

 const k=clamp((r.cl-.1)/.8,0,1),sd=Math.floor(now/450);
 let hdr="",body="";
 if(rxNotice){
  hdr="● R-47";body=rxNotice;
 }else if(activePriv&&on){
  hdr="PRIVADO · "+(activePriv.from||"FREQUÊNCIA OCULTA").toUpperCase();
  body=activePriv.tx+"\n\n[Toque em ● REC para guardar ou SQL para voltar ao dial]";
 }else if(dead){
  hdr="SEM BATERIA";body="Troque as pilhas no botão de carga acima (usa Pilhas ou Bateria da mochila).";
 }else if(!S.pw){
  hdr="APAGADO";body="";
 }else if(r.burst){
  hdr="INTERFERÊNCIA SEVERA";body=mask(JUNK,0,sd);
 }else if(sqMute){
  hdr="— SQUELCH · AGUARDANDO SINAL —";body="";
 }else if(hit){
  const rem=r.s.exp?Math.max(0,Math.ceil((r.s.exp-now)/1000)):0;
  const dying=rem>0&&rem<=15?" · SINAL FRACO":"";
  if(isMorse){
   hdr=`● MORSE · ${r.s.n.toUpperCase()}${dying}`;
   body=mask(morseData(r.s.tx).vis,k,sd);
  }else if(lp){
   hdr=`● FITA${lp.gap?"":` ${lp.idx}/${lp.total}`} · ${r.s.n.toUpperCase()}${dying}`;
   body=lp.gap?lp.tx:mask(lp.tx,k,sd);
  }else{
   hdr=(r.cl>=.65?"● CONECTADO · ":"● ")+r.s.n.toUpperCase()+dying;
   body=mask(r.s.tx,k,sd);
  }
 }else{
  hdr="— SEM SINAL —";body=mask(JUNK,0,sd);
 }
 $("rxts").textContent=hdr;
 $("rxtx").textContent=body;
 const som=hit&&!isMorse&&!activePriv&&(r.s.au||r.s.bg)?r.s:null;
 mix(r,f,mOn,on,sqMute,!!(lp&&lp.gap));
 if(A){SMAUD.tocar(AC,A.out,C.db(),som,som?Math.pow(r.cl,1.2):0);if(som&&som.au)A.vg.gain.setTargetAtTime(0,AC.currentTime,.05)}
}

function openRx(){if(open||!C)return;open=true;tapesOpen=false;rxNotice="";
 loadLocal();
 document.getElementById("rxb")?.classList.remove("blink");
 document.body.insertAdjacentHTML("beforeend",DEV());
 S.pw=!batDead();
 setKnob("k1","c",-150,150,3);setKnob("k2","f",-150,150,3);setKnob("k3","v",-135,135,10);
 bindMem();renderTapes();renderBat();
 document.getElementById("rx").addEventListener("pointerdown",audioOn,{once:true});
 audioOn();
 ti=setInterval(tick,55);
 clearInterval(bti);
 bti=setInterval(()=>{if(open&&S.pw&&batUsed()&&S.bat>0){S.bat=Math.max(0,S.bat-1);saveLocal();if(S.bat==0)beep(220,.25,.1)}},BAT_MS);
 tick()}
function closeRx(){open=false;SMAUD.parar();clearInterval(ti);clearInterval(bti);clearInterval(tm);tm=null;saveLocal();document.getElementById("rx")?.remove();try{AC&&AC.suspend()}catch(_){}}

/* ---------- sincronização ---------- */
const vis=()=>C&&(C.master()||(C.me()&&((R.on&&R.vis[C.me()]!==false)||activePriv)));
function sync(){if(!C)return;let b=document.getElementById("rxb");const v=!!vis();
 if(v&&!b){b=document.createElement("button");b.id="rxb";b.className="rxb";b.setAttribute("aria-label","Abrir rádio");
  b.innerHTML='<svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-radio"/></svg><span>RÁDIO</span>';b.onclick=openRx;(document.getElementById("dock")||document.body).appendChild(b)}
 if(b)b.hidden=!v;if(!v&&open)closeRx()}
function got(s){R=fixas({...R0(),...(s&&s.exists?s.data():{})});
 const pg=R.ping&&R.ping!==lastPing,go=lastOn===false&&R.on;
 const br=R.burst&&R.burst!==lastBurst&&Date.now()-R.burst<8000;
 const pv=R.priv,pvNew=pv&&pv.id&&pv.id!==lastPrivId&&Date.now()-(pv.at||0)<45000;
 if(pv&&pv.id)lastPrivId=pv.id;
 if(pvNew&&C.me()&&!C.master()&&pv.to===C.me()){
  activePriv=pv;sync();
  document.getElementById("rxb")?.classList.add("blink");
  chime();navigator.vibrate?.([80,50,80,50,120]);
  if(!open)openRx();else tick();
 }else if(lastOn!==null&&C.me()&&!C.master()&&(go||pg)){sync();if(vis()){document.getElementById("rxb")?.classList.add("blink");chime();navigator.vibrate?.([80,60,80]);openRx()}}
 else if(lastBurst!==null&&br&&C.me()&&!C.master()&&vis()){
  if(!open){document.getElementById("rxb")?.classList.add("blink");burstSound()}
  navigator.vibrate?.([110,40,110]);
 }
 lastOn=!!R.on;lastPing=R.ping;lastBurst=R.burst||0;
 C.draw();sync()}
function save(fn){fn(R);C.draw();sync();const d=JSON.parse(JSON.stringify(R));C.enq(()=>C.db().doc("radio/main").set(d))}
function fmtRem(ms){const s=Math.max(0,Math.ceil(ms/1000)),m=Math.floor(s/60),r=s%60;return `${m}:${String(r).padStart(2,"0")}`}
function updateMasterTimers(){
 if(!C||!C.master())return;
 const now=Date.now();
 for(const s of R.st){
  const el=document.getElementById("rxtm-"+s.id);
  if(!el)continue;
  if(!s.exp){el.textContent="";continue}
  const rem=s.exp-now;
  el.textContent=rem>0?"TEMP "+fmtRem(rem):"Expirada";
  el.className=rem>0?"tag":"tag rx-exp";
 }
}
function init(c){C=c;C.db().doc("radio/main").onSnapshot(got,()=>{});clearInterval(mti);mti=setInterval(updateMasterTimers,1000)}

/* ---------- mapa e painel do mestre ---------- */
const tools=m=>{if(!m)return"";
 return `<div class="card"><div class="lab">Rádio no mapa</div><div class="chips">${[["pin","Marcar"],["grupo","Grupo"],["zona","Zona"],["torre","Torre"]].map(([k,n])=>`<button data-rx="mode" data-id="${k}" class="${mode==k?"on":""}">${n}</button>`).join("")}</div>
 ${mode=="grupo"?`<p class="dim">Toque no mapa para colocar o grupo.${R.at?` Interferência ali: ${Math.round(interf())}%.`:""}</p>${R.at?`<button data-rx="gclr">Tirar o grupo do mapa</button>`:""}`:mode=="zona"?zform():mode=="torre"?tform():`<p class="dim">Modo marcar: toque no mapa para criar marcadores.</p>`}</div>`};
const zform=()=>{const z=R.zones.find(x=>x.id==zs),lv=z?z.lv:zlv,r=z?z.r:zr;
 return `<p class="dim">Toque no mapa para criar uma zona. Toque numa zona para editar.</p>
 <label class="dim">Interferência: <b id="zlv">${lv}%</b> (0 limpo · 100 morto)</label><input type="range" min="0" max="100" step="5" value="${lv}" data-rxi="lv">
 <label class="dim">Raio: <b id="zr">${r}</b></label><input type="range" min="3" max="45" value="${r}" data-rxi="r">
 ${z?`<div class="row"><button data-rx="zmove">${zmv?"Toque no mapa":"Mover"}</button><button data-rx="zdel">Apagar</button><button data-rx="zno">Fechar</button></div>`:""}`};
const tform=()=>{
 if(!R.st.length)return`<p class="dim">Crie uma estação na aba Rádio primeiro para posicionar a torre dela no mapa.</p>`;
 const st=R.st.find(x=>x.id==ts)||R.st[0];ts=st.id;
 const rad=st.r||tr;
 return `<p class="dim">Escolha a estação e toque no mapa para posicionar a torre (caça ao sinal).</p>
 <div class="chips">${R.st.map(x=>`<button data-rx="tsel" data-id="${E(x.id)}" class="${x.id==ts?"on":""}">${x.f.toFixed(1)} ${E(x.n)}${x.x!=null?" ●":""}</button>`).join("")}</div>
 <label class="dim">Alcance da torre: <b id="trv">${rad}%</b></label><input type="range" min="6" max="90" step="2" value="${rad}" data-rxi="tr">
 ${st.x!=null?`<button data-rx="tclr" data-id="${E(st.id)}">Deixar sinal global (tirar do mapa)</button>`:""}`;
};
const zst=z=>`left:${z.x*100}%;top:${z.y*100}%;width:${2*z.r/100/AR*100}%;height:${2*z.r}%;--h:${Math.round(120-z.lv*1.2)}`;
const tst=s=>{const r=s.r||25;return `left:${s.x*100}%;top:${s.y*100}%;width:${2*r/100/AR*100}%;height:${2*r}%`};
const layer=m=>{let h="";
 if(m){
  for(const z of R.zones)h+=`<div class="rz${z.id==zs?" sel":""}${mode=="zona"?" hit":""}" data-rx="zsel" data-id="${E(z.id)}" style="${zst(z)}"><b>${z.lv}</b></div>`;
  for(const s of R.st)if(s.x!=null&&s.y!=null)h+=`<div class="rtz${s.id==ts?" sel":""}${mode=="torre"?" hit":""}" data-rx="tsel" data-id="${E(s.id)}" style="${tst(s)}"><b>${s.f.toFixed(1)}</b></div>`;
 }
 if(R.at)h+=`<div class="gm" style="left:${R.at.x*100}%;top:${R.at.y*100}%"><i></i><span>GRUPO</span></div>`;return h};
function mapClick(x,y){if(!C||!C.master())return false;
 if(mode=="grupo"){save(r=>{r.at={x,y}});return true}
 if(mode=="zona"){if(zmv&&zs){save(r=>{const z=r.zones.find(q=>q.id==zs);if(z){z.x=x;z.y=y}});zmv=false;return true}
  const z={id:uid(),x,y,lv:zlv,r:zr};save(r=>{r.zones.push(z)});zs=z.id;return true}
 if(mode=="torre"){
  const st=R.st.find(q=>q.id==ts)||R.st[0];if(!st)return true;
  ts=st.id;
  save(r=>{const q=r.st.find(w=>w.id==ts);if(q){q.x=x;q.y=y;if(!q.r)q.r=tr}});
  return true;
 }
 return false}

function clarityBadge(s,now){
 if(!s.on)return`<span class="dim">Fora do ar</span>`;
 if(s.exp&&now>=s.exp)return`<span class="red">Expirada</span>`;
 const cl=Math.round(stClarity(s,now)*100);
 if(s.x!=null&&R.at&&distFactor(s)<=0)return`<span class="red">0% · Fora de alcance</span>`;
 const cls=cl>=65?"ok":cl>=30?"rx-mid":"red",lbl=cl>=65?"Limpo":cl>=30?"Chiado":"Muito ruído";
 return`<span class="${cls}">Clareza ${cl}% (${lbl})</span>`;
}
function panel(){const P=C.P,now=Date.now(),batOn=R.useBat!==false;
 return `<div class="card"><div class="lab">Rádio da mesa</div><p class="dim">Ligado, o rádio aparece para os jogadores. Cada um sintoniza no próprio aparelho.</p>
 <button class="${R.on?"p":""}" data-rx="tog" style="width:100%">${R.on?"Ligado para os jogadores":"Desligado para os jogadores"}</button>
 <div class="lab" style="margin-top:10px">Quem vê</div><div class="chips">${Object.keys(P).map(k=>`<button data-rx="vis" data-id="${k}" class="${R.vis[k]!==false?"on":""}">${E(P[k])}</button>`).join("")}</div>
 <div class="row"><button class="g" data-rx="ping">Chamar atenção</button><button class="g" data-rx="burst">Rajada estática</button></div>
 <div class="row" style="margin-top:6px"><button class="g" data-rx="test">Abrir meu rádio</button><button data-rx="bat" class="${batOn?"p":""}">${batOn?"Pilhas: ON":"Pilhas: OFF"}</button></div></div>
 <div class="card"><div class="lab">Interferência e clima</div>
 <div class="chips">${[["Céu limpo",20],["Chuva",55],["Tempestade",85],["Apagão",100]].map(([l,v])=>`<button data-rx="cli" data-id="${v}" class="${R.base==v?"on":""}">${l} ${v}%</button>`).join("")}</div>
 <label class="dim">Padrão fora das zonas: <b id="rxbv">${R.base}%</b></label><input type="range" min="0" max="100" step="5" value="${R.base}" data-rxi="base">
 <p class="dim">${R.at?`No ponto do grupo agora: ${Math.round(interf())}%.`:"Coloque o grupo na aba Mapa → Grupo."} Crie zonas em Mapa → Zona e torres em Mapa → Torre.</p></div>
 <div class="card"><div class="lab">Mensagem secreta no R-47</div>
 <p class="dim">Abre o rádio só para o sobrevivente escolhido com uma transmissão privada na tela verde.</p>
 <div class="chips">${Object.keys(P).map(k=>`<button data-rx="pmto" data-id="${k}" class="${PM.to==k?"on":""}">${E(P[k])}</button>`).join("")}</div>
 <input data-rxpm="from" maxlength="36" placeholder="Origem (ex.: FREQUÊNCIA OCULTA, VOZ CONHECIDA)" value="${E(PM.from)}">
 <textarea data-rxpm="tx" rows="3" maxlength="360" placeholder="Mensagem secreta que só ele vai receber no rádio…">${E(PM.tx)}</textarea>
 <button class="p" data-rx="pmsend" style="width:100%">Enviar no rádio de ${E(P[PM.to]||"")}</button></div>
 <div class="card"><div class="lab">Estações</div>${R.st.map(s=>{const rem=s.exp?s.exp-now:0;return `<div class="cod"><div class="g"><b>${s.f.toFixed(1)}</b> ${E(s.n)} ${s.to?`<span class="tag sec-tag">PRIVADO: ${E(P[s.to]||s.to)}</span>`:""}${s.morse?'<span class="tag">MORSE</span>':""}${s.loop?'<span class="tag">LOOP</span>':""}${s.au?'<span class="tag">VOZ</span>':""}${s.bg?'<span class="tag">FUNDO</span>':""}${s.x!=null?'<span class="tag">TORRE</span>':""}${s.exp?`<span id="rxtm-${E(s.id)}" class="tag${rem<=0?" rx-exp":""}">${rem>0?"TEMP "+fmtRem(rem):"Expirada"}</span>`:""}<br>${clarityBadge(s,now)}<br><span class="dim">${E(s.tx.slice(0,60))}${s.tx.length>60?"…":""}</span></div><div class="col"><button data-rx="son" data-id="${E(s.id)}" class="${stAlive(s,now)?"p":""}">${stAlive(s,now)?"No ar":"Fora"}</button>${s.dur||s.exp?`<button data-rx="sadd" data-id="${E(s.id)}">+1 min</button>`:""}<button data-rx="sedit" data-id="${E(s.id)}">Editar</button><button data-rx="sdel" data-id="${E(s.id)}">Apagar</button></div></div>`}).join("")||`<p class="dim">Nenhuma estação ainda.</p>`}
 <div class="lab" style="margin-top:10px">${SF.id?"Editar estação":"Nova estação"}</div>
 <div class="row"><input data-rxf="f" inputmode="decimal" placeholder="Freq. (94,5)" value="${E(SF.f)}"><input data-rxf="n" maxlength="30" placeholder="Nome" value="${E(SF.n)}"></div>
 <textarea data-rxf="tx" rows="4" maxlength="500" placeholder="Texto da transmissão (ex.: CONECTADO, ou várias linhas para fita em loop)">${E(SF.tx)}</textarea>
 <div class="row"><label class="chk g"><input type="checkbox" data-rxc="morse" ${SF.morse?"checked":""}> Código Morse</label><label class="chk g"><input type="checkbox" data-rxc="loop" ${SF.loop?"checked":""}> Fita em loop</label></div>
 <div class="lab" style="margin-top:8px">Gravação</div>
 <div class="row"><button type="button" class="g" data-rx="aup">${SF.au?"Trocar voz: "+E((SF.arq||"gravação").slice(0,24)):"Anexar voz do celular"}</button>${SF.au?`<button type="button" data-rx="auno">Tirar</button>`:""}</div>
 <div class="row"><select data-rxf="bg" aria-label="Som de fundo">${SMAUD.FUNDOS.map(([v,l])=>`<option value="${v}" ${SF.bg==v?"selected":""}>${l}</option>`).join("")}</select>
  <select data-rxf="voz" aria-label="Tom da voz">${SMAUD.VOZES.map(([v,l])=>`<option value="${v}" ${SF.voz==v?"selected":""}>${l}</option>`).join("")}</select></div>
 <div class="row">
  <select data-rxf="to" aria-label="Quem pode sintonizar">${[["","Todos os jogadores"],...Object.entries(P).map(([k,v])=>[k,"Privado: "+v])].map(([v,l])=>`<option value="${v}" ${(SF.to||"")==v?"selected":""}>${E(l)}</option>`).join("")}</select>
  <select data-rxf="dur" aria-label="Duração do sinal">${[["","Permanente"],["30","30 seg"],["60","1 min"],["120","2 min"],["300","5 min"],["600","10 min"]].map(([v,l])=>`<option value="${v}" ${String(SF.dur||"")==v?"selected":""}>${l}</option>`).join("")}</select>
 </div>
 <button class="p" data-rx="ssave" style="width:100%;margin-top:6px">${SF.id?"Salvar estação":"Adicionar estação"}</button>${SF.id?`<button data-rx="sno" style="width:100%;margin-top:6px">Cancelar edição</button>`:""}</div>`}

/* ---------- eventos ---------- */
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-rx]");if(!b||!C)return;e.stopPropagation();
 const a=b.dataset.rx,id=b.dataset.id,ae=document.activeElement;if(ae&&/INPUT|TEXTAREA/.test(ae.tagName))ae.blur();
 if(a=="close")return closeRx();
 if(a=="pw"){if(batDead()){flashNotice("Sem bateria. Toque no botão de carga para trocar pilhas.");return}S.pw=!S.pw;audioOn();beep(S.pw?520:320,.05,.07);return tick()}
 if(a=="sq"){if(activePriv){activePriv=null;beep(520,.04,.06);return tick()}S.sq=!S.sq;audioOn();beep(S.sq?700:440,.04,.06);saveLocal();return tick()}
 if(a=="f-"||a=="f+"){activePriv=null;audioOn();setFreq(Math.round(F()*10)/10+(a=="f+"?.1:-.1));beep(520,.025,.04);return}
 if(a=="rec"){
  if(!S.pw||batDead()){flashNotice("Ligue o rádio para gravar.");return}
  const hdr=document.getElementById("rxts")?.textContent||"—",txt=document.getElementById("rxtx")?.textContent||"";
  if(!txt.trim()){flashNotice("Nada na tela para gravar.");return}
  const t=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
  S.rec.unshift({id:uid(),f:F().toFixed(1),n:hdr.replace(/^●\s*/,""),tx:txt,t});
  S.rec=S.rec.slice(0,12);saveLocal();recFlash=Date.now()+900;beep(920,.06,.08);renderTapes();return tick();
 }
 if(a=="tapes"){tapesOpen=!tapesOpen;renderTapes();return}
 if(a=="rdel"){S.rec=S.rec.filter(x=>x.id!=id);saveLocal();renderTapes();return}
 if(a=="chg"){
  if(!batUsed())return;
  if(S.bat>=98){flashNotice("Bateria já está cheia.");return}
  const used=C.useBat?C.useBat():null;
  if(!used){beep(200,.12,.09);flashNotice("Você não tem Pilhas nem Bateria na mochila.");return}
  S.bat=100;S.pw=true;saveLocal();beep(880,.1,.09);flashNotice(`Recarregado com 1× ${used}.`);return;
 }
 if(a=="test")return openRx();
 if(!C.master())return;
 if(a=="tog")save(r=>{r.on=!r.on});
 else if(a=="vis")save(r=>{r.vis[id]=r.vis[id]===false});
 else if(a=="ping"){save(r=>{r.ping=Date.now()});C.say("Jogadores avisados.",2500)}
 else if(a=="burst"){save(r=>{r.burst=Date.now()});burstSound();C.say("Rajada de estática disparada!",2500)}
 else if(a=="bat")save(r=>{r.useBat=r.useBat===false});
 else if(a=="cli")save(r=>{r.base=+id});
 else if(a=="mode"){mode=id;SMMAP.resetTool();zs=null;zmv=false;C.draw()}
 else if(a=="gclr")save(r=>{r.at=null});
 else if(a=="zsel"){zs=zs==id?null:id;zmv=false;C.draw()}
 else if(a=="zno"){zs=null;zmv=false;C.draw()}
 else if(a=="zmove"){zmv=!zmv;C.draw()}
 else if(a=="zdel"){const k=zs;zs=null;zmv=false;save(r=>{r.zones=r.zones.filter(z=>z.id!=k)})}
 else if(a=="tsel"){ts=id;C.draw()}
 else if(a=="tclr")save(r=>{const s=r.st.find(x=>x.id==id);if(s){delete s.x;delete s.y;delete s.r}});
 else if(a=="son")save(r=>{const s=r.st.find(x=>x.id==id);if(!s)return;
  const alive=stAlive(s,Date.now());
  if(alive){s.on=false}
  else{s.on=true;if(s.dur)s.exp=Date.now()+s.dur*1000;else delete s.exp}
 });
 else if(a=="sadd")save(r=>{const s=r.st.find(x=>x.id==id);if(!s)return;
  s.on=true;const base=Math.max(Date.now(),s.exp||0);s.exp=base+60000;if(!s.dur)s.dur=60;
 });
 else if(a=="sdel"){const au=R.st.find(x=>x.id==id)?.au;save(r=>{r.st=r.st.filter(x=>x.id!=id);if(ts==id)ts=null;if(id.startsWith("fixa-"))r.rem={...r.rem,[id]:1}});if(au)C.db().doc("audio/"+au).del().catch(()=>{})}
 else if(a=="aup")SMAUD.escolher(C.db(),uid(),(au,arq)=>{SF.au=au;SF.arq=arq;C.draw()},m=>C.say(m,3500));
 else if(a=="auno"){SF.au="";SF.arq="";C.draw()}
 else if(a=="pmto"){PM.to=id;C.draw()}
 else if(a=="pmsend"){const tx=PM.tx.trim();if(!tx){C.say("Escreva a mensagem secreta.");return}const pv={id:uid(),to:PM.to,from:(PM.from||"FREQUÊNCIA OCULTA").trim(),tx,at:Date.now()};lastPrivId=pv.id;save(r=>{r.priv=pv});PM.tx="";C.say("Mensagem secreta enviada no rádio de "+C.P[PM.to]+"!",3500)}
 else if(a=="sedit"){const s=R.st.find(x=>x.id==id);if(s){SF={id,f:String(s.f).replace(".",","),n:s.n,tx:s.tx,morse:!!s.morse,loop:!!s.loop,dur:s.dur?String(s.dur):"",to:s.to||"",au:s.au||"",bg:s.bg||"",voz:s.voz||"1",arq:s.arq||""};C.draw()}}
 else if(a=="sno"){SF={id:"",f:"",n:"",tx:"",morse:false,loop:false,dur:"",to:"",au:"",bg:"",voz:"1",arq:""};C.draw()}
 else if(a=="ssave"){const n=SF.n.trim(),tx=SF.tx.trim()||(SF.au||SF.bg?"…transmissão de áudio…":""),f=Math.round(clamp(parseFloat(String(SF.f).replace(",","."))||0,FMIN,FMAX)*10)/10;
  if(!SF.f.trim()||!n||!tx){C.say("Preencha frequência, nome e texto (ou anexe um áudio).");return}
  const dur=parseInt(SF.dur)||0,exp=dur?Date.now()+dur*1000:0;
  const eid=SF.id,som={au:SF.au,arq:SF.arq,bg:SF.bg,voz:SF.voz},velho=R.st.find(x=>x.id==eid)?.au;
  if(velho&&velho!==som.au)C.db().doc("audio/"+velho).del().catch(()=>{});
  save(r=>{
   if(eid){
    const s=r.st.find(x=>x.id==eid);
    if(s){Object.assign(s,{f,n,tx,morse:!!SF.morse,loop:!!SF.loop,to:SF.to||"",...som});
     if(dur){s.dur=dur;s.exp=exp}else{delete s.dur;delete s.exp}}
   }else{
    const st={id:uid(),f,n,tx,on:true,morse:!!SF.morse,loop:!!SF.loop,to:SF.to||"",...som};
    if(dur){st.dur=dur;st.exp=exp}
    r.st.push(st);
   }
  });
  SF={id:"",f:"",n:"",tx:"",morse:false,loop:false,dur:"",to:"",au:"",bg:"",voz:"1",arq:""};C.draw()}
},true);

document.addEventListener("input",e=>{const t=e.target,D=t.dataset||{};if(!C)return;
 if(D.rxf){SF[D.rxf]=t.value;return}
 if(D.rxpm){PM[D.rxpm]=t.value;return}
 const set=(i,v)=>{const x=document.getElementById(i);if(x)x.textContent=v};
 if(D.rxi=="base"){R.base=+t.value;set("rxbv",R.base+"%")}
 else if(D.rxi=="tr"){
  const s=R.st.find(x=>x.id==ts);
  if(s){s.r=+t.value;const el=document.querySelector(".rtz.sel");if(el&&s.x!=null)el.style.cssText=tst(s)}
  tr=+t.value;set("trv",t.value+"%");
 }
 else if(D.rxi=="lv"||D.rxi=="r"){const z=R.zones.find(x=>x.id==zs);
  if(z){z[D.rxi]=+t.value;const el=document.querySelector(".rz.sel");if(el){el.style.cssText=zst(z);el.firstChild.textContent=z.lv}}else if(D.rxi=="lv")zlv=+t.value;else zr=+t.value;
  set(D.rxi=="lv"?"zlv":"zr",t.value+(D.rxi=="lv"?"%":""))}});
document.addEventListener("change",e=>{const t=e.target,D=t.dataset||{};if(!C)return;
 if(D.rxc){SF[D.rxc]=!!t.checked;return}
 if(D.rxf){SF[D.rxf]=t.value;return}
 if(D.rxi&&C.master())save(()=>{})});
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&open)closeRx()});

return{resetMode(){mode="pin";zs=null;zmv=false},init,sync,tools,layer,panel,mapClick,getGroupAt:()=>R.at?{...R.at}:null,setGroupAt:(x,y)=>save(r=>{r.at=(x==null||y==null)?null:{x,y}}),getData:()=>JSON.parse(JSON.stringify(R)),setData:d=>save(r=>{Object.assign(r,R0(),d||{})})}})();
