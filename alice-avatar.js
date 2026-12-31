import {createRigGaze,rigForward} from './conversation-gaze.js?v=166';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {clone} from './vendor/utils/SkeletonUtils.js';
import {softenWalkArms,refineAvatarMaterial,createNaturalGait} from './avatar-motion.js?v=130';
import {loadArmSkinPatch,applyArmSkinPatch} from './avatar-arm-skin.js?v=108';
import {createSeatedController,createPoseCache} from './avatar-seat.js?v=160';
const url=new URL('./assets/alice-rodin-rigged.glb',import.meta.url);
let source;
const load=()=>source??=new GLTFLoader().loadAsync(url.href).catch(e=>{source=null;throw e;});
export const loadAlicePreview=()=>load();
export async function attachAlice(T,actor){
 if(actor.userData.aliceModel||actor.userData.aliceLoading)return;actor.userData.aliceLoading=true;
 const originals=actor.children.filter(o=>!o.isSprite&&!o.userData.footContact&&!o.userData.interactionProp);
 let gltf,skinPatch;try{[gltf,skinPatch]=await Promise.all([load(),loadArmSkinPatch('alice')])}finally{actor.userData.aliceLoading=false}if(!actor.parent||actor.userData.aliceModel)return;
 const model=clone(gltf.scene);model.scale.setScalar(2.08);applyArmSkinPatch(T,model,skinPatch);
 const meshes=[];
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;o.frustumCulled=true;
 if(o.isSkinnedMesh){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();o.boundingSphere=o.geometry.boundingSphere.clone();o.boundingSphere.radius=o.boundingSphere.radius*1.35+.25;}
 o.userData.aliceImported=true;o.material=refineAvatarMaterial(T,o);meshes.push(o)}});
 const body=meshes.find(o=>o.isSkinnedMesh&&o.name==='Alice_Detail')??meshes.find(o=>o.isSkinnedMesh&&o.geometry.attributes.position.count>10000);
 if(!body)throw Error('Missing Alice skinned mesh');
 const mixer=new T.AnimationMixer(model),clips=Object.fromEntries(gltf.animations.map(a=>[a.name,a]));
 const idle=mixer.clipAction(clips.Idle),walk=mixer.clipAction(softenWalkArms(T,clips.Walk,clips.Idle)),sit=mixer.clipAction(clips.Sit);
 idle.play();walk.play();sit.play();idle.setEffectiveWeight(1);walk.setEffectiveWeight(0);sit.setEffectiveWeight(0);
 actor.add(model);mixer.update(0);actor.updateMatrixWorld(true);
 const gait=createNaturalGait(T,actor,model,body,actor.userData.role||'alice');
 const sitting=createSeatedController(T,actor,model,body,actor.userData.role||'alice');
 const basePose=createPoseCache(body);
 const stageBone=body.skeleton.getBoneByName('head'),chestBone=body.skeleton.getBoneByName('chest');
 const stageBase=stageBone.quaternion.clone();
 const faceAnchor=new T.Vector3(0,.902,.074).applyMatrix4(body.bindMatrix).applyMatrix4(body.skeleton.boneInverses[body.skeleton.bones.indexOf(stageBone)]);
 const faceWorld=()=>stageBone.localToWorld(faceAnchor.clone());
 const gaze=createRigGaze(T,actor,stageBone,chestBone,rigForward(T,body,stageBone),faceWorld);
 const stageQ=new T.Quaternion(),stageP=new T.Quaternion(),stageA=new T.Quaternion(),stageDelta=new T.Quaternion(),stageAxis=new T.Vector3();
 function stageHead(yaw=0,pitch=0,roll=0){gaze.reset();stageBone.quaternion.copy(stageBase);stageBone.updateWorldMatrix(true,false);stageBone.parent.getWorldQuaternion(stageP);stageBone.getWorldQuaternion(stageQ);actor.getWorldQuaternion(stageA);for(const [axis,a] of [[[0,1,0],yaw],[[1,0,0],pitch],[[0,0,1],roll]]){stageAxis.set(...axis).applyQuaternion(stageA);stageQ.premultiply(stageDelta.setFromAxisAngle(stageAxis,a));}stageBone.quaternion.copy(stageP.invert().multiply(stageQ)).normalize();stageBone.updateWorldMatrix(false,true);}
 const positions=body.geometry.attributes.position,feet=[[],[]];
 // Sample both sole meshes separately, retaining the actual rigged foot locations.
 for(let i=0;i<positions.count;i++)if(positions.getY(i)<.067)feet[positions.getX(i)<0?0:1].push(i);
 const samples=feet.map(indices=>indices.filter((_,i)=>i%Math.max(1,Math.ceil(indices.length/80))===0));
 const v=new T.Vector3(),relative=new T.Matrix4(),inverse=new T.Matrix4(),worldAxis=new T.Vector3(),boneAxis=new T.Vector3(),orientation=new T.Quaternion(),actorOrientation=new T.Quaternion(),coffeeRot=new T.Quaternion();const forearm=body.skeleton.getBoneByName('forearm.R');const contacts=[{side:-1},{side:1}];
 let walkWeight=0,sitWeight=0,coffee=0,lastX=actor.position.x,lastZ=actor.position.z;
 const footPoints=samples.map(indices=>new Float32Array(indices.length*3));
 const update=(moving,dt,action,ground,seatHeight,surfaceAt,seatInfo)=>{
   gaze.reset();
   const speed=dt>0?Math.hypot(actor.position.x-lastX,actor.position.z-lastZ)/dt:0;
   lastX=actor.position.x;lastZ=actor.position.z;
   const seated=action==='sit',k=1-Math.exp(-dt*13);
   const dynamics=gait.advance(dt,speed,moving,seated);
  walkWeight=T.MathUtils.lerp(walkWeight,moving&&!seated?1:0,1-Math.exp(-dt*7));
   sitWeight=sitting.advance(dt,seated);
   walk.setEffectiveTimeScale(0);walk.time=dynamics.phase*walk.getClip().duration;
   idle.setEffectiveWeight(1-walkWeight*(1-sitWeight));
   walk.setEffectiveWeight(walkWeight*(1-sitWeight));sit.setEffectiveWeight(0);
   basePose.restore();mixer.update(dt);basePose.capture();gait.apply(walkWeight,sitWeight);
   coffee=T.MathUtils.lerp(coffee,action==='coffee'?1:0,1-Math.exp(-dt*5.5));
   actor.updateMatrixWorld(true);
   gait.sip(coffee,true);gait.interact(action,moving,dt,true);
  const seatedPose=sitting.apply(sitWeight,ground,seatHeight,surfaceAt,seatInfo,seated);
   relative.multiplyMatrices(inverse.copy(actor.matrixWorld).invert(),body.matrixWorld);
   const sin=Math.sin(actor.rotation.y),cos=Math.cos(actor.rotation.y);let targetY=-Infinity;
   for(let side=0;side<2;side++){
    const f=contacts[side],points=footPoints[side];f.y=Infinity;let k=0;
    for(const i of samples[side]){v.fromBufferAttribute(positions,i);body.applyBoneTransform(i,v);v.applyMatrix4(relative);f.y=Math.min(f.y,v.y);points[k++]=v.x;points[k++]=v.y;points[k++]=v.z;}
    // Lowest weighted part of the actual sole, not the pivot or leg joint.
    let x=0,z=0,count=0;
    for(let i=0;i<points.length;i+=3)if(points[i+1]<=f.y+.045){x+=points[i];z+=points[i+2];count++;}
    f.x=count?x/count:f.side*.12;f.forward=count?z/count-.06:0;
    f.ground=surfaceAt?surfaceAt(actor.position.x+f.x*cos+(f.forward+.06)*sin,actor.position.z-f.x*sin+(f.forward+.06)*cos):ground;
    if(Number.isFinite(f.y))targetY=Math.max(targetY,f.ground-f.y);
   }
   const groundY=Number.isFinite(targetY)?targetY:ground;
   if(!seatedPose)actor.position.y=groundY+.001;
   for(const f of contacts)f.lift=Number.isFinite(f.y)?Math.max(0,f.y+actor.position.y-f.ground):0;

 };
 for(const o of originals){o.visible=false;o.removeFromParent();}
 for(const l of actor.userData.limbs)if(l.contact)l.contact.visible=false;
 actor.userData.detachedFallback=originals;
 body.geometry.computeBoundingBox();const height=(body.geometry.boundingBox.max.y-body.geometry.boundingBox.min.y)*model.scale.y;
 for(const child of actor.children)if(child.isSprite&&child.userData.labelAspect)child.position.y=height+.23;
 actor.userData.aliceModel={update,stageHead,gaze,faceWorld,view:()=>{},height,meshes,contacts,hand:gait.hand,arms:gait.arms,dispose(){
  mixer.stopAllAction();mixer.uncacheRoot(model);
  const skeletons=new Set();for(const mesh of meshes){if(mesh.isSkinnedMesh)skeletons.add(mesh.skeleton);for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material])mat.dispose();}
  for(const skeleton of skeletons)skeleton.dispose();model.removeFromParent();
 }};
 delete actor.userData.cameraMaterials;delete actor.userData.cameraMeshes;delete actor.userData.cameraOpacity;
}




