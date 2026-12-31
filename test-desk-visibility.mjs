import assert from 'node:assert/strict';
import {cameraObstacleBounds,deskStance,isDeskFront,deskApproachRoute,clearWalkSegment,DESK_CHAIR_OFFSET,clearDeskRay,targetRayDepth} from './desk-visibility.js';
import {objectInteractionShot} from './object-camera.js';
import {R} from './data.js';
import {officeLayout} from './office-layout.js';
import {DESK_SLOTS as slots} from './desk-props-data.js';
const desks=R.map(r=>({x:r.desk[0]-10,z:r.desk[1]-8.55,owner:r.id}));
const layout=officeLayout('dive',R),obstacles=layout.obstacles.map(o=>({...o,x:o.x-10,z:o.z-8.55}));
const boxes=cameraObstacleBounds(desks,obstacles),room={x:10,z:8.55,h:5.7};
const valid=(x,z)=>Math.abs(x)<9.55&&Math.abs(z)<8.05&&!obstacles.some(o=>Math.abs(x-o.x)<o.w/2+.24&&Math.abs(z-o.z)<o.d/2+.24);
const seatClear=(x,z)=>!desks.some(d=>Math.hypot(x-d.x,z-d.z-DESK_CHAIR_OFFSET)<.44);
let count=0;
for(const d of desks)for(const [dx,dz] of slots){
 const hit={x:d.x+dx,z:d.z+dz},stance=deskStance(d,hit,valid,seatClear);assert.ok(stance&&isDeskFront(d,stance)&&Math.abs(stance.x-d.x)<=.60&&valid(stance.x,stance.z));
 assert.deepEqual(deskStance(d,hit,valid,seatClear,stance),{x:stance.x,z:stance.z,score:0});
 const heading=Math.PI;
 for(const tableAction of [false,true]){
  const face=[stance.x,1.79,stance.z-.07],object=[hit.x,1.06,hit.z];
  const work=tableAction?[hit.x,1.13,hit.z]:[stance.x+Math.sin(heading)*.37,1.32,stance.z+Math.cos(heading)*.37];
  const shot=objectInteractionShot({face,work,object,heading,aspect:.46,room,distance:4.55,desk:true,tableAction,canSee:(p,c)=>clearDeskRay(p,c,boxes)});
  assert.ok(shot&&shot.visible.face&&shot.visible.work&&shot.visible.hands.every(Boolean)&&shot.visible.object,JSON.stringify({d,dx,dz,tableAction,shot}));
  assert.ok(shot.frame.maxX<=.801&&shot.frame.minX>=-.801);count++;
 }
}
assert.equal(targetRayDepth([0,2,0],[0,0,1],[0,2,3],.2),2.8);
assert.equal(targetRayDepth([0,2,0],[0,0,1],[1,2,3],.2),Infinity);
// Exercise the actual game path planner against the real furniture layout.
import {readFileSync,existsSync} from 'node:fs';
const gamePath=existsSync(new URL('./game.mjs',import.meta.url))?'./game.mjs':'./game.js';
const game=readFileSync(new URL(gamePath,import.meta.url),'utf8'),start=game.indexOf('function planWalk(q,origin=a.position)'),end=game.indexOf('\nlet seatTransfer=',start);
const walk=new Function('valid','a','return ('+game.slice(start,end)+')')(valid,{position:{x:0,z:0}});
let routes=0;
for(const d of desks)for(const side of [-1,1]){
 const hit={x:d.x+side,z:d.z+.10},target=deskStance(d,hit,valid,seatClear);
 for(const origin of [{x:d.x,z:d.z+2.35},{x:d.x+side*1.65,z:d.z+.05},{x:d.x,z:d.z-1.1}]){
  if(!valid(origin.x,origin.z))continue;
  const route=deskApproachRoute(origin,target,d,valid,walk);
  assert.ok(route?.length,JSON.stringify({d,origin,target}));
  let last=origin;for(const p of route){assert.ok(clearWalkSegment(last,p,valid));last=p;}
  assert.ok(isDeskFront(d,last));assert.ok(Math.hypot(last.x-target.x,last.z-target.z)<.09);routes++;
 }
}
console.log(count+' desk shots; '+routes+' tested collision-free routes to front: OK');
