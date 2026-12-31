import assert from 'node:assert/strict';
import {seatedStance,isDialogue,wrapYaw} from './conversation-gaze.js';
assert(isDialogue('talk')&&isDialogue('insult')&&isDialogue('defend'));
assert(!isDialogue('socialhug')&&!isDialogue('kicknpc'));
assert(Math.abs(wrapYaw(2*Math.PI+.2)-.2)<1e-8);
let tests=0;
for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const side of [-1,1]){
 const origin={x:0,z:0},source={x:Math.sin(heading+Math.PI)*2,z:Math.cos(heading+Math.PI)*2};
 const valid=(x,z)=>Math.abs(x)<4&&Math.abs(z)<4;
 // Force first-choice/nearest candidate exclusion; the routine must try the
 // other reachable aisle, never point the seated person backward.
 const reachable=q=>Math.sin(heading)*q.z-Math.cos(heading)*q.x<0?side<0:side>0;
 const stance=seatedStance(source,origin,heading,valid,3.65,reachable);
 assert(stance&&reachable(stance));assert(Math.abs(wrapYaw(Math.atan2(stance.x,stance.z)-heading))<=1.56+1e-8);
 tests++;
}
const near={x:0,z:1.3};assert.equal(seatedStance(near,{x:0,z:0},0,()=>true).score,0);
console.log('PASS',tests,'reachable seated conversational approaches, both directions, plus immediate nearby dialogue.');
