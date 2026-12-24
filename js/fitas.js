/* Sinal Morto (v75): gravador de fita. Quem tem a fita na mochila pode ouvir.
   Para criar uma fita nova: 1) ponha o áudio em audio/  2) crie o item no catalog.js  3) acrescente aqui.
   de/ate = trecho do arquivo em segundos (ate null = até o fim). */
(()=>{
const CORTE=52.15; /* onde a fita do Frank se parte: mude aqui se quiser outro ponto */
const FITAS={
 frank:{rotulo:"FRANK, não apagar",arq:"audio/frank.mp3",dur:108.4,partes:[
  {nome:"Fita Frank parte 1",de:0,ate:CORTE},
  {nome:"Fita Frank parte 2",de:CORTE,ate:null}]},
 lia:{rotulo:"Lia",arq:"audio/lia.mp3",dur:60.5,partes:[{nome:"Fita Lia",de:0,ate:null}]}};

const FIXAS_IDS=Object.keys(FITAS),MAX_AUDIO=3*1024*1024;
let pronto=false; /* só avisa "encontrou" depois de saber quais fitas existem */
function montar(){
 for(const id of Object.keys(FITAS))if(!FIXAS_IDS.includes(id))delete FITAS[id];
 for(const[id,c]of Object.entries(CFG))if(c.custom)FITAS[id]={rotulo:c.rotulo,arq:"db:"+id,dur:c.dur,custom:true,partes:[{nome:c.nome,de:0,ate:null}]};
}
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g," ").trim();
function achar(nome){const k=norm(nome);
 for(const[id,f]of Object.entries(FITAS)){const n=f.partes.findIndex(p=>norm(p.nome)==k);if(n>=0)return{id,n}}
 return null}
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
let C=null; /* ponte com o app (SMFITA.init) */
let CFG={}; /* fitas/{id}: {verso, mofo} — só o mestre grava */
const ficha=id=>C?.plain()?.[id]||null;
const eu=()=>C&&!C.master()?C.me():null;
const DURA_PILHA=300; /* segundos tocando com a pilha cheia */
const FRACA=25,DC_LIMPAR=12;
/* o gravador é um item; a carga das pilhas fica nele e vai junto se for passado adiante */
const grav=d=>(d?.items||[]).find(i=>norm(i.n)=="gravador"&&i.q>0);
const batDe=d=>grav(d)?.bat??100;
const SEM_GRAV="Você não tem um gravador. Sem ele não dá para ouvir.";
/* mofada: o mestre marcou e esta cópia ainda não foi limpa */
const suja=(d,id)=>{const m=CFG[id]?.mofo;return !!m&&(d?.items||[]).some(i=>achar(i.n)?.id==id&&i.limpa!==m)};
const semAcento=i=>norm(i.n);
const adesiva=d=>(d?.items||[]).find(i=>semAcento(i)=="fita adesiva"&&i.q>0);
const pilha=d=>(d?.items||[]).find(i=>i.c!="vazio"&&/^(pilhas?|bateria)$/.test(semAcento(i))&&i.q>0);
const gastar=(d,i)=>{if(--i.q<=0)d.items=d.items.filter(x=>x!==i)};
const limparItens=(d,id)=>{for(const i of d.items)if(achar(i.n)?.id==id)i.limpa=CFG[id].mofo};
/* quais partes a ficha tem */
const tem=(d,id)=>[...new Set((d?.items||[]).map(i=>achar(i.n)).filter(a=>a&&a.id==id).map(a=>a.n))].sort();

let AC=null;const cache=new Map();
function ac(){AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();return AC}
function carregar(arq){
 if(!cache.has(arq)){const url=arq.startsWith("db:")?C.db().doc("audio/"+arq.slice(3)).get().then(r=>{if(!r.exists)throw 0;return r.data().d}):Promise.resolve(arq);
  const p=url.then(u=>fetch(u)).then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer()}).then(b=>ac().decodeAudioData(b));
  cache.set(arq,p);p.catch(()=>cache.delete(arq))}
 return cache.get(arq)}
function estalo(f=900,d=.06){try{const c=ac(),b=c.createBuffer(1,c.sampleRate*d,c.sampleRate),v=b.getChannelData(0);
 for(let i=0;i<v.length;i++)v[i]=(Math.random()*2-1)*(1-i/v.length);
 const s=c.createBufferSource(),l=c.createBiquadFilter(),g=c.createGain();s.buffer=b;l.frequency.value=f;g.gain.value=.4;s.connect(l).connect(g).connect(c.destination);s.start()}catch(_){}}

