import * as T from 'three';
import assert from 'node:assert/strict';
import {makeMissionModel,makeGarpezCase} from './mission-models.js';
import {MISSION_OBJECTS} from './mission-objects.js';
import {officeLayout} from './office-layout.js';
import {R,ROOM_SIZES} from './data.js';
import {buildMissionNotes} from './mission-notes.js';
for(const item of MISSION_OBJECTS.filter(q=>['pillow','flowerplant','woodleg'].includes(q.kind))){
 const model=makeMissionModel(T,item.kind),b=new T.Box3().setFromObject(model);
 assert(b.min.y>=-.002&&b.max.y>0);
 const layout=officeLayout(item.zone,R,new Set());
 assert(!layout.obstacles.some(o=>Math.abs(item.ax-o.x)<o.w/2+.24&&Math.abs(item.az-o.z)<o.d/2+.24),item.kind);
 const [w,d]=ROOM_SIZES[item.zone];assert(Math.abs(item.ax-10)<w/2-.45);assert(Math.abs(item.az-8.55)<d/2-.5);
 const size=b.getSize(new T.Vector3()).multiplyScalar(item.pileScale);assert(size.x<=.17&&size.z<=.156);
 if(item.kind==='woodleg')assert(new T.Box3().setFromObject(makeGarpezCase(T)).containsBox(b));
 console.log(item.kind,'position, access, and salary pile OK');
}
const noop=()=>{},ctx=new Proxy({measureText:s=>({width:s.length*25}),createLinearGradient:()=>({addColorStop:noop})},{get:(t,k)=>k in t?t[k]:noop});
const group=new T.Group(),station=(id,name,x,z,hit,type,extra)=>({id,name,x,z,hit:{x:hit[0],y:hit[1],z:hit[2]},type,...extra});
const {boardTarget,desks}=buildMissionNotes(T,{group,roles:R,themes:{},station,textureCanvas:(width,height)=>({width,height,getContext:()=>ctx}),canvasMap:()=>new T.Texture(),toX:x=>x-10,toZ:z=>z-8.55});
assert.equal(desks.length,7);assert(desks.every(d=>!d.prop.visible));
assert(boardTarget.prop.children[0].geometry.attributes.position.count>100);
console.log('Wrinkled notes built; desk notes remain hidden until notice is read.');
