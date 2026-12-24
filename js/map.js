/* Sinal Morto (v37) — Mapa Tático 3.0 (SMMAP).
   - Grande escala configurável (padrão 28 km, estilo Boston inteira) + Viajar até aqui
   - Névoa de Guerra com pincel de Revelar (tirar névoa) e Cobrir (colocar névoa)
   - Áreas táticas (Horda, Contaminada, Facção, Segura) visíveis ou ocultas
   - Rotas multi-ponto (A → B → C) com salvamento no mapa
   - Vasculhar local por Inteligência (DT por item, rolagem no site ou manual do Mestre, "no chão" por jogador)
   - Clima e hora refletidos no mapa + Modo Tela Cheia + Ocultar nomes no zoom afastado + Esconder saqueados
   - Suporte a múltiplas camadas de mapa (Cidade / Interiores — pronto para o Mestre adicionar) */
var SMMAP=(()=>{
const AR=1672/941,DEF_KM=SMV.DEF.largura;
const COR=["#c0392b","#e08a1e","#2e7d32","#1565c0","#6a1b9a","#222222"];
const PST={ativo:"Ativo",limpo:"Saqueado",perigo:"Perigoso"};
const ZKINDS={
 horda:{l:"Área de Horda",c:"#d92b24"},
 contam:{l:"Zona Contaminada",c:"#4ca82e"},
 faccao:{l:"Território de Facção",c:"#8c3eb8"},
 segura:{l:"Perímetro Seguro",c:"#2b7ec4"}
};
const SYM={
 ponto:["Ponto","M12 8a4 4 0 100 8 4 4 0 000-8z"],
 perigo:["Perigo","M12 4l9 16H3zM12 10v5M12 17.5v.1"],
 ajuda:["Ajuda","M12 4v16M4 12h16"],
 base:["Abrigo","M4 11l8-7 8 7M6 10v10h12V10"],
 comida:["Comida","M7 3v7a2 2 0 004 0V3M9 3v18M17 3c-3 3-3 9 0 10v8"],
 agua:["Água","M12 3c4 6 6 8 6 12a6 6 0 01-12 0c0-4 2-6 6-12z"],
 arma:["Armas","M3 8h18v4h-8l-2 2H9l-2 6H4l2-8H3z"],
 inimigo:["Inimigos","M6 17a8 8 0 1112 0v3H6zM9 11v2M15 11v2"],
 saque:["Saque","M4 8h16v12H4zM4 8l3-4h10l3 4M10 12h4"],
 carro:["Veículo","M4 16v-4l2-5h12l2 5v4zM7 16v3M17 16v3M4 12h16"],
 alvo:["Objetivo","M6 21V3M6 4h12l-3 4 3 4H6"],
 duvida:["Suspeito","M9 9a3 3 0 115 2c-2 1-2 2-2 4M12 19v.1"],
 zumbi:["Zumbis",SMICON.T.zumbi],
 horda:["Horda",SMICON.T.horda],
 segura:["Zona segura",SMICON.T.segura],
 fuga:["Rota de fuga",SMICON.T.fuga],
 sinal:["Sinal de rádio",SMICON.T.sinal],
 medico:["Médico",SMICON.T.medico],
 gas:["Combustível",SMICON.T.gas]
};
const sym=k=>{const v=(SYM[k]||SYM.ponto)[1];return `<svg viewBox="0 0 24 24" aria-hidden="true">${v[0]=="<"?v:`<path d="${v}"/>`}</svg>`};

/* tabelas por tema para gerar saque escalonado por DT de Inteligência */
const SCAV_POOLS={
 casa:{l:"Casa",tiers:[
  {dc:10,pool:[["Feijão",1,2],["Água",1,2],["Biscoito seco",1,2],["Lata vazia (qualquer)",1,3],["Fósforos",1,2]]},
  {dc:15,pool:[["Sardinha em lata",1,2],["Café",1,1],["Bandagem",1,2],["Pilhas",1,2],["Cobertor",1,1]]},
  {dc:20,pool:[["Lanterna",1,1],["Faca de caça",1,1],["Bala 9mm",3,7],["Documento",1,1],["Analgésico",1,1]]}
 ]},
 mercado:{l:"Mercado",tiers:[
  {dc:10,pool:[["Água",1,3],["Feijão",1,3],["Biscoito seco",1,2],["Refrigerante",1,2]]},
  {dc:15,pool:[["Carne enlatada",1,2],["Atum em lata",1,2],["Milho em conserva",1,2],["Barra de cereal",2,4],["Pilhas",1,2]]},
  {dc:21,pool:[["Galão de água",1,1],["Leite em pó",1,2],["Chocolate",2,3],["Isqueiro",1,1],["Café",1,2]]}
 ]},
 farmacia:{l:"Farmácia",tiers:[
  {dc:10,pool:[["Bandagem",1,3],["Água",1,2],["Frasco vazio de antisséptico",1,2]]},
  {dc:16,pool:[["Antisséptico",1,2],["Analgésico",1,2],["Bandagem",2,3]]},
  {dc:22,pool:[["Kit médico",1,1],["Antibiótico",1,2],["Adrenalina",1,1],["Máscara de gás",1,1]]}
 ]},
 delegacia:{l:"Delegacia",tiers:[
  {dc:11,pool:[["Lanterna",1,1],["Chave",1,2],["Documento",1,1],["Bala .38",3,6]]},
  {dc:17,pool:[["Bala 9mm",5,12],["Bala .45",4,9],["Walkie-talkie",1,1],["Cadeado",1,1]]},
  {dc:23,pool:[["Pistola 9mm",1,1],["Cartucho calibre 12",4,8],["Revólver .38",1,1],["Gazuas",1,1]]}
 ]},
 oficina:{l:"Garagem",tiers:[
  {dc:10,pool:[["Fita adesiva",1,2],["Engrenagem",1,2],["Rolamento",1,2],["Pacote de 5 fios",1,2]]},
  {dc:16,pool:[["Bobina",1,2],["Capacitor",1,2],["Chave inglesa",1,1],["Pé de cabra",1,1],["Corda",1,1]]},
  {dc:22,pool:[["Galão de combustível",1,1],["Bateria",1,2],["Serra",1,1],["Pistão",1,1],["Válvula",1,2]]}
 ]},
 militar:{l:"Militar",tiers:[
  {dc:13,pool:[["Carne enlatada",1,2],["Bala 5.56",4,10],["Bandagem",1,2]]},
  {dc:18,pool:[["Bala 7.62",5,12],["Kit médico",1,1],["Máscara de gás",1,1],["Sensor",1,1]]},
  {dc:24,pool:[["Bala .308",3,8],["Binóculo",1,1],["Placa-mãe",1,1],["Chip de controle",1,1],["Adrenalina",1,1]]}
 ]}
};

const isPC=()=>matchMedia("(min-width:1000px)").matches;
let C=null,pins={},curMap="cidade",fil="",mapSearch="",zoom=isPC()?1:1.8,mp=null,vgF={};
let preview=false,hideDone=false,forceLabels=null,fullScr=false;
let mf={n:"",d:"",c:COR[0],i:"ponto",st:"ativo",hid:false};
/* modo de edição do mapa para o Mestre: pin | fog_rev | fog_cov | tzone | route */
let mTool="pin",fogR=12;
let tzSel=null,tzMove=false,tzKind="horda",tzR=14,tzLab="",tzHid=false;
let rulePts=[],rtName="",rtCol="#ffd76a";
/* formulário de Vasculhar local (INT) dentro do marcador */
let scItem="",scQty="1",scDc="11",scTo="",scWho="akira",scVal="",scBusy=false;
/* formulário de nova camada de mapa (só Mestre) */
let layF={name:"",img:"",scale:"0.2",hid:true};

const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const tmpl=n=>SMCAT.T.find(x=>x[0]==n);

/* ---------- camadas de mapa (Cidade + Interiores) ---------- */
function mapsOf(o){
 const g=o||(C?C.grp():{});
 const baseScale=SMV.cfg(g).largura;
 const city={id:"cidade",name:"Cidade",img:"img/mapa.webp",scaleKm:baseScale,hid:false,base:true};
 const extra=Array.isArray(g?.maps)?g.maps:[];
 return [city,...extra.filter(m=>m&&m.id&&m.id!="cidade")];
}
function curMapObj(o){
 const all=mapsOf(o),master=C?C.master():false;
 const found=all.find(m=>m.id==curMap&&(!m.hid||master));
 if(found)return found;
 curMap="cidade";
 return all[0];
}
const pinMapId=p=>(p&&p.map)||"cidade";

/* ---------- névoa de guerra (por mapa) ---------- */
function fogOf(mapId,o){
 const g=o||(C?C.grp():{});
 const f=(g?.mapFog||{})[mapId];
 return{on:!!f?.on,baseClear:!!f?.baseClear,strokes:Array.isArray(f?.strokes)?f.strokes:[]};
}
function isPointRevealed(mapId,x,y,o){
 const f=fogOf(mapId,o);
 if(!f.on)return true;
 let rev=!!f.baseClear;
 for(const s of f.strokes){
  const d=Math.hypot((x-s.x)*AR,y-s.y);
  if(d<=s.r/100)rev=(s.m!=="fog");
 }
 /* ao redor da posição do Grupo na cidade sempre fica visível */
 if(!rev&&mapId=="cidade"){
  const at=SMRX.getGroupAt&&SMRX.getGroupAt();
  if(at&&Math.hypot((x-at.x)*AR,y-at.y)<=0.075)rev=true;
 }
 return rev;
}

function addStroke(list,s){
 return [...list.filter(o=>Math.hypot((o.x-s.x)*AR,o.y-s.y)+o.r/100>s.r/100),s];
}
/* o que o grupo explorou fica revelado para sempre */
function explore(x,y){
 const f=fogOf("cidade");
 if(!f.on)return;
 C.saveG(o=>{const p=fogOf("cidade",o);return{...o,mapFog:{...(o.mapFog||{}),cidade:{...p,strokes:addStroke(p.strokes,{id:C.uid(),x,y,r:8,m:"rev"})}}}});
}

/* ---------- zonas táticas e rotas salvas (por mapa) ---------- */
function zonesOf(mapId,o){
 const g=o||(C?C.grp():{});
 return (Array.isArray(g?.mapZones)?g.mapZones:[]).filter(z=>(z.map||"cidade")==mapId);
}
function routesOf(mapId,o){
 const g=o||(C?C.grp():{});
 return (Array.isArray(g?.mapRoutes)?g.mapRoutes:[]).filter(r=>(r.map||"cidade")==mapId);
}

/* ---------- distância e tempo em grande escala (Boston ~28 km) ---------- */
function segDistKm(a,b,scaleKm){
 const dx=(b.x-a.x),dy=(b.y-a.y)/AR;
 return Math.hypot(dx,dy)*(scaleKm||DEF_KM);
}
function pathStats(pts,scaleKm){
 if(!pts||pts.length<2)return null;
 let km=0;
 for(let i=1;i<pts.length;i++)km+=segDistKm(pts[i-1],pts[i],scaleKm);
 const grp=C?C.grp():{},storm=grp.clima=="tempestade",cfg=SMV.cfg(grp);
 const wxMul=storm?1.35:1;
 const v=SMV.ativo(grp),vi=SMV.veic(v||{});
 const walk=SMV.trajeto(km/cfg.pe*wxMul,cfg.hPe);
 const gm=typeof SMGAR!="undefined"?SMGAR.estrada():null;
 const car=SMV.trajeto(km/((vi.tipo=="moto"?cfg.moto:cfg.carro)*(gm?gm.pot:1))*wxMul,cfg.hDir);
 const kmTxt=km<1?`${Math.round(km*1000)} m`:`${km.toFixed(1).replace(".",",")} km`;
 const litros=km/(vi.kml*(gm?gm.conf:1));
 return{
  km,kmTxt,storm,litros,litrosTxt:SMV.num(litros)+" L",
  veiculo:v?vi.l:"Veículo",
  walk,car,walkTxt:walk.txt,carTxt:car.txt
 };
}

/* ---------- helpers de pinos e câmera ---------- */
function setPins(next){pins=next||{}}
function savePin(k,p){pins[k]=p;C.draw();C.enq(()=>C.db().doc("pins/"+k).set(p))}
function center(p){
 const b=document.querySelector("#mapbox");
 if(b&&p){
  b.scrollLeft=p.x*b.scrollWidth-b.clientWidth/2;
  b.scrollTop=p.y*b.scrollHeight-b.clientHeight/2;
  b.scrollIntoView({block:"nearest"});
 }
}
function applyZoom(nz){
 const bx=document.querySelector("#mapbox"),mpEl=bx&&bx.querySelector(".map");
 nz=C.clamp(nz,1,8);
 if(bx&&mpEl&&Math.abs(nz-zoom)>.01){
  const cx=(bx.scrollLeft+bx.clientWidth/2)/Math.max(1,bx.scrollWidth);
  const cy=(bx.scrollTop+bx.clientHeight/2)/Math.max(1,bx.scrollHeight);
  zoom=nz;mpEl.style.width=(zoom*100)+"%";mpEl.style.setProperty("--z",zoom);
  mpEl.classList.toggle("map-compact",forceLabels===null?zoom<=1.55:!forceLabels);
  bx.scrollLeft=Math.max(0,cx*bx.scrollWidth-bx.clientWidth/2);
  bx.scrollTop=Math.max(0,cy*bx.scrollHeight-bx.clientHeight/2);
  const zLbl=document.getElementById("mp-zl");if(zLbl)zLbl.textContent=zoom.toFixed(1)+"×";
  return true;
 }
 zoom=nz;return false;
}

/* ---------- vasculhar ativo (para badge/banner na Mochila do jogador) ---------- */
function openScavPinsForPlayer(pid){
 if(!pid)return[];
 return Object.entries(pins).filter(([,p])=>!p.del&&!p.hid&&p.scavOn&&isPointRevealed(pinMapId(p),p.x,p.y)&&Array.isArray(p.scav)&&p.scav.some(x=>x.q>0&&(!x.to||x.to==pid)));
}
function openScavBanner(pid){
 if(!C||C.master()||!pid)return "";
 const list=openScavPinsForPlayer(pid);
 if(!list.length)return "";
 const [k,p]=list[0];
 const myRoll=p.rolls?.[pid];
 const found=myRoll?(p.scav||[]).filter(x=>x.q>0&&(!x.to||x.to==pid)&&myRoll.r>=x.dc).length:0;
 const txt=myRoll
  ?(found?`${p.n}: ${found} ${found==1?"item no chão":"itens no chão"} (INT ${myRoll.r})`:`${p.n}: vasculhado (INT ${myRoll.r})`)
  :`Local p/ vasculhar: ${p.n} (teste de INT)`;
 return `<button class="notif loot" data-mp="goscav" data-id="${C.E(k)}"><i>●</i><span class="g">${C.E(txt)}</span><b>Abrir</b></button>`;
}

/* ---------- camada SVG de Névoa de Guerra ---------- */
function fogLayer(mapId,master){
 const f=fogOf(mapId);
 if(!f.on)return "";
 const at=mapId=="cidade"&&SMRX.getGroupAt?SMRX.getGroupAt():null;
 const baseFill=f.baseClear?"black":"white"; /* na máscara: branco = coberto por névoa, preto = revelado */
 const shapes=f.strokes.map(s=>`<ellipse cx="${s.x*100}" cy="${s.y*100}" rx="${s.r/AR}" ry="${s.r}" fill="${s.m=="fog"?"white":"black"}"/>`).join("");
 const grpHole=at?`<ellipse cx="${at.x*100}" cy="${at.y*100}" rx="${7.5/AR}" ry="7.5" fill="black"/>`:"";
 const mid="fogm-"+mapId.replace(/[^a-z0-9]/gi,"");
 return `<svg class="mp-fog${master&&!preview?" master":""}${master&&preview?" preview":""}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  <defs>
   <filter id="${mid}-b" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation=".5 .9"/></filter>
   <radialGradient id="${mid}-n"><stop offset="0" stop-color="#4a5058" stop-opacity=".55"/><stop offset="1" stop-color="#4a5058" stop-opacity="0"/></radialGradient>
   <pattern id="${mid}-p" width="23" height="31" patternUnits="userSpaceOnUse"><ellipse cx="7" cy="9" rx="8" ry="10" fill="url(#${mid}-n)"/><ellipse cx="17" cy="22" rx="6" ry="9" fill="url(#${mid}-n)"/></pattern>
   <mask id="${mid}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect x="-5" y="-5" width="110" height="110" fill="${baseFill}"/><g filter="url(#${mid}-b)">${shapes}${grpHole}</g></mask>
  </defs>
  <g mask="url(#${mid})"><rect width="100" height="100" fill="#14171b"/><rect width="100" height="100" fill="url(#${mid}-p)"/></g>
 </svg>`;
}

/* ---------- camada de Zonas Táticas ---------- */
function zonesLayer(mapId,master){
 const list=zonesOf(mapId).filter(z=>(!z.hid||master)&&(master||isPointRevealed(mapId,z.x,z.y)));
 return list.map(z=>{
  const k=ZKINDS[z.kind]||ZKINDS.horda;
  const st=`left:${z.x*100}%;top:${z.y*100}%;width:${2*z.r/100/AR*100}%;height:${2*z.r}%;--zc:${k.c}`;
  return `<div class="tz${z.id==tzSel?" sel":""}${master&&mTool=="tzone"?" hit":""}${z.hid?" tz-hid":""}${z.kind=="horda"?" tz-horda":""}" data-mp="tzsel" data-id="${C.E(z.id)}" style="${st}"><b>${z.hid?"[OCULTO] ":""}${C.E(z.label||k.l)}</b></div>`;
 }).join("");
}

/* ---------- camada de Rotas (salvas + régua ativa) ---------- */
function routesLayer(mapId){
 const saved=routesOf(mapId);
 const lines=[];
 for(const r of saved){
  if(!Array.isArray(r.pts)||r.pts.length<2)continue;
  const pts=r.pts.map(p=>`${p.x*100},${p.y*100}`).join(" ");
  lines.push(`<polyline points="${pts}" stroke="${C.E(r.c||"#ffd76a")}" stroke-width=".55" stroke-dasharray="1.8 1" fill="none"/>`);
 }
 if(rulePts.length>=2){
  const pts=rulePts.map(p=>`${p.x*100},${p.y*100}`).join(" ");
  lines.push(`<polyline points="${pts}" stroke="${C.E(rtCol)}" stroke-width=".75" stroke-dasharray="1.4 .9" fill="none"/>`);
 }
 if(!lines.length)return "";
 return `<svg class="mp-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines.join("")}</svg>`;
}

/* ---------- seção de Vasculhar Local (INT) dentro do card do marcador ---------- */
function scavBlock(pinId,sp){
 const master=C.master(),me=C.me(),P=C.P,E=C.E,N=C.N;
 const items=(sp.scav||[]).filter(x=>x.q>0);
 const rolls=sp.rolls||{};

 if(!master){
  if(!sp.scavOn)return "";
  const myRoll=me?rolls[me]:null;
  const visible=myRoll?items.filter(x=>(!x.to||x.to==me)&&myRoll.r>=x.dc):[];
  return `<div class="mp-scav-box">
   <div class="row"><div class="lab g"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-search"/></svg> Vasculhar local (INT)</div>${myRoll?`<span class="tag ok">Rolagem: ${myRoll.r}</span>`:`<span class="tag gold">DISPONÍVEL</span>`}</div>
   ${!myRoll
    ?`<p class="dim" style="margin:4px 0 8px">Faça um teste de <b>Inteligência</b> para vasculhar o local e ver o que você encontra no chão.</p>
      <button class="p" data-mp="scavroll" data-id="${E(pinId)}" style="width:100%"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-dice"/></svg> Vasculhar agora (d20 + INT)</button>`
    :`<p class="dim" style="margin:4px 0 6px">Seu teste: d20 ${myRoll.d}${myRoll.mod>=0?" + "+myRoll.mod:" − "+Math.abs(myRoll.mod)} = <b>${myRoll.r}</b></p>
      ${visible.length?visible.map(x=>`<div class="it">${C.ic(x.item)}<div class="g"><b>${E(x.item.n)}</b> <span class="tag">×${N(x.q)}</span> <span class="tag">DT ${x.dc}</span><br><span class="dim">${N(x.item.s)} slot${x.item.s==1?"":"s"}</span>${x.item.desc?`<div class="it-desc">${E(x.item.desc)}</div>`:""}</div><div class="col">${x.q>1?`<button class="p" data-mp="scavpick" data-id="${E(pinId)}|${E(x.id)}|1">Pegar 1</button><button data-mp="scavpick" data-id="${E(pinId)}|${E(x.id)}|all">Pegar ×${N(x.q)}</button>`:`<button class="p" data-mp="scavpick" data-id="${E(pinId)}|${E(x.id)}|1">Pegar</button>`}</div></div>`).join("")
       :`<p class="dim">Você vasculhou o local, mas não encontrou nada ao alcance dessa rolagem.</p>`}`}
  </div>`;
 }

 /* Visão do Mestre: gera, edita DTs, libera para mesa, ou aplica rolagem de cada jogador! */
 const models=C.allModels?C.allModels():[];
 const rollSummary=Object.entries(rolls).map(([k,v])=>`<span class="tag">${E(P[k]||k)}: <b>${v.r}</b> <button type="button" data-mp="scavrst" data-id="${E(pinId)}|${k}" aria-label="Resetar">×</button></span>`).join(" ");

 return `<details class="m-list mp-scav-m" data-dk="mp-scav"><summary>Vasculhar local por INT (${items.length} itens · ${sp.scavOn?"ABERTO":"Fechado"})</summary>
  <div class="row" style="margin-top:8px">
   <button class="${sp.scavOn?"p":""} g" data-mp="scavtog" data-id="${E(pinId)}">${sp.scavOn?"Vasculhar: ABERTO p/ jogadores":"Abrir p/ jogadores vasculharem"}</button>
  </div>
  <div class="lab" style="font-size:11px;margin-top:8px">Gerar itens por DT automaticamente</div>
  <div class="chips">${Object.entries(SCAV_POOLS).map(([k,v])=>`<button data-mp="scavgen" data-id="${E(pinId)}|${k}">+ ${E(v.l)}</button>`).join("")}</div>

  <div class="lab" style="font-size:11px;margin-top:6px">Adicionar item manual com DT</div>
  <select data-sc="item" aria-label="Item para esconder"><option value="">Escolher item do catálogo…</option>${models.map(m=>`<option value="${E(m.id)}" ${scItem==m.id?"selected":""}>${E(m.n)} (${N(m.s)} sl)</option>`).join("")}</select>
  <div class="row">
   <input data-sc="qty" inputmode="numeric" placeholder="Qtd" value="${E(scQty)}">
   <input data-sc="dc" inputmode="numeric" placeholder="DT (ex.: 11)" value="${E(scDc)}">
   <select data-sc="to" aria-label="Quem pode achar">${[["","Qualquer um"],...Object.entries(P).map(([k,v])=>[k,"Só "+v])].map(([v,l])=>`<option value="${v}" ${scTo==v?"selected":""}>${E(l)}</option>`).join("")}</select>
  </div>
  <button class="p" data-mp="scavadd" data-id="${E(pinId)}" style="width:100%;margin-top:4px">Esconder neste local</button>

  <div class="lab" style="font-size:11px;margin-top:10px">Liberar chão para um jogador (dado físico ou site)</div>
  <div class="chips">${Object.keys(P).map(k=>`<button data-mp="scwho" data-id="${k}" class="${scWho==k?"on":""}">${E(P[k])}</button>`).join("")}</div>
  <div class="row">
   <input data-sc="val" inputmode="numeric" placeholder="Valor tirado (ex.: 18)" value="${E(scVal)}">
   <button class="p" data-mp="scavset" data-id="${E(pinId)}">Aplicar</button>
   <button data-mp="scavmroll" data-id="${E(pinId)}">Rolar INT</button>
  </div>
  ${rollSummary?`<div class="cond-tags" style="margin-top:6px">${rollSummary}</div>`:""}

  <div class="lab" style="font-size:11px;margin-top:10px">Itens escondidos neste local (${items.length})</div>
  ${items.length?[...items].sort((a,b)=>a.dc-b.dc).map(x=>`<div class="cod"><div class="g"><b>${N(x.q)}× ${E(x.item.n)}</b> <span class="tag gold">DT ${x.dc}</span>${x.to?` <span class="tag sec-tag">SÓ ${E(P[x.to]||x.to)}</span>`:""}</div><button class="mini-b" data-mp="scavdel" data-id="${E(pinId)}|${E(x.id)}">×</button></div>`).join("")
   :`<p class="dim" style="font-size:12px">Nenhum item configurado aqui ainda.</p>`}
 </details>`;
}

/* ---------- ferramentas do Mestre no Mapa ---------- */
function masterToolsCard(mapObj){
 const E=C.E,f=fogOf(mapObj.id),zList=zonesOf(mapObj.id),zCur=zList.find(x=>x.id==tzSel);
 const allMaps=mapsOf();
 const scaleVal=mapObj.scaleKm||DEF_KM;
 return `<div class="card mp-mcard">
  <div class="row"><div class="lab g">Ferramentas do Mestre · ${E(mapObj.name)}</div><span class="tag">${scaleVal<1?Math.round(scaleVal*1000)+" m":scaleVal+" km"}</span></div>
  <div class="chips" style="margin-top:6px">
   ${[["pin","Marcar"],["fog_rev","Tirar névoa"],["fog_cov","Pôr névoa"],["tzone","Área tática"],["route","Rota"]].map(([k,l])=>`<button data-mp="tool" data-id="${k}" class="${mTool==k?"on":""}">${l}</button>`).join("")}
  </div>
  ${f.on?`<button data-mp="preview" class="${preview?"p":""}" style="width:100%;margin-top:6px">${preview?"Voltar à visão do Mestre":"Ver como os jogadores veem"}</button><p class="dim" style="font-size:12px;margin:4px 0 0">${preview?"Assim o mapa aparece para a mesa.":"Para você a névoa é transparente. Para os jogadores ela cobre tudo."}</p>`:""}
  ${mTool=="fog_rev"||mTool=="fog_cov"?`<div class="mp-sub">
   <div class="row"><button class="${f.on?"p":""} g" data-mp="fogtog">${f.on?"Névoa de exploração: ATIVA":"Ativar névoa de exploração"}</button><button data-mp="fogundo" ${f.strokes.length?"":"disabled"}>Desfazer</button></div>
   <label class="dim" style="display:block;margin-top:6px;font-size:12px">Raio do pincel: <b id="mp-fr">${fogR}%</b> · toque no mapa para ${mTool=="fog_rev"?"revelar":"cobrir com névoa"}</label>
   <input type="range" min="4" max="35" value="${fogR}" data-mpr="fogr">
   <div class="row"><button class="g" data-mp="fogall">Cobrir tudo</button><button class="g" data-mp="fogclr">Revelar tudo</button></div>
  </div>`:""}
  ${mTool=="tzone"?`<div class="mp-sub">
   <p class="dim" style="margin:0 0 6px;font-size:12px">Toque no mapa para criar uma área tática (ou toque numa existente para editar/mover).</p>
   <div class="chips">${Object.entries(ZKINDS).map(([k,v])=>`<button data-mp="tzk" data-id="${k}" class="${(zCur?zCur.kind:tzKind)==k?"on":""}">${E(v.l)}</button>`).join("")}</div>
   <input data-tz="lab" maxlength="36" placeholder="Rótulo da área (opcional, ex.: Horda do Porto)" value="${E(zCur?zCur.label||"":tzLab)}">
   <label class="dim" style="font-size:12px">Raio da área: <b id="mp-tzr">${zCur?zCur.r:tzR}%</b></label>
   <input type="range" min="4" max="40" value="${zCur?zCur.r:tzR}" data-mpr="tzr">
   <label class="chk"><input type="checkbox" data-tzc="hid" ${(zCur?zCur.hid:tzHid)?"checked":""}> Área oculta (só o Mestre vê)</label>
   ${zCur?`<div class="row"><button data-mp="tzmv">${tzMove?"Toque no mapa":"Mover"}</button><button data-mp="tzdel">Apagar</button><button data-mp="tzno">Fechar</button></div>`:""}
  </div>`:""}
  <details class="m-list" data-dk="mp-cfg" style="margin-top:6px"><summary>Medidas do mapa e Camadas (${allMaps.length})</summary>
   ${mapObj.id=="cidade"?measuresForm():`<div class="lab" style="font-size:11px;margin-top:6px">Largura total deste mapa (km)</div>
   <div class="chips">${[[0.05,"50 m"],[0.2,"200 m"],[0.5,"500 m"],[1,"1 km"],[5,"5 km"]].map(([v,l])=>`<button data-mp="scset" data-id="${v}" class="${Math.abs(scaleVal-v)<.01?"on":""}">${l}</button>`).join("")}</div>`}
   <div class="lab" style="font-size:11px;margin-top:8px">Camadas de mapa (Cidade / Interiores)</div>
   ${allMaps.map(m=>`<div class="cod"><div class="g"><b>${E(m.name)}</b> ${m.id==curMap?'<span class="tag gold">ATIVO</span>':""}${m.hid?' <span class="tag sec-tag">SÓ MESTRE</span>':""}<br><span class="dim" style="font-size:11px">${E(m.img)} · ${m.scaleKm<1?Math.round(m.scaleKm*1000)+" m":m.scaleKm+" km"}</span></div>
    <button class="mini-b" data-mp="msel" data-id="${E(m.id)}">Abrir</button>
    ${!m.base?`<button class="mini-b" data-mp="mhid" data-id="${E(m.id)}">${m.hid?"Liberar":"Ocultar"}</button><button class="mini-b" data-mp="mdel" data-id="${E(m.id)}">×</button>`:""}</div>`).join("")}
   <div class="lab" style="font-size:11px;margin-top:8px">Adicionar mapa interior / extra</div>
   <input data-lay="name" maxlength="32" placeholder="Nome (ex.: Hospital — 1º Andar)" value="${E(layF.name)}">
   <div class="row">
    <input class="g" data-lay="img" maxlength="120" placeholder="Arquivo em img/ (ex.: img/hospital.webp)" value="${E(layF.img)}">
    <input data-lay="scale" style="max-width:84px" inputmode="decimal" placeholder="km (0,2)" value="${E(layF.scale)}">
   </div>
   <label class="chk"><input type="checkbox" data-layc="hid" ${layF.hid?"checked":""}> Começar oculto (só o Mestre vê)</label>
   <button class="p" data-mp="maddlay" style="width:100%;margin-top:4px">Adicionar camada de mapa</button>
  </details>
 </div>`;
}

const VG=[["largura","Largura do mapa, ponta a ponta (km)"],["pe","A pé (km/h)"],["hPe","Horas andando por dia"],["carro","Carro (km/h)"],["moto","Moto (km/h)"],["hDir","Horas dirigindo por dia"],["galao","Litros em 1 galão"]];
function crossing(){
 const c=SMV.cfg(C.grp()),lo=SMV.trajeto(c.largura/c.pe,c.hPe),ns=SMV.trajeto(c.largura/AR/c.pe,c.hPe);
 return{lo,ns,short:c.largura/AR/c.pe/c.hPe<5};
}
function measuresForm(){
 const c=SMV.cfg(C.grp()),x=crossing();
 return `<p style="margin:8px 0 4px;font-size:12.5px">De ponta a ponta a pé: <b>${x.lo.txt}</b> (oeste → leste) · <b>${x.ns.txt}</b> (norte → sul).</p>
  ${x.short?`<p class="red" style="margin:0 0 4px;font-size:12px">Atenção: tem travessia com menos de 5 dias a pé.</p>`:""}
  <div class="vg-grid">${VG.map(([k,l])=>`<label>${l}<input data-vg="${k}" inputmode="decimal" value="${C.E(vgF[k]??String(c[k]).replace(".",","))}"></label>`).join("")}</div>
  <div class="row"><button class="p g" data-mp="vgsave">Salvar medidas</button><button data-mp="vgdef">Voltar ao padrão</button></div>`;
}

/* régua desenhada por cima da antiga, sempre na escala atual */
function scaleBar(km){
 const len=[200,100,50,25,20,10,5].find(n=>n/km<=.24)||5;
 return `<div class="mp-scale" aria-hidden="true"><i style="width:${(len/km/.292*100).toFixed(2)}%"></i><span>${len} km</span></div>`;
}

function listHtml(visPins){
 const E=C.E,nq=SMICON.norm(mapSearch);
 const filtered=visPins.filter(([,p])=>!nq||SMICON.norm(p.n).includes(nq)||SMICON.norm(p.d||"").includes(nq)||SMICON.norm((SYM[p.i]||SYM.ponto)[0]).includes(nq));
 if(!filtered.length)return `<p class="dim">${nq?`Nenhum local encontrado para "${E(mapSearch)}".`:"Nenhum local marcado."}</p>`;
 return filtered.map(([k,p])=>{
  const st=p.st||"ativo";
  return `<div class="cod${st=="limpo"?" mp-done":""}"><span class="dot" style="background:${COR.includes(p.c)?p.c:COR[0]}">${sym(p.i)}</span><div class="g"><b${st=="limpo"?' style="text-decoration:line-through;opacity:.7"':""}>${E(p.n)}</b>${p.hid?' <span class="tag sec-tag">OCULTO</span>':""}${p.scavOn?' <span class="tag gold">VASCULHAR</span>':""}${st=="limpo"?' <span class="tag">SAQUEADO</span>':st=="perigo"?' <span class="tag red">PERIGO</span>':""}${p.d?`<br><span class="dim" style="font-size:11.5px">${E(p.d.slice(0,65))}${p.d.length>65?"…":""}</span>`:""}</div><button data-mp="pgo" data-id="${E(k)}">Ver</button></div>`;
 }).join("");
}

function view(){
 const master=C.master(),me=C.me(),P=C.P,E=C.E,grp=C.grp();
 const mapObj=curMapObj(grp),mapId=mapObj.id,scaleKm=mapObj.scaleKm||DEF_KM;
 const allMaps=mapsOf(grp).filter(m=>!m.hid||master);
 const grpAt=mapId=="cidade"&&SMRX.getGroupAt?SMRX.getGroupAt():null;

 const allVis=Object.entries(pins).filter(([,p])=>{
  if(!p||p.del)return false;
  if(pinMapId(p)!=mapId)return false;
  if(p.hid&&!master)return false;
  if(!master&&!isPointRevealed(mapId,p.x,p.y,grp))return false;
  if(hideDone&&(p.st||"ativo")=="limpo")return false;
  return true;
 });
 const L=allVis.filter(([,p])=>!fil||(p.i||"ponto")==fil);
 const sp=mp&&mp.id&&pins[mp.id]&&(!pins[mp.id].hid||master)?pins[mp.id]:null;
 const mine=p=>master||p.by==me;
 const compactLabels=forceLabels===null?zoom<=1.55:!forceLabels;
 const savedRoutes=routesOf(mapId,grp);

 /* tempo/clima no mapa */
 const h=typeof grp.hora==="number"?grp.hora:14,cl=C.CLIMAS[grp.clima]?grp.clima:"limpo";
 const envBadge=`<span class="mp-env">${C.fmtH(h)} · ${E(C.CLIMAS[cl])}</span>`;
 const nightGlow=grpAt?` style="--gx:${(grpAt.x*100).toFixed(1)}%;--gy:${(grpAt.y*100).toFixed(1)}%"`:"";

 let form="";
 if(mp&&(!mp.id||mp.edit)){
  form=`<div class="card editing"><div class="lab">${mp.id?"Editar marcador":"Novo marcador"}</div>
   <input data-m="n" maxlength="40" placeholder="Nome do local" value="${E(mf.n)}">
   <textarea data-m="d" maxlength="300" rows="2" placeholder="Anotação (opcional)">${E(mf.d)}</textarea>
   <div class="chips">${Object.entries(PST).map(([k,l])=>`<button data-mp="pst" data-id="${k}" class="${(mf.st||"ativo")==k?"on":""}">${l}</button>`).join("")}</div>
   ${master?`<label class="chk"><input type="checkbox" data-mc="hid" ${mf.hid?"checked":""}> Oculto (só o Mestre vê até revelar)</label>`:""}
   <div class="syms">${Object.entries(SYM).map(([k,v])=>`<button data-mp="sym" data-id="${k}" class="${mf.i==k?"on":""}">${sym(k)}<span>${v[0]}</span></button>`).join("")}</div>
   <div class="chips">${COR.map(c=>`<button class="sw ${mf.c==c?"sel":""}" data-mp="cor" data-id="${c}" style="background:${c}" aria-label="Cor"></button>`).join("")}</div>
   <div class="row"><button class="p g" data-mp="psave">Salvar</button><button data-mp="pno">Cancelar</button></div></div>`;
 }else if(sp&&!sp.del){
  const st=sp.st||"ativo";
  const distFromGrp=grpAt?pathStats([grpAt,sp],scaleKm):null;
  const travelBar=master&&mapId=="cidade"?`<div class="mp-travel">
   <div class="lab" style="font-size:11px;margin-bottom:4px">Viajar com o Grupo até ${E(sp.n)}</div>
   <div class="chips" style="padding-bottom:2px">
    ${distFromGrp?`<button class="p" data-mp="trv" data-id="${E(mp.id)}|walk"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-walk"/></svg> A pé (${distFromGrp.walkTxt} · ${distFromGrp.kmTxt})</button>`:""}
    ${distFromGrp?`<button data-mp="trv" data-id="${E(mp.id)}|car"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-car"/></svg> ${distFromGrp.veiculo} (${distFromGrp.carTxt}${SMV.ativo(grp)?" · "+distFromGrp.litrosTxt:""})</button>`:""}
    <button data-mp="trv" data-id="${E(mp.id)}|0"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-map"/></svg> Só mover (0h)</button>
   </div></div>`:"";
  form=`<div class="card"><div class="row"><div class="lab g" style="color:${COR.includes(sp.c)?sp.c:COR[0]}">${E(sp.n)}</div>${sp.hid?'<span class="tag sec-tag">OCULTO</span>':""}<span class="tag${st=="perigo"?" red":""}">${E(PST[st]||"Ativo")}</span></div>
   ${sp.d?`<p style="margin:6px 0">${E(sp.d)}</p>`:""}
   <p class="dim" style="margin:4px 0">Marcado por ${E(P[sp.by]||"Mestre")}${distFromGrp?` · A <b>${distFromGrp.kmTxt}</b> do grupo (A pé ${distFromGrp.walkTxt} · ${distFromGrp.veiculo} ${distFromGrp.carTxt}${distFromGrp.storm?" · Tempestade +35%":""})`:""}</p>
   ${travelBar}
   <div class="chips" style="margin-top:6px">
    ${mine(sp)?Object.entries(PST).map(([k,l])=>`<button data-mp="qst" data-id="${k}" class="${st==k?"on":""}">${l}</button>`).join(""):""}
    ${master&&sp.hid?`<button class="p" data-mp="prev">Revelar p/ mesa</button>`:""}
    ${grpAt?`<button data-mp="rmeas">Traçar rota do Grupo</button>`:""}
   </div>
   ${scavBlock(mp.id,sp)}
   <div class="row" style="margin-top:8px">${mine(sp)?`<button data-mp="pedit">Editar</button><button data-mp="pmove">${mp.move?"Toque no mapa":"Mover"}</button><button data-mp="pdel">Apagar</button>`:""}<button data-mp="pno">Fechar</button></div></div>`;
 }

 const rulerOn=mTool=="route";
 const rStats=pathStats(rulePts,scaleKm);
 const rulerBar=rulerOn||rulePts.length>=2?`<div class="card mp-ruler-bar">
  <div class="row"><div class="g"><b>${rStats?`Rota (${rulePts.length} pts): ${rStats.kmTxt}`:"Rota multi-ponto ativa"}</b><br>
  <span class="dim" style="font-size:12px">${rStats?`A pé: ~${rStats.walkTxt} · ${rStats.veiculo}: ~${rStats.carTxt}${SMV.ativo(grp)?" ("+rStats.litrosTxt+")":""}${rStats.storm?" (Tempestade +35%)":""}`:"Toque em vários pontos no mapa (A → B → C…) para somar o trajeto."}</span></div>
  ${rulePts.length?`<button class="mini-b" data-mp="rundo">↶</button>`:""}<button class="mini-b" data-mp="rclr">Limpar</button></div>
  ${rStats?`<div class="row" style="margin-top:6px"><input class="g" data-rt="name" maxlength="36" placeholder="Nome da rota (ex.: Rota de fuga norte)" value="${E(rtName)}"><button class="p" data-mp="rtsave" style="width:auto">Salvar rota</button></div>`:""}
 </div>`:"";

 const savedRoutesCard=savedRoutes.length?`<div class="card"><details class="m-list" data-dk="mp-rts" style="border:0;margin:0;padding:0"><summary>Rotas salvas (${savedRoutes.length})</summary>
  ${savedRoutes.map(r=>{const st=pathStats(r.pts,scaleKm);return `<div class="cod"><span class="dot" style="background:${E(r.c||"#ffd76a")}"></span><div class="g"><b>${E(r.n)}</b><br><span class="dim" style="font-size:11.5px">${st?`${st.kmTxt} · A pé ${st.walkTxt} · Veículo ${st.carTxt}`:""}</span></div>${master||r.by==me?`<button class="mini-b" data-mp="rtdel" data-id="${E(r.id)}">×</button>`:""}</div>`}).join("")}
 </details></div>`:"";

 const rulerDots=rulePts.map((pt,idx)=>`<b class="mp-rdot" style="left:${pt.x*100}%;top:${pt.y*100}%">${idx+1}</b>`).join("");

 const layerBar=allMaps.length>1?`<div class="chips">${allMaps.map(m=>`<button data-mp="msel" data-id="${E(m.id)}" class="${m.id==mapId?"on":""}">${m.hid?"[OCULTO] ":""}${E(m.name)}</button>`).join("")}</div>`:"";

 const ctrlRow=`<div class="row mp-ctrl">
  <button data-mp="rule" class="${rulerOn?"p":""}"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-ruler"/></svg> Rota</button>
  ${grpAt?`<button data-mp="cgrp" title="Centralizar no Grupo"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-map"/></svg></button>`:""}
  <button data-mp="hd" class="${hideDone?"on":""}" title="Esconder locais saqueados">${hideDone?"Saqueados: Off":"Saqueados: On"}</button>
  <button data-mp="lbl" class="${!compactLabels?"on":""}" title="Mostrar/ocultar nomes">Aa</button>
  <button data-mp="zm" data-id="-1" aria-label="Afastar">−</button>
  <button data-mp="z1" id="mp-zl" aria-label="Zoom padrão">${zoom.toFixed(1)}×</button>
  <button data-mp="zm" data-id="1" aria-label="Aproximar">+</button>
  <button data-mp="fs" class="${fullScr?"p":""}" aria-label="Tela cheia">${fullScr?"×":`<svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-fs"/></svg>`}</button>
 </div>`;

 const mapBox=`<div class="mp-wrap${fullScr?" fs":""}">
  ${fullScr?ctrlRow:""}
  <div id="mapbox"${nightGlow}>
   ${envBadge}
   <div class="map${compactLabels?" map-compact":""}${mTool!="pin"?" painting":""}" data-mp="madd" style="width:${zoom*100}%;--z:${zoom}">
    <img src="${E(mapObj.img)}" alt="${E(mapObj.name)}" loading="lazy" decoding="async">
    <div class="mp-atmo" aria-hidden="true"></div>
    ${routesLayer(mapId)}
    ${mapId=="cidade"?SMRX.layer(master):""}
    ${zonesLayer(mapId,master)}
    ${fogLayer(mapId,master)}
    ${mapId=="cidade"?scaleBar(scaleKm):""}
    ${rulerDots}
    ${L.map(([k,p])=>{const st=p.st||"ativo";return `<button class="pin${p.i=="horda"?" horda":""}${p.hid?" pin-hid":""}${p.scavOn?" pin-scav":""}${st=="limpo"?" pin-limpo":""}${st=="perigo"?" pin-perigo":""}" data-mp="pin" data-id="${E(k)}" style="left:${p.x*100}%;top:${p.y*100}%;--c:${COR.includes(p.c)?p.c:COR[0]}"><i>${sym(p.i)}</i><span>${p.scavOn?"[V] ":st=="limpo"?"[OK] ":p.hid?"[H] ":""}${E(p.n)}</span></button>`}).join("")}
    ${mp&&!mp.id?`<b class="pin" style="left:${mp.x*100}%;top:${mp.y*100}%;--c:${mf.c}"><i>${sym(mf.i)}</i></b>`:""}
   </div>
  </div>
 </div>`;

 return `<div class="mp-page">
  <div class="mp-main">
   ${!fullScr?ctrlRow:""}
   <div class="chips mp-fil">${[["","Tudo"],...Object.entries(SYM).map(([k,v])=>[k,v[0]])].map(([k,n])=>`<button data-mp="fil" data-id="${k}" class="${fil==k?"on":""}">${k?sym(k).replace("<svg ",'<svg class="sti" '):""}${n}</button>`).join("")}</div>
   ${mapBox}
  </div>
  <div class="mp-side">
   <div class="mp-top">${layerBar}
   ${master?masterToolsCard(mapObj):""}
   ${mapId=="cidade"?SMRX.tools(master):""}
   ${rulerBar}</div>
   <div class="mp-bottom">${form}
   ${savedRoutesCard}
   <div class="card"><div class="lab">Locais marcados (${L.length})</div>
   <input data-ms-map placeholder="Buscar local no mapa…" value="${E(mapSearch)}" autocomplete="off">
   <div id="mp-list">${listHtml(L)}</div></div></div>
  </div>
 </div>`;
}

/* Pinch-to-zoom por 2 dedos dentro de #mapbox */
let pinchD0=0,pinchZ0=1.8;
document.addEventListener("touchstart",e=>{
 if(e.touches.length==2&&e.target.closest?.("#mapbox")){
  const [a,b]=e.touches;
  pinchD0=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  pinchZ0=zoom;
 }
},{passive:true});
document.addEventListener("touchmove",e=>{
 if(e.touches.length==2&&pinchD0>0&&e.target.closest?.("#mapbox")&&C){
  const [a,b]=e.touches,d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  applyZoom(pinchZ0*(d/pinchD0));
 }
},{passive:true});
document.addEventListener("touchend",()=>{pinchD0=0},{passive:true});

document.addEventListener("input",e=>{
 if(!C)return;
 const D=e.target?.dataset||{};
 if(D.m!==undefined)mf[D.m]=e.target.value;
 if(D.vg!==undefined)vgF[D.vg]=e.target.value;
 if(D.rt=="name")rtName=e.target.value;
 if(D.sc!==undefined){
  if(D.sc=="qty")scQty=e.target.value;
  else if(D.sc=="dc")scDc=e.target.value;
  else if(D.sc=="val")scVal=e.target.value;
 }
 if(D.lay!==undefined)layF[D.lay]=e.target.value;
 if(D.tz=="lab"){
  tzLab=e.target.value;
  if(tzSel&&C.master()){
   const z=zonesOf(curMap).find(x=>x.id==tzSel);
   if(z)z.label=tzLab;
  }
 }
 if(D.mpr=="fogr"){fogR=+e.target.value;const el=document.getElementById("mp-fr");if(el)el.textContent=fogR+"%"}
 if(D.mpr=="tzr"){
  tzR=+e.target.value;const el=document.getElementById("mp-tzr");if(el)el.textContent=tzR+"%";
  if(tzSel&&C.master()){
   const elz=document.querySelector(".tz.sel");
   if(elz){elz.style.width=(2*tzR/100/AR*100)+"%";elz.style.height=(2*tzR)+"%"}
  }
 }
 if(D.msMap!==undefined){
  mapSearch=e.target.value;
  const box=document.getElementById("mp-list");
  if(box){
   const master=C.master(),grp=C.grp(),mapId=curMapObj(grp).id;
   const vis=Object.entries(pins).filter(([,p])=>!p.del&&pinMapId(p)==mapId&&(!p.hid||master)&&(master||isPointRevealed(mapId,p.x,p.y,grp))&&(!hideDone||(p.st||"ativo")!="limpo")&&(!fil||(p.i||"ponto")==fil));
   box.innerHTML=listHtml(vis);
  }
 }
});

document.addEventListener("change",e=>{
 if(!C)return;
 const D=e.target?.dataset||{};
 if(D.mc=="hid")mf.hid=!!e.target.checked;
 if(D.layc=="hid")layF.hid=!!e.target.checked;
 if(D.sc=="item")scItem=e.target.value;
 if(D.sc=="to")scTo=e.target.value;
 if(D.tzc=="hid"){
  tzHid=!!e.target.checked;
  if(tzSel&&C.master())C.saveG(o=>({...o,mapZones:(o.mapZones||[]).map(z=>z.id==tzSel?{...z,hid:tzHid}:z)}));
 }
 if(D.mpr=="tzr"&&tzSel&&C.master()){
  const nr=+e.target.value;
  C.saveG(o=>({...o,mapZones:(o.mapZones||[]).map(z=>z.id==tzSel?{...z,r:nr}:z)}));
 }
 if(D.tz=="lab"&&tzSel&&C.master()){
  const nl=e.target.value.trim();
  C.saveG(o=>({...o,mapZones:(o.mapZones||[]).map(z=>z.id==tzSel?{...z,label:nl}:z)}));
 }
});

document.addEventListener("click",async e=>{
 const b=e.target.closest&&e.target.closest("[data-mp]");
 if(!b||!C)return;
 e.stopPropagation();
 const act=document.activeElement;if(act&&/INPUT|SELECT|TEXTAREA/.test(act.tagName))act.blur();
 const a=b.dataset.mp,id=b.dataset.id,master=C.master(),me=C.me(),P=C.P;
 const mapObj=curMapObj(),mapId=mapObj.id,scaleKm=mapObj.scaleKm||DEF_KM;

 /* atalho da Mochila direto pro local aberto p/ vasculhar */
 if(a=="goscav"){
  const p=pins[id];if(!p)return;
  curMap=pinMapId(p);mp={id};
  if(C.openMap)C.openMap();else C.draw();
  setTimeout(()=>center(p),60);
  return;
 }

 /* controles de visualização */
 if(a=="vgsave"){
  if(!master)return;
  const next={...SMV.cfg(C.grp())};
  for(const k in vgF)next[k]=SMV.pos(vgF[k],next[k]);
  vgF={};C.saveG(o=>({...o,viagem:next}));C.say("Medidas salvas.",2500);return;
 }
 if(a=="vgdef"){if(!master||!C.sure("vgdef"))return;vgF={};C.saveG(o=>({...o,viagem:{...SMV.DEF}}));return}
 if(a=="zm"){if(!applyZoom(zoom+(+id)*.75))C.draw();return}
 if(a=="z1"){if(!applyZoom(isPC()?1:1.2))C.draw();return}
 if(a=="fs"){fullScr=!fullScr;if(isPC())zoom=1;C.draw();return}
 if(a=="hd"){hideDone=!hideDone;C.draw();return}
 if(a=="lbl"){const curShow=forceLabels===null?zoom>1.55:forceLabels;forceLabels=!curShow;C.draw();return}
 if(a=="cgrp"){const at=SMRX.getGroupAt&&SMRX.getGroupAt();if(at)center(at);else C.say("Posição do grupo ainda não definida.");return}
 if(a=="preview"){if(master){preview=!preview;C.draw()}return}
 if(a=="tool"){mTool=id;SMRX.resetMode();tzSel=null;tzMove=false;C.draw();return}
 if(a=="rule"){mTool=mTool=="route"?"pin":"route";SMRX.resetMode();if(mTool!="route")rulePts=[];C.draw();return}
 if(a=="rundo"){rulePts.pop();C.draw();return}
 if(a=="rclr"){if(mTool=="route")mTool="pin";rulePts=[];rtName="";C.draw();return}
 if(a=="rmeas"){
  const at=SMRX.getGroupAt&&SMRX.getGroupAt(),sp=mp&&mp.id&&pins[mp.id];
  if(at&&sp){rulePts=[{x:at.x,y:at.y},{x:sp.x,y:sp.y}];mTool="route";C.draw()}
  return;
 }
 if(a=="rtsave"){
  if(rulePts.length<2)return;
  const n=(rtName||"").trim()||("Rota "+new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}));
  const rt={id:C.uid(),map:mapId,n,c:rtCol,pts:[...rulePts],by:master?"mestre":me};
  C.saveG(o=>({...o,mapRoutes:[...(o.mapRoutes||[]),rt].slice(-20)}));
  rulePts=[];rtName="";mTool="pin";C.say(`Rota "${n}" salva no mapa!`,3000);return;
 }
 if(a=="rtdel"){
  const rt=(C.grp().mapRoutes||[]).find(x=>x.id==id);if(!rt)return;
  if(!master&&rt.by!=me)return;
  C.saveG(o=>({...o,mapRoutes:(o.mapRoutes||[]).filter(x=>x.id!=id)}));return;
 }

 /* camadas & escala */
 if(a=="msel"){curMap=id;mp=null;tzSel=null;rulePts=[];C.draw();return}
 if(a=="scset"){
  if(!master)return;
  const nk=Math.max(0.05,parseFloat(id)||DEF_KM);
  if(mapId=="cidade")C.saveG(o=>({...o,mapScaleKm2:nk}));
  else C.saveG(o=>({...o,maps:(o.maps||[]).map(m=>m.id==mapId?{...m,scaleKm:nk}:m)}));
  C.say(`Escala de ${mapObj.name}: ${nk<1?Math.round(nk*1000)+" m":nk+" km"}.`,2500);return;
 }
 if(a=="mhid"){if(!master)return;C.saveG(o=>({...o,maps:(o.maps||[]).map(m=>m.id==id?{...m,hid:!m.hid}:m)}));return}
 if(a=="mdel"){
  if(!master||!C.sure("mdel"+id))return;
  C.saveG(o=>({...o,maps:(o.maps||[]).filter(m=>m.id!=id)}));
  if(curMap==id)curMap="cidade";C.draw();return;
 }
 if(a=="maddlay"){
  if(!master)return;
  const name=layF.name.trim(),img=layF.img.trim();
  if(!name||!img){C.say("Preencha nome e arquivo da imagem (ex.: img/hospital.webp).");return}
  const scaleKm=Math.max(0.05,parseFloat(String(layF.scale).replace(",","."))||0.2);
  const nl={id:"m-"+C.uid(),name,img,scaleKm,hid:!!layF.hid};
  C.saveG(o=>({...o,maps:[...(o.maps||[]),nl]}));
  layF={name:"",img:"",scale:"0.2",hid:true};curMap=nl.id;
  C.say(`Camada "${name}" criada!`,3000);return;
 }

 /* Névoa de Guerra (Mestre) */
 if(a=="fogtog"){
  if(!master)return;
  C.saveG(o=>{
   const prev=fogOf(mapId,o);
   const at=mapId=="cidade"&&!prev.on&&SMRX.getGroupAt();
   const strokes=at?addStroke(prev.strokes,{id:"inicio",x:at.x,y:at.y,r:8,m:"rev"}):prev.strokes;
   return{...o,mapFog:{...(o.mapFog||{}),[mapId]:{...prev,strokes,on:!prev.on}}};
  });return;
 }
 if(a=="fogundo"){
  if(!master)return;
  C.saveG(o=>{
   const prev=fogOf(mapId,o);
   return{...o,mapFog:{...(o.mapFog||{}),[mapId]:{...prev,strokes:prev.strokes.slice(0,-1)}}};
  });return;
 }
 if(a=="fogall"||a=="fogclr"){
  if(!master||!C.sure(a+mapId))return;
  const clear=a=="fogclr";
  C.saveG(o=>({...o,mapFog:{...(o.mapFog||{}),[mapId]:{on:true,baseClear:clear,strokes:[]}}}));
  C.say(clear?"Mapa totalmente revelado (use 'Pôr névoa' para cobrir áreas).":"Mapa totalmente coberto por névoa!",3500);return;
 }

 /* Zonas táticas (Mestre) */
 if(a=="tzk"){
  tzKind=id;
  if(tzSel&&master)C.saveG(o=>({...o,mapZones:(o.mapZones||[]).map(z=>z.id==tzSel?{...z,kind:id}:z)}));
  else C.draw();
  return;
 }
 if(a=="tzsel"){
  if(!master||mTool!="tzone")return;
  tzSel=tzSel==id?null:id;tzMove=false;
  const z=zonesOf(mapId).find(x=>x.id==tzSel);
  if(z){tzKind=z.kind;tzR=z.r;tzLab=z.label||"";tzHid=!!z.hid}
  C.draw();return;
 }
 if(a=="tzmv"){if(master){tzMove=!tzMove;C.draw()}return}
 if(a=="tzno"){tzSel=null;tzMove=false;C.draw();return}
 if(a=="tzdel"){
  if(!master||!tzSel)return;
  const k=tzSel;tzSel=null;tzMove=false;
  C.saveG(o=>({...o,mapZones:(o.mapZones||[]).filter(z=>z.id!=k)}));return;
 }

 /* Viajar até marcador (Mestre) */
 if(a=="trv"){
  if(!master)return;
  const[pid_,mode]=String(id||"").split("|"),p=pins[pid_];if(!p)return;
  const at=SMRX.getGroupAt&&SMRX.getGroupAt();
  const st=at?pathStats([at,p],scaleKm):null;
  const leg=st?(mode=="walk"?st.walk:mode=="car"?st.car:null):null;
  /* sem gasolina suficiente a viagem não acontece */
  const vAt=SMV.ativo(C.grp());
  if(mode=="car"&&SMGAR.estrada()?.parada){C.say("A moto está quebrada. Conserte na garagem antes de viajar.",6000);return}
  if(mode=="car"&&st&&vAt){
   const vi=SMV.veic(vAt);
   if(st.litros>vi.litros+0.05){
    C.say(`Falta combustível: ${vAt.n} precisa de ${st.litrosTxt} e tem ${SMV.num(vi.litros)} L (dá para ${Math.floor(vi.litros*vi.kml)} km). Abasteça ou pare no caminho.`,7000);
    return;
   }
  }
  const hrs=leg?leg.relogio:0;
  if(SMRX.setGroupAt)SMRX.setGroupAt(p.x,p.y);
  /* se Névoa está ativa, revela automaticamente o destino */
  const f=fogOf(mapId);
  if(f.on){
   C.saveG(o=>{
    const pf=fogOf(mapId,o);
    return{...o,mapFog:{...(o.mapFog||{}),[mapId]:{...pf,strokes:addStroke(pf.strokes,{id:C.uid(),x:p.x,y:p.y,r:10,m:"rev"})}}};
   });
  }
  let fuelTxt="";
  if(mode=="car"&&st&&typeof SMBASE!=="undefined"&&SMBASE.consumeFuel){
   const fr=SMBASE.consumeFuel(st.km/(SMGAR.estrada()?.conf||1));
   if(fr&&fr.hasVeh)fuelTxt=` · ${fr.name} gastou ${SMV.num(fr.used)} L (resta ${SMV.num(fr.left)} L)`;
  }
  if(mode=="car"&&st)fuelTxt+=SMGAR.rodou(st.km);
  if(hrs>0&&C.advanceHours)C.advanceHours(hrs,leg.noites?leg.acordado:null);
  const via=mode=="walk"?"a pé":mode=="car"?"de veículo":"";
  C.logDiary&&C.logDiary("evento",`Grupo viajou até ${p.n}${st?" ("+st.kmTxt+(via?", "+via:"")+")":""}${leg?" · "+leg.txt+" de viagem":""}${fuelTxt}.`);
  C.say(`Grupo chegou em ${p.n}${leg?" ("+leg.txt+")":""}${fuelTxt}!`,4800);
  return;
 }

 /* Vasculhar local (INT) — Mestre e Jogadores */
 if(a=="scavtog"){
  if(!master)return;
  const p=pins[id];if(!p)return;
  savePin(id,{...p,scavOn:!p.scavOn});
  C.say(!p.scavOn?`"${p.n}" ABERTO para os jogadores vasculharem (INT)!`:`"${p.n}" fechado para vasculha.`,3500);
  return;
 }
 if(a=="scavgen"){
  if(!master)return;
  const[pid_,poolKey]=String(id||"").split("|"),p=pins[pid_],pool=SCAV_POOLS[poolKey];
  if(!p||!pool)return;
  const added=[];
  for(const tier of pool.tiers){
   const nPick=rnd(1,2),src=[...tier.pool];
   for(let k=0;k<nPick&&src.length;k++){
    const [nm,mn,mx]=src.splice(Math.floor(Math.random()*src.length),1)[0];
    const m=tmpl(nm);if(!m)continue;
    const item={n:m[0],c:m[1],s:m[2],fo:m[3]||0,se:m[4]||0,v:m[5]||0,...(m[6]?{e:m[6]}:{}),...(m[7]?{desc:m[7]}:{})};
    const dc=Math.round(tier.dc*.7)+rnd(-1,1);
    added.push({id:C.uid(),dc:C.clamp(dc,5,18),q:rnd(mn,mx),item,to:""});
   }
  }
  savePin(pid_,{...p,scav:[...(p.scav||[]),...added]});
  C.say(`Gerados ${added.length} itens de ${pool.l} por DT em "${p.n}"!`,3500);return;
 }
 if(a=="scavadd"){
  if(!master)return;
  const p=pins[id];if(!p)return;
  const m=C.allModels?C.allModels().find(x=>x.id==scItem):null;
  if(!m){C.say("Escolha um item do catálogo primeiro.");return}
  const q=C.clamp(parseInt(scQty)||1,1,999),dc=C.clamp(parseInt(scDc)||11,1,40);
  const item={n:m.n,c:m.c,s:m.s,v:m.v||0,fo:m.fo||0,se:m.se||0,...(m.so?{so:m.so}:{}),...(m.e?{e:m.e}:{}),...(m.ic?{ic:m.ic}:{}),...(m.desc?{desc:m.desc}:{}),...(m.ov?{ov:true}:{})};
  savePin(id,{...p,scav:[...(p.scav||[]),{id:C.uid(),dc,q,item,to:scTo||""}]});
  scItem="";scQty="1";C.say(`Escondido ${q}× ${m.n} (DT ${dc}) em "${p.n}".`,3000);return;
 }
 if(a=="scavdel"){
  if(!master)return;
  const[pid_,sid]=String(id||"").split("|"),p=pins[pid_];if(!p)return;
  savePin(pid_,{...p,scav:(p.scav||[]).filter(x=>x.id!=sid)});return;
 }
 if(a=="scwho"){scWho=id;C.draw();return}
 if(a=="scavset"||a=="scavmroll"){
  if(!master)return;
  const p=pins[id];if(!p||!P[scWho])return;
  const mod=C.atrOf(scWho)[3]||0;
  let d20,tot;
  if(a=="scavset"){
   tot=parseInt(scVal);if(isNaN(tot)){C.say("Digite o valor tirado pelo jogador.");return}
   d20=tot-mod;scVal="";
  }else{
   d20=1+Math.floor(Math.random()*20);tot=d20+mod;
  }
  const rolls={...(p.rolls||{}),[scWho]:{r:tot,d:d20,mod,at:Date.now()}};
  const found=(p.scav||[]).filter(x=>x.q>0&&(!x.to||x.to==scWho)&&tot>=x.dc).length;
  savePin(id,{...p,scavOn:true,rolls});
  if(a=="scavmroll"){
   const ev={who:scWho,k:"Vasculhar: "+p.n,x:`d20 ${d20}${mod>=0?" + "+mod:" − "+Math.abs(mod)} = ${tot} · achou ${found} ${found==1?"item":"itens"}`,r:tot,a:[d20],v:d20,s:20,t:Date.now()};
   C.pushRoll(scWho,ev,P[scWho],()=>C.draw());
  }
  C.say(`${P[scWho]} (INT ${tot}): ${found} ${found==1?"item apareceu":"itens apareceram"} no chão de "${p.n}"!`,4000);return;
 }
 if(a=="scavrst"){
  if(!master)return;
  const[pid_,whoId]=String(id||"").split("|"),p=pins[pid_];if(!p)return;
  const rolls={...(p.rolls||{})};delete rolls[whoId];
  savePin(pid_,{...p,rolls});return;
 }
 if(a=="scavroll"){
  if(master||!me||scBusy)return;
  const p=pins[id];if(!p||!p.scavOn||p.rolls?.[me])return;
  scBusy=true;
  const mod=C.atrOf(me)[3]||0,d20=1+Math.floor(Math.random()*20),tot=d20+mod;
  const found=(p.scav||[]).filter(x=>x.q>0&&(!x.to||x.to==me)&&tot>=x.dc).length;
  const rolls={...(p.rolls||{}),[me]:{r:tot,d:d20,mod,at:Date.now()}};
  savePin(id,{...p,rolls});
  const ev={who:me,k:"Vasculhar: "+p.n,x:`d20 ${d20}${mod>=0?" + "+mod:" − "+Math.abs(mod)} = ${tot} · achou ${found} ${found==1?"item":"itens"}`,r:tot,a:[d20],v:d20,s:20,t:Date.now()};
  C.pushRoll(me,ev,P[me],()=>{scBusy=false;C.draw()});
  return;
 }
 if(a=="scavpick"){
  if(!me||!C.plain()[me]||scBusy)return;
  const[pid_,sid,mode]=String(id||"").split("|"),p0=pins[pid_];
  const entry0=(p0?.scav||[]).find(x=>x.id==sid);if(!entry0||entry0.q<=0)return;
  const want=mode=="all"?entry0.q:1;
  const err0=C.noRoom(C.plain()[me],C.r2(entry0.item.s*want));
  if(err0){C.say(err0);return}
  scBusy=true;let takenQ=0,takenItem=null,fail="";
  await C.enq(async()=>{
   const ref=C.db().doc("pins/"+pid_),cur=ref.get?await ref.get():null;
   const base=cur&&cur.exists?cur.data():C.clone(p0);
   const list=C.clone(base.scav||[]),ix=list.findIndex(x=>x.id==sid);
   if(ix<0||!base.scavOn||list[ix].q<=0){fail="Este item já foi recolhido.";return}
   const qty=Math.min(want,list[ix].q);
   const err=C.noRoom(C.plain()[me],C.r2(list[ix].item.s*qty));
   if(err){fail=err;return}
   if(list[ix].q>qty)list[ix].q-=qty;else list.splice(ix,1);
   const next={...base,scav:list};
   await ref.set(next);pins[pid_]=next;takenQ=qty;takenItem=entry0.item;
  });
  scBusy=false;
  if(fail){C.say(fail);C.draw();return}
  if(takenItem&&takenQ>0){
   C.mod(d=>{C.put(d,takenItem,takenQ);C.note(d,`Vasculhou ${p0.n}: pegou ${takenQ}× ${takenItem.n}`)});
   C.say(`Pegou ${takenQ}× ${takenItem.n} do chão!`,2800);
  }
  C.draw();return;
 }

 /* marcadores clássicos + cliques no mapa */
 if(a=="sym"){mf.i=id;C.draw();return}
 if(a=="pst"){mf.st=id;C.draw();return}
 if(a=="fil"){fil=id;mp=null;C.draw();return}
 if(a=="cor"){mf.c=id;C.draw();return}
 if(a=="pno"){mp=null;C.draw();return}
 if(a=="pin"){mp={id};C.draw();return}
 if(a=="pgo"){mp={id};C.draw();center(pins[id]);return}
 if(a=="qst"){const p=mp&&mp.id&&pins[mp.id];if(!p)return;savePin(mp.id,{...p,st:id});return}
 if(a=="prev"){
  if(!master)return;
  const p=mp&&mp.id&&pins[mp.id];if(!p)return;
  const np={...p};delete np.hid;
  savePin(mp.id,np);C.say(`"${p.n}" revelado para toda a mesa!`,3000);return;
 }
 if(a=="madd"){
  const r=b.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  if(mTool=="route"){rulePts.push({x,y});C.draw();return}
  if(master&&(mTool=="fog_rev"||mTool=="fog_cov")){
   const mode=mTool=="fog_cov"?"fog":"rev";
   C.saveG(o=>{
    const prev=fogOf(mapId,o);
    return{...o,mapFog:{...(o.mapFog||{}),[mapId]:{...prev,on:true,strokes:addStroke(prev.strokes,{id:C.uid(),x,y,r:fogR,m:mode})}}};
   });return;
  }
  if(master&&mTool=="tzone"){
   if(tzMove&&tzSel){
    const k=tzSel;tzMove=false;
    C.saveG(o=>({...o,mapZones:(o.mapZones||[]).map(z=>z.id==k?{...z,x,y}:z)}));return;
   }
   const nz={id:C.uid(),map:mapId,x,y,r:tzR,kind:tzKind,label:tzLab.trim()||ZKINDS[tzKind].l,hid:tzHid};
   tzSel=nz.id;
   C.saveG(o=>({...o,mapZones:[...(o.mapZones||[]),nz]}));return;
  }
  if(mapId=="cidade"&&SMRX.mapClick(x,y)){
   const at=SMRX.getGroupAt();
   if(at&&at.x===x&&at.y===y)explore(x,y);
   return;
  }
  if(!master&&!isPointRevealed(mapId,x,y)){C.say("Vocês ainda não exploraram essa área.");return}
  if(mp&&mp.move){const k=mp.id;mp={id:k};savePin(k,{...pins[k],x,y});return}
  if(!mp||mp.id)mf={n:"",d:"",c:mf.c,i:mf.i,st:"ativo",hid:false};
  mp={x,y};C.draw();return;
 }
 if(a=="pedit"){const p=pins[mp.id];mf={n:p.n,d:p.d,c:p.c,i:p.i||"ponto",st:p.st||"ativo",hid:!!p.hid};mp={id:mp.id,edit:true};C.draw();return}
 if(a=="pmove"){mp.move=true;C.draw();return}
 if(a=="pdel"){if(!C.sure("pdel"+mp.id))return;const k=mp.id;mp=null;const ref=C.db().doc("pins/"+k);if(ref&&ref.del){delete pins[k];C.draw();C.enq(()=>ref.del())}else savePin(k,{...pins[k],del:true});return}
 if(a=="psave"){
  if(!mf.n.trim()){C.say("Dê um nome ao local.");return}
  const k=mp.id||C.uid(),o=pins[k]||{x:mp.x,y:mp.y,map:mapId,by:master?"mestre":me};
  mp=null;
  const data={...o,map:o.map||mapId,n:mf.n.trim(),d:mf.d.trim(),c:mf.c,i:mf.i,st:mf.st||"ativo"};
  if(master&&mf.hid)data.hid=true;else delete data.hid;
  savePin(k,data);
 }
},true);

return{init(ctx){C=ctx},zoomBy(f){return applyZoom(zoom*f)},resetTool(){mTool="pin";tzSel=null;tzMove=false;rulePts=[]},view,setPins,getPins:()=>JSON.parse(JSON.stringify(pins)),openScavBanner};
})();