/* ---------- peças ---------- */
function cassete(rotulo,quebrada){
 const no=el("div","k7-cas"+(quebrada?" quebrada":"")),papel=el("div","k7-papel"),etq=el("div","k7-etq",rotulo),lado=el("b","k7-lado","A");
 papel.append(lado,etq);
 const jan=el("div","k7-janela"),rolo=c=>{const r=el("div","k7-rolo "+c);r.append(el("i"));return r};
 jan.append(rolo("e"),el("span","k7-marcas"),rolo("d"));
 const base=el("div","k7-base");base.append(el("i"),el("i"),el("i"),el("i"));
 no.append(...[1,2,3,4].map(n=>el("u","p"+n)),papel,jan,base);
 return{no,etq,lado};
}
function semGravador(id){
 const o=el("div","k7-tela");o.setAttribute("role","alertdialog");
 const caixa=el("div","k7-nota"),ok=el("button","k7-b","Guardar a fita");ok.type="button";
 const bts=el("div","k7-bts");bts.append(ok);
 caixa.append(el("b","","Falta o gravador"),cassete(FITAS[id].rotulo).no,el("p","",SEM_GRAV),bts);
 o.append(caixa);document.body.appendChild(o);ok.onclick=()=>o.remove();
}

/* ---------- gravador ---------- */
let fechar=null;
function abrir(id,quem,msg){
 const F=FITAS[id],d0=ficha(quem),partes=tem(d0,id);if(!F||!partes.length)return;
 fechar?.();ac();
 const jogador=eu()===quem; /* o mestre só confere: não precisa de gravador, não gasta pilha nem marca como ouvida */
 if(jogador&&!grav(d0)){semGravador(id);return}
 const mofada=suja(d0,id);
 const chave="sm-fita-pos-"+quem+"-"+id+"-"+partes.join("");
 const o=el("div","k7-tela");o.setAttribute("role","dialog");o.setAttribute("aria-label","Gravador de fita");
 const caixa=el("div","k7"+(mofada?" mofada":""));
 /* cabeçalho: marca, luz e carga */
 const topo=el("div","k7-topo"),marca=el("div","k7-marca");marca.append(el("b","","NORDSOM"),el("small","","SR-7 · cassette recorder"));
 const led=el("i","k7-led");topo.append(marca,led);
 /* porta com a fita dentro */
 const porta=el("div","k7-porta"),cas=cassete(F.rotulo,partes.length<F.partes.length);porta.append(cas.no,el("span","k7-vidro"));
 /* contador mecânico e ponteiro */
 const visor=el("div","k7-visor"),cont=el("div","k7-cont"),digs=[0,1,2].map(()=>el("span","","0"));
 const nums=el("div","k7-digs");nums.append(...digs);const tempo=el("div","k7-tempo","carregando…");cont.append(el("small","","CONTADOR"),nums,tempo);
 const vu=el("div","k7-vu");vu.innerHTML='<svg viewBox="0 0 120 66" aria-hidden="true"><path d="M14 52A58 58 0 0 1 106 52" fill="none" stroke="#2a2418" stroke-width="1.5"/><path d="M84 25A58 58 0 0 1 106 52" fill="none" stroke="#a6321f" stroke-width="4"/><path d="M18 40l5 4M33 27l3 6M51 20l1 7M69 20l-1 7M87 27l-3 6M102 40l-5 4" stroke="#2a2418" stroke-width="1.5"/><text x="60" y="46" text-anchor="middle" font-size="11" font-weight="700" fill="#2a2418">VU</text><line class="k7-ag" x1="60" y1="64" x2="60" y2="14" stroke="#1b1912" stroke-width="1.6"/><circle cx="60" cy="64" r="6" fill="#1b1912"/></svg>';
 visor.append(cont,vu);const agulha=vu.querySelector(".k7-ag");
 /* teclas */
 const ico={volta:"M11 6v12L3 12zM21 6v12l-8-6z",toca:"M7 5l12 7-12 7z",pausa:"M6 5h4v14H6zM14 5h4v14h-4z",sai:"M5 15h14v4H5zM12 5l7 8H5z"};
 const tecla=(cls,txt,d)=>{const b=el("button","k7-key "+cls);b.type="button";b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';b.append(el("span","",txt));return b};
 const bIni=tecla("","Voltar",ico.volta),bPlay=tecla("play","Tocar",ico.toca),bPausa=tecla("","Pausa",ico.pausa),bX=tecla("ejeta","Guardar",ico.sai);
 bPlay.disabled=bIni.disabled=bPausa.disabled=true;
 const teclas=el("div","k7-teclas");teclas.append(bIni,bPlay,bPausa,bX);
 const botao=(cls,txt)=>{const b=el("button","k7-b"+cls,txt);b.type="button";return b};
 const linha=(...bs)=>{const l=el("div","k7-bts");l.append(...bs);return l};
 const bVirar=botao("","Virar a fita");
 const pilhaEl=el("div","k7-pilha"),celulas=el("div","k7-cel"),pTxt=el("span"),bPilha=botao("","Trocar pilha");celulas.append(el("i"),el("i"),el("i"),el("i"));pilhaEl.append(celulas,pTxt,bPilha);
 const aviso=el("p","k7-aviso",msg||"");
 caixa.append(topo,porta,linha(bVirar),visor,el("div","k7-falante"),teclas);
 if(jogador)caixa.append(pilhaEl);
 if(partes.length<F.partes.length)caixa.append(el("p","k7-aviso","A fita está arrebentada. Falta um pedaço."));
 if(mofada){
  caixa.append(el("p","k7-aviso","A fita está mofada. Quase só se ouve chiado."));
  if(jogador){
   const bAd=botao("","Limpar com Fita adesiva"),bDado=botao("","Teste de Inteligência");
   bAd.onclick=()=>{if(!adesiva(ficha(quem))){aviso.textContent="Você não tem Fita adesiva na mochila.";return}
    sair();C.modDe()(quem,d=>{const x=adesiva(d);if(!x)return;gastar(d,x);limparItens(d,id);C.note(d,"Limpou a fita "+F.rotulo+" (gastou 1 Fita adesiva)")});
    abrir(id,quem,"Fita limpa.")};
   bDado.onclick=()=>testar(id,quem,sair,aviso);
   caixa.append(linha(bAd,bDado));
  }
 }
 caixa.append(aviso);o.append(caixa);document.body.appendChild(o);

 let buf=null,trechos=[],total=0,pos=0,tocando=false,fontes=[],voz=null,relogio=0,antes=0,vivo=true,verso=false,
  bat=jogador?batDe(d0):100,ultimoSalvo=0,mudou=false,batIni=bat;
 const ritmo=()=>bat>=FRACA?1:.62+.38*bat/FRACA; /* pilha fraca: voz lenta e arrastada */
 const mmss=s=>Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");
 const guardarPos=()=>{try{localStorage.setItem(chave,String(pos))}catch(_){}};
 /* anota na ficha: pilha e até onde ouviu cada parte */
 function anotar(extra){
  if(!jogador||(!mudou&&!extra))return;mudou=false;ultimoSalvo=Date.now();const gasto=batIni-bat;batIni=bat;
  let ini=0;const ouvido=trechos.map(([a,z],i)=>{const h=Math.max(0,Math.min(z-a,pos-ini));ini+=z-a;return[partes[i],Math.round(h)]});
  C.modDe()(quem,d=>{const k=d.k7=JSON.parse(JSON.stringify(d.k7||{}));
   const gr=grav(d);if(gr)gr.bat=Math.max(0,Math.round((batDe(d)-gasto)*10)/10);
   const o=(k.ouv=k.ouv||{})[id]=k.ouv[id]||{};
   for(const[n,h]of ouvido)if(h>0){o[n]=Math.max(o[n]||0,h);if(!mofada)o.limpo=true}
   extra?.(k)});
 }
 let anima=0,medidor=null;
 function ponteiro(){if(!vivo||!tocando)return;let n=0;
  if(medidor){const v=new Uint8Array(medidor.fftSize);medidor.getByteTimeDomainData(v);let q=0;for(const x of v)q+=((x-128)/128)**2;n=Math.sqrt(q/v.length)}
  agulha.style.transform="rotate("+(-48+Math.min(1,n*4.5)*96)+"deg)";anima=requestAnimationFrame(ponteiro)}
 function silenciar(){for(const f of fontes){f.onended=null;try{f.stop()}catch(_){}}fontes=[];voz=null;clearInterval(relogio);cancelAnimationFrame(anima);agulha.style.transform="rotate(-48deg)"}
 function pintar(){const fr=total?pos/total:0;tempo.textContent=mmss(pos)+" / "+mmss(total);
  const n=String(Math.floor(pos*2)%1000).padStart(3,"0");digs.forEach((d,i)=>d.textContent=n[i]);
  cas.no.style.setProperty("--a",(34+22*(1-fr))+"px");cas.no.style.setProperty("--b",(34+22*fr)+"px");
  caixa.classList.toggle("rodando",tocando);caixa.style.setProperty("--giro",(1.8/ritmo())+"s");
  bPlay.classList.toggle("baixa",tocando);bPausa.classList.toggle("baixa",!tocando&&pos>0&&pos<total);bPausa.disabled=!tocando;
  pTxt.textContent="Pilha "+Math.ceil(bat)+"%"+(bat<=0?" · acabou":bat<FRACA?" · fraca":"");
  [...celulas.children].forEach((c,i)=>c.classList.toggle("on",bat>i*25));
  pilhaEl.classList.toggle("fraca",bat<FRACA);bPilha.hidden=bat>60;}
 function pausar(){if(!tocando)return;tocando=false;silenciar();guardarPos();estalo(600);pintar();anotar()}
 function chiado(c){
  const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),v=n.getChannelData(0);for(let i=0;i<v.length;i++)v[i]=(Math.random()*2-1)*(mofada&&Math.random()<.002?5:1);
  const ch=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();ch.buffer=n;ch.loop=true;f.type="highpass";f.frequency.value=mofada?700:2500;g.gain.value=mofada?.2:.018;ch.connect(f).connect(g).connect(c.destination);ch.start();fontes.push(ch)}
 /* toca um trecho por vez, a partir de pos */
 function trecho(saida){
  let ini=0;for(const[de,ate]of trechos){const dur=ate-de;
   if(pos<ini+dur-.02){const s=AC.createBufferSource();s.buffer=buf;s.playbackRate.value=ritmo();s.connect(saida);s.start(0,de+pos-ini,dur-(pos-ini));voz=s;fontes.push(s);
    const fim=ini+dur;s.onended=()=>{if(!tocando||voz!==s)return;pos=fim;
     if(pos<total-.02)trecho(saida);else{pos=total;tocando=false;silenciar();guardarPos();estalo(600);mudou=true;pintar();anotar()}};
    return}
   ini+=dur}
 }
 function tocar(){
  if(!buf||tocando)return;
  if(bat<=0){aviso.textContent="A pilha acabou. Troque para ouvir.";return}
  const c=ac();if(pos>=total-.05)pos=0;aviso.textContent="";
  const h=c.createBiquadFilter(),l=c.createBiquadFilter(),g=c.createGain();h.type="highpass";h.frequency.value=mofada?550:180;l.type="lowpass";l.frequency.value=mofada?1100:5200;g.gain.value=mofada?.4:1;medidor=c.createAnalyser();medidor.fftSize=512;h.connect(l).connect(g).connect(medidor).connect(c.destination);
  tocando=true;estalo();chiado(c);trecho(h);antes=c.currentTime;
  relogio=setInterval(()=>{const t=AC.currentTime,dt=t-antes;antes=t;if(!tocando)return;
   pos=Math.min(total,pos+dt*ritmo());mudou=true;
   if(jogador){bat=Math.max(0,bat-dt*100/DURA_PILHA);voz?.playbackRate.setValueAtTime(ritmo(),t)}
   if(mofada)g.gain.setValueAtTime(Math.random()<.15?.05:.4,t);
   if(jogador&&bat<=0){pausar();aviso.textContent="A pilha acabou. Troque para ouvir.";return}
   pintar();if(Date.now()-ultimoSalvo>15000)anotar()},150);
  ultimoSalvo=Date.now();pintar();ponteiro()}
 bPlay.onclick=tocar;bPausa.onclick=pausar;
 bIni.onclick=()=>{const ia=tocando;pausar();pos=0;cas.no.classList.remove("volta");void cas.no.offsetWidth;cas.no.classList.add("volta");guardarPos();estalo(2500,.25);pintar();if(ia)tocar()};
 bVirar.onclick=()=>{verso=!verso;estalo(1500,.1);const v=(CFG[id]?.verso||"").trim();
  cas.no.classList.remove("vira");void cas.no.offsetWidth;cas.no.classList.add("vira");
  setTimeout(()=>{cas.etq.textContent=verso?v||"Nada escrito no verso.":F.rotulo;cas.no.classList.toggle("verso",verso);cas.lado.textContent=verso?"B":"A"},200);
  bVirar.textContent=verso?"Voltar para a frente":"Virar a fita";
  if(verso&&v&&!ficha(quem)?.k7?.virou?.[id])anotar(k=>{k.virou={...k.virou,[id]:true}})};
 bPilha.onclick=()=>{if(!pilha(ficha(quem))){aviso.textContent="Você não tem Pilhas nem Bateria na mochila.";return}
  pausar();anotar();bat=batIni=100;
  C.modDe()(quem,d=>{const x=pilha(d);if(!x)return;C.note(d,"Usou 1 "+x.n+" no gravador");gastar(d,x);const gr=grav(d);if(gr)gr.bat=100});
  estalo(1800,.1);aviso.textContent="Pilha trocada.";pintar()};
 const oculto=()=>{if(document.hidden)pausar()};document.addEventListener("visibilitychange",oculto);
 function sair(){if(!vivo)return;pausar();vivo=false;clearInterval(vigia);document.removeEventListener("visibilitychange",oculto);o.remove();fechar=null}
 bX.onclick=sair;fechar=sair;
 /* se a fita sair da mochila (ou o jogador sair), o gravador fecha */
 const vigia=setInterval(()=>{if(tem(ficha(quem),id).join("")!=partes.join("")||jogador&&!grav(ficha(quem)))sair()},1500);
 pintar();
 carregar(F.arq).then(b=>{if(!vivo)return;buf=b;
  trechos=partes.map(n=>{const p=F.partes[n];return[Math.min(p.de,b.duration),Math.min(p.ate??b.duration,b.duration)]});
  total=trechos.reduce((s,[a,z])=>s+z-a,0);
  let salvo=0;try{salvo=+localStorage.getItem(chave)||0}catch(_){}
  pos=salvo>0&&salvo<total-.5?salvo:0;bPlay.disabled=bIni.disabled=false;pintar()
 }).catch(()=>{tempo.textContent="Não deu para carregar a fita. Guarde e tente de novo."});
}
/* limpar no dado: d20 + Inteligência, uma tentativa por dia da campanha */
function testar(id,quem,sair,aviso){
 const dia=C.dia();
 if(ficha(quem)?.k7?.tent?.[id]===dia){aviso.textContent="Você já tentou hoje. Tente outro dia ou use Fita adesiva.";return}
 const v=1+Math.floor(Math.random()*20),mod=C.atrOf(quem)[3],r=v+mod,ok=r>=DC_LIMPAR;
 sair();
 C.modDe()(quem,d=>{d.k7={...d.k7,tent:{...d.k7?.tent,[id]:dia}};if(ok)limparItens(d,id);
  C.note(d,(ok?"Limpou":"Não conseguiu limpar")+" a fita "+FITAS[id].rotulo+" (teste "+r+")")});
 C.pushRoll(quem,{who:quem,k:"Inteligência · limpar fita",x:"d20 "+v+(mod?(mod>0?" + ":" - ")+Math.abs(mod):""),r,a:[v],v,s:20,t:Date.now()},C.P[quem],
  ()=>abrir(id,quem,ok?"Fita limpa.":"Não deu. Tente outro dia ou use Fita adesiva."));
}

