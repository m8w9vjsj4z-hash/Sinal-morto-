/* Editor do Mestre: personagens e backups. O que é salvo aqui vale por cima do catalog.js. */
var SMEDIT=(()=>{
const LS="sm-chars",{P,CHAR,DEFCAP,AV}=SMCAT;
let cfg={};try{cfg=JSON.parse(localStorage.getItem(LS)||"{}")}catch(_){}
SMCAT.ATR={};SMCAT.ACC={};
for(const [id,c] of Object.entries(cfg)){
 if(c.off){delete P[id];continue}
 P[id]=c.nome;
 CHAR[id]={fomeMax:c.fomeMax,sedeMax:c.sedeMax,pvMax:c.pvMax,pv:CHAR[id]?.pv??c.pvMax,estMax:c.estMax,est:CHAR[id]?.est??c.estMax,cap:c.cap};
 DEFCAP[id]=c.cap;SMCAT.ATR[id]=c.atr;SMCAT.ACC[id]=c.cor;if(c.foto)AV[id]=c.foto;
}
const {T,AMMO,HEAL,CAT}=SMCAT,LI="sm-itens";
let itens={};try{itens=JSON.parse(localStorage.getItem(LI)||"{}")}catch(_){}
SMCAT.HANDS={};
for(const [nome,i] of Object.entries(itens)){
 const t=T.findIndex(x=>x[0]==nome),m=AMMO.findIndex(x=>x.n==nome);
 if(i.off){if(t>=0)T.splice(t,1);if(m>=0)AMMO.splice(m,1);continue}
 const row=[nome,i.c,i.s,i.fo,i.se,i.v,i.e||"",i.desc||""];t>=0?T[t]=row:T.push(row);
 if(i.c=="muni"&&i.lote>0){const a={n:nome,tier:i.tier,lote:i.lote,cost:i.cost};m>=0?AMMO[m]=a:AMMO.push(a)}else if(m>=0)AMMO.splice(m,1);
 if(i.h)SMCAT.HANDS[nome]=i.h;
 if(i.heal)HEAL[nome]=i.heal;else delete HEAL[nome];
}
const sync=(path,key)=>SMDB.doc(path).onSnapshot(s=>{
 const j=JSON.stringify(s.exists?s.data():{});
 try{if(j===(localStorage.getItem(key)||"{}"))return;localStorage.setItem(key,j);if(localStorage.getItem(key)===j)location.reload()}catch(_){}
},()=>{});
const doc=SMDB.doc("editor/chars");
sync("editor/chars",LS);sync("editor/itens",LI);

const E=t=>String(t??"").replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));
const rest=SM_CONFIG.url.replace(/\/+$/,"")+"/rest/v1/";
const api=async(q,o={})=>{const r=await fetch(rest+q,{cache:"no-store",...o,headers:{apikey:SM_CONFIG.key,"Content-Type":"application/json",...o.headers}});if(!r.ok)throw new Error("Supabase "+r.status);const t=await r.text();return t?JSON.parse(t):null};
const ATN=["Força","Agilidade","Resistência","Inteligência","Compostura"];
const NUM=[["pvMax","Vida"],["estMax","Estamina"],["cap","Mochila"],["fomeMax","Fome"],["sedeMax","Sede"]];
let box,aba="p",cur=null,foto="",aviso="",lista=[],armado=0;

const ficha=id=>cfg[id]||{nome:P[id]||"",...{pvMax:30,estMax:20,cap:18,fomeMax:5,sedeMax:5},...CHAR[id],atr:SMCAT.ATR[id]||((SMCAT.ATR_BASE||{})[id]||[0,0,0,0,0]).map(v=>v>=11?3:v>=7?2:v>=3?1:0),cor:SMCAT.ACC[id]||(SMCAT.ACC_BASE||{})[id]||"#c4821f"};
const ids=()=>[...new Set([...Object.keys(P),...Object.keys(cfg)])];
const av=(id,c)=>{const src=c.foto||AV[id];return src?`<img src="${E(src)}" alt="">`:`<b>${E((c.nome||"?")[0])}</b>`};

