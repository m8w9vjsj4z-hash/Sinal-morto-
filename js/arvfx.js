/* Sinal Morto: espetáculo da árvore (névoa WebGL, raios, brasas, fumaça e clarão) */
(()=>{
const FS=`precision mediump float;uniform vec2 r;uniform float t,k;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5)}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y)}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
void main(){vec2 u=(gl_FragCoord.xy-.5*r)/min(r.x,r.y);float d=length(u),a=atan(u.y,u.x)+.35*sin(d*5.-t*.4)/(1.+d*3.);
vec2 p=vec2(cos(a),sin(a))*d;float f=fb(p*3.+vec2(fb(p*2.+t*.07),t*.05));
float veia=pow(1.-abs(2.*fb(p*5.-t*.06)-1.),9.);
vec3 c=vec3(.067,.063,.047)+vec3(.42,.09,.05)*f*f*(1.3-d)+vec3(.65,.19,.11)*veia*.45*(1.-d*.6)+vec3(.2,.11,.02)*exp(-d*4.);
c+=k*vec3(.9,.45,.2)*exp(-d*1.5);c*=1.-.55*smoothstep(.35,1.2,d);c+=(h(gl_FragCoord.xy+t)-.5)*.05;gl_FragColor=vec4(c,1);}`;
let A=null,AC=null;
/* pancada grave e estalo, sintetizados; o áudio é liberado no primeiro toque */
document.addEventListener("pointerdown",()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(_){}},true);
function thunder(){if(!AC)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();
 o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(28,t+.9);g.gain.setValueAtTime(.6,t);g.gain.exponentialRampToValueAtTime(.001,t+1.1);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+1.2);
 const n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),d=b.getChannelData(0),f=AC.createBiquadFilter(),v=AC.createGain();
 for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);n.buffer=b;f.type="lowpass";f.frequency.value=1800;v.gain.value=.45;n.connect(f).connect(v).connect(AC.destination);n.start(t)}
