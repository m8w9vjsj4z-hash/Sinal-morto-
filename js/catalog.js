/* Sinal Morto — catálogo de modelos prontos + fichas dos personagens.
   Modelo: [nome, categoria, slots, fome, sede, valor em sucata, item vazio, descrição opcional] */
var SMCAT=(()=>{
const CAT={
 alim:"Comida e água",vazio:"Vazios",arma:"Armas",branca:"Arma branca",muni:"Munição",unica:"Arma única",
 vest:"Vestimenta",equip:"Equipamento",ferr:"Ferramentas",comp:"Componentes",fio:"Fios",outro:"Outros"};
const P={akira:"Akira",leo:"Léo",parke:"Parke",ash:"Ash",paulo:"Paulo"};

/* Ficha inicial de cada personagem.
   fomeMax/sedeMax = quanto de fome/sede o personagem "aguenta" (lore).
   Paulo tem 10/10 porque sente mais fome e sede. */
const CHAR={
 akira:{fomeMax:5,sedeMax:5,pvMax:32,pv:24,estMax:38,est:9,cap:20},
 leo:  {fomeMax:5,sedeMax:5,pvMax:44,pv:36,estMax:18,est:2,cap:17},
 parke:{fomeMax:5,sedeMax:5,pvMax:30,pv:20,estMax:16,est:10,cap:17},
 ash:  {fomeMax:5,sedeMax:5,pvMax:34,pv:28,estMax:25,est:17,cap:22},
 paulo:{fomeMax:10,sedeMax:10,pvMax:38,pv:38,estMax:20,est:20,cap:20}};
const DEFCAP=Object.fromEntries(Object.entries(CHAR).map(([k,v])=>[k,v.cap]));

const T=[
["Feijão","alim",1,1,0,50,"Lata vazia de feijão"],
["Água","alim",1,0,1,30,"Garrafa vazia"],
["Leite em pó","alim",2,3,0,150,"Lata vazia de leite em pó"],
["Sardinha em lata","alim",1,1,0,60,"Lata vazia de sardinha"],
["Biscoito seco","alim",1,1,0,40,"Embalagem vazia de biscoito"],
["Carne enlatada","alim",2,3,0,200,"Lata vazia de carne"],
["Galão de água","alim",3,0,4,100,"Galão vazio"],
["Atum em lata","alim",1,1,0,70,"Lata vazia de atum"],
["Milho em conserva","alim",1,1,0,50,"Lata vazia de milho"],
["Pêssego em calda","alim",1,1,0,60,"Lata vazia de pêssego"],
["Refrigerante","alim",1,0,1,40,"Lata vazia de refrigerante"],
["Lata vazia de feijão","vazio",0.2,0,0,5],
["Lata vazia de sardinha","vazio",0.1,0,0,4],
["Lata vazia de atum","vazio",0.1,0,0,4],
["Lata vazia de milho","vazio",0.2,0,0,5],
["Lata vazia de pêssego","vazio",0.3,0,0,6],
["Lata vazia de carne","vazio",0.3,0,0,10],
["Lata vazia de leite em pó","vazio",0.4,0,0,12],
["Lata vazia de refrigerante","vazio",0.1,0,0,3],
["Embalagem vazia de biscoito","vazio",0.1,0,0,2],
["Garrafa vazia","vazio",0.2,0,0,3],
["Galão vazio","vazio",0.8,0,0,25],
["Frasco vazio de antisséptico","vazio",0.2,0,0,6],
["Seringa usada","vazio",0.1,0,0,2],
["Estojo médico vazio","vazio",0.5,0,0,12],
["Lata vazia (qualquer)","vazio",0.1,0,0,3],
["Pistola compacta","arma",6,0,0,2500],
["Pistola 9mm","arma",6,0,0,3000],
["Pistola .45","arma",7,0,0,3500],
["Pistola silenciada","arma",7,0,0,4800],
["Revólver .38","arma",6,0,0,2800],
["Revólver Magnum","arma",8,0,0,4500],
["Desert Eagle","arma",9,0,0,6000],
["Submetralhadora","arma",10,0,0,6500],
["Escopeta","arma",10,0,0,5000],
["Escopeta de cano serrado","arma",9,0,0,4000],
["Carabina","arma",11,0,0,7000],
["Rifle de caça","arma",12,0,0,8000],
["Fuzil de assalto","arma",12,0,0,9000],
["Fuzil de combate","arma",13,0,0,10500],
["Metralhadora leve","arma",15,0,0,14000],
["Fuzil de precisão","arma",15,0,0,12000],
["Faca de caça","branca",2,0,0,300],
["Facão","branca",4,0,0,700],
["Machado","branca",5,0,0,900],
["Pé de cabra","branca",4,0,0,500],
["Taco com pregos","branca",4,0,0,400],
["Marreta","branca",7,0,0,800],
["Katana","branca",5,0,0,2500],
["Bobina Tesla-04","unica",16,0,0,42000,"","INT · Bastão de gerador portátil. Dosa descarga elétrica, paralisa alvos próximos e derruba eletrônicos."],
["Pêndulo","unica",16,0,0,48000,"","COM · Corrente retrátil de aço com gancho no carretel. Controla distância, desarma e puxa alvos com precisão."],
["Presas do Eclipse","unica",15,0,0,55000,"","AGI · Par de adagas curvas de liga escura. Ataque duplo silencioso, quase zero barulho e risco de sangramento."],
["Garra Lynx","unica",16,0,0,60000,"","AGI · Manopla tática com três lâminas serrilhadas de antebraço. Cortes rápidos em curta distância com alto impacto."],
["Víbora Negra","unica",16,0,0,65000,"","AGI · Lâmina curva de liga fosca com canal químico no dorso. Furtiva, silenciosa e aplica veneno corrosivo."],
["Vetor-9","unica",16,0,0,78000,"","INT · Pistola-capacitor militar com visor tático. Calcula ponto fraco, alterna atordoar/perfurar e ignora cobertura leve."],
["Colosso","unica",18,0,0,90000,"","FOR · Lâmina bruta forjada de viga blindada de ponte. Pesada, empurra inimigos e estilhaça escudos ou barreiras."],
["Enxame MK-II","unica",17,0,0,120000,"","INT · Console de rádio ligado a micro-drones de lâmina. Ataca, flanqueia e faz reconhecimento à distância."],
["Snipe Atlas","unica",18,0,0,150000,"","AGI · Fuzil de precisão de longo alcance com luneta balística e bipé reforçado. Disparo cirúrgico à distância."],
["Bastião","unica",18,0,0,195000,"","RES · Porta blindada de viatura com pistão hidráulico. Absorve rajadas, protege aliados atrás e abre caminho em hordas."],
["Desert do Morpheus","unica",17,0,0,1000000,"","COM · A lendária .50 gravada à mão com lua crescente. Poder de parada absurdo e presença única na mesa."],
["Bandagem","equip",1,0,0,100],
["Kit médico","equip",2,0,0,400,"Estojo médico vazio"],
["Antisséptico","equip",1,0,0,200,"Frasco vazio de antisséptico"],
["Adrenalina","equip",1,0,0,500,"Seringa usada"],
["Colete leve","vest",3,0,0,1200,"","Proteção balística leve (slot: Colete)."],
["Colete tático","vest",5,0,0,3200,"","Proteção balística reforçada (slot: Colete)."],
["Capacete tático","vest",2,0,0,1400,"","Proteção de cabeça (slot: Cabeça)."],
["Mochila cargueira","vest",0,0,0,2200,"","Quando vestida, adiciona +6 slots à capacidade da mochila."],
["Placa-mãe","comp",1,0,0,1500],["Circuito","comp",1,0,0,800],["Chip de controle","comp",1,0,0,1200],
["Sensor","comp",1,0,0,900],["Capacitor","comp",1,0,0,400],["Bobina","comp",1,0,0,600],
["Bateria","comp",1,0,0,700],["Núcleo de energia","comp",2,0,0,2500],["Engrenagem","comp",1,0,0,300],
["Rolamento","comp",1,0,0,350],["Pistão","comp",2,0,0,1000],["Servo-motor","comp",1,0,0,1400],
["Válvula","comp",1,0,0,500],["Cilindro hidráulico","comp",2,0,0,1800],["Lente óptica","comp",1,0,0,1100],
["Pacote de 5 fios","fio",1,0,0,300],["Pacote de 10 fios","fio",1,0,0,550],
["Pacote de 15 fios","fio",2,0,0,800],["Pacote de 20 fios","fio",3,0,0,1000],
["Bala 9mm","muni",0.05,0,0,20],["Bala .45","muni",0.08,0,0,25],["Bala .38","muni",0.05,0,0,20],
["Bala Magnum .357","muni",0.08,0,0,35],["Bala .50 (Desert Eagle)","muni",0.15,0,0,60],
["Cartucho calibre 12","muni",0.2,0,0,40],["Bala 5.56","muni",0.06,0,0,40],["Bala 7.62","muni",0.1,0,0,50],
/* Munições novas (Oficina) */
["Bala .22","muni",0.03,0,0,10],["Bala .308","muni",0.1,0,0,90],["Cartucho 12 slug","muni",0.2,0,0,60],
["Bala 5.56 perfurante","muni",0.06,0,0,70],["Bala 9mm subsônica","muni",0.05,0,0,45],["Bala 7.62 perfurante","muni",0.1,0,0,110],
["Cartucho 12 incendiário","muni",0.2,0,0,120],["Bala .50 explosiva","muni",0.15,0,0,300],["Bala 5.56 traçante","muni",0.06,0,0,60],
["Bala .50 BMG","muni",0.25,0,0,400],
/* Ferramentas e extras (v13) */
["Lanterna","ferr",1,0,0,350],["Mapa","ferr",0.3,0,0,150],["Bússola","ferr",0.5,0,0,250],["Corda","ferr",2,0,0,200],
["Fita adesiva","ferr",0.5,0,0,120],["Isqueiro","ferr",0.2,0,0,150],["Fósforos","ferr",0.2,0,0,60],["Rádio","ferr",2,0,0,1200],
["Walkie-talkie","ferr",1,0,0,800],["Pilhas","ferr",0.3,0,0,100],["Máscara de gás","ferr",2,0,0,1500],["Binóculo","ferr",1.5,0,0,1000],
["Canivete","ferr",0.5,0,0,300],["Chave inglesa","ferr",2,0,0,400],["Serra","ferr",3,0,0,600],["Cadeado","ferr",0.5,0,0,200],
["Gazuas","ferr",0.3,0,0,700],["Chave","ferr",0.1,0,0,50],["Cobertor","ferr",3,0,0,300],["Barraca","ferr",6,0,0,1500],
["Filtro de água","ferr",1,0,0,900],["Galão de combustível","ferr",4,0,0,1200],
["Chocolate","alim",1,1,0,120],["Barra de cereal","alim",1,1,0,90],["Café","alim",1,0,1,80],
["Antibiótico","equip",1,0,0,800],["Analgésico","equip",1,0,0,400],
["Documento","outro",0.1,0,0,0],["Fotografia","outro",0.1,0,0,0],["Diário","outro",0.5,0,0,0],
["Fita Frank parte 1","outro",0.1,0,0,0,"","Fita cassete arrebentada. Na etiqueta: FRANK, não apagar."],
["Fita Frank parte 2","outro",0.1,0,0,0,"","O outro pedaço da fita do Frank."],
["Fita Lia","outro",0.1,0,0,0,"","Fita cassete. Na etiqueta, à mão: Lia."],
["Polaroide","outro",0.1,0,0,0,"","Foto instantânea suja de sangue. Alguém escreveu por cima."],
["Gravador","ferr",1,0,0,600,"","Gravador portátil de fita cassete. Sem ele não dá para ouvir fitas. Usa pilhas."]];
/* Cura: lados do dado de PV */
const HEAL={"Kit médico":10,"Bandagem":4,"Antisséptico":4,"Adrenalina":6};
/* Foto de cada personagem (quadrada). Para trocar, substitua o arquivo em img/ mantendo o nome. */
const AV={akira:"img/av-akira.jpg",leo:"img/av-leo.jpg",parke:"img/av-parke.jpg",ash:"img/av-ash.jpg",paulo:"img/av-paulo.jpg"};

/* ---------- Oficina de munição ----------
   [nome do item, nível, balas por lote, custo do lote em sucata do grupo]
   Nível 1 = básica, 2 = pesada, 3 = especial.
   O custo é sempre maior que o valor de desmontar as balas, mesmo com desconto de cargo. */
const TIER={1:"Básica",2:"Pesada",3:"Especial"};
const AMMO=[
 ["Bala .22",1,20,280],["Bala 9mm",1,10,280],["Bala .38",1,10,280],["Bala .45",1,10,350],
 ["Cartucho calibre 12",1,6,340],["Bala 5.56",1,10,560],["Bala 7.62",1,10,700],
 ["Bala Magnum .357",2,6,300],["Bala .50 (Desert Eagle)",2,5,420],["Bala .308",2,5,630],
 ["Cartucho 12 slug",2,5,420],["Bala 5.56 perfurante",2,10,980],
 ["Bala 9mm subsônica",3,10,630],["Bala 7.62 perfurante",3,10,1540],["Cartucho 12 incendiário",3,5,840],
 ["Bala .50 explosiva",3,3,1260],["Bala 5.56 traçante",3,10,840],["Bala .50 BMG",3,3,1680]
].map(([n,tier,lote,cost])=>({n,tier,lote,cost}));
/* Cargos do grupo. t = maior nível de munição que o cargo fabrica; d = desconto no custo (%). */
const CARGOS={
 membro:{l:"Membro",t:1,d:0,x:"Fabrica munição básica."},
 medico:{l:"Médico",t:1,d:0,x:"Cuida dos feridos. Fabrica munição básica."},
 batedor:{l:"Batedor",t:2,d:0,x:"Explora e traz material. Básica e pesada."},
 lider:{l:"Líder",t:2,d:0,x:"Comanda o grupo. Básica e pesada."},
 intendente:{l:"Intendente",t:2,d:15,x:"Cuida do estoque. Básica e pesada, 15% mais barato."},
 engenheiro:{l:"Engenheiro",t:3,d:10,x:"Fabrica tudo, 10% mais barato."},
 armeiro:{l:"Armeiro",t:3,d:25,x:"Fabrica tudo, 25% mais barato."}};
return{CAT,P,CHAR,DEFCAP,T,HEAL,AV,AMMO,CARGOS,TIER}})();