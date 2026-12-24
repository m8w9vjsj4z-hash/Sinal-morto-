/* Sinal Morto (v59) — Enfermaria (SMMED): ferimentos e mini-jogos de tratamento.
   Todos os jogos usam UM toque / um clique, num palco 400×400, com as mesmas medidas no celular e no PC.
   Nos jogos de arrastar o movimento é relativo (como um touchpad): o dedo não tampa o alvo. */
var SMMED=(()=>{
let C=null,G=null,form={who:"",tipo:"sangramento",grav:"1",local:""},marcado="";

/* ---------- corpo e piora ---------- */
const LOCAIS={cabeca:["Cabeça",100,36],peito:["Peito",100,98],barriga:["Barriga",100,146],braco:["Braço",48,138],perna:["Perna",80,236]};
const LOCAL_PADRAO={fratura:"perna",ombro:"braco",parada:"peito",disparado:"peito",sufoco:"peito",frio:"barriga",veneno:"braco",parasita:"barriga",mordida:"braco",corte:"braco",queimadura:"braco",torniquete:"perna",estilhaco:"peito",tiro:"barriga",sangramento:"perna"};
const localDe=f=>LOCAIS[f.local]?f.local:LOCAL_PADRAO[f.tipo]||"peito";
const pioraMin=()=>+(C.grp().piora??10);
/* sobe um nível a cada X minutos sem tratamento; nunca passa de crítico */
const gravDe=f=>{const m=pioraMin();return m?Math.min(3,+f.grav+Math.max(0,Math.floor((Date.now()-f.at)/(m*60000)))):+f.grav};
let visto="";
setInterval(()=>{if(!C||G)return;const k=feridas().map(f=>f.id+gravDe(f)).join();if(k!=visto&&document.querySelector(".med")){visto=k;C.draw()}},15000);
const RX=(()=>{
const P=(d,c="o")=>`<path class="${c}" d="${d}"/>`,lados=h=>h+`<g transform="matrix(-1 0 0 1 200 0)">${h}</g>`;
/* osso longo: diáfise fina e epífises largas */
const osso=(x1,y1,x2,y2,a,b)=>{const L=Math.hypot(x2-x1,y2-y1),g=Math.atan2(y2-y1,x2-x1)*180/Math.PI-90;return `<g transform="translate(${x1} ${y1}) rotate(${g})">${P(`M${-a} 0C${-a} ${-a} ${a} ${-a} ${a} 0C${a} 7 ${b*.45} 10 ${b*.45} ${L*.5}S${b} ${L-8} ${b} ${L}Q0 ${L+4} ${-b} ${L}C${-b} ${L-8} ${-b*.45} ${L*.7} ${-b*.45} ${L*.5}S${-a} 7 ${-a} 0Z`)}${P(`M0 8V${L-8}`,"m")}</g>`};
let col="",cos="";
for(let i=0;i<19;i++){const y=60+i*6.1,w=3.5+i*.22;col+=`<rect class="o" x="${100-w}" y="${y}" width="${w*2}" height="4.6" rx="1.6"/>`+P(`M${100-w-3} ${y+2}h3M${100+w} ${y+2}h3`,"f")}
for(let i=0;i<10;i++){const y=74+i*6.4,w=i<7?19+i*2.6:35-(i-6)*3;cos+=P(`M95 ${y}C${100-w*.6} ${y-7} ${100-w} ${y-1} ${100-w} ${y+8}S${100-w*.55} ${y+17} ${i<7?96:100-w*.55} ${y+14}`,"c")}
const mao=[0,1,2,3,4].map(i=>P(`M${51+i*2.6} 188L${43+i*4.4} ${i?201:196}l${-1+i*.3} ${i?7:5}l${-.6+i*.2} 5`,"f")).join("");
const pe=[0,1,2,3,4].map(i=>P(`M${80+i*2} 301L${70+i*5} ${313-i}l-1 4`,"f")).join("");
return `<g class="rx-carne"><ellipse cx="100" cy="34" rx="23" ry="28"/><path d="M89 57h22l3 10 28 9q11 5 13 20l8 46 5 50-4 22-10-2-1-20-11-48-11-26-4 40 9 34-3 60-4 52 5 18-20 2-5-60-5-44-5 44-5 60-20-2 5-18-4-52-3-60 9-34-4-40-11 26-11 48-1 20-10 2-4-22 5-50 8-46q2-15 13-20l28-9Z"/></g>
<g class="rx-osso">
${P("M100 8C86 8 80 19 81 31q0 8 5 11l2 8q5 4 12 4t12-4l2-8q5-3 5-11C120 19 114 8 100 8Z")}
${P("M86 33q5-5 11 0-1 8-6 8t-5-8ZM103 33q6-5 11 0 0 8-5 8t-6-8ZM100 39l-3 7h6Z","v")}
${P("M90 49h20M93 46v7M97 46v8M100 46v8M103 46v8M107 46v7M84 40q2 18 16 19 14-1 16-19","f")}
${col}${cos}
${P("M97 72h6l-1 36-2 8-2-8Z")}
${lados(P("M98 70Q86 66 68 76","k")+P("M72 80l15 5-9 24Z","e"))}
${P("M100 172C92 162 76 159 70 167q-2 14 10 22l5 10q8 5 13-2l2-7 2 7q5 7 13 2l5-10q12-8 10-22c-6-8-22-5-30 5Z")}
${P("M94 176l6 14 6-14ZM83 190a5 4 0 1 0 1 0ZM116 190a5 4 0 1 0 1 0Z","v")}
${lados(osso(68,80,54,134,6,5)+osso(52,139,49,186,3,3)+osso(57,139,56,186,2.5,3.5)+mao+osso(81,187,86,246,7,7)+`<circle class="o" cx="86" cy="249" r="4"/>`+osso(85,254,83,300,7,4)+osso(77,258,77,298,2,2.5)+pe)}
</g>`})();
function corpo(who,F){
 const n={};
 return `<figure class="med-corpo"><figcaption>${C.E(C.P[who])}</figcaption><svg viewBox="0 0 200 320">
  ${RX}
  ${F.map(f=>{const[,x,y]=LOCAIS[localDe(f)];return `<circle class="rx-dor" cx="${x}" cy="${y}" r="${18+gravDe(f)*7}"/>`}).join("")}
  ${F.map(f=>{const l=localDe(f),k=n[l]=(n[l]||0)+1,[,x,y]=LOCAIS[l],g=gravDe(f);return `<g class="med-ponto g${g}${f.id==marcado?" on":""}" data-med="sel" data-id="${C.E(f.id)}" transform="translate(${x+(k-1)*24},${y})" role="button" tabindex="0" aria-label="${f.visto||C.master()?TIPOS[f.tipo].l:"Ferimento"}, ${LOCAIS[l][0]}"><circle r="14"/><g transform="translate(-9,-9) scale(.75)"><path d="${f.visto||C.master()?ICO[f.tipo]:"M9 8a3 3 0 116 1c-1 2-3 2-3 5M12 19v.5"}"/></g></g>`}).join("")}
 ${cics(C.grp()).filter(h=>h.who==who).map((h,i)=>{const[,x,y]=LOCAIS[h.local]||LOCAIS.peito;return `<g data-med="cic" data-id="${C.E(h.id||"")}" role="button" aria-label="Cicatriz" transform="translate(${x-14+(i%4)*7} ${y+14+(i/4|0)%3*7})"><circle r="8" fill="transparent"/><path class="cicatriz" d="M-5 3l10-7m-8 1l4 7m0-10l4 7"/></g>`}).join("")}
 </svg></figure>`;
}

/* ---------- ícones desenhados (sem emoji) ---------- */
const ICO={
 disparado:"M13 2L5 14h6l-1 8 9-13h-6z",
 frio:"M12 2v20M3 7l18 10M21 7L3 17M9 3l3 3 3-3M9 21l3-3 3 3",
 parasita:"M5 18c0-5 6-2 6-7s8-1 8-6M17 4h3v3",
 sangramento:"M12 3C9 8 6 11 6 15a6 6 0 0012 0c0-4-3-7-6-12zM9 15a3 3 0 003 3",
 tiro:"M9 21v-10c0-4 3-8 3-8s3 4 3 8v10zM9 17h6",
 corte:"M4 20L20 4M7 13l4 4M10 10l4 4M13 7l4 4",
 fratura:"M5 3a2.5 2.5 0 00-1 5l7 5-1 3 4 3a2.5 2.5 0 105-2.5 2.5 2.5 0 00-2-3.5l-7-4 1-3-3-1a2.5 2.5 0 00-3-2z",
 queimadura:"M12 3c1 5 6 6 6 12a6 6 0 01-12 0c0-3 2-4 3-6 0 2 1 3 2 3 1-3 0-6 1-9z",
 mordida:"M4 7q8-5 16 0l-3 1-2 4-2-4h-2l-2 4-2-4zM4 17q8 5 16 0l-4-1-2-3-2 3-2-3-2 3z",
 parada:"M12 20S3 14 3 8.500A4.500 4.500 0 0112 6a4.500 4.500 0 019 2.500C21 14 12 20 12 20zM5 12h4l2-3 2 6 2-3h4",
 torniquete:"M5 8h14v8H5zM12 2v20M9 4l6-2",
 veneno:"M14 4l6 6M17 7L7 17l-3 3M9 11l4 4M12 8l4 4",
 estilhaco:"M4 14l5-10 3 8zM13 21l2-8 6 3z",
 sufoco:"M12 3v8M12 11c-2 0-3-2-5-2s-4 6-3 11c3 1 8 0 8-4zM12 11c2 0 3-2 5-2s4 6 3 11c-3 1-8 0-8-4",
 ombro:"M4 21V10a6 6 0 0112 0M16 10l4 11M13 9a3 3 0 106 0 3 3 0 10-6 0"
};
const ico=(k,n=28)=>`<svg class="med-svg" width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>`;
/* dado de cada item: o desempenho decide o valor, ninguém rola */
const DADO={"Bandagem":4,"Atadura":4,"Antisséptico":4,"Antibiótico":4,"Adrenalina":6,"Kit médico":10};

/* ---------- ferimentos ---------- */
const TIPOS={
 sangramento:{l:"Sangramento",cond:"sangrando",itens:["Bandagem","Kit médico"],como:"Segure para apertar e solte para aliviar. Mantenha o ponteiro na faixa verde."},
 tiro:{l:"Ferida de tiro",cond:"sangrando",itens:["Kit médico","Bandagem"],como:"Leve a pinça até a bala e volte devagar. A mão treme e encostar na borda derruba a bala."},
 corte:{l:"Corte fundo",cond:"sangrando",itens:["Kit médico","Antisséptico","Bandagem"],como:"Toque quando o anel fechar em cima do ponto."},
 fratura:{l:"Fratura",cond:"fraturado",itens:["Bandagem","Kit médico"],como:"Arraste o osso solto até encaixar. Depois toque quando ele ficar reto."},
 queimadura:{l:"Queimadura",cond:"",itens:["Antisséptico","Kit médico"],como:"Arraste o algodão sobre a sujeira sem parar em cima da carne viva."},
 mordida:{l:"Mordida suja",cond:"",itens:["Antisséptico","Antibiótico"],como:"Toque nos focos de infecção antes que cresçam demais."},
 parada:{l:"Parada cardíaca",cond:"",itens:["Adrenalina","Kit médico"],como:"Faça a massagem: toque no ritmo do anel."},
 torniquete:{l:"Artéria aberta",cond:"sangrando",itens:["Bandagem","Kit médico"],como:"Toque para girar a haste quando o ponteiro passar pelo verde."},
 veneno:{l:"Envenenamento",cond:"envenenado",itens:["Antibiótico","Adrenalina","Kit médico"],como:"Toque para aplicar quando a agulha estiver sobre a veia."},
 estilhaco:{l:"Estilhaços",cond:"sangrando",itens:["Kit médico","Antisséptico","Bandagem"],como:"Arraste cada lasca para fora, na mesma direção em que ela entrou."},
 sufoco:{l:"Sem respirar",cond:"",itens:["Adrenalina","Kit médico"],como:"Segure para soprar e solte com o pulmão na faixa marcada."},
 ombro:{l:"Ombro deslocado",cond:"fraturado",itens:["Bandagem","Kit médico"],como:"Puxe para baixo devagar e solte quando o osso chegar na marca."},
 disparado:{l:"Coração disparado",cond:"",itens:["Adrenalina","Kit médico"],como:"Dê o choque quando o pico alto passar pela linha."},
 frio:{l:"Hipotermia",cond:"",itens:["Kit médico","Bandagem"],como:"Esfregue de um lado pro outro. Rápido demais machuca a pele."},
 parasita:{l:"Parasita na pele",cond:"",itens:["Antibiótico","Antisséptico","Kit médico"],como:"Arraste a pinça e acompanhe o bicho até arrancar."}
};
const GRAV={1:"Leve",2:"Sério",3:"Crítico"};

/* Léo é o médico do grupo: +2 em cima da perícia Medicina */
const perito=id=>(C.plain()[id]?.per?.medicina||0)+(id=="leo"?2:0);
const ehMedico=id=>id=="leo";

const feridas=()=>C.grp().feridas||[];
const efeitos=()=>C.grp().efeitos||[];
const itensDe=(d,tipo)=>(d?.items||[]).filter(i=>i.q>0&&(TIPOS[tipo].itens.includes(i.n)||(i.n=="Atadura"&&TIPOS[tipo].itens.includes("Bandagem"))));

/* ---------- sequela e aviso de piora ---------- */
const SEQ={perna:"Mancando",braco:"Mão tremendo",cabeca:"Tontura",peito:"Falta de ar",barriga:"Dor na barriga"};
const seqDe=id=>C.plain()[id]?.sequela||[];
function sequela(){const me=C.me(),l=C.master()?[]:seqDe(me);return l.length?`<div class="card med-seq"><b>Sequela: ${l.map(x=>SEQ[x]).join(", ")}</b><span class="dim">Seus minijogos ficam mais difíceis até o mestre tirar.</span></div>`:""}
const avisados=new Set();
setInterval(()=>{
 if(!C||G||C.master()||!pioraMin()||document.querySelector(".med-aviso"))return;
 const me=C.me(),ms=pioraMin()*60000;
 const f=feridas().find(f=>{const r=(3-f.grav)*ms-(Date.now()-f.at);return f.who==me&&!avisados.has(f.id)&&r>0&&r<=60000});
 if(!f)return;avisados.add(f.id);
 const el=document.createElement("button");el.className="med-aviso";el.innerHTML=`${ico("parada",64)}<b>Está piorando</b><span>Seu ferimento vai ficar crítico em menos de 1 minuto. Toque para fechar.</span>`;
 document.body.appendChild(el);let n=0;
 const bate=()=>{if(!el.isConnected)return;if(n++>=15)return el.remove();tumtum();navigator.vibrate?.(120);setTimeout(bate,750)};
 el.onclick=()=>{ac?.resume();el.remove()};bate();
},3000);

const buraco_=g=>`<svg class="med-foto" viewBox="0 0 200 70" aria-hidden="true"><rect width="200" height="70" rx="8" fill="#a87661"/><circle cx="100" cy="35" r="${15+g*4}" fill="#7a3040" opacity=".55"/><circle cx="100" cy="35" r="${7+g}" fill="#2a0405" stroke="#8f2a25" stroke-width="4"/><path d="M101 42q3 ${8+g*3} 0 ${12+g*4}" stroke="#6d0c0e" stroke-width="${2+g}" stroke-linecap="round" fill="none"/></svg>`;
const ferida_=g=>`<svg class="med-foto" viewBox="0 0 200 70" aria-hidden="true"><rect width="200" height="70" rx="8" fill="#a87661"/>${g>1?'<ellipse cx="100" cy="35" rx="85" ry="30" fill="#5b2a66" opacity=".5"/>':""}${g>2?'<ellipse cx="100" cy="35" rx="62" ry="24" fill="#8a9a2c" opacity=".7"/><path d="M50 30L22 14M70 50L48 66M140 24l34-16M150 44l36 12" stroke="#35204a" stroke-width="2" fill="none"/>':""}<path d="M45 37Q100 ${37-g*9} 155 33Q100 ${37+g*9} 45 37z" fill="#6d0c0e" stroke="#c4574a" stroke-width="3"/>${g>2?'<circle cx="86" cy="35" r="5" fill="#d8d35a"/><circle cx="118" cy="37" r="4" fill="#d8d35a"/>':""}</svg>`;

/* ---------- tela da aba ---------- */
const minhas=()=>{const me=C.me();return C.master()?feridas():feridas().filter(f=>me&&(ehMedico(me)||f.who==me))};
function view(){
 const E=C.E,P=C.P,m=C.master(),me=C.me(),d=me&&C.plain()[me],F=minhas();
 const nivel=me?perito(me):0;
 const vivos=F.filter(f=>TIPOS[f.tipo]);
 if(!vivos.some(f=>f.id==marcado))marcado=vivos[0]?.id||"";
 const mapa=[...new Set(vivos.map(f=>f.who))].map(w=>corpo(w,vivos.filter(f=>f.who==w))).join("");
 const cards=vivos.filter(f=>f.id==marcado).map(f=>{
  const T=TIPOS[f.tipo],gv=gravDe(f);
  const its=d?itensDe(d,f.tipo):[];
  if(!m&&!f.visto){const k=Object.keys(TIPOS),i=k.indexOf(f.tipo),op=[f.tipo,k[(i+4)%15],k[(i+9)%15]].sort();
   return `<div class="card med-f g${gv}"><b>${E(P[f.who])} · Examinar</b><p>${SINT[f.tipo]}.${nivel>1?" A dor se concentra: "+LOCAIS[localDe(f)][0].toLowerCase()+".":""}</p><div class="med-itens">${op.map(o=>`<button data-med="diag" data-id="${E(f.id)}" data-item="${o}">${TIPOS[o].l}</button>`).join("")}</div></div>`}
  return `<div class="card med-f g${gv}"><div class="row"><span class="med-ic">${ico(f.tipo,34)}</span><div class="g"><b>${E(P[f.who])}</b> · ${T.l} (${LOCAIS[localDe(f)][0].toLowerCase()})${gv>f.grav?" <em>piorou</em>":""}<br><span class="dim" style="font-size:12px">${f.who==me?"É você. Tratar a si mesmo é mais difícil.":T.como}</span></div><span class="tag${gv>1?" red":""}">${GRAV[gv]}</span></div>
   <img class="med-foto med-zoom" data-med="close" data-id="${E(f.id)}" alt="Ver a ferida de perto" src="${close_(f,gv)}">
   ${m?`<div class="row" style="margin-top:8px"><button class="g mini-b" data-med="del" data-id="${E(f.id)}">Remover</button></div>`
   :`<div class="med-itens">${its.map(i=>`<button class="p" data-med="go" data-id="${E(f.id)}" data-item="${E(i.id)}">Usar ${E(i.n)}<small>cura de 1 a ${DADO[i.n]} PV</small></button>`).join("")||`<span class="dim">Precisa na mochila: ${T.itens.join(" ou ")}.</span>`}<button data-med="estab" data-id="${E(f.id)}">Estabilizar<small>sem item, pausa a piora 10 min</small></button></div>`}</div>`;
 }).join("");
 const pend=efeitos().filter(e=>m&&C.plain()[e.who]&&!(C.plain()[e.who].tratos||[]).includes(e.id));
 return `<div class="med">
  <div class="card med-head"><div class="lab">Enfermaria</div>
   ${m?`<p class="dim" style="margin:4px 0 0">Crie o ferimento e o grupo trata. Cada erro tira PV, mas nunca mata: a morte é decisão sua.</p>`
      :`<p class="dim" style="margin:4px 0 0">Sua mão: <b class="med-pips">${[1,2,3,4].map(i=>`<i class="${i<=nivel?"on":""}"></i>`).join("")}</b>${!ehMedico(me)?" · Chances por atendimento: "+(1+Math.max(0,Math.min(2,+d?.per?.medicina||0))):" · Chances: 4"}${ehMedico(me)?" · Médico: alvos maiores, dicas, +2 PV na cura e “Mão firme” (câmera lenta, 1× por atendimento).":""}</p>`}</div>
  ${mapa?`<div class="card"><p class="dim" style="margin:0 0 6px">Toque no ferimento para ver e tratar.</p><div class="med-mapa">${mapa}</div></div>`:""}
  ${cards||`<div class="card"><p class="dim" style="margin:0">Ninguém ferido agora.</p></div>`}
  ${(C.grp().prontuario||[]).length?`<details class="card"><summary class="lab">Prontuário</summary>${C.grp().prontuario.slice().reverse().map(h=>`<p>${E(P[h.who])}: ${TIPOS[h.tipo].l}, por ${E(P[h.por])} (${h.nota}%)</p>`).join("")}</details>`:""}
  ${pend.length?`<div class="card"><div class="lab">Aguardando o jogador abrir o site</div>${pend.map(e=>`<div class="cod"><span class="g">${E(P[e.who])}: ${E(e.txt)}</span><button class="mini-b" data-med="apply" data-id="${E(e.id)}">Aplicar agora</button></div>`).join("")}</div>`:""}
  ${m?`<div class="card"><div class="lab">Novo ferimento</div>
   <div class="vg-grid">
    <label>Quem<select data-medf="who">${Object.entries(P).map(([k,v])=>`<option value="${k}" ${form.who==k?"selected":""}>${E(v)}</option>`).join("")}</select></label>
    <label>Gravidade<select data-medf="grav">${Object.entries(GRAV).map(([k,v])=>`<option value="${k}" ${form.grav==k?"selected":""}>${v}</option>`).join("")}</select></label>
    <label>Onde<select data-medf="local"><option value="">Automático</option>${Object.entries(LOCAIS).map(([k,v])=>`<option value="${k}" ${form.local==k?"selected":""}>${v[0]}</option>`).join("")}</select></label>
    <label>Piora sozinho<select data-medf="piora">${[0,5,10,20,60].map(v=>`<option value="${v}" ${pioraMin()==v?"selected":""}>${v?"a cada "+v+" min":"desligado"}</option>`).join("")}</select></label>
   </div>
   <div class="chips med-tipos">${Object.entries(TIPOS).map(([k,t])=>`<button data-med="tipo" data-id="${k}" class="${form.tipo==k?"on":""}">${ico(k,18)} ${t.l}</button>`).join("")}</div>
   <button class="p" data-med="add" style="width:100%">Ferir</button></div>`:""}
  ${m?`<div class="card"><div class="lab">Treino (só o mestre)</div><label>Testar como<select data-medf="como">${[["0","Sem perícia"],["1","1 ponto"],["2","2 pontos ou mais"],["leo","Léo"]].map(([v,l])=>`<option value="${v}" ${(form.como||"0")==v?"selected":""}>${l}</option>`).join("")}</select></label>
   <div class="med-grid">${Object.entries(TIPOS).map(([k,t])=>`<button data-med="treino" data-id="${k}">${ico(k)}${t.l}</button>`).join("")}</div></div>
   ${Object.keys(P).filter(k=>seqDe(k).length).map(k=>`<div class="card"><div class="row"><span class="g">${E(P[k])}: ${seqDe(k).map(x=>SEQ[x]).join(", ")}</span><button class="mini-b" data-med="curaseq" data-id="${E(k)}">Tirar sequela</button></div></div>`).join("")}`:""}
 </div>`;
}

/* ---------- efeitos na ficha (só quem abre a própria ficha consegue gravar nela) ---------- */
function aplicar(e){
 const max=C.maxOf(C.plain()[e.who],e.who,"pvMax");
 C.modDe(e.who,d=>{
  d.tratos=[...(d.tratos||[]),e.id].slice(-60);
  const pv=d.pv??max;
  /* dano de tratamento nunca derruba de vez */
  const extra=e.pv>0&&SMARV.fx("enfermaria")?1+Math.floor(Math.random()*SMARV.val("enfermaria","x1")):0;
  d.pv=e.pv>=0?Math.min(max,pv+e.pv+extra):Math.max(Math.min(pv,1),pv+e.pv);
  const cs=Array.isArray(d.cond)?d.cond:[];
  if(e.add&&!cs.includes(e.add))d.cond=[...cs,e.add];
  if(e.rem)d.cond=(d.cond||cs).filter(x=>x!=e.rem);
  if(e.seq)d.sequela=[...new Set([...(d.sequela||[]),e.seq])];
  C.note(d,`${e.txt}${extra?` · Enfermaria +${extra}`:""} (PV ${pv} → ${d.pv})`);
 });
}
function sync(){
 if(!C)return;
 const me=C.me();if(!me||C.master())return;
 for(const e of efeitos()){
  const d=C.plain()[me];
  if(d&&e.who==me&&!(d.tratos||[]).includes(e.id))aplicar(e);
 }
}
const efeito=(who,pv,txt,add,rem)=>({id:C.uid(),who,pv,txt,add:add||"",rem:rem||"",at:Date.now()});

/* cada erro tira PV na hora (o valor da gravidade) */
function machuca(f){
 const ef=efeito(f.who,-f.grav,`Erro no tratamento: ${TIPOS[f.tipo].l}`);
 G.perdido=(G.perdido||0)+Number(f.grav);
 C.txG(o=>({...o,efeitos:[...(o.efeitos||[]),ef].slice(-40)})).then(ok=>{if(ok)sync()});
}

/* ---------- motor dos jogos ---------- */
const rnd=(a,b)=>a+Math.random()*(b-a);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
let ac=null,abafa=null;
const saida=()=>{if(!abafa){abafa=ac.createBiquadFilter();abafa.type="lowpass";abafa.connect(ac.destination)}abafa.frequency.value=G?.err?Math.max(350,2600/(G.err*G.err)):20000;return abafa};
function beep(f,dur=.06,vol=.05){try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=vol;o.connect(g).connect(saida());o.start();o.stop(ac.currentTime+dur)}catch(_){}}
function som(tipo,f0,f1,dur,vol){try{
 ac=ac||new AudioContext();const t=ac.currentTime,g=ac.createGain(),lp=ac.createBiquadFilter();let o;
 if(tipo=="ar"){o=ac.createBufferSource();const b=ac.createBuffer(1,ac.sampleRate*dur,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;o.buffer=b;lp.type="bandpass"}
 else{o=ac.createOscillator();o.type=tipo;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);lp.type="lowpass"}
 lp.frequency.value=tipo=="ar"?f0:f1*4;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+(tipo=="ar"?dur*.4:.02));g.gain.exponentialRampToValueAtTime(.001,t+dur);
 o.connect(lp).connect(g).connect(saida());o.start(t);o.stop(t+dur)}catch(_){}}