function pers(){
 if(cur===null)return `<div class="ed-grid">${ids().map(id=>{const c=ficha(id);return `<button class="ed-p${c.off?" off":""}" data-ed="abrir" data-id="${id}" style="--c:${E(c.cor)}">${av(id,c)}<span>${E(c.nome)}</span>${c.off?"<small>fora</small>":""}</button>`}).join("")}<button class="ed-p novo" data-ed="abrir" data-id=""><b>+</b><span>Novo</span></button></div>`;
 const c=ficha(cur),n=(k,l,v)=>`<label>${l}<input type="number" inputmode="numeric" min="0" max="999" name="${k}" value="${v}"></label>`;
 return `<div class="card"><div class="lab">${cur?"Ficha":"Novo sobrevivente"}</div>
 <div class="row ed-top"><label class="ed-foto">${av(cur,{...c,foto:foto||c.foto})}<input type="file" accept="image/*" data-ed-foto hidden><small>trocar foto</small></label>
 <div class="g"><label>Nome<input name="nome" maxlength="20" value="${E(c.nome)}"></label><label>Cor<input type="color" name="cor" value="${E(c.cor)}"></label></div></div>
 <div class="ed-n">${NUM.map(([k,l])=>n(k,l,c[k])).join("")}</div>
 <div class="lab">Atributos (0 a 3)</div><div class="ed-n">${ATN.map((l,i)=>n("a"+i,l,c.atr[i])).join("")}</div>
 <div class="row"><button class="p g" data-ed="salvar">Salvar</button><button data-ed="voltar">Voltar</button></div>
 ${cur?`<button class="ed-fora" data-ed="fora">${c.off?"Trazer de volta":"Tirar da campanha"}</button>`:""}</div>`;
}
let fcat="arma",busca="";
const item=n=>{if(itens[n])return itens[n];const t=T.find(x=>x[0]==n),a=AMMO.find(x=>x.n==n)||{};return t?{c:t[1],s:t[2],fo:t[3]||0,se:t[4]||0,v:t[5]||0,e:t[6]||"",desc:t[7]||"",heal:HEAL[n]||0,tier:a.tier||1,lote:a.lote||0,cost:a.cost||0}:{c:fcat,s:1,fo:0,se:0,v:0,e:"",desc:"",heal:0,tier:1,lote:0,cost:0}};
const nomes=()=>[...new Set([...T.map(x=>x[0]),...Object.keys(itens)])];
const opts=(l,v)=>l.map(([k,t])=>`<option value="${E(k)}"${k==v?" selected":""}>${E(t)}</option>`).join("");
function its(){
 if(cur===null)return `<input type="search" data-ed-busca placeholder="Procurar item" value="${E(busca)}"><select data-ed-cat>${opts(Object.entries(CAT),fcat)}</select>
 <button class="p" data-ed="abrir" data-id="">Novo item</button>
 <div class="ed-l">${nomes().filter(n=>item(n).c==fcat).map(n=>{const i=item(n);return `<button class="ed-i${i.off?" off":""}" data-ed="abrir" data-id="${E(n)}"><b>${E(n)}</b><small>${i.s} slot · ${i.v} sucata${i.off?" · fora":""}</small></button>`}).join("")}</div>`;
 const i=item(cur),n=(k,l)=>`<label>${l}<input type="number" min="0" step="any" name="${k}" value="${i[k]||0}"></label>`;
 const maos=["arma","branca","unica"].includes(i.c)||!cur;
 return `<div class="card"><div class="lab">${cur?E(cur):"Novo item"}</div>
 ${cur?"":`<label>Nome<input name="nome" maxlength="40"></label>`}
 <label>Categoria<select name="c">${opts(Object.entries(CAT),i.c)}</select></label>
 <div class="ed-n">${n("s","Slots")}${n("v","Sucata")}${n("fo","Mata fome")}${n("se","Mata sede")}${n("heal","Dado de cura")}</div>
 <label>Vira (vazio)<select name="e">${opts([["","Nada"],...T.filter(x=>x[1]=="vazio").map(x=>[x[0],x[0]])],i.e)}</select></label>
 ${maos?`<label>Mãos (armas)<select name="h">${opts([[0,"Automático"],[1,"Uma"],[2,"Duas"]],i.h||0)}</select></label>`:""}
 <label>Descrição<input name="desc" maxlength="200" value="${E(i.desc)}"></label>
 <div class="lab">Munição na oficina</div><p class="dim">Só para a categoria Munição. Lote zero não é fabricado.</p>
 <div class="ed-n">${n("tier","Nível 1 a 3")}${n("lote","Balas por lote")}${n("cost","Custo")}</div>
 <div class="row"><button class="p g" data-ed="salvari">Salvar</button><button data-ed="voltar">Voltar</button></div>
 ${cur?`<button class="ed-fora" data-ed="forai">${i.off?"Trazer de volta":"Tirar do catálogo"}</button>`:""}</div>`;
}
const backs=()=>`<div class="card"><div class="lab">Cofre de backups</div><p class="dim">Uma cópia automática por dia, guardada por 30 dias. As manuais ficam.</p>
 <button class="p" data-ed="copiar">Fazer backup agora</button>
 ${lista.map(b=>`<div class="row ed-b"><div class="g"><b>${new Date(b.created_at).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"})}</b><br><span class="dim">${E(b.label)}</span></div><button data-ed="baixar" data-id="${b.id}">Baixar</button><button data-ed="restaurar" data-id="${b.id}">${armado==b.id?"Confirmar":"Restaurar"}</button></div>`).join("")}</div>`;

function draw(){
 box.innerHTML=`<div class="ed-w"><div class="row"><h2 class="g">EDITOR</h2><button data-ed="fechar">Fechar</button></div>
 <div class="chips"><button data-ed="aba" data-id="p" class="${aba=="p"?"on":""}">Personagens</button><button data-ed="aba" data-id="i" class="${aba=="i"?"on":""}">Itens</button><button data-ed="aba" data-id="b" class="${aba=="b"?"on":""}">Backups</button></div>
 <p class="dim" role="status">${E(aviso)}</p>${aba=="p"?pers():aba=="i"?its():backs()}</div>`;
}
const carregar=async()=>{lista=await api("sm_backups?select=id,created_at,label&order=id.desc&limit=15")};
const copiar=async label=>{const rows=await api("sm_docs?select=path,data");await api("sm_backups",{method:"POST",body:JSON.stringify({label,docs:Object.fromEntries(rows.map(r=>[r.path,r.data]))})})};
const pegar=async id=>(await api("sm_backups?select=docs&id=eq."+id))[0].docs;
const gravar=async()=>{await doc.set(cfg);try{localStorage.setItem(LS,JSON.stringify(cfg))}catch(_){}location.reload()};

async function acao(a,id){
 if(a=="fechar"){box.remove();return}
 if(a=="aba"){aba=id;cur=null;aviso="";if(id=="b")await carregar()}
 if(a=="abrir"){cur=id;foto="";aviso=""}
 if(a=="voltar")cur=null;
 if(a=="salvar"||a=="fora"){
  const v=k=>box.querySelector(`[name="${k}"]`).value,num=k=>Math.max(0,Math.min(999,parseInt(v(k))||0));
  const nome=v("nome").trim();if(!nome){aviso="Dê um nome ao personagem.";draw();return}
  const k=cur||("p"+Date.now().toString(36)),old=ficha(k);
  const c={nome,cor:v("cor"),foto:foto||old.foto||"",atr:ATN.map((_,i)=>Math.min(3,num("a"+i))),off:a=="fora"?!old.off:!!old.off};
  NUM.forEach(([f])=>c[f]=num(f));
  if(c.off&&ids().filter(i=>i!=k&&!ficha(i).off).length<1){aviso="Precisa sobrar pelo menos um personagem.";draw();return}
  cfg={...cfg,[k]:c};await gravar();return;
 }
 if(a=="salvari"||a=="forai"){
  const q=k=>box.querySelector(`[name="${k}"]`),num=k=>Math.max(0,parseFloat(q(k)?.value)||0);
  const nome=cur||q("nome").value.trim();
  if(!nome||(!cur&&nomes().some(n=>n.toLowerCase()==nome.toLowerCase()))){aviso="Use um nome novo para o item.";draw();return}
  const old=item(nome);
  itens={...itens,[nome]:{c:q("c").value,s:num("s"),v:num("v"),fo:num("fo"),se:num("se"),heal:num("heal"),e:q("e").value,desc:q("desc").value.trim(),h:num("h"),tier:Math.min(3,Math.max(1,num("tier"))),lote:num("lote"),cost:num("cost"),off:a=="forai"?!old.off:!!old.off}};
  await SMDB.doc("editor/itens").set(itens);try{localStorage.setItem(LI,JSON.stringify(itens))}catch(_){}location.reload();return;
 }
 if(a=="copiar"){await copiar("manual");await carregar();aviso="Backup guardado."}
 if(a=="baixar"){const u=URL.createObjectURL(new Blob([JSON.stringify(await pegar(id))],{type:"application/json"})),l=document.createElement("a");l.href=u;l.download=`sinal-morto-backup-${id}.json`;l.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
 if(a=="restaurar"){
  if(armado!=id){armado=id;aviso="Toque em Confirmar para voltar a esta cópia. O estado atual é salvo antes."}
  else{armado=0;const d=await pegar(id);await copiar("antes de restaurar");
   await api("sm_docs",{method:"POST",headers:{Prefer:"resolution=merge-duplicates"},body:JSON.stringify(Object.entries(d).map(([path,data])=>({path,data})))});
   location.reload();return}
 }
 draw();
}
function abrir(){
 box=document.createElement("div");box.id="ed";document.body.append(box);aba="p";cur=null;aviso="";draw();
 box.onclick=e=>{const b=e.target.closest("[data-ed]");if(b)acao(b.dataset.ed,b.dataset.id).catch(x=>{aviso="Não deu certo: "+x.message;draw()})};
 box.oninput=e=>{if(!e.target.matches("[data-ed-busca]"))return;busca=e.target.value;const t=busca.toLowerCase();box.querySelectorAll(".ed-i").forEach(b=>b.hidden=!b.dataset.id.toLowerCase().includes(t))};
 box.onchange=async e=>{if(e.target.matches("[data-ed-cat]")){fcat=e.target.value;busca="";draw();return}const f=e.target.matches("[data-ed-foto]")&&e.target.files[0];if(!f)return;
  try{const im=await createImageBitmap(f),s=Math.min(im.width,im.height),cv=document.createElement("canvas");cv.width=cv.height=160;
   cv.getContext("2d").drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,160,160);foto=cv.toDataURL("image/jpeg",.75);
   e.target.parentNode.querySelector("img,b").outerHTML=`<img src="${foto}" alt="">`}catch(_){aviso="Não consegui ler essa imagem."}};
}
document.addEventListener("click",e=>{if(e.target.closest("[data-ed-abrir]"))abrir()});
return{botao:()=>`<div class="card"><div class="lab">Oficina do Mestre</div><p class="dim">Personagens, itens e backups, sem mexer em código.</p><button class="p" data-ed-abrir>Abrir editor</button></div>`};
})();
