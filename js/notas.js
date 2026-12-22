/* Sinal Morto (v35) — Caderno de pistas, notas pessoais e Diário da campanha (SMNOTAS). */
var SMNOTAS=(()=>{
const NTAGS={pista:"Pista",cod:"Código / Freq.",obj:"Objetivo",npc:"Pessoa"};
const DCAT={gasto:"Sucata",prod:"Oficina",ferimento:"Saúde",evento:"Evento"};
let C=null,ntab="grp",nfil="",nt={t:"",b:"",tag:"pista",eid:""};
let df={dia:"",title:"",text:"",editDia:null};

function reset(onlyMe){
 if(onlyMe&&ntab!=="me")return;
 nt={t:"",b:"",tag:"pista",eid:""};
}

/* registra evento automático no diário do dia atual */
function logDiary(cat,texto){
 if(!C||!texto)return;
 const dia=C.dia?C.dia():SMRADIO.dia;
 const hora=typeof C.grp().hora==="number"?C.grp().hora:14;
 const item={t:Date.now(),h:String(((hora%24)+24)%24).padStart(2,"0")+"h",cat:DCAT[cat]?cat:"evento",x:String(texto).slice(0,180)};
 C.saveG(o=>{
  const list=C.clone(o.diario||[]);
  let entry=list.find(e=>e.dia===dia);
  if(!entry){
   entry={dia,title:"",text:"",auto:[],at:Date.now()};
   list.unshift(entry);
  }
  entry.auto=[item,...(entry.auto||[])].slice(0,25);
  entry.at=Date.now();
  return{...o,diario:list.sort((a,b)=>b.dia-a.dia).slice(0,60)};
 });
}

function diaryView(){
 const master=C.master(),grp=C.grp(),E=C.E;
 const list=[...(grp.diario||[])].sort((a,b)=>b.dia-a.dia);
 const curDia=C.dia?C.dia():SMRADIO.dia;
 const form=master?`<div class="card${df.editDia!==null?" editing":""}" id="diary-form">
  <div class="lab">${df.editDia!==null?"Editar Dia "+df.editDia:"Registrar no Diário da campanha"}</div>
  <div class="row">
   <input data-df="dia" inputmode="numeric" style="max-width:92px" placeholder="Dia" value="${E(df.dia!==""?df.dia:String(curDia))}">
   <input class="g" data-df="title" maxlength="70" placeholder="Título do dia (ex.: A emboscada no mercado)" value="${E(df.title)}">
  </div>
  <textarea data-df="text" maxlength="1200" rows="4" placeholder="Resumo narrativo do dia (gastos, ferimentos, descobertas, decisões do grupo)…">${E(df.text)}</textarea>
  <div class="row">
   <button class="p g" data-nt-a="dsave">${df.editDia!==null?"Salvar dia":"Salvar no diário"}</button>
   <button data-nt-a="dauto" title="Monta rascunho com gastos, produção e eventos de hoje">Resumir Dia ${curDia}</button>
   ${df.editDia!==null?`<button data-nt-a="dno">Cancelar</button>`:""}
  </div>
 </div>`:`<div class="card"><div class="lab">Diário da campanha</div><p class="dim">Registro dia a dia dos eventos, gastos, produções e ferimentos do grupo.</p></div>`;

 const cards=list.map(d=>{
  const autos=d.auto||[];
  return `<div class="card diary-card">
   <div class="row"><div class="g"><span class="tag gold">DIA ${E(d.dia)}</span> <b>${E(d.title||"Registro do dia")}</b></div>${master?`<button class="mini-b" data-nt-a="dedit" data-id="${d.dia}">Editar</button><button class="mini-b" data-nt-a="ddel" data-id="${d.dia}">Apagar</button>`:""}</div>
   ${d.text?`<p class="nota-b">${E(d.text)}</p>`:""}
   ${autos.length?`<details class="m-list" data-dk="dia-${d.dia}"${!d.text?" open":""}><summary>Eventos automáticos (${autos.length})</summary>
    ${autos.map(a=>`<div class="cod"><span class="tag">${E(DCAT[a.cat]||"Evento")}</span><span class="g" style="font-size:12.5px">${E(a.x)}</span><span class="dim" style="font-size:11px">${E(a.h||"")}</span></div>`).join("")}
   </details>`:""}
  </div>`;
 }).join("")||`<p class="dim">Nenhum dia registrado ainda.${master?" Use 'Resumir Dia' ou escreva acima.":""}</p>`;

 return form+cards;
}

function view(){
 const master=C.master(),me=C.me(),sel=C.sel();
 const wid=C.who(),d=C.plain()[wid],grp=C.grp(),P=C.P,E=C.E;
 const nav=`<div class="chips">
   <button data-nt-a="ntab" data-id="grp" class="${ntab=="grp"?"on":""}">Pistas (${(grp.notas||[]).length})</button>
   <button data-nt-a="ntab" data-id="dia" class="${ntab=="dia"?"on":""}">Diário (${(grp.diario||[]).length})</button>
   <button data-nt-a="ntab" data-id="me" class="${ntab=="me"?"on":""}">${master?"Notas de "+E(P[sel]):"Minhas notas"} (${(d?.notas||[]).length})</button>
  </div>`;

 if(ntab=="dia")return nav+diaryView();

 const isGrp=ntab=="grp";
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
 return `${nav}${pSel}${form}
  <div class="chips">${[["","Tudo"],...Object.entries(NTAGS)].map(([k,l])=>`<button data-nt-a="nfil" data-id="${k}" class="${nfil==k?"on":""}">${l}</button>`).join("")}</div>
  ${sorted.map(x=>`<div class="card nota-card${x.done?" done":""}">
   <div class="row"><button class="nchk" data-nt-a="ndone" data-id="${E(x.id)}" aria-label="Marcar como resolvida">${x.done?`<svg class="sti" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-check"/></svg>`:""}</button>
   <div class="g"><b>${E(x.t)}</b> <span class="tag">${E(NTAGS[x.tag]||"Pista")}</span></div></div>
   ${x.b?`<p class="nota-b">${E(x.b)}</p>`:""}
   <div class="row" style="margin-top:6px"><span class="dim g" style="font-size:11px">${isGrp?E(x.by=="mestre"?"Mestre":P[x.by]||"Grupo")+" · ":""}${x.at?E(new Date(x.at).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})):""}</span>
   ${canEdit(x)?`<button class="mini-b" data-nt-a="nedit" data-id="${E(x.id)}">Editar</button><button class="mini-b" data-nt-a="ndel" data-id="${E(x.id)}">Apagar</button>`:""}</div></div>`).join("")||`<p class="dim">Nenhuma anotação aqui ainda.</p>`}`;
}