const ferramenta=k=>{
 if(k=="pinca"||k=="bisturi"){som("triangle",3200,1800,.07,.12);som("ar",5000,0,.09,.1)}
 else if(k=="gaze"||k=="algodao"){som("ar",420,0,.28,.28)}
 else if(k=="agulha"){som("sine",900,260,.11,.14);som("ar",2600,0,.18,.08)}
 else if(k=="seringa"){som("ar",1800,0,.35,.14);som("sine",240,420,.3,.07)}
 else if(k=="ambu"){som("ar",900,0,.6,.25)}
 else if(k=="pa"){som("sawtooth",900,90,.25,.2);som("ar",3000,0,.3,.25)}
 else if(k=="haste"||k=="tala"){som("square",180,90,.09,.12);som("ar",1200,0,.12,.14)}
 else som("sine",110,55,.14,.25)};
const ambiente=()=>{som("sawtooth",48,47,2.2,.025);som("ar",180,0,2.4,.05)};
const tumtum=()=>{som("sine",75,40,.12,.35);setTimeout(()=>som("sine",60,35,.1,.22),140)};
const gemido=()=>{const f=rnd(150,210);som("sawtooth",f,f*.55,.55,.22);som("ar",700,0,.4,.12)};
function erro(msg){
 if(!G||G.over||G.inv>0)return;
 G.err++;G.inv=.6;G.flash=.35;G.shake=.3;for(let i=0;i<4;i++)G.splat.push({x:rnd(30,370),y:rnd(30,370),r:rnd(20,34),a:1});G.msg=msg;G.msgT=1.2;if(G.ferida)G.msg+=` -${G.ferida.grav} PV`;gemido();if(G.ferida){machuca(G.ferida)}navigator.vibrate?.(60);
 if(G.err>=G.maxErr)fim(false,"Mão errada demais.");
}
function acerto(f=880){beep(f,.07)}