/* ---------- painel do mestre (aba Fichas, Mesa) ---------- */
const rascunho={};
let arquivo=null,criando=false;
const modeloDe=(nome,desc,ic)=>({id:C.uid(),n:nome,c:"outro",s:.1,fo:0,se:0,so:0,v:0,e:"",ic,desc,ov:false});
const entregar=alvo=>`<div class="chips"><span class="dim">Entregar:</span>${Object.entries(C.P).filter(([k])=>ficha(k)).map(([k,n])=>`<button data-k7="dar" data-id="${alvo}|${k}">${C.E(n)}</button>`).join("")}</div>`;
function painel(){
 const E=C.E,mmss=s=>Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");
 const nova=`<details data-dk="k7-nova" class="m-list"><summary>Nova fita</summary>
  <label class="dim" for="k7-nome">Nome (vai na etiqueta)</label><input id="k7-nome" data-k7t="nome" maxlength="28" placeholder="Ex.: Calham, dia 12" value="${E(rascunho.nome||"")}">
  <label class="dim" for="k7-nv">Verso da etiqueta (opcional)</label><input id="k7-nv" data-k7t="nverso" maxlength="120" value="${E(rascunho.nverso||"")}">
  <button data-k7="arq">${arquivo?"Áudio: "+E(arquivo.name):"Escolher áudio (MP3 ou M4A, até 3 MB)"}</button>
  <button class="p" data-k7="criar"${criando?" disabled":""}>${criando?"Enviando…":"Criar fita"}</button></details>`;
 const fotos=Object.entries(C.P).filter(([k])=>ficha(k)?.items?.some(i=>ehFoto(i.n))).map(([,n])=>n);
 const polaroide=`<details data-dk="k7-pola" class="m-list" style="margin-top:8px"><summary>Polaroide</summary>
  <p class="dim">${fotos.length?"Com: "+E(fotos.join(", ")):"Ninguém tem a foto."}</p>${entregar("polaroide")}
  <label class="dim" for="k7v-polaroide">Verso da foto</label><textarea id="k7v-polaroide" data-k7v="polaroide" rows="2" maxlength="120">${E(rascunho.polaroide??CFG.polaroide?.verso??"")}</textarea>
  <div class="row"><button data-k7="verso" data-id="polaroide">Salvar verso</button><button data-pola="1">Ver a foto</button></div></details>`;
 return `<div class="card"><div class="lab">Fitas</div>${nova}${Object.entries(FITAS).map(([id,F])=>{
  const c=CFG[id]||{};
  const quem=Object.entries(C.P).map(([k,nome])=>{const d=ficha(k);if(!d)return"";const t=tem(d,id),o=d.k7?.ouv?.[id];if(!t.length&&!o)return"";
   const ouviu=F.partes.map((p,n)=>{if(!o?.[n])return"";const len=Math.round((p.ate??F.dur)-p.de),h=Math.min(o[n],len);
    return(F.partes.length>1?"parte "+(n+1)+" ":"")+(h>=len-1?"inteira":"até "+mmss(h)+" de "+mmss(len))}).filter(Boolean).join(", ");
   const info=[t.length?"tem "+(F.partes.length>1?"parte "+t.map(n=>n+1).join(" e "):"a fita"):"não tem mais",
    ouviu?"ouviu "+ouviu+(o.limpo?"":" (só com chiado)"):"ainda não ouviu",
    d.k7?.virou?.[id]?"viu o verso":"",t.length&&suja(d,id)?"mofada":"",grav(d)?"gravador com pilha "+Math.ceil(batDe(d))+"%":"sem gravador"].filter(Boolean).join(" · ");
   return `<p style="margin:4px 0"><b>${E(nome)}:</b> <span class="dim">${E(info)}</span></p>`}).join("");
  return `<details data-dk="k7-${id}" class="m-list" style="margin-top:8px"><summary>${E(F.rotulo)}${c.mofo?" · mofada":""}</summary>
   ${quem||`<p class="dim">Ninguém tem essa fita.</p>`}${entregar(id)}
   <label class="dim" for="k7v-${id}">Verso da etiqueta (frequência, código, lugar)</label>
   <textarea id="k7v-${id}" data-k7v="${id}" rows="2" maxlength="120">${E(rascunho[id]??c.verso??"")}</textarea>
   <div class="row"><button data-k7="verso" data-id="${id}">Salvar verso</button><button data-k7="mofo" data-id="${id}">${c.mofo?"Tirar o mofo":"Deixar mofada"}</button>${F.custom?`<button data-k7="apagar" data-id="${id}">Apagar fita</button>`:""}</div></details>`}).join("")}${polaroide}</div>`;
}
document.addEventListener("input",e=>{const id=e.target?.dataset?.k7v||e.target?.dataset?.k7t;if(id)rascunho[id]=e.target.value});

