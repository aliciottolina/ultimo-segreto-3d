import {createStrainProbes} from './arm-strain-guard.js?v=229-arm';
// One conservative arm envelope for all imported skeletons. Bounds are
// measured relative to the original bind rotation, not camera, previous
// frame or a generic human skeleton. No vertex, UV, scale or bone
// translation is changed by the pose limiter.
const name=b=>b.name.toLowerCase().replace(/[^a-z]/g,'');

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Different sculpted costumes have distinct arm/torso clearances.
const PROFILE={
 annalisa:[.55,1.08,.14],marta:[.58,1.12,.15],carla:[.60,1.18,.15],pau:[.60,1.15,.15],
 cleaner1:[.53,1.10,.13],cleaner2:[.60,1.14,.15],mike:[.60,1.14,.15],
 fra:[.65,1.22,.16],mirko:[.65,1.22,.16],andre:[.65,1.22,.16],
 alice:[.64,1.20,.16],sofia:[.64,1.20,.16],elisabetta:[.64,1.20,.16],
 michela:[.64,1.20,.16],federica:[.64,1.20,.16],lou:[.64,1.20,.16],
 roby:[.42,.80,.12]
};
const registered=new WeakMap();
export function armProfile(role){const p=PROFILE[role]??[.62,1.17,.15];return {shoulder:p[0],elbow:p[1],twist:p[2]};}
// Rotation about the long axis is the main source of collapsed sleeves.
// Decompose a relative quaternion into swing (bend) and signed twist;
// limit these separately. Shortest-arc swing never introduces another roll.
export function boundedJoint(T,current,rest,axis,maxSwing,maxTwist,out=new T.Quaternion()){
 const d=rest.clone().invert().multiply(current).normalize();
 if(d.w<0)d.set(-d.x,-d.y,-d.z,-d.w);
 const projection=d.x*axis.x+d.y*axis.y+d.z*axis.z;
 const twist=new T.Quaternion(axis.x*projection,axis.y*projection,axis.z*projection,d.w);
 if(twist.lengthSq()<1e-10)twist.identity();else twist.normalize();
 const swing=d.clone().multiply(twist.clone().invert()).normalize();
 const a=2*Math.acos(clamp(Math.abs(swing.w),0,1));
 if(a>maxSwing)swing.slerp(new T.Quaternion(),1-maxSwing/a);
 const signed=wrap(2*Math.atan2(twist.x*axis.x+twist.y*axis.y+twist.z*axis.z,twist.w));
 twist.setFromAxisAngle(axis,clamp(signed,-maxTwist,maxTwist));
 return out.copy(rest).multiply(swing).multiply(twist).normalize();
}
export function createArmSafety(T,actor,mesh,role,options={}){
 const bones=mesh.skeleton.bones,inv=mesh.skeleton.boneInverses,find=n=>bones.find(b=>name(b)===n);
 const profile=armProfile(role),chains=[],probes=options.pocketHands?[]:createStrainProbes(T,mesh,role);
 function makeJoint(b,axis,bend,twist){
  const i=bones.indexOf(b),p=bones.indexOf(b.parent);
  const local=inv[i].clone().invert();
  if(p>=0)local.premultiply(inv[p]);
  const rest=new T.Quaternion();local.decompose(new T.Vector3(),rest,new T.Vector3());
  return {bone:b,rest:rest.normalize(),axis:axis.clone().normalize(),bend,twist};
 }
 for(const side of ['l','r']){
  const upper=find('upperarm'+side),fore=find('forearm'+side),hand=find('hand'+side);
  if(!upper||!fore||!hand)continue;
  const joints=[makeJoint(upper,fore.position,profile.shoulder,profile.twist),makeJoint(fore,hand.position,profile.elbow,profile.twist*.83),makeJoint(hand,hand.position,.42,profile.twist*.75)];
  const sign=actor.worldToLocal(upper.getWorldPosition(new T.Vector3())).x<0?0:1;
  const chain={upper,fore,hand,joints,profile,probe:probes[sign]};chains.push(chain);registered.set(upper,chain);
 }
 const limit=(chain,seated=false)=>limitArmChain(T,chain,seated);
 return {chains,apply(seated=false){if(options.pocketHands)return;for(const chain of chains)limit(chain,seated);}};
}
export function registeredArm(chain){return chain?.upper?registered.get(chain.upper):null;}
export function limitArmChain(T,chain,seated=false){
 const safety=chain?.joints?chain:registeredArm(chain);if(!safety)return;
 for(let i=0;i<3;i++){
  const j=safety.joints[i];
  // Lap positions require a slightly greater elbow bend than a standing
  // gesture, but must never twist the upper arm or pull the shoulder seam.
  const bend=j.bend+(seated&&i===1?.18:0);
  boundedJoint(T,j.bone.quaternion,j.rest,j.axis,bend,j.twist,j.bone.quaternion);
 }
 safety.upper.updateWorldMatrix(true,true);
 if(safety.probe){
  const severity=safety.probe.stress();
  if(severity>1.015){
   const desired=safety.joints.map(j=>j.bone.quaternion.clone());
   // Smoothly reduce the excursion only when the actual surface stretches.
   // Return toward the native rest pose for this arm, never the other arm,
   // head, body or legs. No movement is invented to hide the distortion.
   let amount=Math.min(.92,1/severity);
   for(let pass=0;pass<4;pass++){
    for(let i=0;i<3;i++){const j=safety.joints[i];j.bone.quaternion.copy(j.rest).slerp(desired[i],amount).normalize();}
    safety.upper.updateWorldMatrix(true,true);
    const strain=safety.probe.stress();if(strain<=1.015)break;
    amount*=Math.min(.78,.93/strain);
   }
  }
 }
}
// Blend a complete, stable solved pose instead of moving a wrist toward
// the target and replacing the elbow pole even at nearly zero weight.
export function blendArmPose(T,chain,base,weight,seated=false){
 const bones=[chain.upper,chain.fore,chain.hand],w=clamp(weight,0,1);
 for(let i=0;i<bones.length;i++)bones[i].quaternion.slerp(base[i],1-w).normalize();
 limitArmChain(T,chain,seated);
 chain.upper.updateWorldMatrix(true,true);
}