document.addEventListener("input",e=>{
 if(!C)return;
 const D=e.target?.dataset||{};
 if(D.nt!==undefined)nt[D.nt]=e.target.value;
 if(D.df!==undefined)df[D.df]=e.target.value;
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

 /* --- ações do Diário (Mestre) --- */
 if(a=="dno"){df={dia:"",title:"",text:"",editDia:null};C.draw();return}
 if(a=="dauto"){
  if(!master)return;
  const dia=C.dia?C.dia():SMRADIO.dia,grp=C.grp();
  const entry=(grp.diario||[]).find(x=>x.dia===dia);
  const lines=[];
  if(entry&&entry.auto&&entry.auto.length){
   for(const ev of [...entry.auto].reverse())lines.push(`• [${DCAT[ev.cat]||"Evento"} ${ev.h||""}] ${ev.x}`);
  }
  const recentLog=(grp.log||[]).slice(-5);
  if(!lines.length&&recentLog.length){
   for(const l of recentLog)lines.push(`• [Sucata] ${l.t} (${l.v>0?"+":"−"}${Math.abs(l.v)})`);
  }
  const pl=C.plain();
  const feridos=Object.keys(C.P).filter(k=>pl[k]&&((pl[k].cond||[]).length||(pl[k].pv??99)<=(C.maxOf(pl[k],k,"pvMax")*.4))).map(k=>C.P[k]);
  if(feridos.length)lines.push(`• [Estado] Atenção em: ${feridos.join(", ")}.`);
  df={dia:String(dia),title:entry?.title||("Resumo do Dia "+dia),text:lines.join("\n")||"Dia sem ocorrências registradas ainda.",editDia:dia};
  C.draw();return;
 }
 if(a=="dsave"){
  if(!master)return;
  const dia=Math.max(0,parseInt(df.dia!== ""?df.dia:(C.dia?C.dia():SMRADIO.dia))||0);
  const title=df.title.trim(),text=df.text.trim();
  if(!title&&!text){C.say("Escreva um título ou texto para o diário.");return}
  C.saveG(o=>{
   const list=C.clone(o.diario||[]);
   let ex=list.find(x=>x.dia===dia);
   if(ex){ex.title=title;ex.text=text;ex.at=Date.now()}
   else list.unshift({dia,title,text,auto:[],at:Date.now()});
   return{...o,diario:list.sort((a,b)=>b.dia-a.dia).slice(0,60)};
  });
  df={dia:"",title:"",text:"",editDia:null};
  C.say("Diário salvo!",2500);C.draw();return;
 }
 if(a=="dedit"){
  if(!master)return;
  const d=+id,ex=(C.grp().diario||[]).find(x=>x.dia===d);if(!ex)return;
  df={dia:String(ex.dia),title:ex.title||"",text:ex.text||"",editDia:ex.dia};
  C.draw();document.getElementById("diary-form")?.scrollIntoView({behavior:"smooth",block:"start"});return;
 }
 if(a=="ddel"){
  if(!master||!C.sure("ddel"+id))return;
  const d=+id;
  C.saveG(o=>({...o,diario:(o.diario||[]).filter(x=>x.dia!==d)}));
  if(df.editDia===d)df={dia:"",title:"",text:"",editDia:null};
  return;
 }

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

return{init(ctx){C=ctx},view,reset,logDiary};
})();
