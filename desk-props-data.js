// The seven Diva stations. All props are shared entertainment, NOT mission inventory.
// Unique animation keys also let room synchronization identify the exact prop.
const row=(owner,kind,name,mode,message,slot,duration=4200)=>({owner,kind,name,mode,message,slot,duration,id:'personal-'+owner+'-'+kind,action:'desk-'+kind});
export const DESK_PROPS=[
 row('alice','cat','Gattino di peluche','hug','Una coccola al gattino.',0),
 row('alice','puzzle','Puzzle','puzzle','Manca sempre l’ultimo pezzo!',1,4700),
 row('alice','agenda','Agenda organizzativa','agenda','Excel, turni, stipendi… Aiuto!',2,4900),
 row('sofia','mug','Tazzona di caffè','sip','Carburante della TL!',0),
 row('sofia','dino','Dinosauro','dino','Raaawr! Il caos è sotto controllo.',1,4400),
 row('sofia','chaos','Manuale anti-caos','read','Protocollo anti-caos… non pervenuto.',2,4800),
 row('annalisa','crystal','Sfera di cristallo','crystal','Vedo… un complotto!',0,4700),
 row('annalisa','dossier','Dossier dei complotti','read','Informazioni strettamente riservate.',1,4800),
 row('annalisa','mask','Maschera teatrale','mask','Signore e signori, che abbia inizio il dramma!',2,4400),
 row('michela','bunny','Coniglietto di peluche','hug','Coccole al coniglietto!',0),
 row('michela','headset','Cuffie rosa','headset','È il momento di ballare!',1,5500),
 row('michela','candy','Barattolo di dolcetti','snack','Un dolcetto non si rifiuta.',2),
 row('elisabetta','mic','Microfono podcast','mic','Benvenute a una nuova puntata!',0,4700),
 row('elisabetta','camera','Fotocamera','camera','Dive, sorridete!',1,4500),
 row('elisabetta','stars','Libro delle stelle','read','Cosa raccontano le stelle?',2,4800),
 row('federica','jewels','Portagioielli','jewels','Che bei gioielli!',0,4600),
 row('federica','bracelet','Braccialetto','bracelet','Un altro braccialetto non guasta.',1,4700),
 row('federica','mirror','Specchietto','mirror','Un bacino alla Diva più bella!',2,4400),
 row('lou','binoculars','Binocolo','binoculars','Missione spionaggio in corso.',0,4800),
 row('lou','radio','Walkie-talkie','radio','Centrale, qui Lou. Passo.',1,4400),
 row('lou','training','Manuale di formazione','read','Prima la formazione, poi la missione!',2,4800)
];
export const DESK_PROP_BY_ACTION=Object.fromEntries(DESK_PROPS.map(p=>[p.action,p]));
export const DESK_ACTIONS=DESK_PROPS.map(p=>p.action);
// Desktop width 2.43m and depth 1.008m after the room's authored scaling.
// Leave independent gaps for the monitor stands, keyboard, mouse and mission note.
export const DESK_SLOTS=[[-1.02,.16],[1.00,.24],[1.01,-.04]];

