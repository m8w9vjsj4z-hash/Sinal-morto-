/* v69: um botão só abre os controles */
(()=>{const d=document.getElementById("dock"),b=document.createElement("button");b.id="dk";b.textContent="☰";b.setAttribute("aria-label","Controles");d.prepend(b);
const set=v=>{d.classList.toggle("aberto",v);b.textContent=v?"×":"☰";b.setAttribute("aria-expanded",v)};
b.onclick=()=>set(!d.classList.contains("aberto"));
document.addEventListener("click",e=>{if(!d.contains(e.target))set(false)})})();
