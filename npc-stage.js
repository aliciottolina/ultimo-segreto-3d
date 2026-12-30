import {ROBY_STAGE} from './relax-layout.js?v=162';
export function robyStage(paid){return paid?ROBY_STAGE.bar:ROBY_STAGE.seat;}
// Original, local office vignettes. Times are seconds, coordinates match the existing floor plan.
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t;
const angle=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
const wrap=(t,period)=>((t%period)+period)%period;
const path=[[9.18,6.53],[10.44,6.65],[10.68,7.77],[11.68,8.35],[12.10,8.74],[12.60,8.74]];
function route(points,u){const lengths=points.slice(1).map((b,i)=>Math.hypot(b[0]-points[i][0],b[1]-points[i][1])),total=lengths.reduce((a,b)=>a+b,0);let d=clamp(u)*total,i=0;while(i<lengths.length-1&&d>lengths[i])d-=lengths[i++];const a=points[i],b=points[i+1],f=clamp(d/lengths[i]);return {x:mix(a[0],b[0],f),z:mix(a[1],b[1],f),yaw:angle(a,b),moving:true,kind:'walk',seated:false};}
export const MARTA_LINES=['Quel contratto è mio.','Ora chiedo riassegnazione.','Adesso vedono…','Me lo faccio restituire.','Anche se dicono che è loro, sarà mio.','Non finisce qui. Quel contratto torna a me.'];
export const MARTA_SINK_SECONDS=60;
export const MARTA_CYCLE=83;
export function martaStage(seconds){const t=wrap(seconds,MARTA_CYCLE),cycle=Math.floor(seconds/MARTA_CYCLE);
 const sink=MARTA_SINK_SECONDS,arrive=sink+5.5,sit=arrive+1.1,rise=sit+9.5,leave=rise+1.3,close=leave+1.0,still={x:12.60,z:8.74,yaw:-Math.PI/2,seated:false};
 const ease=u=>{u=clamp(u);return u*u*(3-2*u);};
 if(t<sink){const slot=t>=1.2&&t<3.6?0:t>=18&&t<20.4?1:t>=37&&t<39.4?2:t>=53&&t<55.4?3:-1;const i=(cycle*4+Math.max(0,slot))%MARTA_LINES.length;return {x:path[0][0],z:path[0][1],yaw:Math.PI,kind:'mirror',seated:false,lid:0,cue:slot<0?null:{key:cycle+':'+slot,line:MARTA_LINES[i],voice:i}};}
 if(t<arrive)return {...route(path,(t-sink)/5.5),lid:0};
 if(t<sit)return {...still,kind:'open-toilet',lid:ease((t-arrive)/.85)};
 if(t<rise)return {...still,kind:'sit',seated:true,lid:1};
 if(t<leave)return {...still,kind:'stand',lid:1};
 return {...route([...path].reverse(),(t-leave)/(MARTA_CYCLE-leave)),lid:1-ease((t-leave)/(close-leave))};
}
// A rotating presentation of eight absurdly "brilliant" initiatives.
// Each round is a complete little exchange, not a random unrelated phrase.
export const MEETING_CYCLE=32;
export const MEETING_ROUNDS=[
 [
 ['fra','Vedete, se apportiamo questa piccola modifica, le Dive dovranno fare il doppio del lavoro.'],
 ['mirko','Mi sembra perfetto! Così gli complichiamo la vita senza cambiare il risultato.'],
 ['andre','Ottimo. E nella presentazione scriviamo: semplificazione del processo.'],
 ['fra','Geniale! Un passaggio in più per loro, una bella slide in più per noi.']
 ],
 [
 ['fra','Il sistema oggi richiede tre clic. Io propongo di portarlo a undici.'],
 ['andre','Undici? Possiamo arrivare a dodici con una conferma della conferma.'],
 ['mirko','Bellissimo. Le Dive saranno occupatissime!'],
 ['fra','Esatto. Lo chiameremo flusso di lavoro intelligente.']
 ],
 [
 ['fra','Vorrei rendere obbligatorio un nuovo modulo per ogni contratto.'],
 ['mirko','Anche quando il modulo contiene gli stessi dati del contratto?'],
 ['andre','Soprattutto in quel caso! È il nostro nuovo controllo qualità.'],
 ['fra','Perfetto. Aggiungiamo pure il riepilogo del riepilogo.']
 ],
 [
 ['fra','Cosa ne pensate di spostare ogni settimana tutti i pulsanti del gestionale?'],
 ['andre','Splendido. Appena le Dive imparano dove sono, li cambiamo di nuovo.'],
 ['mirko','Così alleniamo anche la loro capacità di adattamento!'],
 ['fra','Bravissimi. La prossima slide si chiamerà innovazione continua.']
 ],
 [
 ['fra','Ho pensato a un nuovo sistema: per ogni operazione, due approvazioni.'],
 ['mirko','E se la seconda approvazione richiedesse una prima approvazione?'],
 ['andre','Fantastico! Il lavoro diventa praticamente infinito.'],
 ['fra','Adoro questa idea. La presentiamo come maggiore rapidità.']
 ],
 [
 ['fra','Guardate il grafico. Più passaggi inseriamo, più aumenta la complessità.'],
 ['andre','Quindi, se aggiungiamo un altro passaggio, miglioriamo il grafico!'],
 ['mirko','Esattamente. Le Dive impazziranno, ma il grafico sarà bellissimo.'],
 ['fra','Questo sì che è un risultato misurabile. Approvatissimo.']
 ],
 [
 ['fra','Propongo di introdurre un aggiornamento proprio quando le Dive finiscono il turno.'],
 ['mirko','E far leggere loro un manuale di quaranta pagine il giorno dopo.'],
 ['andre','Con il nuovo aggiornamento già diverso dal manuale!'],
 ['fra','Magnifico. Finalmente una procedura davvero dinamica.']
 ],
 [
 ['fra','Il nostro obiettivo è rendere difficile anche quello che funziona perfettamente.'],
 ['andre','Mi sembra una strategia rivoluzionaria.'],
 ['mirko','Mettiamoci la parola ottimizzazione, così nessuno farà domande.'],
 ['fra','Ottimizzazione, innovazione, complessità. Direi che il progetto è un successo!']
 ]
];
const slots=[[.8,7.5],[8.2,15.1],[15.8,22.3],[23,30.2]];
export const MEETING_CUES=MEETING_ROUNDS[0].map(([speaker,line],i)=>({at:slots[i][0],end:slots[i][1],speaker,line}));
export function meetingStage(seconds){
 const t=wrap(seconds,MEETING_CYCLE),round=Math.floor(seconds/MEETING_CYCLE),lines=MEETING_ROUNDS[round%MEETING_ROUNDS.length];
 const i=slots.findIndex(([at,end])=>t>=at&&t<end),cue=i<0?null:{at:slots[i][0],end:slots[i][1],speaker:lines[i][0],line:lines[i][1],key:round+':'+i};
 // Francesco moves between his presentation turns; the seated colleagues
 // turn to follow him and reply from either side of the table.
 const pts=[[0,13.50,2.38],[7.5,13.50,2.38],[10.8,15.80,2.38],[20.7,15.80,2.38],[22.5,16.4,2.38],[30.2,16.4,2.38],[32,13.5,2.38]];
 let j=0;while(j<pts.length-2&&t>pts[j+1][0])j++;const a=pts[j],b=pts[j+1],u=clamp((t-a[0])/(b[0]-a[0])),f=u*u*(3-2*u),x=mix(a[1],b[1],f),z=mix(a[2],b[2],f),walking=Math.abs(b[1]-a[1])>.1&&u>.05&&u<.95;
 const pointing=!walking&&cue?.speaker==='fra'&&((t>2&&t<4.2)||(t>24&&t<26));
 return {t,screen:t>=.5&&t<31?1+(Math.floor((t-.5)/10.5)%3):0,cue,fra:{x,z,yaw:walking?Math.sign(b[1]-a[1])*Math.PI/2:pointing?Math.atan2(15-x,.3-z):Math.atan2(15-x,5.1-z),moving:walking,pointing},turn:i+1};
}
export const STAGED_NPCS={roby:ROBY_STAGE.seat,marta:{x:9.18,z:6.53,yaw:Math.PI},mike:{x:16.05,z:11.35,yaw:-Math.PI/2},fra:{x:13.50,z:2.38,yaw:0},mirko:{x:12.85,z:4.95,yaw:Math.PI/2,seated:true},andre:{x:17.15,z:4.95,yaw:-Math.PI/2,seated:true}};
