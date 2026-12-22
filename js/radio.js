/* Sinal Morto — rádio e dia da campanha.
   O dia da campanha agora é editado pelo mestre no painel (aba Grupo) e vale para todo mundo.
   {d} dentro de uma frase vira o dia atual. FRASES são fragmentos de transmissão: edite à vontade. */
var SMRADIO=(()=>{
let dia=20;try{const v=parseInt(localStorage.getItem("sm-dia"));if(v>=0)dia=v}catch(_){}
const FRASES=[
 "…mensagem gravada. Se você está ouvindo isto, ainda há alguém vivo…",
 "Dia {d}. Sinal instável. Evitem áreas abertas depois do anoitecer.",
 "…repito: portões fechados até segunda ordem. Repito: portões fechados…",
 "Não faça barulho. Eles respondem a barulho.",
 "…não bebam água de poço sem ferver. Repito, sem ferver…",
 "Pontos de suprimento: sem confirmação. Repito: sem confirmação.",
 "Alguém na escuta? Câmbio… câmbio…",
 "…a transmissão pode ser interrompida sem aviso…",
 "Se a pessoa foi mordida, não espere. Afaste-se.",
 "Mochila leve, passo curto, olhos abertos.",
 "Sinal fraco. Tentando outra frequência…",
 "Dia {d}. Ainda estamos aqui.",
 "Racionem comida. Ninguém sabe por quanto tempo.",
 "…sirenes ao norte. Não vá até lá…",
 "Luz e fogo atraem eles à noite. Cubram as janelas.",
 "…evitem as estradas principais. Repito, evitem…",
 "Dia {d}. Se você está lendo isto, anote o que viu.",
 "Quem chegar primeiro ao ponto de encontro, espere duas horas. Depois siga.",
 "…tente não estar sozinho…",
 "Registro atualizado. Ninguém foi esquecido."];
let i=Math.floor(Math.random()*FRASES.length);
const fill=t=>t.replace(/\{d\}/g,dia);
const next=()=>fill(FRASES[i=(i+1)%FRASES.length]);
/* atualiza o dia em todo lugar da tela, sem recarregar */
function paint(){["sp-d","top-d"].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent=dia})}
function setDia(n){n=Math.round(+n);if(!(n>=0)||n>99999||n===dia){paint();return}
 dia=n;try{localStorage.setItem("sm-dia",String(n))}catch(_){}paint();
 const r=document.getElementById("rd");if(r)r.textContent=fill(FRASES[i])}
return{get DIA(){return dia},get dia(){return dia},setDia,paint,FRASES,now:()=>fill(FRASES[i]),next}})();
