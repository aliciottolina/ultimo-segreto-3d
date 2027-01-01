// A common seated articulation for the Rodin and DIVA rigs. Every target is
// specified in avatar/world space, not in the two incompatible bone axes.
export function createSeatedController(T,actor,model,mesh,role,options={}){
 const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
 const bmap=new Map(mesh.skeleton.bones.map(b=>[b.name.toLowerCase().replace(/[^a-z0-9]/g,''),b]));
 const bone=n=>bmap.get(n),pelvis=bone('pelvis'),spine=bone('spine'),chest=bone('chest'),head=bone('head');
 actor.updateMatrixWorld(true);
 const actorQ=new T.Quaternion(),actorInv=new T.Quaternion(),parentQ=new T.Quaternion(),worldQ=new T.Quaternion(),delta=new T.Quaternion(),q=new T.Quaternion(),restQ=new T.Quaternion();
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),D=new T.Vector3(),K=new T.Vector3(),dir=new T.Vector3(),pole=new T.Vector3(),v0=new T.Vector3(),v1=new T.Vector3(),target=new T.Vector3(),local=new T.Vector3(),axis=new T.Vector3();
 const xAxis=new T.Vector3(1,0,0),yAxis=new T.Vector3(0,1,0),zAxis=new T.Vector3(0,0,1);
 actor.getWorldQuaternion(actorQ);actorInv.copy(actorQ).invert();
 const parts=['l','r'].map(side=>{
  const thigh=bone('thigh'+side),shin=bone('shin'+side),foot=bone('foot'+side),upper=bone('upperarm'+side),fore=bone('forearm'+side),hand=bone('hand'+side);
  thigh.getWorldPosition(A);shin.getWorldPosition(B);foot.getWorldPosition(C);
  const hip=actor.worldToLocal(A.clone()),ankle=actor.worldToLocal(C.clone()),legLen=A.distanceTo(B),shinLen=B.distanceTo(C);
  foot.getWorldQuaternion(q);const footRest=actorInv.clone().multiply(q);
  fore.getWorldPosition(A);hand.getWorldPosition(B);const finger=B.clone().sub(A).normalize().applyQuaternion(actorInv);
  hand.getWorldQuaternion(q);const handRest=actorInv.clone().multiply(q);
  return {thigh,shin,foot,upper,fore,hand,hip,ankle,legLen,shinLen,footRest,handRest,finger,side:Math.sign(hip.x)};
 });
 const hipHeight=parts.reduce((sum,p)=>sum+p.hip.y,0)/2;
 const pelvisRest=pelvis.position.clone();
 let p=0,clock=0,lastSeat=null;
 function advance(dt,seated){p=clamp(p+(seated?dt/.78:-dt/.66),0,1);clock+=dt;return p*p*(3-2*p);}
 function rotate(b,from,to){
  if(from.lengthSq()<1e-10||to.lengthSq()<1e-10)return;
  delta.setFromUnitVectors(from.normalize(),to.normalize());
  b.parent.getWorldQuaternion(parentQ);b.getWorldQuaternion(worldQ);
  b.quaternion.copy(parentQ.invert().multiply(delta).multiply(worldQ)).normalize();b.updateWorldMatrix(false,true);
 }
 function solve(first,second,end,goal,poleDirection){
  first.getWorldPosition(A);second.getWorldPosition(B);end.getWorldPosition(C);
  const l1=A.distanceTo(B),l2=B.distanceTo(C);
  dir.subVectors(goal,A);const distance=clamp(dir.length(),Math.abs(l1-l2)+.003,(l1+l2)*.995);dir.normalize();
  D.copy(A).addScaledVector(dir,distance);
  pole.copy(poleDirection).addScaledVector(dir,-poleDirection.dot(dir)).normalize();
  if(pole.lengthSq()<.001)pole.copy(yAxis).addScaledVector(dir,-yAxis.dot(dir)).normalize();
  const along=(l1*l1-l2*l2+distance*distance)/(2*distance),bend=Math.sqrt(Math.max(0,l1*l1-along*along));K.copy(A).addScaledVector(dir,along).addScaledVector(pole,bend);
  rotate(first,v0.subVectors(B,A),v1.subVectors(K,A));
  second.getWorldPosition(B);end.getWorldPosition(C);rotate(second,v0.subVectors(C,B),v1.subVectors(D,B));
 }
 function worldRotation(b,rotation,amount=1){
  b.parent.getWorldQuaternion(parentQ);q.copy(parentQ.invert()).multiply(rotation);b.quaternion.slerp(q,amount).normalize();b.updateWorldMatrix(false,true);
 }
 function apply(w,ground,seatHeight,surfaceAt,seatInfo,seated){
  if(seatInfo)lastSeat=seatInfo;
  const seat=lastSeat??{height:seatHeight,front:seatHeight>.605?.50:.35,sofa:seatHeight>.605};
  if(w<.00001){model.position.z=0;lastSeat=null;return false;}
  const front=seat.front??(seat.sofa?.50:.35),height=seat.height??seatHeight;
  // Sit nearer the usable front of deep sofas; otherwise a short thigh ends
  // inside the cushion and the shin cuts through its base.
  const forward=Math.max(.06,front-(seat.sofa?.145:.16));
  model.position.z=forward*w;
  // These are hip-to-cushion distances measured from the actual mesh during
  // seated QA. The floor under each foot is evaluated separately.
  const clearance=seat.clearance??({alice:.145,annalisa:.090,elisabetta:.113,federica:.135,lou:.129,michela:.106,sofia:.140}[role]??.145);
  actor.position.y=lerp(ground,height+clearance-hipHeight,w);
  // Start from idle posture (not the old baked, mismatched sitting clip).
  if(pelvis&&role!=='alice')pelvis.position.copy(pelvisRest);
  const lean=(.035+.13*Math.sin(Math.PI*p))*w;
  if(spine)spine.rotateX(lean*.55);
  if(chest)chest.rotateX(lean*.45+.004*Math.sin(clock*1.7)*w);
  if(head)head.rotateX(-lean*.48);
  actor.updateMatrixWorld(true);actor.getWorldQuaternion(actorQ);actorInv.copy(actorQ).invert();
  for(const leg of parts){
   // Feet remain flat on their floor, with the knees in front of the hip.
   // The smaller rig has shorter shins and needs a modestly sloped thigh.
   const reach=leg.legLen*.88;
   local.set(leg.ankle.x*.92,leg.ankle.y,lerp(leg.ankle.z,forward+leg.hip.z+reach+.038,w));
   actor.localToWorld(local);const floor=surfaceAt?surfaceAt(local.x,local.z):ground;
   target.copy(local);target.y=floor+leg.ankle.y;
   pole.copy(zAxis).applyQuaternion(actorQ);const bendDirection=pole.clone();
   solve(leg.thigh,leg.shin,leg.foot,target,bendDirection);
   restQ.copy(actorQ).multiply(leg.footRest);worldRotation(leg.foot,restQ,w);
   const toe=bone('toe'+(leg.thigh.name.toLowerCase().endsWith('l')?'l':'r'));
   if(toe)toe.quaternion.slerp(q.identity(),w);
  }
  actor.updateMatrixWorld(true);
  if(!options.pocketHands)for(const leg of parts){
   // Place each wrist over the corresponding thigh. Fingers follow the thigh
   // line rather than jutting up or dangling below the cushion.
   leg.thigh.getWorldPosition(A);leg.shin.getWorldPosition(B);
   target.lerpVectors(A,B,.66);
   axis.copy(xAxis).applyQuaternion(actorQ);target.addScaledVector(axis,leg.side*(role==='roby'?.10:.038));
   target.y+=role==='sofia'?.120:.106;target.addScaledVector(zAxis.clone().applyQuaternion(actorQ),.018);
   leg.hand.getWorldPosition(C);target.lerpVectors(C,target,w);
   const elbowPole=new T.Vector3(leg.side*.82,-.36,-.45).normalize().applyQuaternion(actorQ);
   solve(leg.upper,leg.fore,leg.hand,target,elbowPole);
   // Rotate the hands from their authored rest orientation, independent of rig axes.
   const desired=new T.Vector3(leg.side*.10,-.40,.91).normalize();
   delta.setFromUnitVectors(leg.finger,desired);
   restQ.copy(actorQ).multiply(delta).multiply(leg.handRest);worldRotation(leg.hand,restQ,w*.90);
  }
  actor.updateMatrixWorld(true);return true;
 }
 return {advance,apply,get progress(){return p}};
}

// Three's mixer skips writes for unchanged animation tracks. Restore the last
// unmodified mixer pose before each update, otherwise procedural offsets on
// a constant track accumulate (most visibly on Alice's spine/neck).
export function createPoseCache(mesh){
 const bones=mesh.skeleton.bones,states=bones.map(b=>({q:b.quaternion.clone(),p:b.position.clone(),s:b.scale.clone()}));
 return {
  restore(){for(let i=0;i<bones.length;i++){const b=bones[i],v=states[i];b.quaternion.copy(v.q);b.position.copy(v.p);b.scale.copy(v.s);}},
  capture(){for(let i=0;i<bones.length;i++){const b=bones[i],v=states[i];v.q.copy(b.quaternion);v.p.copy(b.position);v.s.copy(b.scale);}}
 };
}

