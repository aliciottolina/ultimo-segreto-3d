import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {clone} from './vendor/utils/SkeletonUtils.js';
import {softenWalkArms} from './avatar-motion.js?v=84';
// Only the approved six models are attached here; Alice keeps her existing Rodin rig.
const models={sofia:'sofia',annalisa:'annalisa',michela:'michi',elisabetta:'eli',federica:'federica',lou:'lou'};
const heights={sofia:1.04,annalisa:.97,michela:1.02,elisabetta:1.03,federica:1.02,lou:1.01};
const cache=new Map();
function load(id){
 if(!cache.has(id)){
  const url=new URL(`./assets/crew/${models[id]}-rigged.glb?v=88`,import.meta.url);
  cache.set(id,new GLTFLoader().loadAsync(url.href).catch(e=>{cache.delete(id);throw e;}));
 }
 return cache.get(id);
}
export async function attachCrew(T,actor){
 const id=actor.userData.role;if(!models[id]||actor.userData.aliceModel||actor.userData.crewLoading)return;
 actor.userData.crewLoading=true;
 const originals=actor.children.filter(o=>!o.isSprite&&!o.userData.footContact);
 let gltf;try{gltf=await load(id)}finally{actor.userData.crewLoading=false}
 if(!actor.parent||actor.userData.aliceModel)return;
 const model=clone(gltf.scene);model.scale.setScalar(heights[id]);
 const meshes=[];
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;o.frustumCulled=false;o.userData.aliceImported=true;o.material=o.material.clone();if(o.material.map){o.material.map.anisotropy=4;o.material.map.needsUpdate=true;}meshes.push(o)}});
 const body=meshes.find(o=>o.isSkinnedMesh);if(!body)throw Error('Missing crew skinned mesh: '+id);
 const clips=Object.fromEntries(gltf.animations.map(a=>[a.name,a]));
 if(!clips.Idle||!clips.Walk||!clips.Sit)throw Error('Incomplete crew animations: '+id);
 const mixer=new T.AnimationMixer(model),idle=mixer.clipAction(clips.Idle),walk=mixer.clipAction(softenWalkArms(T,clips.Walk,clips.Idle)),sit=mixer.clipAction(clips.Sit);
 idle.play();walk.play();sit.play();idle.setEffectiveWeight(1);walk.setEffectiveWeight(0);sit.setEffectiveWeight(0);
 const pos=body.geometry.attributes.position,feet=[[],[]];
 for(let i=0;i<pos.count;i++)if(pos.getY(i)<.10)feet[pos.getX(i)<0?0:1].push(i);
 const samples=feet.map(indices=>indices.filter((_,i)=>i%Math.max(1,Math.floor(indices.length/160))===0));
 if(samples.some(a=>!a.length))throw Error('Missing foot geometry: '+id);
 actor.add(model);actor.updateMatrixWorld(true);
 const v=new T.Vector3(),relative=new T.Matrix4(),inverse=new T.Matrix4(),worldAxis=new T.Vector3(),boneAxis=new T.Vector3(),orientation=new T.Quaternion(),actorOrientation=new T.Quaternion(),coffeeRot=new T.Quaternion();
 const forearm=body.skeleton.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')==='forearmr');
 const pelvis=body.skeleton.bones.find(b=>b.name.toLowerCase()==='pelvis');
 const hipHeight=(pelvis?.position.y??.93)*heights[id];
 const legBones=['L','R'].map(side=>['thigh','shin'].map(n=>body.skeleton.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')===(n+side).toLowerCase())));
 const sitCorrection={annalisa:.31,elisabetta:.16,federica:.15,lou:.19,michela:.325,sofia:.125}[id];
 const adjust=new T.Quaternion(),localX=new T.Vector3(1,0,0);
 const contacts=[{side:-1},{side:1}];let walkWeight=0,sitWeight=0,coffee=0,lastX=actor.position.x,lastZ=actor.position.z,pace=1;
 const update=(moving,dt,action,ground,seatHeight,surfaceAt)=>{
  const speed=dt>0?Math.hypot(actor.position.x-lastX,actor.position.z-lastZ)/dt:0;
  lastX=actor.position.x;lastZ=actor.position.z;
  const seated=action==='sit',k=1-Math.exp(-dt*13);
  walkWeight=T.MathUtils.lerp(walkWeight,moving&&!seated?1:0,1-Math.exp(-dt*9));
  sitWeight=T.MathUtils.lerp(sitWeight,seated?1:0,k);
  pace=T.MathUtils.lerp(pace,T.MathUtils.clamp(speed/1.5,.36,2.1),1-Math.exp(-dt*8));
  walk.setEffectiveTimeScale(pace);
  idle.setEffectiveWeight((1-walkWeight)*(1-sitWeight));walk.setEffectiveWeight(walkWeight*(1-sitWeight));sit.setEffectiveWeight(sitWeight);
  mixer.update(dt);coffee=T.MathUtils.lerp(coffee,action==='coffee'?1:0,k);
  // Fit the seated leg angle to each model's actual leg length and to sofa/chair height.
  if(sitWeight>.002){const angle=(sitCorrection+Math.max(0,seatHeight-.59)*2.5)*sitWeight;for(const [thigh,shin] of legBones){thigh?.quaternion.multiply(adjust.setFromAxisAngle(localX,angle));shin?.quaternion.multiply(adjust.setFromAxisAngle(localX,-angle));}}
  actor.updateMatrixWorld(true);
  if(forearm&&coffee>.001){actor.getWorldQuaternion(actorOrientation);forearm.getWorldQuaternion(orientation);worldAxis.set(1,0,0).applyQuaternion(actorOrientation);boneAxis.copy(worldAxis).applyQuaternion(orientation.invert());forearm.quaternion.multiply(coffeeRot.setFromAxisAngle(boneAxis,-1.05*coffee));actor.updateMatrixWorld(true);}
  relative.multiplyMatrices(inverse.copy(actor.matrixWorld).invert(),body.matrixWorld);
  const sin=Math.sin(actor.rotation.y),cos=Math.cos(actor.rotation.y);let targetY=-Infinity;
  for(let side=0;side<2;side++){
   const f=contacts[side],points=[];f.y=Infinity;
   for(const i of samples[side]){v.fromBufferAttribute(pos,i);body.applyBoneTransform(i,v);v.applyMatrix4(relative);f.y=Math.min(f.y,v.y);points.push([v.x,v.y,v.z]);}
   let x=0,z=0,count=0;for(const p of points)if(p[1]<=f.y+.035){x+=p[0];z+=p[2];count++;}
   f.x=count?x/count:f.side*.12;f.forward=count?z/count-.06:0;
   f.ground=surfaceAt?surfaceAt(actor.position.x+f.x*cos+(f.forward+.06)*sin,actor.position.z-f.x*sin+(f.forward+.06)*cos):ground;
   if(Number.isFinite(f.y))targetY=Math.max(targetY,f.ground-f.y);
  }
  const groundY=Number.isFinite(targetY)?targetY:ground;
  actor.position.y=T.MathUtils.lerp(groundY+.001,seatHeight+.075-hipHeight,sitWeight);
  for(const f of contacts)f.lift=Number.isFinite(f.y)?Math.max(0,f.y+actor.position.y-f.ground):0;
 };
 // Respect the original actor interface, camera fade, contact shadows and multiplayer.
 for(const o of originals)o.visible=false;
 for(const l of actor.userData.limbs??[])if(l.contact)l.contact.visible=false;
 actor.userData.aliceModel={update,view:()=>{},meshes,contacts};
 actor.userData.crewRigged=true;delete actor.userData.cameraMaterials;delete actor.userData.cameraMeshes;delete actor.userData.cameraOpacity;
 update(false,0,'',0,.59,()=>0);
}
