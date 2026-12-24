/* v66: a mochila de verdade. Itens nos bolsos; tocar puxa pra fora; passar e jogar voam. */
(()=>{
const app=document.getElementById("app");
let aberto=null; /* id do item puxado pra fora */
new MutationObserver(()=>{let novos=false;for(const it of app.querySelectorAll("#bag-list>.it:not(.bolso)")){novos=true;it.classList.add("bolso");const p=it.parentElement;p.classList.add("mochila");it.style.setProperty("--i",[...p.children].indexOf(it)%12)}
 if(!novos||!aberto)return;
 const it=app.querySelector(`#bag-list>.it[data-iid="${CSS.escape(aberto)}"]`);if(!it){aberto=null;return}
 it.classList.add("quieto");poe(it);
 const aviso=document.querySelector(".alert");if(aviso){const m=document.createElement("p");m.className="fora-msg";m.textContent=aviso.textContent;it.appendChild(m)}
}).observe(app,{childList:true,subtree:true});
/* com um item aberto, tocar fora dele só fecha (não aperta o que está atrás) */
document.addEventListener("click",e=>{
 if(!app.querySelector(".it.fora")){aberto=null;return}
 if(e.target.closest(".it.fora,.dock,.undo-bar"))return;
 e.stopPropagation();e.preventDefault();aberto=null;guarda()},true);
const som=(f,d)=>{try{const c=som.c||(som.c=new AudioContext()),n=c.createBufferSource(),b=c.createBuffer(1,c.sampleRate*d,c.sampleRate),v=b.getChannelData(0),l=c.createBiquadFilter(),g=c.createGain();for(let i=0;i<v.length;i++)v[i]=(Math.random()*2-1)*(1-i/v.length);l.frequency.value=f;g.gain.value=.25;n.buffer=b;n.connect(l).connect(g).connect(c.destination);n.start()}catch(_){}};
const poe=it=>{it.classList.add("fora");if(it.showPopover){it.popover="manual";try{it.showPopover()}catch(_){}}};
const guarda=()=>{const it=app.querySelector(".it.fora");if(!it)return;it.classList.remove("fora","quieto");it.removeAttribute("popover")};
document.addEventListener("click",e=>{
 const b=e.target.closest("button"),it=e.target.closest(".it.bolso");
 if(b){const a=b.dataset.a;
  /* essas ações fecham o item; +, −, durabilidade e confirmações mantêm aberto */
  if(/^(eat|eqp|wear|snd|edit|dup|dis|rainfill|askmuni|fita)$/.test(a||"")){aberto=null;guarda()}
  if(a=="give"||/^(drop|del|jogar|rm)/.test(a||"")){const r=b.getBoundingClientRect(),f=document.createElement("div");f.className="voa "+(a=="give"?"passa":"cai");f.style.left=r.left+r.width/2-30+"px";f.style.top=r.top-30+"px";document.body.appendChild(f);som(900,.35);setTimeout(()=>f.remove(),800)}
  if(a=="snd"){guarda();setTimeout(()=>app.querySelector('[data-a="give"]')?.closest(".card")?.scrollIntoView({block:"center",behavior:"smooth"}),60)}
  return}
 if(e.target.closest("input,select,textarea,label,.it-ghost"))return;
 const era=it?.classList.contains("fora");guarda();
 aberto=null;if(it&&!era){aberto=it.dataset.iid;poe(it);som(1600,.25);navigator.vibrate?.(20)}});
})();
