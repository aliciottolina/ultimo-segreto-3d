import {makeDivaMaterial} from './adaptive.js';
const base=new URL('./assets/',import.meta.url);
const cdn='https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/';
let source;
function loadSource(){
 return source??=Promise.all([import(cdn+'loaders/GLTFLoader.js'),import(cdn+'utils/SkeletonUtils.js'),fetch(new URL('alice-meta.json',base)).then(r=>{if(!r.ok)throw Error('Avatar metadata');return r.json()})]).then(async ([{GLTFLoader},utils,meta])=>{
  const gltf=await new GLTFLoader().loadAsync(new URL('alice.glb',base).href);
  return {gltf,clone:utils.clone,meta};
 }).catch(e=>{source=null;throw e});
}
export async function attachAlice(T,actor){
 const original=actor.children.slice();
 const {gltf,clone,meta}=await loadSource();
 if(!actor.parent)return;
 const model=clone(gltf.scene);model.scale.setScalar(1.86);
 const meshes=[],adapt=[];
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;o.userData.aliceImported=true;meshes.push(o)}});
 await Promise.all(meshes.map(async mesh=>{
  if(mesh.isSkinnedMesh){try{adapt.push(await makeDivaMaterial(T,mesh,meta,['alice-front.jpg','alice-diag.jpg'].map(f=>new URL(f,base).href)))}catch(e){console.warn('Alice texture fallback',e);mesh.material=mesh.material.clone()}}
  else mesh.material=mesh.material.clone();
 }));
 if(!actor.parent){adapt.forEach(a=>a.dispose());return}
 // Keep the existing rig available for input/seat logic; only hide its geometry.
 original.forEach(o=>{if(!o.userData.footContact&&!o.isSprite)o.visible=false});
 actor.add(model);actor.updateMatrixWorld(true);
 const mixer=new T.AnimationMixer(model),idle=mixer.clipAction(gltf.animations.find(a=>a.name==='Idle_test')),walk=mixer.clipAction(gltf.animations.find(a=>a.name==='Walk_test'));
 idle.play();walk.play();walk.setEffectiveWeight(0);
 const skinned=meshes.find(m=>m.isSkinnedMesh);
 const bones=Object.fromEntries(skinned.skeleton.bones.map(b=>[b.name,b]));
 const rest=skinned.skeleton.bones.map(b=>({b,q:b.quaternion.clone(),p:b.position.clone(),s:b.scale.clone()}));
 const footVertices=[];const position=skinned.geometry.attributes.position;
 for(let i=0;i<position.count;i++)if(position.getY(i)<.055)footVertices.push(i);
 const samples=footVertices.filter((_,i)=>i%Math.max(1,Math.floor(footVertices.length/100))===0);
 const v=new T.Vector3(),w=new T.Vector3(),q=new T.Quaternion(),rootQ=new T.Quaternion(),parentQ=new T.Quaternion(),axis=new T.Vector3(1,0,0);
 let blend=0,wasSeated=false;
 function resetBones(){for(const r of rest){r.b.quaternion.copy(r.q);r.b.position.copy(r.p);r.b.scale.copy(r.s)}}
 function pointBone(name,childName,direction){
  const b=bones[name],child=bones[childName];if(!b||!child)return;
  actor.updateMatrixWorld(true);
  b.getWorldPosition(v);child.getWorldPosition(w);w.sub(v).normalize();
  actor.getWorldQuaternion(rootQ);
  const target=new T.Vector3(...direction).applyQuaternion(rootQ).normalize();
  q.setFromUnitVectors(w,target);
  b.parent.getWorldQuaternion(parentQ);
  b.quaternion.premultiply(parentQ.clone().invert().multiply(q).multiply(parentQ));
 }
 function update(moving,dt,action,ground,seatHeight){
  if(action==='sit'){
   if(!wasSeated){resetBones();for(const side of ['L','R']){pointBone('thigh.'+side,'shin.'+side,[0,-.12,1]);pointBone('shin.'+side,'foot.'+side,[0,-1,.12]);}wasSeated=true;}
   actor.position.y=seatHeight-.455*model.scale.y+.035;
  }else{
   if(wasSeated){resetBones();wasSeated=false;}
   blend=T.MathUtils.lerp(blend,moving?1:0,1-Math.exp(-dt*12));
   idle.setEffectiveWeight(1-blend);walk.setEffectiveWeight(blend);walk.setEffectiveTimeScale(1.25);
   mixer.update(dt);
   // Correct the actual deformed shoe sole against the floor, not the pelvis.
   actor.updateMatrixWorld(true);let min=Infinity;
   for(const i of samples){v.fromBufferAttribute(position,i);skinned.applyBoneTransform(i,v);skinned.localToWorld(v);min=Math.min(min,v.y-actor.position.y)}
   actor.position.y=ground-(Number.isFinite(min)?min:0);
  }
 }
 actor.userData.aliceModel={update,view:camera=>adapt.forEach(a=>a.update(camera)),meshes};
 delete actor.userData.cameraMaterials;delete actor.userData.cameraMeshes;delete actor.userData.cameraOpacity;
}
