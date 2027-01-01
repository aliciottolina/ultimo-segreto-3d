// The supplied Roby source is a continuous mesh with both hands buried in the
// trouser pockets. Keep visible wrists attached to their authored pocket
// anchors; don't stretch the jeans to fake a detached hand. The native head,
// spine and leg animations remain live in all stages.
export function createPocketArms(T,actor,mesh){
 const bones=mesh.skeleton.bones, inv=mesh.skeleton.boneInverses;
 const find=n=>bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')===n);
 const pelvis=find('pelvis');if(!pelvis)throw Error('Missing Roby pelvis');
 const ip=inv[bones.indexOf(pelvis)];
 const bindPoint=b=>new T.Vector3().applyMatrix4(inv[bones.indexOf(b)].clone().invert()).applyMatrix4(ip);
 const chains=['l','r'].map(side=>{
  const upper=find('upperarm'+side),fore=find('forearm'+side),hand=find('hand'+side);
  if(!upper||!fore||!hand)throw Error('Missing Roby pocket arm');
  const rest=[upper,fore,hand].map(b=>{const i=bones.indexOf(b),p=bones.indexOf(b.parent),m=inv[i].clone().invert();if(p>=0)m.premultiply(inv[p]);const q=new T.Quaternion();m.decompose(new T.Vector3(),q,new T.Vector3());return q;});
  return {upper,fore,hand,wrist:bindPoint(hand),elbow:bindPoint(fore),rest};
 });
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),D=new T.Vector3(),K=new T.Vector3(),dir=new T.Vector3(),pole=new T.Vector3(),goal=new T.Vector3(),elbow=new T.Vector3();
 const from=new T.Vector3(),to=new T.Vector3(),pq=new T.Quaternion(),wq=new T.Quaternion(),dq=new T.Quaternion(),pelvisQ=new T.Quaternion();
 function rotate(b,a,t){
  if(a.lengthSq()<1e-10||t.lengthSq()<1e-10)return;
  dq.setFromUnitVectors(a.normalize(),t.normalize());
  b.parent.getWorldQuaternion(pq);b.getWorldQuaternion(wq);
  b.quaternion.copy(pq.invert().multiply(dq).multiply(wq)).normalize();
  b.updateWorldMatrix(false,true);
 }
 function apply(){
  actor.updateMatrixWorld(true);pelvis.getWorldQuaternion(pelvisQ);
  for(const {upper,fore,hand,wrist,elbow:restElbow,rest} of chains){
   upper.quaternion.copy(rest[0]);fore.quaternion.copy(rest[1]);hand.quaternion.copy(rest[2]);upper.updateWorldMatrix(true,true);
   pelvis.localToWorld(goal.copy(wrist));pelvis.localToWorld(elbow.copy(restElbow));
   upper.getWorldPosition(A);fore.getWorldPosition(B);hand.getWorldPosition(C);
   const l1=A.distanceTo(B),l2=B.distanceTo(C);
   dir.subVectors(goal,A);const len=dir.length();
   if(len<1e-8||l1<1e-7||l2<1e-7)continue;
   dir.multiplyScalar(1/len);const distance=T.MathUtils.clamp(len,Math.abs(l1-l2)+.0001,l1+l2-.0001);
   D.copy(A).addScaledVector(dir,distance);
   pole.subVectors(elbow,A);pole.addScaledVector(dir,-pole.dot(dir));
   if(pole.lengthSq()<1e-8){pole.subVectors(B,A);pole.addScaledVector(dir,-pole.dot(dir));}
   if(pole.lengthSq()<1e-8)continue;
   pole.normalize();const along=(l1*l1-l2*l2+distance*distance)/(2*distance);
   K.copy(A).addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-along*along)));
   rotate(upper,from.subVectors(B,A),to.subVectors(K,A));
   fore.getWorldPosition(B);hand.getWorldPosition(C);
   rotate(fore,from.subVectors(C,B),to.subVectors(D,B));
   // Since the authored native bind rotations are identity, align the wrist
   // with the pelvis, retaining the visible hand/pocket seam across torso turns.
   hand.parent.getWorldQuaternion(pq);
   hand.quaternion.copy(pq.invert().multiply(pelvisQ)).normalize();hand.updateWorldMatrix(false,true);
  }
  actor.updateMatrixWorld(true);
 }
 return {apply,chains};
}
