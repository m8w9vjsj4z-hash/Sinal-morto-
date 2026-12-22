/* Sinal Morto (v30) — Mapa interativo e marcadores (SMMAP). */
var SMMAP=(()=>{
const COR=["#c0392b","#e08a1e","#2e7d32","#1565c0","#6a1b9a","#222222"];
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

let C=null,pins={},fil="",zoom=2.5,mp=null,mf={n:"",d:"",c:COR[0],i:"ponto"};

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

function view(){
 const master=C.master(),me=C.me(),P=C.P,E=C.E;
 const L=Object.entries(pins).filter(([k,p])=>!p.del&&(!fil||(p.i||"ponto")==fil));
 const sp=mp&&mp.id&&pins[mp.id];
 const mine=p=>master||p.by==me;
 let form="";
 if(mp&&(!mp.id||mp.edit)){
  form=`<div class="card"><div class="lab">${mp.id?"Editar marcador":"Novo marcador"}</div>
   <input data-m="n" maxlength="40" placeholder="Nome do local" value="${E(mf.n)}">
   <textarea data-m="d" maxlength="300" rows="2" placeholder="Anotação (opcional)">${E(mf.d)}</textarea>
   <div class="syms">${Object.entries(SYM).map(([k,v])=>`<button data-mp="sym" data-id="${k}" class="${mf.i==k?"on":""}">${sym(k)}<span>${v[0]}</span></button>`).join("")}</div>
   <div class="chips">${COR.map(c=>`<button class="sw ${mf.c==c?"sel":""}" data-mp="cor" data-id="${c}" style="background:${c}" aria-label="Cor"></button>`).join("")}</div>
   <div class="row"><button class="p g" data-mp="psave">Salvar</button><button data-mp="pno">Cancelar</button></div></div>`;
 }else if(sp&&!sp.del){
  form=`<div class="card"><div class="lab" style="color:${COR.includes(sp.c)?sp.c:COR[0]}">${E(sp.n)}</div>
   ${sp.d?`<p>${E(sp.d)}</p>`:""}<p class="dim">Marcado por ${E(P[sp.by]||"Mestre")}</p>
   <div class="row">${mine(sp)?`<button data-mp="pedit">Editar</button><button data-mp="pmove">${mp.move?"Toque no mapa":"Mover"}</button><button data-mp="pdel">Apagar</button>`:""}<button data-mp="pno">Fechar</button></div></div>`;
 }
 return `${SMRX.tools(master)}<div class="row"><span class="g dim">Toque no mapa para marcar.</span><button data-mp="zm" data-id="-1" aria-label="Afastar">−</button><button data-mp="zm" data-id="1" aria-label="Aproximar">+</button></div>
  <div class="chips">${[["","Tudo"],...Object.entries(SYM).map(([k,v])=>[k,v[0]])].map(([k,n])=>`<button data-mp="fil" data-id="${k}" class="${fil==k?"on":""}">${k?sym(k).replace("<svg ",'<svg class="sti" '):""}${n}</button>`).join("")}</div>
  <div id="mapbox"><div class="map" data-mp="madd" style="width:${zoom*100}%"><img src="img/mapa.webp" alt="Mapa da cidade" loading="lazy" decoding="async">${SMRX.layer(master)}${L.map(([k,p])=>`<button class="pin${p.i=="horda"?" horda":""}" data-mp="pin" data-id="${E(k)}" style="left:${p.x*100}%;top:${p.y*100}%;--c:${COR.includes(p.c)?p.c:COR[0]}"><i>${sym(p.i)}</i><span>${E(p.n)}</span></button>`).join("")}${mp&&!mp.id?`<b class="pin" style="left:${mp.x*100}%;top:${mp.y*100}%;--c:${mf.c}"><i>${sym(mf.i)}</i></b>`:""}</div></div>${form}
  <div class="card"><div class="lab">Locais marcados</div>${L.map(([k,p])=>`<div class="cod"><span class="dot" style="background:${COR.includes(p.c)?p.c:COR[0]}">${sym(p.i)}</span><span class="g">${E(p.n)}</span><button data-mp="pgo" data-id="${E(k)}">Ver</button></div>`).join("")||`<p class="dim">Nenhum local marcado.</p>`}</div>`;
}

document.addEventListener("input",e=>{
 if(!C)return;
 const k=e.target?.dataset?.m;
 if(k!==undefined)mf[k]=e.target.value;
});

document.addEventListener("click",e=>{
 const b=e.target.closest&&e.target.closest("[data-mp]");
 if(!b||!C)return;
 e.stopPropagation();
 const act=document.activeElement;if(act&&/INPUT|SELECT|TEXTAREA/.test(act.tagName))act.blur();
 const a=b.dataset.mp,id=b.dataset.id;
 if(a=="zm"){
  const bx=document.querySelector("#mapbox"),mpEl=bx&&bx.querySelector(".map");
  const nz=C.clamp(zoom+(+id)*.75,1,5.5);
  if(bx&&mpEl&&nz!==zoom){
   const cx=(bx.scrollLeft+bx.clientWidth/2)/Math.max(1,bx.scrollWidth);
   const cy=(bx.scrollTop+bx.clientHeight/2)/Math.max(1,bx.scrollHeight);
   zoom=nz;mpEl.style.width=(zoom*100)+"%";
   bx.scrollLeft=Math.max(0,cx*bx.scrollWidth-bx.clientWidth/2);
   bx.scrollTop=Math.max(0,cy*bx.scrollHeight-bx.clientHeight/2);
   return;
  }
  zoom=nz;C.draw();return;
 }
 if(a=="sym"){mf.i=id;C.draw();return}
 if(a=="fil"){fil=id;mp=null;C.draw();return}
 if(a=="cor"){mf.c=id;C.draw();return}
 if(a=="pno"){mp=null;C.draw();return}
 if(a=="pin"){mp={id};C.draw();return}
 if(a=="pgo"){mp={id};C.draw();center(pins[id]);return}
 if(a=="madd"){
  const r=b.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  if(SMRX.mapClick(x,y))return;
  if(mp&&mp.move){const k=mp.id;mp={id:k};savePin(k,{...pins[k],x,y});return}
  if(!mp||mp.id)mf={n:"",d:"",c:mf.c,i:mf.i};
  mp={x,y};C.draw();return;
 }
 if(a=="pedit"){const p=pins[mp.id];mf={n:p.n,d:p.d,c:p.c,i:p.i||"ponto"};mp={id:mp.id,edit:true};C.draw();return}
 if(a=="pmove"){mp.move=true;C.draw();return}
 if(a=="pdel"){if(!C.sure("pdel"+mp.id))return;const k=mp.id;mp=null;const ref=C.db().doc("pins/"+k);if(ref&&ref.del){delete pins[k];C.draw();C.enq(()=>ref.del())}else savePin(k,{...pins[k],del:true});return}
 if(a=="psave"){
  if(!mf.n.trim()){C.say("Dê um nome ao local.");return}
  const k=mp.id||C.uid(),o=pins[k]||{x:mp.x,y:mp.y,by:C.master()?"mestre":C.me()};
  mp=null;savePin(k,{...o,n:mf.n.trim(),d:mf.d.trim(),c:mf.c,i:mf.i});
 }
},true);

return{init(ctx){C=ctx},view,setPins,getPins:()=>JSON.parse(JSON.stringify(pins))};
})();