function escolherAudio(){
 const i=document.createElement("input");i.type="file";i.accept="audio/*,.mp3,.m4a,.wav,.ogg";
 i.onchange=()=>{const f=i.files[0];if(!f)return;if(f.size>MAX_AUDIO){C.say("Arquivo grande demais (máximo 3 MB). Exporte em MP3 ou M4A.");return}arquivo=f;C.draw()};
 i.click()}
const lerURL=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});
async function criar(){
 const rotulo=(rascunho.nome||"").trim().replace(/\s+/g," "),nome="Fita "+rotulo;
 if(!rotulo){C.say("Dê um nome à fita.");return}
 if(!arquivo){C.say("Escolha o arquivo de áudio.");return}
 if(achar(nome)||Object.values(FITAS).some(f=>norm(f.rotulo)==norm(rotulo))){C.say("Já existe uma fita com esse nome.");return}
 criando=true;C.draw();
 try{
  const d=await lerURL(arquivo),dur=(await ac().decodeAudioData(await arquivo.arrayBuffer())).duration;
  const id="c"+C.uid(),cfg={custom:true,rotulo,nome,dur:Math.round(dur*10)/10,verso:(rascunho.nverso||"").trim(),mofo:0};
  await C.db().doc("audio/"+id).set({nome:arquivo.name,d});
  await C.db().doc("fitas/"+id).set(cfg);
  CFG[id]=cfg;montar();
  C.saveG(o=>({...o,modelos:[...(o.modelos||[]),modeloDe(nome,"Fita cassete. Na etiqueta, à mão: "+rotulo+".","k7")]}));
  arquivo=null;delete rascunho.nome;delete rascunho.nverso;criando=false;C.say(nome+" criada. Agora é só entregar.",4000);
 }catch(_){criando=false;C.say("Não deu para criar. Tente exportar o áudio em MP3.")}
 C.draw()}
