/* Sinal Morto — biblioteca de ícones de linha (caderno de campo).
   SMICON.of(nome, categoria) devolve o id do ícone do item. Para trocar o ícone de um item,
   mexa na tabela NOME mais abaixo (nome sem acento, minúsculo → id do ícone). */
var SMICON=(()=>{
const S={};
/* ---------- base: comida e vazios ---------- */
S.lata=`<path d="M14 12h20v26c0 2-4.5 3-10 3s-10-1-10-3z"/><ellipse cx="24" cy="12" rx="10" ry="3"/><path d="M14 20h20M14 31h20"/>`;
S.feijao=`<path d="M14 12h20v26c0 2-4.5 3-10 3s-10-1-10-3z"/><ellipse cx="24" cy="12" rx="10" ry="3"/><path d="M14 19h20M14 33h20"/><path d="M19 28c0-4 4-4 4-1s4 2 5-1"/><ellipse cx="22" cy="26" rx="3" ry="2"/><ellipse cx="28" cy="29" rx="3" ry="2"/>`;
S.sardinha=`<rect x="6" y="15" width="36" height="20" rx="4"/><path d="M12 25c5-5 11-5 18 0-7 5-13 5-18 0zM30 25l6-4v8z"/><circle cx="17" cy="24" r="1"/><path d="M40 11v4"/>`;
S.atum=`<ellipse cx="24" cy="17" rx="16" ry="5"/><path d="M8 17v13c0 3 7 5 16 5s16-2 16-5V17"/><path d="M15 17c4-3 10-3 15 0-5 3-11 3-15 0zM30 17l4-3v6z"/>`;
S.garrafa=`<path d="M20 5h8v6l4 5v24c0 1.7-1 3-2.5 3h-11C17 43 16 41.700 16 40V16l4-5zM20 11h8M16 22h16"/>`;
S.agua=`<path d="M20 5h8v6l4 5v24c0 1.7-1 3-2.5 3h-11C17 43 16 41.700 16 40V16l4-5zM20 11h8"/><path d="M16 28c3-2.500 5 2.500 8 0s5-2.500 8 0M16 34c3-2.500 5 2.500 8 0s5-2.500 8 0"/>`;
S.galao=`<path d="M12 16h24v24c0 1.700-1.300 3-3 3H15c-1.700 0-3-1.300-3-3zM17 16l2-5h10l2 5M20 11V7h8v4M12 28h24M36 21h5v12h-5"/>`;
S.leite=`<path d="M12 14h24v26c0 2-5.500 3-12 3S12 42 12 40z"/><ellipse cx="24" cy="14" rx="12" ry="3"/><path d="M24 22c4 4 5 6 5 8.500a5 5 0 0 1-10 0c0-2.500 1-4.500 5-8.500z"/><path d="M33 6l-4 7M29 6h6"/>`;
S.carne=`<path d="M14 12h20v26c0 2-4.500 3-10 3s-10-1-10-3z"/><ellipse cx="24" cy="12" rx="10" ry="3"/><path d="M14 19h20M14 33h20"/><path d="M19 26h10M18 23.500a2 2 0 1 0 0 3M30 23.500a2 2 0 1 1 0 3"/>`;
S.biscoito=`<circle cx="24" cy="24" r="16"/><circle cx="17" cy="19" r="1.500"/><circle cx="28" cy="16" r="1.500"/><circle cx="31" cy="27" r="1.500"/><circle cx="20" cy="30" r="1.500"/><circle cx="25" cy="23" r="1.500"/><path d="M13 27h.1M26 35h.1"/>`;
S.milho=`<path d="M24 5c6 4 8 14 6 24-1 5-3 9-6 13-3-4-5-8-6-13-2-10 0-20 6-24zM24 5v37M18 15h12M17 23h14M18 31h12"/><path d="M19 42c-8-2-12-9-12-17 6 3 10 7 12 12M29 42c8-2 12-9 12-17-6 3-10 7-12 12"/>`;
S.pessego=`<path d="M24 14c-8-3-16 3-14 13 1 8 7 15 14 15s13-7 14-15c2-10-6-16-14-13z"/><path d="M24 14c0-5 2-8 7-9M24 14c-4-3-9-2-11 1M24 17v15"/>`;
S.refri=`<path d="M15 11h18l1 4v22l-1 4H15l-1-4V15z"/><path d="M14 15h20M14 37h20M20 6l8 3M22 11V8"/><path d="M18 22c4-3 8 3 12 0M18 28c4-3 8 3 12 0"/>`;
S.chocolate=`<rect x="8" y="12" width="32" height="24" rx="3"/><path d="M8 24h32M20 12v24M32 12v24"/>`;
S.barra=`<rect x="10" y="16" width="28" height="16" rx="2"/><path d="M4 15l6 3v12l-6 3zM44 15l-6 3v12l6 3zM16 24h16"/>`;
S.cafe=`<path d="M8 20h26v12a10 10 0 0 1-10 10h-6A10 10 0 0 1 8 32zM34 24h4a5 5 0 0 1 0 10h-4"/><path d="M16 7c-2 3 2 4 0 8M24 7c-2 3 2 4 0 8"/>`;
S.embalagem=`<path d="M10 14l5-3 5 3 5-3 5 3 5-3 3 4-3 8 3 8-3 4-5-3-5 3-5-3-5 3-5-3-3-4 3-8-3-8z"/><path d="M18 22h14M18 28h10"/>`;
S.frasco=`<path d="M19 6h10v6l4 6v22a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V18l4-6zM19 12h10"/>`;
S.antisseptico=`<path d="M19 6h10v6l4 6v22a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V18l4-6zM19 12h10"/><path d="M24 24v11M18.500 29.500h11"/>`;
S.seringa=`<path d="M34 5l9 9M38 9L19 28l-7 3 3-7 19-19M10 36l-6 6M22 20l-4-4M27 15l-4-4M16 28l-4-4"/>`;
S.kit=`<rect x="7" y="15" width="34" height="24" rx="3"/><path d="M24 21v12M18 27h12M17 15v-5h14v5"/>`;
S.bandagem=`<circle cx="22" cy="24" r="14"/><circle cx="22" cy="24" r="6"/><path d="M36 28c4 0 8 2 8 6h-10M30 14l-8 4M32 20l-10 4"/>`;
S.remedio=`<rect x="14" y="14" width="20" height="28" rx="3"/><rect x="12" y="7" width="24" height="7" rx="2"/><path d="M24 23v10M19 28h10"/>`;
S.comprimido=`<rect x="7" y="10" width="34" height="28" rx="3"/><circle cx="17" cy="20" r="4"/><circle cx="31" cy="20" r="4"/><circle cx="17" cy="31" r="4"/><circle cx="31" cy="31" r="4"/>`;
/* ---------- armas de fogo ---------- */
const PIS=`<path d="M5 13h34v9H5z"/><path d="M13 22l-3 15h8l2-11"/><path d="M20 22v4h8l1-4"/><path d="M8 13v-2.500h4V13M39 15h3v5h-3"/>`;
S.pistola=PIS;
S.pistolac=`<g transform="translate(4 6) scale(.82)">${PIS}</g>`;
S.pistola45=PIS+`<path d="M27 15v4M30 15v4M33 15v4"/>`;
S.pistolasil=`<path d="M4 12h26v9H4z"/><path d="M11 21l-3 15h8l2-11"/><path d="M18 21v4h8l1-4"/><rect x="30" y="13" width="15" height="7" rx="1.500"/><path d="M34 13v7M38 13v7"/>`;
S.revolver=`<circle cx="22" cy="19" r="7"/><circle cx="22" cy="19" r="2"/><path d="M29 15h14v7H29M14 13l-4-3M15 25l-6 12h8l5-10M19 26c1 5 7 5 9 0"/>`;
S.magnum=`<circle cx="20" cy="19" r="7"/><circle cx="20" cy="19" r="2"/><path d="M27 14h18v8H27zM27 17h18M12 13l-4-3M13 25l-6 12h8l5-10M17 26c1 5 7 5 9 0"/>`;
S.deagle=`<path d="M4 11h36v12H4z"/><path d="M11 23l-4 15h10l3-12"/><path d="M21 23v4h9l1-4"/><path d="M40 14h5v6h-5M8 11V8h5v3M18 14h14M18 19h14"/>`;
S.smg=`<path d="M7 14h29v8H7zM36 16h9M3 14v8M3 18h4"/><path d="M22 22v14h5V22M12 22l-2 11h6l1-11M16 14v-3h8v3"/>`;
S.escopeta=`<path d="M18 16h27v4H18zM18 22h24"/><path d="M27 20v7h9v-7"/><path d="M18 16l-8 5-6 10 4 3 9-6 5-4"/>`;
S.canoserrado=`<path d="M12 17h24v4H12zM12 23h20"/><path d="M20 21v6h8v-6"/><path d="M12 17l-6 5-3 11 5 2 6-6 4-6"/>`;
S.carabina=`<path d="M14 17h31v5H14z"/><path d="M14 17l-9 5 3 10 9-3 2-7M26 22v8h5v-8M20 14h8v3M36 22v3h5v-3"/>`;
S.rifle=`<path d="M3 31l11-9h32v4H19l-6 7H6z"/><path d="M22 22v-4h14v4M18 18h4M36 18h4M26 26l2 4"/>`;
const AR=`<path d="M4 18h30v7H4zM34 20h12M8 18l-4 3v6l5 2M10 25l-1 9h6l1-9M18 25c0 6 3 10 6 12h5c-3-3-5-7-5-12M13 15h7v3"/>`;
S.fuzil=AR;
S.fuzilc=AR+`<path d="M22 13h12v5M25 10h6"/>`;
S.mg=`<path d="M4 15h32v7H4zM36 17h9M8 12h10M20 11h10v4M12 22l-2 10h6l2-10"/><path d="M24 22l-5 14M27 22l5 14"/><rect x="16" y="25" width="10" height="7" rx="1"/>`;
S.sniper=`<path d="M3 26h43v4H3zM7 26l-3 8 7 2 4-6M14 17h20v5H14zM12 19h2M34 19h2M26 30l-4 8M29 30l4 8"/>`;
/* ---------- armas brancas ---------- */
S.faca=`<g transform="rotate(38 24 24)"><path d="M24 3c3 5 4 12 3 20h-7c-1-8 0-15 4-20z"/><path d="M15 25h18M21 25v14h6V25M21 39h6v3h-6z"/></g>`;
S.facao=`<g transform="rotate(38 24 24)"><path d="M24 2c7 5 10 14 9 23H17C16 16 17 7 24 2z"/><path d="M14 27h20M21 27v13h6V27M21 40h6v3h-6z"/></g>`;
S.machado=`<path d="M9 41L33 12"/><path d="M27 14c-3-7 4-11 13-8 2 7 0 13-7 15z"/><path d="M30 9l-3 4"/>`;
S.pedecabra=`<path d="M39 5c-5-3-10 1-8 6L11 36c-2 2-1 5 2 5 1 0 2-1 3-2l21-24c5 0 7-5 2-10z"/><path d="M33 13l-6 3"/>`;
S.taco=`<path d="M7 41l3-2 25-24c4-4 3-9-1-10s-8 2-7 6L7 37z"/><path d="M27 12l-4-2M31 19l5-1M21 20l-5-1M18 28l-5 3M25 25l-3 5"/>`;
S.marreta=`<path d="M21 8l19 6-3 10-19-6z"/><path d="M25 23L9 41"/>`;
S.katana=`<g transform="rotate(40 24 24)"><path d="M24 1l3 4v22h-6V5z"/><ellipse cx="24" cy="30" rx="6" ry="2.500"/><path d="M22 32v11h4V32M22 36h4M22 40h4"/></g>`;
/* ---------- armas únicas ---------- */
S.martelo=`<rect x="8" y="8" width="26" height="13" rx="2"/><path d="M21 21v21M16 42h10"/><path d="M38 11c3 3 3 7 0 10M42 8c5 5 5 13 0 18" stroke-dasharray="2 3"/>`;
S.juizo=`<path d="M24 6v32M10 14h28M10 14l-5 12h10zM38 14l-5 12h10zM17 38h14M5 26c0 3.500 10 3.500 10 0M33 26c0 3.500 10 3.500 10 0"/><circle cx="24" cy="10" r="2"/>`;
S.omega=`<path d="M24 3l5 8v22H19V11z"/><path d="M13 33h22M24 33v9M20 42h8"/><path d="M20 24c0-6 8-6 8 0 0 2-1 3-2 4h2M22 28h-2"/>`;
S.lynx=`<path d="M10 5c5 12 5 26 0 38M21 5c5 12 5 26 0 38M32 5c5 12 5 26 0 38"/><circle cx="40" cy="12" r="2"/>`;
S.viborA=`<path d="M33 8c-9-4-19 2-15 9s15 4 15 14c0 6-8 9-15 5"/><path d="M18 36l-7 1 3 5zM32 8l5-2-1 5"/><circle cx="35" cy="9" r="1"/>`;
S.requiem=`<g transform="translate(0 6)">${PIS}</g>`+`<path d="M24 3v10M20 7h8"/>`;
S.ceifadora=`<path d="M11 43L32 8"/><path d="M31 9C23 3 12 5 5 14c9-3 16-2 22 4"/><path d="M26 16l-2 3"/>`;
S.aurora=AR+`<path d="M38 11a5 5 0 0 1 8 0M42 4v2M35 6l1.500 1.500M48 6"/>`;
S.atlas=`<path d="M3 32h40v4H3zM7 32l-3 8 7 2 4-6M14 24h18v5H14zM25 36l-3 7M28 36l3 7"/><circle cx="38" cy="12" r="7"/><path d="M31 12h14M38 5c-4 4-4 10 0 14"/>`;
S.cerbero=`<path d="M4 10h30v6H4zM4 20h34v6H4zM4 30h30v6H4z"/><path d="M34 10l7 3-7 3M38 20l6 3-6 3M34 30l7 3-7 3"/><path d="M10 40v3M20 40v3M30 40v3"/>`;
S.morpheus=`<g transform="translate(0 7)">${S.deagle}</g><path d="M40 4a6 6 0 1 0 5 9 5 5 0 0 1-5-9z"/>`;
/* ---------- munição ---------- */
S.bala=`<path d="M17 23c0-5 3-9 7-11 4 2 7 6 7 11M17 23h14v17H17zM17 35h14"/>`;
S.balar=`<path d="M20 41V17c0-4 2-8 4-11 2 3 4 7 4 11v24zM20 33h8M20 28h8"/>`;
S.cartucho=`<path d="M15 42V19h18v23zM15 19v-8c0-2.500 2-5 5-5h8c3 0 5 2.500 5 5v8M15 35h18"/>`;
S.balag=`<path d="M14 42V20c0-6 4-12 10-15 6 3 10 9 10 15v22zM14 34h20M14 28h20"/>`;
S.bala22=`<path d="M20 25c0-4 2-7 4-8 2 1 4 4 4 8M20 25h8v15h-8zM20 35h8"/>`;
S.balaf=`<path d="M17 25c0-5 3-9 7-11 4 2 7 6 7 11M17 25h14v16H17zM17 36h14"/><path d="M24 3c3 3 4 5 2 8 3-1 4 1 3 3M24 3c-3 3-4 5-2 8"/>`;
S.balap=`<path d="M24 4l6 14v22H18V18zM18 32h12M18 26h12"/><path d="M24 4v14"/>`;
S.balae=`<path d="M14 42V24c0-6 4-11 10-14 6 3 10 8 10 14v18zM14 35h20"/><path d="M24 3v4M17 6l2 3M31 6l-2 3M9 12l3 2M39 12l-3 2"/>`;
S.balas=`<path d="M17 23c0-5 3-9 7-11 4 2 7 6 7 11M17 23h14v17H17zM17 35h14"/><path d="M36 14l8 8M44 14l-8 8" stroke-dasharray="2 2"/>`;
S.balat=`<path d="M20 41V17c0-4 2-8 4-11 2 3 4 7 4 11v24zM20 33h8"/><path d="M24 44l-3 3M24 44v4M24 44l3 3"/>`;
S.slug=`<path d="M15 42V19h18v23zM15 19v-8c0-2.500 2-5 5-5h8c3 0 5 2.500 5 5v8M15 35h18"/><circle cx="24" cy="27" r="3"/>`;
S.bmg=`<path d="M13 42V19c0-7 5-13 11-16 6 3 11 9 11 16v23zM13 33h22M13 27h22M13 38h22"/>`;
/* ---------- componentes ---------- */
S.placa=`<rect x="6" y="6" width="36" height="36" rx="3"/><rect x="12" y="12" width="11" height="11"/><path d="M29 12h8M29 17h8M12 30h7M12 35h15M31 29v8h6v-8z"/>`;
S.circuito=`<circle cx="10" cy="12" r="3"/><circle cx="38" cy="36" r="3"/><circle cx="38" cy="12" r="3"/><path d="M13 12h12l6 8v10l4 6M10 15v21h14M38 15v8"/>`;
S.chip=`<rect x="12" y="12" width="24" height="24" rx="2"/><rect x="19" y="19" width="10" height="10"/><path d="M18 12V6M24 12V6M30 12V6M18 36v6M24 36v6M30 36v6M12 18H6M12 24H6M12 30H6M36 18h6M36 24h6M36 30h6"/>`;
S.sensor=`<circle cx="24" cy="28" r="4"/><path d="M15 28a9 9 0 0 1 18 0M9 28a15 15 0 0 1 30 0M24 32v10M17 42h14"/>`;
S.capacitor=`<rect x="13" y="6" width="22" height="28" rx="3"/><path d="M13 14h22M20 34v9M28 34v9M20 24h6M23 21v6"/>`;
S.bobina=`<ellipse cx="12" cy="24" rx="4" ry="11"/><ellipse cx="20" cy="24" rx="4" ry="11"/><ellipse cx="28" cy="24" rx="4" ry="11"/><ellipse cx="36" cy="24" rx="4" ry="11"/><path d="M3 24h5M40 24h5"/>`;
S.bateria=`<rect x="6" y="13" width="31" height="22" rx="3"/><path d="M37 20h5v8h-5M13 19v10M20 19v10M27 19v10"/>`;
S.nucleo=`<path d="M24 4l17 10v20L24 44 7 34V14z"/><circle cx="24" cy="24" r="7"/><path d="M24 11v6M24 31v6M13 18l5 3M35 27l-5 3"/>`;
S.engrenagem=`<circle cx="24" cy="24" r="6"/><circle cx="24" cy="24" r="13"/><path d="M24 5v6M24 37v6M5 24h6M37 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/>`;
S.rolamento=`<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="7"/><circle cx="24" cy="12.500" r="2.200"/><circle cx="34" cy="18" r="2.200"/><circle cx="34" cy="30" r="2.200"/><circle cx="24" cy="35.500" r="2.200"/><circle cx="14" cy="30" r="2.200"/><circle cx="14" cy="18" r="2.200"/>`;
S.pistao=`<rect x="14" y="5" width="20" height="18" rx="2"/><path d="M24 23v13M14 11h20M14 16h20"/><circle cx="24" cy="40" r="4"/>`;
S.servo=`<rect x="6" y="14" width="26" height="20" rx="3"/><circle cx="19" cy="24" r="4"/><path d="M32 24h8M40 19v10M12 14v-5h8v5M12 34v5h8v-5"/>`;
S.valvula=`<path d="M4 36h14M30 36h14M18 29h12v14H18z"/><path d="M18 29l12 14M30 29L18 43"/><path d="M24 29V13M14 13h20"/>`;
S.cilindro=`<rect x="5" y="17" width="26" height="14" rx="2"/><path d="M31 24h13M44 19v10M5 24H2M12 17v-5M12 31v5M24 17v-5M24 31v5"/>`;
S.lente=`<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="9"/><path d="M18 19a8 8 0 0 1 7-3M40 40l5 5"/>`;
S.carretel=`<ellipse cx="24" cy="10" rx="15" ry="4"/><ellipse cx="24" cy="38" rx="15" ry="4"/><path d="M9 10v-0M39 10M16 14v20M32 14v20M16 18l16 4M16 24l16 4M16 30l16-4"/>`;
/* ---------- ferramentas e outros (novos) ---------- */
S.lanterna=`<path d="M12 12h24l-3-7H15zM14 12h20v7l-3 3v18a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3V22l-3-3z"/><circle cx="24" cy="30" r="3"/><path d="M24 2V0M9 6L7 4M39 6l2-2"/>`;
S.mapa=`<path d="M5 12l13-6 12 6 13-6v30l-13 6-12-6-13 6zM18 6v30M30 12v30"/><path d="M34 21l5 5M39 21l-5 5"/>`;
S.bussola=`<circle cx="24" cy="24" r="17"/><path d="M24 10l5 14h-10zM19 24h10l-5 14zM24 4v3M24 41v3"/>`;
S.corda=`<ellipse cx="22" cy="24" rx="16" ry="12"/><ellipse cx="22" cy="24" rx="8" ry="5"/><path d="M38 28c3 3 3 8-2 10M36 38l7 4"/>`;
S.fita=`<circle cx="22" cy="24" r="15"/><circle cx="22" cy="24" r="7"/><path d="M36 30c4 0 8 2 8 6H31"/>`;
S.isqueiro=`<rect x="14" y="21" width="20" height="22" rx="3"/><path d="M14 28h20M19 21v-4h10v4"/><path d="M24 14c-4-4 1-7 0-11 5 2 7 7 4 11z"/>`;
S.fosforo=`<rect x="6" y="26" width="30" height="15" rx="2"/><path d="M6 33h30M38 6L22 26"/><circle cx="39" cy="5" r="3"/>`;
S.radio=`<rect x="5" y="17" width="38" height="24" rx="4"/><path d="M12 17L36 6M12 29h13M12 35h13"/><circle cx="35" cy="30" r="5"/>`;
S.walkie=`<rect x="14" y="14" width="20" height="30" rx="3"/><path d="M29 14V3M18 22h12M18 28h12M18 34h12"/>`;
S.pilhas=`<rect x="8" y="12" width="13" height="30" rx="2"/><rect x="27" y="12" width="13" height="30" rx="2"/><path d="M12 8h5M31 8h5M14 22v8M33 22v8"/>`;
S.mascara=`<path d="M10 18c0-9 28-9 28 0v8c0 9-6 15-14 15S10 35 10 26z"/><circle cx="18" cy="22" r="3.500"/><circle cx="30" cy="22" r="3.500"/><circle cx="24" cy="34" r="4"/>`;
S.binoculo=`<rect x="5" y="19" width="14" height="22" rx="4"/><rect x="29" y="19" width="14" height="22" rx="4"/><path d="M19 26h10M9 19v-6h6v6M33 19v-6h6v6"/>`;
S.canivete=`<rect x="4" y="27" width="32" height="11" rx="5"/><path d="M34 29L44 14l-4-2-18 15"/>`;
S.chaveinglesa=`<path d="M35 5a9 9 0 0 0-9 11L8 34l6 6 18-18a9 9 0 0 0 11-9l-6 6-5-1-1-5z"/>`;
S.serra=`<path d="M5 22h38v11H5zM8 33l2 4 2-4 2 4 2-4 2 4 2-4 2 4 2-4 2 4 2-4 2 4 2-4 2 4 2-4"/><path d="M5 22V14h8v8"/>`;
S.cadeado=`<rect x="9" y="22" width="30" height="21" rx="3"/><path d="M15 22v-6a9 9 0 0 1 18 0v6"/><circle cx="24" cy="32" r="3"/><path d="M24 35v4"/>`;
S.chave=`<circle cx="14" cy="24" r="9"/><circle cx="14" cy="24" r="3"/><path d="M23 24h20M37 24v8M43 24v6"/>`;
S.gazua=`<path d="M8 40L30 18M28 10a8 8 0 0 1 10 10l-9 1z"/><path d="M12 28L6 34M17 34l-6 6"/>`;
S.cobertor=`<path d="M5 12h38v24H5z"/><path d="M5 20h38M5 28h38M15 12v24M25 12v24M35 12v24"/>`;
S.barraca=`<path d="M3 41L24 7l21 34zM24 7v34M24 41l-7-12M24 41l7-12"/>`;
S.filtro=`<path d="M24 5c8 10 13 17 13 23a13 13 0 0 1-26 0c0-6 5-13 13-23z"/><path d="M18 28l5 5 8-9"/>`;
S.combustivel=`<path d="M9 42V17l7-9h17l6 9v25z"/><path d="M27 8V4h-9v4M9 22h30M24 27c-3 3-4 6 0 9 4-3 3-6 0-9z"/>`;
S.documento=`<path d="M12 5h18l9 9v29H12zM30 5v9h9M18 23h15M18 29h15M18 35h9"/>`;
S.foto=`<rect x="7" y="10" width="34" height="28" rx="2"/><circle cx="18" cy="20" r="3.500"/><path d="M7 34l11-9 8 6 6-5 9 8"/>`;
S.diario=`<path d="M10 7h24a4 4 0 0 1 4 4v31H14a4 4 0 0 1-4-4zM10 38a4 4 0 0 1 4-4h24M18 16h14M18 22h10"/>`;
S.ferr=S.chaveinglesa;
/* ---------- categorias (padrão quando o item não tem ícone próprio) ---------- */
S.alim=`<ellipse cx="24" cy="12" rx="11" ry="4"/><path d="M13 12v24c0 2.200 4.900 4 11 4s11-1.800 11-4V12M13 20c0 2.200 4.900 4 11 4s11-1.800 11-4M13 28c0 2.200 4.900 4 11 4s11-1.800 11-4"/>`;
S.muni=`<path d="M12 42V20c0-6 3-11 5-13 2 2 5 7 5 13v22zM12 35h10M26 42V20c0-6 3-11 5-13 2 2 5 7 5 13v22zM26 35h10"/>`;
S.vazio=`<g stroke-dasharray="3 2.500">${S.lata}</g>`;
S.arma=PIS;
S.branca=S.katana;
S.unica=`<path d="M5 18h31v8H23l-2 11h-9l3-11H5zM36 18h5v4h-5M24 3l2.500 5 5.500.8-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.500-.8z"/>`;
S.equip=S.kit;
S.comp=S.engrenagem;
S.fio=S.carretel;
S.colete=`<path d="M14 7l5 4h10l5-4 6 7-4 5v22H12V19l-4-5z"/><path d="M16 20h16M16 27h16M16 34h16M24 11v30"/>`;
S.capacete=`<path d="M8 28a16 16 0 0 1 32 0v4H8z"/><path d="M12 32l3 8h18l3-8M14 22h20"/>`;
S.mochila=`<path d="M16 12a8 8 0 0 1 16 0"/><rect x="10" y="12" width="28" height="30" rx="5"/><rect x="15" y="24" width="18" height="12" rx="2"/><path d="M15 19h18M10 22H6v12h4M38 22h4v12h-4"/>`;
S.vest=S.colete;
S.outro=`<path d="M7 16l17-8 17 8v18l-17 8-17-8zM7 16l17 8 17-8M24 24v18"/>`;
/* vazios: o mesmo desenho, tracejado (item vazio = contorno pontilhado) */
const dash=id=>`<g stroke-dasharray="3 2.500">${S[id]}</g>`;
["lata","sardinha","atum","garrafa","galao","leite","embalagem","frasco","seringa","kit","feijao","refri","milho","pessego","carne"].forEach(k=>S["v-"+k]=dash(k));
S["v-frasco"]=`<g stroke-dasharray="3 2.500">${S.frasco}</g>`;

/* ---------- qual ícone para qual item ---------- */
S.k7=`<rect x="5" y="11" width="38" height="26" rx="3"/><path d="M10 16h28v13H10z"/><circle cx="17" cy="23" r="3.500"/><circle cx="31" cy="23" r="3.500"/><path d="M20.500 23h7M14 37l3-5h14l3 5"/>`;
S.gravador=`<rect x="7" y="5" width="34" height="38" rx="4"/><rect x="12" y="10" width="24" height="15" rx="2"/><circle cx="19" cy="18" r="3"/><circle cx="29" cy="18" r="3"/><path d="M13 30h22M13 33h22M12 38h5v5M21 38h6v5M31 38h5v5"/>`;
const NOME={
 "polaroide":"foto",
 "gravador":"gravador",
 "fita frank parte 1":"k7","fita frank parte 2":"k7","fita lia":"k7",
 "feijao":"feijao","agua":"agua","leite em po":"leite","sardinha em lata":"sardinha","biscoito seco":"biscoito","carne enlatada":"carne",
 "galao de agua":"galao","atum em lata":"atum","milho em conserva":"milho","pessego em calda":"pessego","refrigerante":"refri",
 "chocolate":"chocolate","barra de cereal":"barra","cafe":"cafe",
 "lata vazia de feijao":"v-feijao","lata vazia de sardinha":"v-sardinha","lata vazia de atum":"v-atum","lata vazia de milho":"v-milho",
 "lata vazia de pessego":"v-pessego","lata vazia de carne":"v-carne","lata vazia de leite em po":"v-leite","lata vazia de refrigerante":"v-refri",
 "embalagem vazia de biscoito":"v-embalagem","garrafa vazia":"v-garrafa","galao vazio":"v-galao","frasco vazio de antisseptico":"v-frasco",
 "seringa usada":"v-seringa","estojo medico vazio":"v-kit","lata vazia (qualquer)":"v-lata",
 "pistola compacta":"pistolac","pistola 9mm":"pistola","pistola .45":"pistola45","pistola silenciada":"pistolasil","revolver .38":"revolver",
 "revolver magnum":"magnum","desert eagle":"deagle","submetralhadora":"smg","escopeta":"escopeta","escopeta de cano serrado":"canoserrado",
 "carabina":"carabina","rifle de caca":"rifle","fuzil de assalto":"fuzil","fuzil de combate":"fuzilc","metralhadora leve":"mg","fuzil de precisao":"sniper",
 "faca de caca":"faca","facao":"facao","machado":"machado","pe de cabra":"pedecabra","taco com pregos":"taco","marreta":"marreta","katana":"katana",
 "bobina tesla-04":"tesla","pendulo":"pendulo","presas do eclipse":"eclipse","garra lynx":"lynx","vibora negra":"viborA",
 "vetor-9":"vetor","colosso":"colosso","enxame mk-ii":"enxame","snipe atlas":"atlas","bastiao":"bastiao","desert do morpheus":"morpheus",
 "martelo do silencio":"martelo","juizo final":"juizo","lamina omega":"omega","pistola requiem":"requiem","ceifadora":"ceifadora","fuzil aurora":"aurora","cerbero":"cerbero",
 "bandagem":"bandagem","kit medico":"kit","antisseptico":"antisseptico","adrenalina":"seringa","antibiotico":"remedio","analgesico":"comprimido",
 "placa-mae":"placa","circuito":"circuito","chip de controle":"chip","sensor":"sensor","capacitor":"capacitor","bobina":"bobina","bateria":"bateria",
 "nucleo de energia":"nucleo","engrenagem":"engrenagem","rolamento":"rolamento","pistao":"pistao","servo-motor":"servo","valvula":"valvula",
 "cilindro hidraulico":"cilindro","lente optica":"lente",
 "bala 9mm":"bala","bala .45":"bala","bala .38":"bala","bala magnum .357":"balag","bala .50 (desert eagle)":"balag","cartucho calibre 12":"cartucho",
 "bala 5.56":"balar","bala 7.62":"balar",
 "bala .22":"bala22","bala .308":"balag","cartucho 12 slug":"slug","bala 5.56 perfurante":"balap","bala 9mm subsonica":"balas",
 "bala 7.62 perfurante":"balap","cartucho 12 incendiario":"balaf","bala .50 explosiva":"balae","bala 5.56 tracante":"balat","bala .50 bmg":"bmg",
 "lanterna":"lanterna","mapa":"mapa","bussola":"bussola","corda":"corda","fita adesiva":"fita","isqueiro":"isqueiro","fosforos":"fosforo","radio":"radio",
 "walkie-talkie":"walkie","pilhas":"pilhas","mascara de gas":"mascara","binoculo":"binoculo","canivete":"canivete","chave inglesa":"chaveinglesa",
 "serra":"serra","cadeado":"cadeado","chave":"chave","gazuas":"gazua","cobertor":"cobertor","barraca":"barraca","filtro de agua":"filtro",
 "galao de combustivel":"combustivel","documento":"documento","fotografia":"foto","diario":"diario","colete leve":"colete","colete tatico":"colete","capacete tatico":"capacete","mochila cargueira":"mochila"};
/* nomes digitados à mão: procura palavras-chave */
const KEY=[[/lanterna/,"lanterna"],[/mapa/,"mapa"],[/bussola/,"bussola"],[/corda|cabo de aco/,"corda"],[/fita/,"fita"],[/isqueiro/,"isqueiro"],[/fosforo/,"fosforo"],
 [/walkie/,"walkie"],[/radio/,"radio"],[/pilha/,"pilhas"],[/mascara/,"mascara"],[/binoculo|luneta/,"binoculo"],[/chave inglesa|alicate/,"chaveinglesa"],
 [/chave|key/,"chave"],[/cadeado/,"cadeado"],[/cobertor|manta/,"cobertor"],[/barraca/,"barraca"],[/combustivel|gasolina|diesel/,"combustivel"],
 [/pistola|glock|beretta/,"pistola"],[/revolver/,"revolver"],[/escopeta|shotgun/,"escopeta"],[/fuzil|rifle|ak|m4/,"fuzil"],[/sniper|snipe/,"sniper"],
 [/faca|punhal|canivete/,"faca"],[/facao/,"facao"],[/machado/,"machado"],[/martelo|marreta/,"marreta"],[/espada|katana|lamina/,"katana"],
 [/bala|municao|cartucho/,"bala"],[/bandagem|atadura/,"bandagem"],[/remedio|pilula|comprimido/,"comprimido"],[/seringa/,"seringa"],
 [/agua|garrafa/,"agua"],[/lata/,"lata"],[/documento|carta|nota/,"documento"],[/foto/,"foto"],[/diario|livro|caderno/,"diario"],[/bateria/,"bateria"],
 [/placa|circuito/,"circuito"],[/chip/,"chip"],[/engrenagem/,"engrenagem"],[/fio|cabo/,"carretel"],[/colete|jaqueta|armadura/,"colete"],[/capacete|elmo/,"capacete"],[/mochila|bolsa/,"mochila"]];
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
function of(n,c){const k=norm(n);if(NOME[k]&&S[NOME[k]])return NOME[k];
 if(c!="vazio"&&c!="unica"){const m=KEY.find(([r])=>r.test(k));if(m&&S[m[1]])return m[1]}
 return S[c]?c:"outro"}

/* ---------- ícones pequenos (24px): status, abas, atributos, mapa ---------- */
const T={
 pv:`<path d="M12 21s-8-5-8-11a4.500 4.500 0 0 1 8-3 4.500 4.500 0 0 1 8 3c0 6-8 11-8 11z"/><path d="M12 7l-2 4 3 2-2 4"/>`,
 est:`<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>`,
 fo:`<path d="M7 3v7a2 2 0 0 0 4 0V3M9 3v18M17 3c-3 3-3 9 0 10v8"/>`,
 se:`<path d="M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12z"/>`,
 bag:`<path d="M8 7a4 4 0 0 1 8 0M6 9h12v12H6zM9 14h6v4H9z"/>`,
 dice:`<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/><circle cx="12" cy="12" r="1"/>`,
 radio:`<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M7 9l10-5M8 14.500h.01M13 13h5M13 16h5"/><circle cx="8" cy="14.500" r="2"/>`,
 map:`<path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>`,
 afe:`<path d="M12 20s-8-5-8-11a4 4 0 0 1 8-2 4 4 0 0 1 8 2c0 6-8 11-8 11z"/>`,
 grp:`<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.500"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M15 14c3 0 6 1 6 5"/>`,
 ofic:`<path d="M3 17h18M5 17v-3c0-1.500 1.500-2 3-2h9V9H9C6 9 5 11 5 12.500"/><path d="M6 17v3h12v-3M15 3l5 5-2 2-5-5z"/>`,
 rank:`<path d="M5 12l7-6 7 6M5 19l7-6 7 6"/>`,
 cod:`<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v4M21 12v3"/>`,
 for:`<path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12"/>`,
 agi:`<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>`,
 res:`<path d="M12 3l8 3v6c0 5-3 8-8 9-5-1-8-4-8-9V6z"/>`,
 int:`<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z"/>`,
 com:`<circle cx="12" cy="12" r="9"/><path d="M8 14c1.500 2 6.500 2 8 0M8.500 9h.1M15.500 9h.1"/>`,
 bar:`<path d="M4 10v4h4l5 4V6l-5 4zM16 9c2 2 2 4 0 6M19 6c4 4 4 8 0 12"/>`,
 snd:`<path d="M4 10v4h4l5 4V6l-5 4zM16 9c2 2 2 4 0 6M19 6c4 4 4 8 0 12"/>`,
 mute:`<path d="M4 10v4h4l5 4V6l-5 4zM17 9l5 6M22 9l-5 6"/>`,
 /* símbolos de mapa novos */
 zumbi:`<path d="M8 21v-7l-3-4 2-1 3 3V5a1 1 0 0 1 2 0v6V4a1 1 0 0 1 2 0v7V5a1 1 0 0 1 2 0v7V8a1 1 0 0 1 2 0v8c0 3-2 5-5 5z"/>`,
 horda:`<circle cx="6" cy="9" r="2.500"/><circle cx="12" cy="7" r="2.500"/><circle cx="18" cy="9" r="2.500"/><path d="M2 20c0-4 2-6 4-6M8 20c0-4 2-7 4-7s4 3 4 7M22 20c0-4-2-6-4-6"/>`,
 segura:`<path d="M12 3l8 3v6c0 5-3 8-8 9-5-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5"/>`,
 fuga:`<path d="M5 4h8v16H5zM13 12h8M18 8l4 4-4 4"/>`,
 sinal:`<path d="M12 12v9M9 21h6M8 8a5 5 0 0 1 8 0M5 5a9 9 0 0 1 14 0"/><circle cx="12" cy="11" r="1.500"/>`,
 medico:`<circle cx="12" cy="12" r="9"/><path d="M12 7v10M7 12h10"/>`,
 gas:`<path d="M5 21V8l3-4h8l3 4v13zM5 12h14M12 15c-2 2-2 4 0 5 2-1 2-3 0-5z"/>`,
 sun:`<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>`,
 moon:`<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>`,
 lock:`<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`,
 unlock:`<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-1.8"/>`,
 fire:`<path d="M12 3c2 4 6 6.5 6 11a6 6 0 1 1-12 0c0-3 2-5.5 3.5-7.5 0 2 1 3 2.5 3.5-1-2.5-.5-5 0-7z"/>`,
 torch:`<path d="M7 6h10l-1.5-3h-7zM8 6h8v4l-2 2v9h-4v-9l-2-2z"/><path d="M12 15v.1"/>`,
 bolt:`<path d="M13 2L4 14h7l-1 8 10-12h-7z"/>`,
 warn:`<path d="M12 3l9.5 17h-19zM12 9v5M12 17v.1"/>`,
 search:`<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>`,
 ruler:`<path d="M3 17L17 3l4 4L7 21zM7.5 12.5l2 2M11 9l2 2M14.5 5.5l2 2"/>`,
 fog:`<path d="M4 10h16M2 14h14M6 18h14M6 6h10"/>`,
 fogcov:`<circle cx="12" cy="12" r="8"/><path d="M7 12h10M9 8h6M9 16h6"/>`,
 walk:`<circle cx="12" cy="4.5" r="2"/><path d="M10 9l2-1 3 2 2 2M12 8l-1 5 3 3 1 5M11 13l-3 4-1 4"/>`,
 car:`<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v3M17 16v3"/>`,
 clock:`<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`,
 fs:`<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>`,
 chest:`<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M3 12h18M9 12v3h6v-3M6 8V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/>`,
 flag:`<path d="M5 21V4M5 4h13l-3 5 3 5H5"/>`,
 vest:`<path d="M7 4l3 2h4l3-2 3 4-2 3v9H6v-9L4 8zM12 6v14"/>`,
 scar:`<path d="M6 18L18 6M9 11l4 4M11 9l4 4"/>`,
 drop:`<path d="M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12z"/>`,
 home:`<path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6"/>`,
 star:`<path d="M12 3l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6L3.3 9.4l6-.9z"/>`,
 power:`<path d="M12 3v8M6.5 6.5a8 8 0 1 0 11 0"/>`,
 check:`<path d="M4 12.5l5 5L20 7"/>`,
 bio:`<circle cx="12" cy="12" r="2.5"/><path d="M12 9.5A4.5 4.5 0 1 1 8.1 14.3M14.2 13.3A4.5 4.5 0 1 1 9.8 13.3M9.8 10.7A4.5 4.5 0 1 1 15.9 14.3"/>`,
};
/* ---------- v32: emblemas avançados 64x64 das armas únicas ---------- */
const U={
 tesla:{c:"#0d7fa8",cd:"#44d4ff",bg:"68,212,255",atr:"INT",code:"TS-04",svg:`<g class="u-bg"><polygon points="32,4 56,18 56,46 32,60 8,46 8,18" stroke-dasharray="3 2.5"/><circle cx="32" cy="32" r="22" opacity=".3"/><path d="M6 12h5M6 52h5M53 12h5M53 52h5"/></g><g transform="rotate(35 32 32)"><rect class="u-fill" x="27" y="10" width="10" height="44" rx="2"/><rect class="u-fill" x="23" y="13" width="18" height="17" rx="3"/><path class="u-main" d="M28 52V12a4 4 0 0 1 8 0v40zM26 52h12v4H26z"/><path class="u-main" d="M23 16h18M23 22h18M23 28h18"/><path class="u-det" d="M29 36h6M29 41h6M29 46h6M32 6v4"/><circle class="u-pulse" cx="32" cy="22" r="3.2"/></g><g class="u-spark"><path d="M16 14l6 4-4 5 7 3M48 16l-6 5 5 4-6 4M15 41l5-3-2-5M49 44l-6-3 3-5"/></g>`},
 pendulo:{c:"#465f7a",cd:"#a4c8ed",bg:"164,200,237",atr:"COM",code:"PD-07",svg:`<g class="u-bg"><circle cx="32" cy="32" r="26" stroke-dasharray="2 3"/><path d="M32 4v5M32 55v5M4 32h5M55 32h5"/><path d="M14 48a24 24 0 0 0 36 0" opacity=".45"/></g><g class="u-main"><circle class="u-fill" cx="32" cy="14" r="7"/><circle cx="32" cy="14" r="2.5"/></g><g class="u-sway"><path class="u-det" d="M32 21v5M30 27h4v4h-4zM32 31v4M30 35h4v4h-4z"/><path class="u-fill" d="M32 39l8 8-8 11-8-11z"/><path class="u-main" d="M32 39l8 8-8 11-8-11zM24 47c-4-1-7-4-6-8 2 2 4 3 7 3M40 47c4-1 7-4 6-8-2 2-4 3-7 3"/><path class="u-det" d="M32 42v12"/><circle class="u-pulse" cx="32" cy="47" r="2.2"/></g>`},
 eclipse:{c:"#6c2ea8",cd:"#c27dff",bg:"194,125,255",atr:"AGI",code:"EC-03",svg:`<g class="u-bg"><circle cx="32" cy="32" r="25" stroke-dasharray="4 3"/><path d="M8 10h6v6M56 10h-6v6M8 54h6v-6M56 54h-6v-6"/></g><g class="u-pulse"><circle cx="32" cy="24" r="11" fill="currentColor" fill-opacity=".14" stroke-width="1.3"/><path d="M37 15a10 10 0 1 0 0 18 8 8 0 1 1 0-18z" fill="currentColor" fill-opacity=".35" stroke="none"/></g><g transform="rotate(-42 32 34)"><path class="u-fill" d="M32 5c5 8 7 19 4 32h-8c-2-10-1-22 4-32z"/><path class="u-main" d="M32 5c5 8 7 19 4 32h-8c-2-10-1-22 4-32z"/><path class="u-det" d="M29 18l3 2-3 3 3 2-3 3M32 10v24"/><path class="u-main" d="M23 37h18M29 37v13h6V37"/><circle class="u-det" cx="32" cy="53" r="3"/></g><g transform="rotate(42 32 34)"><path class="u-fill" d="M32 5c5 8 7 19 4 32h-8c-2-10-1-22 4-32z"/><path class="u-main" d="M32 5c5 8 7 19 4 32h-8c-2-10-1-22 4-32z"/><path class="u-det" d="M35 18l-3 2 3 3-3 2 3 3M32 10v24"/><path class="u-main" d="M23 37h18M29 37v13h6V37"/><circle class="u-det" cx="32" cy="53" r="3"/></g><path class="u-gleam" d="M16 14l10 10M48 14L38 24"/>`},
 lynx:{c:"#a8261a",cd:"#ff5e4d",bg:"255,94,77",atr:"AGI",code:"LX-01",svg:`<g class="u-bg"><path d="M10 12L18 6h28l8 6v40l-8 6H18l-8-6z" stroke-dasharray="4 3"/><path d="M6 32h5M53 32h5"/></g><path class="u-fill" d="M16 44h32l-3 11H19z"/><path class="u-main" d="M16 44h32l-3 11H19z"/><path class="u-det" d="M22 49h20M25 44v11M39 44v11"/><path class="u-fill" d="M18 44c-3-14 0-26 6-36 1 12 0 24 2 36z"/><path class="u-fill" d="M29 44c-1-15 1-28 5-38 2 13 2 25 2 38z"/><path class="u-fill" d="M40 44c1-13 4-24 9-34 0 12-1 23-2 34z"/><path class="u-main" d="M18 44c-3-14 0-26 6-36 1 12 0 24 2 36M29 44c-1-15 1-28 5-38 2 13 2 25 2 38M40 44c1-13 4-24 9-34 0 12-1 23-2 34"/><path class="u-det" d="M21 20l2 2M20 28l2 2M32 16l2 2M31 25l2 2M44 21l2 2"/><circle class="u-pulse" cx="32" cy="49.5" r="2.5"/><path class="u-gleam" d="M14 26l36-10"/>`},
 viborA:{c:"#2e7d32",cd:"#66e65c",bg:"102,230,92",atr:"AGI",code:"VB-02",svg:`<g class="u-bg"><circle cx="32" cy="32" r="26" stroke-dasharray="5 3"/><circle cx="32" cy="32" r="20" opacity=".28"/><path d="M32 4v4M32 56v4"/></g><path class="u-fill" d="M46 11c-15-2-27 8-22 19 3 6 12 7 15 13 2 5-3 10-12 10 13 4 24-4 21-15-2-7-12-9-15-14-2-4 3-9 13-13z"/><path class="u-main" d="M46 11c-15-2-27 8-22 19 3 6 12 7 15 13 2 5-3 10-12 10 13 4 24-4 21-15-2-7-12-9-15-14-2-4 3-9 13-13z"/><path class="u-main" d="M27 53l-11 2 4-9 7 4"/><path class="u-det" d="M42 15c-8 1-14 6-12 12M39 36c4 3 5 8 1 12M46 11l6-3-2 7"/><g class="u-pulse"><circle cx="48" cy="11" r="2.2"/><path d="M15 24c2 3 3 4.5 3 6a3 3 0 0 1-6 0c0-1.5 1-3 3-6z" fill="currentColor" fill-opacity=".35"/><circle cx="49" cy="49" r="2"/></g>`},
 vetor:{c:"#0b7a75",cd:"#3ce8d8",bg:"60,232,216",atr:"INT",code:"VT-09",svg:`<g class="u-bg"><path d="M6 16V8h10M58 16V8H48M6 48v8h10M58 48v8H48"/><path d="M10 32h4M50 32h4" opacity=".45"/></g><path class="u-fill" d="M10 19h39l5 5v7l-5 4H26l-4 17H12l5-17h-7z"/><path class="u-main" d="M10 19h39l5 5v7l-5 4H26l-4 17H12l5-17h-7z"/><path class="u-main" d="M26 35v6h10l2-6M14 19v-4h14v4"/><path class="u-det" d="M15 24h28M15 29h24M32 21v11M38 21v11M44 22v9M16 43h5M15 47h5"/><g class="u-pulse"><rect x="17" y="15" width="8" height="3" rx="1" fill="currentColor" fill-opacity=".5"/><circle cx="52" cy="27" r="2.4"/></g><path class="u-spark" d="M56 27h5M55 22l4-2M55 32l4 2"/>`},
 colosso:{c:"#b84b14",cd:"#ff8742",bg:"255,135,66",atr:"FOR",code:"CL-05",svg:`<g class="u-bg"><path d="M8 14l6-6h36l6 6M8 50l6 6h36l6-6" stroke-dasharray="3 2.5"/></g><g transform="rotate(40 32 32)"><path class="u-fill" d="M24 6l8-3 8 3v34H24z"/><path class="u-main" d="M24 6l8-3 8 3v12l-3 3 3 3v16H24V28l2-2-2-2z"/><path class="u-main" d="M17 40h30v5H17zM28 45v13h8V45"/><path class="u-det" d="M32 6v34M27 12h2M35 12h2M27 22h2M35 22h2M27 33h2M35 33h2M28 49h8M28 53h8"/><circle class="u-pulse" cx="32" cy="42.5" r="2.2"/></g><path class="u-gleam" d="M15 41l26-26"/>`},
 enxame:{c:"#4c7c19",cd:"#a8f042",bg:"168,240,66",atr:"INT",code:"EX-02",svg:`<g class="u-bg"><circle cx="32" cy="32" r="25" stroke-dasharray="3 3"/><circle cx="32" cy="32" r="14" opacity=".4"/><path d="M32 6v52M6 32h52" opacity=".22"/></g><g class="u-spin"><circle cx="32" cy="32" r="20" stroke-dasharray="8 6" opacity=".55" stroke-width="1.2"/><g transform="translate(32 12)"><path class="u-fill" d="M-7 0l7-4 7 4-7 4z"/><path class="u-main" d="M-7 0l7-4 7 4-7 4zM-10-3h6M4-3h6"/></g><g transform="translate(32 52)"><path class="u-fill" d="M-7 0l7-4 7 4-7 4z"/><path class="u-main" d="M-7 0l7-4 7 4-7 4zM-10 3h6M4 3h6"/></g></g><rect class="u-fill" x="25" y="25" width="14" height="14" rx="3"/><rect class="u-main" x="25" y="25" width="14" height="14" rx="3"/><circle class="u-pulse" cx="32" cy="32" r="3"/><path class="u-det" d="M29 25v-4M35 25v-4"/>`},
 atlas:{c:"#1f5f99",cd:"#5cb4ff",bg:"92,180,255",atr:"AGI",code:"AT-08",svg:`<g class="u-bg"><circle cx="32" cy="24" r="19" stroke-dasharray="2 3"/><path d="M32 3v7M32 38v7M11 24h7M46 24h7"/></g><g class="u-spin"><circle cx="32" cy="24" r="14" stroke-dasharray="6 5" opacity=".5" stroke-width="1.2"/></g><circle class="u-pulse" cx="32" cy="24" r="2.6"/><path class="u-fill" d="M6 39h50v5H24l-4 9h-9l4-9H6z"/><path class="u-main" d="M6 39h50v5H24l-4 9h-9l4-9H6z"/><rect class="u-fill" x="19" y="29" width="24" height="6" rx="1.5"/><rect class="u-main" x="19" y="29" width="24" height="6" rx="1.5"/><path class="u-main" d="M56 38v7h4v-7zM36 44l-5 11M40 44l5 11"/><path class="u-det" d="M24 35v4M38 35v4M16 31h3M43 31h3M29 44v6h5v-6"/>`},
 bastiao:{c:"#8a611c",cd:"#e0ad52",bg:"224,173,82",atr:"RES",code:"BS-06",svg:`<g class="u-bg"><path d="M12 8h40l6 8v28l-6 12H12L6 44V16z" stroke-dasharray="4 3"/></g><path class="u-fill" d="M17 10h30l5 8v24c0 9-9 15-20 17-11-2-20-8-20-17V18z"/><path class="u-main" d="M17 10h30l5 8v24c0 9-9 15-20 17-11-2-20-8-20-17V18z"/><rect class="u-main" x="20" y="18" width="24" height="7" rx="1.5"/><path class="u-det" d="M22 21.5h20M18 31h28M24 37l8 4 8-4M24 44l8 4 8-4M17 15h.5M46.5 15h.5M16 40h.5M47.5 40h.5"/><path class="u-main" d="M7 26h5M52 26h5M7 38h5M52 38h5"/><rect class="u-pulse" x="28" y="29" width="8" height="4" rx="1"/>`},
 morpheus:{c:"#b07d08",cd:"#ffd65c",bg:"255,214,92",atr:"COM",code:"MR-00",svg:`<g class="u-bg"><circle cx="32" cy="32" r="27" stroke-dasharray="5 2.5"/><circle cx="32" cy="32" r="23" opacity=".3"/></g><g class="u-pulse"><path d="M47 7a8.5 8.5 0 1 0 7 13 7 7 0 1 1-7-13z" fill="currentColor" fill-opacity=".42"/><path d="M17 10l1.4 3 3.2.4-2.4 2.2.6 3.2-2.8-1.6-2.8 1.6.6-3.2-2.4-2.2 3.2-.4z" fill="currentColor" fill-opacity=".45" stroke="none"/></g><path class="u-fill" d="M9 24h42v13H28l-4 17H12l5-17H9z"/><path class="u-main" d="M9 24h42v13H28l-4 17H12l5-17H9z"/><path class="u-main" d="M28 37v6h11l2-6M51 27h5v7h-5M13 24v-4h7v4"/><path class="u-det" d="M14 28h32M14 33h32M34 24v13M41 24v13M16 44h6M15 49h6"/><path class="u-gleam" d="M14 25l12 11M30 25l12 11"/>`}
};
for(const[k,v]of Object.entries(U))S[k]=v.svg;
const uMeta=id=>U[id]||null;
const render=id=>U[id]?`<svg class="ico ico-u" viewBox="0 0 64 64" aria-hidden="true">${U[id].svg}</svg>`:`<svg class="ico" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const defs=Object.entries(S).map(([id,m])=>`<symbol id="i-${id}" viewBox="0 0 ${U[id]?64:48} ${U[id]?64:48}">${m}</symbol>`).join("")+
 Object.entries(T).map(([id,m])=>`<symbol id="s-${id}" viewBox="0 0 24 24">${m}</symbol>`).join("");
document.getElementById("icons").innerHTML=defs;
return{of,S,T,U,NOME,norm,uMeta,render}})();
