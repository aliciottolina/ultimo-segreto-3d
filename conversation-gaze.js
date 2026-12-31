// Conversational gaze is independent of the lens. Natural seated turns
// articulate shoulders and neck; standing actors turn their body to the partner.
export const wrapYaw=v=>Math.atan2(Math.sin(v),Math.cos(v));
export const isDialogue=g=>g==='talk'||g==='insult'||g==='defend';
export function seatedStance(source,origin,heading,valid,maxDistance=3.65,reachable=()=>true){
 const dx=source.x-origin.x,dz=source.z-origin.z,dist=Math.hypot(dx,dz),rel=wrapYaw(Math.atan2(dx,dz)-heading);
 if(dist>=.87&&dist<=Math.min(maxDistance,2.08)&&Math.abs(rel)<=1.44&&valid(source.x,source.z))return {x:source.x,z:source.z,score:0};
 const candidates=[];
 for(const radius of [1.05,1.32,1.63,2.04,2.48,2.92,3.45])for(const offset of [1.44,-1.44,1.56,-1.56,1.28,-1.28,1.06,-1.06,.78,-.78,.50,-.50,.25,-.25,0]){
  if(radius>maxDistance)continue;
  const x=origin.x+Math.sin(heading+offset)*radius,z=origin.z+Math.cos(heading+offset)*radius;
  if(!valid(x,z))continue;
  const score=Math.hypot(x-source.x,z-source.z)+radius*1.65+Math.abs(Math.abs(offset)-1.12)*.18;
  candidates.push({x,z,score});
 }
 return candidates.sort((a,b)=>a.score-b.score).find(q=>reachable(q))??(dist>=.85&&dist<=maxDistance&&Math.abs(rel)<=1.63&&valid(source.x,source.z)?{x:source.x,z:source.z,score:0}:null);
}
// Head direction in bind space. This handles rigs whose local bone axes
// differ, including the original GLBs, the older male rigs and the fallback.
export function rigForward(T,body,head){
 const i=body.skeleton.bones.indexOf(head);
 return new T.Vector3(0,0,1).transformDirection(body.bindMatrix).transformDirection(body.skeleton.boneInverses[i]);
}
export function createRigGaze(T,actor,head,chest,forwardLocal,faceWorld){
 const headBase=new T.Quaternion(),chestBase=new T.Quaternion(),worldQ=new T.Quaternion(),parentQ=new T.Quaternion(),rot=new T.Quaternion();
 const direction=new T.Vector3(),desired=new T.Vector3(),axis=new T.Vector3(),up=new T.Vector3(0,1,0),face=new T.Vector3();
 let active=false;
 const reset=()=>{
  if(!active)return;
  head.quaternion.copy(headBase);if(chest)chest.quaternion.copy(chestBase);
  (chest||head).updateWorldMatrix(true,true);active=false;
 };
 const getDirection=()=>direction.copy(forwardLocal).applyQuaternion(head.getWorldQuaternion(worldQ)).normalize();
 function turnWorld(bone,axis,angle){
  if(Math.abs(angle)<1e-5)return;
  bone.parent.getWorldQuaternion(parentQ);bone.getWorldQuaternion(worldQ);
  worldQ.premultiply(rot.setFromAxisAngle(axis,angle));
  bone.quaternion.copy(parentQ.invert().multiply(worldQ)).normalize();bone.updateWorldMatrix(false,true);
 }
 function aim(target,seated=false){
  reset();headBase.copy(head.quaternion);if(chest)chestBase.copy(chest.quaternion);active=true;
  const heading=Math.atan2(target.x-actor.position.x,target.z-actor.position.z),relative=wrapYaw(heading-actor.rotation.y);
  if(seated&&chest)turnWorld(chest,up,T.MathUtils.clamp(relative*.36,-.53,.53));
  // Re-evaluate the head after the torso turn (the face itself has moved).
  // Aim in world axes; restore the animation pose on every update.
  for(let i=0;i<2;i++){
   face.copy(faceWorld());desired.copy(target).sub(face);
   if(desired.lengthSq()<.0144)break;
   desired.normalize();const current=getDirection();
   const yaw=Math.atan2(current.x,current.z),targetYaw=Math.atan2(desired.x,desired.z);
   // Limit total seated turn via the approach position. Only a modest
   // neck residual remains when shoulders have already rotated.
   const yawDelta=T.MathUtils.clamp(wrapYaw(targetYaw-yaw),-1.30,1.30);
   turnWorld(head,up,yawDelta);
   const v=getDirection(),angle=Math.atan2(v.x,v.z),pitch=Math.atan2(-v.y,Math.hypot(v.x,v.z)),targetPitch=Math.atan2(-desired.y,Math.hypot(desired.x,desired.z));
   axis.set(Math.cos(angle),0,-Math.sin(angle));
   turnWorld(head,axis,T.MathUtils.clamp(targetPitch-pitch,-.46,.46));
  }
 }
 return {aim,reset,direction:()=>getDirection().clone()};
}
