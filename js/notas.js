/* Sinal Morto (v30) — Caderno de pistas e notas (SMNOTAS). */
var SMNOTAS=(()=>{
const NTAGS={pista:"Pista",cod:"Código / Freq.",obj:"Objetivo",npc:"Pessoa"};
let C=null,ntab="grp",nfil="",nt={t:"",b:"",tag:"pista",eid:""};

function reset(onlyMe){
 if(onlyMe&&ntab!=="me")return;
 nt={t:"",b:"",tag:"pista",eid:""};
}

function view(){
 const isGrp=ntab=="grp",master=C.master(),me=C.me(),sel=C.sel();
 const wid=C.who(),d=C.plain()[wid],grp=C.grp(),P=C.P,E=C.E;
 const list=(isGrp?(grp.notas||[]):(d?.notas||[])).filter(x=>!nfil||x.tag==nfil);
 const sorted=[...list].sort((a,b)=>(!!a.done)-(!!b.done)||(b.at||0)-(a.at||0));
 const canEdit=x=>master||!isGrp||x.by==me;
 const pSel=master&&!isGrp
  ?`<div class="chips">${Object.keys(P).map(k=>`<button data-a="sel" data-id="${k}" class="${k==sel?"on":""}">${C.av(k,"mini")}${P[k]}</button>`).join("")}</div>`
  :"";
 const form=isGrp||d
  ?`<div class="card${nt.eid?" editing":""}" id="nota-form"><div class="lab">${nt.eid?"Editar anotação":isGrp?"Nova pista do grupo":"Nova nota pessoal"}</div>
     <input data-nt="t" maxlength="80" placeholder="Título ou código (ex.: Senha Ala B · 94,5 FM)" value="${E(nt.t)}">
     <textarea data-nt="b" maxlength="600" rows="3" placeholder="Detalhes da pista, anotação ou teoria…">${E(nt.b)}</textarea>
     <div class="chips">${Object.entries(NTAGS).map(([k,l])=>`<button data-nt-a="ntag" data-id="${k}" class="${nt.tag==k?"on":""}">${l}</button>`).join("")}</div>
     <div class="row"><button class="p g" data-nt-a="nsave">${nt.eid?"Salvar alterações":"Anotar"}</button>${nt.eid?`<button data-nt-a="nno">Cancelar</button>`:""}</div></div>`
  :`<div class="card"><p class="dim">${E(P[wid])} ainda não tem ficha aberta.</p></div>`;
 return `<div class="chips">
   <button data-nt-a="ntab" data-id="grp" class="${isGrp?"on":""}">Pistas do grupo (${(grp.notas||[]).length})</button>
   <button data-nt-a="ntab" data-id="me" class="${!isGrp?"on":""}">${master?"Notas de "+E(P[sel]):"Minhas notas"} (${(d?.notas||[]).length})</button>
  </div>${pSel}${form}
  <div class="chips">${[["","Tudo"],...Object.entries(NTAGS)].map(([k,l])=>`<button data-nt-a="nfil" data-id="${k}" class="${nfil==k?"on":""}">${l}</button>`).join("")}</div>
  ${sorted.map(x=>`<div class="card nota-card${x.done?" done":""}">
   <div class="row"><button class="nchk" data-nt-a="ndone" data-id="${E(x.id)}" aria-label="Marcar como resolvida">${x.done?"✓":""}</button>
   <div class="g"><b>${E(x.t)}</b> <span class="tag">${E(NTAGS[x.tag]||"Pista")}</span></div></div>
   ${x.b?`<p class="nota-b">${E(x.b)}</p>`:""}
   <div class="row" style="margin-top:6px"><span class="dim g" style="font-size:11px">${isGrp?E(x.by=="mestre"?"Mestre":P[x.by]||"Grupo")+" · ":""}${x.at?E(new Date(x.at).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})):""}</span>
   ${canEdit(x)?`<button class="mini-b" data-nt-a="nedit" data-id="${E(x.id)}">Editar</button><button class="mini-b" data-nt-a="ndel" data-id="${E(x.id)}">Apagar</button>`:""}</div></div>`).join("")||`<p class="dim">Nenhuma anotação aqui ainda.</p>`}`;
}

document.addEventListener("input",e=>{
 if(!C)return;
 const k=e.target?.dataset?.nt;
 if(k!==undefined)nt[k]=e.target.value;
});

document.addEventListener("click",e=>{
 const b=e.target.closest&&e.target.closest("[data-nt-a]");
 if(!b||!C)return;
 e.stopPropagation();
 const act=document.activeElement;if(act&&/INPUT|SELECT|TEXTAREA/.test(act.tagName))act.blur();
 const a=b.dataset.ntA,id=b.dataset.id,master=C.master(),me=C.me();
 if(a=="ntab"){ntab=id;nfil="";reset(false);C.draw();return}
 if(a=="nfil"){nfil=id;C.draw();return}
 if(a=="ntag"){nt.tag=id;C.draw();return}
 if(a=="nno"){reset(false);C.draw();return}
 if(a=="nsave"){
  const t=nt.t.trim(),b_=nt.b.trim();
  if(!t&&!b_){C.say("Escreva algo na anotação.");return}
  const title=t||b_.slice(0,42),eid=nt.eid;
  if(ntab=="grp"){
   C.saveG(o=>{
    const list=C.clone(o.notas||[]);
    if(eid){const x=list.find(y=>y.id==eid);if(x&&(master||x.by==me))Object.assign(x,{t:title,b:b_,tag:nt.tag})}
    else list.unshift({id:C.uid(),t:title,b:b_,tag:nt.tag,by:master?"mestre":me,done:false,at:Date.now()});
    return{...o,notas:list};
   });
  }else{
   C.mod(d=>{
    const list=[...(d.notas||[])];
    if(eid){const x=list.find(y=>y.id==eid);if(x)Object.assign(x,{t:title,b:b_,tag:nt.tag})}
    else list.unshift({id:C.uid(),t:title,b:b_,tag:nt.tag,done:false,at:Date.now()});
    d.notas=list;
   });
  }
  nt={t:"",b:"",tag:nt.tag,eid:""};C.draw();return;
 }
 if(a=="ndone"){
  if(ntab=="grp")C.saveG(o=>{const list=C.clone(o.notas||[]),x=list.find(y=>y.id==id);if(x)x.done=!x.done;return{...o,notas:list}});
  else C.mod(d=>{const list=[...(d.notas||[])],x=list.find(y=>y.id==id);if(x)x.done=!x.done;d.notas=list});
  return;
 }
 if(a=="nedit"){
  const list=ntab=="grp"?(C.grp().notas||[]):(C.plain()[C.who()]?.notas||[]);
  const x=list.find(y=>y.id==id);if(!x)return;
  if(ntab=="grp"&&!master&&x.by!=me)return;
  nt={t:x.t||"",b:x.b||"",tag:x.tag||"pista",eid:x.id};C.draw();
  document.querySelector("#nota-form")?.scrollIntoView({behavior:"smooth",block:"start"});return;
 }
 if(a=="ndel"){
  if(!C.sure("ndel"+id))return;
  if(ntab=="grp")C.saveG(o=>({...o,notas:(o.notas||[]).filter(y=>y.id!=id||(!master&&y.by!=me))}));
  else C.mod(d=>{d.notas=(d.notas||[]).filter(y=>y.id!=id)});
 }
},true);

return{init(ctx){C=ctx},view,reset};
})();
