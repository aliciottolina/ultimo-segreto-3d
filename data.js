const R=[
{id:'alice',name:'Alice',tag:'Regina di Excel',color:'#b671c7',pos:53,desk:[3,10],front:[140,610,270,995],back:[517,608,644,995],q:'Sul file stipendi ci sono 6 righe con 4 bonifici ciascuna. Quanti bonifici deve elaborare Carla?',options:['20','24','28'],answer:'24',icon:'▦'},
{id:'sofia',name:'Sofia',tag:'TL del caos',color:'#b9764d',pos:53,desk:[8,10],front:[138,607,300,995],back:[525,608,655,995],q:'La TL del caos non può riparare il sistema senza il suo carburante ufficiale. Quale parola sblocca il terminale?',options:['Tisana','Caffè','Acqua'],answer:'caffe',icon:'☕'},
{id:'annalisa',name:'Annalisa',tag:'La bomba di Brindisi',color:'#e5716b',pos:54,desk:[13,10],front:[137,638,269,1004],back:[527,638,659,1004],q:'Il complotto del giorno: non sono una leva né una maniglia. Carla mi preme e partono i bonifici. Come mi chiamo?',options:['Bottone','Tastiera','Mouse'],answer:'bottone',icon:'♟'},
{id:'michela',name:'Miki',tag:'La diva leale',color:'#bd86d0',pos:57,desk:[17,10],front:[151,671,292,1023],back:[548,671,690,1023],q:'Nel cestino di Miki ci sono un coniglio bianco, uno marrone e uno grigio. Quante paia di orecchie deve contare il sistema?',options:['2','3','6'],answer:'3',icon:'♡'},
{id:'elisabetta',name:'Elisabetta',tag:'Podcaster sarda',color:'#c76e93',pos:54,desk:[3,5.6],front:[145,658,272,1011],back:[522,658,650,1011],q:'Decifra il titolo del podcast segreto: A M I Z I C I A. Riordina le lettere.',answer:'amicizia',icon:'♫'},
{id:'federica',name:'Federica',tag:'La mamma del gruppo',color:'#dc8fb1',pos:53,desk:[17,5.6],front:[142,619,274,1000],back:[532,619,665,1000],q:'Per scegliere una voce nel menu dei bonifici il comando corretto è…',options:['Elimina','Seleziona','Annulla'],answer:'seleziona',icon:'♥'},
{id:'lou',name:'Lou',tag:'L’infiltrata',color:'#b76e80',pos:54,desk:[8,5.6],front:[135,625,269,1006],back:[545,625,655,1006],q:'Organizzazione prima di tutto! I tre step sono 1. Controlla, 2. Approva, 3. Invia. Digita le cifre nell’ordine corretto.',answer:'123',icon:'✓'}
];
const OFFICE_ZONES={dive:'DIVE ROOM',hall:'DISIMPEGNO',carla:'CARLA ROOM',boss:'BOSS ROOM',room3:'STANZA 3',room4:'STANZA 4',room5:'STANZA 5'};
const OFFICE_DOORS={
 dive:[{id:'door-hall',to:'hall',name:'DISIMPEGNO',x:10,z:17.1,side:'front',ax:10,az:15.8}],
 hall:[{id:'door-dive',to:'dive',name:'DIVE ROOM',x:10,z:17.1,side:'front',ax:10,az:15.8},{id:'door-carla',to:'carla',name:'CARLA ROOM',x:3.6,z:0,side:'back',ax:3.6,az:1.55},{id:'door-boss',to:'boss',name:'BOSS ROOM',x:10,z:0,side:'back',ax:10,az:1.55},{id:'door-room3',to:'room3',name:'STANZA 3',x:16.4,z:0,side:'back',ax:16.4,az:1.55},{id:'door-room4',to:'room4',name:'STANZA 4',x:0,z:8.5,side:'left',ax:1.55,az:8.5},{id:'door-room5',to:'room5',name:'STANZA 5',x:20,z:8.5,side:'right',ax:18.45,az:8.5}],
};
for(const z of ['carla','boss','room3','room4','room5'])OFFICE_DOORS[z]=[{id:'door-hall',to:'hall',name:'DISIMPEGNO',x:10,z:17.1,side:'front',ax:10,az:15.8}];

export {R, OFFICE_ZONES, OFFICE_DOORS};