/* mão sem luva: desenhada uma vez por nível de sujeira e guardada como imagem */
const maos={};
/* pele de cada personagem, tirada do retrato: vermelho, verde, azul e grossura da mão */
const PELE={akira:[218,171,148,.93],ash:[170,108,74,.96],leo:[122,78,56,1],parke:[231,196,178,.95],paulo:[202,146,116,1.14]};
const tom=id=>PELE[id]||[190,138,112,1];
const mistura=(id,c)=>"#"+tom(id).slice(0,3).map((v,i)=>Math.round(v*.78+parseInt(c.slice(1+i*2,3+i*2),16)*.22).toString(16).padStart(2,"0")).join("");
const SEM_MARCA=["parada","sufoco","disparado","frio","ombro","veneno"];
const cics=o=>o.cicatrizes||(o.prontuario||[]).filter(h=>!SEM_MARCA.includes(h.tipo)).map((h,i)=>({...h,id:"p"+i}));
/* a ferida fechada: com pontos no primeiro dia, depois só a cicatriz */
function marca(x,h){const novo=Date.now()-(h.at||0)<864e5,furo=["tiro","estilhaco","parasita"].includes(h.tipo),arco=h.tipo=="mordida";
 x.lineCap="round";const traco=(p,w,cor)=>{x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.lineWidth=w;x.strokeStyle=cor;x.stroke()};
 const L_=arco?[-1,1].map(d=>Array.from({length:9},(_,k)=>[200+Math.sin((k-4)*.24)*105,200+d*Math.cos((k-4)*.24)*75])):furo?[[[180,190],[196,204],[210,196],[222,212]]]:[Array.from({length:12},(_,k)=>[100+k*18,265-k*12+Math.sin(k*1.7)*6])];
 for(const p of L_){traco(p,novo?20:13,novo?"rgba(150,30,35,.55)":"rgba(120,60,60,.3)");traco(p,novo?7:6,novo?"#5a0b10":"rgba(235,195,185,.85)");
  if(novo)p.forEach(([a,b],k)=>{if(k%2==0){traco([[a-9,b-13],[a+9,b+13]],3,"#141414");x.fillStyle="#141414";x.fillRect(a+7,b+11,6,6)}})}
}
function ruido(x,y){const h=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5;return n-Math.floor(n)},i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
/* mão em relevo: cada osso vira um volume, depois a luz é calculada ponto a ponto */
function spriteMao(sujo,semFerr,quem){
 const key=sujo+"-"+semFerr+"-"+quem,T=tom(quem);if(maos[key])return maos[key];
 const W=500,H=580,S=[],U=[],N=[];
 const dedo=(p,r,z,unha)=>{const g=N.length;N.push(0);r=r.map(v=>v*1.16*T[3]);for(let i=0;i<p.length-1;i++){const m=[(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2],rm=(r[i]+r[i+1])/4*.9;S.push([p[i],m,r[i]/2*1.04,rm,z,g],[m,p[i+1],rm,r[i+1]/2,z,g]);if(i)U.push([p[i],p[i+1],r[i]/2])}
  if(unha){const e=p[p.length-1],q=p[p.length-2],l=Math.hypot(e[0]-q[0],e[1]-q[1]),d=[(e[0]-q[0])/l,(e[1]-q[1])/l],w=r[r.length-1];U.push({e:[e[0]-d[0]*w*.15,e[1]-d[1]*w*.15],d,w})}};
 const carne=(a,b,ra,rb,z)=>S.push([a,b,ra,rb,z,-1]);
 if(semFerr){
  carne([80,100],[170,210],40,52,0);carne([120,80],[190,200],30,44,0);carne([170,215],[430,520],50,74,-4);
  [[[74,42],[36,8],[8,-8],[-18,-18]],[[60,62],[18,38],[-14,28],[-42,24]],[[56,88],[16,74],[-14,68],[-38,68]],[[60,112],[28,108],[4,108],[-16,110]]].forEach((d,i)=>dedo([[d[0][0]+50,d[0][1]+55],...d],[[36,30,24,20,17],[38,32,26,21,17],[36,30,24,20,16],[30,26,20,17,13]][i],3,true));
  dedo([[170,190],[120,100],[100,142],[70,158],[44,158]],[56,44,32,24,18],6,true);
 }else{
  carne([140,120],[190,175],44,48,6);carne([105,85],[170,150],30,40,8);carne([190,185],[420,500],52,78,0);
  dedo([[180,130],[150,108],[104,132],[70,128],[54,108]],[40,34,27,22,17],-6,true);
  dedo([[190,160],[164,132],[124,166],[92,166],[74,148]],[36,31,24,19,15],-14,false);
  dedo([[196,190],[170,158],[142,194],[114,198],[98,184]],[30,26,20,16,13],-22,false);
  dedo([[185,150],[150,96],[92,46],[52,36],[24,26]],[46,38,28,22,17],14,true);
  dedo([[200,195],[122,150],[64,132],[36,86],[26,54]],[58,46,34,26,20],18,true);
 }
 const Z=new Float32Array(W*H).fill(-999),A=new Float32Array(W*H),G=new Int8Array(W*H).fill(-1),O=new Float32Array(W*H).fill(1);
 for(const[a,b,ra,rb,z,g]of S){const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy||1,R=Math.max(ra,rb)+2;
  for(let Y=Math.max(0,Math.floor(Math.min(a[1],b[1])-R+90));Y<Math.min(H,Math.max(a[1],b[1])+R+90);Y++)for(let X=Math.max(0,Math.floor(Math.min(a[0],b[0])-R+70));X<Math.min(W,Math.max(a[0],b[0])+R+70);X++){
   const px=X-70-a[0],py=Y-90-a[1],t=Math.max(0,Math.min(1,(px*dx+py*dy)/L)),r=ra+(rb-ra)*t,d=Math.hypot(px-dx*t,py-dy*t),i=Y*W+X;if(d>r+1)continue;
   const h=z+Math.sqrt(Math.max(0,r*r-d*d))*.9;A[i]=Math.max(A[i],Math.min(1,r+1-d));
   const o=Z[i];if(o>-999){if(g!=G[i]&&Math.abs(h-o)<7)O[i]=Math.min(O[i],.62+Math.abs(h-o)*.05);const k=Math.max(0,1-Math.abs(h-o)/10);Z[i]=Math.max(h,o)+k*k*2.5}else Z[i]=h;
   if(h>=o)G[i]=g}}
 const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d"),img=x.createImageData(W,H),D=img.data;
 const z=i=>Z[i]>-999?Z[i]:-8;
 for(let Y=1;Y<H-1;Y++)for(let X=1;X<W-1;X++){const i=Y*W+X;if(!A[i])continue;
  const gr=ruido(X/2.2,Y/2.2),mn=ruido(X/34,Y/34),fino=ruido(X/7,Y/7);
  let nx=(z(i-1)-z(i+1))/2+(gr-.5)*.35,ny=(z(i-W)-z(i+W))/2+(fino-.5)*.3,nz=1.15;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
  const dif=Math.max(0,-.45*nx-.6*ny+.66*nz),esp=Math.pow(Math.max(0,-.25*nx-.34*ny+.9*nz),28)*38,borda=1-nz,luz=(.34+.82*dif)*O[i];
  D[i*4]=(T[0]-13+mn*26)*luz+borda*42+esp;D[i*4+1]=(T[1]-9+mn*8+gr*10)*luz+borda*8+esp;D[i*4+2]=(T[2]-5+fino*10)*luz+esp;D[i*4+3]=A[i]*255}
 x.putImageData(img,0,0);x.translate(70,90);x.globalCompositeOperation="source-atop";x.lineCap="round";
 const risco=(a,b,cx,cy,cor,w)=>{x.beginPath();x.moveTo(...a);x.quadraticCurveTo(cx,cy,...b);x.strokeStyle=cor;x.lineWidth=w;x.stroke()};
 for(const u of U){if(u.d){const{e,d,w}=u;x.save();x.translate(...e);x.rotate(Math.atan2(d[1],d[0]));const g=x.createLinearGradient(0,-w*.3,0,w*.3);const cor=k=>`rgb(${Math.min(255,T[0]*k+14)},${T[1]*k},${T[2]*k})`;g.addColorStop(0,cor(1.08));g.addColorStop(1,cor(.8));
    x.beginPath();x.ellipse(0,-w*.08,w*.4,w*.27,0,0,7);x.fillStyle=g;x.fill();x.strokeStyle="rgba(90,40,30,.6)";x.lineWidth=1;x.stroke();
    risco([w*.28,-w*.28],[w*.3,w*.1],w*.42,-w*.1,"rgba(45,25,15,.8)",1.6);risco([-w*.2,-w*.22],[w*.18,-w*.22],0,-w*.26,"rgba(255,240,235,.6)",1.8);x.restore()}
  else{const[p,q,r]=u,a=Math.atan2(q[1]-p[1],q[0]-p[0])+1.57,c_=Math.cos(a)*r*.7,s_=Math.sin(a)*r*.7;for(const o of [-3,0,3.5])risco([p[0]+c_+o,p[1]+s_+o],[p[0]-c_+o,p[1]-s_+o],p[0]+o+3,p[1]+o+2,"rgba(95,40,28,.28)",.9)}}
 for(const[a,b,m]of [[[160,120],[300,300],[215,160]],[[145,108],[250,260],[215,190]],[[215,210],[360,400],[260,310]]])risco(a,b,...m,"rgba(70,85,120,.16)",5);
 const mancha=(px,py,r,al,cor="95,6,8")=>{const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,`rgba(${cor},${al})`);g.addColorStop(.75,`rgba(${cor},${al*.6})`);g.addColorStop(1,`rgba(${cor},0)`);x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)};
 let q=7;const r=()=>(q=(q*16807)%2147483647)/2147483647;
 for(let i=0;i<22;i++)mancha(r()*260,r()*280,6+r()*22,.2,"60,42,28");
 for(let i=0;i<sujo*14;i++){const t=r(),px=t*170+r()*50,py=t*170+r()*50;mancha(px,py,4+r()*20*(1-t),.75-t*.3);if(i%3==0)risco([px,py],[px+r()*6-3,py+16+r()*30],px+4,py+10,"rgba(95,4,6,.75)",1+r()*2.5)}
 return maos[key]=c;
}
/* close da ferida: piora com a gravidade */
const fotos={};
function close_(f,g){
 const key=f.id+f.tipo+g+(f.cura?"c"+(Date.now()-(f.at||0)<864e5):"");if(fotos[key])return fotos[key];
 const c=document.createElement("canvas");c.width=c.height=400;const x=c.getContext("2d"),img=x.createImageData(400,400),D=img.data,t=f.tipo,T=tom(f.who);
 let q=[...String(f.id)].reduce((a,ch)=>a+ch.charCodeAt(0),9);const r=()=>(q=(q*16807)%2147483647)/2147483647;
 for(let Y=0;Y<400;Y++)for(let X=0;X<400;X++){const i=(Y*400+X)*4,m=ruido(X/40,Y/40),p=ruido(X/3,Y/3),d=Math.hypot(X-200,Y-200)/200,incha=Math.max(0,1-d*1.7)*g,luz=1.08-d*.45+(p-ruido(X/3+.6,Y/3+.6))*.22;
  D[i]=(T[0]-14+m*30+incha*12)*luz;D[i+1]=(T[1]-7+m*14-incha*14)*luz;D[i+2]=(T[2]-4+m*8-incha*8)*luz;D[i+3]=255}
 x.putImageData(img,0,0);x.lineCap=x.lineJoin="round";
 const mancha=(px,py,R,cor,al)=>{const gr=x.createRadialGradient(px,py,0,px,py,R);gr.addColorStop(0,`rgba(${cor},${al})`);gr.addColorStop(1,`rgba(${cor},0)`);x.fillStyle=gr;x.fillRect(px-R,py-R,R*2,R*2)};
 const bolha=(px,py,R,cor,j=.3)=>{x.beginPath();for(let k=0;k<=24;k++){const a=k/24*6.283,m=R*(1-j/2+r()*j);x.lineTo(px+Math.cos(a)*m,py+Math.sin(a)*m)}x.fillStyle=cor;x.fill()};
 const carne=(px,py,R)=>{mancha(px,py,R*2.1,"140,20,25",.85);bolha(px,py,R*1.12,"#b8404a");bolha(px,py,R,"#7c0d13");bolha(px,py,R*.65,"#3d0205",.6);for(let k=0;k<R/2;k++){const a=r()*6.283,m=r()*R;mancha(px+Math.cos(a)*m,py+Math.sin(a)*m,3+r()*7,r()<.6?"200,50,55":"25,0,2",.9)}
  for(let k=0;k<5;k++){x.fillStyle="rgba(255,235,230,.65)";x.beginPath();x.ellipse(px+(r()-.5)*R,py+(r()-.5)*R,1+r()*4,1+r()*2,r()*3,0,7);x.fill()}};
 const veia=(px,py,a,n,w)=>{if(n<1)return;const nx=px+Math.cos(a)*24,ny=py+Math.sin(a)*24;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+(r()-.5)*30,py+(r()-.5)*30,nx,ny);x.strokeStyle=`rgba(35,12,40,${.3+g*.14})`;x.lineWidth=w;x.stroke();veia(nx,ny,a+r()-.5,n-1,w*.75);if(r()<.35)veia(nx,ny,a+(r()<.5?.9:-.9),n-2,w*.6)};
 const interno=SEM_MARCA.includes(t);
 if(f.cura){marca(x,f);return fotos[key]=c.toDataURL("image/jpeg",.85)}
 if(g>1){mancha(200,200,190,"95,35,95",.18*g);for(let k=0;k<g*4;k++){const a=r()*6.283;veia(200+Math.cos(a)*55,200+Math.sin(a)*55,a,g*2,g+1)}}
 if(interno){mancha(200,200,150,t=="frio"||t=="sufoco"?"70,100,150":"90,45,100",.25+g*.15);if(t=="veneno")for(const d of [-14,14])carne(200+d,200,6)}
 else if(t=="queimadura"){mancha(200,200,160,"170,30,20",.9);for(let k=0;k<26;k++){const px=120+r()*160,py=120+r()*160,R=6+r()*20;bolha(px,py,R,k%3?"rgba(214,110,90,.9)":"rgba(45,18,10,.85)");mancha(px-R/3,py-R/3,R/2,"255,230,200",.8)}}
 else if(t=="mordida"){carne(225,205,34+g*7);for(const d of [-1,1])for(let k=0;k<8;k++){const a=(k-3.5)*.27;carne(200+Math.sin(a)*105,200+d*Math.cos(a)*78,7+r()*5)}}
 else if(t=="tiro"){mancha(200,200,75,"40,10,20",.8);carne(200,200,24+g*6);bolha(200,200,15,"#0d0001")}
 else if(t=="estilhaco"){for(let k=0;k<7;k++){const px=110+r()*180,py=110+r()*180;carne(px,py,9+r()*10);x.save();x.translate(px,py);x.rotate(r()*6);x.fillStyle="#8d9497";x.beginPath();x.moveTo(-4,4);x.lineTo(2,-18);x.lineTo(8,5);x.fill();x.restore()}}
 else if(t=="parasita"){carne(200,200,20);x.strokeStyle="#d8cfa8";x.lineWidth=11;x.beginPath();x.moveTo(198,202);x.bezierCurveTo(250,170,240,260,300,230);x.stroke()}
 else{for(let k=0;k<=14;k++){const u=k/14;carne(95+u*210,265-u*130+Math.sin(u*9)*8,6+Math.sin(u*3.14)*(14+g*7))}
  if(t=="fratura"){x.save();x.translate(200,200);x.rotate(-.9);for(const[cor,e]of [["#7d6a4c",3],["#e9ddc0",0]]){x.fillStyle=cor;x.beginPath();x.moveTo(-18-e,30);x.lineTo(-15-e,-45);x.lineTo(-5,-70-e);x.lineTo(1,-48);x.lineTo(13+e,-62-e);x.lineTo(19+e,30);x.fill()}mancha(0,25,30,"110,8,10",.95);x.restore()}}
 if(!interno){if(g>2){for(let k=0;k<30;k++)mancha(130+r()*140,130+r()*140,5+r()*15,r()<.55?"25,18,10":"190,175,60",.85)}
  for(let k=0;k<3+g*2;k++){let px=150+r()*100,py=200+r()*30;x.beginPath();x.moveTo(px,py);for(let j=0;j<8;j++)x.lineTo(px+=(r()-.5)*7,py+=8+r()*14);x.strokeStyle="rgba(105,4,8,.85)";x.lineWidth=2+r()*4;x.stroke();mancha(px,py,7,"120,5,10",1)}}
 return fotos[key]=c.toDataURL("image/jpeg",.85);
}
function abreClose(f){
 document.querySelector(".med-close")?.remove();const g=gravDe(f),el=document.createElement("button");el.className="med-close";
 el.innerHTML=`<img alt="Ferida de perto" src="${close_(f,g)}"><b>${LOCAIS[localDe(f)][0]}</b><span>${["","Aberta e sangrando.","Inchada, escurecendo em volta.","Pus, carne escura e veias pretas subindo."][g]}</span><small>Toque para fechar</small>`;
 el.onclick=()=>el.remove();document.body.appendChild(el);
}
/* paciente vivo: rosto, respiração, gemido, espasmo e sutura no final */
let folego=0,ida=false;
setInterval(()=>{
 const g=G;if(!g?.ferida||!g.el.isConnected)return;const f=g.ferida;
 let p=g.el.querySelector(".med-paciente");
 if(g.over){p?.remove();const c=g.el.querySelector(".med-card");
  if(g.won&&c&&!c.hidden&&!c.querySelector("img")&&!SEM_MARCA.includes(f.tipo)){c.insertAdjacentHTML("afterbegin",`<img class="med-zoom" alt="Ferida fechada" src="${close_({...f,cura:true,at:Date.now()},1)}">`);if(["tiro","estilhaco"].includes(f.tipo))[0,160,290].forEach(t=>setTimeout(()=>som("triangle",2400-t*2,2100-t*2,.14,.18),t))}return}
 if(!p){p=document.createElement("div");p.className="med-paciente";p.innerHTML=`<img alt="" src="img/av-${C.E(f.who)}.jpg"><i></i><b></b>`;g.el.appendChild(p)}
 const mal=Math.min(1,(gravDe(f)-1)*.25+g.err*.25);
 p.querySelector("img").style.filter=`saturate(${1-mal*.7}) brightness(${1-mal*.35}) blur(${mal>.7?1.2:0}px)`;
 p.querySelector("i").style.opacity=.2+mal*.8;p.querySelector("b").textContent=mal>.7?"apagando":mal>.3?"suando frio":"acordado";
 p.style.animationDuration=(2.8-mal*1.6)+"s";
 if(Date.now()>folego){ida=!ida;folego=Date.now()+1500-mal*850;som("ar",ida?520:330,0,.7-mal*.3,.05+mal*.07)}
 if(Math.random()<.008+mal*.02){gemido();g.shake=.25;navigator.vibrate?.(40)}
},200);
document.addEventListener("pointerdown",e=>{if(G?.on&&e.target.tagName=="CANVAS"&&G.el.contains(e.target)){som("ar",220,0,.16,.16);som("sine",110,45,.14,.14);G.shake=Math.max(G.shake,.06)}});
/* tela do paciente: sangue, visão pulsando e coração */
let batida=0,prox_=0;
setInterval(()=>{
 let el=document.querySelector(".med-dor");
 const meus=C&&!C.master()&&C.me()?feridas().filter(f=>f.who==C.me()):[];
 if(!meus.length||G)return el?.remove();
 const g=Math.max(...meus.map(gravDe));
 if(!el){el=document.createElement("div");el.setAttribute("aria-hidden","true");el.innerHTML=Array.from({length:9},(_,i)=>`<i style="left:${(i*37+6)%97}%;--h:${6+i*7%19}vh;--d:${i*.7%4}s"></i>`).join("");document.body.appendChild(el)}
 el.className="med-dor g"+g;
 if(Date.now()<prox_)return;prox_=Date.now()+[0,1300,950,620][g];
 el.classList.remove("bate");void el.offsetWidth;el.classList.add("bate");
 if(g==3||g==2&&batida++%5==0)tumtum();
},200);
/* o que a mão segura em cada cena; a = força do gesto (0 a 1), p = progresso */
const L=(x,y)=>({x,y});
const OBJ={sangramento:"gaze",tiro:"pinca",estilhaco:"pinca",parasita:"pinca",corte:"agulha",fratura:"tala",queimadura:"algodao",mordida:"bisturi",torniquete:"haste",veneno:"seringa",sufoco:"ambu",disparado:"pa",parada:"duas",frio:"aberta",ombro:"aberta"};
function objeto(x,k,a,p,t){
 const cabo=(c,w,de=18)=>{line(x,[L(de,de*1.27),L(112,142)],"#111",w+3);line(x,[L(de,de*1.27),L(112,142)],c,w)};
 if(k=="pinca"){const ab=10*(1-a)+2;for(const d of [-1,1]){metal(x,L(d*ab*.8,-d*ab*.6),L(34+d*9,44-d*7),4);metal(x,L(34+d*9,44-d*7),L(108,136),6)}}
 else if(k=="agulha"){x.beginPath();x.arc(12,6,14,.3,4.2);x.lineWidth=3;x.strokeStyle="#e8eef0";x.stroke();x.beginPath();x.moveTo(24,10);x.bezierCurveTo(70,-40+Math.sin(t*6)*14,90,70,190,20+Math.sin(t*4)*20);x.lineWidth=1.6;x.strokeStyle="#15181c";x.stroke();metal(x,L(16,18),L(108,136),6)}
 else if(k=="bisturi"){cabo("#7d878c",8,30);x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(30,8,34,42);x.lineTo(24,34);x.closePath();x.fillStyle="#e9f0f2";x.fill();if(a>.2)line(x,[L(-26*a,-20*a),L(2,2)],`rgba(255,255,255,${a})`,2)}
 else if(k=="seringa"){metal(x,L(0,0),L(26,33),2);cabo("rgba(215,235,240,.8)",22,26);const e=40+a*38;line(x,[L(e,e*1.27),L(86,109)],"#c8b23c",14);metal(x,L(100-a*-8,127),L(150-a*34,190-a*43),6);for(let i=0;i<6;i++)line(x,[L(42+i*9,44+i*11.4),L(50+i*9,38+i*11.4)],"#223",1)}
 else if(k=="gaze"||k=="algodao"){const r=(k=="gaze"?38:20)*(1+a*.15);if(k=="algodao")metal(x,L(10,12),L(108,136),6);x.save();x.scale(1+a*.2,1-a*.2);x.fillStyle="#ece7da";for(let i=0;i<7;i++)circ(x,Math.cos(i*.9)*r*.5,Math.sin(i*.9)*r*.5,r*.62,"#ece7da");if(k=="gaze")for(let i=-30;i<=30;i+=10){line(x,[L(i,-30),L(i,30)],"#cfc8b4",1);line(x,[L(-30,i),L(30,i)],"#cfc8b4",1)}
  if(k=="gaze")sangue(x,0,0,8+p*30+a*10);else circ(x,0,0,r*.7,`rgba(70,45,20,${p*.8})`);x.restore()}
 else if(k=="tala"){line(x,[L(-30,-66),L(60,108)],"#4a2f16",22);line(x,[L(-30,-66),L(60,108)],"#b98a52",17);for(let i=0;i<3;i++)line(x,[L(-30+i*30,-40+i*50),L(2+i*30,-56+i*50)],"#e9e2cf",11)}
 else if(k=="haste"){x.save();x.translate(20,26);x.rotate(t*2*(a>.1?3:.2));metal(x,L(-46,0),L(46,0),13);x.restore();line(x,[L(20,26),L(-30,90),L(-90,96)],"#23251c",18)}
 else if(k=="ambu"){line(x,[L(0,0),L(30,34)],"#dfe8ea",14);circ(x,0,0,24,"rgba(200,230,240,.55)","#cfdde0",5);x.save();x.translate(62,74);x.rotate(.9);x.beginPath();x.ellipse(0,0,52,34*(1-a*.45),0,0,7);x.fillStyle="#2f6f9e";x.fill();x.restore()}
 else if(k=="pa"){for(const dx of [0,-150]){circ(x,dx,0,34,"#2b2f33","#9aa4a9",5);circ(x,dx,0,22,"#c9d2d6");line(x,[L(dx,0),L(dx+44,56),L(dx+90,190)],"#c9a227",9)}
  if(a>.3)for(let i=0;i<6;i++){const q=[L(0,0)];for(let j=1;j<6;j++)q.push(L(-j*30,Math.random()*46-23));line(x,q,"#cfeaff",2)}}
}
function mao(x,px,py,sujo,k,a,p,t){
 const aberta=k=="aberta"||k=="duas",img=spriteMao(sujo,aberta,G?.por||C.me()),dy=k=="duas"?a*16:0,enf=["agulha","bisturi","seringa"].includes(k)?a*9:0;
 x.save();x.translate(px-enf,py-enf*1.27+dy+Math.sin(t*2.4)*1.5);x.scale(.84,.84);
 /* sombra só onde o navegador tem filtro, senão viraria uma mão fantasma */
 if("filter" in x){x.globalAlpha=.3;x.filter="brightness(0) blur(7px)";x.drawImage(img,-52-a*5,-68-a*5,500,580);x.filter="none"}
 x.globalAlpha=1;if(!aberta)objeto(x,k,a,p,t);
 x.globalAlpha=.94;
 if(k=="duas"){x.scale(1-a*.05,1-a*.05);x.drawImage(img,-102,-144,500,580);x.drawImage(img,-84,-124,500,580)}
 else x.drawImage(img,aberta?-90:-70,aberta?-130:-90,500,580);
 if(sujo>2){const f=(t*.8)%1;circ(x,30,62+f*f*120,4*(1-f)+1,"#7d0b0d")}
 x.restore();
}

