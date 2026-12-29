// Adapt a baked walk cycle without changing its steps, hip motion or other clips.
// The shoulders retain the original contralateral timing. Elbows and wrists
// follow with a small phase lag, and their movement stays close to the relaxed
// resting pose instead of swinging rigidly.
export function softenWalkArms(T,walkClip,idleClip){
 if(!walkClip||!idleClip)return walkClip;
 const relaxed=walkClip.clone(),restByName=new Map(idleClip.tracks.map(t=>[t.name,t]));
 const rest=new T.Quaternion(),sample=new T.Quaternion(),output=new T.Quaternion();
 for(let i=0;i<relaxed.tracks.length;i++){
  const dst=relaxed.tracks[i],src=walkClip.tracks[i],idle=restByName.get(src.name);
  if(!idle||!src.name.endsWith('.quaternion')||src.getValueSize()!==4)continue;
  const name=src.name.slice(0,-11).toLowerCase().replace(/[^a-z0-9]/g,'');
  const shoulder=/upperarm[lr]$/.test(name),elbow=/forearm[lr]$/.test(name),wrist=/hand[lr]$/.test(name);
  if(!shoulder&&!elbow&&!wrist)continue;
  // Respect the original rig's axes and bend direction, irrespective of how
  // GLTFLoader sanitizes joint names. Preserve a little more elbow flexibility.
  const blend=shoulder?.58:elbow?.67:.30,delay=shoulder?0:elbow?.025:.055;
  const first=src.times[0],last=src.times[src.times.length-1],period=last-first;
  rest.fromArray(idle.values,0).normalize();
  const interpolant=src.createInterpolant(new Float32Array(4));
  for(let k=0;k<dst.times.length;k++){
   let time=dst.times[k];
   if(period>0&&delay>0)time=first+((time-first-delay*period)%period+period)%period;
   sample.fromArray(interpolant.evaluate(time)).normalize();
   output.copy(rest).slerp(sample,blend).normalize().toArray(dst.values,k*4);
  }
  // The source is a loop. Guarantee a seamless arm loop even if a loader
  // duplicated the endpoint with a different quaternion sign.
  if(dst.times.length>1&&period>0){
   const end=(dst.times.length-1)*4;
   for(let j=0;j<4;j++)dst.values[end+j]=dst.values[j];
  }
 }
 return relaxed;
}


