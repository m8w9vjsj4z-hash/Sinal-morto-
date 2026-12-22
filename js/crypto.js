/* Sinal Morto — criptografia das fichas.
   Jogador: código de 4 dígitos numéricos. Mestre: 6 dígitos numéricos.
   AES-GCM, chave via PBKDF2-SHA256 (150k iterações), sal por jogador. */
var SMC=(()=>{
const enc=new TextEncoder(),dec=new TextDecoder(),ITER=150000;
const b64=u=>{let s="";for(const x of u)s+=String.fromCharCode(x);return btoa(s)};
const ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const hex=u=>[...u].map(b=>b.toString(16).padStart(2,"0")).join("");
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const code=(len=4)=>{const a=new Uint8Array(len);crypto.getRandomValues(a);
 return [...a].map(x=>x%10).join("")};
const salt=()=>b64(rnd(16));
async function derive(id,c,s){
 const km=await crypto.subtle.importKey("raw",enc.encode("ap:"+id+":"+String(c).trim()),"PBKDF2",false,["deriveBits"]);
 const bits=new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:ub64(s),iterations:ITER},km,512));
 const key=await crypto.subtle.importKey("raw",bits.slice(0,32),"AES-GCM",false,["encrypt","decrypt"]);
 return{key,hash:hex(bits.slice(32))}}
async function seal(key,obj){
 const iv=rnd(12);
 const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,enc.encode(JSON.stringify(obj)));
 return{iv:b64(iv),ct:b64(new Uint8Array(ct))}}
async function open(key,d){
 const p=await crypto.subtle.decrypt({name:"AES-GCM",iv:ub64(d.iv)},key,ub64(d.ct));
 return JSON.parse(dec.decode(p))}
const api={code,salt,derive,seal,open};
if(typeof module!=="undefined")module.exports=api;
return api})();