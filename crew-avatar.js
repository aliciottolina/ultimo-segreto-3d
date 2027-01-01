import {fitHandProportions} from './hand-proportions.js?v=231';
import {applyArmStrainPatch} from './arm-strain-patch.js?v=229-arm';
import {createArmSafety} from './arm-safety.js?v=229-arm';
import {installArmVolume,prepareArmVolumeAsync} from './arm-volume.js?v=229-arm';
import {registerAvatarLOD} from './avatar-lod.js?v=214';
import {applyElbowPatch} from './elbow-patches.js?v=184';
import {npcSurfaceMaterial,refineNPCSurface,tuneNPCSurface} from './npc-appearance.js?v=190';
import {applyNPCProportions} from './npc-proportions.js?v=218';
import {cleanerMaterial} from './cleaner-material.js?v=209';
import {applyDivaProportions} from './diva-proportions.js?v=172';
import {createRigGaze,rigForward} from './conversation-gaze.js?v=231';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {APPROVED_AVATARS,loadApprovedAvatar} from './approved-avatar.js?v=220';
import {createPocketArms} from './roby-pocket-arms.js?v=229-arm';
import {clone} from './vendor/utils/SkeletonUtils.js';
import {softenWalkArms,refineAvatarMaterial,createNaturalGait} from './avatar-motion.js?v=130';
import {loadArmSkinPatch,applyArmSkinPatch} from './avatar-arm-skin.js?v=108';
import {createSeatedController,createPoseCache} from './avatar-seat.js?v=213';
import {repairAnnalisaArms} from './annalisa-arm-rig.js?v=147';
import {createMirkoCurls} from './mirko-curly.js?v=139';
// Native original rig for all approved playable avatars; retain the earlier NPC assets.
const approvedNPCs=new Set(['fra','mike','mirko','roby','marta']);
const approvedDives=new Set(['alice','sofia','elisabetta','lou','michela','annalisa']);
// Both approved source meshes use the same locked shaded material and native rig pipeline as Annalisa.
const exactCleaners=new Set(['cleaner1','cleaner2']);
const stableCast=id=>newCast.has(id)||exactCleaners.has(id);
const newCast=new Set(['marta','mike','fra','mirko','andre','roby']);const males=new Set(['mike','fra','mirko','andre','roby']);

