/* Sinal Morto (v45) — mouse no PC: arrastar o mapa e zoom com a rodinha. */
(()=>{
let d=null,moved=false;
addEventListener("pointerdown",e=>{
 moved=false;
 if(e.pointerType!="mouse"||e.button!=0)return;
 const box=e.target.closest?.("#mapbox");
 if(box)d={box,x:e.clientX,y:e.clientY,l:box.scrollLeft,t:box.scrollTop};
});
addEventListener("pointermove",e=>{
 if(!d)return;
 const dx=e.clientX-d.x,dy=e.clientY-d.y;
 if(!moved&&Math.hypot(dx,dy)<6)return;
 moved=true;d.box.classList.add("drag");
 d.box.scrollLeft=d.l-dx;d.box.scrollTop=d.t-dy;
});
addEventListener("pointerup",()=>{d?.box.classList.remove("drag");d=null});
/* depois de arrastar, o clique não cria marcador */
addEventListener("click",e=>{if(moved&&e.target.closest?.("#mapbox")){e.stopPropagation();e.preventDefault()}moved=false},true);
addEventListener("dragstart",e=>{if(e.target.closest?.("#mapbox"))e.preventDefault()});
/* botão de tela cheia: no PC usa o monitor inteiro (sem a barra do navegador); Esc sai */
addEventListener("click",e=>{
 if(!e.target.closest?.('[data-mp="fs"]')||!matchMedia("(pointer:fine)").matches)return;
 const entering=!document.querySelector(".mp-wrap.fs");
 if(entering)document.documentElement.requestFullscreen?.().catch(()=>{});
 else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
},true);
addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement)document.querySelector('.mp-wrap.fs [data-mp="fs"]')?.click()});
addEventListener("keydown",e=>{if(e.key=="Escape")document.querySelector('.mp-wrap.fs [data-mp="fs"]')?.click()});
/* rodinha aproxima no ponto onde está o mouse; no limite do zoom a página volta a rolar */
addEventListener("wheel",e=>{
 const box=e.target.closest?.("#mapbox");
 if(!box||!matchMedia("(pointer:fine)").matches||e.shiftKey)return;
 const map=box.querySelector(".map"),r=box.getBoundingClientRect(),m=map.getBoundingClientRect();
 const px=(e.clientX-m.left)/m.width,py=(e.clientY-m.top)/m.height;
 const before=map.style.width;
 SMMAP.zoomBy(e.deltaY<0?1.15:1/1.15);
 if(map.style.width==before)return;
 e.preventDefault();
 const n=map.getBoundingClientRect();
 box.scrollLeft+=n.left+px*n.width-e.clientX;
 box.scrollTop+=n.top+py*n.height-e.clientY;
},{passive:false});
})();