/* ---------- os 7 jogos ---------- */
const peles={};
function pele(c){
 if(peles[c])return peles[c];
 const k=document.createElement("canvas");k.width=k.height=800;const x=k.getContext("2d");x.scale(2,2);
 x.fillStyle=c;x.fillRect(0,0,400,400);
 const mancha=(n,r0,r1,cor)=>{for(let i=0;i<n;i++){const px=rnd(0,400),py=rnd(0,400),r=rnd(r0,r1),g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,cor);g.addColorStop(1,"transparent");x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}};
 mancha(60,20,70,"rgba(120,45,35,.16)");mancha(50,20,60,"rgba(235,190,160,.16)");
 for(let i=0;i<5000;i++){x.fillStyle=i%3?"rgba(70,30,20,.2)":"rgba(255,220,200,.18)";x.fillRect(rnd(0,400),rnd(0,400),1,1)}
 for(let i=0;i<7;i++){let px=rnd(40,360),py=rnd(40,360);const v=[{x:px,y:py}];for(let j=0;j<6;j++)v.push({x:px+=rnd(-8,30),y:py+=rnd(-18,18)});line(x,v,"rgba(70,80,120,.13)",rnd(2,5))}
 for(let i=0;i<260;i++){const px=rnd(0,400),py=rnd(0,400);line(x,[{x:px,y:py},{x:px+rnd(-4,4),y:py-rnd(3,9)}],"rgba(45,25,15,.35)",.6)}
 for(let i=0;i<3;i++)mancha(1,30,55,"rgba(80,30,90,.3)");
 /* luz de lanterna e pano cirúrgico nas bordas */
 const l=x.createRadialGradient(180,160,40,200,200,290);l.addColorStop(0,"rgba(255,240,210,.18)");l.addColorStop(.55,"rgba(0,0,0,.08)");l.addColorStop(1,"rgba(0,0,0,.82)");x.fillStyle=l;x.fillRect(0,0,400,400);
 x.beginPath();x.rect(0,0,400,400);x.ellipse(200,200,214,222,0,0,7);x.fillStyle="#1f3a37";x.fill("evenodd");
 return peles[c]=k;
}
const skin=(x,c="#b08166")=>{x.drawImage(pele(mistura(G?.quem||G?.ferida?.who,c)),0,0,400,400);const gv=G?.grav||1;
 const m=(px,py,r,cor)=>{const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,cor);g.addColorStop(1,"transparent");circ(x,px,py,r,g)};
 if(gv>1){m(150,240,130,"rgba(80,25,100,.55)");m(265,150,90,"rgba(60,30,110,.45)")}
 if(gv>2){m(215,215,150,"rgba(130,150,30,.5)");for(let i=0;i<9;i++){const a=i*.7;line(x,[{x:200,y:210},{x:200+Math.cos(a)*90,y:210+Math.sin(a)*80},{x:200+Math.cos(a+.2)*170,y:210+Math.sin(a+.2)*160}],"rgba(45,15,55,.4)",2)}}};
const sangue=(x,px,py,r)=>{const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,"#2b0203");g.addColorStop(.6,"#7d0b0d");g.addColorStop(.85,"rgba(140,20,15,.85)");g.addColorStop(1,"rgba(140,30,20,0)");circ(x,px,py,r,g);circ(x,px-r*.25,py-r*.3,r*.09,"rgba(255,210,205,.55)")};
const metal=(x,a,b,w)=>{line(x,[a,b],"rgba(0,0,0,.4)",w+4);line(x,[a,b],"#8d979c",w);line(x,[a,b],"#eef3f4",w*.3)};
const circ=(x,px,py,r,fill,stroke,w=3)=>{x.beginPath();x.arc(px,py,Math.max(0,r),0,7);if(fill){x.fillStyle=fill;x.fill()}if(stroke){x.lineWidth=w;x.strokeStyle=stroke;x.stroke()}};
const line=(x,pts,c,w)=>{x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));x.strokeStyle=c;x.lineWidth=w;x.lineCap="round";x.lineJoin="round";x.stroke()};

