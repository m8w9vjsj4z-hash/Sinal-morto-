/* v65: Garagem da Akira. Só ela mexe; o mestre escolhe o serviço e pode treinar. */
var SMGAR=(()=>{
/* v69: [nome, item gasto, slots, x, y, tipo, exige, sintoma] */
const PC=[["Pistão","Engrenagem",1,152,152,"p",[],"Gira, mas não tem compressão."],["Carburador","Válvula",1,212,122,"p",[0],"Engasga e cheira a gasolina crua."],["Ignição","Bobina",1,196,88,"f",[3],"A vela não solta faísca."],["Bateria","Bateria",1,122,112,"f",[],"O painel nem acende."],["Câmbio","Engrenagem",1,184,180,"p",[],"Marcha arranha e escapa."],["Corrente","Rolamento",1,118,176,"p",[4,6],"Motor ronca e a roda não vai."],["Roda traseira","Rolamento",1,66,160,"p",[],"A traseira rebola e range."],["Roda dianteira","Rolamento",1,294,160,"p",[],"O guidão treme sozinho."],["Tanque","Galão de combustível",2,196,58,"p",[1],"Tosse e morre por falta de combustível."],["Farol","Pacote de 5 fios",1,282,74,"f",[3],"Chicote em curto, farol piscando."],["Freio","Válvula",1,322,138,"p",[7],"Manete mole, não segura a moto."],["Escapamento","Fita adesiva",1,52,190,"p",[0],"Estoura alto e solta fumaça preta."]];
/* peça ruim: [atributo que ela tira, quanto em %] */
const PEN=[[0,25],[0,15],[2,15],[2,15],[0,20],[0,15],[1,20],[1,20],[2,10],[1,10],[1,30],[0,10]];
const bom=e=>e==1||e==3,cheio=q=>({...q,est:[...q.est,...Array(12-q.est.length).fill(q.modo=="montar"?0:1)]});
const EST=["falta","instalada","quebrada","gasta"],NIV=[3,3,1,1,3,2,2,2,2,1,2,1],PAR=[4,3,3,3,6,3,3,3,4,3,3,3],VIDA=[1600,1200,900,1100,1500,600,800,800,2000,1800,500,1400];
const SERV=["simples","médio","complexo"],D=(i=0)=>({e:[5,4,3][NIV[i]-1],par:PAR[i],j:[.18,.13,.09][NIV[i]-1]});
const dona=()=>me=="akira",G=()=>grp.garagem?.est?cheio(grp.garagem):null;
/* foto da moto do RPG: ponto de toque e recorte de cada peça */
const POS=[[440,205],[380,190],[425,268],[310,190],[378,258],[225,310],[110,300],[668,290],[430,130],[562,120],[615,290],[300,300]];
const VB=["405 165 80 85","355 168 55 45","400 245 55 50","262 160 95 65","340 225 80 70","140 270 150 65","75 195 195 192","520 197 193 190","345 105 165 70","528 88 62 70","570 250 100 90","218 248 220 85"];
const FOTO='<image href="img/moto.jpg" width="735" height="413"/>';
const moto=(g,oculta)=>`<svg class="gar-moto${g.ligada?" viva":""}" viewBox="0 0 735 413">${FOTO}${PC.map(([n],i)=>{const e=g.est[i],v=oculta&&e,[x,y]=POS[i],[a,b,w,h]=VB[i].split(" ").map(Number);return (e?"":`<ellipse class="gar-vazio" cx="${a+w/2}" cy="${b+h/2}" rx="${w/2}" ry="${h/2}"/>`)+`<g class="pt e${v?"x":e}" data-gar="peca" data-i="${i}" role="button" aria-label="${n}"><circle class="toque" cx="${x}" cy="${y}" r="30"/><circle cx="${x}" cy="${y}" r="17"/><text x="${x}" y="${y+7}">${v?"?":e==1?"✓︎":e==2?"!":e==3?"~":"+"}</text></g>`}).join("")}</svg>`;
/* ficha de cada peça, com o desenho dela */
const fichas=(g,oculta)=>`<div class="gar-pecas">${PC.map(([n,p],i)=>{const e=g.est[i],v=oculta&&e;return `<div class="gar-cel"><button class="f${v?"x":e}" data-gar="peca" data-i="${i}"><svg viewBox="${VB[i]}" aria-hidden="true">${FOTO}</svg><span><b>${n}</b><small><em>serviço ${SERV[NIV[i]-1]}</em>${v?"examinar":e==1?"instalada":e==3?"gasta, -"+PEN[i][1]+"%":(e?"quebrada":"falta")+", usa "+p}</small></span></button>`+(plain[me]?.items.some(x=>x.n==n+" ruim")||master?`<button class="rem" data-gar="rem" data-i="${i}">Remendar ${n.toLowerCase()}</button>`:"")+"</div>"}).join("")}</div>`;
const ficha=g=>{const t=[100,100,100];g.est.forEach((e,i)=>{if(e==3)t[PEN[i][0]]-=PEN[i][1]});return `<div class="gar-stats">${["Potência","Controle","Confiança"].map((n,k)=>`<p>${n}<i><u style="width:${Math.max(0,t[k])}%"></u></i><b>${Math.max(0,t[k])}%</b></p>`).join("")}<small>Velocidade máxima: ${Math.round(Math.max(20,t[0])*1.2)} km/h</small></div>`};
let tav;const avisa=t=>{document.querySelector(".gar-aviso")?.remove();const d=document.createElement("div");d.className="gar-aviso";d.setAttribute("role","alert");d.textContent=t;document.body.appendChild(d);clearTimeout(tav);tav=setTimeout(()=>d.remove(),4000)};
function view(){
 const g=G(),m=master,ok=g?g.est.filter(bom).length:0,oc=g&&g.modo=="consertar"&&!m;
 const sint=g&&oc?g.est.map((e,i)=>!bom(e)?PC[i][7]:"").filter(Boolean):[];
 return `<div class="gar"><div class="card gar-head"><div class="lab">Garagem da Akira</div>${g?`<div class="gar-selos"><span>${g.modo}</span><span>chave inglesa</span></div>${moto(g,oc)}
 ${oc?"":`<div class="gar-prog"><b>${ok}/12 peças</b><div>${g.est.map(e=>`<i class="e${e}"></i>`).join("")}</div></div>`}
 ${oc?"":ficha(g)}
 ${g.ligada?'<p class="gar-pronta">MOTO LIGADA</p><button data-gar="desliga">Desligar para mexer</button>':g.modo!="desmontar"&&(oc||ok==12)?'<button class="p gar-arranque" data-gar="partida">Dar partida</button>':""}`:'<p class="dim">Nenhuma moto na bancada.</p>'}</div>
 ${g&&oc?`<div class="card gar-ordem"><div class="lab">Sintomas</div>${sint.map(t=>`<p>${t}</p>`).join("")||"<p>Nenhum. Dê a partida.</p>"}</div>`:""}
 ${g?`<div class="card"><div class="lab">Bancada</div>${fichas(g,oc)}</div>`:""}
 ${m?`<div class="card"><div class="lab">Novo serviço</div><button class="p" data-gar="on">${grp.garagemOn?"Esconder da Akira":"Liberar pra Akira"}</button><div class="chips">${["montar","desmontar","consertar"].map(k=>`<button data-gar="novo" data-i="${k}">${k}</button>`).join("")}</div><div class="chips"><button data-gar="limpar">Tirar moto</button></div></div>`:""}</div>`;
}
function partida(){
 const g=G();if(!g||!master&&!dona())return;
 if(!g.est.every(bom))return avisa("Vrum... cof. Não pegou. Ouça os sintomas.");
 const o=document.createElement("div");o.className="med-ov";o.innerHTML='<div class="med-box"><div class="med-top"><b>Partida no pedal</b><button>×</button></div><div class="gar-giro"><i></i><u></u></div><p class="gar-dica">Pise quando o ponteiro estiver no verde. 3 seguidas.</p><button class="p gar-pisa">PISAR</button></div>';
 document.body.appendChild(o);const d={v:.0032,j:Math.max(.05,.13-.012*g.est.filter(e=>e==3).length)};const z=o.querySelector("i"),u=o.querySelector("u"),p=o.querySelector("p"),b=o.querySelector(".gar-pisa");
 let n=0,x=0,c=.6;const verde=()=>{c=.2+Math.random()*.6;z.style.left=(c-d.j/2)*100+"%";z.style.width=d.j*100+"%"};verde();
 const anda=t=>{if(!o.isConnected)return;x=Math.abs((t*d.v*(1+n*.25)/3)%2-1);u.style.left=x*100+"%";requestAnimationFrame(anda)};requestAnimationFrame(anda);
 o.querySelector("button").onclick=()=>o.remove();
 b.onclick=async()=>{if(Math.abs(x-c)<=d.j/2){n++;som(60+n*30,.3,.2,"sawtooth");p.textContent="Pegando... "+n+"/3";verde()}else{n=0;som(50,.4,.2,"sawtooth");navigator.vibrate?.(200);p.textContent="Afogou! Começa de novo."}
  if(n==3){b.disabled=true;p.textContent="O MOTOR RONCA!";[55,70,90,130,95,150].forEach((f,k)=>setTimeout(()=>som(f,.4,.25,"sawtooth"),k*170));if(!master)await txG(q=>({...q,garagem:{...q.garagem,ligada:true}}))}};
}
let ac;const som=(f,d=.07,v=.08,t="square")=>{try{ac=ac||new AudioContext();const o=ac.createOscillator(),a=ac.createGain();o.type=t;o.frequency.value=f;a.gain.setValueAtTime(v,ac.currentTime);a.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(a).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(_){}};

function jogo(i,conserto){
 const g=G(),[nome,peca,tam,,,tipo,req]=PC[i],est=g.est[i],tira=!conserto&&est>0,d=D(i),nv=NIV[i],rem=nome+" (remendo)",ruim=nome+" ruim";let usar=peca;
 if(!master&&!dona())return;
 if(conserto&&!master&&!["Fita adesiva",nome+" ruim"].every(n=>plain[me]?.items.some(x=>x.n==n)))return avisa("Para remendar: a peça ruim e Fita adesiva.");
 if(g.ligada&&!conserto)return avisa("Desligue a moto antes de mexer.");
 if(!conserto&&est==1&&g.modo!="desmontar")return avisa(nome+": examinou, está boa.");
 const falta=!conserto&&req.find(j=>!bom(g.est[j])),presa=PC.findIndex((p,j)=>p[6].includes(i)&&bom(g.est[j]));
 if(!tira&&!conserto&&falta>=0)return avisa("Primeiro instale: "+PC[falta][0]+".");
 if(tira&&g.modo=="desmontar"&&presa>=0)return avisa("Primeiro tire: "+PC[presa][0]+".");
 if(!master&&!plain[me]?.items.some(x=>x.n=="Chave inglesa"))return avisa("Sem Chave inglesa na mochila.");
 const tem=n=>plain[me]?.items.find(x=>x.n==n&&x.q>0);
 if(!tira&&!conserto&&!master&&![peca,ruim,rem].some(tem))return avisa("Falta "+peca+" na mochila.");
 document.querySelector(".gar-aviso")?.remove();
 const o=document.createElement("div");o.className="med-ov";
 o.innerHTML=`<div class="med-box"><div class="med-top"><b>${nome}</b><span></span><button>×</button></div><svg class="gar-palco" viewBox="0 0 300 300"></svg><p class="gar-dica"></p></div>`;
 document.body.appendChild(o);
 const s=o.querySelector("svg"),dica=o.querySelector("p"),hud=o.querySelector("span");
 let erros=0;o.querySelector("button").onclick=()=>o.remove();
 const pt=e=>{const r=s.getBoundingClientRect();return[(e.clientX-r.left)/r.width*300,(e.clientY-r.top)/r.height*300]};
 const erro=t=>{erros++;som(80,.25,.2,"sawtooth");navigator.vibrate?.(150);s.classList.remove("treme");void s.getBoundingClientRect();s.classList.add("treme");hud.textContent=t+" "+erros+"/"+d.e;if(erros>=d.e)fim(false)};
 const peça=(x,y)=>`<svg x="${x-55}" y="${y-55}" width="110" height="110" viewBox="${VB[i]}">${FOTO}</svg>`;
 /* parafusos: girar o dedo em volta. Soltar = contra o relógio; apertar = a favor, e parar no verde */
 function parafusos(prox){
  let n=0,giro=0,a0=null;const N=d.par,P=(N==4?[0,2,1,3]:[0,3,1,4,2,5]).map(k=>{const a=k/N*6.283-2.36;return[150+95*Math.cos(a),150+95*Math.sin(a)]}),lo=1-d.j*1.2,hi=1+d.j*.8;
  const pinta=()=>{const[x,y]=P[n],v=Math.min(1.3,Math.abs(giro)/12);
   s.innerHTML=`<rect x="50" y="50" width="200" height="200" rx="30" class="gar-bloco"/>${peça(150,150)}`+P.map(([a,b],j)=>`<g transform="translate(${a} ${b}) rotate(${j==n?giro*57:0})" class="gar-par ${j<n?"feito":j==n?"vez":""}"><path d="M-18 0L-9-16H9L18 0 9 16H-9Z"/><path d="M-8 0H8"/></g>`).join("")+(tira?"":`<circle cx="${x}" cy="${y}" r="28" class="gar-torque" stroke-dasharray="${v*135} 300" style="stroke:${v>hi?"#e8664f":v>=lo?"#5dff86":"#e0a63e"}"/>`);
   dica.textContent=tira?"Gire o dedo CONTRA o relógio no parafuso marcado.":"Gire A FAVOR do relógio e solte no verde."};
  const passa=()=>{n++;giro=0;a0=null;som(900,.1,.1,"triangle");if(n==N)return prox();pinta()};
  s.onpointerdown=e=>{s.setPointerCapture(e.pointerId);const[x,y]=pt(e),[cx,cy]=P[n];a0=Math.atan2(y-cy,x-cx)};
  s.onpointermove=e=>{if(a0==null)return;const[x,y]=pt(e),[cx,cy]=P[n],a=Math.atan2(y-cy,x-cx),d=Math.atan2(Math.sin(a-a0),Math.cos(a-a0));a0=a;
   const antes=giro;giro=tira?Math.min(0,giro+d):Math.max(0,giro+d);
   if(Math.floor(giro*2)!=Math.floor(antes*2))som(200+Math.abs(giro)*30,.03);
   if(tira&&giro<-12)return passa();
   if(!tira&&giro>15.6){giro=0;a0=null;erro("Espanou a rosca!")}pinta()};
  s.onpointerup=()=>{a0=null;if(!tira&&n<N&&giro>.5){const v=giro/12;if(v>=lo&&v<=hi)passa();else{if(v>hi){giro=0;erro("Apertou demais!")}pinta()}}};
  pinta()}
 /* arrastar a peça para fora ou para o encaixe */
 function arrasta(){
  let p=tira?[150,110]:[60,250],seg=false;const alvo=tira?null:[150,110];
  s.onpointermove=s.onpointerup=null;
  const pinta=()=>{s.innerHTML=`<rect x="90" y="50" width="120" height="120" rx="20" class="gar-bloco"/>${alvo?'<circle cx="150" cy="110" r="38" class="gar-alvo"/>':""}${peça(...p)}`;dica.textContent=tira?"Arraste a peça para fora, para baixo.":"Arraste a peça até o encaixe."};
  s.onpointerdown=e=>{const q=pt(e);seg=Math.hypot(q[0]-p[0],q[1]-p[1])<55;s.setPointerCapture(e.pointerId)};
  s.onpointermove=e=>{if(seg){p=pt(e);pinta()}};
  s.onpointerup=()=>{if(!seg)return;seg=false;if(tira?p[1]>220:Math.hypot(p[0]-150,p[1]-110)<18){som(520,.2,.15,"triangle");fim(true)}else if(!tira)erro("Não encaixou!")};
  pinta()}
 /* fios: ligar cada cor no terminal igual */
 function fios(){
  const C=["#e8664f","#f0c24a","#5db4ff","#5dff86"],D=[...C.keys()].sort(()=>Math.random()-.5),feito=[];let de=null,p;
  const y=j=>55+j*63,pinta=()=>{s.innerHTML=C.map((c,j)=>`<g stroke="${c}" fill="${c}"><circle cx="40" cy="${y(j)}" r="17"/><circle cx="260" cy="${y(D.indexOf(j))}" r="17" fill="#111" stroke-width="7"/>${feito.includes(j)?`<path d="M40 ${y(j)}C150 ${y(j)} 150 ${y(D.indexOf(j))} 260 ${y(D.indexOf(j))}" fill="none" stroke-width="9"/>`:de==j?`<path d="M40 ${y(j)}L${p}" stroke-width="9"/>`:""}</g>`).join("");dica.textContent="Ligue cada fio no terminal da mesma cor."};
  s.onpointerdown=e=>{const q=pt(e);de=[0,1,2,3].find(j=>!feito.includes(j)&&Math.hypot(q[0]-40,q[1]-y(j))<32)??null;p=q;s.setPointerCapture(e.pointerId);pinta()};
  s.onpointermove=e=>{if(de!=null){p=pt(e);pinta()}};
  s.onpointerup=()=>{if(de==null)return;const j=D.findIndex((_,k)=>Math.hypot(p[0]-260,p[1]-y(k))<32),c=de;de=null;if(j>=0){if(D[j]==c){feito.push(c);som(700+feito.length*120,.1,.1,"triangle")}else erro("Curto-circuito!")}pinta();if(feito.length==4)fim(true)};
  pinta()}
 /* um minigame por peça; todos desenham no mesmo palco */
 const limpa=t=>{s.onpointerdown=s.onpointermove=s.onpointerup=null;hud.textContent="";dica.textContent=t};
 const loop=f=>{let a;const q=t=>{if(!o.isConnected||acabou||!vivo())return;const dt=Math.min(50,t-(a||t));a=t;f(t,dt);requestAnimationFrame(q)};let n=fase;const vivo=()=>n==fase;requestAnimationFrame(q)};
 let fase=0;
 const fecha=prox=>{fase++;som(900,.15,.12,"triangle");prox()};
 const txt=(x,y,t,c="#fff")=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="middle" font-size="18" font-weight="700">${t}</text>`;
 const bola=(x,y,r,c,t="")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#000" stroke-width="3"/>${txt(x,y+6,t)}`;
 const barra=(v,a,b)=>`<rect x="30" y="230" width="240" height="24" fill="#111"/><rect x="${30+a*240}" y="230" width="${(b-a)*240}" height="24" fill="#3c9e5a"/><rect x="${27+v*240}" y="224" width="6" height="36" fill="#fff"/>`;
 const perto=(q,x,y,r=30)=>Math.hypot(q[0]-x,q[1]-y)<r;
 /* carburador: segurar e soltar no nível certo */
 function dosar(prox){limpa("Segure para encher e solte no verde. 3 vezes.");let v=0,h=false,n=0;const pinta=()=>s.innerHTML=`<rect x="100" y="40" width="100" height="160" fill="#111" stroke="#b08d57" stroke-width="5"/><rect x="103" y="${197-v*154}" width="94" height="${v*154}" fill="#c9891f"/><path stroke="#5dff86" stroke-width="4" d="M90 ${197-.62*154}h120M90 ${197-.8*154}h120"/>${txt(150,240,n+"/3")}`;
  s.onpointerdown=()=>h=true;s.onpointerup=()=>{h=false;if(v>=.62&&v<=.62+d.j*1.4)n++;else erro(v>.62?"Afogou!":"Pouco!");v=0;if(n==3)fecha(prox)};loop((t,dt)=>{if(h)v=Math.min(1,v+dt/(1700-nv*250));pinta()})}
 /* ignição: acertar a faísca */
 function faisca(prox){limpa("Toque quando o ponto cruzar a vela. 4 vezes.");let n=0,a=0;const alvo=-1.57;
  s.onpointerdown=()=>{if(Math.abs(Math.atan2(Math.sin(a-alvo),Math.cos(a-alvo)))<.55-nv*.1){n++;som(1200,.08)}else erro("Falhou!");if(n==4)fecha(prox)};
  loop((t,dt)=>{a+=dt*(.0018+nv*.0005+n*.0005);s.innerHTML=`<circle cx="150" cy="150" r="95" fill="none" stroke="#777" stroke-width="10"/>${bola(150,55,24,"#a33b2b")}${bola(150+95*Math.cos(a),150+95*Math.sin(a),13,"#ffe27a")}${txt(150,158,n+"/4")}`})}
 /* bateria: repetir a sequência dos polos */
 function memoria(prox){limpa("Decore a ordem e repita.");const P=[[90,90],[210,90],[90,210],[210,210]],C=["#e8664f","#f0c24a","#5db4ff","#5dff86"],q=Array.from({length:3+nv},()=>Math.random()*4|0);let i=0,mostra=true,aceso=-1,t0;
  const pinta=()=>s.innerHTML=P.map(([x,y],k)=>`<g opacity="${aceso==k?1:.3}">${bola(x,y,48,C[k])}</g>`).join("");
  s.onpointerdown=e=>{if(mostra)return;const p=pt(e),k=P.findIndex(([x,y])=>perto(p,x,y,50));if(k<0)return;aceso=k;som(300+k*150,.15);if(k==q[i]){if(++i==q.length)return fecha(prox)}else{erro("Ordem errada!");i=0;mostra=true;t0=0}};
  loop(t=>{t0=t0||t;if(mostra){const d=t-t0-600,k=Math.floor(d/600);aceso=d>0&&d%600<400?q[k]??-1:-1;if(k>=q.length){mostra=false;aceso=-1}}pinta()})}
 /* câmbio: alinhar os dentes marcados */
 function engrenar(prox){limpa("Toque para girar. Deixe as marcas para cima (uma puxa a vizinha).");const v=[0,0,0],gira=k=>{v[k]=(v[k]+1)%4;if(k<2)v[k+1]=(v[k+1]+1)%4};for(let j=0;j<7;j++)gira(j%3==0?0:Math.random()*3|0);if(!v.some(x=>x))gira(1);
  const pinta=()=>s.innerHTML=v.map((a,k)=>`<g transform="translate(${60+k*90} 150) rotate(${a*90})"><circle r="36" fill="#8d979c" stroke="#eef" stroke-width="7" stroke-dasharray="9 7"/><path stroke="#c22" stroke-width="9" d="M0 0v-34"/></g>`).join("");
  s.onpointerdown=e=>{const p=pt(e),k=[0,1,2].find(k=>perto(p,60+k*90,150,44));if(k==null)return;gira(k);som(220,.05);pinta();if(v.every(x=>!x))fecha(prox)};pinta()}
 /* corrente e peça emperrada: esfregar a ferrugem */
 function esfregar(prox,t="Esfregue até sair toda a ferrugem."){limpa(t);const m=Array.from({length:12},(_,i)=>[60+i%4*60+Math.random()*16,90+(i/4|0)*60,1]);let h=false,u;
  const pinta=()=>s.innerHTML=`<path stroke="#99a" stroke-width="22" stroke-dasharray="30 8" d="M20 90h260M20 150h260M20 210h260"/>`+m.map(([x,y,a])=>a>0?`<circle cx="${x}" cy="${y}" r="23" fill="#8a4a1e" opacity="${a}"/>`:"").join("");
  s.onpointerdown=e=>{h=true;u=pt(e);s.setPointerCapture(e.pointerId)};s.onpointerup=()=>h=false;s.onpointermove=e=>{if(!h)return;const p=pt(e),d=Math.hypot(p[0]-u[0],p[1]-u[1]);u=p;m.forEach(f=>{if(f[2]>0&&perto(p,f[0],f[1]))f[2]-=d/110});pinta();if(m.every(f=>f[2]<=0))fecha(prox)};pinta()}
 /* roda traseira: bombear o pneu, que vaza */
 function bombear(prox){limpa("Toque para bombear. Segure a pressão no verde por 3s.");let v=0,ok=0;s.onpointerdown=()=>{v+=.09;som(150,.08);if(v>1){v=.3;ok=0;erro("Estourou!")}};
  loop((t,dt)=>{v=Math.max(0,v-dt*.00022);ok=v>.6&&v<.82?ok+dt:0;s.innerHTML=`<circle cx="150" cy="115" r="${50+v*40}" fill="none" stroke="#222" stroke-width="28"/>${txt(150,122,(ok/1000).toFixed(1)+"s")}${barra(Math.min(1,v),.6,.82)}`;if(ok>1000+nv*800)fecha(prox)})}
 /* roda dianteira: achar o ponto em que para de tremer */
 function alinhar(prox){limpa("Arraste para os lados até parar de tremer e segure.");const c=.15+Math.random()*.7;let v=c>.5?.05:.95,h=false,ok=0;
  s.onpointerdown=e=>{h=true;s.setPointerCapture(e.pointerId);v=pt(e)[0]/300};s.onpointermove=e=>{if(h)v=Math.max(0,Math.min(1,pt(e)[0]/300))};s.onpointerup=()=>h=false;
  loop((t,dt)=>{const f=Math.abs(v-c),x=150+Math.sin(t/40)*f*60;ok=h&&f<.04?ok+dt:0;s.innerHTML=`<circle cx="${x}" cy="115" r="80" fill="none" stroke="#999" stroke-width="12" stroke-dasharray="20 6"/>${bola(x,115,16,ok?"#5dff86":"#777")}<rect x="20" y="245" width="260" height="6" fill="#111"/>${bola(v*300,248,18,"#e8852c")}`;if(ok>1200)fecha(prox)})}
 /* tanque: tapar os vazamentos antes que esvazie */
 function vedar(prox){limpa("Tape 8 vazamentos antes que o tanque esvazie.");let n=0,g=1,x,y;const nova=()=>{x=60+Math.random()*180;y=80+Math.random()*130};nova();
  s.onpointerdown=e=>{if(perto(pt(e),x,y,32)){n++;som(500,.1);nova();if(n==8)fecha(prox)}else{g-=.1;som(90,.2)}};
  loop((t,dt)=>{g-=dt/(14000-nv*1500);if(g<=0){g=1;n=0;erro("Vazou tudo!")}s.innerHTML=`<rect x="30" y="50" width="240" height="190" rx="70" fill="#8c2f1f"/>${bola(x,y,20,"#111")}<path stroke="#e0a63e" stroke-width="5" d="M${x} ${y+20}v${20+t/20%25}"/><rect x="30" y="265" width="${Math.max(0,g)*240}" height="14" fill="#e0a63e"/>${txt(150,35,n+"/8")}`})}
 /* freio: reflexo na manete */
 function reflexo(prox){limpa("Toque só quando acender VERDE. 4 vezes.");let n=0,cor=0,f=900;s.onpointerdown=()=>{if(cor==1){n++;som(700,.1)}else erro(cor?"Era vermelho!":"Cedo demais!");cor=0;f=500+Math.random()*900;if(n==4)fecha(prox)};
  loop((t,dt)=>{f-=dt;if(f<0){if(cor){cor=0;f=400+Math.random()*800}else{cor=Math.random()<.65?1:2;f=cor==1?750:900}}s.innerHTML=bola(150,140,90,["#333","#2fb35a","#c43c2a"][cor],n+"/4")})}
 /* escapamento: apertar as abraçadeiras na ordem */
 function ordem(prox){limpa("Toque nas abraçadeiras em ordem, de 1 a 7.");let n=1;const P=[];while(P.length<7){const q=[40+Math.random()*220,40+Math.random()*220];if(P.every(a=>!perto(q,...a,55)))P.push(q)}
  const pinta=()=>s.innerHTML=P.map(([x,y],i)=>bola(x,y,24,i+1<n?"#3c9e5a":"#666",i+1)).join("");
  s.onpointerdown=e=>{const p=pt(e),i=P.findIndex(a=>perto(p,...a));if(i<n-1)return;if(i==n-1){n++;som(300+n*90,.08)}else{n=1;erro("Fora de ordem!")}pinta();if(n==8)fecha(prox)};pinta()}
 /* bateria e elétrica: negativo sempre primeiro */
 function polos(prox){limpa("Desligue na ordem de oficina: primeiro o negativo, depois o positivo.");let n=0;const pinta=()=>s.innerHTML=(n<1?bola(80,150,45,"#222","−"):"")+(n<2?bola(220,150,45,"#a33b2b","+"):"");
  s.onpointerdown=e=>{const q=pt(e);if(n==0&&perto(q,80,150,45))n=1;else if(n==0&&perto(q,220,150,45))erro("Faísca! Negativo primeiro.");else if(n==1&&perto(q,220,150,45))n=2;else return;som(500,.1);pinta();if(n==2)fecha(prox)};pinta()}
 /* rodas: folgar o eixo alternando os lados */
 function eixo(prox){limpa("Force o eixo alternando os lados, um de cada vez.");let n=0,l=0;const pinta=()=>s.innerHTML=`<circle cx="150" cy="130" r="80" fill="none" stroke="#222" stroke-width="30"/>${bola(50,240,36,l?"#666":"#e8852c","E")}${bola(250,240,36,l?"#e8852c":"#666","D")}${txt(150,138,n+"/10")}`;
  s.onpointerdown=e=>{const q=pt(e),k=perto(q,50,240,40)?0:perto(q,250,240,40)?1:-1;if(k<0)return;if(k!=l)return erro("Entortou o eixo!");l=1-l;n++;som(120+n*20,.1);pinta();if(n==10)fecha(prox)};pinta()}
 /* combustível: drenar antes de soltar */
 function drenar(prox){limpa("Segure a torneira até drenar tudo.");let v=1,h=false;s.onpointerdown=()=>h=true;s.onpointerup=()=>h=false;loop((t,dt)=>{if(h)v-=dt/2500;s.innerHTML=`<rect x="90" y="50" width="120" height="160" fill="#111"/><rect x="90" y="${210-Math.max(0,v)*160}" width="120" height="${Math.max(0,v)*160}" fill="#c9891f"/>${bola(150,250,28,h?"#5dff86":"#e8852c")}`;if(v<=0)fecha(prox)})}
 /* remendo: passar a solda na trinca, sem correr nem queimar */
 function solda(prox){limpa("Siga a trinca com a solda, sem sair dela nem parar muito.");const P=Array.from({length:9},(_,i)=>[30+i*30,150+(i%2?35:-35)*Math.random()]);let n=0,h=false,t0=0;
  const pinta=()=>s.innerHTML=P.map(([x,y],i)=>bola(x,y,i==n?16:9,i<n?"#ffd76a":i==n?"#5dff86":"#333")).join("");
  const toca=e=>{if(!h)return;const q=pt(e);if(n<9&&perto(q,...P[n],20)){n++;t0=performance.now();som(1500,.04);pinta();if(n==9)fecha(prox)}};
  s.onpointerdown=e=>{h=true;t0=performance.now();s.setPointerCapture(e.pointerId);toca(e)};s.onpointermove=e=>{toca(e);if(h&&n&&performance.now()-t0>1600){h=false;n=0;erro("Queimou a peça!");pinta()}};s.onpointerup=()=>h=false;pinta()}
 function cachimbo(prox){limpa("Puxe o cachimbo da vela para cima, devagar. Tranco arrebenta o cabo.");let y=220,u=null;const pinta=()=>s.innerHTML=`<rect x="125" y="240" width="50" height="50" fill="#777"/><path stroke="#c43c2a" stroke-width="10" fill="none" d="M150 ${y}q60-20 130 40"/><rect x="130" y="${y}" width="40" height="55" rx="8" fill="#222"/>`;
  s.onpointerdown=e=>{u=pt(e)[1];s.setPointerCapture(e.pointerId)};s.onpointerup=()=>u=null;s.onpointermove=e=>{if(u==null)return;const q=pt(e)[1],d=u-q;u=q;if(d>9){u=null;y=220;erro("Tranco!")}else y=Math.min(220,y-Math.max(0,d));pinta();if(y<60)fecha(prox)};pinta()}
 function neutro(prox){limpa("Ache o neutro (N) três vezes antes de abrir o câmbio.");const M=["1","N","2","3","4","5"];let k=4,n=0;const pinta=()=>s.innerHTML=`${txt(150,90,n+"/3")}<text x="150" y="180" text-anchor="middle" font-size="80" fill="#5dff86">${n?"?":M[k]}</text>${bola(70,250,35,"#555","▲︎")}${bola(230,250,35,"#555","▼︎")}${bola(150,250,28,"#e8852c","OK")}`;
  s.onpointerdown=e=>{const q=pt(e);if(perto(q,70,250,40))k=Math.min(5,k+1);else if(perto(q,230,250,40))k=Math.max(0,k-1);else if(perto(q,150,250,32)){if(k!=1)erro("Ainda engatado!");else if(++n==3)return fecha(prox);else k=Math.random()<.5?0:3+(Math.random()*3|0)}else return;som(180,.08);pinta()};pinta()}
 function macaco(prox){limpa("Bombeie o macaco: toque quando a alavanca chegar embaixo.");let n=0,a=0,v=0;s.onpointerdown=()=>{if(v>.8){n++;som(100+n*30,.15)}else{n=Math.max(0,n-1);erro("Fora do tempo!")}if(n==6)fecha(prox)};
  loop((t,dt)=>{a+=dt*.004;v=Math.sin(a);s.innerHTML=`<path stroke="#999" stroke-width="12" d="M90 250L250 ${160+v*70}"/><rect x="60" y="250" width="100" height="25" fill="#e0a63e"/><circle cx="170" cy="${110-n*10}" r="40" fill="none" stroke="#222" stroke-width="16"/>${txt(150,30,n+"/6")}`})}
 function presilhas(prox){limpa("Arraste cada presilha da mangueira até a ponta.");const x=[60,60,60];let k=null;const pinta=()=>s.innerHTML=x.map((v,j)=>`<rect x="40" y="${60+j*75}" width="220" height="30" rx="15" fill="#222"/><rect x="${v-12}" y="${50+j*75}" width="24" height="50" fill="${v>235?"#5dff86":"#c9d2d6"}"/>`).join("");
  s.onpointerdown=e=>{const q=pt(e);k=[0,1,2].find(j=>perto(q,x[j],75+j*75,35))??null;s.setPointerCapture(e.pointerId)};s.onpointermove=e=>{if(k==null)return;x[k]=Math.max(60,Math.min(245,pt(e)[0]));pinta()};s.onpointerup=()=>{if(k!=null&&x[k]<=235)x[k]=60;k=null;pinta();if(x.every(v=>v>235))fecha(prox)};pinta()}
 function anel(prox){limpa("Gire o aro do farol duas voltas, sem pressa.");let g=0,a=null;const pinta=()=>s.innerHTML=`<g transform="rotate(${g*57} 150 150)"><circle cx="150" cy="150" r="100" fill="none" stroke="#999" stroke-width="30" stroke-dasharray="40 12"/></g><circle cx="150" cy="150" r="70" fill="#fff1ae"/>${txt(150,157,Math.min(100,g/12.56*100|0)+"%","#000")}`,ang=e=>{const q=pt(e);return Math.atan2(q[1]-150,q[0]-150)};
  s.onpointerdown=e=>{a=ang(e);s.setPointerCapture(e.pointerId)};s.onpointerup=()=>a=null;s.onpointermove=e=>{if(a==null)return;const n=ang(e),d=Math.atan2(Math.sin(n-a),Math.cos(n-a));a=n;if(Math.abs(d)>.45){a=null;g=0;erro("Trincou a lente!")}else g=Math.max(0,g+d);pinta();if(g>12.56)fecha(prox)};pinta()}
 function sangria(prox){limpa("Sangre o freio: aperte a manete (M), depois abra a válvula (V). 5 vezes.");let n=0,f=0;const pinta=()=>s.innerHTML=`${bola(80,200,50,f?"#666":"#e8852c","M")}${bola(220,200,50,f?"#e8852c":"#666","V")}${txt(150,80,n+"/5")}`;
  s.onpointerdown=e=>{const q=pt(e),k=perto(q,80,200,50)?0:perto(q,220,200,50)?1:-1;if(k<0)return;if(k!=f){n=0;erro("Entrou ar!")}else{if(f)n++;f=1-f;som(250,.08)}pinta();if(n==5)fecha(prox)};pinta()}
 function esfriar(prox){limpa("O escape está quente. Abane de um lado ao outro até esfriar.");let q=1,u=null;s.onpointerdown=e=>{u=pt(e)[0];s.setPointerCapture(e.pointerId)};s.onpointerup=()=>u=null;s.onpointermove=e=>{if(u==null)return;const x=pt(e)[0];q-=Math.abs(x-u)/3000;u=x};
  loop((t,dt)=>{q=Math.min(1,q+dt/9000);s.innerHTML=`<path stroke="rgb(${90+q*165},70,60)" stroke-width="40" stroke-linecap="round" fill="none" d="M40 100Q150 260 260 180"/>${txt(150,40,(40+q*260|0)+" graus")}`;if(q<=0)fecha(prox)})}
 /* remendos: um por peça */
 const arr=(down,move)=>{let h=false;s.onpointerdown=e=>{h=true;s.setPointerCapture(e.pointerId);down?.(pt(e))};s.onpointermove=e=>{if(h)move(pt(e))};s.onpointerup=()=>h=false};
 const ret=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${c}"/>`;
 function retifica(prox){limpa("Retifique o cilindro: passe em volta, por dentro do aro, até tudo ficar liso.");const m=Array(16).fill(0),pinta=()=>s.innerHTML=m.map((v,j)=>{const a=j/16*6.283-3.14;return bola(150+90*Math.cos(a),150+90*Math.sin(a),17,v?"#c9d2d6":"#7a4a2a")}).join("");
  arr(null,q=>{const d=Math.hypot(q[0]-150,q[1]-150);if(d<65||d>115)return;m[Math.floor((Math.atan2(q[1]-150,q[0]-150)+3.14)/6.283*16+.5)%16]=1;pinta();if(m.every(v=>v))fecha(prox)});pinta()}
 function agulha(prox){limpa("Desentupa 3 giclês: leve a agulha de baixo até o furo sem encostar nas bordas.");let n=0,q=[150,270];
  arr(null,p=>{q=p});loop(t=>{const x=150+Math.sin(t/700)*70;if(q[1]<90){if(Math.abs(q[0]-x)<14){n++;som(1100,.1)}else erro("Entortou a agulha!");q=[150,270]}s.innerHTML=ret(20,60,260,30,"#b08d57")+ret(x-14,60,28,30,"#000")+`<path stroke="#eee" stroke-width="4" d="M${q}v50"/>`+txt(150,35,n+"/3");if(n==3)fecha(prox)})}
 function folga(prox){limpa("Regule a folga da vela em exatamente 0,7 mm e confirme.");let v=Math.random()<.5?3:12;const pinta=()=>s.innerHTML=ret(120,30,60,70,"#ddd")+ret(146,100,8,40,"#999")+ret(110,140+v*5,80,14,"#999")+txt(150,230,(v/10).toFixed(1).replace(".",",")+" mm")+bola(50,260,30,"#555","−")+bola(250,260,30,"#555","+")+bola(150,265,28,"#e8852c","OK");
  s.onpointerdown=e=>{const q=pt(e);if(perto(q,50,260))v=Math.max(1,v-1);else if(perto(q,250,260))v=Math.min(14,v+1);else if(perto(q,150,265)){if(v==7)return fecha(prox);erro("Faísca fraca!")}else return;som(300+v*30,.05);pinta()};pinta()}
 function carga(prox){limpa("Segure para carregar e solte antes de esquentar demais.");let c=0,q=0,h=false;s.onpointerdown=()=>h=true;s.onpointerup=()=>h=false;
  loop((t,dt)=>{if(h){c+=dt/7000;q+=dt/2500}else q=Math.max(0,q-dt/2000);if(q>=1){q=0;c=0;h=false;erro("Ferveu!")}s.innerHTML=ret(80,60,140,150,"#35442f")+ret(95,200-c*130,110,c*130,"#5dff86")+ret(30,240,240,20,"#111")+ret(30,240,q*240,20,"#e8664f")+txt(150,45,(c*100|0)+"%");if(c>=1)fecha(prox)})}
 function dentes(prox){limpa("Escolha a engrenagem com o mesmo número de dentes da quebrada.");let n=0,k;const roda=(x,y,d)=>`<circle cx="${x}" cy="${y}" r="34" fill="#8d979c"/>`+Array.from({length:d},(_,j)=>`<path transform="rotate(${j*360/d} ${x} ${y})" stroke="#8d979c" stroke-width="7" d="M${x} ${y-32}v-14"/>`).join("");let op;
  const nova=()=>{k=7+(Math.random()*4|0);op=[k-1,k,k+1].sort(()=>Math.random()-.5);s.innerHTML=roda(150,75,k)+op.map((d,j)=>roda(55+j*95,220,d)).join("")+txt(150,290,n+"/3")};
  s.onpointerdown=e=>{const q=pt(e),j=[0,1,2].find(j=>perto(q,55+j*95,220,46));if(j==null)return;if(op[j]==k){n++;som(600,.1)}else{n=0;erro("Não engrena!")}if(n==3)return fecha(prox);nova()};nova()}
 function tensor(prox){limpa("Aperte os dois esticadores por igual, até 8 cada. Diferença máxima: 1.");let v=[0,0];const pinta=()=>s.innerHTML=`<path stroke="#ccc" stroke-width="8" fill="none" stroke-dasharray="10 5" d="M30 90Q150 ${90+(16-v[0]-v[1])*7} 270 90"/>`+v.map((a,j)=>bola(80+j*140,220,45,"#777",a)).join("");
  s.onpointerdown=e=>{const q=pt(e),j=[0,1].find(j=>perto(q,80+j*140,220,48));if(j==null)return;v[j]++;som(200+v[j]*40,.08);if(Math.abs(v[0]-v[1])>1||v[j]>8){v=[0,0];erro("Roda torta!")}pinta();if(v[0]==8&&v[1]==8)fecha(prox)};pinta()}
 function furo(prox){limpa("Passe o dedo no pneu. O chiado fica agudo perto do furo. Solte em cima dele.");const a=Math.random()*6.283,x=150+90*Math.cos(a),y=150+90*Math.sin(a);let q=null,u=0;s.innerHTML=`<circle cx="150" cy="150" r="90" fill="none" stroke="#222" stroke-width="44"/>`;
  arr(p=>q=p,p=>{q=p;const d=Math.hypot(p[0]-x,p[1]-y);if(performance.now()-u>120){u=performance.now();som(1400-d*5,.06);hud.textContent=d<30?"Muito perto":d<80?"Perto":"Longe"}});const solta=s.onpointerup;s.onpointerup=()=>{solta();if(q&&perto(q,x,y,20))fecha(prox);else erro("Não é aí.")}}
 function raios(prox){limpa("Toque nos raios até todos ficarem com tensão 3. Passou, volta a 1.");const v=Array.from({length:6},(_,j)=>j%3==0?3:1+(Math.random()*2|0));const P=v.map((_,j)=>[150+100*Math.cos(j*1.047),150+100*Math.sin(j*1.047)]);
  const pinta=()=>s.innerHTML=P.map(([x,y],j)=>`<path stroke="#ccc" stroke-width="${v[j]*3}" d="M150 150L${x} ${y}"/>`+bola(x,y,24,v[j]==3?"#3c9e5a":"#666",v[j])).join("");
  s.onpointerdown=e=>{const q=pt(e),j=P.findIndex(p=>perto(q,...p));if(j<0)return;v[j]=v[j]%3+1;som(300+v[j]*200,.1);pinta();if(v.every(a=>a==3))fecha(prox)};pinta()}
 function massa(prox){limpa("Misture a massa epóxi em círculos até a cor ficar uma só, antes de secar.");let m=0,t=1,u=null;arr(p=>u=p,p=>{m=Math.min(1,m+Math.hypot(p[0]-u[0],p[1]-u[1])/4000);u=p});
  loop((_,dt)=>{t-=dt/12000;if(t<=0){t=1;m=0;erro("Secou!")}s.innerHTML=`<circle cx="150" cy="140" r="90" fill="#999"/><path opacity="${1-m}" fill="#333" d="M150 50a90 90 0 010 180q-60-45 0-90t0-90"/>`+ret(30,260,t*240,14,"#e0a63e")+txt(150,35,(m*100|0)+"%");if(m>=1)fecha(prox)})}
 function foco(prox){limpa("Arraste o facho até o alvo e segure firme.");let q=[50,250],ok=0,h=false;arr(p=>{h=true;q=p},p=>q=p);const solta=s.onpointerup;s.onpointerup=()=>{solta();h=false};
  loop((t,dt)=>{const x=150+Math.sin(t/900)*60,y=110+Math.cos(t/600)*40;ok=h&&perto(q,x,y)?ok+dt:0;s.innerHTML=`<circle cx="${q[0]}" cy="${q[1]}" r="45" fill="#fff1ae" opacity=".6"/>`+bola(x,y,14,ok?"#5dff86":"#c43c2a")+txt(150,285,(ok/1000).toFixed(1)+" / 2,0s");if(ok>2000)fecha(prox)})}
 function pistoes(prox){limpa("Recue os dois pistões do freio juntos, um pouco de cada vez.");let v=[0,0],k=null;const pinta=()=>s.innerHTML=v.map((a,j)=>ret(55+j*120,40,70,220,"#222")+ret(60+j*120,50+a,60,50,"#c9d2d6")).join("");
  arr(p=>k=p[0]<150?0:1,p=>{v[k]=Math.max(0,Math.min(160,p[1]-75));if(Math.abs(v[0]-v[1])>35){v=[0,0];k=1-k;erro("Travou torto!")}pinta();if(v[0]>150&&v[1]>150)fecha(prox)});pinta()}
 let acabou=false;
 async function fim(ok){
  if(acabou)return;acabou=true;s.onpointerdown=s.onpointermove=s.onpointerup=null;
  if(conserto){dica.textContent=ok?rem+" pronta.":"O remendo não pegou.";if(ok&&!master)modDe(me,d=>{for(const n of[ruim,"Fita adesiva"]){const x=d.items.find(y=>y.n==n);if(x&&--x.q<1)d.items=d.items.filter(y=>y!=x)}put(d,{n:rem,c:"comp",s:tam},1);note(d,"Garagem: remendou "+nome)});return}
  dica.textContent=ok?(tira?(est==1?peca:ruim)+" foi pra mochila.":usar+" instalado."):tira?"A peça quebrou na hora de sair.":"Não deu. Tente de novo.";
  o.querySelector(".med-box").classList.add(ok?"gar-ok":"gar-ruim");
  if(master||(!ok&&!tira))return;
  const novo=tira?0:usar==ruim?3:1;
  const gravou=await txG(q=>{const c=q.garagem&&cheio(q.garagem);if(!c||c.est[i]!=est)return"Essa peça já mudou.";c.est[i]=novo;c.w=[...(c.w||Array(12).fill(0))];c.w[i]=!tira&&usar==rem?50:0;return{...q,garagem:c}});
  if(!gravou)return;
  if(!tira){const it=tem(usar);if(it)modDe(me,d=>{const x=d.items.find(y=>y.id==it.id);if(!x)return;if(--x.q<1)d.items=d.items.filter(y=>y!=x);note(d,"Garagem: instalou "+usar)})}
  else if(ok){const n=est==1?peca:ruim;modDe(me,d=>{put(d,{n,c:"comp",s:tam},1);note(d,"Garagem: tirou "+n)})}
  if(!tira&&G().est.every(bom))avisa("Tudo no lugar. Agora dê a partida.");
 }
 const JOGO=[parafusos,dosar,faisca,memoria,engrenar,esfregar,bombear,alinhar,vedar,p=>fios(),reflexo,ordem][i];
 const monta=()=>{let p=[60,250],seg=false;limpa("Arraste a peça até o encaixe.");const pinta=()=>s.innerHTML=`<circle cx="150" cy="110" r="38" class="gar-alvo"/>${peça(...p)}`;
  s.onpointerdown=e=>{seg=true;s.setPointerCapture(e.pointerId)};s.onpointermove=e=>{if(seg){p=pt(e);pinta()}};s.onpointerup=()=>{seg=false;if(perto(p,150,110,20))JOGO(()=>fim(true))};pinta()};
 const solta=()=>parafusos(arrasta);
 const desmonta=()=>[()=>solta(),()=>drenar(solta),()=>cachimbo(arrasta),()=>polos(arrasta),()=>neutro(solta),()=>esfregar(arrasta,"Limpe o elo de emenda para soltar a corrente."),()=>eixo(solta),()=>macaco(solta),()=>presilhas(arrasta),()=>anel(arrasta),()=>sangria(solta),()=>esfriar(solta)][i]();
 if(conserto)return [retifica,agulha,folga,carga,dentes,tensor,furo,raios,massa,foco,pistoes,solda][i](()=>fim(true));
 if(tira)return est==1?desmonta():esfregar(desmonta,"Peça emperrada: esfregue a ferrugem antes de tirar.");
 const op=[peca,rem,ruim].filter(n=>master||tem(n));
 if(op.length<2){usar=op[0];return monta()}
 s.innerHTML=`<svg x="15" y="15" width="270" height="270" viewBox="${VB[i]}">${FOTO}</svg><text x="150" y="288" text-anchor="middle" fill="#fff" font-size="15" font-weight="700">Encaixe: ${nome.toLowerCase()}</text>`;
 dica.innerHTML="Qual você vai usar?<br>"+op.map(n=>`<button data-n="${n}">${n}</button>`).join(" ");
 dica.querySelectorAll("button").forEach(b=>b.onclick=()=>{usar=b.dataset.n;monta()});
}
document.addEventListener("click",e=>{const b=e.target.closest?.("[data-gar]");if(!b)return;const a=b.dataset.gar,k=b.dataset.i;
 if(a=="peca")return jogo(+k);
 if(a=="rem")return jogo(+k,true);
 if(a=="desliga")return txG(q=>({...q,garagem:{...q.garagem,ligada:false}}));
 if(a=="partida")return partida();
 if(!master)return;
 if(a=="on")return txG(o=>({...o,garagemOn:!o.garagemOn}));
 if(a=="limpar")return txG(o=>({...o,garagem:null}));
 const modo=k,q=[...Array(12).keys()].sort(()=>Math.random()-.5).slice(0,1+(Math.random()*3|0));
 txG(o=>({...o,garagem:{modo,est:[...Array(12).keys()].map(i=>modo=="montar"?0:modo=="consertar"&&q.includes(i)?2:1)}}))});
document.getElementById("icons")?.insertAdjacentHTML("beforeend",'<symbol id="s-gar" viewBox="0 0 24 24"><path d="M5 20a4 4 0 100-.1M19 20a4 4 0 100-.1M5 16l4-6h7l3 6M9 10L7 7H4M15 10l-1-4h3" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>');
/* desempenho e desgaste nas viagens */
const attr=g=>{const t=[100,100,100];g.est.forEach((e,i)=>{if(e==3)t[PEN[i][0]]-=PEN[i][1]});return t.map(v=>Math.max(30,v)/100)};
function estrada(){const g=G();if(!g||SMV.veic(SMV.ativo(grp)||{}).tipo!="moto")return null;const[pot,ctl,conf]=attr(g);return{pot,ctl,conf,parada:!g.est.every(bom)}}
function rodou(km){if(!estrada())return"";const g=G(),[,ctl,conf]=attr(g),est=[...g.est],w=[...(g.w||Array(12).fill(0))],av=[];
 const piora=i=>{est[i]=est[i]==1?3:2;w[i]=0;av.push(PC[i][0]+(est[i]==2?" quebrou":" está gasta"))};
 est.forEach((e,i)=>{if(!bom(e))return;w[i]+=km/VIDA[i]*100*(e==3?2:1);if(w[i]>=100)piora(i)});
 if(Math.random()<(1-conf)*km/150){const q=est.map((e,i)=>e==3?i:-1).filter(i=>i>=0);if(q.length)piora(q[Math.random()*q.length|0])}
 if(Math.random()<(1-ctl)*km/200){av.push("QUEDA na estrada");piora(Math.random()<.5?7:9)}
 txG(q=>({...q,garagem:{...g,est,w,ligada:g.ligada&&est.every(bom)}}));return av.length?" · Moto: "+av.join(", "):""}
return{view,estrada,rodou};
})();
