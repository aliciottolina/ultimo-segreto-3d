import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {clone} from './vendor/utils/SkeletonUtils.js';
import {softenWalkArms,refineAvatarMaterial,createNaturalGait} from './avatar-motion.js?v=130';
import {loadArmSkinPatch,applyArmSkinPatch} from './avatar-arm-skin.js?v=108';
import {createSeatedController,createPoseCache} from './avatar-seat.js?v=90';
import {createMirkoCurls} from './mirko-curly.js?v=139';
import {sculptCleaner2,attachCleanerStraightHair} from './cleaner2-style.js?v=141';
// Only the approved six models are attached here; Alice keeps her existing Rodin rig.
const cleanerBases={cleaner1:'lou',cleaner2:'lou'};
const newCast=new Set(['marta','mike','fra','mirko','andre']);const males=new Set(['mike','fra','mirko','andre']);

const models={marta:'eli',mike:'lou',fra:'lou',mirko:'lou',andre:'lou',cleaner1:'lou',cleaner2:'lou',sofia:'sofia',annalisa:'annalisa',michela:'michi',elisabetta:'eli',federica:'federica',lou:'lou'};
const heights={marta:1.14,mike:1.07,fra:1.13,mirko:1.10,andre:1.10,cleaner1:1.04,cleaner2:.98,sofia:1.04,annalisa:.97,michela:1.02,elisabetta:1.03,federica:1.02,lou:1.01};
const cache=new Map();
function load(id){
 if(!cache.has(id)){
  const legacy=new URL(`./assets/crew/${models[id]}-rigged.glb?v=90`,import.meta.url);
  const url=males.has(id)?new URL('./assets/npcs/'+id+'-rig-v135.glb',import.meta.url):id==='elisabetta'?new URL('./assets/crew/eli-face-v93.glb',import.meta.url):legacy;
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
 let gltf,skinPatch,martaTexture;try{[gltf,skinPatch,martaTexture]=await Promise.all([load(cleanerBases[id]||id),males.has(id)?null:loadArmSkinPatch(id==='marta'?'elisabetta':cleanerBases[id]||id),id==='marta'?new T.TextureLoader().loadAsync(new URL('./assets/npcs/marta-v137.jpg',import.meta.url).href):null])}finally{actor.userData.crewLoading=false}
 if(!actor.parent||actor.userData.aliceModel)return;
 const model=clone(gltf.scene);model.scale.setScalar(heights[id]);if(!males.has(id))applyArmSkinPatch(T,model,skinPatch);
 const meshes=[];let martaTrousers=null;
 const rebuiltEli=id==='elisabetta'&&gltf.parser?.json?.asset?.generator?.includes('continuous facial retopology');
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;o.frustumCulled=!o.isSkinnedMesh;
 if(o.isSkinnedMesh){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();o.boundingSphere=o.geometry.boundingSphere.clone();o.boundingSphere.radius=o.boundingSphere.radius*1.35+.25;}
 o.userData.aliceImported=true;o.material=rebuiltEli?o.material.clone():refineAvatarMaterial(T,o,id);o.material.side=T.DoubleSide;meshes.push(o)}});
 const body=meshes.filter(o=>o.isSkinnedMesh).sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count)[0];if(!body)throw Error('Missing crew skinned mesh: '+id);
 if(id==='mirko'){const curls=createMirkoCurls(T,body);if(curls)meshes.push(curls);}
 if(cleanerBases[id]){
  const [tex,hair]=await Promise.all([
   new T.TextureLoader().loadAsync(new URL(id==='cleaner1'?'./assets/npcs/cleaner1-v140.jpg':'./assets/npcs/cleaner2-v141.jpg',import.meta.url).href),
   fetch(new URL('./assets/npcs/cast-hair-v131.bin',import.meta.url)).then(r=>{if(!r.ok)throw Error('Missing hair mask');return r.arrayBuffer()}).then(b=>new Uint8Array(b))
  ]);
  if(!actor.parent||actor.userData.aliceModel)return;
  tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  body.material.map=tex;body.material.color.setHex(0xffffff);body.material.normalMap=null;body.material.roughnessMap=null;body.material.metalnessMap=null;body.material.metalness=0;body.material.roughness=.88;body.material.needsUpdate=true;
  const g=body.geometry.clone(),p=g.attributes.position,skinIndex=g.attributes.skinIndex,skinWeight=g.attributes.skinWeight;
  const armIDs=new Set(body.skeleton.bones.map((b,i)=>/^(upperarm|forearm|hand|clavicle|shoulder)[lr]$/.test(b.name.toLowerCase().replace(/[^a-z]/g,''))?i:-1).filter(i=>i>=0));
  if(id==='cleaner2')sculptCleaner2(T,g,hair);
  else for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const ax=Math.abs(x),ss=T.MathUtils.smoothstep;
   if(id==='cleaner1'){
    // Keep the native rig and UVs, sculpt a rounder face and a soft, full silhouette.
    const ox=x,oy=y,oz=z,h=hair?.[i]??0;
    let arm=0;for(let k=0;k<4;k++)if(armIDs.has(skinIndex.getComponent(i,k)))arm+=skinWeight.getComponent(i,k);
    arm=T.MathUtils.clamp(arm,0,1);const trunk=(1-arm)*(1-h);
    const torso=ss(y,.78,.93)*(1-ss(y,1.28,1.48)),hip=ss(y,.49,.74)*(1-ss(y,.96,1.15)),leg=ss(y,.18,.42)*(1-ss(y,.64,.91));
    x*=1+trunk*(.53*Math.max(torso,hip*.54)+.08*Math.min(torso,hip)+.18*leg);
    z*=1+trunk*(.61*Math.max(torso,hip*.60)+.08*Math.min(torso,hip)+.16*leg);
    if(z>0)z+=.065*ss(y,.79,.98)*(1-ss(y,1.13,1.35))*(1-ss(ax,.18,.27))*trunk;
    const center=oy<=.96?.335:oy<=1.15?T.MathUtils.lerp(.335,.263,(oy-.96)/.19):oy<=1.44?T.MathUtils.lerp(.263,.183,(oy-1.15)/.29):.183;
    const armfull=arm*ss(oy,.97,1.09)*(1-ss(oy,1.42,1.49));
    x+=Math.sign(ox)*((ax-center)*.27+.033)*armfull;z+=(oz+.01)*.18*armfull;
    const ang=-.12*ss(oy,1.46,1.68),dx=x+.005,dy=y-1.61;
    x=Math.cos(ang)*dx-Math.sin(ang)*dy-.005;y=Math.sin(ang)*dx+Math.cos(ang)*dy+1.61;
    const head=ss(oy,1.49,1.64),cheeks=ss(oy,1.53,1.62)*(1-ss(oy,1.72,1.83)),jaw=ss(oy,1.46,1.55)*(1-ss(oy,1.64,1.74));
    x*=1+.105*head+.21*cheeks+.24*jaw;z*=1+.07*cheeks+.09*jaw;
    z+=.023*cheeks*ss(Math.abs(x),.025,.065)*ss(oz,.025,.11)*(1-ss(Math.abs(x),.14,.20));
    y-=.020*jaw*(1-h);
    const locks=h*ss(oy,1.39,1.47)*(1-ss(oy,1.53,1.78));x*=1+.055*locks;y-=.205*locks;z-=.016*locks;
    const badge=ss(oy,1.10,1.16)*(1-ss(oy,1.27,1.36))*ss(oz,.11,.18)*(1-ss(ax,.045,.100));
    z=z*(1-.46*badge)+.155*.46*badge;
   }else{const t=ss(y,.20,.75)*(1-ss(y,1.30,1.49))*(1-ss(ax,.17,.32));x*=1-.09*t;z*=1-.05*t;}
   p.setXYZ(i,x,y,z);
  }
  p.needsUpdate=true;g.morphAttributes={};g.morphTargetsRelative=false;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();body.geometry=g;body.updateMorphTargets();body.boundingSphere=g.boundingSphere.clone();body.boundingSphere.radius=body.boundingSphere.radius*1.35+.25;
  if(id==='cleaner2')meshes.push(attachCleanerStraightHair(T,body));
  // The actual imported skeleton and hands keep the trolley motions articulated.
 }
 // The five NPCs have fully modeled surfaces and native UVs. No face
 // projection, cut-off head, separate sleeves, or photo-stretched cheek.
 if(id==='marta'){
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
  martaTexture.flipY=false;martaTexture.colorSpace=T.SRGBColorSpace;martaTexture.anisotropy=4;
  body.material.map=martaTexture;body.material.color.setHex(0xffffff);body.material.normalMap=null;body.material.roughnessMap=null;body.material.metalnessMap=null;body.material.roughness=.86;body.material.metalness=0;body.material.needsUpdate=true;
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
  martaTrousers=new T.SkinnedMesh(tg,new T.MeshStandardMaterial({color:0x222329,roughness:.92,metalness:0,side:T.DoubleSide}));
  martaTrousers.bind(body.skeleton,body.bindMatrix);martaTrousers.castShadow=true;martaTrousers.frustumCulled=false;martaTrousers.userData.aliceImported=true;body.add(martaTrousers);meshes.push(martaTrousers);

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
 const gait=createNaturalGait(T,actor,model,body,id==='marta'?'elisabetta':newCast.has(id)?'lou':cleanerBases[id]||actor.userData.role||'alice');
 const sitting=createSeatedController(T,actor,model,body,id==='marta'?'elisabetta':newCast.has(id)?'lou':cleanerBases[id]||actor.userData.role||'alice');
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
 body.geometry.computeBoundingBox();const height=(body.geometry.boundingBox.max.y-body.geometry.boundingBox.min.y)*model.scale.y;
 const castHeadId=body.skeleton.bones.indexOf(stageBone),faceAnchor=new T.Vector3(0,id==='marta'?1.72:1.71,.13);if(castHeadId>=0)faceAnchor.applyMatrix4(body.bindMatrix).applyMatrix4(body.skeleton.boneInverses[castHeadId]);
 actor.userData.aliceModel={update,stageHead,view:()=>{},height,meshes,contacts,...(newCast.has(id)&&stageBone?{faceWorld:()=>stageBone.localToWorld(faceAnchor.clone())}:{}),hand:gait.hand,arms:gait.arms,dispose(){
  mixer.stopAllAction();mixer.uncacheRoot(model);
  const skeletons=new Set();for(const mesh of meshes){if(mesh.isSkinnedMesh)skeletons.add(mesh.skeleton);if((cleanerBases[id]||id==='marta')&&mesh===body){mesh.geometry.dispose();mesh.material.map?.dispose();}if(mesh===martaTrousers||mesh.userData.ownedCurlyHair||mesh.userData.ownedStraightHair)mesh.geometry.dispose();for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material])mat.dispose();}
  for(const skeleton of skeletons)skeleton.dispose();model.removeFromParent();
 }};
 actor.userData.crewRigged=true;delete actor.userData.cameraMaterials;delete actor.userData.cameraMeshes;delete actor.userData.cameraOpacity;
 update(false,0,'',0,.59,()=>0);
}