function start(root){
 const calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
 const bg=document.createElement("canvas"),fx=document.createElement("canvas");bg.className="av-bg";fx.className="av-fx";
 root.prepend(bg);root.appendChild(fx);
 const gl=bg.getContext("webgl"),c=fx.getContext("2d");let U=null;
 if(gl){const p=gl.createProgram();
  for(const[ty,src]of[[gl.VERTEX_SHADER,"attribute vec2 v;void main(){gl_Position=vec4(v,0,1);}"],[gl.FRAGMENT_SHADER,FS]]){const s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(p,s)}
  gl.linkProgram(p);
  if(gl.getProgramParameter(p,gl.LINK_STATUS)){gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
   U={r:gl.getUniformLocation(p,"r"),t:gl.getUniformLocation(p,"t"),k:gl.getUniformLocation(p,"k")}}}
 let odd=false;const embers=[],smoke=[],sparks=[];let flash=0,shake=0,last=0,prev=null;
 const ids=()=>[...root.querySelectorAll(".nd.on")].map(n=>n.dataset.n);
 const boom=id=>{const n=root.querySelector(`[data-n="${id}"]`);if(!n)return;const b=n.getBoundingClientRect(),R=root.getBoundingClientRect(),x=b.x+b.width/2-R.x,y=b.y+b.height/2-R.y;
  thunder();flash=1;shake=calm?0:14;
  for(let i=0;i<90;i++){const a=Math.random()*6.28,v=2+Math.random()*9;sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1})}
  for(let i=0;i<18;i++)smoke.push({x:x+Math.random()*60-30,y,r:14,vx:Math.random()-.5,vy:-.4-Math.random(),l:1});
  try{navigator.vibrate?.(60)}catch(_){}};
 const loop=now=>{
  if(!root.isConnected){gl?.getExtension("WEBGL_lose_context")?.loseContext();A=null;return}
  requestAnimationFrame(loop);
  if(now-last<33||document.hidden)return;last=now;
  if(root.classList.contains("lst")){c.clearRect(0,0,fx.width,fx.height);return}
  const R=root.getBoundingClientRect(),W=R.width|0,H=R.height|0,dp=Math.min(1.5,devicePixelRatio||1);
  if(fx.width!=W*dp|0){fx.width=W*dp;fx.height=H*dp;bg.width=W*.4;bg.height=H*.4}
  const cur=ids();if(prev)cur.filter(i=>!prev.includes(i)).forEach(boom);prev=cur;
  if(U&&(odd=!odd)){gl.viewport(0,0,bg.width,bg.height);gl.uniform2f(U.r,bg.width,bg.height);gl.uniform1f(U.t,calm?0:now/1000%600);gl.uniform1f(U.k,flash);gl.drawArrays(gl.TRIANGLES,0,3)}
  c.setTransform(dp,0,0,dp,0,0);c.clearRect(0,0,W,H);c.globalCompositeOperation="lighter";
  const svg=root.querySelector(".av-s"),m=root.querySelector(".av-w").getScreenCTM(),S=svg.getBoundingClientRect();
  if(m&&!calm){c.save();c.beginPath();c.rect(0,S.y-R.y,W,S.height);c.clip();
   root.querySelectorAll("g.on>.co").forEach(el=>{if(Math.random()<.45)return;
    const p=el.getAttribute("d").match(/-?\d+(\.\d+)?/g).map(Number);c.beginPath();
    for(let i=0;i<p.length;i+=2){const j=i&&i<p.length-2?16:0,x=p[i]+(Math.random()-.5)*j,y=p[i+1]+(Math.random()-.5)*j,sx=m.a*x+m.e-R.x,sy=m.d*y+m.f-R.y;i?c.lineTo(sx,sy):c.moveTo(sx,sy)}
    c.strokeStyle="#e8664f55";c.lineWidth=5;c.stroke();c.strokeStyle="#ffe9c4cc";c.lineWidth=1.2;c.stroke()});
   c.restore()}
  if(!calm&&embers.length<70)embers.push({x:Math.random()*W,y:H+5,v:.6+Math.random()*1.8,s:1+Math.random()*2.2,l:1});
  for(let i=embers.length;i--;){const e=embers[i];e.y-=e.v;e.x+=Math.sin(e.y/30)*.6;e.l-=.004;
   if(e.l<=0||e.y<0){embers.splice(i,1);continue}
   c.fillStyle=`rgba(232,${120+e.s*30|0},60,${e.l})`;c.fillRect(e.x,e.y,e.s,e.s)}
  for(let i=sparks.length;i--;){const s=sparks[i];s.x+=s.vx;s.y+=s.vy;s.vy+=.25;s.l-=.03;
   if(s.l<=0){sparks.splice(i,1);continue}
   c.strokeStyle=`rgba(255,200,110,${s.l})`;c.lineWidth=2;c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-s.vx*2,s.y-s.vy*2);c.stroke()}
  c.globalCompositeOperation="source-over";
  c.clearRect(0,S.bottom-R.y,W,H);
  for(let i=smoke.length;i--;){const s=smoke[i];s.x+=s.vx;s.y+=s.vy;s.r+=1.1;s.l-=.016;
   if(s.l<=0){smoke.splice(i,1);continue}
   c.fillStyle=`rgba(150,140,120,${s.l*.14})`;c.beginPath();c.arc(s.x,s.y,s.r,0,6.28);c.fill()}
  if(flash>0){c.fillStyle=`rgba(255,222,170,${flash*flash*.65})`;c.fillRect(0,0,W,H);flash=Math.max(0,flash-.07)}
  svg.style.transform=shake>.5?`translate(${(Math.random()-.5)*shake}px,${(Math.random()-.5)*shake}px)`:"";shake*=.82;
 };
 requestAnimationFrame(loop);
}
new MutationObserver(()=>{const r=document.getElementById("arv");if(r&&A!==r&&!r.classList.contains("pl")){A=r;start(r)}}).observe(document.body,{childList:true});
})();
