/* Sinal Morto (v35) — Controle de combate, iniciativa, turnos e NPCs com vida (SMCOMB). */
var SMCOMB=(()=>{
let C=null;
let nf={name:"",pv:"20",init:"",hide:true};

const C0=()=>({on:false,round:1,turn:0,list:[]});
const cur=()=>({...C0(),...(C?.grp()?.combate||{})});
const sortList=list=>[...list].sort((a,b)=>(b.init||0)-(a.init||0)||String(a.name||"").localeCompare(String(b.name||""),"pt-BR"));
/* reordena a lista sem trocar de quem é a vez */
const keepTurn=(c,list)=>{
 /* ninguém agiu ainda (montando a luta): começa pelo maior da iniciativa */
 if((c.round||1)==1&&!c.turn)return{...c,list,turn:0};
 const id=c.list[c.turn]?.id,i=list.findIndex(x=>x.id==id);return{...c,list,turn:i>=0?i:0}};
const statusOf=(pv,max)=>{
 if(max<=0)return{l:"—",cls:"dim"};
 if(pv<=0)return{l:"Abatido",cls:"red"};
 const r=pv/max;
 if(r<=.3)return{l:"Crítico",cls:"red"};
 if(r<=.65)return{l:"Ferido",cls:"gold"};
 return{l:"Ileso",cls:"ok"};
};
const isActive=()=>!!(C&&C.grp()?.combate?.on);
const isMyTurn=()=>{
 if(!C||C.master()||!C.me())return false;
 const cb=cur();if(!cb.on||!cb.list.length)return false;
 const it=cb.list[cb.turn%cb.list.length];
 return !!(it&&it.type=="pc"&&it.pid==C.me());
};

function saveComb(fn){
 C.saveG(o=>{
  const next=fn({...C0(),...(o.combate||{})});
  return{...o,combate:next};
 });
}

function view(){
 const cb=cur(),master=C.master(),me=C.me(),P=C.P,E=C.E,pl=C.plain();
 const list=cb.list||[];
 const curIdx=list.length?((cb.turn%list.length)+list.length)%list.length:0;
 const activeItem=cb.on&&list.length?list[curIdx]:null;

 if(!cb.on&&!master){
  return `<div class="card"><div class="lab">Combate</div><p class="dim">Nenhum combate ativo no momento. Quando o mestre iniciar, a ordem de iniciativa e os turnos aparecem aqui ao vivo.</p></div>`;
 }

 const topBar=master?`<div class="card comb-top">
  <div class="row"><div class="g"><div class="lab">Controle de combate</div><span class="dim">${cb.on?`Rodada ${cb.round} · ${list.length} na ordem`:"Pronto para iniciar"}</span></div>
  ${cb.on?`<button class="low" data-cb="end">Encerrar</button>`:`<button class="p" data-cb="start">Iniciar combate</button>`}</div>
  ${cb.on?`<div class="row" style="margin-top:8px">
   <button data-cb="prev">Anterior</button>
   <button class="p g" data-cb="next">Próximo turno</button>
  </div>`:""}
  <div class="chips" style="margin-top:8px">
   <button data-cb="addall">Rolar grupo (AGI)</button>
   ${Object.keys(P).map(k=>`<button data-cb="addpc" data-id="${k}">${C.av(k,"mini")}+${P[k]}</button>`).join("")}
  </div>
 </div>`:`<div class="card comb-top${isMyTurn()?" my-turn":""}">
  <div class="row"><div class="g"><div class="lab">Combate · Rodada ${cb.round}</div><span class="dim">${activeItem?"Turno de "+E(activeItem.name):"—"}</span></div>${isMyTurn()?'<span class="tag gold">SEU TURNO!</span>':""}</div>
 </div>`;

 const npcForm=master?`<div class="card"><details class="m-list" data-dk="cb-npc" style="border:0;margin:0;padding:0">
  <summary>Adicionar inimigo / NPC</summary>
  <input data-cbf="name" maxlength="36" placeholder="Nome (ex.: Infectado Corredor, Saqueador)" value="${E(nf.name)}">
  <div class="row">
   <input data-cbf="pv" inputmode="numeric" placeholder="PV máx (20)" value="${E(nf.pv)}">
   <input data-cbf="init" inputmode="numeric" placeholder="Inic. (vazio=d20)" value="${E(nf.init)}">
  </div>
  <label class="chk"><input type="checkbox" data-cbc="hide" ${nf.hide?"checked":""}> Ocultar PV exato dos jogadores</label>
  <button class="p" data-cb="addnpc" style="width:100%;margin-top:4px">Adicionar ao combate</button>
 </details></div>`:"";

 const rows=list.length?list.map((x,i)=>{
  const isTurn=cb.on&&i===curIdx;
  const isPc=x.type=="pc"&&x.pid&&P[x.pid];
  const d=isPc?pl[x.pid]:null;
  const pvM=isPc?(d?C.maxOf(d,x.pid,"pvMax"):0):(x.pvMax||1);
  const pv=isPc?(d?(d.pv??pvM):0):(x.pv??pvM);
  const st=statusOf(pv,pvM);
  const showExact=master||(isPc&&x.pid==me)||(!isPc&&!x.hide);
  const dead=pvM>0&&pv<=0;
  const pc=pvM>0?Math.max(0,Math.min(100,pv/pvM*100)):0;
  const hpTxt=showExact
   ?`<b class="${st.cls}">PV ${C.N(pv)}/${C.N(pvM)}</b>`
   :`<span class="tag ${st.cls}">${st.l}</span>`;
  return `<div class="it comb-row${isTurn?" turn-on":""}${dead?" comb-dead":""}">
   <div class="comb-init" title="Iniciativa"><b>${C.N(x.init)}</b><span>INIC</span></div>
   ${isPc?C.av(x.pid,"mini"):""}
   <div class="g">
    <b>${E(isPc?P[x.pid]:x.name)}</b> ${isPc?'<span class="tag">GRUPO</span>':'<span class="tag red">NPC</span>'}${isTurn?' <span class="tag gold">AGORA</span>':""}<br>
    ${hpTxt}${!isPc&&x.hide&&master?' <span class="dim" style="font-size:11px">(PV oculto)</span>':""}
    ${showExact&&pvM>0?`<div class="bar" style="height:8px;margin-top:4px;--cap:${Math.min(20,Math.max(1,pvM))}"><i style="width:${pc}%;background:${pv/pvM<.3?"var(--red)":"var(--ok)"}"></i></div>`:""}
   </div>
   ${master?`<div class="col">
    ${!isPc?`<div class="two"><button data-cb="hp" data-id="${E(x.id)}|-5">−5</button><button data-cb="hp" data-id="${E(x.id)}|-1">−1</button><button data-cb="hp" data-id="${E(x.id)}|1">+1</button><button data-cb="hp" data-id="${E(x.id)}|5">+5</button></div>`:`<button data-cb="open" data-id="${E(x.pid)}">Abrir ficha</button>`}
    <div class="two"><button data-cb="ini" data-id="${E(x.id)}|-1">Inic −</button><button data-cb="ini" data-id="${E(x.id)}|1">Inic +</button><button data-cb="rem" data-id="${E(x.id)}" aria-label="Remover">×</button></div>
   </div>`:""}
  </div>`;
 }).join(""):`<p class="dim">Ninguém na ordem de iniciativa ainda.</p>`;

 return `${topBar}${npcForm}<div class="card"><div class="lab">Ordem de iniciativa</div>${rows}</div>`;
}

document.addEventListener("input",e=>{
 if(!C)return;
 const k=e.target?.dataset?.cbf;
 if(k!==undefined)nf[k]=e.target.value;
});
document.addEventListener("change",e=>{
 if(!C)return;
 if(e.target?.dataset?.cbc=="hide")nf.hide=!!e.target.checked;
});

document.addEventListener("click",e=>{
 const b=e.target.closest&&e.target.closest("[data-cb]");
 if(!b||!C||!C.master())return;
 e.stopPropagation();
 const act=document.activeElement;if(act&&/INPUT|SELECT|TEXTAREA/.test(act.tagName))act.blur();
 const a=b.dataset.cb,id=b.dataset.id,P=C.P;

 if(a=="start"){
  saveComb(c=>({...c,on:true,round:Math.max(1,c.round||1),turn:0,list:sortList(c.list)}));
  C.logDiary&&C.logDiary("evento","Combate iniciado.");
  C.say("Combate iniciado!",2500);return;
 }
 if(a=="end"){
  if(!C.sure("cbend"))return;
  const rds=cur().round||1;
  saveComb(()=>C0());
  C.logDiary&&C.logDiary("evento",`Combate encerrado após ${rds} rodada${rds==1?"":"s"}.`);
  C.say("Combate encerrado.",2500);return;
 }
 if(a=="next"||a=="prev"){
  saveComb(c=>{
   const n=c.list.length;if(!n)return c;
   let t=(c.turn||0)+(a=="next"?1:-1),r=c.round||1;
   if(t>=n){t=0;r++}
   else if(t<0){t=n-1;r=Math.max(1,r-1)}
   return{...c,turn:t,round:r};
  });return;
 }
 if(a=="addall"){
  const d20=()=>1+Math.floor(Math.random()*20);
  saveComb(c=>{
   const list=[...c.list];
   for(const k of Object.keys(P)){
    if(list.some(x=>x.type=="pc"&&x.pid==k))continue;
    const agi=C.atrOf(k)[1]||0;
    list.push({id:"pc:"+k,type:"pc",pid:k,name:P[k],init:d20()+agi});
   }
   return{...keepTurn(c,sortList(list)),on:true};
  });
  C.say("Grupo adicionado na iniciativa (d20 + Agilidade)!",3000);return;
 }
 if(a=="addpc"){
  if(!P[id])return;
  const agi=C.atrOf(id)[1]||0,ini=1+Math.floor(Math.random()*20)+agi;
  saveComb(c=>{
   const list=c.list.filter(x=>!(x.type=="pc"&&x.pid==id));
   list.push({id:"pc:"+id,type:"pc",pid:id,name:P[id],init:ini});
   return keepTurn(c,sortList(list));
  });
  C.say(`${P[id]} entrou na iniciativa (${ini}).`,2500);return;
 }
 if(a=="addnpc"){
  const name=nf.name.trim();
  if(!name){C.say("Escreva o nome do NPC/inimigo.");return}
  const pvMax=Math.max(1,parseInt(nf.pv)||20);
  const init=nf.init.trim()!==""?parseInt(nf.init)||0:(1+Math.floor(Math.random()*20));
  const npc={id:"npc:"+C.uid(),type:"npc",name,pv:pvMax,pvMax,init,hide:!!nf.hide};
  saveComb(c=>({...keepTurn(c,sortList([...c.list,npc])),on:true}));
  nf={...nf,name:"",init:""};
  C.say(`${name} entrou (PV ${pvMax} · Inic. ${init}).`,2500);return;
 }
 if(a=="hp"){
  const[cid,dv]=String(id).split("|"),delta=+dv||0;
  saveComb(c=>({...c,list:c.list.map(x=>x.id==cid?{...x,pv:C.clamp((x.pv??x.pvMax)+delta,0,x.pvMax)}:x)}));
  return;
 }
 if(a=="ini"){
  const[cid,dv]=String(id).split("|"),delta=+dv||0;
  saveComb(c=>{
   const curId=c.list[c.turn]?.id;
   const next=sortList(c.list.map(x=>x.id==cid?{...x,init:(x.init||0)+delta}:x));
   const ni=curId?Math.max(0,next.findIndex(x=>x.id==curId)):0;
   return{...c,list:next,turn:ni};
  });return;
 }
 if(a=="rem"){
  saveComb(c=>{
   const next=c.list.filter(x=>x.id!=id);
   /* se saiu o dono do turno, a vez passa pro próximo */
   if(c.list[c.turn]?.id!=id)return keepTurn(c,next);
   return{...c,list:next,turn:c.turn<next.length?c.turn:0};
  });return;
 }
 if(a=="open"){
  if(C.openPlayer)C.openPlayer(id);
 }
},true);

return{init(ctx){C=ctx},view,isActive,isMyTurn};
})();
