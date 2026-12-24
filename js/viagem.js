/* Sinal Morto (v45) — medidas de viagem e combustível em litros (SMV).
   Os valores abaixo são o PADRÃO. O Mestre muda tudo pelo site (aba Mapa → Medidas do mapa). */
var SMV=(()=>{
const DEF={
 largura:332, /* km de uma ponta à outra (leste–oeste) */
 pe:3.8,      /* km/h a pé */
 hPe:8,       /* horas andando por dia */
 carro:22,    /* km/h de carro */
 moto:28,     /* km/h de moto */
 hDir:8,      /* horas dirigindo por dia */
 galao:20     /* litros em 1 galão de combustível */
};
/* tanque (L) e consumo (km por litro) de um veículo novo */
const TIPOS={carro:{l:"Carro",tank:50,kml:10},moto:{l:"Moto",tank:15,kml:35}};

const pos=(v,d)=>{const n=parseFloat(String(v??"").replace(",","."));return n>0&&isFinite(n)?n:d};
function cfg(grp){
 const s=grp?.viagem||{},o={};
 for(const k in DEF)o[k]=pos(s[k],DEF[k]);
 o.hPe=Math.min(24,o.hPe);o.hDir=Math.min(24,o.hDir);
 return o;
}
function veic(v){
 const tipo=TIPOS[v?.tipo]?v.tipo:/moto/i.test(v?.n||"")?"moto":"carro";
 const tank=pos(v?.tank,TIPOS[tipo].tank),kml=pos(v?.kml,TIPOS[tipo].kml);
 const pct=typeof v?.fuel==="number"?Math.max(0,Math.min(100,v.fuel)):100;
 return{tipo,l:TIPOS[tipo].l,tank,kml,pct,litros:pct*tank/100};
}
const ativo=grp=>{const V=grp?.veic||[];return V.find(x=>x.active)||V[0]||null};
const num=n=>(Math.round(n*10)/10).toLocaleString("pt-BR");

/* horas em movimento → texto em dias e quanto o relógio anda (com as noites de descanso) */
function trajeto(horas,porDia){
 const min=Math.max(1,Math.round(horas*60)),dia=Math.round(porDia*60);
 const noites=Math.ceil(min/dia)-1,resto=min-noites*dia;
 const hm=m=>m<60?`${m} min`:`${Math.floor(m/60)}h${m%60?" "+String(m%60).padStart(2,"0")+"m":""}`;
 let txt=hm(min);
 if(min>dia){
  let d=Math.floor(min/dia),h=Math.round((min-d*dia)/60);
  if(h*60>=dia){d++;h=0}
  txt=`${d} ${d==1?"dia":"dias"}${h?" e "+h+"h":""}`;
 }
 return{txt,noites,acordado:Math.round(resto/60),relogio:noites*24+Math.round(resto/60)};
}
return{DEF,TIPOS,cfg,veic,ativo,trajeto,num,pos};
})();
