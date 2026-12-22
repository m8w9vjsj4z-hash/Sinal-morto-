/* Sinal Morto (v36) — Escudo do Mestre: gerador de saque temático, imprevistos e notas secretas (SMDM). */
var SMDM=(()=>{
let C=null;
const LS_NOTES="smdm-secret-notes";
let dmNotes="";
try{dmNotes=localStorage.getItem(LS_NOTES)||""}catch(_){}
let lastHook=null;

const LOOT_POOLS={
 casa:{l:"Casa",items:[
  ["Feijão",1,2],["Água",1,2],["Biscoito seco",1,2],["Sardinha em lata",1,2],["Café",1,1],
  ["Cobertor",1,1],["Fósforos",1,2],["Lanterna",1,1],["Pilhas",1,2],["Faca de caça",1,1],
  ["Bandagem",1,2],["Documento",1,1],["Fotografia",1,1],["Lata vazia (qualquer)",1,3]
 ]},
 mercado:{l:"Mercado",items:[
  ["Feijão",1,3],["Água",1,3],["Leite em pó",1,1],["Carne enlatada",1,2],["Atum em lata",1,2],
  ["Milho em conserva",1,2],["Pêssego em calda",1,2],["Refrigerante",1,2],["Chocolate",1,2],
  ["Barra de cereal",1,3],["Galão de água",1,1],["Pilhas",1,2],["Isqueiro",1,1]
 ]},
 farmacia:{l:"Farmácia",items:[
  ["Bandagem",1,3],["Antisséptico",1,2],["Analgésico",1,2],["Antibiótico",1,1],
  ["Kit médico",1,1],["Adrenalina",1,1],["Água",1,2],["Máscara de gás",1,1],
  ["Frasco vazio de antisséptico",1,2]
 ]},
 delegacia:{l:"Delegacia",items:[
  ["Bala 9mm",4,12],["Bala .38",4,10],["Bala .45",3,8],["Cartucho calibre 12",2,6],
  ["Pistola 9mm",1,1],["Revólver .38",1,1],["Lanterna",1,1],["Walkie-talkie",1,1],
  ["Cadeado",1,1],["Chave",1,2],["Documento",1,1]
 ]},
 oficina:{l:"Garagem",items:[
  ["Engrenagem",1,2],["Rolamento",1,2],["Bobina",1,2],["Capacitor",1,2],["Válvula",1,1],
  ["Pacote de 5 fios",1,2],["Fita adesiva",1,2],["Chave inglesa",1,1],["Serra",1,1],
  ["Corda",1,1],["Galão de combustível",1,1],["Bateria",1,1],["Pé de cabra",1,1]
 ]},
 militar:{l:"Militar",items:[
  ["Bala 5.56",5,15],["Bala 7.62",4,12],["Bala .308",2,6],["Kit médico",1,1],
  ["Máscara de gás",1,1],["Binóculo",1,1],["Rádio",1,1],["Chip de controle",1,1],
  ["Sensor",1,1],["Placa-mãe",1,1],["Carne enlatada",1,2],["Adrenalina",1,1]
 ]}
};

const HOOKS=[
 {t:"Barulho próximo",b:"Um vidro estilhaça duas ruas adiante, seguido de passos rápidos e silêncio repentino."},
 {t:"Sinal estranho",b:"Um chiado curto corta o rádio com coordenadas incompletas e uma voz pedindo ajuda antes de cair."},
 {t:"Rastro fresco",b:"Marcas de bota recentes e cápsulas vazias ainda mornas levam para dentro de um prédio entreaberto."},
 {t:"Fumaça no horizonte",b:"Uma coluna fina de fumaça cinza sobe a poucas quadras — fogueira de sobreviventes ou armadilha."},
 {t:"Mudança no ar",b:"O vento vira de repente trazendo cheiro forte de ferrugem e cinza; o céu escurece rápido."},
 {t:"Horda em deslocamento",b:"Um coro distante de passos arrastados ecoa pela avenida principal. Ficar visível agora é risco alto."},
 {t:"Suprimento abandonado",b:"Uma mochila rasgada aparece perto de uma viatura aberta — alguém largou tudo correndo."},
 {t:"Vigia oculto",b:"Um reflexo rápido de lente pisca numa janela do segundo andar e some no instante seguinte."},
 {t:"Cachorro / Animal",b:"Um cão magro observa o grupo de longe; se assustar, pode latir e atrair atenção."},
 {t:"Porta trancada",b:"Uma porta reforçada tem marcações de giz recentes do lado de fora: 'NÃO ABRIR — DIA 14'."}
];

const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const tmpl=n=>SMCAT.T.find(x=>x[0]==n);

function genLoot(poolKey){
 const pool=LOOT_POOLS[poolKey];if(!pool||!C)return;
 const picked=new Set(),count=rnd(3,5),added=[];
 const list=[...pool.items];
 for(let k=0;k<count&&list.length;k++){
  const idx=Math.floor(Math.random()*list.length);
  const [name,minQ,maxQ]=list.splice(idx,1)[0];
  if(picked.has(name))continue;
  picked.add(name);
  const m=tmpl(name);if(!m)continue;
  const qty=rnd(minQ,maxQ);
  const it={n:m[0],c:m[1],s:m[2],fo:m[3]||0,se:m[4]||0,v:m[5]||0,...(m[6]?{e:m[6]}:{}),...(m[7]?{desc:m[7]}:{})};
  added.push({it,qty});
 }
 if(!added.length)return;
 C.saveG(o=>{
  const sq=C.clone(o.saque||[]);
  for(const {it,qty} of added){
   const ex=sq.find(x=>x.n==it.n&&x.c==it.c&&(x.desc||"")==(it.desc||""));
   if(ex)ex.q=C.clamp(ex.q+qty,1,999);
   else sq.push({...it,id:C.uid(),q:qty});
  }
  return{...o,saque:sq};
 });
 C.say(`Saque de ${pool.l} gerado (${added.length} itens na Caixa de Saque fechada — revise antes de abrir).`,4500);
}

function view(){
 if(!C||!C.master())return "";
 const E=C.E;
 return `<div class="card dm-card">
  <div class="lab">Escudo do Mestre</div>
  <p class="dim">Ferramentas rápidas para narrar sem travar a sessão.</p>
  <div class="lab" style="font-size:11px;margin-top:8px">Gerar saque temático (vai fechado p/ Caixa de Saque)</div>
  <div class="chips">${Object.entries(LOOT_POOLS).map(([k,v])=>`<button data-dm="loot" data-id="${k}">+ ${E(v.l)}</button>`).join("")}</div>
  <div class="row" style="margin-top:6px">
   <button class="g" data-dm="hook"><svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-dice"/></svg> Sortear imprevisto de cena</button>
   ${lastHook?`<button data-dm="hookdia" title="Mandar para o Diário">Diário</button>`:""}
  </div>
  ${lastHook?`<div class="dm-hook"><b>${E(lastHook.t)}:</b> ${E(lastHook.b)}</div>`:""}
  <details class="m-list" data-dk="dm-notes" style="margin-top:8px">
   <summary>Notas secretas do Mestre (só neste aparelho)</summary>
   <textarea data-dm-note rows="4" maxlength="2000" placeholder="Segredos da sessão, nomes de NPCs, reviravoltas, planos… (nunca vai para os jogadores)">${E(dmNotes)}</textarea>
  </details>
 </div>`;
}

document.addEventListener("input",e=>{
 if(e.target?.dataset?.dmNote!==undefined){
  dmNotes=e.target.value;
  try{localStorage.setItem(LS_NOTES,dmNotes)}catch(_){}
 }
});

document.addEventListener("click",e=>{
 const b=e.target.closest&&e.target.closest("[data-dm]");
 if(!b||!C||!C.master())return;
 e.stopPropagation();
 const a=b.dataset.dm,id=b.dataset.id;
 if(a=="loot"){genLoot(id);return}
 if(a=="hook"){
  let nxt=HOOKS[Math.floor(Math.random()*HOOKS.length)];
  if(lastHook&&HOOKS.length>1&&nxt.t==lastHook.t)nxt=HOOKS[(HOOKS.indexOf(nxt)+1)%HOOKS.length];
  lastHook=nxt;C.draw();return;
 }
 if(a=="hookdia"&&lastHook){
  C.logDiary&&C.logDiary("evento",`${lastHook.t}: ${lastHook.b}`);
  C.say("Imprevisto registrado no Diário!",2500);
 }
},true);

return{init(ctx){C=ctx},view};
})();
