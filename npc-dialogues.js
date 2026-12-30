// Original, fictional office caricatures. Generic guests are placeholders
// until their individual names, photos and personalities arrive.
export const NPC_NAMES={carla:'Carla',pau:'Francesca Pau',marta:'Marta',mike:'Mike',fra:'Fra',mirko:'Mirko',andre:'Andre',cleaner1:'Inserviente bionda',cleaner2:'Inserviente castana'};
export const SOCIAL_ACTIONS=[['talk','Parla'],['insult','Insulta'],['socialhug','Abbraccia']];
export const SELF_ACTIONS=[['dance','Balla'],['cry','Piangi'],['cheer','Esulta']];
export const NPC_LINES={
 marta:{talk:['Quel contratto è mio, non ci sono dubbi!','Ora chiedo riassegnazione.','Adesso vedono, me lo faccio restituire.','Anche se dicono che è loro, alla fine sarà mio!','L’avevo visto prima io!','Io quel contratto non lo lascio a nessuno.','Non finisce qui, tra poco torno a chiedere!'],insult:['Ma io sto solo chiedendo riassegnazione!','Se il contratto è mio, cosa dovrei fare?','Tu ridi, ma io me lo faccio restituire!','Ne riparliamo quando mi avranno riassegnato il contratto.','Adesso non farmi perdere tempo, devo chiedere la riassegnazione!'],socialhug:['Aspetta, non rovinarmi il trucco!','Grazie, ma il contratto resta mio.','Piano, mi sono appena sistemata!']},
 mike:{talk:['Non sto mangiando, eh.','Non hai visto niente.'],insult:['Fammi finire almeno questo boccone!'],socialhug:['Grazie, ma non farmi cadere lo snack!']},
 fra:{talk:['Ti faccio vedere la prossima slide.','Facciamo il punto della situazione.'],insult:['Aspetta, non ho neanche finito!'],socialhug:['Va bene, poi riprendiamo la riunione.']},
 mirko:{talk:['Aspetta, stavo seguendo la presentazione.'],insult:['Un attimo, non riesco a sentire Fra!'],socialhug:['Grazie!']},
 andre:{talk:['Fra sta spiegando una cosa importante.'],insult:['Dai, dopo ne parliamo!'],socialhug:['Che gentile!']},
 carla:{
  talk:['Oggi è il mio unico giorno lavorativo del mese. Sono già esausta.','Premere quel pulsante comporta delle responsabilità enormi.','Non posso fare tutto io, ragazze!','Ho lavorato già il mese scorso. Non capisco questa insistenza.','Quest’anno ho premuto ben dodici pulsanti. Direi che mi merito una vacanza.','Il mio contratto non prevede due pressioni nello stesso mese.','Scusami, ma sono in pausa. Ho iniziato la pausa il primo del mese.'],
  insult:['Ma come ti permetti? Con tutto quello che faccio per voi!','La prossima volta il pulsante te lo premi da sola!','È evidente che non hai idea del mio carico di lavoro.','Adesso, per lo stress, dovrò prendermi altri trenta giorni di riposo.'],
  socialhug:['Finalmente qualcuno che riconosce i miei sacrifici!','Ne avevo proprio bisogno. È stato un mese durissimo.','Grazie, cara. Anche abbracciare è faticoso, però.']
 },
 pau:{
  enter:['Ciao ciccine!','Buongiorno ciccine, tutto sotto controllo!','Eccovi, ciccine! Stavo proprio aspettando un aggiornamento dal marketing.'],
  exit:['A presto, ciccine!','Vi aggiorno io, ciccine!','Tranquille ciccine, ho già segnalato tutto.'],
  talk:['Ciccine, il marketing ci sta già lavorando.','La risposta la so, ma preferisco che ve la dia direttamente il marketing.','Non vorrei anticiparvi informazioni che sono già in fase di comunicazione.','Chiedete direttamente a Sofia, così verifichiamo se ha capito.','Ciccine, è stato semplicemente un errore di comunicazione.','Non è che non lo sappia, è che preferisco avere un’ulteriore conferma.','Il marketing è già all’opera. Non so esattamente su cosa, ma è all’opera.','Ciccine, vi confermo che siamo in attesa di una conferma.','Non c’è nessun problema. C’è solo una criticità che dobbiamo ancora identificare.','Ora segnalo al marketing, ciccine.'],
  insult:['Ciccine, questi toni non aiutano la comunicazione.','Ma perché ve la prendete con me? Avete parlato con Sofia?','Evidentemente il marketing non vi ha comunicato correttamente la situazione.','Segnalerò anche questo al marketing.','Sicuramente Sofia vi ha spiegato male qualcosa.'],
  socialhug:['Ma che carine le mie ciccine!','Finalmente un’interazione senza errori di comunicazione!','Che bello, ciccine! Lo comunicherò anche al marketing.','Questo sì che è fare squadra, ciccine!'],
  sofia:['Ah, Sofia. Immaginavo.','Sofia, cosa hai combinato stavolta?','Non so ancora cosa sia successo, ma sicuramente c’entri tu.','Sofia, ne parleremo in separata sede.','Ecco da dove nasce l’errore di comunicazione!','Ciccine, tranquille. Ho individuato la causa del problema.','Sofia, per favore, non comunicare più niente.'],
  explosion:['SOFIAAAA!! SON SICURA CHE È COLPA TUA!!']
 }
};
const generic={talk:['Ciao! Come va?','Finalmente una pausa!'],insult:['Ehi! Ma che modi sono?','Oh, calma!'],socialhug:['Che carina!','Grazie!']};
const cleanerSpeech={
 cleaner1:{kicknpc:['ZRAK! Vrash-ték! SOLDI!'],talk:['Zrék talúm, vrak-shé… SOLDI! Krr-véla.','Naxú kri-vrax, soldi? Zhrum talék!','Shkélu bráx, zrévi trak-soldi.'],insult:['Zrakka! Vréki, Soldi! Xalúm zrek!','Krash-velé, soldi! Zhrak takru!'],socialhug:['Mrravék! Zli-vásh… soldi?','Vrélu trásk, shzha, soldi!']},
 cleaner2:{kicknpc:['TZIII! Zrek-tzák! SOLDI!'],talk:['Tzí-tzá, vlek-shuu! SOLDI! Nixára!','Krik-telé, zhum-vrí… soldi?','Zélix, prrá-vra, soldi! Tzík!'],insult:['Tzá-shk! Vríx, soldi! Krék!','Zzrék! Tzalú, soldi, tzú!'],socialhug:['Zzli-vrí! Tralék, soldi!','Kri-kri, zhum! Soldi?']},
};
const cleanerPaid={kicknpc:['Ehi! Ma che fai?!','Ahi! Ma sei matta?!'],talk:['Sì, adesso vi capisco!','Eccomi, adesso possiamo parlare.'],insult:['Adesso ho capito!','Aspetta un momento.'],socialhug:['Grazie!','Che gentile!']};
const last=new Map();
export function npcLine(id,kind,role,paid=false){
 const special=id==='pau'&&role==='sofia'&&['talk','insult','socialhug','enter'].includes(kind),key=id+':'+(special?'sofia':kind);
 const lines=(cleanerSpeech[id]?(paid?cleanerPaid[kind]:cleanerSpeech[id][kind]):NPC_LINES[id]?.[special?'sofia':kind])??generic[kind]??['Ciao!'];
 let n=Math.floor(Math.random()*lines.length);if(lines.length>1&&n===last.get(key))n=(n+1)%lines.length;
 last.set(key,n);return lines[n];
}
export function encodeSocial(gesture,target){return target?'social:'+gesture+':'+target:gesture;}
export function decodeSocial(value){
 const match=/^social:(talk|insult|socialhug|kicknpc):(carla|pau|marta|mike|fra|mirko|andre|guest[1-5]|cleaner[12]|alice|sofia|annalisa|michela|elisabetta|federica|lou)$/.exec(value||'');
 return match&&(match[1]!=='kicknpc'||/^cleaner[12]$/.test(match[2]))?{gesture:match[1],target:match[2]}:null;
}
