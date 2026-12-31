import assert from 'node:assert/strict';
import {robyDialogueShot} from './dialogue-camera.js';
class Vector3{
 constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}
 clone(){return new Vector3(this.x,this.y,this.z)}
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
const T={Vector3,Ray},room={x:5.2,z:4.4,h:5.7};
const table=new Box3(-3.94,.83,1.83,-1.76,.94,2.77),laptop=new Box3(-2.56,.936,1.87,-2.04,1.30,2.22),bar=new Box3(2.4,0,-1.55,4.54,1.08,-.79),chair=new Box3(-2.60,.55,.91,-2.00,1.10,1.08);

let cases=0,problems=[],fallback=0,lowestFront=1,closestGap=Infinity,largestTop=-Infinity;
for(const aspect of [.46,.52,.62,1.78])for(const stage of ['mensa','bar'])for(let n=0;n<16;n++)for(const radius of [.86,1.24,1.48,1.8]){
 const angle=n*Math.PI/8-Math.PI;
 const f=stage==='mensa'?new Vector3(-2.3,1.56,1.40):new Vector3(3.47,1.71,-1.72);
 const origin=stage==='mensa'?new Vector3(-2.3,0,1.21):new Vector3(3.47,0,-1.86);
 const pl=origin.clone().addScaledVector(new Vector3(Math.sin(angle),0,Math.cos(angle)),radius);const playerOrigin=pl.clone();pl.y=1.75;
 if(Math.abs(pl.x)>room.x-.4||Math.abs(pl.z)>room.z-.4)continue;
 const heading=stage==='mensa'?Math.max(-.68,Math.min(.68,angle)):angle;
 const playerHeading=Math.atan2(origin.x-pl.x,origin.z-pl.z);
 const obstacles=stage==='mensa'?[table,laptop,chair]:[bar];
 // Discard player positions within furniture, independently from camera.
 if(obstacles.some(o=>pl.x>o.min.x-.22&&pl.x<o.max.x+.22&&pl.z>o.min.z-.22&&pl.z<o.max.z+.22))continue;
 const opts={face:f,heading,robyOrigin:origin,playerFace:pl,playerOrigin,playerHeading,aspect,room,obstacles,topNdc:aspect<.9?.25:.58};
 let shot=robyDialogueShot(T,opts);
 if(!shot||!shot.visible){fallback++;shot=robyDialogueShot(T,{...opts,obstacles:[]})||shot;}
 if(!shot||!shot.visible||shot.front<.12||shot.gap<.21){problems.push({stage,aspect,angle:angle.toFixed(2),radius,shot:shot&&{front:shot.front,visible:shot.visible,gap:shot.gap}});continue;}
 for(const envelope of shot.envelopes){
  assert(envelope.maxX<=shot.safeSide+1e-6&&envelope.minX>=-shot.safeSide-1e-6,'both horizontal');
  assert(envelope.maxY<=shot.safeTop+1e-6&&envelope.minY>=-shot.safeBottom-1e-6,'both vertical');
  largestTop=Math.max(largestTop,envelope.maxY);
 }
 assert.equal(shot.headNdc.length,2);
 lowestFront=Math.min(lowestFront,shot.front);closestGap=Math.min(closestGap,shot.gap);cases++;
}
console.log({cases,problems,lowestFront,closestGap,largestTop,fallback});
assert.equal(problems.length,0);
// The same solver now handles all real/simulated player and NPC dialogues.
let all=0,poor=[],worst=1,occluded=0;
for(const aspect of [.46,.62,1.78])for(const layout of [{x:6.8,z:5.4,h:5.7},{x:3.9,z:3.75,h:5.7},{x:10,z:8.55,h:5.7}])for(const seated of [false,true])for(const radius of [1.05,1.60,2.7])for(let n=0;n<12;n++){
 const angle=n*Math.PI/6,origin=new Vector3(layout.x-2,0,-layout.z+2.2);
 const pl=origin.clone().addScaledVector(new Vector3(Math.sin(angle),0,Math.cos(angle)),radius);
 if(Math.abs(pl.x)>layout.x-.45||Math.abs(pl.z)>layout.z-.5)continue;
 const heading=seated?0:angle,f=origin.clone();f.y=seated?1.52:1.75;
 const playerOrigin=pl.clone();pl.y=1.77;
 const opts={face:f,heading,robyOrigin:origin,playerFace:pl,playerOrigin,playerHeading:angle+Math.PI,aspect,room:layout,bothFaces:true,turnLimits:[.66,seated?.78:.66],topNdc:aspect<.9?.25:.58};
 const shot=robyDialogueShot(T,opts);
 if(!shot||!shot.visible||Math.min(...shot.facing)<.03){poor.push({aspect,layout,seated,radius,n,faces:shot?.facing});continue}
 for(const box of shot.envelopes){assert(box.minX>=-shot.safeSide-1e-6&&box.maxX<=shot.safeSide+1e-6);assert(box.minY>=-shot.safeBottom-1e-6&&box.maxY<=shot.safeTop+1e-6);}
 all++;worst=Math.min(worst,...shot.facing);
}
console.log('General conversation:',{all,poor:poor.length,worst,examples:poor.slice(0,6)});
assert.equal(poor.length,0);