const JOGOS={
 sangramento:{tempo:35,
  init(){const w=(56+G.n*9-G.grav*7);return{v:.2,hold:false,w:Math.max(24,w)/200,c:.5,t:0,ok:0,need:6+G.grav*2,fora:0}},
  down(s){s.hold=true},up(s){s.hold=false},
  step(s,dt){
   s.t+=dt;s.c=.55+Math.sin(s.t*(.5+G.grav*.18))*.22;
   s.v=cl(s.v+(s.hold?.55:-.5)*dt+Math.sin(s.t*7)*.12*dt*G.grav,0,1);
   const dentro=Math.abs(s.v-s.c)<s.w/2;
   if(dentro){s.ok+=dt;s.fora=0;if(Math.floor(s.ok*2)>Math.floor((s.ok-dt)*2))beep(520,.04,.03)}
   else{s.fora+=dt;if(s.fora>2.2){s.fora=0;erro(s.v<s.c?"Aperte mais!":"Forte demais!")}}
   G.prog=s.ok/s.need;
  },
  draw(x,s){
   skin(x);const pulso=1+Math.sin(s.t*7)*.08,r=(70-50*G.prog)*pulso;
   sangue(x,170,210,r+34);sangue(x,184,246,r*.7);
   const y=v=>360-v*320;
   x.fillStyle="rgba(0,0,0,.55)";x.fillRect(318,40,46,320);
   x.fillStyle="#3f9b4b";x.fillRect(318,y(s.c+s.w/2),46,s.w*320);
   x.fillStyle="#fff";x.fillRect(308,y(s.v)-4,66,8);
  }},

 tiro:{tempo:45,
  init(){
   const pts=[],a=rnd(-1,1);for(let i=0;i<100;i++){const t=i/99;pts.push({x:200+Math.sin(t*Math.PI*(2.2+G.grav*.4)+a)*(70+G.grav*12)*Math.min(1,t*2),y:45+t*310})}
   return{pts,p:{...pts[0]},u:{...pts[0]},w:Math.max(11,17+G.n*2-G.grav*2+(G.med?3:0)),has:false,max:0,drag:false,t:0}},
  down(s){s.drag=true},up(s){s.drag=false},
  tenta(s,x,y){
   let best=1e9,bi=0;s.pts.forEach((q,i)=>{const d=dist(q,{x,y});if(d<best){best=d;bi=i}});
   if(best>s.w||Math.abs(bi-s.max)>14){erro(s.has?"A bala escorregou!":"Rasgou o canal!");s.has=false;s.drag=false;s.p={...s.pts[s.max]};s.u={...s.p};return}
   s.p={x,y};s.max=bi;
   if(!s.has&&bi>=97){s.has=true;acerto(1100)}
   G.prog=s.has?(bi<=2?1:.5+(99-bi)/198):bi/198;
  },
  move(s,dx,dy){if(s.drag)this.tenta(s,s.p.x+dx*G.lento,s.p.y+dy*G.lento)},
  step(s,dt){
   s.t+=dt;
   /* puxar a bala com pressa derruba */
   if(s.has&&dist(s.p,s.u)/dt>(G.med?210:150)){s.has=false;erro("Puxou rápido demais!")}
   s.u={...s.p};
   /* a mão treme enquanto segura a pinça */
   if(s.drag){const k=(G.med?9:17+G.grav*3)*G.lento*dt;this.tenta(s,s.p.x+Math.sin(s.t*7.3)*k,s.p.y+Math.cos(s.t*5.1)*k)}
  },
  draw(x,s){
   skin(x);sangue(x,s.pts[0].x,s.pts[0].y+8,75);
   const w=s.w*2;line(x,s.pts,"rgba(60,5,5,.55)",w+28);line(x,s.pts,"#8f2a25",w+10);line(x,s.pts,"#4a0b0c",w);line(x,s.pts,"#2a0405",w*.55);
   line(x,s.pts.map(p=>({x:p.x-s.w*.6,y:p.y})),"rgba(255,170,160,.18)",3);
   for(const d of [-1,1]){const px=200+d*(s.w+22);metal(x,{x:px+d*120,y:10},{x:px,y:42},11);metal(x,{x:px,y:30},{x:px,y:70},8)}
   const b=s.has?s.p:s.pts[99],g=x.createRadialGradient(b.x-4,b.y-4,1,b.x,b.y,11);g.addColorStop(0,"#fff3c4");g.addColorStop(.5,"#b58a35");g.addColorStop(1,"#3d2a0c");circ(x,b.x,b.y,10,g);
   /* só a lanterna ilumina */
   const l=x.createRadialGradient(s.p.x,s.p.y,45,s.p.x,s.p.y,190);l.addColorStop(0,"transparent");l.addColorStop(1,`rgba(0,0,0,${G.med?.5:.82})`);x.fillStyle=l;x.fillRect(0,0,400,400);
  }},

 corte:{tempo:30,
  init(){const n=5+G.grav*2;return{n,i:0,r:120,v:62+G.grav*17-G.n*4,tol:11+G.n*2.5}},
  pos:(s,i)=>({x:200+(i%2?34:-34),y:60+i*(290/(s.n-1))}),
  down(s){
   if(Math.abs(s.r-18)<=s.tol){s.i++;s.r=120;acerto(700+s.i*50);G.prog=s.i/s.n}
   else{erro(s.r>18?"Cedo demais!":"Tarde!");s.r=120}
  },
  step(s,dt){if(s.i>=s.n)return;s.r-=s.v*dt;if(s.r<18-s.tol){s.r=120;erro("Passou do ponto!")}},
  draw(x,s){
   skin(x);const ate=s.i?this.pos(s,s.i-1).y+8:0,E=[],D=[];
   for(let y=36;y<=374;y+=13){const w=y<=ate?2.5:4+24*Math.sin((y-36)/338*Math.PI)*Math.min(1,.4+(y-ate)/60);E.push({x:200-w+(y%2)*3,y});D.unshift({x:200+w-(y%3),y})}
   x.beginPath();[...E,...D].forEach((p,j)=>j?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));x.closePath();x.fillStyle="#5c0709";x.fill();x.lineWidth=5;x.strokeStyle="#b5483d";x.stroke();
   for(let i=0;i<s.n;i++){const p=this.pos(s,i);
    if(i<s.i){for(const d of [-1,1])for(const o of [-9,0,9])line(x,[{x:200+d*34,y:p.y},{x:200+d*52,y:p.y+o}],"rgba(80,30,20,.45)",2);
     line(x,[{x:166,y:p.y},{x:200,y:p.y+4},{x:234,y:p.y}],"#14100e",3);circ(x,p.x,p.y,4,"#14100e")}
    else circ(x,p.x,p.y,6,"#f1e7d0")}
   if(s.i<s.n){const p=this.pos(s,s.i);circ(x,p.x,p.y,18,null,"rgba(120,255,140,.9)",G.med?s.tol*1.4:4);circ(x,p.x,p.y,s.r,null,"#fff",4)}
  }},

 fratura:{tempo:35,
  init(){return{p:{x:rnd(70,130),y:rnd(290,340)},alvo:{x:200,y:222},fase:0,drag:false,a:.9,t:0,hit:0,tol:14+G.n*3-G.grav*2}},
  down(s){
   if(s.fase==0){s.drag=true;return}
   const tol=Math.max(.05,.10+G.n*.025-G.grav*.012);
   if(Math.abs(s.a)<=tol){s.hit++;acerto(900+s.hit*150);G.prog=.5+s.hit/6;s.t+=rnd(.6,1.6)}else erro("A tala ficou torta!");
  },
  up(s){
   s.drag=false;if(s.fase)return;
   if(dist(s.p,s.alvo)<=s.tol){s.fase=1;s.p={...s.alvo};G.prog=.5;acerto(1000)}else if(dist(s.p,s.alvo)<60)erro("Encaixou torto!");
  },
  move(s,dx,dy){if(s.drag&&s.fase==0){s.p.x=cl(s.p.x+dx*G.lento,20,380);s.p.y=cl(s.p.y+dy*G.lento,20,380)}},
  step(s,dt){if(s.fase){s.t+=dt*(1.6+G.grav*.45);s.a=Math.sin(s.t)*.8}},
  draw(x,s){
   skin(x,"#a87b62");
   const osso=(px,py,ang,h)=>{x.save();x.translate(px,py);x.rotate(ang);line(x,[{x:0,y:0},{x:0,y:h}],"#efe6cd",40);circ(x,-13,h,19,"#efe6cd");circ(x,13,h,19,"#efe6cd");x.restore()};
   osso(200,200,0,-140);
   if(!s.fase){x.setLineDash([8,8]);x.strokeStyle=G.med?"#7dff93":"rgba(255,255,255,.55)";x.lineWidth=3;x.strokeRect(s.alvo.x-22,s.alvo.y-4,44,140);x.setLineDash([])}
   osso(s.p.x,s.p.y,s.fase?s.a:0,130);
   if(s.fase){line(x,[{x:200,y:222},{x:200,y:390}],"rgba(125,255,147,.6)",2);for(let i=0;i<s.hit;i++){x.fillStyle="#e9e2cf";x.fillRect(150,170+i*34,100,20)}}
  }},

 queimadura:{tempo:30,
  init(){
   const sujo=[],viva=[],longe=(p,l,d)=>l.every(q=>dist(p,q)>d);
   const spot=(l,d,o)=>{let p,k=0;do p={x:rnd(50,350),y:rnd(70,350)};while((!longe(p,l,d)||!longe(p,[{x:200,y:30}],70))&&++k<80);return{...p,...o}};
   for(let i=0;i<2+G.grav;i++)viva.push(spot(viva,110,{r:36-G.n*2}));
   for(let i=0;i<8+G.grav*2;i++)sujo.push(spot([...viva,...sujo],48,{v:1}));
   return{sujo,viva,p:{x:200,y:30},drag:false,dor:0,n:sujo.length}},
  down(s){s.drag=true},up(s){s.drag=false},
  move(s,dx,dy){
   if(!s.drag)return;
   s.p.x=cl(s.p.x+dx*G.lento,10,390);s.p.y=cl(s.p.y+dy*G.lento,10,390);
   const mv=Math.hypot(dx,dy);
   for(const q of s.sujo)if(q.v>0&&dist(q,s.p)<30){q.v-=mv*G.lento/70;if(q.v<=0)acerto(800)}
   G.prog=s.sujo.filter(q=>q.v<=0).length/s.n;
  },
  step(s,dt){
   if(s.viva.some(q=>dist(q,s.p)<q.r)){s.dor+=dt;if(s.dor>.28){s.dor=0;erro("Ai! Carne viva!")}}else s.dor=0;
  },
  draw(x,s){
   skin(x,"#c2806a");
   for(const q of s.viva){sangue(x,q.x,q.y,q.r+14);circ(x,q.x,q.y,q.r*.7,"rgba(225,100,80,.7)")}
   for(const q of s.sujo)if(q.v>0){x.globalAlpha=.35+q.v*.65;circ(x,q.x,q.y,13,"#3b2a18");circ(x,q.x+9,q.y-7,6,"#3b2a18");x.globalAlpha=1}
  }},

 mordida:{tempo:40,
  init(){return{f:[],t:0,k:0,need:10+G.grav*5,cresce:11+G.grav*3.5-G.n}},
  down(s,p){
   const i=s.f.findIndex(q=>dist(q,p)<=Math.max(30,q.r+10+G.n*2));
   if(i<0){erro("Furou pele boa!");return}
   s.f.splice(i,1);s.k++;acerto(600+s.k*25);G.prog=s.k/s.need;
  },
  step(s,dt){
   s.t-=dt;
   if(s.t<=0&&s.f.length<6){s.t=Math.max(.45,1.15-G.grav*.17);const a=rnd(0,6.28),r=rnd(30,150);s.f.push({x:200+Math.cos(a)*r,y:200+Math.sin(a)*r,r:8})}
   for(let i=s.f.length-1;i>=0;i--){s.f[i].r+=s.cresce*dt;if(s.f[i].r>44){s.f.splice(i,1);G.inv=0;erro("A infecção se espalhou!")}}
  },
  draw(x,s){
   skin(x);
   for(const d of [-1,1]){const arco=[];for(let i=0;i<9;i++){const a=.35+i*.3,px=200+Math.cos(a)*92,py=200+d*(Math.sin(a)*62+8),h=i==1||i==7?28:15;arco.push({x:px,y:py});sangue(x,px,py,19);x.beginPath();x.moveTo(px-6,py);x.quadraticCurveTo(px,py-d*h*1.4,px+6,py);x.quadraticCurveTo(px,py+d*5,px-6,py);x.fillStyle="#2a0203";x.fill()}line(x,arco,"rgba(90,20,60,.4)",16)}
   for(const q of s.f){circ(x,q.x,q.y,q.r+7,"rgba(120,160,40,.3)");circ(x,q.x,q.y,q.r,q.r>32?"#c9d12f":"#7f9c2c","#33420c");circ(x,q.x-q.r/3,q.y-q.r/3,q.r/4,"rgba(255,255,255,.5)")}
  }},

 parada:{tempo:30,
  init(){return{t:-1.2,per:60/(92+G.grav*8),i:0,need:14+G.grav*4,ok:0,feito:-1,tol:.11+G.n*.018,press:0}},
  down(s){
   s.press=.15;const b=Math.round(s.t/s.per);
   if(s.t<-s.per/2)return;
   if(b!=s.feito&&Math.abs(s.t-b*s.per)<=s.tol){s.feito=b;s.ok++;acerto(440);G.prog=s.ok/s.need}
   else erro("Fora do ritmo!");
  },
  step(s,dt){
   s.press=Math.max(0,s.press-dt);s.t+=dt;
   const b=Math.floor((s.t-s.tol)/s.per);
   if(b>=s.i){if(b>=0&&s.feito<b){erro("Não pare a massagem!")}s.i=b+1}
  },
  draw(x,s){
   skin(x,"#9d7867");
   const fase=((s.t%s.per)+s.per)%s.per/s.per,r=70+(1-fase)*110;
   circ(x,200,205,70-s.press*90,"rgba(255,255,255,.14)","#7dff93",G.med?10:5);circ(x,200,205,r,null,"rgba(255,255,255,.85)",4);
   x.save();x.translate(200,205);x.scale(5-s.press*4,5-s.press*4);x.fillStyle=G.prog>.6?"#c0232b":"#6d2830";x.fill(new Path2D("M0 12C-22-3-10-18 0-7C10-18 22-3 0 12z"));x.restore();x.textAlign="center";x.textBaseline="middle";
   x.fillStyle="#fff";x.font="700 26px monospace";x.fillText(`${s.ok}/${s.need}`,200,360);
  }},

 torniquete:{tempo:30,
  init(){return{a:0,i:0,need:4+G.grav,alvo:rnd(1,5),w:.34+G.n*.05-G.grav*.04}},
  down(s){const d=Math.atan2(Math.sin(s.a-s.alvo),Math.cos(s.a-s.alvo));
   if(Math.abs(d)<=s.w){s.i++;s.alvo=rnd(0,6.28);acerto(500+s.i*80);G.prog=s.i/s.need}else erro("A haste escapou!")},
  step(s,dt){s.a=(s.a+dt*(1.8+G.grav*.5+s.i*.15))%6.283},
  draw(x,s){
   skin(x);sangue(x,200,290,95*(1-G.prog*.7));
   line(x,[{x:30,y:200},{x:370,y:200}],"#23251c",58);line(x,[{x:30,y:183},{x:370,y:183}],"#4a4d38",3);
   x.beginPath();x.arc(200,200,95,s.alvo-s.w,s.alvo+s.w);x.lineWidth=18;x.strokeStyle="#4fbf63";x.stroke();
   circ(x,200,200,95,null,"rgba(255,255,255,.3)",2);
   const p=(a,r)=>({x:200+Math.cos(a)*r,y:200+Math.sin(a)*r});
   metal(x,p(s.i*.9,62),p(s.i*.9+3.14,62),14);metal(x,p(s.a,20),p(s.a,108),7);
  }},

 veneno:{tempo:30,
  init(){return{t:0,i:0,need:2+G.grav,x:200,v:200,tol:Math.max(8,13+G.n*3-G.grav),foi:0}},
  down(s){if(Math.abs(s.x-s.v)<=s.tol){s.i++;s.foi=.3;acerto(700+s.i*90);G.prog=s.i/s.need}else erro("Errou a veia!")},
  step(s,dt){s.t+=dt;s.foi=Math.max(0,s.foi-dt);s.v=200+Math.sin(s.t*(.6+G.grav*.25))*70;s.x=200+Math.sin(s.t*(1.7+G.grav*.35))*150},
  draw(x,s){
   skin(x,"#b99078");const veia=[0,1,2,3,4,5].map(i=>({x:s.v+Math.sin(i*1.7)*7*(i!=3),y:20+i*75}));
   line(x,veia,"rgba(60,80,110,.35)",s.tol*2+8);line(x,veia,"rgba(55,75,130,.75)",9);
  }},

 estilhaco:{tempo:40,
  init(){const n=2+G.grav;return{n,i:0,L:[...Array(n)].map((_,i)=>({x:120+(i%2)*150+rnd(-25,25),y:80+i*260/n,a:rnd(0,6.28),d:0})),drag:false,desvio:0}},
  down(s){s.drag=true;s.desvio=0},up(s){s.drag=false},
  move(s,dx,dy){
   const q=s.L[s.i];if(!s.drag||!q)return;
   const ux=Math.cos(q.a),uy=Math.sin(q.a),lado=Math.abs(dy*ux-dx*uy);
   s.desvio=Math.max(0,s.desvio+lado-Math.abs(dx*ux+dy*uy)*.4);
   if(s.desvio>18+G.n*6-G.grav*2){s.desvio=0;q.d=0;s.drag=false;erro("Rasgou a carne!");return}
   q.d=cl(q.d+(dx*ux+dy*uy)*G.lento,0,70);
   if(q.d>=70){s.i++;s.drag=false;acerto(900);G.prog=s.i/s.n}
  },
  step(){},
  draw(x,s){
   skin(x);s.L.forEach((q,i)=>{if(i<s.i)return sangue(x,q.x,q.y,18);
    sangue(x,q.x,q.y,30);const ux=Math.cos(q.a),uy=Math.sin(q.a),p=(t,l=0)=>({x:q.x+ux*(t+q.d)-uy*l,y:q.y+uy*(t+q.d)+ux*l});
    x.beginPath();[p(-28),p(8,9),p(34,2),p(10,-8)].forEach((v,j)=>j?x.lineTo(v.x,v.y):x.moveTo(v.x,v.y));x.fillStyle=i==s.i?"#c3ccd0":"#6f777b";x.fill();
    if(i==s.i){x.setLineDash([5,7]);line(x,[p(40),p(100)],G.med?"#7dff93":"rgba(255,255,255,.7)",3);x.setLineDash([])}});
  }},

 sufoco:{tempo:35,
  init(){return{v:0,hold:false,i:0,need:3+G.grav,alvo:.7,w:Math.max(.08,.14+G.n*.025-G.grav*.015)}},
  down(s){s.hold=true},
  up(s){if(!s.hold)return;s.hold=false;if(Math.abs(s.v-s.alvo)<=s.w/2){s.i++;acerto(520+s.i*90);G.prog=s.i/s.need;s.alvo=rnd(.5,.85)}else erro(s.v<s.alvo?"Pouco ar!":"Ar demais!")},
  step(s,dt){s.v=cl(s.v+(s.hold?.4+G.grav*.1:-.9)*dt,0,1)},
  draw(x,s){
   skin(x,"#8f7a78");for(const d of [-1,1]){
    const lobo=(k,c)=>{x.beginPath();x.ellipse(200+d*62,215,48*k,105*k,-d*.12,0,7);x.fillStyle=c;x.fill()};
    lobo(.55+s.v*.65,"rgba(190,85,95,.8)");x.setLineDash([6,6]);x.beginPath();x.ellipse(200+d*62,215,48*(.55+s.alvo*.65),105*(.55+s.alvo*.65),-d*.12,0,7);x.lineWidth=G.med?5:3;x.strokeStyle="#7dff93";x.stroke();x.setLineDash([])}
   line(x,[{x:200,y:40},{x:200,y:150},{x:165,y:190}],"#d9c3b4",16);line(x,[{x:200,y:150},{x:235,y:190}],"#d9c3b4",16);
  }},

 ombro:{tempo:30,
  init(){return{y:0,drag:false,i:0,need:1+G.grav,alvo:120,tol:12+G.n*3-G.grav*2}},
  down(s){s.drag=true},
  up(s){if(!s.drag)return;s.drag=false;if(Math.abs(s.y-s.alvo)<=Math.max(7,s.tol)){s.i++;acerto(600+s.i*120);G.prog=s.i/s.need;s.alvo=rnd(80,160)}else if(s.y>20)erro("Não encaixou!");s.y=0},
  move(s,dx,dy){if(!s.drag)return;if(dy>4.5){s.drag=false;s.y=0;erro("Puxou rápido demais!");return}s.y=cl(s.y+dy*G.lento,0,200)},
  step(){},
  draw(x,s){
   skin(x,"#a87b62");line(x,[{x:60,y:60},{x:175,y:95}],"#d8cdb0",24);circ(x,190,120,42,"#c9bc9c","#77684a",6);
   line(x,[{x:215,y:120+s.y},{x:240,y:250+s.y}],"#efe6cd",34);circ(x,213,115+s.y,27,"#efe6cd","#8b7b58",3);
   x.setLineDash([8,8]);line(x,[{x:250,y:115+s.alvo},{x:340,y:115+s.alvo}],"#7dff93",G.med?6:3);x.setLineDash([]);
  }},

 disparado:{tempo:30,
  init(){return{t:0,i:0,need:3+G.grav,per:1.7-G.grav*.15,tol:20+G.n*3-G.grav*2,choque:0,feito:-1}},
  x:(s,k)=>200+(k*s.per-s.t)*190,
  down(s){const k=Math.round(s.t/s.per);if(k!=s.feito&&Math.abs(this.x(s,k)-200)<=Math.max(10,s.tol)){s.feito=k;s.i++;s.choque=.25;acerto(300);G.prog=s.i/s.need}else erro("Choque fora de hora!")},
  step(s,dt){s.t+=dt;s.choque=Math.max(0,s.choque-dt)},
  draw(x,s){
   x.fillStyle="#04140c";x.fillRect(0,0,400,400);for(let i=0;i<=400;i+=25){line(x,[{x:i,y:0},{x:i,y:400}],"#0c2b1b",1);line(x,[{x:0,y:i},{x:400,y:i}],"#0c2b1b",1)}
   const k0=Math.floor(s.t/s.per)-2,p=[{x:-400,y:200}];for(let k=k0;k<k0+6;k++){const c=this.x(s,k);[[-40,200],[-22,180],[-10,215],[0,60],[10,260],[22,200]].forEach(q=>p.push({x:c+q[0],y:q[1]}))}p.push({x:800,y:200});
   line(x,p,"rgba(93,255,134,.25)",10);line(x,p,"#7dff93",3);line(x,[{x:200,y:30},{x:200,y:370}],"#ffcf4a",G.med?5:2);
   if(s.choque){x.fillStyle=`rgba(200,230,255,${s.choque*3})`;x.fillRect(0,0,400,400)}
  }},

 frio:{tempo:30,
  init(){return{q:0,p:{x:200,y:200},drag:false,dir:0,need:14+G.grav*4,i:0,curso:0}},
  down(s){s.drag=true},up(s){s.drag=false},
  move(s,dx,dy){
   if(!s.drag)return;s.p.x=cl(s.p.x+dx,60,340);s.p.y=cl(s.p.y+dy,80,320);
   s.q+=Math.abs(dx);const d=Math.sign(dx);if(d&&d!=s.dir){if(s.curso>55){s.i++;acerto(300+s.i*20);G.prog=s.i/s.need}s.dir=d;s.curso=0}s.curso+=Math.abs(dx)},
  step(s,dt){if(s.q/Math.max(dt,.01)>(G.med?1100:800)){erro("Está esfolando a pele!");s.q=0}s.q=0},
  draw(x,s){
   skin(x,"#8c8f9e");x.fillStyle=`rgba(215,105,60,${G.prog*.4})`;x.fillRect(0,0,400,400);
   for(let i=0;i<50*(1-G.prog);i++)circ(x,(i*83)%400,(i*137)%400,2,"rgba(230,245,255,.8)");
   
  }},

 parasita:{tempo:35,
  init(){return{t:rnd(0,9),p:{x:200,y:330},b:{x:200,y:200},drag:false,ok:0,need:4+G.grav,fora:0,r:24+G.n*3}},
  down(s){s.drag=true},up(s){s.drag=false},
  move(s,dx,dy){if(s.drag){s.p.x=cl(s.p.x+dx*G.lento,10,390);s.p.y=cl(s.p.y+dy*G.lento,10,390)}},
  step(s,dt){
   s.t+=dt*(.7+G.grav*.18);s.b={x:200+Math.sin(s.t*1.3)*110,y:200+Math.sin(s.t*2.1)*90};
   if(s.drag&&dist(s.p,s.b)<Math.max(16,s.r)){s.ok+=dt;s.fora=0}else if(s.ok>0){s.fora+=dt;if(s.fora>1.3){s.fora=0;s.ok=Math.max(0,s.ok-1);erro("Ele fugiu!")}}
   G.prog=s.ok/s.need},
  draw(x,s){
   skin(x);for(let i=6;i>=0;i--){const t=s.t-i*.09,px=200+Math.sin(t*1.3)*110,py=200+Math.sin(t*2.1)*90;circ(x,px,py,17-i,"rgba(70,25,35,.55)");circ(x,px-3,py-4,6-i*.6,"rgba(255,200,180,.35)")}
   if(G.med)circ(x,s.b.x,s.b.y,s.r,null,"#7dff93",2);
  }}
};

