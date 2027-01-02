import {RELAX_LAYOUT,sofaSpots} from './relax-layout.js?v=247';
// Shared room finale: server and client use the same timing and permissions.
// A real MP4 will be installed at src and its measured duration filled in.
// Until then the final animated scene returns to free play, never a fake film.
export const FINAL_VIDEO={src:'./assets/finale/sofia.mp4',durationMs:0};
export const RELAX_WAIT_MS=90000;
export const GOSSIP_END_MS=22000;
export const RELAX_INTRO_MS=27800;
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
 const order=['alice','annalisa','michela','elisabetta','federica','lou','sofia'],spots=sofas.flatMap(sofaSpots);
 return FINAL_ROLES.map(role=>({...spots[order.indexOf(role)],role}));
}
function route(points,u){
 const lens=points.slice(1).map((b,i)=>Math.hypot(b[0]-points[i][0],b[1]-points[i][1])),total=lens.reduce((a,b)=>a+b,0);let remaining=clamp(u)*total;
 for(let i=0;i<lens.length;i++){if(remaining<=lens[i]||i===lens.length-1){const a=points[i],b=points[i+1],f=lens[i]?clamp(remaining/lens[i]):1;return {x:lerp(a[0],b[0],f),z:lerp(a[1],b[1],f),heading:yaw(a,b)}}remaining-=lens[i]}
 return {x:points.at(-1)[0],z:points.at(-1)[1],heading:0};
}
export function relaxPose(role,ms,slots){
 const i=FINAL_ROLES.indexOf(role),slot=slots[i],t=ms/1000;
 const destination=[slot.x,slot.z],approach=[slot.approachX,slot.approachZ],arrival=role==='sofia'?[BAR.frontX,BAR.frontZ]:approach;
 if(role==='sofia'){
  const counter=[BAR.frontX,BAR.frontZ],table=[RELAX_LAYOUT.table.x+RELAX_LAYOUT.table.w/2+.5,RELAX_LAYOUT.table.z];
  if(t<6.4)return {x:counter[0],z:counter[1],heading:t<4.8?0:Math.PI,action:'',tray:t>=5.6?'hand':'bar'};
  if(t<10.7)return {...route([counter,[9.18,BAR.frontZ],[9.18,RELAX_LAYOUT.table.z],table],ease((t-6.4)/4.3)),action:'walk',tray:'hand'};
  if(t<12)return {x:table[0],z:table[1],heading:-Math.PI/2,action:'',tray:t<11.1?'hand':'table'};
  // Walk around the table and keep clear of the legs of the seated group.
  if(t<15.9)return {...route([table,[table[0],8.91],[slot.approachX,8.91],approach],ease((t-12)/3.9)),action:'walk',tray:'table'};
  if(t<16.55){const from=yaw([slot.approachX,8.91],approach),delta=Math.atan2(Math.sin(slot.heading-from),Math.cos(slot.heading-from));return {x:approach[0],z:approach[1],heading:from+delta*ease((t-15.9)/.65),action:'',tray:'table'};}
  if(t<17.7){const u=ease((t-16.55)/1.15);return {x:lerp(approach[0],destination[0],u),z:lerp(approach[1],destination[1],u),heading:slot.heading,action:'walk',tray:'table'};}
  return {x:slot.x,z:slot.z,heading:slot.heading,action:'sit',tray:'table'};
 }
 // The official invitation is visible until 6.4s. Only then turn towards
 // the television and take a short step back towards the assigned cushion.
 const order=['alice','annalisa','michela','elisabetta','federica','lou'].indexOf(role),start=6.55+order*.46,turnEnd=start+.65,end=turnEnd+1.15;
 const initialYaw=yaw(arrival,[BAR.frontX,BAR.frontZ]);
 const deltaYaw=Math.atan2(Math.sin(slot.heading-initialYaw),Math.cos(slot.heading-initialYaw));
 if(t<start)return {x:arrival[0],z:arrival[1],heading:initialYaw,action:''};
 if(t<turnEnd)return {x:arrival[0],z:arrival[1],heading:initialYaw+deltaYaw*ease((t-start)/.65),action:''};
 if(t<end){const u=ease((t-turnEnd)/(end-turnEnd));return {x:lerp(approach[0],destination[0],u),z:lerp(approach[1],destination[1],u),heading:slot.heading,action:'walk'};}
 return {x:slot.x,z:slot.z,heading:slot.heading,action:'sit'};
}

// Pure camera schedule shared with test code. Coordinates match the approved
// elevated diagonal shot. Portrait uses a wider lens, never letterboxing.
export function relaxCameraPose(seconds,aspect=16/9){
 const screen=RELAX_LAYOUT.screen;
 const wide={pos:[10.65,3.10,6.20],aim:[6.70,1.30,10.00],zoom:Math.min(.86,.88*aspect)};
 if(seconds<6.4)return {pos:[10.35,2.35,7.35],aim:[BAR.x-.25,1.37,BAR.z+.38],zoom:Math.min(1,.73*Math.max(1,aspect))};
 if(seconds<19.8)return wide; // Sofia sits at 17.7s; hold the entire group after that.
 const u=ease((seconds-19.8)/8);
 const endZoom=.98,tanY=Math.tan(24*Math.PI/180)/endZoom;
 // Frame the actual inner display edge-to-edge on either screen orientation.
 const d=Math.min((screen.h-.09)/(2*tanY),(screen.w-.09)/(2*tanY*aspect))*.96;
 const end=[screen.x,screen.y,screen.z-.066-d],aim=[screen.x,screen.y,screen.z-.066];
 return {pos:wide.pos.map((v,i)=>lerp(v,end[i],u)),aim:wide.aim.map((v,i)=>lerp(v,aim[i],u)),zoom:lerp(wide.zoom,endZoom,u)};
}
