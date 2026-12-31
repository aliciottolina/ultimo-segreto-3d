// Collision bounds match the original scaled office desks. These are camera
// and interaction proxies only; no visible mesh, material or texture changes.
export const DESK_FRONT=.504;
const box=(x,y,z,w,h,d)=>({min:[x-w/2,y-h/2,z-d/2],max:[x+w/2,y+h/2,z+d/2]});
export function deskBounds(desks){
 const out=[];
 for(const {x,z,owner} of desks){
  // Table top, rear screen, the two short side partitions, real monitors.
  out.push(box(x,.905,z,2.43,.095,1.008),box(x,1.22,z-.57*.96,2.53,.70,.09));
  for(const sign of [-1,1])out.push(box(x+sign*1.38*.9,1.22,z-.28*.96,.085,.70,.64*.96));
  const n=owner==='alice'?3:2,span=n===3?.73:.89,mw=n===3?.70:.86,mh=mw*.58;
  for(let i=0;i<n;i++)out.push(box(x+(i-(n-1)/2)*span*.9,1.53*.88,z-.20*.96,mw*.90+.05,mh*.88,.16));
  // Chair back is behind the standing visitor, not a closed partition.
  out.push(box(x,.85,z+1.03+.29,.70,.58,.13),box(x,.55,z+1.03,.72,.14,.72));
 }
 return out;
}
export function cameraObstacleBounds(desks,obstacles){
 const boxes=deskBounds(desks);
 for(const o of obstacles){
  if(desks.some(d=>Math.hypot(d.x-o.x,d.z-o.z)<.06))continue;
  // Only horizontal collision footprints: approximate the non-desk
  // furniture conservatively, without traversing rendered triangles.
  boxes.push(box(o.x,.84,o.z,o.w,1.68,o.d));
 }
 return boxes;
}
export function deskStance(desk,hit,valid,seatClear=()=>true){
 const side=Math.sign(hit.x-desk.x)||1,candidates=[];
 // All 21 objects are accessible from the OPEN, chair-facing desk edge.
 // Never approach through the rear/side acoustic panels.
 for(const zOff of [.735,.80,.88,.98,1.10])for(const xOff of [0,.10,-.10,.20,-.20,.32,-.32]){
  const x=hit.x+side*xOff,z=desk.z+zOff;
  if(!valid(x,z)||!seatClear(x,z))continue;
  const reach=Math.hypot(hit.x-x,hit.z-z);
  candidates.push({x,z,score:reach+Math.abs(xOff)*.45+(zOff-.735)*.15});
 }
 return candidates.sort((a,b)=>a.score-b.score)[0]??null;
}
// Cheap finite segment/box test. Ignore the box containing the subject,
// such as a small prop's own bounding volume; never ignore an intervening panel.
export function segmentBoxHit(from,to,box){
 if(to.every((v,i)=>v>=box.min[i]&&v<=box.max[i]))return false;
 let lo=.012,hi=.975;
 for(let i=0;i<3;i++){const d=to[i]-from[i];if(Math.abs(d)<1e-8){if(from[i]<box.min[i]||from[i]>box.max[i])return false;continue;}
  let x=(box.min[i]-from[i])/d,y=(box.max[i]-from[i])/d;if(x>y)[x,y]=[y,x];lo=Math.max(lo,x);hi=Math.min(hi,y);if(lo>hi)return false;}
 return true;
}
export function clearDeskRay(point,position,boxes){
 return !boxes.some(b=>segmentBoxHit(position,point,b));
}
// Exact screen ray against a small interactive object's pick sphere.
// Returns a depth, allowing character and target selection to stay ordered.
export function targetRayDepth(origin,direction,center,radius){
 const v=center.map((x,i)=>x-origin[i]),along=v.reduce((s,x,i)=>s+x*direction[i],0),perp=v.reduce((s,x)=>s+x*x,0)-along*along;
 if(along<=0||perp>radius*radius)return Infinity;
 return Math.max(.001,along-Math.sqrt(Math.max(0,radius*radius-perp)));
}
