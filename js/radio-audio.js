/* Sinal Morto (v70): gravações no rádio. Voz enviada pelo mestre + som de fundo pronto.
   A voz fica no banco em audio/<id> e só é baixada quando alguém sintoniza. */
var SMAUD=(()=>{
const FUNDOS=[["","Sem fundo"],["passos","Passos"],["correria","Correria"],["chuva","Chuva"],["sirene","Sirene ao longe"]];
const VOZES=[["1","Voz normal"],["0.85","Voz grave"],["1.18","Voz aguda"]];
const MAX=1.5*1024*1024;
const cache=new Map();let atual="",nos=[],ganho=null;
const dados=async(ac,url)=>ac.decodeAudioData(await(await fetch(url)).arrayBuffer());
function buffer(ac,db,chave){
 if(!cache.has(chave)){
  const p=(async()=>{
   if(chave.startsWith("v:arq:"))return dados(ac,"audio/"+chave.slice(6)+".mp3");
   if(chave.startsWith("f:"))return dados(ac,"audio/"+chave.slice(2)+".mp3");
   const r=await db.doc("audio/"+chave.slice(2)).get();if(!r.exists)throw 0;return dados(ac,r.data().d)})();
  cache.set(chave,p);p.catch(()=>setTimeout(()=>cache.delete(chave),5000));
 }
 return cache.get(chave);
}
/* filtro de rádio: corta graves e agudos e suja um pouco */
function filtro(ac,destino){
 const h=ac.createBiquadFilter(),l=ac.createBiquadFilter(),w=ac.createWaveShaper(),c=new Float32Array(256);
 h.type="highpass";h.frequency.value=320;l.type="lowpass";l.frequency.value=3200;
 for(let i=0;i<256;i++){const x=i/128-1;c[i]=Math.tanh(2*x)/Math.tanh(2)}
 w.curve=c;h.connect(l).connect(w).connect(destino);return h;
}
function parar(){for(const n of nos)try{n.stop()}catch(_){}nos=[];atual="";if(ganho){ganho.disconnect();ganho=null}}
/* chamada a cada quadro do rádio; s=null quando não há estação audível */
function tocar(ac,saida,db,s,nivel){
 if(!s||!(s.au||s.bg))return parar();
 const k=[s.id,s.au,s.bg,s.voz,s.loop].join("|");
 if(k!==atual){
  parar();atual=k;ganho=ac.createGain();ganho.gain.value=0;ganho.connect(saida);
  const g=ganho,entrada=filtro(ac,g);
  const liga=(chave,vol,loop,vel)=>buffer(ac,db,chave).then(b=>{
   if(ganho!==g)return;
   const src=ac.createBufferSource(),v=ac.createGain();src.buffer=b;src.loop=loop;src.playbackRate.value=vel;v.gain.value=vol;
   src.connect(v).connect(entrada);
   /* em loop, todo mundo escuta o mesmo ponto da fita */
   src.start(0,loop?(Date.now()/1000*vel)%b.duration:0);nos.push(src)}).catch(()=>{});
  if(s.au)liga("v:"+s.au,.9,!!s.loop,+s.voz||1);
  if(s.bg)liga("f:"+s.bg,s.au?.35:.7,true,1);
 }
 ganho.gain.setTargetAtTime(nivel,ac.currentTime,.08);
}
/* mestre escolhe o arquivo no celular */
function escolher(db,id,ok,aviso){
 const i=document.createElement("input");i.type="file";i.accept="audio/*,.mp3,.m4a,.wav,.ogg";
 i.onchange=()=>{const f=i.files[0];if(!f)return;
  if(f.size>MAX)return aviso("Arquivo grande demais (máximo 1,5 MB). Exporte em MP3 ou M4A, até 1 minuto.");
  const r=new FileReader();
  r.onload=async()=>{
   try{
    aviso("Enviando gravação…");
    const AC=window.AudioContext||window.webkitAudioContext,t=new AC();
    try{await dados(t,r.result)}finally{t.close()}
    await db.doc("audio/"+id).set({nome:f.name,d:r.result});
    ok(id,f.name);aviso("Gravação anexada. Agora salve a estação.");
   }catch(_){aviso("Não deu para enviar esse áudio. Tente exportar em MP3.")}
  };
  r.readAsDataURL(f)};
 i.click();
}
return{FUNDOS,VOZES,tocar,parar,escolher}})();
