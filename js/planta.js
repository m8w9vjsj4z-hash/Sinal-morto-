/* Planta da mansão, carimbo de melhoria concluída e mochila em grade. */
(()=>{
const ANDAR=[["Telhado","observatorio farol torreta sala_rpg musica"],["Andar de cima","camas banheiro biblioteca hospital enfermaria sala_oculto"],["Térreo","reforma cozinha oficina academia templo arena"],["Quintal","horta poco estufa fogueira cemiterio caca armadilhas defesa blindado"],["Porão",""]];
const E=t=>String(t).replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));
function planta(){
 const r=SMARV.plan(),postas=ANDAR.flatMap(a=>a[1].split(" "));
 return `<div class="card planta"><div class="lab">Mansão · ${r.filter(x=>x[2]).length} de ${r.length} cômodos acesos</div><div class="telhado"></div>${ANDAR.map(([nome,ids])=>{
  const s=r.filter(x=>ids?ids.split(" ").includes(x[0]):!postas.includes(x[0]));
  return s.length?`<small>${nome}</small><div class="andar">${s.map(([id,n,feito,pronta])=>`<div class="comodo ${feito?"aceso":pronta?"pronto":""}"><img src="img/base/${E(id)}.webp" alt=""><b>${E(n)}</b><i>${feito?"construído":pronta?"disponível":"trancado"}</i></div>`).join("")}</div>`:""}).join("")}</div>`;
}
const card=SMARV.card;SMARV.card=(...a)=>{const h=card(...a);return h&&h+planta()};

let ac;const baque=()=>{try{ac=ac||new AudioContext();ac.resume();const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(38,t+.25);g.gain.setValueAtTime(.7,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.36)}catch(_){}};
function carimbo(nome){
 const d=document.createElement("div");d.className="carimbo";d.setAttribute("role","status");d.innerHTML=`<div><small>melhoria</small><b>CONCLUÍDA</b><span>${E(nome)}</span></div>`;
 document.body.appendChild(d);setTimeout(()=>{baque();navigator.vibrate?.(80)},260);d.onclick=()=>d.remove();setTimeout(()=>d.remove(),3200);
}
document.addEventListener("click",()=>{try{ac=ac||new AudioContext();ac.resume()}catch(_){}},{once:true});
setInterval(()=>{
 if(!document.querySelector(".tabs"))return;
 try{const r=SMARV.plan().filter(x=>x[2]),ids=r.map(x=>x[0]),v=localStorage.getItem("sm-carimbo");
  if(v!==null){const novos=r.filter(x=>!JSON.parse(v).includes(x[0]));if(novos.length&&novos.length<4)carimbo(novos.map(x=>x[1]).join(", "))}
  localStorage.setItem("sm-carimbo",JSON.stringify(ids))}catch(_){}
},1500);

const app=document.getElementById("app");
const mede=()=>{for(const it of app.querySelectorAll("#bag-list>.it[data-s]:not([data-t])")){const s=+it.dataset.s;it.dataset.t=s<=1?"p":s<=3?"m":s<=8?"g":"x"}};
new MutationObserver(mede).observe(app,{childList:true,subtree:true});mede();
})();