function dar(alvo,k){
 const nome=alvo=="polaroide"?"Polaroide":FITAS[alvo]?.partes;
 const nomes=alvo=="polaroide"?[nome]:nome.map(p=>p.nome);
 C.modDe()(k,d=>{for(const n of nomes){if(d.items.some(i=>norm(i.n)==norm(n)))continue;
  const m=C.allModels().find(x=>norm(x.n)==norm(n))||modeloDe(n,"","k7");
  C.put(d,{n:m.n,c:m.c,s:m.s,v:m.v||0,fo:0,se:0,...(m.ic?{ic:m.ic}:{}),...(m.desc?{desc:m.desc}:{})},1);C.note(d,"Recebeu "+m.n)}});
 C.say("Entregue para "+C.P[k]+".",2500)}
document.addEventListener("click",async e=>{const b=e.target.closest?.("[data-k7]");if(!b||!C?.master())return;
 const a=b.dataset.k7,id=b.dataset.id;
 if(a=="arq")return escolherAudio();
 if(a=="criar")return criando?null:criar();
 if(a=="dar")return dar(...id.split("|"));
 if(a=="apagar"){if(!C.sure("k7del"+id))return;const nome=FITAS[id]?.partes[0].nome;
  try{await C.db().doc("fitas/"+id).del();await C.db().doc("audio/"+id).del();delete CFG[id];montar();
   C.saveG(o=>({...o,modelos:(o.modelos||[]).filter(m=>norm(m.n)!=norm(nome))}));C.say("Fita apagada.",2500)}catch(_){C.say("Não deu para apagar.")}return}
 const novo={...CFG[id]};
 if(b.dataset.k7=="verso")novo.verso=(rascunho[id]??novo.verso??"").trim();else novo.mofo=novo.mofo?0:Date.now();
 try{await C.db().doc("fitas/"+id).set(novo);CFG[id]=novo;delete rascunho[id];C.say(b.dataset.k7=="verso"?"Verso salvo.":novo.mofo?"Fita marcada como mofada.":"Mofo retirado.",2500)}
 catch(_){C.say("Não deu para salvar. Tente de novo.")}});

