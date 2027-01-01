import * as T from 'three';
import {DESK_PROPS,DESK_ACTIONS,DESK_SLOTS} from './desk-props-data.js';
import {personalModel,makePersonalDesks} from './desk-personal.js';
import {GESTURES} from './mission-objects.js';
import {INTERACTION_DURATION} from './interaction-motion.js';
import {R} from './data.js';import {officeLayout} from './office-layout.js';
import assert from 'node:assert/strict';
assert.equal(DESK_PROPS.length,21);
assert.equal(DESK_PROPS.find(p=>p.owner==='sofia'&&p.slot===1).action,'desk-polish');
assert(!DESK_ACTIONS.includes('desk-dino'));
for(const [owner,slot,kind] of [['sofia',0,'bonsai'],['lou',2,'sanitizer'],['federica',0,'webcam'],['federica',2,'family']])assert.equal(DESK_PROPS.find(p=>p.owner===owner&&p.slot===slot).kind,kind);
for(const kind of ['bonsai','wateringcan','sanitizer','webcam','family']){const model=personalModel(T,kind);assert(new T.Box3().setFromObject(model).getSize(new T.Vector3()).y>.09);}
for(const variant of ['desk','open','brush']){const model=personalModel(T,'polish',variant);const bounds=new T.Box3().setFromObject(model);assert(bounds.getSize(new T.Vector3()).y>.09);}assert.equal(new Set(DESK_ACTIONS).size,21);
assert(DESK_ACTIONS.every(a=>GESTURES.includes(a)&&INTERACTION_DURATION[a]>=4000));
const root=new T.Group();root.userData.objectProps=new Map();
const targets=[];makePersonalDesks(T,R,x=>x-10,z=>z-8.55,root,(id,name,x,z,hit,type,extra)=>{const q={id,name,x:x-10,z:z-8.55,hit:{x:hit[0]-10,y:hit[1],z:hit[2]-8.55},type,...extra};targets.push(q);return q});
assert.equal(targets.length,21);assert.equal(root.userData.objectProps.size,21);
let total=0;for(const p of targets){const bounds=new T.Box3().setFromObject(p.prop);assert(Number.isFinite(bounds.min.x));assert(bounds.min.y>=.914);let tris=0;p.prop.traverse(o=>{if(o.isMesh){tris+=o.geometry.attributes.position.count/3;assert.equal(o.geometry.attributes.color.count,o.geometry.attributes.position.count)}});total+=tris;const role=R.find(r=>r.id===p.personal.owner);const box=new T.Box3(new T.Vector3(role.desk[0]-10-1.215,0,role.desk[1]-8.55-.504),new T.Vector3(role.desk[0]-10+1.215,10,role.desk[1]-8.55+.504));assert(box.containsBox(bounds),p.id+' over desk '+JSON.stringify(bounds));console.log(p.id,'triangles',tris,'size',bounds.getSize(new T.Vector3()).toArray().map(v=>v.toFixed(2)).join(' x '));}
const layout=officeLayout('dive',R,new Set());assert(!layout.props.some(q=>/^(keyboard|mouse|papers|mug)-/.test(q.id)));console.log('TOTAL PROP TRIANGLES',total);
