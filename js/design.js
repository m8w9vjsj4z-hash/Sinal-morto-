/* Ajustes de layout: barra de abas embaixo, botões do mestre no menu e aviso de lista que continua. */
(()=>{
const app=document.getElementById("app"),dock=document.getElementById("dock");
for(const e of document.querySelectorAll("body>.tx-abrir,body>.dec,body>.ris"))dock.appendChild(e);
let aberto=false;
const borda=c=>c.classList.toggle("corta",c.scrollWidth-c.clientWidth-c.scrollLeft>8);
function arruma(){
 const t=app.querySelector(".tabs");
 document.body.classList.toggle("com-barra",!!t);
 if(t&&!t.querySelector(".mais")){
  const b=[...t.children];
  if(b.length>5){
   b.forEach((x,i)=>x.classList.toggle("extra",i>3));
   const m=document.createElement("button");m.className="mais";
   const pinta=()=>{t.classList.toggle("tudo",aberto);m.textContent=aberto?"Fechar":"Mais";m.setAttribute("aria-expanded",aberto);m.classList.toggle("on",!aberto&&!!t.querySelector(".extra.on"))};
   m.onclick=()=>{aberto=!aberto;pinta()};
   t.addEventListener("click",e=>{if(e.target.closest("[data-a=tab]"))aberto=false});
   t.appendChild(m);pinta();
  }
 }
 app.querySelectorAll(".chips").forEach(c=>{borda(c);c.onscroll=()=>borda(c)});
}
new MutationObserver(arruma).observe(app,{childList:true,subtree:true});arruma();
})();
