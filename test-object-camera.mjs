import assert from 'node:assert/strict';
import {objectInteractionShot} from './object-camera.js';
const room={x:4,z:4,h:3.3};
const base={face:[0,1.75,.05],work:[0,1.23,.38],object:[0,1.04,.68],heading:0,aspect:.47,room};
function hitBox(a,b,min,max){
 let lo=0,hi=1;
 for(let i=0;i<3;i++){const d=b[i]-a[i];if(Math.abs(d)<1e-8){if(a[i]<min[i]||a[i]>max[i])return false;continue}let t=(min[i]-a[i])/d,u=(max[i]-a[i])/d;if(t>u)[t,u]=[u,t];lo=Math.max(lo,t);hi=Math.min(hi,u);if(lo>hi)return false;}
 return hi>.015&&lo<.985;
}
const clear=objectInteractionShot(base);
assert.ok(clear&&clear.visible.hands.every(Boolean));
assert.ok(clear.frame.minX>=-.801&&clear.frame.maxX<=.801&&clear.frame.maxY<=.521&&clear.frame.minY>=-.731);
assert.ok(clear.position[1]<room.h&&clear.position[1]>1);
const wall=[[-2,0,.15],[-.26,2.1,2.3]];
const clearRay=(a,b)=>!hitBox(a,b,...wall);
const other=objectInteractionShot({...base,canSee:clearRay});
assert.ok(other&&other.position[0]>0,'blocked preferred side should switch sides');
assert.ok(other.visible.face&&other.visible.work&&other.visible.object);
const monitor=[[-.42,.85,.58],[.42,1.53,.76]];
const blocked=objectInteractionShot({...base,tableAction:true,object:[.48,1.04,.64],canSee:(a,b)=>!hitBox(a,b,...monitor)});
assert.ok(blocked&&blocked.visible.face&&blocked.visible.object&&blocked.visible.work);
const corner=objectInteractionShot({...base,face:[3.5,1.75,3.0],work:[3.5,1.23,3.38],object:[3.45,1.04,3.55]});
assert.ok(corner&&Math.abs(corner.position[0])<room.x&&Math.abs(corner.position[2])<room.z);
const desktop=objectInteractionShot({...base,aspect:1.75});assert.ok(desktop&&desktop.frame.maxX<=.861&&desktop.frame.maxY<=.681);
assert.equal(objectInteractionShot({...base,canSee:()=>false}),null);
console.log('Object shots: narrow framing, desktop, blocked side, monitor, room bounds and impossible visibility: OK');
// A partition between a far camera and the carried prop must not be preferred
// over a nearer, clear camera in the aisle.
const partition=[[-3,0,-.8],[-1.2,2.4,1.3]];
const heldShot=objectInteractionShot({...base,holding:true,object:[-.8,.92,.75],handPoints:[[-.12,1.26,.36],[.12,1.26,.36]],canSee:(a,b)=>!hitBox(a,b,...partition)});
assert.ok(heldShot?.visible.work&&heldShot.visible.hands.every(Boolean)&&heldShot.visible.torso);
assert.ok(heldShot.frame.minX>=-.801&&heldShot.frame.maxX<=.801);
