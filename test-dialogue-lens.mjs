import * as T from 'three';import assert from 'node:assert/strict';import {dialogueLens,dialogueWalls} from './dialogue-lens.js';
const box=(x0,y0,z0,x1,y1,z1)=>new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1));
const room={x:5.5,z:4.75,h:5.7},desk=[box(-1.64,.1,-2.25,1.64,1.04,-.84),box(-1.35,1.04,-1.7,-.6,1.53,-1.48),box(-.4,.65,-3.15,.4,1.15,-2.88)];
const cases=[];let minDepth=1,minZoom=10,outside=0,count=0,allClear=0,minSize=1;
function check(opts,name){
 const p=dialogueLens(T,opts);if(!p){console.log('no shot',name);return false;}
 assert(p.telephoto&&p.depthRatio>=.8&&p.zoom>=1.02);
 for(const e of p.envelopes){assert(e.minX>=-p.safeSide-1e-6&&e.maxX<=p.safeSide+1e-6);assert(e.minY>=-p.safeBottom-1e-6&&e.maxY<=p.safeTop+1e-6);}
 assert(p.position.distanceTo(p.look)>=3.6);if(p.clear)allClear++;if(p.cuts.length)outside++;minDepth=Math.min(minDepth,p.depthRatio);minZoom=Math.min(minZoom,p.zoom);minSize=Math.min(minSize,p.headSizes[0]);count++;return p;
}
for(const aspect of [.46,.56,.67,1.78])for(const x of [-.48,0,.48])for(const z of [-.23,.02,.27])for(const y of [1.32,1.48]){
 const opts={faces:[new T.Vector3(x,1.75,z-.10),new T.Vector3(0,y,-2.57)],origins:[new T.Vector3(x,0,z),new T.Vector3(0,0,-2.77)],aspect,room,obstacles:desk,topNdc:aspect<.88?.34:.66,headWidths:[.28,.30]};const p=check(opts,'desk');assert(p?.visible);if(aspect===.56&&x===0&&z===.02&&y===1.48)console.log('Carla',p.position.toArray(),p.zoom,p.depthRatio,p.headNdc,p.cuts);
}
for(const aspect of [.46,.56,.67,1.78])for(const distance of [.95,1.5,2.4])for(const angle of [0,.9,1.8,2.7])for(const h of [1.50,1.9]){
 const origin=new T.Vector3(1.0,0,-.8),other=origin.clone().addScaledVector(new T.Vector3(Math.sin(angle),0,Math.cos(angle)),distance);
 const opts={faces:[origin.clone().add(new T.Vector3(0,1.69,0)),other.clone().add(new T.Vector3(0,h,0))],origins:[origin,other],room:{x:3.9,z:3.75,h:5.7},aspect,headWidths:[.28,.35],topNdc:aspect<.88?.34:.66};
 assert(check(opts,'free')?.visible);
}
const hall={x:10,z:8.55,h:5.7};
for(const x of [-1.4,1.4,5,8])for(const z of [-5,0,6.8])for(const angle of [0,.8,1.6]){let origin=new T.Vector3(x,0,z),other=origin.clone().addScaledVector(new T.Vector3(Math.sin(angle),0,Math.cos(angle)),1.0);if(origin.x*other.x<0||other.z>8.3)continue;
 const opts={faces:[origin.clone().add(new T.Vector3(0,1.69,0)),other.clone().add(new T.Vector3(0,1.5,0))],origins:[origin,other],room:hall,aspect:.56,headWidths:[.28,.32],topNdc:.34,zone:'hall'};assert(check(opts,'hall')?.visible);}
console.log({count,allClear,minDepth,minZoom,minSize,outside});
