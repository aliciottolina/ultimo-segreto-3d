import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {clone} from './vendor/utils/SkeletonUtils.js';
const url=new URL('./assets/alice-rigged-v73.glb',import.meta.url);
let source;
const load=()=>source??=new GLTFLoader().loadAsync(url.href).catch(e=>{source=null;throw e;});
export async function attachAlice(T,actor){
 if(actor.userData.aliceModel||actor.userData.aliceLoading)return;actor.userData.aliceLoading=true;
 const originals=actor.children.filter(o=>!o.isSprite&&!o.userData.footContact);
 let gltf;try{gltf=await load()}finally{actor.userData.aliceLoading=false}if(!actor.parent||actor.userData.aliceModel)return;
 const model=clone(gltf.scene);model.scale.setScalar(2.08);
 const meshes=[];
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;o.userData.aliceImported=true;o.material=o.material.clone();if(o.material.map){o.material.map.anisotropy=4;o.material.map.needsUpdate=true;}meshes.push(o)}});
 const body=meshes.find(o=>o.isSkinnedMesh&&o.name==='Alice_Detail')??meshes.find(o=>o.isSkinnedMesh&&o.geometry.attributes.position.count>10000);
 if(!body)throw Error('Missing Alice skinned mesh');
 const mixer=new T.AnimationMixer(model),clips=Object.fromEntries(gltf.animations.map(a=>[a.name,a]));
 const idle=mixer.clipAction(clips.Idle),walk=mixer.clipAction(clips.Walk),sit=mixer.clipAction(clips.Sit);
 idle.play();walk.play();sit.play();idle.setEffectiveWeight(1);walk.setEffectiveWeight(0);sit.setEffectiveWeight(0);
 actor.add(model);actor.updateMatrixWorld(true);
 const positions=body.geometry.attributes.position,feet=[];
 for(let i=0;i<positions.count;i++)if(positions.getY(i)<.055)feet.push(i);
 const samples=feet.filter((_,i)=>i%Math.max(1,Math.floor(feet.length/110))===0),v=new T.Vector3(),worldAxis=new T.Vector3(),boneAxis=new T.Vector3(),orientation=new T.Quaternion(),actorOrientation=new T.Quaternion(),coffeeRot=new T.Quaternion();const forearm=body.skeleton.getBoneByName('forearm.R');const contacts=[{side:-1},{side:1}];
 let walkWeight=0,sitWeight=0,coffee=0,lastX=actor.position.x,lastZ=actor.position.z,pace=1;
 const update=(moving,dt,action,ground,seatHeight)=>{
   const speed=dt>0?Math.hypot(actor.position.x-lastX,actor.position.z-lastZ)/dt:0;
   lastX=actor.position.x;lastZ=actor.position.z;
   const seated=action==='sit',k=1-Math.exp(-dt*13);
   walkWeight=T.MathUtils.lerp(walkWeight,moving&&!seated?1:0,1-Math.exp(-dt*9));
   sitWeight=T.MathUtils.lerp(sitWeight,seated?1:0,k);
   pace=T.MathUtils.lerp(pace,T.MathUtils.clamp(speed/2.1,.65,1.8),1-Math.exp(-dt*7));
   walk.setEffectiveTimeScale(pace);
   idle.setEffectiveWeight((1-walkWeight)*(1-sitWeight));
   walk.setEffectiveWeight(walkWeight*(1-sitWeight));sit.setEffectiveWeight(sitWeight);
   mixer.update(dt);
   coffee=T.MathUtils.lerp(coffee,action==='coffee'?1:0,k);
   actor.updateMatrixWorld(true);
   if(forearm&&coffee>.001){actor.getWorldQuaternion(actorOrientation);forearm.getWorldQuaternion(orientation);worldAxis.set(1,0,0).applyQuaternion(actorOrientation);boneAxis.copy(worldAxis).applyQuaternion(orientation.invert());forearm.quaternion.multiply(coffeeRot.setFromAxisAngle(boneAxis,-1.05*coffee));actor.updateMatrixWorld(true);}
   let min=Infinity;for(const f of contacts){f.y=Infinity;f.z=0;f.count=0;}
   for(const i of samples){v.fromBufferAttribute(positions,i);body.applyBoneTransform(i,v);body.localToWorld(v);actor.worldToLocal(v);min=Math.min(min,v.y);const f=contacts[positions.getX(i)<0?0:1];f.y=Math.min(f.y,v.y);f.z+=v.z;f.count++;}
   const groundY=ground-(Number.isFinite(min)?min:0);
   actor.position.y=T.MathUtils.lerp(groundY,seatHeight-.67,sitWeight);for(const f of contacts){f.forward=f.count?f.z/f.count-.06:0;f.lift=Number.isFinite(f.y)?Math.max(0,f.y+actor.position.y-ground):0;}
 };
 for(const o of originals)o.visible=false;
 for(const l of actor.userData.limbs)if(l.contact)l.contact.visible=false;
 actor.userData.aliceModel={update,view:()=>{},meshes,contacts};
 delete actor.userData.cameraMaterials;delete actor.userData.cameraMeshes;delete actor.userData.cameraOpacity;
}