/* ---------- cenas finais ---------- */
function cena(x,g){
 const t=g.fim.t,sj=Math.min(5,g.err*2+3);
 if(!g.fim.won){const k=Math.min(1,t/2);
  x.fillStyle=`rgba(0,0,0,${k*.94})`;x.fillRect(0,0,400,400);x.globalAlpha=1-k;mao(x,220+k*170,230+k*190,sj,"aberta",0,1,t);x.globalAlpha=1;
  line(x,[{x:0,y:80},{x:400,y:80}],`rgba(255,70,60,${k})`,3);return}
 let u=t;
 if(g.tipo=="tiro"){
  if(t<1.5){x.fillStyle="rgba(0,0,0,.6)";x.fillRect(0,0,400,400);
   const pote=(ry,c)=>{x.beginPath();x.ellipse(200,310,110,ry,0,0,7);x.fillStyle=c;x.fill()};pote(48,"#c3ccd0");pote(34,"#59646a");
   const q=Math.min(1,t/.6),y=80+q*q*230-(t>.6?Math.abs(Math.sin((t-.6)*11))*40*Math.max(0,1.2-t):0);
   circ(x,200,y,11,"#b58a35","#3d2a0c",3);mao(x,205,80-Math.max(0,t-.4)*90,sj,"pinca",q<.2?1:0,1,t);
   if(t>.6&&!g.fim.tin){g.fim.tin=true;som("triangle",2600,2450,.5,.25);setTimeout(()=>som("triangle",3300,3200,.25,.12),170)}
   return}
  u=t-1.5}
 /* a mão enrola a atadura */
 const k=Math.min(1,u/2),volta=k*5,ang=volta*6.283,y=140+k*130;
 for(let i=0;i<Math.ceil(volta);i++){const fim=Math.min(1,volta-i),yy=150+i*17;line(x,[{x:70,y:yy+14},{x:70+260*fim,y:yy-12+40*(1-fim)*0}],"#8f897a",35);line(x,[{x:70,y:yy+14},{x:70+260*fim,y:yy+14-26*fim}],"#ece7da",31)}
 const px=200+Math.cos(ang)*(k<1?125:0),py=y+Math.sin(ang)*30;
 circ(x,px,py,24,"#ece7da","#8f897a",3);circ(x,px,py,8,"#b8b2a2");mao(x,px,py,sj,"aberta",0,1,u);
 if(k<1&&Math.floor(volta*2)!=g.fim.v){g.fim.v=Math.floor(volta*2);som("ar",1500,0,.22,.16)}
}

