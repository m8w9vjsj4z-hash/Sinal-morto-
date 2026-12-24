/* Sinal Morto (v38) — Baú da Base (Mansão Callahan), Veículos (Baú/Combustível/Integridade), Abrigo Evolutivo e Facções (SMBASE). */
var SMBASE=(()=>{
let C=null;
let storeTarget="",storeItem="",storeQty="1";
let facF={id:"",n:"",st:"neutro",d:""};
let chestEdit=false,chName="",chCap="",chDono="";

const S_ICO=id=>`<svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-${id}"/></svg>`;
const CH0=()=>({name:"Mansão Callahan",dono:"Callahan",unlocked:false,cap:1000,items:[]});
const perm=ch=>ch.dono?`Permissão de ${ch.dono}`:"Acesso ao baú";
const SH0=()=>({own:false,perimetro:0,enfermaria:0,horta:0,antena:0});
const FAC_ST={
 hostil:{l:"Hostil",cls:"red"},
 tenso:{l:"Tenso",cls:"gold"},
 neutro:{l:"Neutro",cls:"dim"},
 amigavel:{l:"Amigável",cls:"ok"},
 aliado:{l:"Aliado",cls:"ok"}
};
const SH_MODS={
 perimetro:{l:"Perímetro Reforçado",custo:[180000,450000,900000],desc:"Reduz risco de emboscada e protege o acampamento."},
 enfermaria:{l:"Enfermaria",custo:[200000,500000,950000],desc:"Melhora recuperação de PV, condições e estabiliza infecção no descanso."},
 horta:{l:"Coletor e Horta",custo:[150000,380000,750000],desc:"Gera água e suprimentos ao virar o dia ou em dias de chuva."},
 antena:{l:"Antena de Base",custo:[120000,320000,650000],desc:"Amplifica o alcance e reduz a interferência do rádio R-47."}
};

const chestOf=o=>({...CH0(),...(o?.baseChest||{})});
const shelterOf=o=>({...SH0(),...(o?.shelter||{})});
const usedSlots=items=>C.r2((items||[]).reduce((a,x)=>a+(x.s||0)*(x.q||1),0));
const sameItem=(a,b)=>["n","c","s","v","fo","se","so","e","ic","desc","ov","qual","h","bs","dur","durMax"].every(k=>(a[k]||"")==(b[k]||""));

function putIn(list,it,qty){
 const ex=list.find(x=>sameItem(x,it));
 if(ex)ex.q=C.clamp(ex.q+qty,1,999);
 else list.push({...it,id:C.uid(),q:C.clamp(qty,1,999)});
}

function consumeFuel(km){
 if(!C)return null;
 const grp=C.grp(),veics=grp.veic||[];
 if(!veics.length)return{hasVeh:false};
 const v=veics.find(x=>x.active)||veics[0];
 const vi=SMV.veic(v);
 const curInt=typeof v.intg==="number"?v.intg:100;
 const need=km/vi.kml,used=Math.min(vi.litros,need),left=Math.max(0,vi.litros-need);
 const fuel=Math.round(left/vi.tank*10000)/100;
 const wear=km>=100?3:km>=40?2:1;
 const nextInt=Math.max(0,curInt-wear);
 C.saveG(o=>({...o,veic:(o.veic||[]).map(x=>x.id==v.id?{...x,fuel,intg:nextInt}:x)}));
 return{hasVeh:true,name:v.n,used,need,left,intg:nextInt};
}

function storageBody(targetId,items,cap,pid,d){
 const E=C.E,N=C.N,used=usedSlots(items),freeS=C.r2(Math.max(0,cap-used));
 const pc=cap>0?Math.min(100,used/cap*100):0;
 const myItems=(d?.items||[]).filter(x=>!x.eq&&!x.worn);
 const isOpen=storeTarget==targetId;
 const selIt=isOpen?myItems.find(x=>x.id==storeItem):null;
 return `<div class="row" style="margin-top:6px"><span class="dim g" style="font-size:12px">${N(used)} / ${N(cap)} slots (${N(freeS)} livres)</span>${d&&myItems.length?`<button class="mini-b${isOpen?" p":""}" data-bs="openst" data-id="${E(targetId)}">${isOpen?"Fechar":"Guardar da mochila"}</button>`:""}</div>
  <div class="bar" style="height:10px;--cap:10"><i style="width:${pc}%;background:${pc>90?"var(--red)":"var(--acc)"}"></i><b></b></div>
  ${isOpen&&d?`<div class="bs-dep">
   <select data-bsi="item" aria-label="Item da mochila"><option value="">Escolher item de ${E(C.P[pid])}…</option>${myItems.map(i=>`<option value="${E(i.id)}" ${storeItem==i.id?"selected":""}>${E(i.n)} (×${N(i.q)} · ${N(i.s)} sl)</option>`).join("")}</select>
   ${selIt?`<div class="row"><input data-bsi="qty" inputmode="numeric" style="max-width:84px" placeholder="Qtd" value="${E(storeQty)}"><button class="p g" data-bs="dep" data-id="${E(targetId)}">Guardar ${E(selIt.n)}</button></div>`:""}
  </div>`:""}
  ${items.length?items.map(i=>`<div class="it">${C.ic(i)}<div class="g"><b>${E(i.n)}</b> <span class="tag">×${N(i.q)}</span>${i.qual=="cal"?' <span class="tag cal-tag">CALIBRADA</span>':i.qual=="imp"?' <span class="tag imp-tag">IMPROVISADA</span>':""}<br><span class="dim">${N(i.s)} slot${i.s==1?"":"s"}${i.q>1?" · "+N(C.r2(i.s*i.q))+" total":""}</span>${i.desc?`<div class="it-desc">${E(i.desc)}</div>`:""}</div>
   <div class="col">${d?(i.q>1?`<button class="p" data-bs="take" data-id="${E(targetId)}|${E(i.id)}|1">Pegar 1</button><button data-bs="take" data-id="${E(targetId)}|${E(i.id)}|all">Pegar ×${N(i.q)}</button>`:`<button class="p" data-bs="take" data-id="${E(targetId)}|${E(i.id)}|1">Pegar</button>`):""}${C.master()?`<button data-bs="rem" data-id="${E(targetId)}|${E(i.id)}">Remover</button>`:""}</div></div>`).join("")
   :`<p class="dim" style="margin:8px 0 0;font-size:12px">Baú vazio.</p>`}`;
}

function baseChestCard(m){
 const grp=C.grp(),ch=chestOf(grp),E=C.E,N=C.N,pid=C.who(),d=pid?C.plain()[pid]:null;
 const mCtrl=m?`<div class="bs-mbar">
  <div class="row">
   <span class="g" style="font-size:12.5px"><b>${E(perm(ch))}:</b> <span class="${ch.unlocked?"ok":"red"}">${ch.unlocked?"SIM (Liberado)":"NÃO (Bloqueado)"}</span></span>
   <button class="${ch.unlocked?"p":""}" data-bs="chtog">${ch.unlocked?"SIM":"NÃO"}</button>
  </div>
  <div class="row" style="margin-top:6px">
   <button class="mini-b" data-bs="chedit">${chestEdit?"Fechar edição":"Editar nome / slots"}</button>
  </div>
  ${chestEdit?`<div class="row" style="margin-top:6px"><input class="g" data-bsi="chname" maxlength="40" placeholder="Nome do baú" value="${E(chName)}"><input data-bsi="chcap" inputmode="numeric" style="max-width:96px" placeholder="Slots" value="${E(chCap)}"><input class="g" data-bsi="chdono" maxlength="30" placeholder="Quem dá permissão (vazio: ninguém)" value="${E(chDono)}"><button class="p" data-bs="chsave" style="width:auto">Salvar</button></div>`:""}
 </div>`:"";

 if(!ch.unlocked&&!m){
  return `<div class="card bs-locked"><div class="row"><div class="lab g">${S_ICO("lock")} ${E(ch.name)}</div><span class="tag red">BLOQUEADO</span></div>
   <p class="dim" style="margin:6px 0 0">${E(perm(ch))}: <b>NÃO</b>. Sem autorização para guardar itens no momento.</p></div>`;
 }
 return `<div class="card${ch.unlocked?"":" bs-locked"}">
  <div class="row"><div class="lab g">${S_ICO(ch.unlocked?"chest":"lock")} ${E(ch.name)}</div><span class="tag${ch.unlocked?" ok":" red"}">${ch.unlocked?N(ch.cap)+" SLOTS":"BLOQUEADO"}</span></div>
  ${mCtrl}
  ${ch.unlocked||m?storageBody("base",ch.items||[],ch.cap,pid,d):""}
 </div>`;
}

function vehiclesCard(m){
 const grp=C.grp(),V=grp.veic||[],E=C.E,N=C.N,pid=C.who(),d=pid?C.plain()[pid]:null;
 const hasGas=d&&(d.items||[]).some(i=>/combustivel|gasolina|diesel/.test(SMICON.norm(i.n))&&i.q>0);
 const hasRep=d&&(d.items||[]).some(i=>(i.c=="comp"||i.c=="ferr")&&i.q>0);
 const g=C.gForm();

 return `<div class="card"><div class="lab">${S_ICO("car")} Veículos (${V.length})</div>
  ${V.length?V.map(v=>{
   const vi=SMV.veic(v),fuel=Math.round(vi.pct);
   const intg=typeof v.intg==="number"?C.clamp(Math.round(v.intg),0,100):100;
   const items=v.items||[],isAct=v.active||(V.length==1);
   return `<div class="bs-veh${isAct?" act":""}">
    <div class="row"><div class="g"><b>${E(v.n)}</b>${isAct?' <span class="tag gold">EM USO</span>':""}</div>${m?`${V.length>1&&!v.active?`<button class="mini-b" data-bs="vact" data-id="${E(v.id)}">Usar</button>`:""}<button class="mini-b" data-a="vx" data-id="${E(v.id)}" aria-label="Remover">×</button>`:""}</div>
    <div class="attr-grid" style="margin-top:6px">
     <div class="attr"><div class="row"><span class="lab g">${S_ICO("gas")} Combustível</span><b class="${fuel<=20?"red":fuel<=40?"gold":"ok"}">${SMV.num(vi.litros)} / ${SMV.num(vi.tank)} L</b></div>
      <div class="bar" style="--cap:10"><i style="width:${fuel}%;background:${fuel<=20?"var(--red)":fuel<=40?"var(--acc)":"var(--ok)"}"></i><b></b></div>
      ${m?`<div class="two" style="margin-top:4px"><button data-bs="vf" data-id="${E(v.id)}|-5">−5 L</button><button data-bs="vf" data-id="${E(v.id)}|5">+5 L</button></div>`:""}
     </div>
     <div class="attr"><div class="row"><span class="lab g">${S_ICO("warn")} Integridade</span><b class="${intg<=25?"red":intg<=50?"gold":"ok"}">${intg}%</b></div>
      <div class="bar" style="--cap:10"><i style="width:${intg}%;background:${intg<=25?"var(--red)":intg<=50?"var(--acc)":"var(--ok)"}"></i><b></b></div>
      ${m?`<div class="two" style="margin-top:4px"><button data-bs="vi" data-id="${E(v.id)}|-10">−10%</button><button data-bs="vi" data-id="${E(v.id)}|10">+10%</button></div>`:""}
     </div>
    </div>
    <div class="row" style="margin-top:6px">
     ${hasGas&&fuel<100?`<button class="g mini-b" data-bs="vgas" data-id="${E(v.id)}">Abastecer (+${SMV.num(SMV.cfg(grp).galao)} L · 1 Galão)</button>`:""}
     ${hasRep&&intg<100?`<button class="g mini-b" data-bs="vrep" data-id="${E(v.id)}">Reparar (+25% · 1 Peça)</button>`:""}
    </div>
    <p class="dim" style="margin:6px 0 0;font-size:12px">${vi.l} · faz ${SMV.num(vi.kml)} km/L · autonomia atual ${Math.floor(vi.litros*vi.kml)} km</p>
    ${m?`<details class="m-list" data-dk="vcfg-${v.id}" style="margin-top:6px"><summary>Editar veículo</summary>
     <div class="vg-grid">
      <label>Nome<input data-bsv="${E(v.id)}|n" maxlength="40" value="${E(v.n)}"></label>
      <label>Slots de carga<input data-bsv="${E(v.id)}|cap" inputmode="numeric" value="${N(v.cap)}"></label>
      <label>Tipo<select data-bsv="${E(v.id)}|tipo">${Object.entries(SMV.TIPOS).map(([k,t])=>`<option value="${k}" ${vi.tipo==k?"selected":""}>${t.l}</option>`).join("")}</select></label>
      <label>Tanque (litros)<input data-bsv="${E(v.id)}|tank" inputmode="decimal" value="${SMV.num(vi.tank)}"></label>
      <label>Km por litro<input data-bsv="${E(v.id)}|kml" inputmode="decimal" value="${SMV.num(vi.kml)}"></label>
      <label>Litros no tanque<input data-bsv="${E(v.id)}|litros" inputmode="decimal" value="${SMV.num(vi.litros)}"></label>
     </div></details>`:""}
    <details class="m-list" data-dk="veh-${v.id}" style="margin-top:6px"><summary>Porta-malas (${N(usedSlots(items))}/${N(v.cap)} slots · ${items.length} itens)</summary>
     ${storageBody("v:"+v.id,items,v.cap,pid,d)}
    </details>
   </div>`;
  }).join(""):`<p class="dim" style="margin:6px 0">Nenhum veículo no momento. Quando o grupo conseguir um, combustível, integridade e porta-malas aparecem aqui.</p>`}
  ${m?`<div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)"><input id="g-vn" data-g="vn" placeholder="Nome do veículo (ex.: Caminhonete)" value="${E(g.vn)}"><div class="row"><input id="g-vc" data-g="vc" inputmode="numeric" placeholder="Slots de carga (ex.: 60)" value="${E(g.vc)}"><button class="p" data-a="va" style="width:auto">Adicionar</button></div></div>`:""}
 </div>`;
}

function shelterCard(m){
 const grp=C.grp(),sh=shelterOf(grp),E=C.E,N=C.N,pid=C.who();
 const pay=m||C.canPay(pid),sal=(grp.base||0)+(grp.log||[]).reduce((a,x)=>a+x.v,0);

 if(!sh.own){
  if(!m)return "";
  return `<div class="card"><div class="row"><div class="g"><div class="lab">${S_ICO("home")} Abrigo Evolutivo</div><span class="dim" style="font-size:12px">Desativado (grupo na mansão do Callahan). Ative quando tiverem o próprio abrigo.</span></div><button data-bs="shtog">Ativar</button></div></div>`;
 }
 return `<div class="card"><div class="row"><div class="lab g">${S_ICO("home")} Abrigo Próprio (Evolução)</div>${m?`<button class="mini-b" data-bs="shtog">Desativar</button>`:""}</div>
  <p class="dim" style="margin:4px 0 8px">Melhorias permanentes do abrigo do grupo (cada módulo vai do Nv. 0 ao Nv. 3).</p>
  ${Object.entries(SH_MODS).map(([k,v])=>{
   const lv=C.clamp(sh[k]||0,0,3),nextCost=lv<3?v.custo[lv]:0;
   return `<div class="cod"><div class="g"><b>${E(v.l)}</b> <span class="tag${lv>=3?" ok":lv>0?" gold":""}">NV.${lv}/3</span><br><span class="dim" style="font-size:11.5px">${E(v.desc)}</span></div>
    <div class="col">${lv<3&&pay?`<button class="mini-b${sal>=nextCost?" p":""}" data-bs="shup" data-id="${k}">Nv.${lv+1} (${N(nextCost)})</button>`:""}${m?`<div class="two"><button data-bs="shm" data-id="${k}|-1">−</button><button data-bs="shm" data-id="${k}|1">+</button></div>`:""}</div></div>`;
  }).join("")}
 </div>`;
}

function factionsCard(m){
 const grp=C.grp(),list=grp.faccoes||[],E=C.E;
 const form=m?`<div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--line)">
  <div class="lab" style="font-size:11px">${facF.id?"Editar facção":"Nova facção"}</div>
  <input data-fac="n" maxlength="44" placeholder="Nome da facção (ex.: Guarda do Callahan, Corvos)" value="${E(facF.n)}">
  <div class="chips">${Object.entries(FAC_ST).map(([k,v])=>`<button data-bs="fst" data-id="${k}" class="${facF.st==k?"on":""}">${E(v.l)}</button>`).join("")}</div>
  <textarea data-fac="d" rows="2" maxlength="240" placeholder="Relação, líder, território ou nota (opcional)">${E(facF.d)}</textarea>
  <div class="row"><button class="p g" data-bs="fsave">${facF.id?"Salvar facção":"Adicionar facção"}</button>${facF.id?`<button data-bs="fno">Cancelar</button>`:""}</div>
 </div>`:"";

 return `<div class="card"><div class="lab">${S_ICO("flag")} Facções e reputação (${list.length})</div>
  ${!m?`<p class="dim" style="margin:4px 0">Posição atual das facções da cidade em relação ao grupo.</p>`:""}
  ${list.length?list.map(x=>{
   const st=FAC_ST[x.st]||FAC_ST.neutro;
   return `<div class="it bs-fac bs-fac-${x.st||"neutro"}"><div class="g"><b>${E(x.n)}</b> <span class="tag ${st.cls}">${E(st.l.toUpperCase())}</span>${x.d?`<div class="it-desc">${E(x.d)}</div>`:""}</div>
    ${m?`<div class="col"><div class="two"><button data-bs="fstep" data-id="${E(x.id)}|-1">−</button><button data-bs="fstep" data-id="${E(x.id)}|1">+</button></div><button data-bs="fedit" data-id="${E(x.id)}">Editar</button><button data-bs="fdel" data-id="${E(x.id)}">Apagar</button></div>`:""}
   </div>`;
  }).join(""):`<p class="dim" style="margin:6px 0">Nenhuma facção registrada ainda.</p>`}
  ${form}
 </div>`;
}

document.addEventListener("input",e=>{
 if(!C)return;
 const D=e.target?.dataset||{};
 if(D.bsi=="qty")storeQty=e.target.value;
 if(D.bsi=="chname")chName=e.target.value;
 if(D.bsi=="chcap")chCap=e.target.value;
 if(D.bsi=="chdono")chDono=e.target.value;
 if(D.fac!==undefined)facF[D.fac]=e.target.value;
});
document.addEventListener("change",e=>{
 if(!C)return;
 if(e.target?.dataset?.bsi=="item"){storeItem=e.target.value;storeQty="1";C.draw()}
});

document.addEventListener("click",async e=>{
 const b=e.target.closest&&e.target.closest("[data-bs]");
 if(!b||!C)return;
 e.stopPropagation();
 const act=document.activeElement;if(act&&/INPUT|SELECT|TEXTAREA/.test(act.tagName))act.blur();
 const a=b.dataset.bs,id=b.dataset.id,master=C.master(),pid=C.who();

 if(a=="chtog"){
  if(!master)return;
  const cur=chestOf(C.grp()),next=!cur.unlocked;
  C.saveG(o=>({...o,baseChest:{...chestOf(o),unlocked:next}}));
  C.say(next?`${perm(cur)}: SIM (${cur.cap} slots liberados)!`:`${perm(cur)}: NÃO (baú bloqueado).`,3500);return;
 }
 if(a=="chedit"){
  if(!master)return;
  const cur=chestOf(C.grp());
  chestEdit=!chestEdit;chName=cur.name;chCap=String(cur.cap);chDono=cur.dono;C.draw();return;
 }
 if(a=="chsave"){
  if(!master)return;
  const name=chName.trim()||"Mansão Callahan",cap=Math.max(1,parseInt(chCap)||1000);
  C.saveG(o=>({...o,baseChest:{...chestOf(o),name,cap,dono:chDono.trim()}}));
  chestEdit=false;C.say(`Baú atualizado: ${name} (${cap} slots).`,3000);return;
 }

 if(a=="openst"){
  storeTarget=storeTarget==id?"":id;storeItem="";storeQty="1";C.draw();return;
 }
 if(a=="dep"){
  const d=pid&&C.plain()[pid];if(!d)return;
  const it0=(d.items||[]).find(x=>x.id==storeItem&&!x.eq&&!x.worn);if(!it0)return;
  const qty=C.clamp(parseInt(storeQty)||1,1,it0.q);
  const {id:_i,q:_q,eq:_e,worn:_w,...clean}=it0;
  const need=C.r2((clean.s||0)*qty);
  const ok=await C.txG(o=>{
   if(id=="base"){
    const ch=chestOf(o);
    if(!ch.unlocked&&!master)return "Sem permissão para acessar este baú.";
    if(usedSlots(ch.items)+need>ch.cap+1e-6)return `Não cabe no baú (limite ${ch.cap} slots).`;
    const list=C.clone(ch.items||[]);putIn(list,clean,qty);
    return{...o,baseChest:{...ch,items:list}};
   }
   const vid=id.slice(2),veics=C.clone(o.veic||[]),v=veics.find(x=>x.id==vid);
   if(!v)return "Veículo não encontrado.";
   if(usedSlots(v.items||[])+need>v.cap+1e-6)return `Não cabe no porta-malas de ${v.n} (limite ${v.cap} slots).`;
   v.items=v.items||[];putIn(v.items,clean,qty);
   return{...o,veic:veics};
  });
  if(ok){
   C.mod(dd=>{
    const x=dd.items.find(y=>y.id==it0.id);if(!x)return;
    const qUse=Math.min(qty,x.q);x.q-=qUse-1;C.drop(dd,x);
    C.note(dd,`Guardou ${qUse}× ${x.n} em ${id=="base"?chestOf(C.grp()).name:"veículo"}`);
   });
   storeItem="";storeQty="1";C.say(`Guardou ${qty}× ${clean.n}!`,2500);
  }
  return;
 }
 if(a=="take"){
  const[tid,iid,mode]=String(id||"").split("|");
  const d=pid&&C.plain()[pid];if(!d)return;
  const grp=C.grp();
  const srcList=tid=="base"?(chestOf(grp).items||[]):((grp.veic||[]).find(x=>x.id==tid.slice(2))?.items||[]);
  const it0=srcList.find(x=>x.id==iid);if(!it0)return;
  const want=mode=="all"?it0.q:1;
  const err0=C.noRoom(d,C.r2((it0.s||0)*want));
  if(err0){C.say(err0);return}
  let takenQ=0,takenClean=null;
  const ok=await C.txG(o=>{
   if(tid=="base"){
    const ch=chestOf(o);if(!ch.unlocked&&!master)return "Sem permissão para acessar este baú.";
    const list=C.clone(ch.items||[]),ix=list.findIndex(x=>x.id==iid);
    if(ix<0)return "Item não está mais no baú.";
    const q=Math.min(want,list[ix].q);
    const {id:_i,q:_q,...cl}=list[ix];takenQ=q;takenClean=cl;
    if(list[ix].q>q)list[ix].q-=q;else list.splice(ix,1);
    return{...o,baseChest:{...ch,items:list}};
   }
   const vid=tid.slice(2),veics=C.clone(o.veic||[]),v=veics.find(x=>x.id==vid);
   if(!v)return "Veículo não encontrado.";
   const list=v.items||[],ix=list.findIndex(x=>x.id==iid);
   if(ix<0)return "Item não está mais no veículo.";
   const q=Math.min(want,list[ix].q);
   const {id:_i,q:_q,...cl}=list[ix];takenQ=q;takenClean=cl;
   if(list[ix].q>q)list[ix].q-=q;else list.splice(ix,1);
   v.items=list;
   return{...o,veic:veics};
  });
  if(ok&&takenClean&&takenQ>0){
   C.mod(dd=>{C.put(dd,takenClean,takenQ);C.note(dd,`Pegou ${takenQ}× ${takenClean.n} do baú`)});
   C.say(`Pegou ${takenQ}× ${takenClean.n}!`,2500);
  }
  return;
 }
 if(a=="rem"){
  if(!master)return;
  const[tid,iid]=String(id||"").split("|");
  if(!C.sure("bsrem"+iid))return;
  C.saveG(o=>{
   if(tid=="base"){const ch=chestOf(o);return{...o,baseChest:{...ch,items:(ch.items||[]).filter(x=>x.id!=iid)}}}
   const vid=tid.slice(2);
   return{...o,veic:(o.veic||[]).map(v=>v.id==vid?{...v,items:(v.items||[]).filter(x=>x.id!=iid)}:v)};
  });return;
 }

 if(a=="vact"){if(!master)return;C.saveG(o=>({...o,veic:(o.veic||[]).map(v=>({...v,active:v.id==id}))}));return}
 if(a=="vf"||a=="vi"){
  if(!master)return;
  const[vid,dv]=String(id||"").split("|"),delta=+dv||0,field=a=="vf"?"fuel":"intg";
  C.saveG(o=>({...o,veic:(o.veic||[]).map(v=>{
   if(v.id!=vid)return v;
   const step=field=="fuel"?delta/SMV.veic(v).tank*100:delta; /* combustível anda em litros */
   return{...v,[field]:C.clamp((typeof v[field]==="number"?v[field]:100)+step,0,100)};
  })}));
  return;
 }
 if(a=="vgas"||a=="vrep"){
  const d=pid&&C.plain()[pid];if(!d)return;
  const it=a=="vgas"
   ?(d.items||[]).find(i=>/combustivel|gasolina|diesel/.test(SMICON.norm(i.n))&&i.q>0)
   :(d.items||[]).find(i=>(i.c=="comp"||i.c=="ferr")&&i.q>0);
  if(!it){C.say(a=="vgas"?"Sem galão de combustível na mochila.":"Sem componente ou ferramenta na mochila.");return}
  const field=a=="vgas"?"fuel":"intg",litros=SMV.cfg(C.grp()).galao;
  const ok=await C.txG(o=>{
   const veics=C.clone(o.veic||[]),v=veics.find(x=>x.id==id);if(!v)return "Veículo não encontrado.";
   const cur=typeof v[field]==="number"?v[field]:100;
   if(cur>=100)return a=="vgas"?"Tanque já está cheio.":"Veículo já está em 100%.";
   v[field]=C.clamp(cur+(a=="vgas"?litros/SMV.veic(v).tank*100:25),0,100);
   return{...o,veic:veics};
  });
  if(ok){
   C.mod(dd=>{const x=dd.items.find(y=>y.id==it.id);if(!x)return;C.drop(dd,x);C.note(dd,`Usou 1× ${x.n} no veículo`)});
   C.say(a=="vgas"?`Abastecido (+${SMV.num(litros)} L usando ${it.n})!`:`Reparado (+25% usando ${it.n})!`,3000);
  }
  return;
 }

 if(a=="shtog"){
  if(!master)return;
  const cur=shelterOf(C.grp()),next=!cur.own;
  C.saveG(o=>({...o,shelter:{...shelterOf(o),own:next}}));
  C.say(next?"Abrigo próprio ATIVADO!":"Abrigo próprio desativado.",3000);return;
 }
 if(a=="shm"){
  if(!master)return;
  const[k,dv]=String(id||"").split("|"),delta=+dv||0;
  if(!SH_MODS[k])return;
  C.saveG(o=>{const sh=shelterOf(o);return{...o,shelter:{...sh,[k]:C.clamp((sh[k]||0)+delta,0,3)}}});return;
 }
 if(a=="shup"){
  const modObj=SH_MODS[id];if(!modObj)return;
  if(!master&&!C.canPay(pid)){C.say("Você não pode mexer na sucata do grupo.");return}
  const sh=shelterOf(C.grp()),curLv=C.clamp(sh[id]||0,0,3);if(curLv>=3)return;
  const custo=modObj.custo[curLv];
  if(!C.sure("shup"+id+curLv)){C.say(`Melhorar ${modObj.l} p/ Nv.${curLv+1} por ${C.N(custo)} sucata? Toque de novo.`,4500);return}
  const ok=await C.txG(o=>{
   const s=shelterOf(o),lv=C.clamp(s[id]||0,0,3);if(lv>=3)return "Já está no nível máximo.";
   const sal=(o.base||0)+(o.log||[]).reduce((a,x)=>a+x.v,0);
   if(sal<modObj.custo[lv])return "Sucata insuficiente: precisa de "+C.N(modObj.custo[lv])+".";
   return{...o,shelter:{...s,[id]:lv+1},log:[...(o.log||[]),{id:C.uid(),t:`Abrigo · ${modObj.l} Nv.${lv+1}`,v:-modObj.custo[lv]}]};
  });
  if(ok){
   C.logDiary&&C.logDiary("prod",`Abrigo melhorado: ${modObj.l} Nv.${curLv+1}.`);
   C.say(`${modObj.l} subiu para Nv.${curLv+1}!`,3500);
  }
  return;
 }

 if(a=="fst"){if(master&&FAC_ST[id]){facF.st=id;C.draw()}return}
 if(a=="fno"){facF={id:"",n:"",st:"neutro",d:""};C.draw();return}
 if(a=="fedit"){
  if(!master)return;
  const x=(C.grp().faccoes||[]).find(y=>y.id==id);if(!x)return;
  facF={id:x.id,n:x.n,st:x.st||"neutro",d:x.d||""};C.draw();return;
 }
 if(a=="fdel"){
  if(!master||!C.sure("fdel"+id))return;
  C.saveG(o=>({...o,faccoes:(o.faccoes||[]).filter(x=>x.id!=id)}));
  if(facF.id==id)facF={id:"",n:"",st:"neutro",d:""};return;
 }
 if(a=="fstep"){
  if(!master)return;
  const[fid,dv]=String(id||"").split("|"),ord=Object.keys(FAC_ST);
  C.saveG(o=>({...o,faccoes:(o.faccoes||[]).map(x=>{
   if(x.id!=fid)return x;
   const ix=Math.max(0,ord.indexOf(x.st||"neutro"));
   return{...x,st:ord[C.clamp(ix+(+dv||0),0,ord.length-1)]};
  })}));return;
 }
 if(a=="fsave"){
  if(!master)return;
  const n=facF.n.trim();if(!n){C.say("Digite o nome da facção.");return}
  const eid=facF.id,d_=facF.d.trim(),st=FAC_ST[facF.st]?facF.st:"neutro";
  C.saveG(o=>{
   const list=C.clone(o.faccoes||[]);
   if(eid){const x=list.find(y=>y.id==eid);if(x)Object.assign(x,{n,st,d:d_})}
   else list.push({id:C.uid(),n,st,d:d_});
   return{...o,faccoes:list};
  });
  facF={id:"",n:"",st:"neutro",d:""};C.say("Facção salva!",2500);
 }
},true);

function setVeh(id,field,val){
 if(!C||!C.master())return;
 C.saveG(o=>({...o,veic:(o.veic||[]).map(v=>{
  if(v.id!=id)return v;
  const cur=SMV.veic(v);
  if(field=="n")return val.trim()?{...v,n:val.trim().slice(0,40)}:v;
  if(field=="cap"){const c=parseInt(String(val).replace(/\D/g,""));return c>0?{...v,cap:c}:v}
  if(field=="tipo"){const t=SMV.TIPOS[val];return t?{...v,tipo:val,tank:t.tank,kml:t.kml,fuel:cur.pct}:v}
  if(field=="litros"){const n=parseFloat(String(val).replace(",","."));return isNaN(n)?v:{...v,fuel:C.clamp(n/cur.tank*100,0,100)}}
  const n=SMV.pos(val,cur[field]);
  /* mudar o tanque mantém os mesmos litros dentro dele */
  return field=="tank"?{...v,tank:n,fuel:C.clamp(cur.litros/n*100,0,100)}:{...v,[field]:n};
 })}));
}

return{init(ctx){C=ctx},setVeh,baseChestCard,vehiclesCard,shelterCard,factionsCard,consumeFuel,shelterOf};
})();

/* ficha do veículo (só o Mestre): tipo, tanque, consumo e litros */
document.addEventListener("change",e=>{
 const key=e.target?.dataset?.bsv;
 if(!key||typeof SMBASE==="undefined")return;
 SMBASE.setVeh(...key.split("|"),e.target.value);
});
