import assert from 'node:assert/strict';
import {officeLayout} from './office-layout.js';
import {ROOM_SIZES,OFFICE_DOORS,R} from './data.js';
import {RELAX_LAYOUT as L,ROBY_STAGE,diningSeats} from './relax-layout.js';
import {relaxSlots,relaxPose,FINAL_ROLES} from './finale.js';
import {TEST_STAGES} from './room-modes.js';
import {MISSION_OBJECTS} from './mission-objects.js';
const geom=officeLayout('room4',R),obs=geom.obstacles,[w,d]=ROOM_SIZES.room4;
const bar={x:L.bar.x,z:L.bar.z,w:L.bar.w+.12,d:L.bar.d},roby={x:ROBY_STAGE.bar.x,z:ROBY_STAGE.bar.z,w:.65,d:.65};
assert(L.window.hi-L.window.lo>w*.90,'panoramic window spans nearly the full rear wall');
assert(L.screen.z>8.55+d/2-.20,'TV is on the wall opposite the glass');
assert(Math.cos(L.sofas[0].yaw)>.98,'main sofa faces new TV');
assert(L.bar.z-L.bar.d/2>8.55-d/2&&L.bar.z+L.bar.d/2<L.sofas[0].z-.56,'bar behind the main sofa');
assert(L.dining.z-L.kitchen.z<3,'dining table near kitchen');

const inside=(x,z)=>Math.abs(x-10)<w/2-.45&&Math.abs(z-8.55)<d/2-.5;
const collision=(x,z,list=obs)=>list.find(o=>Math.abs(x-o.x)<o.w/2+.24&&Math.abs(z-o.z)<o.d/2+.24);
function clear(x,z,label,list=obs){assert(inside(x,z),label+' out of room');assert(!collision(x,z,list),label+' collision '+JSON.stringify(collision(x,z,list)))}
const stage=TEST_STAGES.room4;const door=OFFICE_DOORS.room4[0];clear(door.ax,door.az,'entrance');
for(const [i,[x,z]] of [stage.spawn,...stage.crowd].entries())clear(x,z,'test player '+i,[...obs,bar,roby]);
const slots=relaxSlots();assert.equal(slots.length,7);assert.equal(new Set(slots.map(s=>s.x+','+s.z)).size,7);
assert.equal(slots.filter(s=>s.heading===0).length,4);assert.equal(slots.filter(s=>s.heading===Math.PI/2).length,3);
for(const s of slots)clear(s.approachX,s.approachZ,'seat '+s.role);
for(const item of MISSION_OBJECTS.filter(q=>q.zone==='room4'))clear(item.ax,item.az,item.name);
const chairs=diningSeats();
assert.equal(chairs.length,6);assert.equal(chairs.filter(c=>c.roby).length,1);
for(const c of chairs)clear(c.approachX,c.approachZ,'dining approach '+c.row+c.col);
assert.equal(chairs.find(c=>c.roby).x,ROBY_STAGE.seat.x);
assert.equal(chairs.find(c=>c.roby).z,ROBY_STAGE.seat.z);
assert(L.sofas.every(s=>['#a93076','#bb468b'].includes(s.color)));
clear(L.coffee.machineX,L.coffee.z+.95,'lounge coffee approach');
clear(L.bar.frontX,L.bar.frontZ,'bar',[...obs,bar,roby]);
for(const id of FINAL_ROLES){const s=slots.find(q=>q.role===id);const seatObstacle=obs.find(o=>Math.abs(s.x-o.x)<o.w/2&&Math.abs(s.z-o.z)<o.d/2);
 assert(seatObstacle,'seat belongs to sofa');
 for(let t=0;t<=18000;t+=100){const p=relaxPose(id,t,slots);assert(inside(p.x,p.z),id+' path outside');
 const inOwnSofa=collision(p.x,p.z,[seatObstacle]);if(inOwnSofa)assert(Math.hypot(s.x-p.x,s.z-p.z)<1.02,id+' enters wrong part of seat');
 assert(!collision(p.x,p.z,[...obs.filter(o=>o!==seatObstacle),bar,roby]),id+' path obstruction t='+t+' '+JSON.stringify(p)+' '+JSON.stringify(collision(p.x,p.z,[...obs.filter(o=>o!==seatObstacle),bar,roby])));
 }
 const end=relaxPose(id,18000,slots);assert.equal(end.action,'sit');assert.equal(end.x,s.x);assert.equal(end.z,s.z);
}
console.log('PASS: enlarged room, door, 7 distinct seats, test crowd, mission targets, dining approaches and all 7 finale paths.');console.log(obs);