// Current (v164) kiosk: the elevated canopy and its supports must not
// prevent the shared two-face camera from finding a front-quarter shot.
{
 const {RELAX_LAYOUT:L,ROBY_STAGE:S}=await import('./relax-layout.js');
 const box=(x,y,z,w,h,d)=>new Box3(x-10-w/2,y-h/2,z-8.55-d/2,x-10+w/2,y+h/2,z-8.55+d/2);
 const kiosk=L.bar,obstacles=[box(kiosk.x,.54,kiosk.z,kiosk.w+.12,1.08,.78),box(kiosk.x,2.4,kiosk.z,kiosk.w+.2,.24,1.22)];
 for(const side of [-1,1])for(const z of [-.27,.28])obstacles.push(box(kiosk.x+side*.94,1.73,kiosk.z+z,.065,1.32,.065));
 const origin=new Vector3(S.bar.x-10,0,S.bar.z-8.55),face=new Vector3(origin.x,1.71,origin.z+.15);let tested=0;
 for(const aspect of [.46,.62,1.78])for(const offset of [-.48,0,.48])for(const step of [0,.28]){
  const pl=new Vector3(kiosk.frontX-10+offset,0,kiosk.frontZ-8.55+step),playerFace=pl.clone();playerFace.y=1.75;
  const opts={face,heading:Math.atan2(pl.x-origin.x,pl.z-origin.z),robyOrigin:origin,playerFace,playerOrigin:pl,playerHeading:Math.atan2(origin.x-pl.x,origin.z-pl.z),aspect,room:{x:6.8,z:5.4,h:5.7},obstacles,bothFaces:true,turnLimits:[.66,.66],topNdc:aspect<.9?.25:.58};
  const shot=robyDialogueShot(T,opts);
  assert(shot?.visible&&Math.min(...shot.facing)>.03,'New kiosk faces '+JSON.stringify({aspect,offset,step,shot:shot?.facing}));
  tested++;
 }
 console.log('PASS '+tested+' real v164 kiosk conversation shots, canopy and posts included.');
}

// Pau: a front/side stance keeps her seat fixed and her gaze directed at
// the interlocutor; the dedicated upper-body shot must frame both faces.
let pauCases=0;
for(const aspect of [.46,.62,1.78])for(const side of [-1,1])for(const radius of [1.05,1.32,2.04])for(const angle of [1.25,1.42,1.50]){
 const origin=new Vector3(0,0,-2.77),peer=origin.clone().addScaledVector(new Vector3(side*Math.sin(angle),0,Math.cos(angle)),radius);
 const pauHeading=angle*side,peerHeading=Math.atan2(origin.x-peer.x,origin.z-peer.z),face=origin.clone().addScaledVector(new Vector3(Math.sin(pauHeading),0,Math.cos(pauHeading)),.16),playerFace=peer.clone();face.y=1.65;playerFace.y=1.70;
 const shot=robyDialogueShot(T,{face,heading:pauHeading,playerFace,playerHeading:peerHeading,robyOrigin:origin,playerOrigin:peer,aspect,room:{x:5.5,z:4.75,h:5.7},obstacles:[new Box3(-1.64,.1,-2.25,1.64,.98,-.84)],bothFaces:true,turnLimits:[.40,.08],upperBody:true});
 assert(shot?.visible&&shot.headNdc.length===2,'Pau both faces visible');
 assert(shot.facing.every(x=>x>.15),'Pau view is not behind either person');
 assert(shot.envelopes.every(e=>e.maxX<=shot.safeSide+1e-6&&e.minX>=-shot.safeSide-1e-6&&e.maxY<=shot.safeTop+1e-6&&e.minY>=-shot.safeBottom-1e-6));
 pauCases++;
}
console.log('PASS',pauCases,'Pau conversational gaze and upper-body two-shots.');
