// Original, local office vignettes. Times are seconds, coordinates match the existing floor plan.
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t;
const angle=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
const wrap=(t,period)=>((t%period)+period)%period;
const path=[[9.18,6.53],[10.44,6.65],[10.68,7.77],[11.68,8.35],[12.10,8.74],[12.60,8.74]];
function route(points,u){const lengths=points.slice(1).map((b,i)=>Math.hypot(b[0]-points[i][0],b[1]-points[i][1])),total=lengths.reduce((a,b)=>a+b,0);let d=clamp(u)*total,i=0;while(i<lengths.length-1&&d>lengths[i])d-=lengths[i++];const a=points[i],b=points[i+1],f=clamp(d/lengths[i]);return {x:mix(a[0],b[0],f),z:mix(a[1],b[1],f),yaw:angle(a,b),moving:true,kind:'walk',seated:false};}
export const MARTA_LINES=['Quel contratto è mio.','Ora chiedo riassegnazione.','Adesso vedono…','Me lo faccio restituire.','Anche se dicono che è loro, sarà mio.','Non finisce qui. Quel contratto torna a me.'];
export const MARTA_CYCLE=34;
export function martaStage(seconds){const t=wrap(seconds,MARTA_CYCLE),cycle=Math.floor(seconds/MARTA_CYCLE);
 if(t<12){const slot=t>=1.2&&t<3.6?0:t>=6&&t<8.4?1:-1;const i=(cycle*2+Math.max(0,slot))%MARTA_LINES.length;return {x:path[0][0],z:path[0][1],yaw:Math.PI,kind:'mirror',seated:false,cue:slot<0?null:{key:cycle+':'+slot,line:MARTA_LINES[i],voice:i}};}
 if(t<17.5)return route(path,(t-12)/5.5);
 if(t<19)return {x:12.60,z:8.74,yaw:-Math.PI/2,kind:'sit',seated:true};
 if(t<27)return {x:12.60,z:8.74,yaw:-Math.PI/2,kind:'sit',seated:true};
 if(t<28.1)return {x:12.60,z:8.74,yaw:-Math.PI/2,kind:'stand',seated:false};
 return route([...path].reverse(),(t-28.1)/5.9);
}
export const MEETING_CYCLE=24;
export const MEETING_CUES=[{at:2,end:6,speaker:'fra',line:'Guardate qui, vi faccio vedere una cosa.'},{at:8,end:12,speaker:'mirko',line:'Aspetta, torna alla slide di prima.'},{at:13,end:17,speaker:'andre',line:'Sì, adesso è più chiaro!'},{at:18,end:22,speaker:'fra',line:'Esatto, è proprio questo il punto.'}];
export function meetingStage(seconds){const t=wrap(seconds,MEETING_CYCLE),round=Math.floor(seconds/MEETING_CYCLE);const cue=MEETING_CUES.find(c=>t>=c.at&&t<c.end);const turn=t<2?0:t<6?1:t<9?2:t<13?3:t<18?4:t<22?5:6;
 // Fra strolls along the cleared front aisle without crossing the table.
 const pts=[[0,13.50,2.38],[3,13.50,2.38],[6,15.85,2.38],[9,15.85,2.38],[12,16.75,2.38],[15,16.75,2.38],[19,14.4,2.38],[22,13.5,2.38],[24,13.5,2.38]];
 let j=0;while(j<pts.length-2&&t>pts[j+1][0])j++;const a=pts[j],b=pts[j+1],u=clamp((t-a[0])/(b[0]-a[0])),f=u*u*(3-2*u),x=mix(a[1],b[1],f),z=mix(a[2],b[2],f),walking=Math.abs(b[1]-a[1])>.1&&u>.05&&u<.95;
 const pointing=!walking&&((t>=6&&t<7.7)||(t>=14&&t<15));
 return {t,screen:t>=2&&t<21?1+(Math.floor((t-2)/6)%3):0,cue:cue?{...cue,key:round+':'+cue.speaker+':'+cue.at}:null,fra:{x,z,yaw:walking?Math.sign(b[1]-a[1])*Math.PI/2:pointing?Math.atan2(15-x,.3-z):Math.atan2(15-x,5.1-z),moving:walking,pointing},turn};
}
export const STAGED_NPCS={marta:{x:9.18,z:6.53,yaw:Math.PI},mike:{x:14.40,z:10.85,yaw:Math.PI/2},fra:{x:13.50,z:2.38,yaw:0},mirko:{x:12.85,z:4.95,yaw:Math.PI/2,seated:true},andre:{x:17.15,z:4.95,yaw:-Math.PI/2,seated:true}};
