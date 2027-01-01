import assert from 'node:assert/strict';
import {cinematicDialogueShot,closeDialogueShot} from './dialogue-camera.js';
class Vector3{
 constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}
 clone(){return new Vector3(this.x,this.y,this.z)}
 lerp(v,t){return this.addScaledVector(v.clone().sub(this),t)}
 toArray(){return [this.x,this.y,this.z]}
 set(x,y,z){Object.assign(this,{x,y,z});return this}
 copy(v){return this.set(v.x,v.y,v.z)}
 add(v){return this.addScaledVector(v,1)}
 multiplyScalar(v){return this.set(this.x*v,this.y*v,this.z*v)}
 dot(v){return this.x*v.x+this.y*v.y+this.z*v.z}
 crossVectors(a,b){return this.set(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x)}
 sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this}
 addScaledVector(v,k){this.x+=v.x*k;this.y+=v.y*k;this.z+=v.z*k;return this}
 length(){return Math.hypot(this.x,this.y,this.z)}
 normalize(){const l=this.length()||1;this.x/=l;this.y/=l;this.z/=l;return this}
 distanceTo(v){return this.clone().sub(v).length()}
}
class Box3{
 constructor(x0,y0,z0,x1,y1,z1){this.min=new Vector3(x0,y0,z0);this.max=new Vector3(x1,y1,z1)}
 containsPoint(p){return ['x','y','z'].every(k=>p[k]>=this.min[k]&&p[k]<=this.max[k])}
}
class Ray{
 constructor(origin,direction){Object.assign(this,{origin,direction})}
 intersectBox(box,p){let t0=0,t1=Infinity;
  for(const k of ['x','y','z']){const d=this.direction[k],o=this.origin[k];if(Math.abs(d)<1e-8){if(o<box.min[k]||o>box.max[k])return null;continue}let a=(box.min[k]-o)/d,b=(box.max[k]-o)/d;if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1)return null}
  const q=this.origin.clone().addScaledVector(this.direction,t0);Object.assign(p,q);return p;
 }
}
const T={Vector3,Ray,MathUtils:{clamp:(v,a,b)=>Math.max(a,Math.min(b,v))}};
const room={x:5.5,z:4.75,h:5.7};
const desk=[new Box3(-1.64,.1,-2.25,1.64,1.04,-.84),new Box3(-1.35,1.04,-1.7,-.6,1.53,-1.48),new Box3(-.4,.65,-3.15,.4,1.15,-2.88)];
function check(p,opts){
 assert(p?.visible,'both faces unobstructed');
 assert(p.close&&p.headSizes.length===2);
 assert(Math.min(...p.facing)>=.24 && p.balance>=.60);
 assert(Math.abs(p.position.x)<=opts.room.x-.28+1e-6&&Math.abs(p.position.z)<=opts.room.z-.28+1e-6);
 for(const e of p.envelopes){
  assert(e.minX>=-p.safeSide-1e-6&&e.maxX<=p.safeSide+1e-6,'both heads and shoulders horizontal');
  assert(e.minY>=-p.safeBottom-1e-6&&e.maxY<=p.safeTop+1e-6,'both heads and shoulders vertical');
 }
}
let count=0,minGain=Infinity,meanGain=0;
for(const aspect of [.46,.56,.67,1.78])for(const x of [-.48,0,.48])for(const z of [-.23,.02,.27])for(const seatedHeight of [1.32,1.48]){
 const opts={faces:[new Vector3(x,1.75,z-.10),new Vector3(0,seatedHeight,-2.57)],origins:[new Vector3(x,0,z),new Vector3(0,0,-2.77)],aspect,room,obstacles:desk,topNdc:aspect<.88?.40:.66,distance:5.1,headWidths:[.28,.30]};
 const before=cinematicDialogueShot(T,opts),after=closeDialogueShot(T,opts);
 check(after,opts);
 if(before?.visible&&aspect<.88){
  const beforeSize=Math.min(...before.headNdc.map((h,i)=>h.r*aspect))*.88*.96;
  const gain=Math.min(...after.headSizes)/beforeSize;
  minGain=Math.min(minGain,gain);meanGain+=gain;count++;
  assert(gain>1.16,'mobile faces must be materially larger');
 }
}
console.log('Manager camera fits, visitor remains in front, min/mean mobile head-size ratio:',minGain.toFixed(2),(meanGain/count).toFixed(2),count);
let others=0;
for(const aspect of [.46,.56,.67,1.78])for(const distance of [.95,1.5,2.4])for(const angle of [0,.9,1.8,2.7]){
 const origin=new Vector3(1.0,0,-.8),other=origin.clone().addScaledVector(new Vector3(Math.sin(angle),0,Math.cos(angle)),distance);
 const opts={faces:[origin.clone().add(new Vector3(0,1.69,0)),other.clone().add(new Vector3(0,1.49,0))],origins:[origin,other],room:{x:3.9,z:3.75,h:5.7},aspect,headWidths:[.28,.35],topNdc:aspect<.88?.30:.66};
 check(closeDialogueShot(T,opts),opts);others++;
}
console.log('Standing/seated NPC and player safe two-shots:',others);
const opts={faces:[new Vector3(0,1.75,0),new Vector3(0,1.55,-1.25)],origins:[new Vector3(0,0,0),new Vector3(0,0,-1.25)],room,aspect:.56,obstacles:[new Box3(.65,0,-4,5.4,2.8,4)],headWidths:[.28,.30],topNdc:.35};
const side=closeDialogueShot(T,opts);check(side,opts);assert(side.position.x<.65);
console.log('Obstructed side: alternate safe angle found.');
