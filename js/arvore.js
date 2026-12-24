/* Sinal Morto: árvore de melhorias da base (etapa 1: o mestre ergue, o grupo vê) */
var SMARV=(()=>{
/* id, nome, efeito, x, y, pai, ícone */
const N=[
["reforma","Reforma Inicial","Abre todas as outras melhorias.",700,230,"","M8 30L32 10l24 20M14 27v27h36V27M27 54V38h10v16"],
["sala_oculto","Laboratório","Analisa amostras e a infecção.",450,260,"reforma","M42 14c-18-8-30 10-12 18s8 28-14 18M42 14l6 6"],
["oficina","Oficina","Libera a ação de interlúdio Aprimorar Arsenal.",320,120,"sala_oculto","M10 22h34l12 14H10zM14 36l4 6 4-6 4 6 4-6 4 6 4-6"],
["fogueira","Fogueira","Espanta invasores noturnos.",300,400,"sala_oculto","M32 8c4 14 18 18 14 32-3 14-25 14-28 0-2-9 4-13 6-18 3 8 7 6 8-14zM14 54l36 6M50 54l-36 6"],
["banheiro","Banheiro","Libera a ação Banho.",150,240,"fogueira","M8 30h48c0 16-10 24-24 24S8 46 8 30zM16 30V16q0-8 9-6"],
["arena","Arena de Luta","Uma luta para ganhar bônus.",140,450,"fogueira","M18 20h28v26H18zM18 30h28M27 20v10M36 20v10M22 46v10h20V46"],
["sala_rpg","Sala de Rádio","Escuta transmissões de sobreviventes.",560,420,"reforma","M32 6l24 14v24L32 58 8 44V20zM32 16l16 28H16z"],
["camas","Camas","Dormindo no abrigo: +1 sono e +1 PV.",400,540,"sala_rpg","M6 50V18M6 40h52v10M6 30h16v10M22 32h24q12 0 12 8"],
["horta","Horta","Garante 3 comidas por dia.",260,610,"camas","M32 56V26M32 36C12 36 12 16 14 14c14 0 18 8 18 22zM32 28c0-16 8-20 20-20 0 14-6 20-20 20M12 56h40"],
["biblioteca","Biblioteca","Informações sobre manuscritos.",120,690,"horta","M10 12h12v40H10zM26 12h12v40H26zM42 14l11-2 6 39-11 2z"],
["musica","Gerador","Energia para a base.",390,720,"camas","M54 8L30 32M46 8l10 10M34 28c-6-6-12 0-12 6-8-2-18 8-10 16s18-2 16-10c6 0 12-6 6-12"],
["caca","Sala de Caça","Aprimora testes feitos durante caçadas.",560,640,"sala_rpg","M16 8c36 6 36 42 0 48M16 8v48M8 32h50M50 25l8 7-8 7"],
["armadilhas","Armadilhas","Causa dano em invasores.",840,420,"reforma","M8 54h48M12 54l8-38 8 38M28 54l6-46 8 46M42 54l8-34 6 34"],
["templo","Bunker","Abrigo seguro durante ataques.",730,540,"armadilhas","M32 8l24 16H8zM14 24v28M32 24v28M50 24v28M8 56h48"],
["enfermaria","Enfermaria","Cura +1d4 quando ligada.",730,740,"templo","M8 18h48v38H8zM22 18v-8h20v8M32 26v22M21 37h22"],
["poco","Poço de Água","Garante 3 águas por dia.",870,630,"templo","M10 22L32 8l22 14M16 20v34M48 20v34M14 40h36v16H14zM32 14v18"],
["cofre","Depósito","Junta peças todo dia.",1030,540,"armadilhas","M8 12h48v40H8zM32 22a10 10 0 100 20 10 10 0 100-20M32 22v20M22 32h20M14 52v6M50 52v6"],
["ferro","Cela","Prende invasores para interrogar.",1000,740,"poco","M32 6c14 4 18 16 14 50H18C14 22 18 10 32 6zM32 6v50M24 22h4M36 22h4M28 36l8 6M36 36l-8 6"],
["academia","Academia","+1d3 em testes de Físico na próxima cena.",1180,640,"cofre","M6 24v16M14 16v32M50 16v32M58 24v16M14 32h36"],
["cemiterio","Cemitério","Permite realizar enterros.",1300,710,"academia","M16 56V24q16-30 32 0v32M32 24v22M24 32h16M6 58h52"],
["pacto","Quarentena","Isola quem foi mordido.",950,260,"reforma","M32 6a26 26 0 100 52 26 26 0 100-52M32 14a18 18 0 100 36M32 22a10 10 0 100 20"],
["cranios","Posto de Vigia","Avisa antes de um ataque.",1100,120,"pacto","M32 8C6 8 8 40 20 42v12h24V42c12-2 14-34-12-34zM20 26h6v6h-6zM38 26h6v6h-6zM28 54v-6M36 54v-6"],
["cozinha","Cozinha","Comida quente: +2 PV e +1 EST por dia.",1080,390,"pacto","M10 54L46 10q10 16-18 30zM54 54L24 26"],
["defesa","Defesa Externa","Aumenta a segurança da base.",1260,430,"cozinha","M8 20l40-10 8 34-40 10zM14 30l38-9M18 42l36-9"],
["observatorio","Observatório","Revela a localização de um alvo.",1250,220,"cozinha","M4 32q28-32 56 0-28 32-56 0zM32 22a10 10 0 100 20 10 10 0 100-20M32 4v8M32 52v8"],
["estufa","Estufa","Comida extra todo dia.",430,900,"horta",""],
["hospital","Hospital de Campanha","Cirurgias e tratamento de infecção.",640,900,"enfermaria",""],
["blindado","Oficina Blindada","Blinda os veículos do grupo.",150,70,"oficina",""],
["torreta","Torreta","Atira em invasores.",1430,320,"defesa",""],
["farol","Farol de Resgate","Chama sobreviventes para a base.",180,890,"musica",""]];
const REQ={estufa:"poco",hospital:"sala_oculto",blindado:"defesa",torreta:"armadilhas",farol:"sala_rpg"};
const pre=id=>[M[id][5],REQ[id]].filter(Boolean),ready=(id,o)=>pre(id).every(k=>o[k]);
N.forEach(n=>{n[3]*=1.25;n[4]*=1.25});
/* texto em linhas curtas, como no cartaz */
const wrap=t=>t.match(/.{1,24}(\s|$)/g)||[t];
const FLAME="M-105 45Q-140-5-98-32Q-108-58-82-90Q-76-60-58-66Q-70-100-34-122Q-36-92-12-86Q-4-112 14-128Q16-96 38-88Q48-104 62-108Q58-78 80-70Q96-88 102-84Q92-56 112-30Q136 0 104 45Q96 8 80 2Q84-42 40-62Q0-80-40-62Q-86-40-80 2Q-98 14-105 45Z";
const M=Object.fromEntries(N.map(n=>[n[0],n]));
const OBJ={estufa:["Trazer lonas e adubo",4],hospital:["Achar material cirúrgico",5],blindado:["Desmontar um carro-forte",1],torreta:["Recuperar uma arma pesada",1],farol:["Acender o sinal e defender a noite toda",1],reforma:["Limpar a casa e passar uma noite nela",1],sala_oculto:["Recuperar equipamento de um hospital",3],oficina:["Trazer a caixa de ferramentas de um posto",1],fogueira:["Juntar lenha em buscas",3],banheiro:["Consertar o encanamento",2],arena:["Vencer brigas fora da base",3],sala_rpg:["Achar peças de rádio",3],camas:["Trazer colchões",4],horta:["Achar sementes numa estufa",3],biblioteca:["Recuperar manuscritos",5],musica:["Trazer combustível",4],caca:["Voltar de caçadas com sucesso",3],armadilhas:["Sobreviver a invasões",2],templo:["Limpar o porão infestado",1],enfermaria:["Resgatar quem saiba tratar ferido",1],poco:["Recuperar peças de uma bomba d'água",3],cofre:["Recuperar um contêiner trancado",1],ferro:["Capturar um saqueador vivo",1],academia:["Juntar pesos e equipamento",3],cemiterio:["Dar descanso a corpos encontrados",3],pacto:["Montar uma ala isolada com lonas",2],cranios:["Sobreviver a noites de vigia",3],cozinha:["Recuperar panelas e um fogão",2],defesa:["Trazer material para a cerca",5],observatorio:["Achar uma luneta no ponto mais alto",1]};
/* preço de cada sala: sucata e materiais (tirados do baú da base). O mestre pode mudar os dois. */
const PRECO={
reforma:[50000,"2 Fita adesiva, 1 Corda"],
sala_rpg:[80000,"1 Rádio, 2 Pacote de 5 fios"],
armadilhas:[85000,"2 Corda, 3 Engrenagem"],
sala_oculto:[90000,"1 Lente óptica, 2 Frasco vazio de antisséptico"],
pacto:[100000,"2 Antisséptico, 1 Cadeado"],
fogueira:[120000,"2 Fósforos, 1 Galão vazio"],
camas:[125000,"4 Cobertor"],
oficina:[130000,"1 Chave inglesa, 1 Serra"],
cozinha:[140000,"1 Isqueiro, 3 Lata vazia de carne"],
cranios:[150000,"1 Binóculo, 1 Walkie-talkie"],
templo:[160000,"2 Cadeado, 2 Lanterna"],
banheiro:[170000,"2 Válvula, 1 Filtro de água"],
arena:[180000,"2 Corda, 4 Bandagem"],
horta:[190000,"6 Água, 4 Lata vazia de leite em pó"],
caca:[200000,"1 Faca de caça, 2 Corda"],
musica:[220000,"2 Bobina, 2 Bateria, 2 Galão de combustível"],
cofre:[230000,"3 Cadeado, 2 Engrenagem"],
poco:[260000,"1 Pistão, 2 Válvula, 2 Rolamento"],
biblioteca:[270000,"5 Documento, 1 Lanterna"],
enfermaria:[280000,"2 Kit médico, 6 Bandagem"],
defesa:[300000,"2 Pacote de 20 fios, 4 Engrenagem, 1 Marreta"],
ferro:[320000,"3 Cadeado, 1 Pé de cabra"],
academia:[340000,"4 Rolamento, 2 Corda"],
cemiterio:[360000,"1 Machado, 1 Diário"],
observatorio:[380000,"3 Lente óptica, 1 Binóculo"],
estufa:[450000,"2 Sensor, 3 Válvula, 2 Pacote de 10 fios"],
farol:[550000,"1 Núcleo de energia, 2 Lente óptica, 4 Bateria"],
blindado:[650000,"3 Cilindro hidráulico, 2 Pistão, 1 Colete tático"],
hospital:[750000,"4 Kit médico, 4 Antibiótico, 1 Núcleo de energia"],
torreta:[900000,"4 Servo-motor, 2 Chip de controle, 1 Fuzil de assalto"]};
const custom=id=>((C.grp().arvObj)||{})[id]||{};
/* números de cada bônus: [campo, pergunta, padrão] */
const VAL={enfermaria:[["x1","Dado extra de cura (lados)",4]],camas:[["x1","Sono extra",1],["x2","PV extra",1]],cozinha:[["x1","PV por comida quente",2],["x2","EST por comida quente",1]],
horta:[["x1","Comida por dia",3]],estufa:[["x1","Comida por dia",3]],poco:[["x1","Água por dia",3]],cofre:[["x1","Peças por dia",2]],musica:[["x1","Pontos de energia",6]]};
const val=(id,k)=>custom(id)[k]??(k=="en"?USO[id]:(VAL[id].find(v=>v[0]==k)[2]));
const nameOf=id=>custom(id).nm||M[id][1];
const AUTO={enfermaria:()=>`Cura +1d${val("enfermaria","x1")} quando ligada.`,camas:()=>`Dormindo no abrigo: +${val("camas","x1")} sono e +${val("camas","x2")} PV.`,
cozinha:()=>`Comida quente: +${val("cozinha","x1")} PV e +${val("cozinha","x2")} EST por dia.`,horta:()=>`Garante ${val("horta","x1")} comidas por dia.`,
poco:()=>`Garante ${val("poco","x1")} águas por dia.`,estufa:()=>`+${val("estufa","x1")} comidas todo dia.`};
const efOf=id=>custom(id).ef||(AUTO[id]?AUTO[id]():M[id][2]);
const narOf=id=>custom(id).nar??SMNAR[id]??"";
const lib=()=>!!C.grp().arvLib;
const cost=id=>custom(id).c??PRECO[id][0];
const matTxt=id=>custom(id).m??PRECO[id][1];
const mats=id=>matTxt(id).split(",").map(t=>t.trim()).filter(Boolean).map(t=>{const m=t.match(/^(\d+)\s*x?\s+(.+)$/i);return m?[+m[1],m[2]]:[1,t]});
const same=(a,b)=>SMICON.norm(a)==SMICON.norm(b);
const chest=o=>((o.baseChest||{}).items)||[];
const have=(o,n)=>chest(o).reduce((t,x)=>t+(same(x.n,n)?x.q||1:0),0);
const missing=(o,id)=>mats(id).filter(([q,n])=>have(o,n)<q);
/* tira os materiais do baú e devolve também o que saiu, para poder desfazer */
function takeMats(o,id){const items=chest(o).map(x=>({...x})),used=[];
 for(let[q,n]of mats(id))for(const x of items){if(!q)break;if(!same(x.n,n)||!x.q)continue;const k=Math.min(q,x.q);x.q-=k;q-=k;used.push({...x,q:k})}
 return{items:items.filter(x=>x.q>0),used}}
const price=id=>`<p class="av-mat">${cost(id).toLocaleString("pt-BR")} sucata<span class="${saldo(C.grp())>=cost(id)?"ok":"falta"}"> (grupo tem ${saldo(C.grp()).toLocaleString("pt-BR")})</span></p>${mats(id).map(([q,n])=>`<span class="av-chip ${have(C.grp(),n)>=q?"ok":"falta"}">${esc(n)} ${Math.min(have(C.grp(),n),q)}/${q}</span>`).join("")}`;
const saldo=o=>(o.base||0)+(o.log||[]).reduce((a,x)=>a+x.v,0);
/* sala erguida e, se gasta energia, ligada e com combustível */
function fx(id){if(!C)return false;const g=C.grp();if(!(g.arvore||{})[id])return false;if(!USO[id])return true;const p=power(g);return p.gen&&p.fuel>0&&p.on.includes(id)}
function build(id){
 if(!C.master())return;const c=cost(id),g=C.grp(),has=saldo(g),falta=missing(g,id);
 if(has<c)return C.say(`Sucata insuficiente: precisa de ${c.toLocaleString("pt-BR")}, o grupo tem ${has.toLocaleString("pt-BR")}.`,4000);
 if(falta.length)return C.say(`Falta no baú da base: ${falta.map(([q,n])=>`${q-have(g,n)} ${n}`).join(", ")}.`,5000);
 if(!confirm(`Construir ${nameOf(id)}? Gasta ${c.toLocaleString("pt-BR")} de sucata${mats(id).length?` e ${matTxt(id)}`:""}.`))return;
 C.saveG(o=>{if((o.arvore||{})[id]||saldo(o)<c||missing(o,id).length)return o;
  const{items,used}=takeMats(o,id);
  return{...o,baseChest:{...(o.baseChest||{}),items},arvore:{...(o.arvore||{}),[id]:true},arvNovo:{...(o.arvNovo||{}),[id]:Date.now()},arvPago:{...(o.arvPago||{}),[id]:c},arvMat:{...(o.arvMat||{}),[id]:used},
   ...(c?{log:[...(o.log||[]),{id:"arv-"+id+Date.now(),t:`Base · ${nameOf(id)}`,v:-c}]}:{})}});
 lib()&&C.logDiary&&C.logDiary("prod",`Nova sala na base: ${nameOf(id)}.`);
 paint();narrate(id);
}
function demolish(id){
 const c=((C.grp().arvPago)||{})[id]||0,m=((C.grp().arvMat)||{})[id]||[];
 if(!C.master()||!confirm(`Demolir ${nameOf(id)}?${c||m.length?" A sucata e os materiais voltam.":""}`))return;
 C.saveG(o=>{const paid={...(o.arvPago||{})},novo={...(o.arvNovo||{})},mat={...(o.arvMat||{})},v=paid[id]||0,back=mat[id]||[];delete paid[id];delete novo[id];delete mat[id];
  const items=chest(o).map(x=>({...x}));
  back.forEach((b,i)=>{const ex=items.find(x=>x.n==b.n&&x.desc==b.desc);if(ex)ex.q+=b.q;else items.push({...b,id:b.id+"-v"+i})});
  return{...o,...(back.length?{baseChest:{...(o.baseChest||{}),items}}:{}),arvore:{...(o.arvore||{}),[id]:false},arvPago:paid,arvNovo:novo,arvMat:mat,...(v?{log:[...(o.log||[]),{id:"arv-"+id+Date.now(),t:`Base · ${nameOf(id)} demolida`,v}]}:{})}});
 paint();
}
const fields=id=>[["nm","Nome da sala",nameOf(id)],["ef","O que ela faz (texto)",efOf(id)],["t","Objetivo para desbloquear",goal(id).t],["n","Quantas vezes cumprir",goal(id).n,"num"],
 ["c","Preço em sucata",cost(id),"num"],["m","Materiais do baú (ex.: 2 Sensor, 1 Bateria)",matTxt(id)],["nar","Narração (só você vê)",narOf(id),"big"],
 ...(VAL[id]||[]).map(([k,l])=>[k,l,val(id,k),"num"]),...(USO[id]?[["en","Energia que gasta",val(id,"en"),"num"]]:[])];
function editRoom(id){
 if(!C.master()||!el)return;el.querySelector(".av-n")?.remove();
 el.insertAdjacentHTML("beforeend",`<div class="av-n av-f" role="dialog" aria-label="Editar sala"><div><h3>Editar sala</h3>${fields(id).map(([k,l,v,t])=>`<label>${l}${t=="big"?`<textarea data-f="${k}" rows="6" maxlength="900">${esc(v)}</textarea>`:`<input data-f="${k}" ${t=="num"?'inputmode="numeric"':""} maxlength="200" value="${esc(v)}">`}</label>`).join("")}
 <p><button data-av="sv">Salvar</button><button data-av="nx">Cancelar</button><button data-av="rs">Restaurar padrão</button></p></div></div>`);
}
function saveRoom(id){
 if(!C.master())return;const next={...custom(id)};
 for(const[k,,old,t]of fields(id)){let v=el.querySelector(`[data-f="${k}"]`).value.trim();
  if(v===String(old))continue;
  if(t=="num"){v=parseInt(v.replace(/\D/g,""));if(isNaN(v))continue;v=Math.min(v,k=="c"?999999:k=="x1"&&id=="musica"?20:999);if(k=="n"||(id=="enfermaria"&&k=="x1"))v=Math.max(1,v)}
  if(v===""&&k!="m"&&k!="nar")delete next[k];else next[k]=v}
 C.saveG(o=>({...o,arvObj:{...(o.arvObj||{}),[id]:next}}));el.querySelector(".av-n").remove();paint();C.say("Sala salva.",2000);
}
function narrate(id){
 if(!C.master()||!el)return;
 el.querySelector(".av-n")?.remove();
 el.insertAdjacentHTML("beforeend",`<div class="av-n" role="dialog" aria-label="Narração"><div><h3>${esc(nameOf(id))}</h3><p>${esc(narOf(id))}</p><button data-av="nx">Fechar narração</button></div></div>`);
}
/* selo "Nova": cada aparelho lembra até quando já viu */
let seen=0;try{seen=+localStorage.getItem("sm-arv-visto")||0}catch(_){}
const isNew=id=>!!own()[id]&&(((C.grp().arvNovo)||{})[id]||0)>seen;
/* o antigo Abrigo Evolutivo vira salas da árvore, uma vez só */
const OLD={enfermaria:"enfermaria",horta:"horta",perimetro:"defesa",antena:"sala_rpg"};
function migrate(){
 if(!C||!C.master())return;const g=C.grp(),s=g.shelter;
 if(g.abrigoOk||!s||!Object.keys(OLD).some(k=>s[k]>0))return;
 C.saveG(o=>{const a={...(o.arvore||{})};for(const[k,id]of Object.entries(OLD))if((o.shelter||{})[k]>0)a[id]=true;return{...o,arvore:a,abrigoOk:true}});
}
setInterval(migrate,3000);
const goal=id=>{const o=((C.grp().arvObj)||{})[id]||{};return{...o,t:o.t||OBJ[id][0],n:o.n||OBJ[id][1],p:o.p||0}};
function mission(id,a){
 if(!C.master())return;const g=goal(id),built=!!own()[id];
 g.p+=a=="up"?1:-1;
 g.p=Math.max(0,Math.min(g.n,g.p));
 C.saveG(o=>({...o,arvObj:{...(o.arvObj||{}),[id]:g}}));paint();
 if(a=="up"&&g.p>=g.n&&!built&&ready(id,own()))C.say("Objetivo cumprido. Já pode construir.",3000);
}
/* energia: o Gerador (id musica) sustenta CAP pontos e gasta 1 de combustível por dia com algo ligado */
const CAP=6,USO={sala_rpg:1,observatorio:1,estufa:1,enfermaria:2,sala_oculto:2,farol:2,torreta:3,hospital:3};
function power(g){const e=g.energia||{},a=g.arvore||{},fuel=e.fuel??3,on=Object.keys(USO).filter(k=>a[k]&&(e.on||{})[k]);
 return{gen:!!a.musica,fuel,on,used:on.reduce((t,k)=>t+val(k,"en"),0)}}
function energy(a,id){
 const p=power(C.grp());if(!p.gen)return;
 if(a=="on"&&!p.on.includes(id)){if(!p.fuel)return C.say("Sem combustível.",2500);if(p.used+val(id,"en")>val("musica","x1"))return C.say("Energia no limite. Desligue outra sala.",3000)}
 if((a=="f+"||a=="f-")&&!C.master())return;
 C.saveG(o=>{const e=o.energia||{},f=e.fuel??3,on={...(e.on||{})};
  if(a=="on")on[id]=!on[id];
  return{...o,energia:{on,fuel:Math.max(0,Math.min(30,f+(a=="f+"?1:a=="f-"?-1:0)))}}});paint();
}
let C=null,el=null,sel="reforma",z=1,X=0,Y=0,last="",timer=0,moved=0,drawn="",list=false;
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
const P=new Map();
const own=()=>(C.grp().arvore)||{};

/* raio serrilhado, sempre igual para o mesmo par */
function bolt(a,b,seed){
 let s=seed*97+13,d=`M${a[3]} ${a[4]}`;
 const dx=b[3]-a[3],dy=b[4]-a[4],L=Math.hypot(dx,dy);
 for(let i=1;i<9;i++){s=(s*73+41)%233;const t=i/9,o=(s/233-.5)*38;
  d+=`L${(a[3]+dx*t-dy/L*o).toFixed(0)} ${(a[4]+dy*t+dx/L*o).toFixed(0)}`}
 return d+`L${b[3]} ${b[4]}`;
}
function paint(){
 if(!C.master()&&!lib())return close();
 const o=own(),m=C.master();last=JSON.stringify([o,C.grp().arvObj,C.grp().energia,m,C.grp().arvNovo,C.grp().baseChest,C.grp().log,C.grp().base,C.grp().arvLib]);
 const pw=power(C.grp()),live=k=>pw.fuel>0&&pw.on.includes(k),dead=k=>o[k]&&USO[k]&&!live(k);
 el.classList.toggle("dark",pw.gen&&!pw.fuel);
 el.classList.toggle("pl",!m);if(!m){list=false;el.classList.remove("lst");el.querySelector("[data-av=ls]").textContent="Lista"}
 el.querySelector(".av-e").innerHTML=pw.gen?`<span>Energia</span><i>${Array.from({length:val("musica","x1")},(_,i)=>`<b class="${i<pw.used&&pw.fuel?"l":""}"></b>`).join("")}</i><span class="${pw.fuel<2?"low":""}">Combustível: ${pw.fuel} ${pw.fuel==1?"dia":"dias"}</span>${m?`<button data-av="f-">−1</button><button data-av="f+">+1</button>`:""}`:`<span>Sem energia. Ergam o Gerador.</span>`;
 const links=N.flatMap((n,i)=>pre(n[0]).map((k,j)=>{const d=bolt(M[k],n,i+j*31);
  return `<g class="${dead(n[0])?"cut":o[n[0]]?"on":o[k]?"can":""}"><path class="gl" d="${d}"/><path class="co" d="${d}"/></g>`})).join("");
 const forks=N.flatMap((n,i)=>pre(n[0]).map((k,j)=>{const a=M[k],dx=n[3]-a[3],dy=n[4]-a[4],L=Math.hypot(dx,dy);
  return[.3,.62].map((t,q)=>{const x=a[3]+dx*t,y=a[4]+dy*t,v=(i+j+q)%2?1:-1;
   return `<path class="fk${o[n[0]]?" on":""}" d="M${x} ${y}l${-dy/L*26*v} ${dx/L*26*v}l${dx/L*20-dy/L*8*v} ${dy/L*20+dx/L*8*v}l${-dy/L*16*v} ${dx/L*16*v}"/>`}).join("")})).join("");
 const nodes=N.map(n=>{const[id,,,x,y]=n,nm=esc(nameOf(id)),ef=efOf(id),st=o[id]?"on":ready(id,o)?"can":"off",secret=REQ[id]&&st=="off"&&!m,big=id=="reforma",k=big?1.9:1;
  return `<g class="nd ${st}${dead(id)?" nopw":""}${secret?" secret":""}${big?" big":""}" data-n="${id}" tabindex="0" role="button" aria-label="${secret?"Melhoria secreta":nm}" transform="translate(${x} ${y})">
  <circle class="halo" r="${66*k}"/>${big?`<path class="fl" d="${FLAME}"/>`:""}
  <image class="ar" href="img/base/${id}.webp" x="${-48*k}" y="${-48*k}" width="${96*k}" height="${96*k}"/>${isNew(id)?`<g class="novo" transform="translate(${38*k} ${-42*k})"><rect x="-28" y="-13" width="56" height="24" rx="4"/><text y="5">NOVA</text></g>`:""}
  <text class="nm" y="${big?112:64}">${secret?"???":nm}</text>${(secret?["Melhoria secreta"]:st=="can"&&m?[...wrap(ef),`Objetivo ${goal(id).p}/${goal(id).n}`]:wrap(ef)).map((l,i)=>`<text class="ds" y="${(big?136:82)+i*15}">${esc(l)}</text>`).join("")}</g>`}).join("");
 const title=`<text class="tt" x="875" y="40">MELHORIAS DA</text><text class="tt g" x="875" y="128">BASE</text>`;
 const html=forks+links+title+nodes,w=el.querySelector(".av-w");
 if(html!==drawn)w.innerHTML=drawn=html;
 w.querySelectorAll(".nd").forEach(g=>g.classList.toggle("sel",g.dataset.n==sel));
 paintList();
 const n=M[sel],on=o[sel],ok=ready(sel,o),hid=REQ[sel]&&!ok&&!on&&!m,kids=N.some(k=>pre(k[0]).includes(sel)&&o[k[0]]);
 el.querySelector(".av-i").innerHTML=hid?`<div><b>???</b><p>Melhoria secreta. Ergam ${pre(sel).map(k=>esc(nameOf(k))).join(" e ")} para revelar.</p></div>`:`<div><b>${esc(nameOf(sel))}</b><p>${esc(efOf(sel))}</p><p>Objetivo: ${esc(goal(sel).t)} (${goal(sel).p}/${goal(sel).n})</p><span class="av-bar"><i style="width:${goal(sel).p/goal(sel).n*100}%"></i></span>${m?`<p class="av-m"><button data-av="dn">−1</button><button data-av="up">+1</button><button data-av="ed">Editar sala</button><button data-av="nar">Narração</button></p>`:""}${m&&!on?price(sel):""}<small>${on?"Erguida":ok?"Pronta para construir":"Precisa de: "+pre(sel).map(k=>esc(nameOf(k))).join(" e ")}</small></div>
 ${m&&ok&&!(on&&kids)?`<button data-av="tog">${on?"Demolir":"Construir"}</button>`:""}`;
 if(pw.gen&&o[sel]&&USO[sel]&&!hid)el.querySelector(".av-i").insertAdjacentHTML("beforeend",`<button data-av="on">${pw.on.includes(sel)?"Desligar":"Ligar"} (usa ${val(sel,"en")})</button>`);
 el.querySelector(".av-c").textContent=`${N.filter(k=>o[k[0]]).length} de ${N.length}`;
}
function paintList(){
 const box=el.querySelector(".av-l");box.hidden=!list;if(!list)return;
 const o=own(),m=C.master(),g={can:[],on:[],off:[]};
 N.forEach(n=>g[o[n[0]]?"on":ready(n[0],o)?"can":"off"].push(n));
 const html=[["can","Prontas para construir"],["on","Erguidas"],["off","Bloqueadas"]].filter(([k])=>g[k].length).map(([k,t])=>`<h3>${t} (${g[k].length})</h3>`+g[k].map(n=>{const id=n[0],q=goal(id),secret=REQ[id]&&k=="off"&&!m;
  return `<button class="av-it ${k}${secret?" secret":""}${sel==id?" sel":""}" data-n="${id}"><img src="img/base/${id}.webp" alt="" loading="lazy" width="52" height="52"><span><b>${secret?"???":esc(nameOf(id))}${isNew(id)?" (nova)":""}</b><small>${secret?"Melhoria secreta":k=="off"?"Precisa de: "+pre(id).filter(p=>!o[p]).map(p=>esc(nameOf(p))).join(" e "):esc(efOf(id))}</small>${k=="can"?`<span class="av-bar"><i style="width:${q.p/q.n*100}%"></i></span><small>${esc(q.t)} (${q.p}/${q.n})</small>`:""}</span></button>`}).join("")).join("");
 if(box._h!==html){const y=box.scrollTop;box.innerHTML=box._h=html;box.scrollTop=y}
}
/* enquadra a árvore inteira; no celular abre perto, na próxima melhoria a erguer */
function fit(all){
 const r=el.querySelector(".av-s").getBoundingClientRect(),x0=60,x1=1910,y0=0,y1=1260;
 const whole=Math.min(r.width/(x1-x0),r.height/(y1-y0));
 if(all||r.width>=700){z=Math.max(.2,whole);X=r.width/2-(x0+x1)/2*z;Y=r.height/2-(y0+y1)/2*z}
 else if(!C.master()){z=.5;X=r.width/2-875*z;Y=r.height/2-600*z}
 else{const o=own(),n=M[sel]||M.reforma;z=.62;X=r.width/2-n[3]*z;Y=r.height/2-n[4]*z}
 move();
}
const move=()=>el.querySelector(".av-w").setAttribute("transform",`translate(${X} ${Y}) scale(${z})`);
function zoom(f,cx,cy){const nz=Math.min(2.5,Math.max(.2,z*f));X=cx-(cx-X)*nz/z;Y=cy-(cy-Y)*nz/z;z=nz;move()}
function close(){seen=Date.now();try{localStorage.setItem("sm-arv-visto",seen)}catch(_){}C.draw&&C.draw();clearInterval(timer);el.remove();el=null;drawn="";P.clear()}
function open(){
 if(el||(!C.master()&&!lib()))return;
 el=document.createElement("div");el.id="arv";
 el.innerHTML=`<header><h2>Base</h2><span class="av-c"></span><button data-av="ls">Lista</button><button data-av="x">Fechar</button></header>
 <div class="av-e"></div>
 <svg class="av-s" aria-label="Árvore de melhorias"><defs><radialGradient id="av-hg"><stop offset="0" stop-color="#e0a63e"/><stop offset=".55" stop-color="#e0a63e" stop-opacity=".6"/><stop offset="1" stop-color="#e0a63e" stop-opacity="0"/></radialGradient></defs><g class="av-w"></g></svg><div class="av-l" hidden></div><div class="av-z"><button data-av="z+" aria-label="Aproximar">+</button><button data-av="z-" aria-label="Afastar">−</button><button data-av="all">Ver tudo</button></div><footer class="av-i" aria-live="polite"></footer>`;
 list=false;
 if(sel=="reforma"){const o=own(),next=N.find(n=>!o[n[0]]&&ready(n[0],o));if(o.reforma&&next)sel=next[0]}
 document.body.appendChild(el);
 const s=el.querySelector("svg");
 paint();if(!el)return;fit();
 s.onpointerdown=e=>{P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size==1)moved=0};
 s.onpointermove=e=>{const p=P.get(e.pointerId);if(!p)return;
  const q=[e.clientX,e.clientY];
  if(P.size==1){X+=q[0]-p[0];Y+=q[1]-p[1];moved+=Math.abs(q[0]-p[0])+Math.abs(q[1]-p[1]);move()}
  else{moved=99;const o=[...P].find(a=>a[0]!=e.pointerId)[1],b=s.getBoundingClientRect(),d0=Math.hypot(p[0]-o[0],p[1]-o[1]);
   if(d0)zoom(Math.hypot(q[0]-o[0],q[1]-o[1])/d0,(q[0]+o[0])/2-b.left,(q[1]+o[1])/2-b.top)}
  P.set(e.pointerId,q)};
 s.onpointercancel=e=>P.delete(e.pointerId);
 s.onpointerup=e=>{P.delete(e.pointerId);const n=e.target.closest("[data-n]");if(n&&moved<10){sel=n.dataset.n;paint()}};
 s.onpointerleave=s.onpointercancel;
 s.onwheel=e=>{e.preventDefault();const b=s.getBoundingClientRect();zoom(e.deltaY<0?1.12:.89,e.clientX-b.left,e.clientY-b.top)};
 s.onkeydown=e=>{const n=e.target.closest("[data-n]");if(n&&(e.key=="Enter"||e.key==" ")){e.preventDefault();sel=n.dataset.n;paint()}};
 el.onclick=e=>{const a=e.target.closest("[data-av]")?.dataset.av;
  const it=e.target.closest(".av-it");if(it){sel=it.dataset.n;paint()}
  if(a=="ls"){list=!list;el.classList.toggle("lst",list);e.target.textContent=list?"Árvore":"Lista";paint()}
  if(a=="z+"||a=="z-"){const b=s.getBoundingClientRect();zoom(a=="z+"?1.25:.8,b.width/2,b.height/2)}
  if(a=="all")fit(true);
  if(a=="x")close();
  if(a=="on"||a=="f+"||a=="f-")energy(a,sel);
  if(a=="up"||a=="dn")mission(sel,a);
  if(a=="ed")editRoom(sel);
  if(a=="sv")saveRoom(sel);
  if(a=="rs"&&C.master()&&confirm("Voltar os textos, preço e bônus desta sala ao padrão?")){const id=sel;C.saveG(o=>({...o,arvObj:{...(o.arvObj||{}),[id]:{p:goal(id).p}}}));el.querySelector(".av-n").remove();paint()}
  if(a=="nar")narrate(sel);
  if(a=="nx")el.querySelector(".av-n").remove();
  if(a=="tog"&&C.master())own()[sel]?demolish(sel):build(sel)};
 timer=setInterval(()=>{if(el&&JSON.stringify([own(),C.grp().arvObj,C.grp().energia,C.master(),C.grp().arvNovo,C.grp().baseChest,C.grp().log,C.grp().base,C.grp().arvLib])!=last)paint()},1500);
}
/* produção diária: só o aparelho do mestre credita, uma vez por dia novo, no baú da base */
const PROD=[["horta",3,{n:"Comida da horta",c:"alim",s:1,fo:2,se:0,v:30,desc:"Colhida na base."}],
["estufa",3,{n:"Comida da horta",c:"alim",s:1,fo:2,se:0,v:30,desc:"Colhida na base."}],
["poco",3,{n:"Água",c:"alim",s:1,fo:0,se:1,v:30,e:"Garrafa vazia"}],
["cofre",2,{n:"Peça de sucata",c:"comp",s:0,v:0,desc:"Juntada no depósito."}]];
function produce(){
 if(!C||!C.master())return;const g=C.grp(),d=g.dia;
 if(typeof d!=="number"||(g.arvDia!=null&&d<=g.arvDia))return;
 C.saveG(o=>{
  if(typeof o.dia!=="number"||(o.arvDia!=null&&o.dia<=o.arvDia))return o;
  const days=o.arvDia==null?0:Math.min(30,o.dia-o.arvDia),ch={name:"Mansão Callahan",unlocked:false,cap:1000,items:[],...(o.baseChest||{})};
  const items=ch.items.map(x=>({...x}));let used=items.reduce((a,x)=>a+(x.s||0)*(x.q||1),0);
  const pw=power(o),lit=Math.min(days,pw.fuel);
  for(const[id,q,it]of PROD){const dd=USO[id]?(pw.on.includes(id)?lit:0):days;if(!dd||!(o.arvore||{})[id])continue;
   const qt=val(id,"x1"),add=it.s?Math.min(qt*dd,Math.floor((ch.cap-used)/it.s)):qt*dd;if(add<1)continue;used+=add*it.s;
   const ex=items.find(x=>x.n==it.n);if(ex)ex.q=Math.min(999,ex.q+add);else items.push({...it,id:"arv-"+id,q:Math.min(999,add)})}
  return{...o,...(pw.gen&&pw.on.length?{energia:{...(o.energia||{}),fuel:pw.fuel-lit}}:{}),arvDia:o.dia,baseChest:{...ch,items}}});
}
setInterval(produce,3000);
function bonus(){const o=(C&&own())||{},L=N.filter(n=>n[0]!="reforma"&&o[n[0]]);
 return L.length?`<div class="card"><div class="lab">Bônus da base (${L.length})</div>${L.map(n=>`<p style="margin:6px 0"><b>${esc(nameOf(n[0]))}</b><br><span class="dim">${esc(efOf(n[0]))}</span></p>`).join("")}</div>`:""}
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-arv]"))open();
 if(e.target.closest&&e.target.closest("[data-arvlib]")&&C.master()){const v=!lib();if(confirm(v?"Liberar a árvore de melhorias para os jogadores?":"Esconder a árvore dos jogadores?"))C.saveG(o=>({...o,arvLib:v}))}});
document.addEventListener("keydown",e=>{if(el&&e.key=="Escape")close()});
return{plan:()=>N.map(n=>[n[0],nameOf(n[0]),!!own()[n[0]],ready(n[0],own())]),init:c=>C=c,fx,val,lib,card:()=>{if(!C.master()&&!lib())return"";const nv=N.filter(n=>isNew(n[0])).map(n=>esc(nameOf(n[0])));
 return`<button class="av-open" data-arv><b>Melhorias da Base</b><span>${nv.length?"Sala nova: "+nv.join(", "):"Abrir o mapa"}</span></button>`+(C.master()?`<div class="card"><div class="row"><span class="g">${lib()?"Os jogadores já veem a árvore.":"Só você vê a árvore por enquanto."}</span><button data-arvlib>${lib()?"Esconder":"Liberar para o grupo"}</button></div></div>`:"")+bonus()}};
})();
