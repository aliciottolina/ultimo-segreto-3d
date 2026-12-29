import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {clone} from './vendor/utils/SkeletonUtils.js';
import {softenWalkArms,refineAvatarMaterial,createNaturalGait} from './avatar-motion.js?v=130';
import {loadArmSkinPatch,applyArmSkinPatch} from './avatar-arm-skin.js?v=108';
import {createSeatedController,createPoseCache} from './avatar-seat.js?v=90';
import {createCastHead,disposeCastHead} from './npc-portrait.js?v=134';
import {castBodyStyle,createCastTorso} from './npc-clothes.js?v=134';
// Only the approved six models are attached here; Alice keeps her existing Rodin rig.
const cleanerBases={cleaner1:'elisabetta',cleaner2:'lou'};
const newCast=new Set(['marta','mike','fra','mirko','andre']);const males=new Set(['mike','fra','mirko','andre']);
let trimTask;const getTrim=()=>trimTask??=fetch(new URL('./assets/npcs/cast-trim-v132.bin',import.meta.url)).then(r=>{if(!r.ok)throw Error('Missing cast trim');return r.arrayBuffer()}).then(b=>new Uint8Array(b));
const models={marta:'lou',mike:'lou',fra:'lou',mirko:'lou',andre:'lou',cleaner1:'eli',cleaner2:'lou',sofia:'sofia',annalisa:'annalisa',michela:'michi',elisabetta:'eli',federica:'federica',lou:'lou'};
const heights={marta:1.19,mike:1.24,fra:1.30,mirko:1.25,andre:1.23,cleaner1:1.04,cleaner2:.98,sofia:1.04,annalisa:.97,michela:1.02,elisabetta:1.03,federica:1.02,lou:1.01};
const cache=new Map();
function load(id){
 if(!cache.has(id)){
  const legacy=new URL(`./assets/crew/${models[id]}-rigged.glb?v=90`,import.meta.url);
  const url=id==='elisabetta'?new URL('./assets/crew/eli-face-v93.glb',import.meta.url):legacy;
  const loader=new GLTFLoader();
  // Preserve gameplay if the new asset ever fails to download; the previous Eli is retained.
  const loading=loader.loadAsync(url.href).catch(error=>{
   if(id==='elisabetta'){console.warn('Elisabetta: retrying previous asset',error);return loader.loadAsync(legacy.href);}
   throw error;
  });
  cache.set(id,loading.catch(e=>{cache.delete(id);throw e;}));
 }
 return cache.get(id);
}
export async function attachCrew(T,actor){
 const id=actor.userData.role;if(!models[id]||actor.userData.aliceModel||actor.userData.crewLoading)return;
 actor.userData.crewLoading=true;
 const originals=actor.children.filter(o=>!o.isSprite&&!o.userData.footContact&&!o.userData.interactionProp);
 let gltf,skinPatch;try{[gltf,skinPatch]=await Promise.all([load(newCast.has(id)||id==='cleaner2'?'lou':id),loadArmSkinPatch(newCast.has(id)?'lou':cleanerBases[id]||id)])}finally{actor.userData.crewLoading=false}
 if(!actor.parent||actor.userData.aliceModel)return;
 const model=clone(gltf.scene);model.scale.setScalar(heights[id]);applyArmSkinPatch(T,model,skinPatch);
 const meshes=[];
 const rebuiltEli=id==='elisabetta'&&gltf.parser?.json?.asset?.generator?.includes('continuous facial retopology');
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;o.frustumCulled=!o.isSkinnedMesh;
 if(o.isSkinnedMesh){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();o.boundingSphere=o.geometry.boundingSphere.clone();o.boundingSphere.radius=o.boundingSphere.radius*1.35+.25;}
 o.userData.aliceImported=true;o.material=rebuiltEli?o.material.clone():refineAvatarMaterial(T,o,id);o.material.side=T.DoubleSide;meshes.push(o)}});
 const body=meshes.filter(o=>o.isSkinnedMesh).sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count)[0];if(!body)throw Error('Missing crew skinned mesh: '+id);
 if(cleanerBases[id]){
  const tex=await new T.TextureLoader().loadAsync(new URL('./assets/npcs/'+id+'-uniform-v129.jpg',import.meta.url).href);
  if(!actor.parent||actor.userData.aliceModel)return;
  tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  body.material.map=tex;body.material.color.setHex(0xffffff);body.material.normalMap=null;body.material.roughnessMap=null;body.material.metalnessMap=null;body.material.metalness=0;body.material.roughness=.88;body.material.needsUpdate=true;
  const g=body.geometry.clone(),p=g.attributes.position,skinIndex=g.attributes.skinIndex,skinWeight=g.attributes.skinWeight;
  const armIDs=new Set(body.skeleton.bones.map((b,i)=>/^(upperarm|forearm|hand|clavicle|shoulder)[lr]$/.test(b.name.toLowerCase().replace(/[^a-z]/g,''))?i:-1).filter(i=>i>=0));
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const ax=Math.abs(x),ss=T.MathUtils.smoothstep;
   if(id==='cleaner1'){
    // More rounded waist, belly, hips and thighs; taper gently at the shoulders
    // and ankles so the existing skeleton still bends naturally.
    const torso=ss(y,.66,.90)*(1-ss(y,1.22,1.45))*(1-ss(ax,.20,.31));
    const hips=ss(y,.24,.63)*(1-ss(y,.91,1.12))*(1-ss(ax,.21,.33));
    const belly=ss(y,.83,.98)*(1-ss(y,1.10,1.25));
    let arm=0;for(let k=0;k<4;k++)if(armIDs.has(skinIndex.getComponent(i,k)))arm+=skinWeight.getComponent(i,k);arm=T.MathUtils.clamp(arm,0,1);const trunk=1-arm;
    x*=1+trunk*(Math.max(.76*torso,.63*hips)+.12*Math.min(torso,hips));z*=1+trunk*(Math.max(.64*torso,.46*hips)+.10*Math.min(torso,hips));
    x+=Math.sign(x)*.047*arm*ss(y,.69,.86)*(1-ss(y,1.27,1.43));
    if(z>0&&ax<.23)z+=.055*belly*(1-ss(ax,.15,.23))*trunk;
    // Rounder cheeks and jaw, thicker neck and a softly shortened face.
    // All face vertices move continuously together, preserving eyes, nose, lips and UVs.
    if(y>1.37){const round=ss(y,1.37,1.52)*(1-ss(y,1.72,1.88));const crown=ss(y,1.49,1.72);x*=1+.32*round+.12*crown;z*=1+.105*round+.045*crown;y=1.67+(y-1.67)*(1-.052*ss(y,1.39,1.56));}

    // Flatten the former neck accessory into a soft raised uniform collar.
    if(y>1.34&&y<1.53&&z>.065&&ax>.055&&ax<.19){const v=ss(y,1.34,1.40)*(1-ss(y,1.47,1.53))*ss(z,.065,.12)*(1-ss(ax,.15,.19));z*=1-.30*v;x*=1-.13*v;}
   }else{const t=ss(y,.20,.75)*(1-ss(y,1.30,1.49))*(1-ss(ax,.17,.32));x*=1-.09*t;z*=1-.05*t;}
   p.setXYZ(i,x,y,z);
  }
  p.needsUpdate=true;g.morphAttributes={};g.morphTargetsRelative=false;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();body.geometry=g;body.updateMorphTargets();body.boundingSphere=g.boundingSphere.clone();body.boundingSphere.radius=body.boundingSphere.radius*1.35+.25;
  // The actual imported skeleton and hands keep the trolley motions articulated.
 }
 let replacementHead=null,replacementTorso=null;
 if(newCast.has(id)){
  const trim=await getTrim();
  if(!actor.parent||actor.userData.aliceModel)return;
  body.material.dispose();body.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.90,side:T.DoubleSide});
  const g=body.geometry.clone(),p=g.attributes.position,skin=g.attributes.skinIndex,weights=g.attributes.skinWeight,ss=T.MathUtils.smoothstep;
  const headId=body.skeleton.bones.findIndex(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')==='head');
  if(headId<0||trim.length!==p.count)throw Error('Invalid original cast rig');
  const armIDs=new Set(body.skeleton.bones.map((b,i)=>/^(upperarm|forearm|hand|clavicle|shoulder)[lr]$/.test(b.name.toLowerCase().replace(/[^a-z]/g,''))?i:-1).filter(i=>i>=0));
  const palette=castBodyStyle(T,id),colors=new Float32Array(p.count*3),armInfluence=new Float32Array(p.count),authoredY=new Float32Array(p.count);
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i),ax=Math.abs(x);
   let arm=0;for(let k=0;k<4;k++)if(armIDs.has(skin.getComponent(i,k)))arm+=weights.getComponent(i,k);arm=T.MathUtils.clamp(arm,0,1);
   // Preserve the animated sleeves and hands; replace the whole lanyard-bearing torso.
   armInfluence[i]=arm;authoredY[i]=y;
   let c=palette.pants.clone();if(arm>.44){c.copy(palette.shirt).lerp(palette.skin,1-ss(y,.965,1.008));}
   else if(y<.15)c.copy(palette.shoe);
   c.multiplyScalar(.95+.035*Math.sin(x*30+y*42)+.015*Math.sin(z*65));colors.set([c.r,c.g,c.b],i*3);
   if(males.has(id)){
    const trunk=1-arm,upper=ss(y,.94,1.10)*(1-ss(y,1.34,1.49))*trunk,hip=ss(y,.36,.78)*(1-ss(y,.99,1.14))*trunk;
    if(z>0&&ax<.255&&y>1.00&&y<1.46){const panel=ss(y,1.00,1.15)*(1-ss(y,1.34,1.46))*(1-ss(ax,.18,.255))*trunk;z=T.MathUtils.lerp(z,.105-.021*Math.pow(Math.min(1,ax/.245),2),panel);}
    const corp=id==='mike'?1:id==='fra'?-1:id==='mirko'?.16:.26;
    x*=1+upper*(.22+corp*.37)+hip*(corp*.27-.11);z*=1+upper*(.05+corp*.43)+hip*corp*.28;
    if(id==='mike'&&z>0&&ax<.25)z+=.075*ss(y,.77,.95)*(1-ss(y,1.18,1.34))*trunk;
    if(id==='fra'&&y<1.08&&y>.20){const q=ss(y,.2,.62)*(1-ss(y,.89,1.08));x*=1-.14*q;z*=1-.13*q;}
   }
   p.setXYZ(i,x,y,z);
  }
  // Old head and its long hair are not reshaped or shown. Remove their faces
  // from the original mesh, retaining the existing skinned body and joints.
  const source=g.index,indices=[],extra=[],legCopies=new Map();
  function legVertex(i){const y=authoredY[i];if(y<=.735)return i;if(legCopies.has(i))return legCopies.get(i);const newIndex=p.count+extra.length;extra.push(i);legCopies.set(i,newIndex);return newIndex;}
  for(let i=0;i<source.count;i+=3){const a=source.getX(i),b=source.getX(i+1),c=source.getX(i+2);const ay=authoredY[a],by=authoredY[b],cy=authoredY[c],lo=Math.min(ay,by,cy),hi=Math.max(ay,by,cy),mean=(ay+by+cy)/3,arm=(armInfluence[a]+armInfluence[b]+armInfluence[c])/3;
   // Keep complete lower-body triangles, including those crossing the hem.
   // Cutting on a per-vertex boolean previously left a jagged gap in the pants.
   const leg=lo<.875&&arm<.5, sleeve=arm>.45&&mean<1.028&&hi<1.065&&trim[a]+trim[b]+trim[c]<2;
   if(leg)indices.push(legVertex(a),legVertex(b),legVertex(c));else if(sleeve)indices.push(a,b,c);}
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  // Duplicate only the upper trousers vertices before tucking them into the
  // shirt. Sleeve triangles retain their original unmodified coordinates.
  for(const [name,attr] of Object.entries(g.attributes)){const a=new attr.array.constructor((attr.count+extra.length)*attr.itemSize);a.set(attr.array);for(let n=0;n<extra.length;n++){const old=extra[n]*attr.itemSize,dst=(attr.count+n)*attr.itemSize;for(let k=0;k<attr.itemSize;k++)a[dst+k]=attr.array[old+k];if(name==='position'){const q=ss(a[dst+1],.735,.815);a[dst]*=1-.34*q;a[dst+2]=-.023+(a[dst+2]+.023)*(1-.43*q);a[dst+1]=Math.min(a[dst+1],.875);}}g.setAttribute(name,new T.BufferAttribute(a,attr.itemSize,attr.normalized));}
  g.setIndex(indices);g.morphAttributes={};g.morphTargetsRelative=false;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();body.geometry=g;body.updateMorphTargets();body.boundingSphere=g.boundingSphere.clone();body.boundingSphere.radius=body.boundingSphere.radius*1.35+.25;
  replacementTorso=createCastTorso(T,id,body);meshes.push(replacementTorso);
  replacementHead=await createCastHead(T,id);if(!actor.parent||actor.userData.aliceModel){disposeCastHead(replacementHead);body.geometry.dispose();body.material.map?.dispose();body.material.dispose();replacementTorso.geometry.dispose();replacementTorso.material.map?.dispose();replacementTorso.material.dispose();return;}replacementHead.matrixAutoUpdate=false;
  replacementHead.matrix.copy(body.skeleton.boneInverses[headId]).multiply(body.bindMatrix);
  body.skeleton.bones[headId].add(replacementHead);
  for(const mesh of replacementHead.userData.meshes){mesh.userData.aliceImported=true;meshes.push(mesh);}
 }
 if(cleanerBases[id]){
  const pos=body.geometry.attributes.position,h=body.geometry.boundingBox.max.y-body.geometry.boundingBox.min.y,hip=h*.465;
  let depth=0;for(let i=0;i<pos.count;i++)if(Math.abs(pos.getY(i)-hip)<.085&&Math.abs(pos.getX(i))<.32)depth=Math.max(depth,-pos.getZ(i));
  actor.userData.kickTarget={height:hip*model.scale.y,depth:Math.max(.14,depth*model.scale.z)};
 }
 const clips=Object.fromEntries(gltf.animations.map(a=>[a.name,a]));
 if(!clips.Idle||!clips.Walk||!clips.Sit)throw Error('Incomplete crew animations: '+id);
 const mixer=new T.AnimationMixer(model),idle=mixer.clipAction(clips.Idle),walk=mixer.clipAction(softenWalkArms(T,clips.Walk,clips.Idle)),sit=mixer.clipAction(clips.Sit);
 idle.play();walk.play();sit.play();idle.setEffectiveWeight(1);walk.setEffectiveWeight(0);sit.setEffectiveWeight(0);
 const pos=body.geometry.attributes.position,feet=[[],[]];
 for(let i=0;i<pos.count;i++)if(pos.getY(i)<.10)feet[pos.getX(i)<0?0:1].push(i);
 const samples=feet.map(indices=>indices.filter((_,i)=>i%Math.max(1,Math.ceil(indices.length/80))===0));
 if(samples.some(a=>!a.length))throw Error('Missing foot geometry: '+id);
 actor.add(model);mixer.update(0);actor.updateMatrixWorld(true);
 const gait=createNaturalGait(T,actor,model,body,newCast.has(id)?'lou':cleanerBases[id]||actor.userData.role||'alice');
 const sitting=createSeatedController(T,actor,model,body,newCast.has(id)?'lou':cleanerBases[id]||actor.userData.role||'alice');
 const basePose=createPoseCache(body);
 const stageBone=body.skeleton.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')==='head');const stageBase=new T.Quaternion();if(stageBone)stageBase.copy(stageBone.quaternion);const stageQ=new T.Quaternion(),stageP=new T.Quaternion(),stageA=new T.Quaternion(),stageDelta=new T.Quaternion(),stageAxis=new T.Vector3();
 function stageHead(yaw=0,pitch=0,roll=0){if(!stageBone)return;stageBone.quaternion.copy(stageBase);stageBone.updateWorldMatrix(true,false);stageBone.parent.getWorldQuaternion(stageP);stageBone.getWorldQuaternion(stageQ);actor.getWorldQuaternion(stageA);for(const [axis,a] of [[[0,1,0],yaw],[[1,0,0],pitch],[[0,0,1],roll]]){stageAxis.set(...axis).applyQuaternion(stageA);stageQ.premultiply(stageDelta.setFromAxisAngle(stageAxis,a));}stageBone.quaternion.copy(stageP.invert().multiply(stageQ)).normalize();stageBone.updateWorldMatrix(false,true);}

 const v=new T.Vector3(),relative=new T.Matrix4(),inverse=new T.Matrix4(),worldAxis=new T.Vector3(),boneAxis=new T.Vector3(),orientation=new T.Quaternion(),actorOrientation=new T.Quaternion(),coffeeRot=new T.Quaternion();
 const forearm=body.skeleton.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')==='forearmr');
 const pelvis=body.skeleton.bones.find(b=>b.name.toLowerCase()==='pelvis');
 const hipHeight=(pelvis?.position.y??.93)*heights[id];
 const legBones=['L','R'].map(side=>['thigh','shin'].map(n=>body.skeleton.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')===(n+side).toLowerCase())));
 const sitCorrection={annalisa:.31,elisabetta:.16,federica:.15,lou:.19,michela:.325,sofia:.125}[id];
 const adjust=new T.Quaternion(),localX=new T.Vector3(1,0,0);
 const contacts=[{side:-1},{side:1}];let walkWeight=0,sitWeight=0,coffee=0,lastX=actor.position.x,lastZ=actor.position.z,stableY=null;
 const footPoints=samples.map(indices=>new Float32Array(indices.length*3));
 const update=(moving,dt,action,ground,seatHeight,surfaceAt,seatInfo)=>{
  const speed=dt>0?Math.hypot(actor.position.x-lastX,actor.position.z-lastZ)/dt:0;
  lastX=actor.position.x;lastZ=actor.position.z;
  const seated=action==='sit',k=1-Math.exp(-dt*13);
  const dynamics=gait.advance(dt,speed,moving,seated);
  walkWeight=T.MathUtils.lerp(walkWeight,moving&&!seated?1:0,1-Math.exp(-dt*7));
  sitWeight=sitting.advance(dt,seated);
  walk.setEffectiveTimeScale(0);walk.time=dynamics.phase*walk.getClip().duration;
  if(newCast.has(id))idle.setEffectiveTimeScale(0);
  idle.setEffectiveWeight(1-walkWeight*(1-sitWeight));walk.setEffectiveWeight(walkWeight*(1-sitWeight));sit.setEffectiveWeight(0);
  basePose.restore();mixer.update(dt);basePose.capture();gait.apply(walkWeight,sitWeight);coffee=T.MathUtils.lerp(coffee,action==='coffee'?1:0,1-Math.exp(-dt*5.5));
  actor.updateMatrixWorld(true);
  gait.sip(coffee,true);gait.interact(action,moving,dt,true);
  const seatedPose=sitting.apply(sitWeight,ground,seatHeight,surfaceAt,seatInfo,seated);
  relative.multiplyMatrices(inverse.copy(actor.matrixWorld).invert(),body.matrixWorld);
  const sin=Math.sin(actor.rotation.y),cos=Math.cos(actor.rotation.y);let targetY=-Infinity;
  for(let side=0;side<2;side++){
   const f=contacts[side],points=footPoints[side];f.y=Infinity;let k=0;
   for(const i of samples[side]){v.fromBufferAttribute(pos,i);body.applyBoneTransform(i,v);v.applyMatrix4(relative);f.y=Math.min(f.y,v.y);points[k++]=v.x;points[k++]=v.y;points[k++]=v.z;}
   let x=0,z=0,count=0;for(let i=0;i<points.length;i+=3)if(points[i+1]<=f.y+.035){x+=points[i];z+=points[i+2];count++;}
   f.x=count?x/count:f.side*.12;f.forward=count?z/count-.06:0;
   f.ground=surfaceAt?surfaceAt(actor.position.x+f.x*cos+(f.forward+.06)*sin,actor.position.z-f.x*sin+(f.forward+.06)*cos):ground;
   if(Number.isFinite(f.y))targetY=Math.max(targetY,f.ground-f.y);
  }
  const groundY=Number.isFinite(targetY)?targetY:ground;
  if(!seatedPose){
   if(newCast.has(id)){const desired=groundY+.001;stableY=stableY===null||dt===0?desired:T.MathUtils.lerp(stableY,desired,1-Math.exp(-dt*(moving?12:5)));actor.position.y=stableY;}
   else actor.position.y=groundY+.001;
  }else if(newCast.has(id))stableY=actor.position.y;

  if(stageBone)stageBase.copy(stageBone.quaternion);
  for(const f of contacts)f.lift=Number.isFinite(f.y)?Math.max(0,f.y+actor.position.y-f.ground):0;
 };
 // Respect the original actor interface, camera fade, contact shadows and multiplayer.
 for(const o of originals){o.visible=false;o.removeFromParent();}
 for(const l of actor.userData.limbs??[])if(l.contact)l.contact.visible=false;
 actor.userData.detachedFallback=originals;
 body.geometry.computeBoundingBox();const height=(newCast.has(id)?1.90:(body.geometry.boundingBox.max.y-body.geometry.boundingBox.min.y))*model.scale.y;
 actor.userData.aliceModel={update,stageHead,view:()=>{},height,meshes,contacts,...(replacementHead?{faceWorld:()=>replacementHead.localToWorld(new T.Vector3(0,1.66,.08))}:{}),hand:gait.hand,arms:gait.arms,dispose(){
  mixer.stopAllAction();mixer.uncacheRoot(model);
  if(replacementHead)disposeCastHead(replacementHead);
  const skeletons=new Set();for(const mesh of meshes){if(replacementHead?.userData.meshes.includes(mesh))continue;if(mesh.isSkinnedMesh)skeletons.add(mesh.skeleton);if((cleanerBases[id]||newCast.has(id))&&mesh===body){mesh.geometry.dispose();mesh.material.map?.dispose();}if(mesh===replacementTorso){mesh.geometry.dispose();mesh.material.map?.dispose();}for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material])mat.dispose();}
  for(const skeleton of skeletons)skeleton.dispose();model.removeFromParent();
 }};
 actor.userData.crewRigged=true;delete actor.userData.cameraMaterials;delete actor.userData.cameraMeshes;delete actor.userData.cameraOpacity;
 update(false,0,'',0,.59,()=>0);
}