function init(ctx){C=ctx;
 C.db().collection("fitas").onSnapshot(s=>{CFG={};s.docs.forEach(x=>CFG[x.id]=x.data());montar();pronto=true;C.draw()},()=>{})}

/* botão "Ouvir" no item: mestre ouve pela ficha aberta, jogador pela própria */
document.addEventListener("click",e=>{const b=e.target.closest?.("[data-fita]");if(!b)return;
 const a=achar(b.dataset.fita);if(a)abrir(a.id,eu()||document.querySelector('#app [data-a="sel"].on')?.dataset.id)});

/* ---------- polaroide ---------- */
const ehFoto=n=>norm(n)=="polaroide";
/* letras à mão, escritas por cima da foto */
const MORTO="M8 88 L18 14 L40 62 L62 10 L70 84 M112 18 C86 14 80 80 106 82 C134 84 140 22 108 19 M152 86 L150 16 C196 6 196 52 154 50 L196 86 M208 20 L268 12 M240 17 L236 88 M310 16 C280 14 276 80 304 80 C334 82 340 20 302 18";
const SANGUE=`<svg class="pl-sangue" viewBox="0 0 368 520" aria-hidden="true"><defs><filter id="pl-r" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence baseFrequency=".07" numOctaves="3" seed="7" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="13" xChannelSelector="R" yChannelSelector="G"/></filter></defs>
<g filter="url(#pl-r)" fill="#6e0705"><path opacity=".88" d="M300 -10H380V120C352 118 356 82 332 86C306 90 318 52 296 42C280 34 292 10 300 -10Z"/><circle cx="286" cy="96" r="9"/><circle cx="318" cy="128" r="5"/><circle cx="262" cy="52" r="4"/><circle cx="342" cy="158" r="12" opacity=".8"/><circle cx="250" cy="104" r="2.500"/>
<path opacity=".8" d="M-10 150C30 140 24 186 52 190C72 196 46 222 20 214C10 250 -8 236 -10 232Z"/><circle cx="66" cy="178" r="4"/><circle cx="44" cy="246" r="6" opacity=".75"/>
<path opacity=".9" d="M336 92h7v96c5 6 3 15-4 15s-8-9-3-15z"/><path opacity=".85" d="M308 70h5v62c4 5 2 11-3 11s-6-6-2-11z"/>
<circle cx="330" cy="430" r="17" opacity=".7"/><circle cx="300" cy="458" r="6"/><circle cx="352" cy="392" r="4"/></g>
<g transform="translate(16 318) rotate(-9 172 50) scale(.98)" fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#pl-r)">
<path d="${MORTO}" stroke="#2a0100" stroke-width="19" opacity=".55"/><path d="${MORTO}" stroke="#a20d08" stroke-width="13"/>
<path d="M18 80v46M150 80v60M236 84v38M304 78v52" stroke="#8d0a06" stroke-width="5"/></g></svg>`;
function foto(quem){
 const o=el("div","k7-tela");o.setAttribute("role","dialog");o.setAttribute("aria-label","Polaroide");
 const mesa=el("div","pl"),card=el("div","pl-card"),img=el("div","pl-img"),pic=el("img"),verso=el("div","pl-verso");
 pic.src="img/polaroide.webp";pic.alt="Foto de um homem com máscara de solda e lança-chamas, com MORTO escrito por cima";
 img.append(pic);img.insertAdjacentHTML("beforeend",SANGUE);
 verso.textContent=(CFG.polaroide?.verso||"").trim()||"Nada escrito no verso.";verso.hidden=true;
 card.append(img,el("span","pl-dedo"),verso);
 const virar=el("button","k7-b","Virar a foto"),x=el("button","k7-b","Guardar");virar.type=x.type="button";
 const bts=el("div","k7-bts");bts.append(virar,x);mesa.append(card,bts);o.append(mesa);document.body.appendChild(o);
 estalo(1800,.15);
 virar.onclick=()=>{card.classList.remove("vira");void card.offsetWidth;card.classList.add("vira");estalo(2200,.1);
  setTimeout(()=>{const v=verso.hidden;verso.hidden=!v;card.classList.toggle("atras",v);virar.textContent=v?"Ver a frente":"Virar a foto"},200)};
 const sair=()=>{clearInterval(vigia);o.remove()};x.onclick=sair;
 const vigia=setInterval(()=>{if(!(ficha(quem)?.items||[]).some(i=>ehFoto(i.n)))sair()},1500);
}
document.addEventListener("click",e=>{const b=e.target.closest?.("[data-pola]");if(b)foto(eu()||document.querySelector('#app [data-a="sel"].on')?.dataset.id)});
function achouFoto(quem){
 const o=el("div","k7-tela k7-achou");o.setAttribute("role","alertdialog");
 const caixa=el("div","k7-nota"),ver=el("button","k7-b play","Olhar a foto"),depois=el("button","k7-b","Guardar");ver.type=depois.type="button";
 const bts=el("div","k7-bts");bts.append(depois,ver);
 caixa.append(el("b","","Você encontrou uma polaroide"),el("p","","Está suja de sangue seco."),bts);o.append(caixa);document.body.appendChild(o);
 navigator.vibrate?.([120,80,300]);estalo(500,.3);
 depois.onclick=()=>o.remove();ver.onclick=()=>{o.remove();foto(quem)};
}

