/* v63: cor por aba, clique de tecla, ícones carimbados e transmissão do mestre */
(()=>{
const app=document.getElementById("app");
new MutationObserver(()=>{const t=app.querySelector('[data-a="tab"].on');if(t)document.body.dataset.aba=t.dataset.id;else delete document.body.dataset.aba}).observe(app,{childList:true,subtree:true});
document.getElementById("icons")?.insertAdjacentHTML("beforeend",'<filter id="carimbo"><feTurbulence baseFrequency=".9" numOctaves="2" result="r"/><feDisplacementMap in="SourceGraphic" in2="r" scale="1.3"/></filter>');
let ac;const bip=(f,d,v,tipo="square")=>{try{ac=ac||new AudioContext();ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.type=tipo;o.frequency.value=f;g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(_){}};
document.addEventListener("pointerdown",e=>{if(document.querySelector("#amb.on")&&e.target.closest("button"))bip(170,.05,.06)},true);

const el=(tag,cls,txt)=>{const e=document.createElement(tag);e.className=cls;if(txt)e.textContent=txt;return e};
const abrir=el("button","tx-abrir","Transmitir");abrir.hidden=true;document.body.appendChild(abrir);
abrir.onclick=()=>{if(document.querySelector(".tx-painel"))return;
 const p=el("div","tx-painel"),s=el("select",""),t=el("textarea",""),ok=el("button","p","Enviar"),x=el("button","","Fechar");
 for(const[k,v]of[["","Todos"],...Object.entries(P)])s.add(new Option(v,k));
 t.rows=4;t.maxLength=300;t.placeholder="…aqui é o posto 7… alguém na escuta?";
 ok.onclick=async()=>{if(!t.value.trim())return;ok.disabled=true;try{await db.doc("radio/tx").set({n:Date.now(),to:s.value,txt:t.value.trim()});p.remove()}catch(_){ok.disabled=false;ok.textContent="Falhou, tentar de novo"}};
 x.onclick=()=>p.remove();p.append(el("b","","Transmissão de rádio"),s,t,ok,x);document.body.appendChild(p)};

function receber(txt){
 const o=el("div","tx-tela"),h=el("b","","SINAL CAPTADO"),p=el("p",""),x=el("button","","Desligar rádio");
 o.setAttribute("role","alertdialog");o.append(h,el("div","tx-onda"),p,x);document.body.appendChild(o);
 navigator.vibrate?.([200,100,200,100,500]);[0,250,500].forEach(t=>setTimeout(()=>bip(880,.18,.12,"sine"),t));
 let i=0;const k=setInterval(()=>{if(!o.isConnected||i>=txt.length)return clearInterval(k);p.textContent+=txt[i++];if(i%3==0)bip(1200+Math.random()*900,.02,.02)},55);
 x.onclick=()=>o.remove()}
setInterval(async()=>{
 abrir.hidden=!master;if(master||!me||document.hidden||document.querySelector(".tx-tela,.med-ov"))return;
 try{const r=await db.doc("radio/tx").get();if(!r.exists)return;const d=r.data(),k="sm-tx-"+me;
  if(String(d.n)==localStorage.getItem(k)||Date.now()-d.n>36e5||(d.to&&d.to!=me))return;localStorage.setItem(k,d.n);receber(d.txt)}catch(_){}
},3000);
})();
