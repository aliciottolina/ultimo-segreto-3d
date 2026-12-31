import assert from 'node:assert/strict';
import {managerVisitorStance,isManagerVisitor,managerViewport,managerSideShot,MANAGER_DESK} from './manager-dialogue.js';
const valid=(x,z)=>!(Math.abs(x)<1.9&&Math.abs(z-MANAGER_DESK.z)<.94);
for(const origin of [{x:0,z:2},{x:2.5,z:-2.7},{x:0,z:-3.3},{x:-3,z:0}]){
 const p=managerVisitorStance(origin,valid,()=>true);
 assert.ok(isManagerVisitor(p)&&valid(p.x,p.z));
 assert.ok(p.z>MANAGER_DESK.z+MANAGER_DESK.halfDepth,'visitor stays in front of desk');
}
assert.equal(managerVisitorStance({x:0,z:-3},valid,()=>false),null);
assert.equal(isManagerVisitor({x:1.5,z:-2.7}),false);
const mobile=managerViewport(540,950),desk=managerViewport(1920,1080);
assert.ok(!mobile.letterbox&&mobile.aspect===540/950&&mobile.height===950&&mobile.width===540);
assert.ok(!desk.letterbox&&desk.height===1080);
const b={playerFace:[0,1.75,-.23],managerFace:[0,1.33,-2.70],playerOrigin:[0,0,-.23],managerOrigin:[0,0,-2.77],room:{x:5.5,z:4.75,h:5.7}};
for(const viewport of [mobile,desk,managerViewport(360,800),managerViewport(390,844),managerViewport(844,390)]){
 const p=managerSideShot({...b,aspect:viewport.aspect});
 assert.ok(p&&p.visible.every(Boolean));assert.ok(Math.abs(p.offset)<=.24);
 assert.ok(p.frame.minX>=-.871&&p.frame.maxX<=.871&&p.frame.maxY<=.781&&p.frame.minY>=-.861);
 assert.ok(Math.abs(p.position[0])>2,'side view, not over shoulder');
 const alternative=managerSideShot({...b,aspect:viewport.aspect,canSee:(_,pos)=>pos[0]>0});
 assert.ok(alternative&&alternative.position[0]>0);
}
assert.equal(managerSideShot({...b,aspect:1.85,canSee:()=>false}),null);
console.log('Manager visitor placement, blocked routes, mobile framing, both faces and lateral view: OK');
