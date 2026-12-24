/* v64: zíper, arrastar item, decisivo e riscos nas notas */
(()=>{
const app=document.getElementById("app"),b=document.body;
const novo=(c,t)=>{const e=document.createElement("button");e.className=c;e.textContent=t;e.hidden=true;b.appendChild(e);return e};
document.addEventListener("click",e=>{if(!e.target.closest?.('[data-a="tab"][data-id="bag"]'))return;const z=document.createElement("div");z.className="zip";z.innerHTML="<i></i><i></i><b></b>";b.appendChild(z);setTimeout(()=>z.remove(),800)},true);
/* segurar um item e soltar em cima do colega */
let t,id,dock,ini;
const limpa=()=>{clearTimeout(t);dock?.remove();dock=null;id=null};
app.addEventListener("pointerdown",e=>{const it=e.target.closest(".it"),s=it?.querySelector('[data-a="snd"]');if(!s||e.target.closest("button,input"))return;ini=e;
 t=setTimeout(()=>{id=s.dataset.id;navigator.vibrate?.(40);dock=document.createElement("div");dock.className="entrega";
  for(const[k,v]of Object.entries(P))if(k!=me){const d=document.createElement("span");d.dataset.k=k;d.textContent=v;dock.appendChild(d)}b.appendChild(dock)},450)});
const alvo=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest(".entrega span");
document.addEventListener("pointermove",e=>{if(!dock){if(ini&&Math.hypot(e.clientX-ini.clientX,e.clientY-ini.clientY)>10)clearTimeout(t);return}const a=alvo(e);for(const s of dock.children)s.classList.toggle("on",s==a)});
document.addEventListener("touchmove",e=>{if(dock)e.preventDefault()},{passive:false});
document.addEventListener("pointerup",e=>{const k=dock&&alvo(e)?.dataset.k,i=id;limpa();if(!k)return;
 app.querySelector(`[data-a="snd"][data-id="${i}"]`)?.click();app.querySelector(`[data-a="give"][data-id="${k}"]`)?.scrollIntoView({block:"center"});app.querySelector(`[data-a="give"][data-id="${k}"]`)?.classList.add("chama")});
document.addEventListener("pointercancel",limpa);
/* mestre: teste decisivo e riscar texto selecionado */
const dec=novo("dec","Decisivo: não"),ris=novo("ris","Riscar");
dec.onclick=()=>txG(o=>({...o,decisivo:!o.decisivo}));
let sel="";document.addEventListener("selectionchange",()=>{const v=String(getSelection()).trim();if(v)sel=v});
ris.onpointerdown=e=>e.preventDefault();
ris.onclick=()=>{if(sel.length<3)return say("Selecione um trecho da nota primeiro.");const v=sel;sel="";txG(o=>{const l=o.riscos||[];return{...o,riscos:l.includes(v)?l.filter(x=>x!=v):[...l,v].slice(-60)}})};
function riscar(){if(b.dataset.aba!="notas")return;for(const r of grp.riscos||[]){const w=document.createTreeWalker(app,NodeFilter.SHOW_TEXT),l=[];while(w.nextNode())l.push(w.currentNode);
 for(const n of l){const i=n.data.indexOf(r);if(i<0||n.parentElement.closest("s,button,textarea,select"))continue;const m=n.splitText(i);m.splitText(r.length);const s=document.createElement("s");m.replaceWith(s);s.appendChild(m)}}}
setInterval(()=>{dec.hidden=!master;dec.textContent="Decisivo: "+(grp.decisivo?"SIM":"não");ris.hidden=!(master&&b.dataset.aba=="notas");riscar()},400);
})();