const models={alice:'alice',roby:'roby',marta:'marta',mike:'lou',fra:'lou',mirko:'lou',andre:'lou',cleaner1:'bionda',cleaner2:'castana',sofia:'sofia',annalisa:'annalisa',michela:'michi',elisabetta:'eli',federica:'federica',lou:'lou'};
// All seven approved source rigs are about 1.90 units tall. Match the
// smaller playable characters to Annalisa's approved in-office size.
// Keep Federica's existing height and every NPC's individual proportions.
export const DIVA_WORLD_SCALE=Object.freeze({alice:1.10,sofia:1.10,annalisa:1.10,michela:1.10,elisabetta:1.10,federica:1.16,lou:1.10});
const heights={...DIVA_WORLD_SCALE,annalisa:DIVA_WORLD_SCALE.annalisa*1.9007823/1.6500001,roby:1.10,marta:1.14,mike:1.07,fra:1.13,mirko:1.10,andre:1.10,cleaner1:1.25,cleaner2:1.12};
const cache=new Map();
function load(id){
 if(approvedDives.has(id)||approvedNPCs.has(id)||exactCleaners.has(id))return loadApprovedAvatar(id);
 if(!cache.has(id)){
  const legacy=new URL(`./assets/crew/${models[id]}-rigged.glb?v=90`,import.meta.url);
  const url=males.has(id)?new URL('./assets/npcs/'+id+'-rig-v135.glb',import.meta.url):id==='elisabetta'?new URL('./assets/crew/eli-face-v93.glb',import.meta.url):legacy;
  const loader=new GLTFLoader();
  // Preserve gameplay if the new asset ever fails to download; the previous Eli is retained.
  const exactOriginal=id==='annalisa'||id==='federica',exactRoby=id==='roby';
  const loadOriginal=async()=>{
   const root=exactRoby?'./assets/npcs/roby-v160/':id==='federica'?'./assets/crew/federica-v151/':exactOriginal?'./assets/crew/annalisa-v145/':`./assets/npcs/${models[id]}-v148/`;
   const urls=Array.from({length:exactRoby?13:id==='federica'?14:exactOriginal?13:id==='cleaner1'?12:11},(_,i)=>new URL(root+'part-'+String(i).padStart(2,'0'),import.meta.url));
   const parts=[];let next=0;await Promise.all(Array.from({length:3},async()=>{while(next<urls.length){const i=next++,r=await fetch(urls[i],{signal:AbortSignal.timeout?.(16000)});if(!r.ok)throw Error('Original avatar model download');parts[i]=await r.arrayBuffer();}}));
   const source=new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'));
   const glb=await new Response(source).arrayBuffer();
   return loader.parseAsync(glb,new URL('./assets/npcs/',import.meta.url).href);
  };
  const loading=((exactCleaners.has(id)||exactOriginal||exactRoby)?loadOriginal():loader.loadAsync(url.href)).catch(error=>{
   if(id==='elisabetta'){console.warn(id+': retrying previous asset',error);return loader.loadAsync(legacy.href);}
   throw error;
  });
  cache.set(id,loading.catch(e=>{cache.delete(id);throw e;}));
 }
 return cache.get(id);
}
// Keep the original Annalisa eye/glasses atlas legible in a close shot, without
// touching any facial vertex, UV, baked color, head animation or other avatar.
// At distance the ordinary mip chain still prevents texture shimmer.
function preserveAnnalisaEyeDetail(T,material){
 if(!material?.emissiveMap)return;
 const previous=material.onBeforeCompile,priorKey=material.customProgramCacheKey?.();
 const sample='texture2D( emissiveMap, vEmissiveMapUv )';
 const chunk=T.ShaderChunk.emissivemap_fragment;
 if(!chunk?.includes(sample))return;
 material.onBeforeCompile=function(shader,renderer){
  previous?.call(this,shader,renderer);
  shader.vertexShader='varying vec3 vAnnalisaEyeRest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAnnalisaEyeRest=position;');
  shader.fragmentShader='varying vec3 vAnnalisaEyeRest;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',chunk.replace(sample,`texture2D( emissiveMap, vEmissiveMapUv, -1.65 * (1.0-smoothstep(0.135,0.175,abs(vAnnalisaEyeRest.x))) * smoothstep(1.32,1.365,vAnnalisaEyeRest.y) * (1.0-smoothstep(1.465,1.50,vAnnalisaEyeRest.y)) * smoothstep(0.05,0.115,vAnnalisaEyeRest.z) * (1.0-smoothstep(3.2,5.3,length(vViewPosition))) )`));
 };
 material.customProgramCacheKey=()=> (priorKey||'')+'|annalisa-original-eye-detail-v206';material.needsUpdate=true;
}
// Selector shares exactly the gameplay GLB cache. If an old-model network fallback
// occurs, the selector keeps the matching full-body render instead of the wrong face.
export async function loadCrewPreview(id){
 if(!approvedDives.has(id)&&id!=='annalisa'&&id!=='federica')throw Error('Not a playable Diva: '+id);
 const gltf=await load(id),generator=gltf.parser?.json?.asset?.generator?.toLowerCase()||'';
 if(!generator.includes('locked original '+id))throw Error('Unexpected original GLB: '+id);
 return gltf;
}
// Mike's spectacles follow the native head bone in precisely the same bind space
// as his original skinned face. Dimensions are fitted to the v135 head mesh.
function addMikeGlasses(T,body,head,meshes){
 if(!head)return;const bone=body.skeleton.bones.indexOf(head);if(bone<0)return;
 const group=new T.Group();group.name='Mike prescription glasses';group.applyMatrix4(new T.Matrix4().multiplyMatrices(body.skeleton.boneInverses[bone],body.bindMatrix));head.add(group);
 const frame=new T.MeshStandardMaterial({color:0x282323,roughness:.43,metalness:.15,toneMapped:false});
 const zz=x=>.207-.058*Math.pow(Math.abs(x)/.135,1.5);
 const tube=(points,r,closed=false)=>{const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed,'centripetal');const mesh=new T.Mesh(new T.TubeGeometry(path,closed?44:16,r,8,closed),frame);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.aliceImported=true;mesh.userData.ownedMikeGlasses=true;group.add(mesh);meshes.push(mesh);};
 for(const side of [-1,1]){
  const points=[];for(let i=0;i<20;i++){const t=i*2*Math.PI/20,co=Math.cos(t),si=Math.sin(t),x=side*.073+.051*Math.sign(co)*Math.pow(Math.abs(co),.68),y=1.727+.033*Math.sign(si)*Math.pow(Math.abs(si),.68);points.push([x,y,zz(x)]);}tube(points,.0047,true);
  tube([[side*.124,1.742,zz(.124)],[side*.144,1.741,.121],[side*.152,1.731,.054],[side*.143,1.716,-.035]],.0036);
 }
 tube([[-.022,1.735,zz(.022)],[0,1.741,.212],[.022,1.735,zz(.022)]],.0042);
}
export async function attachCrew(T,actor){
 const id=actor.userData.role;if(!models[id]||actor.userData.aliceModel||actor.userData.crewLoading)return;
 actor.userData.crewLoading=true;
 const originals=actor.children.filter(o=>!o.isSprite&&!o.userData.footContact&&!o.userData.interactionProp);
 let gltf,skinPatch,martaTexture;try{[gltf,skinPatch,martaTexture]=await Promise.all([load(id),(approvedDives.has(id)||approvedNPCs.has(id)||males.has(id)||exactCleaners.has(id)||id==='federica')?null:loadArmSkinPatch(id==='marta'?'elisabetta':id),id==='marta'&&!approvedNPCs.has(id)?new T.TextureLoader().loadAsync(new URL('./assets/npcs/marta-v137.jpg',import.meta.url).href):null])}finally{actor.userData.crewLoading=false}
 if(!actor.parent||actor.userData.aliceModel)return;
 const exactAnnalisa=id==='annalisa'&&gltf.parser?.json?.asset?.generator?.includes('locked original Annalisa');
 const exactCleaner=exactCleaners.has(id)&&gltf.parser?.json?.asset?.generator?.includes('locked original '+id+' face');
 if(exactCleaners.has(id)&&!exactCleaner)throw Error('Wrong approved cleaner model: '+id);
 const exactFederica=id==='federica'&&gltf.parser?.json?.asset?.generator?.includes('locked original federica');
 const exactRoby=id==='roby'&&gltf.parser?.json?.asset?.generator?.includes('locked original roby');
 if(id==='roby'&&!exactRoby)throw Error('Wrong approved Roby model');
 const exactNew=approvedDives.has(id)&&gltf.parser?.json?.asset?.generator?.includes('locked original '+id+' face');
 if(approvedDives.has(id)&&!exactNew)throw Error('Wrong approved Diva model: '+id);
 const exactNPC=approvedNPCs.has(id)&&gltf.parser?.json?.asset?.generator?.includes('locked original '+id+' face');
 if(approvedNPCs.has(id)&&!exactNPC)throw Error('Wrong approved NPC: '+id);
 const locked=exactAnnalisa||exactCleaner||exactFederica||exactRoby||exactNew||exactNPC;
 // A failed download may retain the prior model and its prior arm patch.
 if(id==='federica'&&!exactFederica){try{skinPatch=await loadArmSkinPatch(id);}catch(e){console.warn('Federica previous arm patch unavailable',e);}if(!actor.parent||actor.userData.aliceModel)return;}
 const model=clone(gltf.scene);model.scale.setScalar(heights[id]);if(!males.has(id)&&!locked)applyArmSkinPatch(T,model,skinPatch);
 const meshes=[];let martaTrousers=null;const npc=stableCast(id),bakedNPC=exactCleaner||exactRoby||exactNPC;
 const rebuiltEli=id==='elisabetta'&&gltf.parser?.json?.asset?.generator?.includes('continuous facial retopology');
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=npc;o.frustumCulled=true;
 if(o.isSkinnedMesh){if(males.has(id)&&!exactRoby&&!exactNPC)o.geometry=refineNPCSurface(T,o.geometry);if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();o.boundingSphere=o.geometry.boundingSphere.clone();o.boundingSphere.radius=o.boundingSphere.radius*1.35+.25;}
 o.userData.aliceImported=true;o.material=bakedNPC?cleanerMaterial(T,o.material,exactCleaner):npc?npcSurfaceMaterial(T,o.material):rebuiltEli||locked?o.material.clone():refineAvatarMaterial(T,o,id);o.material.side=T.DoubleSide;if(locked&&!bakedNPC){o.material.toneMapped=false;if(o.material.emissiveMap)o.material.emissiveMap.anisotropy=16;}meshes.push(o)}});
 const body=meshes.filter(o=>o.isSkinnedMesh).sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count)[0];if(!body)throw Error('Missing crew skinned mesh: '+id);
 const divaProportion=locked&&DIVA_WORLD_SCALE[id]?applyDivaProportions(T,model,id,body):null;
 if(exactAnnalisa){actor.userData.crewLoading=true;try{await repairAnnalisaArms(T,body);}catch(e){console.warn('Annalisa: previous arm rig retained',e);}finally{actor.userData.crewLoading=false;}if(!actor.parent||actor.userData.aliceModel)return;}
 if(locked&&DIVA_WORLD_SCALE[id]&&!(id==='annalisa'&&exactNew)){actor.userData.crewLoading=true;try{await applyElbowPatch(T,body,id);}catch(e){console.warn('Elbow correction retained original rig for '+id,e);}finally{actor.userData.crewLoading=false;}if(!actor.parent||actor.userData.aliceModel)return;}
 if(id==='mirko'&&!exactNPC){const curls=createMirkoCurls(T,body);if(curls){curls.receiveShadow=true;curls.material.toneMapped=false;meshes.push(curls);}}
 // The five NPCs have fully modeled surfaces and native UVs. No face
 // projection, cut-off head, separate sleeves, or photo-stretched cheek.
 if(id==='marta'&&!exactNPC){
  // One continuous authored skinned mesh: no detached head or face projection.
  // Change the real facial proportions, straighten the tilt and retain the original UVs.
  const g=body.geometry.clone(),p=g.attributes.position,n=g.attributes.normal,ss=T.MathUtils.smoothstep;
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const ang=-.255*ss(y,1.44,1.64),c=Math.cos(ang),s=Math.sin(ang),dx=x+.010,dy=y-1.60;
   x=c*dx-s*dy-.010;y=s*dx+c*dy+1.60;
   const front=ss(z,.045,.13),cheek=ss(y,1.60,1.68)*(1-ss(y,1.725,1.78))*front,jaw=ss(y,1.53,1.60)*(1-ss(y,1.65,1.71))*front;
   x*=1+.105*cheek-.12*jaw;z+=.006*cheek;
   p.setXYZ(i,x,y,z);
   if(n){const nx=n.getX(i),ny=n.getY(i);n.setXYZ(i,c*nx-s*ny,s*nx+c*ny,n.getZ(i));}
  }
  p.needsUpdate=true;if(n)n.needsUpdate=true;g.morphAttributes={};g.morphTargetsRelative=false;
  g.computeBoundingBox();g.computeBoundingSphere();body.geometry=g;body.updateMorphTargets();
  martaTexture.flipY=false;martaTexture.colorSpace=T.SRGBColorSpace;martaTexture.anisotropy=16;
  body.material.map=martaTexture;body.material.color.setHex(0xffffff);body.material.normalMap=null;body.material.roughnessMap=null;body.material.metalnessMap=null;body.material.roughness=.86;body.material.metalness=0;tuneNPCSurface(T,body.material);
  body.boundingSphere=g.boundingSphere.clone();body.boundingSphere.radius=body.boundingSphere.radius*1.35+.25;
  // Retire actual cargo-leg faces; retain the native waistband, torso, hands
  // and shoes. The tailored trousers use a smooth, separately rigged surface.
  const ix=g.index.array,kept=[];
  for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2],x=(p.getX(a)+p.getX(b)+p.getX(c))/3,y=(p.getY(a)+p.getY(b)+p.getY(c))/3;if(!(y>.172&&y<.88&&Math.abs(x)<.286))kept.push(a,b,c);}
  g.setIndex(new T.BufferAttribute(new Uint32Array(kept),1));
  const rings=[[.153,.159,-.014,.078,.092],[.21,.153,-.019,.087,.095],[.28,.148,-.025,.082,.089],[.40,.142,-.014,.084,.085],[.53,.135,.006,.083,.086],[.66,.132,-.015,.103,.112],[.77,.125,-.018,.116,.137],[.84,.121,-.007,.115,.149],[.902,.123,-.008,.106,.143],[.932,.123,-.009,.095,.135]];
  const pts=[],indices=[],joint=[],weights=[],N=56;
  const bone=name=>body.skeleton.bones.findIndex(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')===name);
  for(const side of [-1,1]){
   const suffix=side<0?'l':'r',thigh=bone('thigh'+suffix),shin=bone('shin'+suffix),foot=bone('foot'+suffix),pelvis=bone('pelvis'),start=pts.length/3;
   if([thigh,shin,foot,pelvis].some(v=>v<0))throw Error('Missing trouser rig bones');
   for(const [y,cx,cz,rx,rz] of rings){
    const upper=ss(y,.45,.61),pel=ss(y,.845,.965)*.70,ankle=(1-ss(y,.13,.215))*.46;
    for(let j=0;j<N;j++){const a=j*Math.PI*2/N,sy=Math.sin(a),co=Math.cos(a),dr=1+.026*Math.abs(sy)**16;
     pts.push(side*(cx+rx*co*dr),y,cz+rz*sy*dr);
     joint.push(thigh,shin,pelvis,foot);weights.push(upper*(1-pel),(1-upper)*(1-ankle),upper*pel,(1-upper)*ankle);
    }
   }
   for(let i=0;i<rings.length-1;i++)for(let j=0;j<N;j++){const a=start+i*N+j,b=start+i*N+(j+1)%N,c=b+N,d=a+N;if(side===1)indices.push(a,c,b,a,d,c);else indices.push(a,b,c,a,c,d);}
  }
  const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(pts,3));tg.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4));tg.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));tg.setIndex(indices);tg.computeVertexNormals();tg.computeBoundingSphere();
  martaTrousers=new T.SkinnedMesh(tg,tuneNPCSurface(T,new T.MeshStandardMaterial({color:0x222329,roughness:.92,metalness:0,side:T.DoubleSide})));
  martaTrousers.bind(body.skeleton,body.bindMatrix);martaTrousers.castShadow=true;martaTrousers.receiveShadow=true;martaTrousers.frustumCulled=true;martaTrousers.boundingSphere=body.boundingSphere.clone();martaTrousers.userData.aliceImported=true;body.add(martaTrousers);meshes.push(martaTrousers);

 }
 const npcProportion=npc?applyNPCProportions(T,model,id,body):null;
 if(exactCleaner){
  const pos=body.geometry.attributes.position,h=body.geometry.boundingBox.max.y-body.geometry.boundingBox.min.y,hip=h*.465;
  let depth=0;for(let i=0;i<pos.count;i++)if(Math.abs(pos.getY(i)-hip)<.085&&Math.abs(pos.getX(i))<.32)depth=Math.max(depth,-pos.getZ(i));
  actor.userData.kickTarget={height:hip*model.scale.y,depth:Math.max(.14,depth*model.scale.z)};
 }
 if(id==='annalisa'&&exactNew)for(const mesh of meshes)preserveAnnalisaEyeDetail(T,mesh.material);
 for(const mesh of meshes)if(mesh.isSkinnedMesh){
  if(!(exactRoby&&exactNPC)){
   let calibrated=false;try{calibrated=await applyArmStrainPatch(T,mesh,id);}catch(e){console.warn('Arm skin calibration unavailable for '+id,e);}
   if(!calibrated)await prepareArmVolumeAsync(T,mesh);
   if(calibrated||id!=='roby')fitHandProportions(T,mesh,id);
  installArmVolume(T,mesh,{preserveWeights:calibrated,stableBlend:calibrated});
  }
  registerAvatarLOD(T,mesh);
 }
 if(!actor.parent||actor.userData.aliceModel)return;
 const clips=Object.fromEntries(gltf.animations.map(a=>[a.name,a]));
 if(!clips.Idle||!clips.Walk||!clips.Sit)throw Error('Incomplete crew animations: '+id);
 const mixer=new T.AnimationMixer(model),idle=mixer.clipAction(clips.Idle),walk=mixer.clipAction(softenWalkArms(T,clips.Walk,clips.Idle)),sit=mixer.clipAction(clips.Sit);
 idle.play();walk.play();sit.play();idle.setEffectiveWeight(1);walk.setEffectiveWeight(0);sit.setEffectiveWeight(0);
 const pos=body.geometry.attributes.position,feet=[[],[]];
 for(let i=0;i<pos.count;i++)if(pos.getY(i)<.10)feet[pos.getX(i)<0?0:1].push(i);
 const samples=feet.map(indices=>indices.filter((_,i)=>i%Math.max(1,Math.ceil(indices.length/80))===0));
 if(samples.some(a=>!a.length))throw Error('Missing foot geometry: '+id);
 actor.add(model);mixer.update(0);actor.updateMatrixWorld(true);
 const gait=createNaturalGait(T,actor,model,body,id==='marta'?'elisabetta':id==='roby'?'roby':newCast.has(id)?'lou':actor.userData.role||'alice');
 const pocketSafe=exactRoby&&exactNPC;
 const armSafety=createArmSafety(T,actor,body,id,{pocketHands:pocketSafe});
 const sitting=createSeatedController(T,actor,model,body,id==='marta'?'elisabetta':id==='roby'?'roby':newCast.has(id)||id==='alice'&&exactNew?'lou':actor.userData.role||'alice',{pocketHands:pocketSafe});
 const pocketArms=pocketSafe?createPocketArms(T,actor,body):null;
 const basePose=createPoseCache(body);
 const stageBone=body.skeleton.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')==='head');const stageBase=new T.Quaternion();if(stageBone)stageBase.copy(stageBone.quaternion);
 const chestBone=body.skeleton.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')==='chest')??body.skeleton.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')==='spine');
 const castHeadId=body.skeleton.bones.indexOf(stageBone);
 const boxTop=body.geometry.boundingBox.max.y;
 const faceAnchor=new T.Vector3(...(exactNew||exactNPC||exactCleaner?APPROVED_AVATARS[id].face:newCast.has(id)?[0,id==='marta'?1.72:1.71,.13]:[0,boxTop-.19,.13]));
 if(npcProportion?.headLift)faceAnchor.y+=npcProportion.headLift;
 if(castHeadId>=0)faceAnchor.applyMatrix4(body.bindMatrix).applyMatrix4(body.skeleton.boneInverses[castHeadId]);
 const faceWorld=()=>stageBone.localToWorld(faceAnchor.clone());
 const gaze=stageBone?createRigGaze(T,actor,stageBone,null,rigForward(T,body,stageBone),faceWorld):null;if(id==='mike'&&!exactNPC)addMikeGlasses(T,body,stageBone,meshes);const stageQ=new T.Quaternion(),stageP=new T.Quaternion(),stageA=new T.Quaternion(),stageDelta=new T.Quaternion(),stageAxis=new T.Vector3();
 function stageHead(yaw=0,pitch=0,roll=0){if(!stageBone)return;gaze?.reset();stageBone.quaternion.copy(stageBase);stageBone.updateWorldMatrix(true,false);stageBone.parent.getWorldQuaternion(stageP);stageBone.getWorldQuaternion(stageQ);actor.getWorldQuaternion(stageA);for(const [axis,a] of [[[0,1,0],yaw],[[1,0,0],pitch],[[0,0,1],roll]]){stageAxis.set(...axis).applyQuaternion(stageA);stageQ.premultiply(stageDelta.setFromAxisAngle(stageAxis,a));}stageBone.quaternion.copy(stageP.invert().multiply(stageQ)).normalize();stageBone.updateWorldMatrix(false,true);}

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
  gaze?.reset();
  const measuredSpeed=dt>0?Math.hypot(actor.position.x-lastX,actor.position.z-lastZ)/dt:0;
  // Their synchronized route advances at .86 units/s. Doorway/room changes
  // are not real strides and must never trigger the running/jumping gait.
  const speed=npc?Math.min(measuredSpeed,exactCleaner?1.08:id==='fra'?1.75:id==='marta'?1.65:1.25):measuredSpeed;
  lastX=actor.position.x;lastZ=actor.position.z;
  const seated=action==='sit',k=1-Math.exp(-dt*13);
  const dynamics=gait.advance(dt,speed,moving,seated);
  walkWeight=T.MathUtils.lerp(walkWeight,moving&&!seated?1:0,1-Math.exp(-dt*7));
  sitWeight=sitting.advance(dt,seated);
  walk.setEffectiveTimeScale(0);walk.time=dynamics.phase*walk.getClip().duration;
  if(newCast.has(id))idle.setEffectiveTimeScale(.72);
  idle.setEffectiveWeight(1-walkWeight*(1-sitWeight));walk.setEffectiveWeight(walkWeight*(1-sitWeight));sit.setEffectiveWeight(0);
  basePose.restore();mixer.update(dt);basePose.capture();gait.apply(walkWeight,sitWeight);coffee=T.MathUtils.lerp(coffee,action==='coffee'?1:0,1-Math.exp(-dt*5.5));
  actor.updateMatrixWorld(true);
  gait.sip(coffee,true);gait.interact(action,moving,dt,true);
  const exactSeat=(exactNew||exactNPC||exactCleaner)&&(seatInfo||seated)?{height:seatHeight,front:seatHeight>.605?.50:.35,sofa:seatHeight>.605,...seatInfo,clearance:APPROVED_AVATARS[id].clearance*model.scale.y}:seatInfo;
  const seatedPose=sitting.apply(sitWeight,ground,seatHeight,surfaceAt,exactSeat,seated);
  pocketArms?.apply();armSafety.apply(seatedPose);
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
   if(newCast.has(id)||exactCleaner){const desired=groundY+.001;stableY=stableY===null||dt===0||moving||measuredSpeed>3||Math.abs(desired-stableY)>.15?desired:T.MathUtils.lerp(stableY,desired,1-Math.exp(-dt*12));actor.position.y=Math.max(desired-.002,Math.min(desired+.008,stableY));}
   else actor.position.y=groundY+.001;
  }else if(stableCast(id))stableY=actor.position.y;

  if(stageBone)stageBase.copy(stageBone.quaternion);
  for(const f of contacts)f.lift=Number.isFinite(f.y)?Math.max(0,f.y+actor.position.y-f.ground):0;
 };
 // Respect the original actor interface, camera fade, contact shadows and multiplayer.
 for(const o of originals){o.visible=false;o.removeFromParent();}
 for(const l of actor.userData.limbs??[])if(l.contact)l.contact.visible=false;
 actor.userData.detachedFallback=originals;
 body.geometry.computeBoundingBox();const height=npcProportion?.height??divaProportion?.height??(body.geometry.boundingBox.max.y-body.geometry.boundingBox.min.y)*model.scale.y;
 // Keep multiplayer names clear of the head at the new world scale.
 if(DIVA_WORLD_SCALE[id])for(const child of actor.children)if(child.isSprite&&child.userData.labelAspect)child.position.y=height+.23;
 actor.userData.aliceModel={update,stageHead,gaze,view:()=>{},height,meshes,contacts,...(stageBone?{faceWorld}:{}),hand:gait.hand,arms:pocketSafe?[]:gait.arms,dispose(){
  mixer.stopAllAction();mixer.uncacheRoot(model);
  const skeletons=new Set();for(const mesh of meshes){if(mesh.isSkinnedMesh){skeletons.add(mesh.skeleton);mesh.customDepthMaterial?.dispose();mesh.customDistanceMaterial?.dispose();}if(id==='marta'&&!exactNPC&&mesh===body){mesh.geometry.dispose();mesh.material.map?.dispose();}if(mesh===martaTrousers||mesh.userData.ownedCurlyHair||mesh.userData.ownedStraightHair||mesh.userData.ownedCleanerGarment||mesh.userData.ownedMikeGlasses)mesh.geometry.dispose();for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material])mat.dispose();}
  for(const skeleton of skeletons)skeleton.dispose();model.removeFromParent();
 }};
 actor.userData.crewRigged=true;delete actor.userData.cameraMaterials;delete actor.userData.cameraMeshes;delete actor.userData.cameraOpacity;
 update(false,0,'',0,.59,()=>0);
}




