import {RELAX_LAYOUT,sofaSpots} from './relax-layout.js';
// Shared room finale: server and client use the same timing and permissions.
// A real MP4 will be installed at src and its measured duration filled in.
// Until then the final animated scene returns to free play, never a fake film.
export const FINAL_VIDEO={src:'./assets/finale/sofia.mp4',durationMs:0};
export const RELAX_WAIT_MS=90000;
export const GOSSIP_END_MS=22000;
export const RELAX_INTRO_MS=18000;
export const FINAL_ROLES=['alice','sofia','annalisa','michela','elisabetta','federica','lou'];
export const FINAL_HOSTS=['alice','sofia'];
export const BAR=RELAX_LAYOUT.bar;
export const GOSSIP=[
 {key:'gossip-1',speaker:'cleaner1',start:2800,end:8200,line:'Hai visto? Roby ha aperto un bar in sala relax. Ci mancava pure questa.'},
 {key:'gossip-2',speaker:'cleaner2',start:8500,end:14700,line:'Eh, con quello stipendio da fame, gli tocca pure un secondo lavoro.'},
 {key:'gossip-3',speaker:'cleaner1',start:15000,end:21600,line:'E quelle Dive hanno appena preso i soldi… vedrai che corrono subito a farsi servire.'}
];
export const SOFIA_LINE='Dive, accomodatevi sul divano. Oggi offro io!';
const clamp=(v)=>Math.max(0,Math.min(1,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
const yaw=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
export function finaleEligible(salaryAt,now,allInRelax){
 if(!Number.isFinite(salaryAt)||salaryAt<=0)return false;
 const elapsed=now-salaryAt;
 return elapsed>=RELAX_WAIT_MS||(elapsed>=GOSSIP_END_MS&&allInRelax);
}
export function gossipCue(ms){return GOSSIP.find(q=>ms>=q.start&&ms<q.end)||null}
export function cleanerMeetingPose(id,ms){
 if(ms<0||ms>=GOSSIP_END_MS)return null;
 const side=id==='cleaner1'?-1:1,from=[10+side*1.25,12.05],to=[10+side*.48,10.96],u=ease(ms/2600);
 return {zone:'carla',x:lerp(from[0],to[0],u),z:lerp(from[1],to[1],u),heading:ms<2600?yaw(from,to):side<0?Math.PI/2:-Math.PI/2,mode:ms<2600?'walk':'idle',phase:ms/1000,cartX:10+side*1.65,cartZ:12.15,cartHeading:Math.PI};
}
export function videoPosition(row,now,duration=FINAL_VIDEO.durationMs){
 if(!row)return 0;
 return Math.max(0,Math.min(duration,row.position_ms+(row.playing?Math.max(0,now-row.updated_at):0)));
}
export function finaleSnapshot(row,now,duration=FINAL_VIDEO.durationMs){
 if(!row)return null;
 const videoAt=row.start_at+RELAX_INTRO_MS,position=videoPosition(row,now,duration);
 return {startAt:row.start_at,videoAt,positionMs:position,playing:!!row.playing,finished:now>=videoAt&&position>=duration,hasVideo:duration>0};
}
export function relaxSlots(sofas=RELAX_LAYOUT.sofas){
 const order=['alice','annalisa','michela','elisabetta','federica','lou','sofia'],spots=sofaSpots(sofas[0]);
 return FINAL_ROLES.map(role=>({...spots[order.indexOf(role)],role}));
}
function route(points,u){
 const lens=points.slice(1).map((b,i)=>Math.hypot(b[0]-points[i][0],b[1]-points[i][1])),total=lens.reduce((a,b)=>a+b,0);let remaining=clamp(u)*total;
 for(let i=0;i<lens.length;i++){if(remaining<=lens[i]||i===lens.length-1){const a=points[i],b=points[i+1],f=lens[i]?clamp(remaining/lens[i]):1;return {x:lerp(a[0],b[0],f),z:lerp(a[1],b[1],f),heading:yaw(a,b)}}remaining-=lens[i]}
 return {x:points.at(-1)[0],z:points.at(-1)[1],heading:0};
}
export function relaxPose(role,ms,slots){
 const i=FINAL_ROLES.indexOf(role),slot=slots[i],t=ms/1000;
 const arrival=[[6.76,8.05],[13.47,8.48],[7.49,6.96],[8.22,6.70],[8.95,7.02],[9.68,6.73],[10.41,6.98]][i],destination=[slot.x,slot.z],approach=[slot.approachX,slot.approachZ],aisle=11.05;
 if(role==='sofia'){
  const counter=[BAR.frontX,BAR.frontZ],table=[RELAX_LAYOUT.table.x+RELAX_LAYOUT.table.w/2+.5,RELAX_LAYOUT.table.z];
  if(t<6.4)return {x:counter[0],z:counter[1],heading:t<4.8?-1.15:Math.PI,action:'',tray:t>=5.6?'hand':'bar'};
  if(t<10.7)return {...route([counter,[11.30,8.60],table],ease((t-6.4)/4.3)),action:'walk',tray:'hand'};
  if(t<12)return {x:table[0],z:table[1],heading:-Math.PI/2,action:'',tray:t<11.1?'hand':'table'};
  if(t<15.8)return {...route([table,[aisle,6.65],[slot.approachX,6.65],approach,destination],ease((t-12)/3.8)),action:'walk',tray:'table'};
  return {x:slot.x,z:slot.z,heading:slot.heading,action:'sit',tray:'table'};
 }
 const order=['alice','annalisa','michela','elisabetta','federica','lou'].indexOf(role),start=4.8+order*.36,end=start+(role==='alice'?3.1:1.55);
 if(t<start)return {x:arrival[0],z:arrival[1],heading:yaw(arrival,[BAR.frontX,BAR.frontZ]),action:''};
 if(t<end)return {...route([arrival,approach,destination],ease((t-start)/(end-start))),action:'walk'};
 return {x:slot.x,z:slot.z,heading:slot.heading,action:'sit'};
}
