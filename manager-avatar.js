import {fitHandProportions} from './hand-proportions.js?v=231';
import {applyArmStrainPatch} from './arm-strain-patch.js?v=229-arm';
import {createArmSafety} from './arm-safety.js?v=229-arm';
import {installArmVolume,prepareArmVolumeAsync} from './arm-volume.js?v=229-arm';
import {registerAvatarLOD} from './avatar-lod.js?v=214';
import {applyNPCProportions} from './npc-proportions.js?v=218';
import {npcSurfaceMaterial} from './npc-appearance.js?v=190';
import {cleanerMaterial} from './cleaner-material.js?v=190';
import {createRigGaze,rigForward} from './conversation-gaze.js?v=231';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {clone} from './vendor/utils/SkeletonUtils.js';
import {loadArmSkinPatch,applyArmSkinPatch} from './avatar-arm-skin.js?v=108';
import {createSeatedController,createPoseCache} from './avatar-seat.js?v=160';
import {APPROVED_AVATARS,loadApprovedAvatar} from './approved-avatar.js?v=220';

// Both managers use their own approved one-piece original GLB and native rig.
const variants={carla:{base:'carla',file:'carla',scale:1.22,clearance:APPROVED_AVATARS.carla.clearance*1.22},pau:{base:'lou',file:'lou',scale:1.13,clearance:APPROVED_AVATARS.pau.clearance*1.13}};
const resources=new Map();
const boneName=b=>b.name.toLowerCase().replace(/[^a-z0-9]/g,'');
function load(T,id){
 if(!resources.has(id)){
  const cfg=variants[id],loader=new GLTFLoader(),textureLoader=new T.TextureLoader();
  const url=path=>new URL(path,import.meta.url).href;
  const task=APPROVED_AVATARS[id]?loadApprovedAvatar(id).then(gltf=>({gltf,locked:true})):Promise.all([
   loader.loadAsync(url('./assets/crew/'+cfg.file+'-rigged.glb?v=90')),
   loadArmSkinPatch(cfg.base),
   (async()=>{const r=await fetch(url('./assets/managers/'+id+'-v111.bin'));if(!r.ok||!r.body)throw Error('Missing manager geometry');return new DataView(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());})(),
   textureLoader.loadAsync(url('./assets/managers/'+id+'-v111.jpg'))
  ]).then(([gltf,skin,patch,texture])=>{texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=16;return {gltf,skin,patch,texture};});
  resources.set(id,task.catch(e=>{resources.delete(id);throw e;}));
 }
 return resources.get(id);
}
function variantMesh(T,body,patch,id,texture){
 const source=body.geometry,p=source.attributes.position,N=p.count;
 if(patch.getUint32(0,false)!==0x4d475231||patch.getUint32(4,true)!==N||patch.byteLength!==8+7*N)throw Error('Wrong manager mesh variant');
 const g=source.clone(),pos=g.attributes.position,skin=g.attributes.skinIndex,weights=g.attributes.skinWeight;
 const head=body.skeleton.bones.findIndex(b=>boneName(b)==='head');
 const changed=new Float32Array(N),ix=new Uint16Array(N*4),wt=new Float32Array(N*4);

 for(let i=0;i<N;i++){
  const k=8+6*i,dx=patch.getInt16(k,true)*.0001,dy=patch.getInt16(k+2,true)*.0001,dz=patch.getInt16(k+4,true)*.0001;
  pos.setXYZ(i,p.getX(i)+dx,p.getY(i)+dy,p.getZ(i)+dz);
  changed[i]=Math.hypot(dx,dy,dz);
  const mix=patch.getUint8(8+6*N+i)/255,map=new Map();
  for(let j=0;j<4;j++){const b=skin.getComponent(i,j),v=weights.getComponent(i,j)*(1-mix);map.set(b,(map.get(b)||0)+v);}
  if(mix&&head>=0)map.set(head,(map.get(head)||0)+mix);
  const top=[...map].sort((a,b)=>b[1]-a[1]).slice(0,4),total=top.reduce((s,v)=>s+v[1],0)||1;
  for(let j=0;j<4;j++){ix[4*i+j]=top[j]?.[0]??0;wt[4*i+j]=(top[j]?.[1]??0)/total;}

 }
 // Recalculate the normals only around changed locks; preserve the authored
 // face normals and UV seams elsewhere.
 pos.needsUpdate=true;g.setAttribute('skinIndex',new T.BufferAttribute(ix,4));g.setAttribute('skinWeight',new T.BufferAttribute(wt,4));
 g.computeVertexNormals();const normals=g.attributes.normal,old=source.attributes.normal,v=new T.Vector3(),a=new T.Vector3();
 for(let i=0;i<N;i++){const m=T.MathUtils.smoothstep(changed[i],.006,.045);a.fromBufferAttribute(old,i);v.fromBufferAttribute(normals,i).lerp(a,1-m).normalize();normals.setXYZ(i,v.x,v.y,v.z);}
 // Keep the original mesh face unaltered: the head moves rigidly and natural
 // arm gestures communicate conversation, rather than stretching skin.
 g.morphAttributes={};g.morphTargetsRelative=false;
 g.computeBoundingBox();g.computeBoundingSphere();body.geometry=g;body.updateMorphTargets();
 body.material=body.material.clone();body.material.map=texture;body.material.needsUpdate=true;
 body.boundingSphere=g.boundingSphere.clone();body.boundingSphere.radius=body.boundingSphere.radius*1.35+.25;
}
export async function attachManager(T,actor){
 const id=actor.userData.manager,cfg=variants[id];if(!cfg||actor.userData.aliceModel||actor.userData.managerLoading)return;
 actor.userData.managerLoading=true;let data;try{data=await load(T,id);}finally{actor.userData.managerLoading=false;}
 if(!actor.parent||actor.userData.aliceModel)return;
 const originals=actor.children.filter(o=>!o.isSprite&&!o.userData.footContact&&!o.userData.interactionProp);
 const model=clone(data.gltf.scene),meshes=[],owned=[];
 model.scale.setScalar(cfg.scale);if(!data.locked)applyArmSkinPatch(T,model,data.skin);
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=true;o.userData.aliceImported=true;
 if(data.locked){o.material=cleanerMaterial(T,o.material);
 // Carla retains the original atlas, with the same neutral office lighting as Pau.
 if(o.isSkinnedMesh){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();o.boundingSphere=o.geometry.boundingSphere.clone();o.boundingSphere.radius=o.boundingSphere.radius*1.35+.25;}}
 meshes.push(o);}});
 const body=meshes.find(o=>o.isSkinnedMesh);if(!body)throw Error('Missing manager rig');
 if(!data.locked){variantMesh(T,body,data.patch,id,data.texture);const old=body.material;body.material=npcSurfaceMaterial(T,old);old.dispose();}
 const bones=new Map(body.skeleton.bones.map(b=>[boneName(b),b])),head=bones.get('head');
 if(!head)throw Error('Missing manager head');
 const proportions=applyNPCProportions(T,model,id,body);
 for(const mesh of meshes)if(mesh.isSkinnedMesh){
  let calibrated=false;try{calibrated=await applyArmStrainPatch(T,mesh,id);}catch(e){console.warn('Manager arm skin calibration unavailable',e);}
  if(!calibrated)await prepareArmVolumeAsync(T,mesh);
  if(calibrated||id!=='roby')fitHandProportions(T,mesh,id);
  installArmVolume(T,mesh,{preserveWeights:calibrated,stableBlend:calibrated});registerAvatarLOD(T,mesh);
 }
 if(!actor.parent||actor.userData.aliceModel)return;
 const idle=data.gltf.animations.find(c=>c.name==='Idle');if(!idle)throw Error('Missing manager idle');
 const mixer=new T.AnimationMixer(model);mixer.clipAction(idle).play();
 const priorY=actor.position.y;actor.position.y=0;actor.add(model);actor.updateMatrixWorld(true);
 const faceAnchor=new T.Vector3(...(data.locked?APPROVED_AVATARS[id].face:[0,1.71,.135])).applyMatrix4(body.bindMatrix).applyMatrix4(body.skeleton.boneInverses[body.skeleton.bones.indexOf(head)]);
 mixer.update(0);actor.updateMatrixWorld(true);
 const armSafety=createArmSafety(T,actor,body,id);
 const sitting=createSeatedController(T,actor,model,body,cfg.base),basePose=createPoseCache(body);
 const arms=['l','r'].map(side=>({upper:bones.get('upperarm'+side),fore:bones.get('forearm'+side),hand:bones.get('hand'+side)}));
 for(const arm of arms)arm.side=Math.sign(actor.worldToLocal(arm.upper.getWorldPosition(new T.Vector3())).x);
 const neutral=head.quaternion.clone(),chest=bones.get('chest')??bones.get('spine'),chestNeutral=chest?.quaternion.clone();
 const faceWorld=()=>head.localToWorld(faceAnchor.clone());const gaze=createRigGaze(T,actor,head,null,rigForward(T,body,head),faceWorld);
 let clock=0;
 const parentQ=new T.Quaternion(),headQ=new T.Quaternion(),actorQ=new T.Quaternion(),deltaQ=new T.Quaternion(),axis=new T.Vector3(),worldUp=new T.Vector3(0,1,0),worldRight=new T.Vector3(1,0,0),worldFront=new T.Vector3(0,0,1);
 const expression=(angry=false,talking=false,t=clock,pose=null)=>{
  gaze.reset();
  // Apply yaw and nod in actual character/world axes, not a rig-dependent
  // local Y axis. All facial vertices are rigid to this one head bone.
  const desired=T.MathUtils.clamp(pose?.yaw??actor.userData.managerLook??0,data.locked&&!pose?-1.50:data.locked?-.68:-.55,data.locked&&!pose?1.50:data.locked?.68:.55);
  // A seated manager can naturally turn her shoulders as well as her neck.
  // Restore the seated neutral before every expression, so turns never accumulate.
  const bodyYaw=id!=='carla'&&data.locked&&!pose?T.MathUtils.clamp(desired*.14,-.18,.18):0;
  if(data.locked&&!pose&&chest&&chestNeutral){
   chest.quaternion.copy(chestNeutral);chest.updateWorldMatrix(true,false);
   chest.parent.getWorldQuaternion(parentQ);chest.getWorldQuaternion(headQ);actor.getWorldQuaternion(actorQ);
   deltaQ.setFromAxisAngle(axis.copy(worldUp).applyQuaternion(actorQ),bodyYaw);
   chest.quaternion.copy(parentQ.invert().multiply(deltaQ).multiply(headQ)).normalize();chest.updateWorldMatrix(false,true);
  }
  head.quaternion.copy(neutral);head.updateWorldMatrix(true,false);
  head.parent.getWorldQuaternion(parentQ);head.getWorldQuaternion(headQ);actor.getWorldQuaternion(actorQ);
  deltaQ.setFromAxisAngle(axis.copy(worldUp).applyQuaternion(actorQ),desired-bodyYaw);headQ.premultiply(deltaQ);
  deltaQ.setFromAxisAngle(axis.copy(worldRight).applyQuaternion(actorQ),pose?pose.pitch+(talking?.024*Math.sin(t*12):0):angry?.065:talking?.025*Math.sin(t*5):.009*Math.sin(t*1.7));headQ.premultiply(deltaQ);
  deltaQ.setFromAxisAngle(axis.copy(worldFront).applyQuaternion(actorQ),pose?pose.roll:angry?-.035:talking?.012*Math.sin(t*3.1):.008*Math.sin(t*.8));headQ.premultiply(deltaQ);
  head.quaternion.copy(parentQ.invert().multiply(headQ)).normalize();head.updateWorldMatrix(false,true);
 };

 // The seat controller keeps pelvis and legs anchored. Recoil and emphatic
 // speech only articulate the chest and head on the actual imported skeleton.
 const reaction=(pose,t)=>{
  if(chest){
   chest.parent.getWorldQuaternion(parentQ);chest.getWorldQuaternion(headQ);actor.getWorldQuaternion(actorQ);
   for(const [a,angle] of [[worldRight,pose.chestPitch],[worldUp,pose.chestYaw],[worldFront,pose.chestRoll]]){
    deltaQ.setFromAxisAngle(axis.copy(a).applyQuaternion(actorQ),angle);headQ.premultiply(deltaQ);
   }
   chest.quaternion.copy(parentQ.invert().multiply(headQ)).normalize();chest.updateWorldMatrix(false,true);
  }
  expression(pose.angry,pose.talking,t,pose);armSafety.apply(true);
 };
 // Give seated managers the same real shoe contact shadows as the Dive rigs.
 const positions=body.geometry.attributes.position, sole=[[],[]], minY=body.geometry.boundingBox.min.y;
 for(let i=0;i<positions.count;i++)if(positions.getY(i)<minY+.065)sole[positions.getX(i)<0?0:1].push(i);
 const samples=sole.map(list=>list.filter((_,i)=>i%Math.max(1,Math.ceil(list.length/45))===0));
 const contacts=[{side:-1},{side:1}],point=new T.Vector3(),localPoint=new T.Vector3();
 function updateContacts(surfaceAt,ground){
  actor.updateMatrixWorld(true);
  for(let i=0;i<2;i++){
   const f=contacts[i];let y=Infinity,x=0,z=0,n=0;
   for(const j of samples[i]){point.fromBufferAttribute(positions,j);body.applyBoneTransform(j,point);point.applyMatrix4(body.matrixWorld);y=Math.min(y,point.y);}
   for(const j of samples[i]){point.fromBufferAttribute(positions,j);body.applyBoneTransform(j,point);point.applyMatrix4(body.matrixWorld);if(point.y<=y+.035){localPoint.copy(point);actor.worldToLocal(localPoint);x+=localPoint.x;z+=localPoint.z;n++;}}
   if(!n){f.x=f.side*.12;f.forward=.30;f.ground=ground;f.lift=0;continue;}
   f.x=x/n;f.forward=z/n-.06;localPoint.set(f.x,0,f.forward+.06);actor.localToWorld(localPoint);
   f.ground=surfaceAt?surfaceAt(localPoint.x,localPoint.z):ground;f.lift=Math.max(0,y-f.ground);
  }
 }
 sitting.advance(1,true);
 const update=(moving,dt,action,ground,seatHeight,surfaceAt,sceneSeat=1)=>{
  sceneSeat=typeof sceneSeat==='number'&&Number.isFinite(sceneSeat)?T.MathUtils.clamp(sceneSeat,0,1):1;
  gaze.reset();
  clock+=dt;basePose.restore();mixer.update(dt);basePose.capture();
  // Manager avatars stay in the chair even when gesturing or reaching for the tiny button.
  sitting.advance(dt,sceneSeat>.5);sitting.apply(sceneSeat,ground,.59,surfaceAt,{height:.59,front:.26,sofa:false,clearance:cfg.clearance/cfg.scale*model.scale.y},true);
  armSafety.apply(sceneSeat>.5);
  if(sceneSeat<.00001){actor.position.y=ground;model.position.z=0;actor.updateMatrixWorld(true);}
  neutral.copy(head.quaternion);if(chest)chestNeutral.copy(chest.quaternion);expression(false,false,clock);updateContacts(surfaceAt,ground);
 };
 try{update(false,0,'',0,.59,()=>0);}catch(e){model.removeFromParent();actor.position.y=priorY;throw e;}
 for(const o of originals){o.visible=false;o.removeFromParent();}
 for(const l of actor.userData.limbs??[])if(l.contact)l.contact.visible=false;
 actor.userData.detachedFallback=originals;
 const height=proportions?.height??(body.geometry.boundingBox.max.y-body.geometry.boundingBox.min.y)*model.scale.y;
 actor.userData.aliceModel={update,expression,reaction,gaze,faceWorld,view:()=>{},height,meshes:[...meshes,...owned],contacts,arms,dispose(){
  mixer.stopAllAction();mixer.uncacheRoot(model);
  const skeletons=new Set();for(const mesh of meshes){if(mesh.isSkinnedMesh){skeletons.add(mesh.skeleton);mesh.customDepthMaterial?.dispose();mesh.customDistanceMaterial?.dispose();}if(mesh===body){if(!data.locked)mesh.geometry.dispose();for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material])mat.dispose();}}
  for(const mesh of owned){mesh.geometry.dispose();mesh.material.dispose();}
  for(const skeleton of skeletons)skeleton.dispose();model.removeFromParent();
 }};
 actor.userData.managerModel=true;delete actor.userData.cameraMaterials;delete actor.userData.cameraMeshes;delete actor.userData.cameraOpacity;
}