/* ---------- janela do jogo ---------- */
const FERR={sangramento:"Gaze",tiro:"Pinça",corte:"Agulha",fratura:"Tala",queimadura:"Algodão",mordida:"Bisturi",parada:"Mãos livres",torniquete:"Torniquete",veneno:"Seringa",estilhaco:"Pinça",sufoco:"Máscara de ar",ombro:"Mãos livres",disparado:"Desfibrilador",frio:"Mãos livres",parasita:"Pinça"};
const bandeja=t=>[FERR[t],...[...new Set(Object.values(FERR))].filter(f=>f!=FERR[t]).sort(()=>Math.random()-.5).slice(0,3)].sort(()=>Math.random()-.5);
function abertura(tipo,grav,f){
 if(matchMedia("(prefers-reduced-motion:reduce)").matches)return;
 const [nome,px,py]=LOCAIS[f?localDe(f):LOCAL_PADRAO[tipo]||"peito"];
 const el=document.createElement("div");el.className="med-abre g"+Math.min(3,grav);
 el.innerHTML=`<div class="ab-rx"><svg viewBox="0 0 200 320" style="transform-origin:${px/2}% ${py/3.2}%">${RX}<circle class="rx-dor" cx="${px}" cy="${py}" r="20"/><g class="ab-mira" style="transform-origin:${px}px ${py}px"><circle cx="${px}" cy="${py}" r="26"/><path d="M${px-38} ${py}h20M${px+18} ${py}h20M${px} ${py-38}v20M${px} ${py+18}v20"/></g></svg></div>
  <div class="ab-grao"></div><div class="ab-varre"></div><div class="ab-carga"><span>ANALISANDO PACIENTE</span><i></i></div><svg class="ab-ecg" viewBox="0 0 400 60" preserveAspectRatio="none"><path pathLength="1" d="M0 30h90l8-8 8 8h20l8 18 10-44 10 36 8-10h60l8-8 8 8h20l8 18 10-44 10 36 8-10h96"/></svg><div class="ab-foto">${ferida_(Math.min(3,grav))}</div>
  <div class="ab-titulo"><b>${TIPOS[tipo].l}</b><span>${f?C.E(C.P[f.who])+", ":"Treino, "}${nome.toLowerCase()}, ${GRAV[grav].toLowerCase()}</span></div><small>toque para pular</small>`;
 document.body.appendChild(el);
 const depois=(ms,fn)=>setTimeout(()=>el.isConnected&&fn(),ms);
 som("sawtooth",50,220,1.2,.12);
 [250,900,1450].forEach(t=>depois(t,tumtum));
 depois(1750,()=>{som("ar",2400,0,.5,.3);som("sine",120,30,.6,.5)});
 depois(3300,()=>el.remove());el.onclick=()=>el.remove();
}
function abrir(tipo,grav,ferida,opt={}){
 fechar();
 const me=C.master()?null:C.me();
 const como=C.master()?form.como||"0":null;
 const med=me?ehMedico(me):como=="leo";
 const sq=me?seqDe(me):[];
 let n=me?perito(me):med?4:+como;
 if(opt.self)n-=1;
 /* só o Léo sabe fazer isso direito */
 if(!med)n=Math.max(-1,n-1);
 if(sq.length)n-=1;
 /* estabilizar usa o jogo de pressão, mas mostra o nome do ferimento de verdade */
 const real=opt.estab&&ferida?ferida.tipo:tipo,nomeTela=(opt.estab?"Estabilizar: ":"")+TIPOS[real].l;
 const el=document.createElement("div");el.className="med-ov";el.setAttribute("role","dialog");el.setAttribute("aria-label",nomeTela);
 el.innerHTML=`<div class="med-box">
  <div class="med-top"><b>${ico(real,22)} ${nomeTela}</b><span>${ferida?C.E(C.P[ferida.who]):"Treino"} · ${GRAV[grav]}</span><button data-med="fechar" aria-label="Sair">×</button></div>
  <canvas class="med-ecg" width="400" height="54"></canvas>
  <div class="med-bar"><i></i></div>
  <div class="med-stage"><canvas class="med-cv" width="800" height="800"></canvas>
   <div class="med-blur"></div><div class="med-msg" aria-live="polite"></div>
   <div class="med-card"><p>${TIPOS[tipo].como}</p><b>Pegue a ferramenta certa</b><div class="med-bandeja">${bandeja(tipo).map(f=>`<button data-med="start" data-id="${f}">${f}</button>`).join("")}</div></div></div>
  <div class="med-bot"><span class="med-hud"></span>${med?`<button data-med="firme">Mão firme</button>`:""}</div>
 </div>`;
 document.body.appendChild(el);
 abertura(real,grav,ferida);
 if(me&&C.plain()[me]?.items.some(i=>i.n=="Analgésico"&&i.q>0))el.querySelector(".med-card").insertAdjacentHTML("beforeend",`<button data-med="analg">Dar analgésico (sem tremor nem susto)</button>`);
 G={tipo,grav,ferida,opt,med,total:JOGOS[tipo].tempo+(med?6:0),n:cl(n,-2,4),el,prog:0,err:0,maxErr:med?4:1+Math.max(0,Math.min(2,+(me?C.plain()[me]?.per?.medicina:como)||0)),ritmo:(med?1:1.2)+(sq.length?.15:0),treme:sq.includes("braco"),splat:[],shake:0,left:JOGOS[tipo].tempo+(med?6:0),lento:1,slow:0,inv:0,flash:0,msg:"",msgT:0,on:false,over:false,ecg:[],beat:0,x:el.querySelector(".med-cv").getContext("2d"),e:el.querySelector(".med-ecg").getContext("2d")};
 G.x.scale(2,2);G.s=JOGOS[tipo].init();
 const cv=el.querySelector(".med-cv");
 const pt=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*400,y:(e.clientY-r.top)/r.height*400}};
 let last=null,pid=null;
 cv.addEventListener("pointerdown",e=>{e.preventDefault();if(!G?.on||pid!=null)return;if(G.susto){G.inv=0;erro("Você se mexeu no susto!");G.susto=null;return}pid=e.pointerId;try{cv.setPointerCapture(pid)}catch(_){}last=pt(e);if(G.splat.some(q=>dist(q,last)<q.r+8)){G.limpa=true;return}G.ptr=last;if(G.respira){G.inv=0;erro("Ele está respirando!");return}G.segura=true;G.toque=1;ferramenta(OBJ[tipo]);JOGOS[tipo].down?.call(JOGOS[tipo],G.s,last)});
 cv.addEventListener("pointermove",e=>{if(!G?.on||e.pointerId!==pid)return;const p=pt(e);G.ptr=p;if(G.limpa){const d=dist(p,last);for(const q of G.splat)if(dist(q,p)<q.r+18)q.a-=d/110;G.splat=G.splat.filter(q=>q.a>0);last=p;return}if(G.susto){last=p;return}
  /* passos pequenos: um movimento rápido não atravessa paredes */
  const j=G.treme?5:0,dx=p.x-last.x+rnd(-j,j),dy=p.y-last.y+rnd(-j,j),k=Math.max(1,Math.ceil(Math.hypot(dx,dy)/6));
  for(let i=0;i<k&&G?.on;i++)JOGOS[tipo].move?.(G.s,dx/k,dy/k);
  last=p;checar()});
 const solta=e=>{if(e.pointerId!==pid)return;pid=null;if(G)G.segura=false;if(G?.limpa){G.limpa=false;return}if(G?.on){if(G.susto){G.s.hold=G.s.drag=false;return}JOGOS[tipo].up?.(G.s);checar()}};
 cv.addEventListener("pointerup",solta);cv.addEventListener("pointercancel",solta);
 cv.addEventListener("contextmenu",e=>e.preventDefault());
 let t0=performance.now();
 const g=G;
 if(ferida&&ferida.who!=me&&!opt.estab)transmitir(g);
 (function loop(t){
  if(G!==g)return;
  const real=Math.min(.05,Math.max(0,(t-t0)/1000));t0=t;
  if(g.slow>0){g.slow-=real;if(g.slow<=0)g.lento=1}
  if(g.on&&["sangramento","torniquete","corte","estilhaco","tiro"].includes(tipo)){g.jorro=(g.jorro??rnd(4,8))-real;if(g.jorro<=0){g.jorro=rnd(7,11);g.splat.push({x:rnd(60,340),y:rnd(60,340),r:rnd(22,32),a:1});som("ar",500,0,.2,.3)}}
  if(g.on){
   g.prox=(g.prox??rnd(5,10))-real;
   if(g.prox<=0&&!g.susto&&!g.calmo&&!g.ajuda){g.susto={t:0,txt:Math.random()<.5?"O paciente se mexeu! PARE!":"A luz piscou! PARE!"};g.prox=rnd(8,14);gemido();navigator.vibrate?.(200)}
  }
  if(g.susto){
   const u=g.susto;u.t+=real;g.inv-=real;g.msg=u.txt;g.msgT=.1;
   if(u.t>.6&&pid!=null&&!u.errou){u.errou=true;g.inv=0;erro("Não parou a tempo!")}
   if(u.t>1.6)g.susto=null;
  }
  if(g.on&&!g.susto){
   const dt=real*(g.slow>0?.5:1);
   g.inv-=real;g.left-=dt;
   if(!(g.respira&&tipo=="corte"))JOGOS[tipo].step(g.s,dt*g.ritmo);checar();
   if(g.on&&g.left<=0)fim(false,"O tempo acabou.");
  }
  g.flash-=real;g.msgT-=real;
  pintar(real);
  requestAnimationFrame(loop);
 })(t0);
}
function checar(){if(G?.on&&G.prog>=.999)fim(true)}
function pintar(dt){
 const g=G,x=g.x;
 x.clearRect(0,0,400,400);x.save();g.shake=Math.max(0,g.shake-dt);
 if(g.treme&&g.on&&!g.calmo&&!g.ajuda)x.translate(rnd(-3,3),rnd(-3,3));
 if(g.shake)x.translate(rnd(-9,9)*g.shake*3,rnd(-9,9)*g.shake*3);
 const resp=["corte","mordida","veneno"].includes(g.tipo);
 if(resp&&g.on&&!g.susto){g.ar=((g.ar||0)+dt)%4;g.respira=g.ar<1.6;if(g.respira){const z=1+Math.sin(g.ar/1.6*Math.PI)*.07;x.translate(200,200);x.scale(z,z);x.translate(-200,-200)}}
 if(!resp&&g.on){const z=1+Math.sin(g.t*2.2)*.012;x.translate(200,200);x.scale(z,z);x.translate(-200,-200)}
 JOGOS[g.tipo].draw(x,g.s);
 if(!g.fim){const q=g.s,T=g.tipo,w=T=="torniquete"?q.a:0;
  const alvo=T=="sangramento"?L(170,210):T=="corte"?JOGOS.corte.pos(q,Math.min(q.i,q.n-1)):T=="torniquete"?L(200+Math.cos(w)*100,200+Math.sin(w)*100):T=="veneno"?L(q.x,200):T=="estilhaco"&&q.L[q.i]?L(q.L[q.i].x+Math.cos(q.L[q.i].a)*q.L[q.i].d,q.L[q.i].y+Math.sin(q.L[q.i].a)*q.L[q.i].d):T=="parada"?L(190,200):T=="disparado"?L(280,270):T=="sufoco"?L(200,55):T=="ombro"?L(232,240+q.y):q.p||g.ptr||L(270,290);
  g.h=g.h||{...alvo};g.h.x+=(alvo.x-g.h.x)*.45;g.h.y+=(alvo.y-g.h.y)*.45;
  g.t=(g.t||0)+dt;g.toque=Math.max(0,(g.toque||0)-dt*4);g.forca=(g.forca||0)+((g.segura?1:0)-(g.forca||0))*.3;
  const a=Math.max(g.forca,g.toque),tr=g.maxErr-g.err<=1?4:0,foge=g.susto?40:0;
  mao(x,g.h.x+foge+rnd(-tr,tr),g.h.y+foge+rnd(-tr,tr),Math.min(5,g.err*2+Math.floor(g.prog*3)),OBJ[T],a,g.prog,g.t)}
 for(const q of g.splat){x.globalAlpha=Math.max(0,q.a??1);sangue(x,q.x,q.y,q.r*1.5);circ(x,q.x+q.r*.5,q.y+q.r,q.r*.3,"#5c0507");x.globalAlpha=1}
 x.restore();
 {const t=g.t||0,cx=200+Math.sin(t*.7)*22,l=x.createRadialGradient(cx,170,30,200,200,285);l.addColorStop(0,"rgba(255,236,200,.13)");l.addColorStop(.6,"rgba(0,0,0,0)");l.addColorStop(1,"rgba(0,8,10,.6)");x.fillStyle=l;x.fillRect(0,0,400,400);
  for(let i=0;i<22;i++)circ(x,(i*97+t*(4+i%5))%400,(i*53+Math.sin(t*.6+i)*14+400)%400,.6+i%3*.4,"rgba(255,240,215,.22)")}
 if(g.susto){x.fillStyle=`rgba(0,0,0,${g.susto.t%.5<.25?.75:.35})`;x.fillRect(0,0,400,400)}
 if(g.slow>0){x.fillStyle="rgba(60,120,255,.18)";x.fillRect(0,0,400,400)}
 if(g.flash>0){x.fillStyle=`rgba(200,20,20,${g.flash})`;x.fillRect(0,0,400,400)}
 if(g.fim){g.fim.t+=dt;cena(x,g);if(g.fim.t>=g.fim.dur&&!g.fim.ok){g.fim.ok=true;g.el.querySelector(".med-card").hidden=false}}
 if(resp&&g.on){x.fillStyle=g.respira?"#ffb02e":"#5dff86";x.font="700 17px monospace";x.textAlign="center";x.fillText(g.respira?"RESPIRANDO, ESPERE":"PEITO PARADO, AGORA",200,388)}
 /* monitor cardíaco: acelera a cada erro, fica reto se falhar */
 const bpm=78+g.err*24+(g.tipo=="parada"?0:g.grav*6);
 const antes=Math.floor(g.beat);g.beat+=dt*bpm/60;const f=g.beat%1;
 if(g.on){
  if(Math.floor(g.beat)>antes){tumtum();som("sine",g.err?1180:980,g.err?1175:975,.09,.05)}
 g.amb=(g.amb||0)-dt;if(g.amb<=0){g.amb=2;ambiente()}
  g.folego=(g.folego||0)-dt;if(g.folego<=0){g.folego=Math.max(1.1,3-g.err*.8-g.grav*.2);som("ar",g.err?1100:600,0,g.folego*.6,.05+g.err*.04)}
 }
 const morto=(g.over&&!g.won)||(g.tipo=="parada"&&g.prog<.3);
 g.ecg.push(morto?27:27+(f<.06?-8:f<.12?-22:f<.18?16:f<.3?-5:0));if(g.ecg.length>134)g.ecg.shift();
 const e=g.e;e.fillStyle="#06100a";e.fillRect(0,0,400,54);for(let i=0;i<400;i+=20)line(e,[{x:i,y:0},{x:i,y:54}],"#0f2a1a",1);
 line(e,g.ecg.map((y,i)=>({x:i*3,y})),g.err&&g.err>=g.maxErr-1?"#ff5a4a":"#5dff86",2);
 e.fillStyle="#cfe";e.font="700 13px monospace";e.textAlign="right";e.fillText(morto?"-- BPM":bpm+" BPM",394,15);
 const bl=g.el.querySelector(".med-blur");if(bl)bl.style.opacity=Math.min(1,g.err/g.maxErr*1.3);
 g.el.querySelector(".med-bar i").style.width=cl(g.prog,0,1)*100+"%";
 g.el.querySelector(".med-hud").textContent=`Tempo ${Math.ceil(Math.max(0,g.left))}s, chances ${Math.max(0,g.maxErr-g.err)}`;
 const m=g.el.querySelector(".med-msg");m.textContent=g.msgT>0?g.msg:"";
}
function fim(won,motivo){
 const g=G;if(!g||g.over)return;g.over=true;g.on=false;g.won=won;
 let txt;
 const nota=cl(1-g.err/g.maxErr,0,1);
 if(g.opt.estab){const id=g.ferida.id;if(won)C.txG(o=>({...o,feridas:(o.feridas||[]).map(q=>q.id==id?{...q,grav:gravDe(q),at:Date.now()+600000}:q)}));
  const c=g.el.querySelector(".med-card");c.innerHTML=`<h3>${won?"ESTABILIZADO":"NÃO SEGUROU"}</h3><button class="p" data-med="fechar">Fechar</button>`;c.hidden=false;return}
 if(!g.ferida)txt=won?"Treino concluído.":"Treino falhou.";
 else{
  const f=g.ferida,T=TIPOS[f.tipo],quem=C.P[f.who],me=C.me();
  /* 75% precisão, 25% rapidez */
  const desemp=.75*nota+.25*cl(g.left/g.total*2,0,1),dado=g.opt.dado||4;
  const pv=won?1+Math.round((dado-1)*desemp)+(g.med?2:0):g.err?0:-f.grav; /* quem errou já perdeu PV a cada erro */
  const total=pv-(g.perdido||0);
  txt=won?`${quem} recuperou ${pv} PV (${g.opt.nome}, desempenho ${Math.round(desemp*100)}%).`:`${quem} piorou.`;
  if(g.perdido)txt+=` Os erros tiraram ${g.perdido} PV.`;
  if(f.who!=me)txt+=` A ficha de ${quem} muda quando o site dele estiver aberto.`;
  const reg=`${T.l} tratado por ${C.P[me]}: ${won?"deu certo":"deu errado"}`;
  const ef=efeito(f.who,pv,reg,won?"":T.cond,won?T.cond:"");
  if(!won&&f.grav>=3)ef.seq=localDe(f);
  if(won&&nota<.5&&(T.cond=="sangrando"||f.tipo=="mordida")){ef.add="infectado";txt+=" A ferida infeccionou."}
  if(ef.seq)txt+=` Ficou com sequela: ${SEQ[ef.seq].toLowerCase()}.`;
  C.txG(o=>{
   const F=o.feridas||[];
   if(!F.some(q=>q.id==f.id))return"Esse ferimento já foi tratado.";
   const resto=won?F.filter(q=>q.id!=f.id):F;
   /* só tira a condição se não sobrar outro ferimento que cause a mesma */
   const outra=won&&resto.some(q=>q.who==f.who&&TIPOS[q.tipo].cond==T.cond);
   return{...o,prontuario:won?[...(o.prontuario||[]),{who:f.who,tipo:f.tipo,local:localDe(f),por:me,nota:Math.round(nota*100)}].slice(-20):o.prontuario||[],feridas:resto,cicatrizes:won&&!SEM_MARCA.includes(f.tipo)?[...cics(o),{id:f.id,who:f.who,tipo:f.tipo,local:localDe(f),at:Date.now()}]:cics(o),efeitos:[...(o.efeitos||[]),outra?{...ef,rem:""}:ef].slice(-40)};
  }).then(ok=>{if(ok){sync();C.logDiary?.("evento",`${reg} em ${quem} (${total>0?"+":""}${total} PV).`);
   const p=g.el.querySelector(".med-card p");if(f.who==me&&p)p.textContent+=` Seu PV agora: ${C.plain()[me].pv}.`}});
 }
 beep(won?988:110,won?.2:.6,.08);if(won)setTimeout(()=>beep(1318,.25,.08),160);
 const c=g.el.querySelector(".med-card");
 c.innerHTML=`<h3 class="${won?"ok":"red"}">${won?(nota==1?"PERFEITO!":"DEU CERTO"):"DEU ERRADO"}</h3><div class="med-nota">${!won?"F":nota==1?"S":nota>=.7?"A":nota>=.5?"B":"C"}</div><p>${motivo?motivo+" ":""}${txt}</p>
  <div class="row">${!g.ferida?`<button data-med="again">De novo</button>`:""}<button class="p g" data-med="fechar">Fechar</button></div>`;
 c.hidden=true;g.fim={t:0,won,dur:won?(g.tipo=="tiro"?3.9:2.4):2.3};
 if(!won)som("sine",985,980,2.2,.14);
}
function fechar(){document.querySelector(".med-abre")?.remove();if(!G)return;G.el.remove();G=null;C.draw()}

