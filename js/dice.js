/* d20 em 3D: DICE.play(rolagem, nome, aoTerminar) */
var DICE=(()=>{
const T=(1+Math.sqrt(5))/2,V=[[-1,T,0],[1,T,0],[-1,-T,0],[1,-T,0],[0,-1,T],[0,1,T],[0,-1,-T],[0,1,-T],[T,0,-1],[T,0,1],[-T,0,-1],[-T,0,1]].map(v=>v.map(x=>x/Math.hypot(1,T)));
const F="0,11,5 0,5,1 0,1,7 0,7,10 0,10,11 1,5,9 5,11,4 11,10,2 10,7,6 7,1,8 3,9,4 3,4,2 3,2,6 3,6,8 3,8,9 4,9,5 2,4,11 6,2,10 8,6,7 9,8,1".split(" ").map(f=>f.split(",").map(Number));
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const rot=(v,k,t)=>{const c=Math.cos(t),s=Math.sin(t),x=cross(k,v),d=dot(k,v)*(1-c);return v.map((q,i)=>q*c+x[i]*s+k[i]*d)};
const mean=(P,f)=>f.reduce((a,i)=>a.map((q,j)=>q+P[i][j]/f.length),[0,0,0]);
function make(V,F){V=V.map(v=>{const m=Math.max(...V.map(q=>Math.hypot(...q)));return v.map(x=>x/m)});
 const n0=norm(mean(V,F[0])),ax=norm(cross(n0,[0,0,1]));return{V:V.map(v=>rot(v,ax,Math.acos(Math.max(-1,Math.min(1,n0[2]))))),F}}
const ring=(n,z,o)=>[...Array(n)].map((_,i)=>{const a=(i+o)*2*Math.PI/n;return[Math.cos(a),z,Math.sin(a)]});
const bi=n=>make([...ring(n,0,0),[0,1.15,0],[0,-1.15,0]],[...Array(n)].flatMap((_,i)=>[[i,(i+1)%n,n],[(i+1)%n,i,n+1]]));
const dual=()=>{const C=F.map(f=>norm(mean(V,f)));return make(C,V.map((v,i)=>{const u=norm(cross(v,[.3,.5,.8])),w=cross(v,u);
 return F.map((f,k)=>f.includes(i)?k:-1).filter(k=>k>=0).sort((a,b)=>Math.atan2(dot(C[a],w),dot(C[a],u))-Math.atan2(dot(C[b],w),dot(C[b],u)))}))};
const SH={4:make([[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]],[[0,1,2],[0,3,1],[0,2,3],[1,3,2]]),
 6:make([0,1,2,3,4,5,6,7].map(i=>[i&1?1:-1,i&2?1:-1,i&4?1:-1]),[[4,5,7,6],[0,2,3,1],[1,3,7,5],[0,4,6,2],[2,6,7,3],[0,1,5,4]]),
 8:bi(4),10:bi(5),12:dual(),20:make(V,F)};
const shape=n=>SH[n]||(n>20?SH[10]:n>12?SH[20]:n>10?SH[12]:n>8?SH[10]:n>6?SH[8]:n>4?SH[6]:SH[4]);
let ac;
const beep=(f,d,g=.06)=>{try{ac=ac||new AudioContext();const o=ac.createOscillator(),a=ac.createGain();o.type="triangle";o.frequency.value=f;a.gain.setValueAtTime(g,ac.currentTime);a.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(a).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(_){}};
const bounce=t=>{const n=7.5625,d=2.75;if(t<1/d)return n*t*t;if(t<2/d)return n*(t-=1.5/d)*t+.75;if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;return n*(t-=2.625/d)*t+.984375};
function die(g,x,y,r,val,sides,k,axis,color,glow){
 const S=shape(sides),P=S.V.map(v=>rot(v,axis,k));
 g.shadowColor=glow;g.shadowBlur=28;
 S.F.map((f,i)=>{const p=f.map(j=>P[j]),c=mean(P,f);let n=norm(cross([0,1,2].map(a=>p[1][a]-p[0][a]),[0,1,2].map(a=>p[2][a]-p[0][a])));if(dot(n,c)<0)n=n.map(q=>-q);return{p,n,c,i}}).filter(f=>f.n[2]>0).sort((a,b)=>a.c[2]-b.c[2]).forEach(({p,n,c,i})=>{
  g.beginPath();p.forEach((v,j)=>g[j?"lineTo":"moveTo"](x+v[0]*r,y-v[1]*r));g.closePath();
  const l=14+Math.max(0,dot(n,norm([-.4,.6,.7])))*46;g.fillStyle=`hsl(${color},${l}%)`;g.fill();g.shadowBlur=0;g.strokeStyle="#f3d27a";g.lineWidth=2;g.stroke();
  const num=i?((val-1+i*7)%sides)+1:val,size=i?.19:sides==6?.6:.36;
  g.fillStyle="#fff4d0";g.globalAlpha=Math.min(1,n[2]*1.3);g.font=`900 ${Math.round(r*size*n[2])}px "Big Shoulders Stencil Display",Impact,sans-serif`;g.textAlign="center";g.textBaseline="middle";g.fillText(num,x+c[0]*r,y-c[1]*r);g.globalAlpha=1})}
function play(e,name,end){
 document.querySelector(".roll")?.remove();
 const o=document.createElement("div");o.className="roll";o.innerHTML=`<div><p class="who-r"></p><canvas width="640" height="600"></canvas><b></b><strong></strong><p class="how"></p><small>Toque para fechar</small></div>`;
 o.querySelector(".who-r").textContent=name+" · "+e.k;document.body.appendChild(o);
 const g=o.querySelector("canvas").getContext("2d"),sides=e.s||20,dice=e.a||[e.r],test=e.v!=null,used=test?dice.indexOf(e.v):-1,key=test?e.v:dice.length==1&&sides==20?dice[0]:0;
 const still=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion:reduce)").matches,dur=still?1:2400;
 const n=dice.length,cols=n<2?1:n<5?2:n<10?3:4,rows=Math.ceil(n/cols),rad=Math.min(640/cols,480/rows)*.4;
 const axes=dice.map(()=>norm([Math.random()-.5,Math.random()-.5,Math.random()-.5])),sparks=[],waves=[];
 let t0,tick=0,done=false,closed=false,shake=0,air=true,F=1,dir=1,heart=0;
 const tenso=typeof grp!="undefined"&&!!grp.decisivo;if(tenso)o.classList.add("decisivo");
 const burst=(x,y,q,col,f)=>{for(let i=0;i<q;i++){const a=Math.random()*7,s=(1+Math.random()*9)*f;sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-3*f,l:1,col,z:3+Math.random()*6})}};
 const sair=()=>{closed=true;o.remove();end&&end()};
 function frame(now){if(closed||o.isConnected===false)return;t0=t0??now;const raw=Math.min(1,(now-t0)/(dur*(.7+.5*F)*(tenso?2:1))),t=tenso?1-Math.pow(1-raw,1.8):raw,spin=Math.pow(1-t,3)*Math.PI*10*F*F;
  if(tenso&&!done&&now-heart>850-raw*350){heart=now;beep(55,.18,.3);setTimeout(()=>beep(48,.16,.2),150);navigator.vibrate?.(40)}
  g.save();g.clearRect(0,0,640,600);shake*=.86;g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  /* raios de fundo */
  g.translate(320,300);g.rotate(now/2400);g.fillStyle=done&&key==20?"rgba(255,205,90,.16)":done&&key==1?"rgba(255,70,50,.14)":"rgba(224,166,62,.06)";
  for(let i=0;i<12;i++){g.rotate(Math.PI/6);g.beginPath();g.moveTo(0,0);g.lineTo(400,-45);g.lineTo(400,45);g.fill()}
  g.setTransform(1,0,0,1,(Math.random()-.5)*shake,(Math.random()-.5)*shake);
  const b=bounce(t),ground=b>.985;
  dice.forEach((v,i)=>{const cx=(i%cols+.5)*640/cols,cy=60+(Math.floor(i/cols)+.5)*480/rows,y=-rad+(cy+rad)*b,x=cx-Math.pow(1-t,2)*220*F*dir*(i%2?-1:1)+Math.sin(t*Math.PI*3*F)*(1-t)*60*F;
   if(ground&&air&&t<.95){burst(x,cy+rad,14,"#c9b88a",.6);waves.push({x,y:cy+rad*.8,r:10,l:.8})}
   g.fillStyle="rgba(0,0,0,.45)";g.beginPath();g.ellipse(cx,cy+rad,rad*.75*b,rad*.14,0,0,7);g.fill();
   const col=done&&key==20&&(used<0||i==used)?"42,80%":done&&key==1&&(used<0||i==used)?"4,75%":"30,38%",glow=col[0]=="4"&&col[1]==","?"#ff5038":"#e0a63e";
   g.save();if(done&&used>=0&&i!=used){g.globalAlpha=.3}
   if(t<.7&&!still){g.globalAlpha=.18;die(g,x+(1-t)*60,y-(1-t)*70,rad,v,sides,spin+.5,axes[i],col,glow);g.globalAlpha=1}
   die(g,x,y,rad*(done?1+Math.max(0,.18-(now-t0-dur*(.7+.5*F)*(tenso?2:1))/1600):1),v,sides,spin,axes[i],col,glow);g.restore()});
  if(ground&&air&&t<.95){shake=22*(1-t)*F;beep(90,.14,.2)}
  air=!ground;
  if(!done&&now-tick>70+t*240&&t<.95){tick=now;beep(200+Math.random()*260,.04)}
  if(t>=1&&!done){done=true;o.classList.add("done",key==20?"crit":key==1?"fail":"ok");o.querySelector("b").textContent=e.r;
   o.querySelector("strong").textContent=key==20?"Natural 20":key==1?"Natural 1":"";o.querySelector(".how").textContent=e.x;
   shake=key==1?45:key==20?30:10;waves.push({x:320,y:300,r:30,l:1});burst(320,300,key==20?160:key==1?70:35,key==1?"#ff5038":"#ffd76a",key==20?1.4:1);
   navigator.vibrate?.(key==20?[60,40,120]:40);(key==20?[523,659,784,1046,1318]:key==1?[220,160,110,70]:[440,660]).forEach((f,i)=>setTimeout(()=>beep(f,.3,.11),i*110));
   if(tenso&&!master)txG(q=>({...q,decisivo:false}));setTimeout(()=>{if(!closed)sair()},6000)}
  for(const w of waves){if(w.l<=0)continue;w.r+=14;w.l-=.04;g.strokeStyle=`rgba(255,220,140,${Math.max(0,w.l)})`;g.lineWidth=5*Math.max(0,w.l);g.beginPath();g.ellipse(w.x,w.y,w.r,w.r*.4,0,0,7);g.stroke()}
  for(const p of sparks){if(p.l<=0)continue;p.x+=p.vx;p.y+=p.vy;p.vy+=.28;p.l-=.018;g.globalAlpha=Math.max(0,p.l);g.fillStyle=p.col;g.fillRect(p.x,p.y,p.z,p.z)}
  if(done&&key==20&&sparks.length<600&&Math.random()<.35)burst(320+(Math.random()-.5)*220,300,6,"#fff0a0",.8);
  if(done&&key==1){g.globalAlpha=1;g.strokeStyle="#0b0202";g.lineWidth=5;for(let i=0;i<7;i++){g.beginPath();g.moveTo(320,300);for(let j=1;j<5;j++)g.lineTo(320+Math.cos(i*.9+Math.sin(i*7+j*3)*.35)*j*rad*.23,300+Math.sin(i*.9+Math.sin(i*7+j*3)*.35)*j*rad*.23);g.stroke()}}
  g.globalAlpha=1;g.restore();if(!done||sparks.some(p=>p.l>0))requestAnimationFrame(frame)}
 const solta=(f,d)=>{F=f;dir=d;o.classList.remove("mirando");requestAnimationFrame(frame);setTimeout(()=>o.onclick=sair,300)};
 if(still){solta(1,1);return}
 o.classList.add("mirando");const cv=g.canvas;let a=null,fim=false;
 die(g,320,300,rad,sides,sides,.6,axes[0],"30,38%","#e0a63e");
 const auto=setTimeout(()=>{if(!closed&&!fim){fim=true;solta(.8,1)}},9000);
 cv.style.touchAction="none";
 cv.onpointerdown=e=>{if(fim)return;cv.setPointerCapture(e.pointerId);a={x:e.clientX,y:e.clientY}};
 cv.onpointermove=e=>{if(a&&!fim)cv.style.translate=`${e.clientX-a.x}px ${e.clientY-a.y}px`};
 cv.onpointerup=e=>{if(!a||fim)return;const dx=e.clientX-a.x,dy=e.clientY-a.y,h=Math.hypot(dx,dy);cv.style.translate="";if(h<30){a=null;return}fim=true;clearTimeout(auto);const f=Math.max(.5,Math.min(1.8,h/130));navigator.vibrate?.(30*f);solta(f,dx<0?-1:1)}}
return{play}})();
