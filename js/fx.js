/* Sinal Morto (v30) — Motor visual Canvas + áudio procedural sincronizado (SMFX). */
var SMFX=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let tremorFn=()=>{};
 const tremor=sm=>tremorFn(sm);
 let cv=null,ctx=null,W=0,H=0,dpr=1,raf=0,lt=0;
 const st={wx:"limpo",tod:"day",cs:new Set(),inf:0,pvRatio:1,pvLow:false,fomeLow:false,pvZero:false,estZero:false,estLv:0,sleepLv:0};
 const wxMix={chuva:0,tempestade:0,nevoa:0,cinzas:0};
 let drops=[],streaks=[],splashes=[],mist=[],ashes=[],spores=[],bloods=[],vapors=[],veins=null,cracks=null;
 let posWaves=[],posMotes=[],shadows=[],impacts=[],vPops=[],whispers=[];
 const WHISP=["não fecha o olho…","ouviu isso?","passos lá fora…","tem alguém aí","o rádio tocou…","acorda…","fica acordado…"];
 let bolt=null,flash=0,boltTimer=3.2,vKey="",infGrow=0,hbT=0,windPh=0,boltCls=false;
 let blinkTimer=4.5,blinkProg=-1,blinkBlurOn=false,blinkHardOn=false,shadowTimer=2.2,whispTimer=3.8;
 let lastFid=null,prevBases=new Set(),prevInf=0,prevSleep=0;
 let ptr={x:-999,y:-999,vx:0,vy:0,t:0},nlEl=null,nlRaf=0,nlX=50,nlY=30;

 /* --- áudio procedural sincronizado --- */
 let sndOn=true,visOn=true,ac=null,nBuf=null,bed=null,bedWx="",cBed=null,cBedKey="",unlocked=false;
 try{const v=localStorage.getItem("sm-fxsnd");if(v==="0")sndOn=false;const vv=localStorage.getItem("sm-fxvis");if(vv==="0")visOn=false}catch(_){}
 const ambBusy=()=>!!document.getElementById("amb")?.classList.contains("on");

 function ensureAc(){
  if(!sndOn||!unlocked)return null;
  try{
   ac=ac||new (window.AudioContext||window.webkitAudioContext)();
   if(ac.state=="suspended")ac.resume();
   if(!nBuf){
    const n=ac.sampleRate*3;nBuf=ac.createBuffer(1,n,ac.sampleRate);
    const d=nBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
   }
   return ac;
  }catch(_){return null}
 }
 function stopBed(){
  if(!bed)return;
  try{
   const t=ac?ac.currentTime:0;
   if(bed.g&&ac){bed.g.gain.cancelScheduledValues(t);bed.g.gain.setTargetAtTime(.0001,t,.25)}
   const b=bed;bed=null;bedWx="";
   setTimeout(()=>{try{b.s&&b.s.stop();b.lfo&&b.lfo.stop()}catch(_){}},500);
  }catch(_){bed=null;bedWx=""}
 }
 function stopCondBed(){
  if(!cBed)return;
  try{
   const t=ac?ac.currentTime:0;
   if(cBed.g&&ac){cBed.g.gain.cancelScheduledValues(t);cBed.g.gain.setTargetAtTime(.0001,t,.25)}
   const b=cBed;cBed=null;cBedKey="";
   setTimeout(()=>{try{b.nodes.forEach(n=>{try{n.stop()}catch(_){}})}catch(_){}},480);
  }catch(_){cBed=null;cBedKey=""}
 }
 function syncBed(){
  const want=(!sndOn||!unlocked||ambBusy()||document.hidden)?"":st.wx;
  if(want==""||want=="limpo"){stopBed()}
  else if(bedWx!==want||!bed){
   stopBed();
   const a=ensureAc();
   if(a){
    try{
     const src=a.createBufferSource();src.buffer=nBuf;src.loop=true;
     const g=a.createGain();g.gain.setValueAtTime(.0001,a.currentTime);g.connect(a.destination);
     let lfo=null;
     if(want=="chuva"||want=="tempestade"){
      const hp=a.createBiquadFilter();hp.type="highpass";hp.frequency.value=want=="tempestade"?650:1050;
      const lp=a.createBiquadFilter();lp.type="lowpass";lp.frequency.value=want=="tempestade"?5200:6400;
      src.connect(hp).connect(lp).connect(g);
      g.gain.setTargetAtTime(want=="tempestade"?.095:.055,a.currentTime,.55);
     }else if(want=="nevoa"){
      const lp=a.createBiquadFilter();lp.type="lowpass";lp.frequency.value=340;lp.Q.value=2.4;
      src.connect(lp).connect(g);
      g.gain.setTargetAtTime(.06,a.currentTime,.65);
      lfo=a.createOscillator();const lg=a.createGain();lfo.frequency.value=.11;lg.gain.value=.03;
      lfo.connect(lg).connect(g.gain);lfo.start();
     }else if(want=="cinzas"){
      const bp=a.createBiquadFilter();bp.type="bandpass";bp.frequency.value=520;bp.Q.value=1.2;
      src.connect(bp).connect(g);
      g.gain.setTargetAtTime(.032,a.currentTime,.65);
     }
     src.start();
     bed={s:src,g,lfo};bedWx=want;
    }catch(_){}
   }
  }
  /* cama sutil para condições (zumbido orgânico de infectado, tinnitus de pânico, chiado de veneno) */
  const ck=(!sndOn||!unlocked||document.hidden)?"":
   st.cs.has("panico")?"panico":st.inf>=2?"inf"+st.inf:st.cs.has("envenenado")?"env":st.sleepLv>=2?"sleep":"";
  if(!ck){stopCondBed();return}
  if(cBedKey===ck&&cBed)return;
  stopCondBed();
  const a=ensureAc();if(!a)return;
  try{
   const g=a.createGain();g.gain.setValueAtTime(.0001,a.currentTime);g.connect(a.destination);
   const nodes=[];
   if(ck=="panico"){
    const o=a.createOscillator();o.type="sine";o.frequency.value=4180;
    const lfo=a.createOscillator(),lg=a.createGain();lfo.frequency.value=.35;lg.gain.value=.004;
    o.connect(g);lfo.connect(lg).connect(g.gain);o.start();lfo.start();
    g.gain.setTargetAtTime(.01,a.currentTime,.8);
    nodes.push(o,lfo);
   }else if(ck.startsWith("inf")){
    const o1=a.createOscillator(),o2=a.createOscillator(),lp=a.createBiquadFilter();
    o1.type="sawtooth";o1.frequency.value=ck=="inf3"?46:54;
    o2.type="sine";o2.frequency.value=ck=="inf3"?49.2:55.5;
    lp.type="lowpass";lp.frequency.value=135;
    o1.connect(lp);o2.connect(lp);lp.connect(g);
    const lfo=a.createOscillator(),lg=a.createGain();lfo.frequency.value=.45;lg.gain.value=.01;
    lfo.connect(lg).connect(g.gain);
    o1.start();o2.start();lfo.start();
    g.gain.setTargetAtTime(ck=="inf3"?.034:.022,a.currentTime,.8);
    nodes.push(o1,o2,lfo);
   }else if(ck=="env"){
    const src=a.createBufferSource();src.buffer=nBuf;src.loop=true;
    const bp=a.createBiquadFilter();bp.type="bandpass";bp.frequency.value=2600;bp.Q.value=3.2;
    src.connect(bp).connect(g);src.start();
    g.gain.setTargetAtTime(.016,a.currentTime,.7);
    nodes.push(src);
   }else if(ck=="sleep"){
    const o=a.createOscillator(),lp=a.createBiquadFilter();
    o.type="sine";o.frequency.value=58;lp.type="lowpass";lp.frequency.value=120;
    const lfo=a.createOscillator(),lg=a.createGain();lfo.frequency.value=.22;lg.gain.value=.009;
    o.connect(lp).connect(g);lfo.connect(lg).connect(g.gain);
    o.start();lfo.start();g.gain.setTargetAtTime(.026,a.currentTime,.9);
    nodes.push(o,lfo);
   }
   cBed={g,nodes};cBedKey=ck;
  }catch(_){}
 }
 function playThunder(dist){
  setTimeout(()=>{
   if(document.hidden||st.wx!="tempestade")return;
   if(dist<.6){tremor(true);navigator.vibrate?.(dist<.3?[45,25,30]:25)}
   const a=ensureAc();if(!a)return;
   try{
    const t=a.currentTime,dur=2.4+dist*1.6,vol=.24*(1.15-dist*.5);
    if(dist<.48){
     const cs=a.createBufferSource();cs.buffer=nBuf;
     const hp=a.createBiquadFilter();hp.type="bandpass";hp.frequency.value=1100;hp.Q.value=.7;
     const cg=a.createGain();cg.gain.setValueAtTime(vol*.78,t);cg.gain.exponentialRampToValueAtTime(.001,t+.28);
     cs.connect(hp).connect(cg).connect(a.destination);cs.start(t);cs.stop(t+.3);
    }
    const rs=a.createBufferSource();rs.buffer=nBuf;rs.loop=true;
    const lp=a.createBiquadFilter();lp.type="lowpass";
    lp.frequency.setValueAtTime(220-dist*60,t);lp.frequency.exponentialRampToValueAtTime(52,t+dur);
    const rg=a.createGain();rg.gain.setValueAtTime(.001,t);
    rg.gain.linearRampToValueAtTime(vol,t+.09);
    rg.gain.exponentialRampToValueAtTime(vol*.45,t+dur*.45);
    rg.gain.exponentialRampToValueAtTime(.001,t+dur);
    rs.connect(lp).connect(rg).connect(a.destination);rs.start(t);rs.stop(t+dur+.05);
   }catch(_){}
  },Math.round((.25+dist*.95)*1000));
 }
 function playHeartbeat(fast,intense){
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime,vol=(fast?.09:.11)*(intense?1.25:1);
   [[0,62,.11,vol],[fast?.2:.27,48,.14,vol*.75]].forEach(([dt_,fr,du,gv])=>{
    const o=a.createOscillator(),g=a.createGain();o.type="sine";
    o.frequency.setValueAtTime(fr,t+dt_);o.frequency.exponentialRampToValueAtTime(28,t+dt_+du);
    g.gain.setValueAtTime(.001,t+dt_);g.gain.linearRampToValueAtTime(gv,t+dt_+.02);
    g.gain.exponentialRampToValueAtTime(.001,t+dt_+du);
    o.connect(g).connect(a.destination);o.start(t+dt_);o.stop(t+dt_+du+.02);
   });
  }catch(_){}
 }
 function playDropTap(){
  const a=ensureAc();if(!a||document.hidden||ambBusy())return;
  try{
   const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type="sine";
   const f0=900+Math.random()*900;
   o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f0*.45,t+.035);
   g.gain.setValueAtTime(.014,t);g.gain.exponentialRampToValueAtTime(.0008,t+.04);
   o.connect(g).connect(a.destination);o.start(t);o.stop(t+.045);
  }catch(_){}
 }
 /* Gatilho único de entrada (som + flash + vibração + tremor) para cada condição */
 function triggerCondImpact(kind,stage){
  const meta={
   infectado:{col:"98,205,36",vib:stage>=3?[70,40,90,35,60]:[50,35,70],sh:stage>=3?"big":stage==2?"sm":""},
   sangrando:{col:"185,18,16",vib:[65,45,65],sh:"sm"},
   fraturado:{col:"225,115,32",vib:[85,25,40],sh:"big"},
   envenenado:{col:"148,56,205",vib:[40,30,40,30,40],sh:""},
   exausto:{col:"28,24,20",vib:[120],sh:""},
   panico:{col:"150,205,245",vib:[35,25,35,25,65],sh:"sm"}
  }[kind];
  if(!meta)return;
  impacts.push({col:meta.col,l:1,kind});
  navigator.vibrate?.(meta.vib);
  if(meta.sh=="big")tremor();
  else if(meta.sh=="sm")tremor(true);
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime;
   if(kind=="fraturado"){
    /* estalo seco de osso/vidro trincando */
    const s=a.createBufferSource();s.buffer=nBuf;
    const hp=a.createBiquadFilter();hp.type="bandpass";hp.frequency.value=2200;hp.Q.value=1.4;
    const g=a.createGain();g.gain.setValueAtTime(.22,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);
    s.connect(hp).connect(g).connect(a.destination);s.start(t);s.stop(t+.16);
    const o=a.createOscillator(),og=a.createGain();o.type="triangle";
    o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(38,t+.18);
    og.gain.setValueAtTime(.15,t);og.gain.exponentialRampToValueAtTime(.001,t+.19);
    o.connect(og).connect(a.destination);o.start(t);o.stop(t+.2);
   }else if(kind=="infectado"){
    /* pulso orgânico viscoso e grave */
    const baseF=stage>=3?48:stage==2?62:76;
    [baseF,baseF*1.5].forEach((fr,i)=>{
     const o=a.createOscillator(),g=a.createGain(),lp=a.createBiquadFilter();
     o.type="sawtooth";o.frequency.setValueAtTime(fr*1.3,t);o.frequency.exponentialRampToValueAtTime(fr*.82,t+.85);
     lp.type="lowpass";lp.frequency.setValueAtTime(420,t);lp.frequency.exponentialRampToValueAtTime(110,t+.85);
     g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(i?.05:.09,t+.08);g.gain.exponentialRampToValueAtTime(.001,t+.9);
     o.connect(lp).connect(g).connect(a.destination);o.start(t);o.stop(t+.92);
    });
   }else if(kind=="sangrando"){
    playHeartbeat(false,true);
   }else if(kind=="envenenado"){
    /* chiado tóxico + bolha */
    const s=a.createBufferSource();s.buffer=nBuf;
    const bp=a.createBiquadFilter();bp.type="bandpass";bp.frequency.setValueAtTime(3200,t);bp.frequency.exponentialRampToValueAtTime(1100,t+.55);bp.Q.value=2.5;
    const g=a.createGain();g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.09,t+.05);g.gain.exponentialRampToValueAtTime(.001,t+.6);
    s.connect(bp).connect(g).connect(a.destination);s.start(t);s.stop(t+.62);
    const o=a.createOscillator(),og=a.createGain();o.type="sine";
    o.frequency.setValueAtTime(240,t+.12);o.frequency.exponentialRampToValueAtTime(520,t+.28);
    og.gain.setValueAtTime(.06,t+.12);og.gain.exponentialRampToValueAtTime(.001,t+.3);
    o.connect(og).connect(a.destination);o.start(t+.12);o.stop(t+.32);
   }else if(kind=="exausto"){
    /* suspiro grave descendente */
    const s=a.createBufferSource();s.buffer=nBuf;
    const lp=a.createBiquadFilter();lp.type="lowpass";lp.frequency.setValueAtTime(750,t);lp.frequency.exponentialRampToValueAtTime(140,t+.9);
    const g=a.createGain();g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.08,t+.15);g.gain.exponentialRampToValueAtTime(.001,t+.95);
    s.connect(lp).connect(g).connect(a.destination);s.start(t);s.stop(t+.98);
   }else if(kind=="panico"){
    /* stinger agudo de susto + batimento rápido */
    const o=a.createOscillator(),g=a.createGain();o.type="sawtooth";
    o.frequency.setValueAtTime(640,t);o.frequency.exponentialRampToValueAtTime(1180,t+.22);
    const hp=a.createBiquadFilter();hp.type="highpass";hp.frequency.value=500;
    g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.06,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+.45);
    o.connect(hp).connect(g).connect(a.destination);o.start(t);o.stop(t+.48);
    playHeartbeat(true,true);
   }
  }catch(_){}
 }
 function bleedBurst(){
  if(!st.cs.has("sangrando"))return;
  for(let i=0;i<5;i++){const b=mkBlood();b.wait=rnd(0,.25);b.vy*=1.35;bloods.push(b)}
  if(bloods.length>26)bloods.splice(0,bloods.length-26);
  impacts.push({col:"185,18,16",l:.75,kind:"sangrando"});
 }
 function playReveal(kind){
  unlocked=true;
  const a=ensureAc();if(!a)return;
  try{
   const t=a.currentTime;
   if(kind=="morto"){
    [55,82.4,65.4].forEach((fr,i)=>{
     const o=a.createOscillator(),g=a.createGain();o.type=i?"triangle":"sine";
     o.frequency.setValueAtTime(fr,t);o.frequency.exponentialRampToValueAtTime(fr*.94,t+1.4);
     g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(i?.04:.12,t+.04);
     g.gain.exponentialRampToValueAtTime(.0008,t+1.45);
     o.connect(g).connect(a.destination);o.start(t);o.stop(t+1.5);
    });
   }else{
    [196,185].forEach((fr,i)=>{
     const o=a.createOscillator(),g=a.createGain();o.type="sine";
     o.frequency.setValueAtTime(fr,t+i*.08);
     g.gain.setValueAtTime(.001,t+i*.08);g.gain.linearRampToValueAtTime(.045,t+i*.08+.06);
     g.gain.exponentialRampToValueAtTime(.0008,t+1.1);
     o.connect(g).connect(a.destination);o.start(t+i*.08);o.stop(t+1.15);
    });
   }
  }catch(_){}
 }
 function playDayCut(){
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime;
   [110,164.8,220].forEach((fr,i)=>{
    const o=a.createOscillator(),g=a.createGain();o.type=i==2?"sine":"triangle";
    o.frequency.setValueAtTime(fr,t+i*.08);
    g.gain.setValueAtTime(.001,t+i*.08);
    g.gain.linearRampToValueAtTime(i==0?.065:.035,t+i*.08+.35);
    g.gain.exponentialRampToValueAtTime(.0008,t+2.2);
    o.connect(g).connect(a.destination);o.start(t+i*.08);o.stop(t+2.3);
   });
  }catch(_){}
 }
 function playRestCut(){
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime;
   /* acorde calmo noturno + chiado suave de fogueira */
   [146.8,220,293.7,329.6].forEach((fr,i)=>{
    const o=a.createOscillator(),g=a.createGain();o.type="sine";
    o.frequency.value=fr;
    g.gain.setValueAtTime(.001,t+i*.14);
    g.gain.linearRampToValueAtTime(.038,t+i*.14+.45);
    g.gain.exponentialRampToValueAtTime(.0008,t+2.9);
    o.connect(g).connect(a.destination);o.start(t+i*.14);o.stop(t+3.0);
   });
   const s=a.createBufferSource();s.buffer=nBuf;s.loop=true;
   const bp=a.createBiquadFilter();bp.type="bandpass";bp.frequency.value=420;bp.Q.value=.9;
   const sg=a.createGain();sg.gain.setValueAtTime(.001,t);sg.gain.linearRampToValueAtTime(.035,t+.5);sg.gain.exponentialRampToValueAtTime(.0008,t+2.8);
   s.connect(bp).connect(sg).connect(a.destination);s.start(t);s.stop(t+2.9);
  }catch(_){}
 }
 function playPositive(kind){
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime,notes=kind=="saciado"?[392,493.9,587.3,784]:kind=="rest"?[293.7,369.9,440,587.3]:[440,554.4,659.3];
   notes.forEach((fr,i)=>{
    const o=a.createOscillator(),g=a.createGain();o.type="sine";
    o.frequency.value=fr;
    g.gain.setValueAtTime(.001,t+i*.07);
    g.gain.linearRampToValueAtTime(.045,t+i*.07+.03);
    g.gain.exponentialRampToValueAtTime(.0008,t+i*.07+.42);
    o.connect(g).connect(a.destination);o.start(t+i*.07);o.stop(t+i*.07+.45);
   });
  }catch(_){}
 }
 function playBlackout(on){
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime,o=a.createOscillator(),g=a.createGain();
   o.type="sawtooth";
   const lp=a.createBiquadFilter();lp.type="lowpass";lp.frequency.value=320;
   if(on){
    /* disjuntor caindo + gerador morrendo */
    o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(24,t+.75);
    g.gain.setValueAtTime(.11,t);g.gain.exponentialRampToValueAtTime(.001,t+.8);
    const s=a.createBufferSource();s.buffer=nBuf;
    const sg=a.createGain();sg.gain.setValueAtTime(.16,t);sg.gain.exponentialRampToValueAtTime(.001,t+.07);
    s.connect(sg).connect(a.destination);s.start(t);s.stop(t+.08);
   }else{
    /* gerador religando */
    o.frequency.setValueAtTime(36,t);o.frequency.exponentialRampToValueAtTime(125,t+.65);
    g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.09,t+.15);g.gain.exponentialRampToValueAtTime(.001,t+.75);
   }
   o.connect(lp).connect(g).connect(a.destination);o.start(t);o.stop(t+.85);
  }catch(_){}
 }
 function playEAS(){
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime;
   /* tom duplo clássico de transmissão de emergência (853 Hz + 960 Hz) */
   [[0,.34],[.48,.34]].forEach(([st_,du])=>{
    [853,960].forEach(fr=>{
     const o=a.createOscillator(),g=a.createGain();o.type="square";o.frequency.value=fr;
     const lp=a.createBiquadFilter();lp.type="lowpass";lp.frequency.value=1600;
     g.gain.setValueAtTime(.001,t+st_);g.gain.linearRampToValueAtTime(.038,t+st_+.02);
     g.gain.setValueAtTime(.038,t+st_+du-.03);g.gain.exponentialRampToValueAtTime(.001,t+st_+du);
     o.connect(lp).connect(g).connect(a.destination);o.start(t+st_);o.stop(t+st_+du+.02);
    });
   });
  }catch(_){}
 }
 function playKeyClick(){
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type="square";
   o.frequency.value=1250+Math.random()*380;
   g.gain.setValueAtTime(.014,t);g.gain.exponentialRampToValueAtTime(.0008,t+.022);
   o.connect(g).connect(a.destination);o.start(t);o.stop(t+.025);
  }catch(_){}
 }
 function playChapter(){
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime;
   [65.4,98,130.8,196].forEach((fr,i)=>{
    const o=a.createOscillator(),g=a.createGain();o.type=i<2?"triangle":"sine";
    o.frequency.value=fr;
    g.gain.setValueAtTime(.001,t+i*.06);
    g.gain.linearRampToValueAtTime(i==0?.11:.042,t+i*.06+.25);
    g.gain.exponentialRampToValueAtTime(.0008,t+2.9);
    o.connect(g).connect(a.destination);o.start(t+i*.06);o.stop(t+3.0);
   });
  }catch(_){}
 }
 function playSiren(){
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime,o=a.createOscillator(),lp=a.createBiquadFilter(),g=a.createGain();
   o.type="sawtooth";lp.type="lowpass";lp.frequency.value=780;
   o.frequency.setValueAtTime(280,t);
   o.frequency.linearRampToValueAtTime(620,t+1.3);
   o.frequency.linearRampToValueAtTime(310,t+2.7);
   o.frequency.linearRampToValueAtTime(590,t+3.8);
   g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.085,t+.3);
   g.gain.setValueAtTime(.075,t+3.4);g.gain.exponentialRampToValueAtTime(.0008,t+4.2);
   o.connect(lp).connect(g).connect(a.destination);o.start(t);o.stop(t+4.3);
  }catch(_){}
 }
 function playWhisper(){
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime;
   const s=a.createBufferSource();s.buffer=nBuf;s.loop=true;
   const bp=a.createBiquadFilter();bp.type="bandpass";bp.frequency.setValueAtTime(1600,t);bp.frequency.exponentialRampToValueAtTime(720,t+2.2);bp.Q.value=4.5;
   const g=a.createGain();g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.055,t+.35);g.gain.exponentialRampToValueAtTime(.0008,t+2.4);
   s.connect(bp).connect(g).connect(a.destination);s.start(t);s.stop(t+2.5);
   [246.9,233.1].forEach((fr,i)=>{
    const o=a.createOscillator(),og=a.createGain();o.type="sine";o.frequency.value=fr;
    og.gain.setValueAtTime(.001,t+i*.15);og.gain.linearRampToValueAtTime(.026,t+i*.15+.3);og.gain.exponentialRampToValueAtTime(.0008,t+2.2);
    o.connect(og).connect(a.destination);o.start(t+i*.15);o.stop(t+2.3);
   });
  }catch(_){}
 }
 function playTick(urgent){
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type="triangle";
   o.frequency.value=urgent?1180:780;
   g.gain.setValueAtTime(urgent?.05:.024,t);g.gain.exponentialRampToValueAtTime(.0008,t+.045);
   o.connect(g).connect(a.destination);o.start(t);o.stop(t+.05);
  }catch(_){}
 }
 function playTimerEnd(){
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime;
   [82.4,116.5].forEach(fr=>{
    const o=a.createOscillator(),g=a.createGain();o.type="sawtooth";o.frequency.value=fr;
    const lp=a.createBiquadFilter();lp.type="lowpass";lp.frequency.value=420;
    g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.11,t+.04);g.gain.exponentialRampToValueAtTime(.0008,t+1.4);
    o.connect(lp).connect(g).connect(a.destination);o.start(t);o.stop(t+1.45);
   });
  }catch(_){}
 }
 function playAmbushWake(){
  const a=ensureAc();if(!a||document.hidden)return;
  try{
   const t=a.currentTime;
   /* estalo violento + grave de susto acordando na madrugada */
   const s=a.createBufferSource();s.buffer=nBuf;
   const hp=a.createBiquadFilter();hp.type="bandpass";hp.frequency.value=1450;hp.Q.value=.9;
   const g=a.createGain();g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);
   s.connect(hp).connect(g).connect(a.destination);s.start(t);s.stop(t+.24);
   [73.4,110,103.8].forEach((fr,i)=>{
    const o=a.createOscillator(),og=a.createGain();o.type="sawtooth";
    o.frequency.setValueAtTime(fr,t);o.frequency.exponentialRampToValueAtTime(fr*.88,t+1.3);
    const lp=a.createBiquadFilter();lp.type="lowpass";lp.frequency.value=380;
    og.gain.setValueAtTime(.001,t);og.gain.linearRampToValueAtTime(i==0?.11:.055,t+.04);
    og.gain.exponentialRampToValueAtTime(.0008,t+1.35);
    o.connect(lp).connect(og).connect(a.destination);o.start(t);o.stop(t+1.4);
   });
  }catch(_){}
 }
 function flashRed(power){
  setup();
  impacts.push({col:"205,22,18",l:power||1,kind:"siren"});
  const reduced=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion:reduce)").matches;
  if(!reduced&&!raf){lt=0;raf=requestAnimationFrame(loop)}
 }
 function toggleSnd(){
  unlocked=true;sndOn=!sndOn;
  try{localStorage.setItem("sm-fxsnd",sndOn?"1":"0")}catch(_){}
  syncBed();renderSndBtn();
 }
 function toggleVis(){
  visOn=!visOn;
  try{localStorage.setItem("sm-fxvis",visOn?"1":"0")}catch(_){}
  document.body.classList.toggle("fx-off",!visOn);
  renderSndBtn();
  if(!visOn){
   if(raf){cancelAnimationFrame(raf);raf=0}
   if(ctx)ctx.clearRect(0,0,W,H);
  }else if(needLoop()&&!raf){lt=0;raf=requestAnimationFrame(loop)}
 }
 function renderSndBtn(){
  const host=document.getElementById("dock")||document.body;
  let b=document.getElementById("fx-snd");
  if(!b){
   b=document.createElement("button");b.id="fx-snd";b.className="fxs";
   b.setAttribute("aria-label","Som dos efeitos");
   b.onclick=toggleSnd;
   host.appendChild(b);
  }
  b.classList.toggle("on",sndOn);
  b.innerHTML=`<svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-${sndOn?"snd":"mute"}"/></svg><span>FX</span>`;
  let bv=document.getElementById("fx-vis");
  if(!bv){
   bv=document.createElement("button");bv.id="fx-vis";bv.className="fxv";
   bv.setAttribute("aria-label","Efeitos visuais na tela");
   bv.onclick=toggleVis;
   host.appendChild(bv);
  }
  bv.classList.toggle("on",visOn);
  bv.innerHTML=`<svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-est"/></svg><span>${visOn?"Tela":"Off"}</span>`;
  document.body.classList.toggle("fx-off",!visOn);
 }

 function updateLight(cx,cy){
  if(!nlEl)return;
  nlX=clamp(cx/Math.max(1,W)*100,0,100);
  nlY=clamp(cy/Math.max(1,H)*100,0,100);
  if(nlRaf)return;
  nlRaf=requestAnimationFrame(()=>{nlRaf=0;nlEl.style.setProperty("--lx",nlX.toFixed(1)+"%");nlEl.style.setProperty("--ly",nlY.toFixed(1)+"%")});
 }
 function setup(){
  if(cv)return;
  nlEl=document.createElement("div");nlEl.id="nlight";nlEl.setAttribute("aria-hidden","true");
  document.body.insertBefore(nlEl,document.body.firstChild);
  cv=document.createElement("canvas");
  cv.id="fx-cv";cv.setAttribute("aria-hidden","true");
  document.body.insertBefore(cv,document.body.firstChild);
  ctx=cv.getContext("2d");
  resize();
  renderSndBtn();
  addEventListener("resize",resize);
  const unlockOnce=()=>{if(!unlocked){unlocked=true;syncBed()}};
  addEventListener("pointerdown",e=>{unlockOnce();updateLight(e.clientX,e.clientY)},{passive:true});
  addEventListener("touchmove",e=>{if(e.touches[0]&&(st.tod=="night"||document.body.classList.contains("fx-blackout")))updateLight(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});
  document.getElementById("amb")?.addEventListener("click",()=>setTimeout(syncBed,30));
  addEventListener("pointermove",e=>{
   const now=performance.now();
   ptr.vx=clamp(e.clientX-ptr.x,-40,40);ptr.vy=clamp(e.clientY-ptr.y,-40,40);
   ptr.x=e.clientX;ptr.y=e.clientY;ptr.t=now;
   if(st.tod=="night"||document.body.classList.contains("fx-blackout"))updateLight(e.clientX,e.clientY);
  },{passive:true});
  document.addEventListener("visibilitychange",()=>{
   if(document.hidden){stopBed();stopCondBed()}
   else{syncBed();if(needLoop()&&!raf){lt=0;raf=requestAnimationFrame(loop)}}
  });
 }
 function resize(){
  if(!cv)return;
  dpr=Math.min(window.devicePixelRatio||1,1.5);
  W=window.innerWidth;H=window.innerHeight;
  cv.width=Math.max(1,Math.floor(W*dpr));
  cv.height=Math.max(1,Math.floor(H*dpr));
  ctx.setTransform(dpr,0,0,dpr,0,0);
  veins=null;cracks=null;
  seed();
 }
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const anyWxMix=()=>wxMix.chuva>.01||wxMix.tempestade>.01||wxMix.nevoa>.01||wxMix.cinzas>.01;
 const needLoop=()=>visOn&&(st.wx!="limpo"||anyWxMix()||st.pvLow||st.fomeLow||st.pvZero||st.estZero||st.estLv>0||st.sleepLv>0||st.cs.size>0||posWaves.length>0||posMotes.length>0||impacts.length>0);

 function mkDrop(top){
  const big=Math.random()<.28,r=big?rnd(3.2,5.6):rnd(1.1,3.1);
  return{x:rnd(0,W),y:top?rnd(-24,H*.38):rnd(0,H),r,sy:big&&Math.random()<.55?rnd(22,60):0,life:rnd(6,18),a:rnd(.48,.92),tr:[],wob:rnd(0,6.28)};
 }
 function mkStreak(heavy){
  const z=Math.random();
  return{x:rnd(-100,W+100),y:rnd(-H,H),l:rnd(14,heavy?38:26)*(.55+z*.75),v:rnd(540,heavy?1050:780)*(.65+z*.65),a:rnd(.1,heavy?.38:.24)*(.45+z*.65),z};
 }
 function mkAsh(){
  const ember=Math.random()<.24;
  return{x:rnd(0,W),y:rnd(-20,H),r:ember?rnd(1.1,2.5):rnd(1.5,4.4),vx:rnd(12,38),vy:rnd(15,50),ph:rnd(0,6.28),sp:rnd(1.1,3),rot:rnd(0,6.28),vr:rnd(-2.2,2.2),ember,a:rnd(.35,.88)};
 }
 function mkMist(){
  return{x:rnd(-W*.3,W*1.1),y:rnd(0,H),rx:rnd(W*.28,W*.58),ry:rnd(H*.14,H*.3),vx:rnd(7,20)*(Math.random()<.5?1:-1),a:rnd(.08,.18),fade:1};
 }
 function mkSpore(){
  const front=Math.random()<.36;
  return{x:rnd(0,W),y:rnd(0,H),r:front?rnd(2.6,4.8):rnd(1.1,2.4),vx:rnd(-14,14),vy:front?rnd(-26,-10):rnd(-14,-5),ph:rnd(0,6.28),a:front?rnd(.44,.82):rnd(.22,.54)};
 }
 function mkBlood(){
  const edge=Math.random();
  let x,y;
  if(edge<.68){x=rnd(0,W);y=rnd(-14,22)}
  else if(edge<.84){x=rnd(0,22);y=rnd(0,H*.55)}
  else{x=rnd(W-22,W);y=rnd(0,H*.55)}
  return{x,y,r:rnd(2.6,6.8),vy:rnd(10,34),len:rnd(6,28),maxLen:rnd(45,165),a:rnd(.58,.9),wait:rnd(0,2.8)};
 }
 function mkVapor(){
  return{x:rnd(0,W),y:rnd(H*.55,H+40),r:rnd(20,58),vy:rnd(-30,-12),vx:rnd(-10,10),a:rnd(.09,.24),bub:Math.random()<.4,popY:rnd(H*.12,H*.52)};
 }
 function mkShadow(){
  const left=Math.random()<.5;
  return{side:left?-1:1,x:left?-35:W+35,y:rnd(H*.18,H*.78),h:rnd(110,210),w:rnd(32,58),l:1,dec:rnd(1.3,2.2),dir:left?1:-1};
 }

 function buildVeins(){
  const segs=[];
  function branch(x,y,ang,len,w,dep,step,maxStep){
   if(dep<=0||len<7)return;
   const nx=x+Math.cos(ang)*len,ny=y+Math.sin(ang)*len;
   const mx=(x+nx)/2+rnd(-len*.24,len*.24),my=(y+ny)/2+rnd(-len*.24,len*.24);
   const t0=step/maxStep,t1=(step+1)/maxStep;
   const n=dep>3?2:Math.random()<.68?2:1;
   const tip=dep<=2||(n==1&&Math.random()<.35);
   segs.push({x,y,mx,my,nx,ny,w,dep,t0,t1,d:step*24,tip,br:rnd(2.2,4.4),ph:rnd(0,6.28)});
   for(let i=0;i<n;i++)branch(nx,ny,ang+rnd(-.6,.6),len*rnd(.68,.88),w*.68,dep-1,step+1,maxStep);
  }
  const L=Math.min(W,H)*.17,MD=6;
  [[0,0,.55],[0,0,1.02],[W,0,2.55],[W,0,2.08],[0,H,-.55],[0,H,-1.02],[W,H,-2.55],[W,H,-2.08],
   [W*.28,0,1.45],[W*.72,0,1.7],[0,H*.45,.08],[W,H*.55,3.05],[W*.32,H,-1.45],[W*.7,H,-1.7]].forEach(([x,y,a])=>{
   branch(x,y,a+rnd(-.16,.16),L*rnd(.75,1.2),rnd(3.4,5.2),MD,0,MD);
  });
  veins=segs;
 }

 /* Teia realista de vidro trincado (raios principais + anéis cruzados) */
 function buildCracks(){
  const segs=[];
  function spider(ox,oy,a0,a1,rad){
   const rays=6,rings=4,grid=[];
   for(let i=0;i<rays;i++){
    const baseA=a0+(a1-a0)*(i/(rays-1))+rnd(-.08,.08);
    const pts=[[ox,oy]];let cx=ox,cy=oy;
    for(let r=1;r<=rings;r++){
     const step=rad/rings*rnd(.72,1.28);
     cx+=Math.cos(baseA+rnd(-.14,.14))*step;
     cy+=Math.sin(baseA+rnd(-.14,.14))*step;
     pts.push([cx,cy]);
     segs.push({x:pts[r-1][0],y:pts[r-1][1],nx:cx,ny:cy,w:Math.max(.7,2.4-r*.45),m:1});
     if(r>=2&&Math.random()<.5){
      const sa=baseA+(Math.random()<.5?1:-1)*rnd(.35,.75),sl=step*rnd(.45,.75);
      segs.push({x:cx,y:cy,nx:cx+Math.cos(sa)*sl,ny:cy+Math.sin(sa)*sl,w:.9,m:0});
     }
    }
    grid.push(pts);
   }
   for(let r=1;r<=rings;r++){
    for(let i=0;i<rays-1;i++){
     if(Math.random()<.72){
      const p1=grid[i][r],p2=grid[i+1][r];
      segs.push({x:p1[0],y:p1[1],nx:p2[0],ny:p2[1],w:Math.max(.6,1.45-r*.22),m:0});
     }
    }
   }
  }
  const R=Math.min(W,H)*.28;
  spider(W-4,4,Math.PI*.58,Math.PI*.96,R*1.05);
  spider(4,H-4,-Math.PI*.44,-Math.PI*.05,R*.95);
  cracks=segs;
 }

 function mkBolt(){
  const pts=[];let x=rnd(W*.12,W*.88),y=0;pts.push([x,y]);
  const br=[];
  while(y<H*.66){
   x+=rnd(-44,44);y+=rnd(22,52);pts.push([x,y]);
   if(Math.random()<.4){
    const sub=[[x,y]];let sx=x,sy=y;
    for(let k=0;k<4;k++){sx+=rnd(-38,38);sy+=rnd(16,36);sub.push([sx,sy])}
    br.push(sub);
   }
  }
  return{pts,br,life:.38,max:.38};
 }

 function seed(){
  const mob=W<560,heavy=st.wx=="tempestade"||wxMix.tempestade>.05;
  if(st.wx=="chuva"||st.wx=="tempestade"||wxMix.chuva>.01||wxMix.tempestade>.01){
   const nd=heavy?(mob?32:44):(mob?22:30),ns=heavy?(mob?95:135):(mob?60:88);
   while(drops.length<nd)drops.push(mkDrop(false));if(drops.length>nd)drops.length=nd;
   while(streaks.length<ns)streaks.push(mkStreak(heavy));if(streaks.length>ns)streaks.length=ns;
  }
  if(st.wx=="nevoa"||wxMix.nevoa>.01){const nm=mob?7:10;while(mist.length<nm)mist.push(mkMist());mist.length=nm}
  if(st.wx=="cinzas"||wxMix.cinzas>.01){const na=mob?42:64;while(ashes.length<na)ashes.push(mkAsh());ashes.length=na}
  if(st.inf>0){
   if(!veins)buildVeins();
   const nsp=st.inf==1?(mob?8:12):st.inf==2?(mob?20:28):(mob?32:46);
   while(spores.length<nsp)spores.push(mkSpore());spores.length=nsp;
  }else{spores=[];infGrow=0}
  if(st.cs.has("sangrando")){const nb=mob?12:16;while(bloods.length<nb)bloods.push(mkBlood());bloods.length=nb}else bloods=[];
  if(st.cs.has("envenenado")){const nv=mob?16:22;while(vapors.length<nv)vapors.push(mkVapor());vapors.length=nv}else{vapors=[];vPops=[]}
  if(st.cs.has("fraturado")&&!cracks)buildCracks();
  if(!st.cs.has("panico")&&st.sleepLv<2)shadows=[];
  if(st.sleepLv<2)whispers=[];
  if(!st.cs.has("exausto")&&st.sleepLv==0&&(blinkBlurOn||blinkHardOn)){blinkBlurOn=false;blinkHardOn=false;document.body.classList.remove("fx-blink","fx-blink-hard")}
 }

 function pulsePositive(kind){
  setup();
  const col=kind=="saciado"?"240,194,74":kind=="rest"?"120,175,245":"118,215,96";
  posWaves.push({col,l:1});
  const q=W<560?18:28;
  for(let i=0;i<q;i++){
   posMotes.push({
    x:rnd(W*.08,W*.92),y:rnd(H*.55,H*.96),
    vx:rnd(-18,18),vy:rnd(-115,-45),r:rnd(1.8,4.6),
    col:Math.random()<.45?"255,232,140":col,l:1,dec:rnd(.55,.95)
   });
  }
  playPositive(kind);
  const reduced=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion:reduce)").matches;
  if(!reduced&&!raf){lt=0;raf=requestAnimationFrame(loop)}
 }

 function drawDroplet(d,fl,mul){
  const {x,y,r}=d,a=d.a*mul;
  if(a<=.01)return;
  for(const tr of d.tr){
   ctx.fillStyle=`rgba(210,234,252,${tr.a*.36*mul})`;
   ctx.beginPath();ctx.arc(tr.x,tr.y,tr.r,0,6.28);ctx.fill();
  }
  ctx.fillStyle=`rgba(5,9,16,${a*.38})`;
  ctx.beginPath();ctx.ellipse(x+r*.18,y+r*.34,r*1.02,r*1.15,0,0,6.28);ctx.fill();
  const stretch=1.12+Math.min(.32,d.sy/260);
  const gr=ctx.createRadialGradient(x-r*.26,y-r*.3,r*.06,x,y,r*1.18);
  gr.addColorStop(0,`rgba(255,255,255,${Math.min(1,a*(.55+fl*.4))})`);
  gr.addColorStop(.4,`rgba(180,218,248,${a*(.16+fl*.22)})`);
  gr.addColorStop(.8,`rgba(16,32,52,${a*.26})`);
  gr.addColorStop(1,`rgba(225,244,255,${Math.min(1,a*(.44+fl*.38))})`);
  ctx.fillStyle=gr;
  ctx.beginPath();ctx.ellipse(x,y,r*.92,r*stretch,0,0,6.28);ctx.fill();
  ctx.strokeStyle=`rgba(240,250,255,${Math.min(1,a*(.62+fl*.38))})`;
  ctx.lineWidth=Math.max(.75,r*.22);
  ctx.beginPath();ctx.arc(x,y+r*.18,r*.66,.35,2.78);ctx.stroke();
  ctx.fillStyle=`rgba(255,255,255,${Math.min(1,a*(.88+fl*.15))})`;
  ctx.beginPath();ctx.ellipse(x-r*.3,y-r*.38,r*.28,r*.18,-.48,0,6.28);ctx.fill();
 }

 function drawEdgeVignette(rgb,alpha,inner){
  if(alpha<=.005)return;
  const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*inner,W/2,H/2,Math.max(W,H)*.72);
  g.addColorStop(0,`rgba(${rgb},0)`);
  g.addColorStop(1,`rgba(${rgb},${alpha})`);
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 }

 function frame(dt,now){
  ctx.clearRect(0,0,W,H);
  const dark=st.tod=="night"||matchMedia?.("(prefers-color-scheme:dark)").matches;
  const ptrHot=now-ptr.t<200;
  windPh+=dt;
  const gust=Math.sin(windPh*.42)*.55+Math.sin(windPh*1.15)*.45;

  /* smooth cross-fade de intensidade de clima */
  for(const k of Object.keys(wxMix)){
   const tgt=st.wx==k?1:0;
   if(wxMix[k]<tgt)wxMix[k]=Math.min(1,wxMix[k]+dt*.68);
   else if(wxMix[k]>tgt)wxMix[k]=Math.max(0,wxMix[k]-dt*.62);
  }
  const rainMix=Math.min(1,wxMix.chuva+wxMix.tempestade);
  const stormMix=wxMix.tempestade;
  const mistMix=wxMix.nevoa;
  const ashMix=wxMix.cinzas;
  const heavy=stormMix>.35;

  /* --- 1. NÉVOA VOLUMÉTRICA --- */
  if(mistMix>.01){
   const rgb=st.tod=="dawn"?"228,195,168":st.tod=="dusk"?"215,160,138":st.tod=="night"?"140,162,188":"205,212,216";
   for(const m of mist){
    m.x+=(m.vx+gust*8)*dt;
    if(m.x-m.rx>W+60)m.x=-m.rx-40;
    if(m.x+m.rx<-60)m.x=W+m.rx+40;
    if(ptrHot&&Math.hypot(m.x-ptr.x,m.y-ptr.y)<m.rx*.75)m.fade=Math.max(.35,m.fade-dt*1.8);
    else m.fade=Math.min(1,m.fade+dt*.35);
    const al=m.a*m.fade*mistMix;
    const g=ctx.createRadialGradient(m.x,m.y,10,m.x,m.y,m.rx);
    g.addColorStop(0,`rgba(${rgb},${al})`);
    g.addColorStop(.58,`rgba(${rgb},${al*.45})`);
    g.addColorStop(1,`rgba(${rgb},0)`);
    ctx.save();ctx.translate(m.x,m.y);ctx.scale(1,m.ry/m.rx);ctx.translate(-m.x,-m.y);
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(m.x,m.y,m.rx,0,6.28);ctx.fill();ctx.restore();
   }
  }else if(mist.length)mist=[];

  /* --- 2. CHUVA & TEMPESTADE --- */
  if(rainMix>.01){
   if(stormMix>.25){
    boltTimer-=dt;
    if(boltTimer<=0&&st.wx=="tempestade"){
     bolt=mkBolt();flash=1;
     playThunder(rnd(.15,.95));
     boltTimer=rnd(4.5,10.5);
    }
   }
   if(flash>0)flash=Math.max(0,flash-dt*2.8);
   if(bolt){bolt.life-=dt;if(bolt.life<=0)bolt=null}
   const wantBoltCls=flash>.22;
   if(wantBoltCls!==boltCls){boltCls=wantBoltCls;document.body.classList.toggle("wx-bolt",boltCls)}
   if(flash>0){
    const fl2=flash*(.75+.25*Math.sin(now*.09))*Math.max(stormMix,.3);
    ctx.fillStyle=`rgba(215,235,255,${fl2*.28})`;ctx.fillRect(0,0,W,H);
   }
   if(bolt){
    const ba=(bolt.life/bolt.max)*(.7+.3*Math.sin(now*.12));
    ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
    ctx.shadowColor="rgba(160,215,255,.95)";ctx.shadowBlur=22;
    ctx.strokeStyle=`rgba(240,248,255,${ba})`;ctx.lineWidth=2.8;
    ctx.beginPath();bolt.pts.forEach(([px,py],i)=>ctx[i?"lineTo":"moveTo"](px,py));ctx.stroke();
    ctx.lineWidth=1.2;ctx.strokeStyle=`rgba(195,228,255,${ba*.78})`;
    for(const sub of bolt.br){ctx.beginPath();sub.forEach(([px,py],i)=>ctx[i?"lineTo":"moveTo"](px,py));ctx.stroke()}
    ctx.restore();
   }
   const wind=(heavy?-0.32:-0.16)+gust*(heavy?.14:.07);
   ctx.lineCap="round";
   for(const s of streaks){
    s.x+=s.v*wind*dt;s.y+=s.v*dt;
    if(s.y>H+40){
     if(Math.random()<.16&&splashes.length<22)splashes.push({x:s.x,y:H-rnd(2,18),r:2,a:.4});
     s.y=rnd(-60,-10);s.x=rnd(-100,W+140);
    }
    const sa=(s.a+flash*.28)*rainMix;
    ctx.strokeStyle=dark?`rgba(188,218,248,${sa})`:`rgba(75,112,150,${sa*.88})`;
    ctx.lineWidth=heavy?(1+s.z*.7):(.8+s.z*.5);
    ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x+s.l*wind,s.y+s.l);ctx.stroke();
   }
   for(let i=splashes.length-1;i>=0;i--){
    const sp=splashes[i];sp.r+=dt*40;sp.a-=dt*1.35;
    if(sp.a<=0){splashes.splice(i,1);continue}
    ctx.strokeStyle=`rgba(205,230,252,${sp.a*rainMix})`;ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(sp.x,sp.y,sp.r,sp.r*.32,0,0,6.28);ctx.stroke();
   }
   for(let i=0;i<drops.length;i++){
    const d=drops[i];
    d.life-=dt;
    d.r=Math.min(6.6,d.r+dt*(heavy?.24:.12));
    if(ptrHot){
     const dx=d.x-ptr.x,dy=d.y-ptr.y,dist=Math.hypot(dx,dy);
     if(dist<46&&dist>1){
      d.x+=dx/dist*160*dt+ptr.vx*.25;d.y+=dy/dist*120*dt+Math.max(0,ptr.vy*.25);
      d.sy=Math.max(d.sy,55);
     }
    }
    if(d.r>3.9&&d.sy===0&&Math.random()<dt*(heavy?.95:.55)){d.sy=rnd(28,heavy?105:65);if(Math.random()<.2)playDropTap()}
    if(d.sy>0){
     if(Math.random()<dt*18&&d.tr.length<12)d.tr.push({x:d.x+rnd(-.8,.8),y:d.y-d.r*.65,r:rnd(.65,1.45),a:.78});
     d.y+=d.sy*dt;
     d.x+=(Math.sin(d.y*.055+d.wob)*14+gust*9)*dt;
     d.sy=Math.min(165,d.sy+dt*(14+d.r*3.5));
     d.r=Math.max(2.1,d.r-dt*.1);
     for(let j=0;j<drops.length;j++){
      if(i===j)continue;
      const o=drops[j];
      if(Math.abs(d.x-o.x)<d.r+o.r&&Math.abs(d.y-o.y)<d.r+o.r){
       d.r=Math.min(7.2,Math.hypot(d.r,o.r*.82));
       d.sy=Math.min(180,d.sy+18);
       drops[j]=mkDrop(true);
       break;
      }
     }
    }
    for(let j=d.tr.length-1;j>=0;j--){d.tr[j].a-=dt*.28;if(d.tr[j].a<=0)d.tr.splice(j,1)}
    drawDroplet(d,flash,rainMix);
    if(d.y>H+24||d.life<=0)drops[i]=mkDrop(true);
   }
  }else{
   if(boltCls){boltCls=false;document.body.classList.remove("wx-bolt")}
   if(drops.length){drops=[];streaks=[];splashes=[];bolt=null;flash=0}
  }

  /* --- 3. CINZAS E BRASAS --- */
  if(ashMix>.01){
   for(const p of ashes){
    p.x+=(p.vx+gust*22+Math.sin(now*.0015*p.sp+p.ph)*16)*dt;
    p.y+=p.vy*dt;p.rot+=p.vr*dt;
    if(p.y>H+16||p.x>W+24){p.y=rnd(-24,-4);p.x=rnd(-30,W*.9)}
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);
    if(p.ember){
     const flk=.5+.5*Math.sin(now*.013+p.ph);
     ctx.shadowColor="rgba(255,110,25,.92)";ctx.shadowBlur=11;
     ctx.fillStyle=`rgba(255,160,55,${p.a*flk*ashMix})`;
     ctx.beginPath();ctx.arc(0,0,p.r,0,6.28);ctx.fill();
    }else{
     ctx.fillStyle=dark?`rgba(198,188,174,${p.a*.68*ashMix})`:`rgba(68,62,56,${p.a*.56*ashMix})`;
     ctx.beginPath();ctx.ellipse(0,0,p.r,p.r*.52,0,0,6.28);ctx.fill();
    }
    ctx.restore();
   }
  }else if(ashes.length)ashes=[];

  /* --- 4. VINHETAS BASE (PV BAIXO / PV 0 / EST 0 / FOME) --- */
  if(st.pvZero){
   const breath=.58+.2*Math.sin(now*.0016);
   drawEdgeVignette("32,4,4",breath,.16);
  }else if(st.pvLow){
   const p=.3+.22*Math.sin(now*.0024);
   drawEdgeVignette("165,30,22",p,.36);
  }
  if(st.fomeLow)drawEdgeVignette("6,5,3",.44,.42);
  if(st.estLv>=1||st.estZero){
   const elv=st.estZero?3:st.estLv;
   const vigA=elv==1?.16:elv==2?.32:.48;
   const inner=elv==1?.46:elv==2?.36:.26;
   const pulse=elv>=2?.06*Math.sin(now*(elv==3?.0045:.0022)):0;
   drawEdgeVignette(elv>=3?"18,12,24":"16,20,30",vigA+pulse,inner);
   const glitchChance=elv==1?.03:elv==2?.09:.24;
   if(Math.random()<glitchChance){
    const yy=rnd(0,H),hh=rnd(1.5,elv==3?16:elv==2?8:3);
    ctx.fillStyle=Math.random()<.5?`rgba(235,62,54,${elv==3?.16:.08})`:`rgba(62,212,240,${elv==3?.15:.08})`;
    ctx.fillRect(0,yy,W,hh);
   }
   if(elv>=2&&Math.random()<.08){
    const yy=rnd(0,H);
    ctx.strokeStyle=`rgba(215,225,245,${elv==3?.18:.09})`;
    ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(W,yy);ctx.stroke();
   }
  }

  /* --- 5. CONDIÇÃO: INFECTADO (ESTÁGIOS I, II, III + BULBOS + ESPOROS REATIVOS) --- */
  if(st.inf>0){
   if(!veins)buildVeins();
   const tgtReach=st.inf==1?.42:st.inf==2?.78:1;
   if(infGrow<tgtReach)infGrow=Math.min(tgtReach,infGrow+dt/5.5);
   else if(infGrow>tgtReach)infGrow=Math.max(tgtReach,infGrow-dt/2.5);
   const reach=infGrow*(.95+.05*Math.sin(now*.002));
   const vigA=st.inf==1?.22:st.inf==2?.38:.52;
   drawEdgeVignette("34,76,14",vigA*Math.min(1,infGrow/.4),.42-st.inf*.05);
   ctx.save();ctx.lineCap="round";
   for(const s of veins){
    if(reach<=s.t0)continue;
    const f=clamp((reach-s.t0)/(s.t1-s.t0),0,1);
    const wave=.58+.42*Math.sin(now*(st.inf>=3?.0042:.003)-s.d*.04);
    const u=1-f;
    const ex=u*u*s.x+2*u*f*s.mx+f*f*s.nx,ey=u*u*s.y+2*u*f*s.my+f*f*s.ny;
    const cx=s.x+(s.mx-s.x)*f,cy=s.y+(s.my-s.y)*f;
    ctx.strokeStyle=`rgba(118,220,42,${(.18+st.inf*.05)*wave*(s.dep/6)})`;
    ctx.lineWidth=s.w+3.5+st.inf*.8;
    ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.quadraticCurveTo(cx,cy,ex,ey);ctx.stroke();
    ctx.strokeStyle=`rgba(18,36,10,${(.52+st.inf*.09)*(.75+.25*wave)})`;
    ctx.lineWidth=s.w;
    ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.quadraticCurveTo(cx,cy,ex,ey);ctx.stroke();
    if(s.dep>=3){
     ctx.strokeStyle=`rgba(185,255,90,${(.18+st.inf*.06)*wave})`;
     ctx.lineWidth=Math.max(.8,s.w*.28);
     ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.quadraticCurveTo(cx,cy,ex,ey);ctx.stroke();
    }
    /* Estágio III: bulbos bioluminescentes pulsando na ponta dos galhos */
    if(st.inf>=3&&s.tip&&f>.88){
     const bp=.65+.35*Math.sin(now*.0045+s.ph),br=s.br*(.85+.3*bp);
     const bg=ctx.createRadialGradient(ex,ey,0,ex,ey,br*2.6);
     bg.addColorStop(0,`rgba(215,255,110,${.75*bp})`);
     bg.addColorStop(.45,`rgba(105,200,36,${.45*bp})`);
     bg.addColorStop(1,"rgba(105,200,36,0)");
     ctx.fillStyle=bg;ctx.beginPath();ctx.arc(ex,ey,br*2.6,0,6.28);ctx.fill();
    }
   }
   ctx.restore();
   const spFade=Math.min(1,infGrow/.3);
   for(const sp of spores){
    if(ptrHot){
     const dx=sp.x-ptr.x,dy=sp.y-ptr.y,dist=Math.hypot(dx,dy);
     if(dist<85&&dist>1){const push=(1-dist/85)*220*dt;sp.x+=dx/dist*push;sp.y+=dy/dist*push}
    }
    sp.x+=(sp.vx+gust*8+Math.sin(now*.0015+sp.ph)*10)*dt;
    sp.y+=sp.vy*dt;
    if(sp.y<-14){sp.y=H+14;sp.x=rnd(0,W)}
    if(sp.x<-14)sp.x=W+14;if(sp.x>W+14)sp.x=-14;
    const g=ctx.createRadialGradient(sp.x,sp.y,0,sp.x,sp.y,sp.r*3.4);
    g.addColorStop(0,`rgba(205,255,95,${sp.a*spFade})`);
    g.addColorStop(.48,`rgba(95,180,35,${sp.a*.48*spFade})`);
    g.addColorStop(1,"rgba(95,180,35,0)");
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(sp.x,sp.y,sp.r*3.4,0,6.28);ctx.fill();
   }
  }

  /* --- 6. CONDIÇÃO: SANGRANDO (PULSO LIGADO AO PV ATUAL + GOTAS) --- */
  const bloodPeriod=st.pvRatio<.3?.72:st.pvRatio<.6?1.02:1.38;
  const wantBeat=st.cs.has("sangrando")||st.cs.has("panico");
  if(wantBeat){
   const fast=st.cs.has("panico")||(st.cs.has("sangrando")&&st.pvRatio<.35);
   hbT-=dt;
   if(hbT<=0){playHeartbeat(fast,st.pvRatio<.35);hbT=st.cs.has("panico")?.72:bloodPeriod}
  }
  if(st.cs.has("sangrando")){
   const ms=bloodPeriod*1000,ph=(now%ms)/ms;
   const beat=(ph<.15?Math.sin(ph/.15*Math.PI):ph>.22&&ph<.38?Math.sin((ph-.22)/.16*Math.PI)*.75:0);
   const urg=1-clamp(st.pvRatio,0,1)*.35;
   drawEdgeVignette("158,14,12",(.34+.38*beat)*urg,.32-.07*beat);
   for(let i=0;i<bloods.length;i++){
    const b=bloods[i];
    if(b.wait>0){b.wait-=dt}
    else{b.len=Math.min(b.maxLen,b.len+b.vy*dt);if(b.len>=b.maxLen)b.y+=b.vy*.6*dt}
    const gr=ctx.createLinearGradient(b.x,b.y,b.x,b.y+b.len);
    gr.addColorStop(0,`rgba(88,6,6,${b.a*.22})`);
    gr.addColorStop(.68,`rgba(142,10,10,${b.a*.88})`);
    gr.addColorStop(1,`rgba(178,16,14,${b.a})`);
    ctx.strokeStyle=gr;ctx.lineWidth=b.r*1.12;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x,b.y+b.len);ctx.stroke();
    ctx.fillStyle=`rgba(168,12,12,${b.a})`;
    ctx.beginPath();ctx.arc(b.x,b.y+b.len,b.r*.9,0,6.28);ctx.fill();
    ctx.fillStyle=`rgba(255,205,200,${b.a*.5})`;
    ctx.beginPath();ctx.arc(b.x-b.r*.26,b.y+b.len-b.r*.26,b.r*.25,0,6.28);ctx.fill();
    if(b.y>H+40)bloods[i]=mkBlood();
   }
  }

  /* --- 7. CONDIÇÃO: ENVENENADO (VAPORES REATIVOS + BOLHAS ESTOURANDO) --- */
  if(st.cs.has("envenenado")){
   drawEdgeVignette("110,36,148",.34,.38);
   for(let i=0;i<vapors.length;i++){
    const v=vapors[i];
    if(ptrHot){
     const dx=v.x-ptr.x,dy=v.y-ptr.y,dist=Math.hypot(dx,dy);
     if(dist<95&&dist>1){const push=(1-dist/95)*180*dt;v.x+=dx/dist*push;v.y+=dy/dist*push*.6}
    }
    v.y+=v.vy*dt;v.x+=(v.vx+Math.sin(now*.002+i)*8)*dt;
    if(v.bub&&v.y<v.popY){
     vPops.push({x:v.x,y:v.y,r:v.r*.22,l:1});
     vapors[i]=mkVapor();continue;
    }
    if(v.y<-v.r){vapors[i]=mkVapor();continue}
    if(v.bub){
     const br=v.r*.21;
     ctx.strokeStyle=`rgba(195,120,240,${v.a*2.5})`;ctx.lineWidth=1.2;
     ctx.beginPath();ctx.arc(v.x,v.y,br,0,6.28);ctx.stroke();
     ctx.fillStyle=`rgba(240,205,255,${v.a*2.1})`;
     ctx.beginPath();ctx.arc(v.x-br*.3,v.y-br*.3,br*.25,0,6.28);ctx.fill();
    }else{
     const g=ctx.createRadialGradient(v.x,v.y,2,v.x,v.y,v.r);
     g.addColorStop(0,`rgba(138,52,190,${v.a})`);
     g.addColorStop(.55,`rgba(75,148,52,${v.a*.52})`);
     g.addColorStop(1,"rgba(138,52,190,0)");
     ctx.fillStyle=g;ctx.beginPath();ctx.arc(v.x,v.y,v.r,0,6.28);ctx.fill();
    }
   }
   for(let i=vPops.length-1;i>=0;i--){
    const p=vPops[i];p.r+=dt*32;p.l-=dt*2.8;
    if(p.l<=0){vPops.splice(i,1);continue}
    ctx.strokeStyle=`rgba(210,150,255,${p.l*.7})`;ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.28);ctx.stroke();
   }
  }

  /* --- 8. CONDIÇÃO: FRATURADO (TEIA DE VIDRO TRINCADO COM BRILHO ESPECULAR) --- */
  if(st.cs.has("fraturado")){
   if(!cracks)buildCracks();
   const p=.6+.28*Math.sin(now*.0032);
   drawEdgeVignette("190,82,18",.24*p,.44);
   ctx.save();ctx.lineCap="round";
   for(const c of cracks){
    ctx.strokeStyle=`rgba(25,14,8,${.52*p})`;ctx.lineWidth=c.w+1.2;
    ctx.beginPath();ctx.moveTo(c.x+1.2,c.y+1.2);ctx.lineTo(c.nx+1.2,c.ny+1.2);ctx.stroke();
    ctx.strokeStyle=`rgba(255,244,228,${(c.m?.6:.38)*p})`;ctx.lineWidth=c.w;
    ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.nx,c.ny);ctx.stroke();
    if(c.m){
     ctx.strokeStyle=`rgba(215,105,28,${.42*p})`;ctx.lineWidth=c.w*.45;
     ctx.beginPath();ctx.moveTo(c.x-.8,c.y-.8);ctx.lineTo(c.nx-.8,c.ny-.8);ctx.stroke();
    }
   }
   ctx.restore();
  }

  /* --- 9. CONDIÇÃO: EXAUSTO & PRIVAÇÃO DE SONO (PISCADAS + MICRO-COCHILOS + ALUCINAÇÕES) --- */
  const drowsy=st.cs.has("exausto")||st.sleepLv>0;
  const hardSleep=st.sleepLv>=2,delirium=st.sleepLv>=3;
  if(drowsy){
   let extra=0;
   if(blinkProg<0){
    blinkTimer-=dt;
    if(blinkTimer<=0){blinkProg=0;blinkTimer=delirium?rnd(3.2,5.6):hardSleep?rnd(4.5,7.4):st.cs.has("exausto")?rnd(5.2,8.5):rnd(8.5,13)}
   }else{
    blinkProg+=dt/(hardSleep?1.25:.95);
    if(blinkProg>=1){blinkProg=-1;extra=0}
    else extra=Math.sin(blinkProg*Math.PI)*(hardSleep?.38:st.cs.has("exausto")?.24:.15);
   }
   const wantBlur=extra>.11;
   const wantHard=hardSleep&&extra>.2;
   if(wantBlur!==blinkBlurOn){blinkBlurOn=wantBlur;document.body.classList.toggle("fx-blink",wantBlur)}
   if(wantHard!==blinkHardOn){blinkHardOn=wantHard;document.body.classList.toggle("fx-blink-hard",wantHard)}
   const baseDroop=hardSleep?.22:st.cs.has("exausto")?.17:.1;
   const droop=Math.min(.52,baseDroop+.05*Math.sin(now*.0011)+extra);
   const lidA=hardSleep?.94:st.cs.has("exausto")?.86:.65;
   const gt=ctx.createLinearGradient(0,0,0,H*droop);
   gt.addColorStop(0,`rgba(5,4,6,${lidA})`);gt.addColorStop(1,"rgba(5,4,6,0)");
   ctx.fillStyle=gt;ctx.fillRect(0,0,W,H*droop);
   const gb=ctx.createLinearGradient(0,H,0,H*(1-droop));
   gb.addColorStop(0,`rgba(5,4,6,${Math.min(1,lidA+.04)})`);gb.addColorStop(1,"rgba(5,4,6,0)");
   ctx.fillStyle=gb;ctx.fillRect(0,H*(1-droop),W,H*droop);

   /* Alucinações de privação de sono severa (Sono = 0): sussurros-fantasma e sombras periféricas */
   if(hardSleep){
    whispTimer-=dt;
    if(whispTimer<=0&&whispers.length<(delirium?3:2)){
     const txt=WHISP[Math.floor(Math.random()*WHISP.length)];
     const left=Math.random()<.5;
     whispers.push({txt,x:left?rnd(26,Math.max(40,W*.26)):rnd(Math.min(W-40,W*.74),W-26),y:rnd(H*.18,H*.82),vx:left?rnd(4,10):rnd(-10,-4),vy:rnd(-8,-2),l:1,rot:rnd(-.09,.09)});
     whispTimer=delirium?rnd(2.6,5.5):rnd(4.8,9.2);
    }
    ctx.save();
    for(let i=whispers.length-1;i>=0;i--){
     const wh=whispers[i];wh.l-=dt*.48;wh.x+=wh.vx*dt;wh.y+=wh.vy*dt;
     if(wh.l<=0){whispers.splice(i,1);continue}
     const al=Math.sin(wh.l*Math.PI)*.46;
     ctx.save();ctx.translate(wh.x,wh.y);ctx.rotate(wh.rot);
     ctx.font='italic 700 13px "Courier Prime",monospace';
     ctx.fillStyle=dark?`rgba(180,200,235,${al})`:`rgba(38,44,58,${al})`;
     ctx.shadowColor="rgba(120,150,210,.35)";ctx.shadowBlur=6;
     ctx.textAlign="center";ctx.fillText(wh.txt,0,0);
     ctx.restore();
    }
    ctx.restore();
    if(!st.cs.has("panico")){
     shadowTimer-=dt;
     if(shadowTimer<=0&&shadows.length<1){shadows.push(mkShadow());shadowTimer=rnd(5.5,11)}
     for(let i=shadows.length-1;i>=0;i--){
      const sh=shadows[i];sh.l-=dt*sh.dec;
      if(sh.l<=0){shadows.splice(i,1);continue}
      const peak=Math.sin(sh.l*Math.PI),ox=sh.x+sh.dir*peak*44;
      const sg=ctx.createRadialGradient(ox,sh.y,4,ox,sh.y,sh.h*.52);
      sg.addColorStop(0,`rgba(4,6,12,${.52*peak})`);sg.addColorStop(.55,`rgba(6,8,16,${.22*peak})`);sg.addColorStop(1,"rgba(6,8,16,0)");
      ctx.save();ctx.translate(ox,sh.y);ctx.scale(sh.w/sh.h,1);ctx.translate(-ox,-sh.y);
      ctx.fillStyle=sg;ctx.beginPath();ctx.arc(ox,sh.y,sh.h*.52,0,6.28);ctx.fill();ctx.restore();
     }
    }
   }
  }

  /* --- 10. CONDIÇÃO: EM PÂNICO (VULTOS PERIFÉRICOS + TÚNEL + GLITCH) --- */
  if(st.cs.has("panico")){
   const beat=Math.pow(Math.abs(Math.sin(now*.0062)),4);
   drawEdgeVignette("8,12,22",.48+.26*beat,.22-.05*beat);
   shadowTimer-=dt;
   if(shadowTimer<=0&&shadows.length<2){shadows.push(mkShadow());shadowTimer=rnd(2.2,5.5)}
   for(let i=shadows.length-1;i>=0;i--){
    const sh=shadows[i];
    sh.l-=dt*sh.dec;
    if(sh.l<=0){shadows.splice(i,1);continue}
    const peak=Math.sin(sh.l*Math.PI),ox=sh.x+sh.dir*peak*52;
    const sg=ctx.createRadialGradient(ox,sh.y,4,ox,sh.y,sh.h*.55);
    sg.addColorStop(0,`rgba(4,6,10,${.68*peak})`);
    sg.addColorStop(.55,`rgba(6,8,14,${.32*peak})`);
    sg.addColorStop(1,"rgba(6,8,14,0)");
    ctx.save();ctx.translate(ox,sh.y);ctx.scale(sh.w/sh.h,1);ctx.translate(-ox,-sh.y);
    ctx.fillStyle=sg;ctx.beginPath();ctx.arc(ox,sh.y,sh.h*.55,0,6.28);ctx.fill();ctx.restore();
   }
   if(Math.random()<.28){
    const yy=rnd(0,H);
    ctx.strokeStyle=Math.random()<.35?`rgba(255,80,70,${rnd(.08,.2)})`:`rgba(185,220,250,${rnd(.08,.24)})`;
    ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(W,yy+rnd(-6,6));ctx.stroke();
   }
  }

  /* --- 11. FLASHES DE IMPACTO DE ENTRADA DE CONDIÇÃO --- */
  for(let i=impacts.length-1;i>=0;i--){
   const im=impacts[i];im.l-=dt*1.7;
   if(im.l<=0){impacts.splice(i,1);continue}
   drawEdgeVignette(im.col,im.l*.55,.15);
   ctx.fillStyle=`rgba(${im.col},${im.l*.14})`;ctx.fillRect(0,0,W,H);
  }

  /* --- 12. REAÇÕES POSITIVAS (CURA & SACIADO) --- */
  for(let i=posWaves.length-1;i>=0;i--){
   const w=posWaves[i];w.l-=dt*.95;
   if(w.l<=0){posWaves.splice(i,1);continue}
   drawEdgeVignette(w.col,w.l*.34,.32);
  }
  for(let i=posMotes.length-1;i>=0;i--){
   const m=posMotes[i];
   m.x+=m.vx*dt;m.y+=m.vy*dt;m.l-=dt*m.dec;
   if(m.l<=0){posMotes.splice(i,1);continue}
   const g=ctx.createRadialGradient(m.x,m.y,0,m.x,m.y,m.r*3);
   g.addColorStop(0,`rgba(${m.col},${m.l*.9})`);
   g.addColorStop(1,`rgba(${m.col},0)`);
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(m.x,m.y,m.r*3,0,6.28);ctx.fill();
  }
 }

 function loop(now){
  raf=0;
  if(document.hidden||!needLoop())return;
  const dt=lt?Math.min(.05,(now-lt)/1000):.016;
  lt=now;
  frame(dt,now);
  raf=requestAnimationFrame(loop);
 }

 function sync(wx,tod,csList,pvLow,fomeLow,pvZero,estZero,infStageNum,pvRatio,fid,sleepLv,estLv){
  setup();
  const baseSet=new Set(csList),slv=sleepLv||0,elv=estLv||0;
  /* dispara impacto ao vivo se o MESMO personagem ganhou condição nova, subiu infecção ou zerou sono */
  if(fid&&fid===lastFid){
   if(infStageNum>prevInf)triggerCondImpact("infectado",infStageNum);
   if(slv>=2&&prevSleep<2)triggerCondImpact("exausto",1);
   for(const k of baseSet)if(k!="infectado"&&!prevBases.has(k))triggerCondImpact(k,1);
  }
  lastFid=fid||null;prevBases=new Set(baseSet);prevInf=infStageNum||0;prevSleep=slv;

  const hadInf=st.inf;
  const key=wx+"|"+tod+"|"+[...baseSet].sort().join(",")+"|i"+(infStageNum||0)+"|s"+slv+"|e"+elv+"|v"+(visOn?1:0)+"|"+(pvLow?1:0)+"|"+(fomeLow?1:0)+"|"+(pvZero?1:0)+"|"+(estZero?1:0);
  const changed=key!==vKey;vKey=key;
  st.wx=wx;st.tod=tod;st.cs=baseSet;st.inf=infStageNum||0;st.sleepLv=slv;st.pvRatio=typeof pvRatio==="number"?pvRatio:1;
  st.pvLow=!!pvLow;st.fomeLow=!!fomeLow;st.pvZero=!!pvZero;st.estZero=!!estZero;st.estLv=elv;
  if(hadInf===0&&st.inf>0)infGrow=0;
  if(changed){seed();syncBed()}
  const reduced=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion:reduce)").matches;
  if(!needLoop()){
   if(raf){cancelAnimationFrame(raf);raf=0}
   ctx.clearRect(0,0,W,H);
   return;
  }
  if(reduced){
   if(raf){cancelAnimationFrame(raf);raf=0}
   for(const k of Object.keys(wxMix))wxMix[k]=st.wx==k?1:0;
   infGrow=st.inf==1?.42:st.inf==2?.78:st.inf>=3?1:0;
   frame(.016,Date.now());
   return;
  }
  if(!raf){lt=0;raf=requestAnimationFrame(loop)}
 }
 return{init(fn){tremorFn=fn||(()=>{})},sync,playReveal,playDayCut,playRestCut,pulsePositive,bleedBurst,playBlackout,playEAS,playKeyClick,playChapter,playSiren,playWhisper,playTick,playTimerEnd,playAmbushWake,flashRed};
})();
