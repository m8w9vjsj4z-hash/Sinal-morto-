/* Sinal Morto — som ambiente opcional (chuva, vento, estática). Tudo gerado no navegador, sem arquivo de áudio. */
var SMAMB=(()=>{
const MODES=[["off","Som desligado"],["rain","Chuva"],["wind","Vento"],["static","Estática"]];
let ac,src,gain,lfo,k=0,tm=null;
function noise(){const n=ac.sampleRate*3,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return b}
function stop(){try{src&&src.stop();lfo&&lfo.stop()}catch(_){}src=lfo=null;clearInterval(tm)}
function start(mode){
 ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume&&ac.resume();stop();
 gain=ac.createGain();gain.gain.value=0;gain.connect(ac.destination);
 src=ac.createBufferSource();src.buffer=noise();src.loop=true;
 const f=ac.createBiquadFilter();
 if(mode=="rain"){f.type="highpass";f.frequency.value=900;const l=ac.createBiquadFilter();l.type="lowpass";l.frequency.value=7000;src.connect(f).connect(l).connect(gain);gain.gain.value=.11}
 else if(mode=="wind"){f.type="lowpass";f.frequency.value=380;f.Q.value=2;src.connect(f).connect(gain);gain.gain.value=.16;
  lfo=ac.createOscillator();const lg=ac.createGain();lfo.frequency.value=.13;lg.gain.value=.1;lfo.connect(lg).connect(gain.gain);lfo.start()}
 else{f.type="bandpass";f.frequency.value=2400;f.Q.value=.6;src.connect(f).connect(gain);gain.gain.value=.05;
  tm=setInterval(()=>{gain.gain.setTargetAtTime(Math.random()<.3?.12:.03,ac.currentTime,.02)},180)}
 src.start()}
function cycle(){k=(k+1)%MODES.length;MODES[k][0]=="off"?stop():start(MODES[k][0]);return MODES[k]}
return{cycle,get mode(){return MODES[k]}}})();
