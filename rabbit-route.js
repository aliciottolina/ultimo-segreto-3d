// One continuous deterministic itinerary for all clients and the server.
// Reuse the collision-tested office passages; each visit crosses a real door.
import {CLEANER_VISITS} from './cleaners.js';
import {OFFICE_DOORS} from './data.js';
export const RABBIT_SPEED=1.32;
export const RABBIT_CAPTURE_RADIUS=1.65;
const HOP_MS=570;
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const wrap=(v,m)=>((v%m)+m)%m;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const RABBIT_VISITS=CLEANER_VISITS.map((visit,i)=>{
 const points=visit.points.map(p=>p.slice()),markers=[0];
 const prev=CLEANER_VISITS[(i+CLEANER_VISITS.length-1)%CLEANER_VISITS.length].zone,next=CLEANER_VISITS[(i+1)%CLEANER_VISITS.length].zone;
 const entry=OFFICE_DOORS[visit.zone].find(d=>d.to===prev),exit=OFFICE_DOORS[visit.zone].find(d=>d.to===next);
 if(entry)points[0]=[entry.x,entry.z];if(exit)points[points.length-1]=[exit.x,exit.z];
 for(let k=1;k<points.length;k++)markers.push(markers.at(-1)+dist(points[k-1],points[k]));
 const length=markers.at(-1),pauseIndex=visit.zone==='dive'?3:visit.pause>=0?visit.pause:(visit.zone==='hall'&&points.length>=4?1:-1);
 const pauseAt=pauseIndex<0?Infinity:markers[pauseIndex]/RABBIT_SPEED*1000;
 const restMs=Number.isFinite(pauseAt)?(visit.zone==='dive'?14000:visit.zone==='hall'?2100:4200+(i%3)*400):0;
 return {zone:visit.zone,points,markers,length,pauseAt,restMs,duration:length/RABBIT_SPEED*1000+restMs};
});
export const RABBIT_CYCLE=RABBIT_VISITS.reduce((sum,v)=>sum+v.duration,0);
function along(v,s){
 s=clamp(s,0,v.length);
 let i=v.markers.findIndex((m,j)=>j>0&&m>=s);if(i<1)i=v.points.length-1;
 const a=v.points[i-1],b=v.points[i],f=(s-v.markers[i-1])/(v.markers[i]-v.markers[i-1]);
 return {x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,heading:Math.atan2(b[0]-a[0],b[1]-a[1])};
}
function roomOffset(room){let h=0;for(const c of String(room??''))h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;return h%Math.floor(RABBIT_CYCLE);}
export function sampleRabbit(ms,room='',boardAt=0){
 // The first shared notice starts the search with the rabbit in an open
 // aisle near the board. Thereafter it follows the normal office-wide circuit.
 const elapsed=wrap(boardAt>0?Math.max(0,ms-boardAt)+RABBIT_VISITS[0].pauseAt:ms+roomOffset(room),RABBIT_CYCLE);
 let t=elapsed,index=0;while(index<RABBIT_VISITS.length-1&&t>=RABBIT_VISITS[index].duration)t-=RABBIT_VISITS[index++].duration;
 const v=RABBIT_VISITS[index],rest=t>=v.pauseAt&&t<v.pauseAt+v.restMs;
 const travel=rest?v.pauseAt:t-(t>=v.pauseAt+v.restMs?v.restMs:0);
 const s=clamp(travel*RABBIT_SPEED/1000,0,v.length),p=along(v,s);
 const before=along(v,s-.13),after=along(v,s+.13);
 const heading=dist([before.x,before.z],[after.x,after.z])>.0001?Math.atan2(after.x-before.x,after.z-before.z):p.heading;
 const phase=wrap(travel,HOP_MS)/HOP_MS;
 // Land gently both at interior pauses and before crossing a doorway.
 const nearEnd=Math.min(1,s/.30,(v.length-s)/.30);
 const nearPause=Number.isFinite(v.pauseAt)?Math.min(1,Math.abs(travel-v.pauseAt)/240):1;
 const hop=rest?0:Math.pow(Math.sin(Math.PI*phase),1.25)*.16*Math.max(0,Math.min(nearEnd,nearPause));
 return {zone:v.zone,x:p.x,z:p.z,heading,hop,phase,rest,clock:elapsed,visit:index};
}
// The backend uses the same path, with a small backward tolerance for actual
// heartbeat and request latency. The client never supplies rabbit coordinates.
export function rabbitCatchable(room,zone,x,z,ms,radius=1.98,latencyMs=1350,boardAt=0){
 for(let ago=0;ago<=latencyMs;ago+=150){const p=sampleRabbit(ms-ago,room,boardAt);if(p.zone===zone&&Math.hypot(x-p.x,z-p.z)<=radius)return true;}
 return false;
}