// Preserve the original UV atlas and identity. Soften the physically based
// response only where it matters: the warm skin tones in the head region.
// This avoids waxy highlights and strong normal-map artifacts in close-ups.
export function refineAvatarMaterial(T,mesh,role=''){
 const lou=role==='lou',eli=role==='elisabetta',portrait=lou||eli;
 const material=mesh.material.clone();
 if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
 const bounds=mesh.geometry.boundingBox,height=Math.max(.001,bounds.max.y-bounds.min.y);
 // Preserve the authored side setting: a few hair tips need double-sided rendering.
 material.side=T.DoubleSide;
 material.roughness=Math.max(.86,material.roughness??1);
 material.metalness=Math.min(.48,material.metalness??0);
 if(material.normalMap)material.normalScale.set(.66,.66);
 if(material.map&&material.map.anisotropy!==4){material.map.anisotropy=4;material.map.needsUpdate=true;}
 material.envMapIntensity=.68;
 material.onBeforeCompile=shader=>{
  shader.uniforms.avatarHeadBase={value:bounds.min.y};
  shader.uniforms.avatarHeight={value:height};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float avatarHeadBase; uniform float avatarHeight; varying float vAvatarHead;'+(portrait?'\nvarying float vPersonalFace;':'')+(eli?'\nvarying float vEliHairRegion;':''))
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvAvatarHead = smoothstep(0.70,0.83,(position.y-avatarHeadBase)/avatarHeight);'+(portrait?'\nvPersonalFace = smoothstep(0.765,0.825,(position.y-avatarHeadBase)/avatarHeight)*smoothstep(-0.035,0.075,position.z);':'')+(eli?'\nfloat eliY=(position.y-avatarHeadBase)/avatarHeight;\nfloat eliBack=smoothstep(.565,.605,eliY)*(1.0-smoothstep(-.075,-.025,position.z));\nfloat eliSide=smoothstep(.105,.145,abs(position.x))*smoothstep(.66,.765,eliY);\nvEliHairRegion=max(max(eliBack,eliSide),smoothstep(.855,.92,eliY));':''));
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vAvatarHead;'+(portrait?'\nvarying float vPersonalFace;':'')+(eli?'\nvarying float vEliHairRegion;':''))
   .replace('#include <map_fragment>',`#include <map_fragment>
    // The mask excludes black eyelashes, pupils, brows, dark hair and glasses.
    vec3 faceColor=diffuseColor.rgb;
    float warm=smoothstep(.018,.11,faceColor.r-faceColor.g)*smoothstep(.005,.075,faceColor.g-faceColor.b);
    float skin=vAvatarHead*warm*smoothstep(.12,.38,faceColor.r);
   `+(eli?`
    // The original atlas has warm brown strands, skin, burgundy fabric and
    // pink headphones in one mesh. Combine rest-position and color masks
    // so only the hair, including the long rear section, becomes dark brown.
    float eliHair=vEliHairRegion*
     smoothstep(.004,.028,faceColor.g-faceColor.b)*
     smoothstep(.13,.32,faceColor.g/(faceColor.r+.0001))*
     (1.0-smoothstep(.57,.75,faceColor.r))*
     smoothstep(.025,.075,faceColor.r);
   `:'')+(portrait?`
    float portraitTone=vPersonalFace*warm*smoothstep(.13,.36,faceColor.r)${eli?'*(1.0-eliHair)':''};
    diffuseColor.rgb=mix(faceColor,faceColor*vec3(${lou?'.74,.62,.55':'.80,.69,.62'}),portraitTone);
   `:'')+(eli?`
    diffuseColor.rgb=mix(diffuseColor.rgb,faceColor*vec3(.19,.16,.15),eliHair);
   `:''))
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,max(roughnessFactor,.76),skin);'+(eli?'\nroughnessFactor=mix(roughnessFactor,max(roughnessFactor,.79),eliHair);':''))
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.0-.95*skin;'+(eli?'\nmetalnessFactor*=1.0-.85*eliHair;':''))
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,'+(portrait?'max(0.0,.62*skin-.36*portraitTone'+(eli?'-.50*eliHair':'')+')':' .62*skin')+'));')
   .replace('#include <opaque_fragment>',`// Small neutral portrait fill; does not illuminate the office or flatten the eyes.
    outgoingLight += diffuseColor.rgb * max(.025,.055 + .18*vAvatarHead + .12*skin${portrait?' - portraitTone*(.18*vAvatarHead+.12*skin)':''}${eli?' - eliHair*(.18*vAvatarHead+.12*skin+.025)':''});
    #include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=> eli?'diva-eli-face-dark-hair-v92':lou?'diva-lou-face-warm-v91':'diva-face-soft-v89';
 return material;
}

// Retarget an analytic, distance-aware gait to either of the two skeleton
// conventions. Two-bone leg IK controls the actual ankle path, not the
// appearance of walking in place. The authored sit and idle clips remain.
export function createNaturalGait(T,actor,model,body,role){
 const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,TAU=Math.PI*2;
 const bones=new Map(body.skeleton.bones.map(b=>[b.name.toLowerCase().replace(/[^a-z0-9]/g,''),b]));
 const bone=n=>bones.get(n),pelvis=bone('pelvis'),head=bone('head'),chest=bone('chest');
 actor.updateMatrixWorld(true);
 const actorQ=new T.Quaternion(),actorInv=new T.Quaternion(),parentQ=new T.Quaternion(),worldQ=new T.Quaternion(),delta=new T.Quaternion(),q=new T.Quaternion(),pitchQ=new T.Quaternion();
 const xAxis=new T.Vector3(1,0,0),zAxis=new T.Vector3(0,0,1),yAxis=new T.Vector3(0,1,0);
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),D=new T.Vector3(),pole=new T.Vector3(),knee=new T.Vector3(),dir=new T.Vector3(),v0=new T.Vector3(),v1=new T.Vector3(),target=new T.Vector3(),local=new T.Vector3(),axis=new T.Vector3();
 actor.getWorldQuaternion(actorQ);actorInv.copy(actorQ).invert();
 const legs=['l','r'].map((side,i)=>{
  const thigh=bone('thigh'+side),shin=bone('shin'+side),foot=bone('foot'+side),upper=bone('upperarm'+side),fore=bone('forearm'+side),hand=bone('hand'+side);
  foot.getWorldPosition(C);const ankle=actor.worldToLocal(C.clone());
  foot.getWorldQuaternion(q);const footRest=actorInv.clone().multiply(q);
  return {thigh,shin,foot,upper,fore,hand,ankle,footRest,upperRest:upper.quaternion.clone(),foreRest:fore.quaternion.clone(),handRest:hand?.quaternion.clone(),offset:i*.5};
 });
 // Enforce actual shoe-to-back contact rather than a fixed kick angle.
 // Measure the real toe extent once and use a conservative whole-foot sample
 // as a second check during the pose, including when a player stops early.
 const kickingLeg=legs[1],shoeV=new T.Vector3(),shoePos=body.geometry.attributes.position;
 const shoeBounds=body.geometry.boundingBox??(body.geometry.computeBoundingBox(),body.geometry.boundingBox);
 const shoeY=shoeBounds.min.y+(shoeBounds.max.y-shoeBounds.min.y)*.105,shoeSide=Math.sign(kickingLeg.ankle.x)||1;
 const shoeVertices=[];let toeReach=.095,shoeTop=0;
 function shoePoint(i,out){out.fromBufferAttribute(shoePos,i);body.applyBoneTransform(i,out);body.localToWorld(out);return actor.worldToLocal(out);}
 for(let i=0;i<shoePos.count;i++)if(shoePos.getY(i)<shoeY&&Math.sign(shoePos.getX(i))===shoeSide){shoeVertices.push(i);shoePoint(i,shoeV);toeReach=Math.max(toeReach,shoeV.z-kickingLeg.ankle.z);shoeTop=Math.max(shoeTop,shoeV.y-kickingLeg.ankle.y);}
 // Keep the entire front and a representative cross-section of the shoe.
 const shoeSamples=shoeVertices.filter((i,j)=>j%Math.max(1,Math.floor(shoeVertices.length/180))===0||shoePoint(i,shoeV).z>=kickingLeg.ankle.z+toeReach-.018);
 kickingLeg.thigh.getWorldPosition(A);kickingLeg.shin.getWorldPosition(B);kickingLeg.foot.getWorldPosition(C);
 const kickReach=A.distanceTo(B)+B.distanceTo(C);actor.userData.kickRig={reach:kickReach,shoeReach:toeReach};
 function solveKickLeg(goal){
  const {thigh,shin,foot,footRest}=kickingLeg;
  actor.localToWorld(target.copy(goal));thigh.getWorldPosition(A);shin.getWorldPosition(B);foot.getWorldPosition(C);
  const upperLen=A.distanceTo(B),lowerLen=B.distanceTo(C);dir.subVectors(target,A);
  const distance=clamp(dir.length(),Math.abs(upperLen-lowerLen)+.005,(upperLen+lowerLen)*.995);dir.normalize();D.copy(A).addScaledVector(dir,distance);
  pole.copy(zAxis).applyQuaternion(actorQ);pole.addScaledVector(dir,-pole.dot(dir));if(pole.lengthSq()<.02){pole.copy(yAxis).applyQuaternion(actorQ);pole.addScaledVector(dir,-pole.dot(dir));}pole.normalize();
  const along=(upperLen*upperLen-lowerLen*lowerLen+distance*distance)/(2*distance),bend=Math.sqrt(Math.max(0,upperLen*upperLen-along*along));
  knee.copy(A).addScaledVector(dir,along).addScaledVector(pole,bend);
  rotateBone(thigh,v0.subVectors(B,A),v1.subVectors(knee,A));shin.getWorldPosition(B);foot.getWorldPosition(C);rotateBone(shin,v0.subVectors(C,B),v1.subVectors(D,B));
  // Foot stays anatomically aligned and level; toe is never driven through the target.
  q.copy(actorQ).multiply(footRest);foot.parent.getWorldQuaternion(parentQ);foot.quaternion.copy(parentQ.invert().multiply(q)).normalize();foot.updateWorldMatrix(false,true);
 }
 const kickGoal=new T.Vector3(),kickContact=new T.Vector3(),kickWind=new T.Vector3();
 function contactKick(wind,strike,blend){
  actor.updateMatrixWorld(true);actor.getWorldQuaternion(actorQ);
  const partner=actor.userData.socialPartner,profile=partner?.userData.kickTarget;
  let plane=kickReach*.95+toeReach,hip=kickingLeg.ankle.y+kickReach*.87;
  if(partner?.parent){
   kickContact.copy(partner.position);actor.worldToLocal(kickContact);
   plane=kickContact.z-(profile?.depth??.20);hip=kickContact.y+(profile?.height??(partner.userData.aliceModel?.height??1.8)*.46);
  }
  // Stop the tip slightly before the silhouette (a comic tap, not a penetration).
  const safePlane=plane-.035,goalZ=Math.min(kickingLeg.ankle.z+kickReach*.93, safePlane-toeReach);
  kickGoal.copy(kickingLeg.ankle);kickWind.copy(kickingLeg.ankle);kickWind.z+=.13;kickWind.y+=.27;
  kickGoal.lerp(kickWind,wind*blend);kickContact.set(kickingLeg.ankle.x,hip-.025-Math.min(.035,shoeTop*.25),Math.max(kickingLeg.ankle.z,goalZ));kickGoal.lerp(kickContact,strike*blend);
  kickGoal.z=Math.min(kickGoal.z,Math.max(kickingLeg.ankle.z,safePlane-toeReach));
  if(wind+strike<.002)return;
  solveKickLeg(kickGoal);
  // Test the actual deformed shoe and retreat if the toe/heel would cross the rear plane.
  if(partner?.parent)for(let pass=0;pass<2;pass++){let tip=-Infinity;for(const i of shoeSamples)tip=Math.max(tip,shoePoint(i,shoeV).z);const over=tip-safePlane;if(over<=.001)break;kickGoal.z-=over+.018;solveKickLeg(kickGoal);}
 }
 const pelvisRest=pelvis?.position.clone();const seed=[...role].reduce((n,c)=>n+c.charCodeAt(0),0)*.071;
 let phase=.13,speed=0,frequency=.8,time=0,amplitude=0,stance=.61,weight=0;
 function advance(dt,actualSpeed,moving,seated){
  const desired=moving&&!seated?clamp(actualSpeed,0,4.7):0;
  speed=lerp(speed,desired,1-Math.exp(-dt*10));
  weight=lerp(weight,desired>.07?1:0,1-Math.exp(-dt*8));
  const jog=clamp((speed-2.0)/2.0,0,1);
  frequency=lerp(.72,1.92,clamp(speed/4.15,0,1));
  stance=lerp(.63,.46,jog);
  amplitude=lerp(amplitude,clamp(speed*stance/(2*frequency),.055,.56),1-Math.exp(-dt*10));
  if(speed>.035)phase=(phase+frequency*dt)%1;time+=dt;
  return {phase,frequency,speed,weight};
 }
 function rotateBone(b,from,to){
  if(from.lengthSq()<1e-10||to.lengthSq()<1e-10)return;
  delta.setFromUnitVectors(from.normalize(),to.normalize());
  b.parent.getWorldQuaternion(parentQ);b.getWorldQuaternion(worldQ);
  b.quaternion.copy(parentQ.invert().multiply(delta).multiply(worldQ)).normalize();b.updateWorldMatrix(false,true);
 }
 function armPose(b,rest,angle,blend){
  if(!b||!rest)return;
  b.parent.getWorldQuaternion(parentQ);
  axis.copy(xAxis).applyQuaternion(actorQ).applyQuaternion(parentQ.invert()).normalize();
  q.setFromAxisAngle(axis,angle).multiply(rest);
  b.quaternion.slerp(q,blend).normalize();b.updateWorldMatrix(false,true);
 }
 function apply(walkWeight,sitWeight){
  if(!pelvis)return;
  if(sitWeight>.02){if(role!=='alice')pelvis.position.copy(pelvisRest);return;}
  actor.updateMatrixWorld(true);actor.getWorldQuaternion(actorQ);
  const w=clamp(walkWeight,0,1)*clamp(weight*1.35,0,1),jog=clamp((speed-2.0)/2,0,1);
  // Calm, asymmetric breathing/weight shift while standing. Gait adds a
  // controlled flex of the hips; lowering the hips gives knees room to bend.
  if(pelvisRest){
   const parentScale=pelvis.parent.getWorldScale(v0).y||1;
   const lower=(.019+.050*jog+.018*Math.abs(Math.cos(TAU*phase)))*w;
   pelvis.position.copy(pelvisRest);
   pelvis.position.y+=((.004*Math.sin(time*1.8+seed))*(1-w)-lower)/parentScale;
   pelvis.position.x+=.008*Math.sin(time*1.2+seed)*(1-w)/parentScale;
   pelvis.updateWorldMatrix(false,true);
  }
  if(chest){chest.rotateZ((1-w)*.008*Math.sin(time*1.3+seed));chest.updateWorldMatrix(false,true);}
  if(head){head.rotateY((1-w)*.018*Math.sin(time*.95+seed));head.rotateZ((1-w)*.012*Math.sin(time*.73+seed));head.updateWorldMatrix(false,true);}
  if(w<.001)return;
  for(const leg of legs){
   const {thigh,shin,foot,upper,fore,hand,ankle,footRest,offset}=leg,p=(phase+offset)%1;
   const swing=p>=stance,t=swing?(p-stance)/(1-stance):p/stance;
   // Constant backward velocity on the support foot; smooth swing trajectory.
   const advanceZ=swing?(-1+2*(t*t*(3-2*t))):1-2*t;
   const lift=swing?Math.pow(Math.sin(Math.PI*t),1.35)*(.075+.085*jog+.027*clamp(speed/2,0,1))*(role==='michela'?.83:1):0;
   local.copy(ankle);local.z+=amplitude*advanceZ;local.y+=lift;local.x*=1-.10*w;
   target.copy(local);actor.localToWorld(target);
   thigh.getWorldPosition(A);shin.getWorldPosition(B);foot.getWorldPosition(C);
   target.lerpVectors(C,target,w);
   const upperLen=A.distanceTo(B),lowerLen=B.distanceTo(C);
   dir.subVectors(target,A);const distance=clamp(dir.length(),Math.abs(upperLen-lowerLen)+.004,(upperLen+lowerLen)*.997);
   dir.normalize();D.copy(A).addScaledVector(dir,distance);
   pole.copy(zAxis).applyQuaternion(actorQ);pole.addScaledVector(dir,-pole.dot(dir)).normalize();
   if(pole.lengthSq()<.001)pole.copy(yAxis).addScaledVector(dir,-yAxis.dot(dir)).normalize();
   const along=(upperLen*upperLen-lowerLen*lowerLen+distance*distance)/(2*distance),bend=Math.sqrt(Math.max(0,upperLen*upperLen-along*along));
   knee.copy(A).addScaledVector(dir,along).addScaledVector(pole,bend);
   rotateBone(thigh,v0.subVectors(B,A),v1.subVectors(knee,A));
   shin.getWorldPosition(B);foot.getWorldPosition(C);
   rotateBone(shin,v0.subVectors(C,B),v1.subVectors(D,B));
   // Smooth heel/toe roll, keeping the support phase almost flat.
   const roll=swing?.12*Math.sin(TAU*t):.07*Math.cos(Math.PI*t);
   q.copy(actorQ).multiply(pitchQ.setFromAxisAngle(xAxis,roll)).multiply(footRest);
   foot.parent.getWorldQuaternion(parentQ);
   foot.quaternion.slerp(parentQ.invert().multiply(q),w).normalize();foot.updateWorldMatrix(false,true);
   const opposite=Math.cos(TAU*p),arm=(.24+.21*jog)*(1+.045*Math.sin(seed));
   // Opposing arms, slight elbow lag and softer wrists.
   armPose(upper,leg.upperRest,arm*opposite,w);
   armPose(fore,leg.foreRest,-(.12+.28*jog)-.09*Math.cos(TAU*p-.48),w);
   armPose(hand,leg.handRest,.035*Math.cos(TAU*p-.72),w);
  }
 }
 // Raise the whole arm for a sip, rather than snapping only the elbow.
 function sip(amount,headOnly=false){
  if(amount<.001)return;
  actor.updateMatrixWorld(true);actor.getWorldQuaternion(actorQ);
  const right=legs[1];
  if(!headOnly){armPose(right.upper,right.upperRest,-.38,amount);armPose(right.fore,right.foreRest,-1.15,amount);armPose(right.hand,right.handRest,-.08,amount);}
  if(head){head.rotateX(.065*amount);head.updateWorldMatrix(false,true);}
 }
 // In-world gestures layer on top of the idle pose. No camera, root motion,
 // extra animation mixer, network packet, or animation clip is needed.
 let gesture='',gestureTime=0,gestureBlend=0;
 function interact(action,moving,dt,headOnly=false){
  if(action!==gesture){gesture=action;gestureTime=0;gestureBlend=0;}
  gestureTime+=dt;gestureBlend=lerp(gestureBlend,!moving&&action&&action!=='sit'&&action!=='coffee'&&action!=='ready'?1:0,1-Math.exp(-dt*10));
  if(gestureBlend<.005)return;
  actor.getWorldQuaternion(actorQ);const t=gestureTime,w=gestureBlend;
  let lp=0,rp=0,le=-.15,re=-.15,tilt=0,turn=0;
  switch(action){
   case 'type': lp=-.76+.08*Math.sin(t*21);rp=-.78+.08*Math.cos(t*22);le=-.62;re=-.67;tilt=.12;break;
   case 'mouse': rp=-.76+.07*Math.sin(t*14);re=-.54+.12*Math.sin(t*17);tilt=.08;break;
   case 'phone': rp=-.69;re=-1.52;lp=-.15-.28*Math.sin(t*4);le=-.55;turn=.11*Math.sin(t*2.7);break;
   case 'read': lp=rp=-.57;le=re=-.88;tilt=.24+.05*Math.sin(t*2);break;
   case 'groom': rp=-1.17+.28*Math.sin(t*4);re=-1.18;lp=-.35;le=-.4;turn=.21*Math.sin(t*2.4);break;
   case 'dance': {
    const beat=t*5.9,step=Math.sin(beat),bounce=.5+.5*Math.cos(beat*2);
    tilt=.035+.045*Math.sin(beat*2);turn=.18*step;
    if(chest){chest.rotateZ(.18*step*w);chest.rotateY(.11*Math.sin(beat+.6)*w);}
    if(pelvis&&pelvisRest){const scale=pelvis.parent.getWorldScale(v0).y||1;pelvis.position.x+=.060*step*w/scale;pelvis.position.y-=.036*bounce*w/scale;pelvis.updateWorldMatrix(false,true);}
    for(const l of legs){const p=beat+l.offset*TAU,up=Math.max(0,Math.sin(p));l.thigh.rotateX((.12*Math.sin(p)-.08*up)*w);l.thigh.rotateZ((l.offset?.07:-.07)*up*w);l.shin.rotateX(.20*up*w);}
    break;
   }
   case 'cry': tilt=.25+.027*Math.sin(t*11);turn=.035*Math.sin(t*5);if(chest){chest.rotateX((.13+.018*Math.sin(t*11))*w);chest.rotateZ(.026*Math.sin(t*8)*w);}if(pelvis&&pelvisRest){const scale=pelvis.parent.getWorldScale(v0).y||1;pelvis.position.y-=.018*w/scale;}break;
   case 'cheer': tilt=-.16+.065*Math.sin(t*6);turn=.10*Math.sin(t*4);if(chest){chest.rotateX(-.07*w);chest.rotateZ(.09*Math.sin(t*6)*w);}for(const l of legs){const dip=.07*(.5+.5*Math.sin(t*6))*w;l.thigh.rotateX(-dip);l.shin.rotateX(dip*2);}break;
   case 'talk': tilt=.04*Math.sin(t*3.4);turn=.085*Math.sin(t*2.7);if(chest)chest.rotateY(.075*Math.sin(t*3)*w);break;
   case 'insult': tilt=.13+.045*Math.sin(t*7);turn=.08*Math.sin(t*3);if(chest){chest.rotateX(.13*w);chest.rotateY(.09*Math.sin(t*5)*w);}break;
   case 'defend': tilt=-.10+.08*Math.sin(t*5);turn=.16*Math.sin(t*3);if(chest){chest.rotateX(-.095*w);chest.rotateZ(.08*Math.sin(t*3)*w);}break;
   case 'socialhug': {const close=Math.sin(Math.PI*Math.min(1,t/5));tilt=.12*close;if(chest)chest.rotateX(.12*close*w);break;}

   case 'hug': lp=rp=-.95;le=re=-.6;tilt=.13;break;
   case 'wash': lp=rp=-.83;le=-.6+.19*Math.sin(t*12);re=-.6-.19*Math.sin(t*12);tilt=.14;break;
   case 'paper': rp=-1.4+.85*Math.sin(t*3.1);re=-.65+.55*Math.sin(t*3.1);lp=-.3;break;
   case 'pickup': case 'deliver': lp=rp=-.9+.32*Math.sin(t*4);le=re=-.58;tilt=.11;break;
   case 'shrug': lp=rp=-.57;le=re=-1.19;turn=.17*Math.sin(t*3);break;
   case 'kicknpc': {
    const smooth=(a,b)=>clamp((t-a)/(b-a),0,1),ramp=(a,b)=>{const u=smooth(a,b);return u*u*(3-2*u);};
    const wind=ramp(.15,.55)*(1-ramp(.55,.95)),strike=ramp(.55,1.08)*(1-ramp(1.16,1.95));
    contactKick(wind,strike,w);tilt=-.16*strike;if(chest)chest.rotateX(-.12*strike*w);break;
   }
   case 'kickreact': {const jump=Math.sin(Math.PI*clamp((t-.99)/.82,0,1));tilt=.20*jump;if(chest)chest.rotateX(.22*jump*w);for(const l of legs){l.thigh.rotateX(-.18*jump*w);l.shin.rotateX(.34*jump*w);}break;}
   case 'kick': rp=-.3+.35*Math.sin(t*6);lp=-.3-.35*Math.sin(t*6);tilt=.23*Math.sin(t*4);break;
   case 'search': lp=-.8;le=-.8;rp=-.65;re=-.55;turn=.3*Math.sin(t*2.8);break;
   default:return;
  }
  if(!headOnly)for(const [i,p,e] of [[0,lp,le],[1,rp,re]]){const l=legs[i];armPose(l.upper,l.upperRest,p,w);armPose(l.fore,l.foreRest,e,w);}
  if(head){head.rotateX(tilt*w);head.rotateY(turn*w);head.updateWorldMatrix(false,true);}
 }
 return {advance,apply,sip,interact,hand:legs[1].hand,arms:legs.map((l,i)=>({upper:l.upper,fore:l.fore,hand:l.hand,side:Math.sign(actor.worldToLocal(l.upper.getWorldPosition(new T.Vector3())).x)||(i?1:-1)}))};
}


