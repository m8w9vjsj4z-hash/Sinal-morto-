/* Sinal Morto v62: sintonia, troca de abas, itens novos e rachaduras */
(()=>{
const calmo=matchMedia("(prefers-reduced-motion:reduce)").matches;
const chiado=(pai,cls)=>{const c=document.createElement("canvas");c.width=120;c.height=200;c.className=cls;pai.appendChild(c);const x=c.getContext("2d");
 const q=()=>{if(!c.isConnected)return;const d=x.createImageData(120,200);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data.set([v,v,v,255],i)}x.putImageData(d,0,0);setTimeout(q,60)};q();return c};
const sp=document.getElementById("splash");
if(sp&&!calmo){chiado(sp,"v-chiado");sp.insertAdjacentHTML("beforeend",'<div class="v-dial"><i></i></div>')}
const racha=document.createElement("div");racha.className="v-dano";racha.setAttribute("aria-hidden","true");
racha.innerHTML='<svg viewBox="0 0 100 200" preserveAspectRatio="none"><path d="M0 22l18 9 5 14 16 6M18 31l12-9M100 60l-20 8-4 17-15 8M80 68L66 58M0 170l22-12 7-19M22 158l14 7M100 185l-24-10-3-18"/></svg>';
document.body.appendChild(racha);
document.addEventListener("click",e=>{
 if(e.target.closest?.('[data-a="out"]'))document.body.style.setProperty("--dano",0);
 if(calmo||!e.target.closest?.('[data-a="tab"]'))return;
 const c=chiado(document.body,"v-corte");setTimeout(()=>c.remove(),220);
 const a=document.getElementById("app");a.classList.remove("v-vira");void a.offsetWidth;a.classList.add("v-vira");setTimeout(()=>a.classList.remove("v-vira"),500)},true);
/* item que acabou de entrar na mochila cai com peso */
let vistos=null;
new MutationObserver(()=>{const l=[...document.querySelectorAll("#bag-list .it .g b")];if(!l.length)return;
 if(vistos)for(const b of l)if(!vistos.has(b.textContent)){b.closest(".it").classList.add("v-novo");navigator.vibrate?.(30)}
 vistos=new Set([...(vistos||[]),...l.map(b=>b.textContent)])}).observe(document.getElementById("app"),{childList:true,subtree:true});
})();