/* ---------- "Você encontrou uma fita" ---------- */
function encontrou(nome,a,quem){
 const o=el("div","k7-tela k7-achou");o.setAttribute("role","alertdialog");
 const caixa=el("div","k7-nota"),ouvir=el("button","k7-b play","Colocar no gravador"),depois=el("button","k7-b","Ouvir depois");
 const bts=el("div","k7-bts");bts.append(depois,ouvir);
 caixa.append(el("b","","Você encontrou uma fita"),cassete(FITAS[a.id].rotulo).no,el("p","",nome),bts);
 if(!grav(ficha(quem))){ouvir.remove();depois.textContent="Guardar a fita";caixa.insertBefore(el("p","k7-aviso",SEM_GRAV),bts)}
 o.append(caixa);document.body.appendChild(o);
 navigator.vibrate?.([200,100,200,100,400]);[0,180,360].forEach((t,i)=>setTimeout(()=>estalo(700+i*500,.12),t));
 depois.onclick=()=>o.remove();ouvir.onclick=()=>{o.remove();abrir(a.id,quem)};
}
setInterval(()=>{
 const quem=eu(),d=quem&&ficha(quem);
 if(!pronto||!d||document.hidden||document.querySelector(".k7-tela,.tx-tela,.med-ov,#splash"))return;
 const k="sm-fitas-"+quem,agora=[...new Set((d.items||[]).map(i=>(achar(i.n)||ehFoto(i.n))&&i.n).filter(Boolean))];
 let vistas=[];try{vistas=JSON.parse(localStorage.getItem(k)||"[]")}catch(_){}
 const nova=agora.find(n=>!vistas.includes(n));
 /* uma de cada vez: a próxima aparece quando esta for fechada */
 try{localStorage.setItem(k,JSON.stringify(nova?[...vistas.filter(n=>agora.includes(n)),nova]:agora))}catch(_){}
 if(nova){if(ehFoto(nova))achouFoto(quem);else encontrou(nova,achar(nova),quem)}
},1500);
window.SMFITA={achar,init,painel};
})();