function tratar(id,itemId){
 const f=feridas().find(x=>x.id==id),me=C.me();if(!f||!me||C.master())return;
 if(f.who!=me&&!ehMedico(me))return C.say("Só o Léo pode tratar outra pessoa.");
 const d=C.plain()[me],it=d&&itensDe(d,f.tipo).find(i=>i.id==itemId);
 if(!it){C.say("Você não tem o item necessário.");return}
 const gv=gravDe(f);abrir(f.tipo,gv,{...f,grav:gv},{self:f.who==me,item:it.id,nome:it.n,dado:DADO[it.n]});
}

document.addEventListener("click",e=>{
 const k=e.target.closest?.('[data-med="cic"]');if(k&&C){const h=cics(C.grp()).find(h=>h.id==k.dataset.id);if(h){const el=document.createElement("button");el.className="med-close";el.innerHTML=`<img alt="Cicatriz" src="${close_({...h,cura:true},1)}"><b>${LOCAIS[h.local][0]}</b><span>Cicatriz de ${TIPOS[h.tipo].l.toLowerCase()}${h.at?", "+new Date(h.at).toLocaleDateString("pt-BR"):""}</span><small>Toque para fechar</small>`;el.onclick=()=>el.remove();document.body.appendChild(el)}}
 const z=e.target.closest?.('[data-med="close"],[data-med="sel"]');if(z){const f=feridas().find(f=>f.id==z.dataset.id);if(f&&(C.master()||f.visto))abreClose(f)}
 const b=e.target.closest?.("[data-med]");if(!b||!C)return;
 const a=b.dataset.med,id=b.dataset.id,m=C.master();
 if(a=="fechar")return G?.on&&G.ferida?fim(false,"Atendimento abandonado."):fechar();
 if(a=="analg"&&G){const me=C.me(),i=C.plain()[me]?.items.find(x=>x.n=="Analgésico"&&x.q>0);b.disabled=true;if(i){C.usar(me,i.id,"atendimento");G.calmo=true}return}
 if(a=="diag"){const f=feridas().find(x=>x.id==id);if(!f)return;if(b.dataset.item!=f.tipo){b.disabled=true;return C.say("Diagnóstico errado. Olhe os sintomas de novo.")}return C.txG(o=>({...o,feridas:o.feridas.map(q=>q.id==id?{...q,visto:true}:q)}))}
 if(a=="estab"){const f=feridas().find(x=>x.id==id),me=C.me();if(f&&(f.who==me||ehMedico(me)))abrir("sangramento",gravDe(f),{...f,grav:gravDe(f)},{estab:true});return}
 if(a=="start"&&G){
  /* o item só é gasto quando o atendimento começa de verdade */
  if(G.opt.item){
   const me=C.me(),i=C.plain()[me]?.items.find(x=>x.id==G.opt.item);
   if(!i){C.say("O item não está mais na mochila.");return fechar()}
   C.usar(me,G.opt.item,"atendimento");
  }
  G.opt.item=null; /* o item já foi gasto */
  if(id!=FERR[G.tipo]){b.disabled=true;G.inv=0;erro("Ferramenta errada!");return}
  G.on=true;G.el.querySelector(".med-card").hidden=true;return;
 }
 if(a=="firme"&&G?.on){G.slow=4;G.lento=.6;b.disabled=true;return}
 if(a=="sel"){marcado=id;return C.draw()}
 if(a=="go")return tratar(id,b.dataset.item);
 if(a=="tipo"){form.tipo=id;return C.draw()}
 if(a=="apply"){const ef=efeitos().find(x=>x.id==id);if(m&&ef)aplicar(ef);return}
 if(!m)return;
 if(a=="treino")return abrir(id,2,null);
 if(a=="again"&&G)return abrir(G.tipo,2,null);
 if(a=="curaseq")return C.modDe(id,d=>{delete d.sequela});
 if(a=="add"){
  const who=form.who||Object.keys(C.P)[0],grav=+form.grav,T=TIPOS[form.tipo];
  const f={id:C.uid(),who,tipo:form.tipo,grav,local:form.local,at:Date.now()};
  C.txG(o=>({...o,feridas:[...(o.feridas||[]),f].slice(-20),
   efeitos:T.cond?[...(o.efeitos||[]),efeito(who,0,"Ferimento novo",T.cond)].slice(-40):o.efeitos||[]}));
  C.say(`${C.P[who]} está ferido: ${T.l} (${GRAV[grav]}).`,3000);return;
 }
 if(a=="del")C.txG(o=>({...o,feridas:(o.feridas||[]).filter(x=>x.id!=id)}));
});
document.addEventListener("change",e=>{const k=e.target?.dataset?.medf;if(k=="piora"&&C.master())return C.txG(o=>({...o,piora:+e.target.value}));if(k)form[k]=e.target.value});

/* ---------- ao vivo: o paciente assiste e segura a dor ---------- */
const SINT={sangramento:"Sangue escorrendo sem parar",tiro:"Um furo redondo, sem saída",corte:"Pele aberta em linha reta",fratura:"Membro torto, estala ao mexer",queimadura:"Pele vermelha e com bolhas",mordida:"Marcas de dentes, cheiro ruim",parada:"Sem pulso, desacordado",torniquete:"Sangue vivo saindo em jatos",veneno:"Boca amarga, veias escuras",estilhaco:"Vários furos com pontas de metal",sufoco:"Lábios roxos, peito parado",ombro:"Ombro caído, braço solto",disparado:"Pulso rápido demais, suor frio",frio:"Tremedeira, pele cinzenta",parasita:"Algo se mexendo sob a pele"};
const banco=p=>C.db().doc(p),ler=async p=>{try{const r=await banco(p).get();return r.exists?r.data():null}catch(_){return null}};
function transmitir(g){let visto=null,quando=0;const t=setInterval(async()=>{
 const id=g.ferida.id;banco("med/vivo").set({n:Date.now(),id,who:g.ferida.who,por:C.me(),tipo:g.tipo,grav:g.grav,med:g.med,s:g.s,h:g.h||null,prog:g.prog,msg:g.msgT>0?g.msg:"",fim:g.over?(g.won?"Deu certo":"Deu errado"):""}).catch(()=>{});
 const a=await ler("med/aguenta");if(a&&a.id==id){if(visto!==null&&a.n!==visto)quando=Date.now();visto=a.n}else visto=0;
 g.ajuda=Date.now()-quando<2000;if(G!==g||g.over)clearInterval(t)},600)}
let V=null,ult=null,fechado="";
setInterval(async()=>{
 if(!C||G||C.master())return;const me=C.me();if(!V&&!feridas().some(f=>f.who==me))return;
 const d=await ler("med/vivo"),novo=d&&ult!==null&&d.n!==ult;if(d)ult=d.n;else ult=0;
 if(V){if(novo){V.d=d;V.q=Date.now()}else if(Date.now()-V.q>5000)sair();return}
 if(!novo||d.who!=me||d.fim||fechado==d.id)return;
 const el=document.createElement("div");el.className="med-ov";
 el.innerHTML=`<div class="med-box"><div class="med-top"><b>Ao vivo</b><span>${C.E(C.P[d.por])} está te tratando</span><button>×</button></div><div class="med-bar"><i></i></div><div class="med-stage"><canvas class="med-cv" width="800" height="800"></canvas><div class="med-msg"></div></div><button class="p med-segura">Segure para aguentar a dor</button></div>`;
 document.body.appendChild(el);const x=el.querySelector("canvas").getContext("2d");x.scale(2,2);
 const v=V={el,d,q:Date.now(),h:{x:270,y:290},t:0};
 el.querySelector(".med-top button").onclick=()=>{fechado=v.d.id;sair()};
 const b=el.querySelector(".med-segura");let k;const solta=()=>clearInterval(k);
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);solta();const vai=()=>{banco("med/aguenta").set({id:v.d.id,n:Date.now()}).catch(()=>{});navigator.vibrate?.(40)};vai();k=setInterval(vai,600)};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=solta;
 (function loop(){if(V!==v)return solta();const d=v.d;v.t+=1/60;
  G={med:d.med,prog:d.prog,grav:d.grav,quem:d.who,por:d.por};try{JOGOS[d.tipo].draw(x,d.s);const a=d.h||v.h;v.h.x+=(a.x-v.h.x)*.12;v.h.y+=(a.y-v.h.y)*.12;mao(x,v.h.x,v.h.y,2,OBJ[d.tipo],0,d.prog,v.t)}finally{G=null}
  el.querySelector(".med-bar i").style.width=cl(d.prog,0,1)*100+"%";el.querySelector(".med-msg").textContent=d.fim||d.msg;requestAnimationFrame(loop)})();
},700);
function sair(){V?.el.remove();V=null}

function init(ctx){
 C=ctx;
 const defs=document.getElementById("icons");
 if(defs)defs.insertAdjacentHTML("beforeend",'<symbol id="s-med" viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>');
}
return{init,view,sync,sequela,fechar,abertas:()=>C?minhas().length:0};
})();
