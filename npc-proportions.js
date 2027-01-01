// Calibrated against the approved playable cast (roughly 2.09 scene units).
// Preserve individual silhouettes, height differences, facial mesh/UVs and rigs.
// Keep the taller, readable head proportions requested for the three seated NPCs.
export const NPC_PROPORTIONS=Object.freeze({
 carla:{height:2.08,head:1.34},pau:{height:2.12,head:1.22},
 roby:{height:2.10,head:1.00,referenceHead:1.27},marta:{height:2.10,head:1.18},
 mike:{height:2.06,head:.90},fra:{height:2.50,baseHeight:2.15,head:.96,armLength:.89},
 mirko:{height:2.50,baseHeight:2.10,head:1.23,armLength:.94},andre:{height:2.50,baseHeight:2.10,head:1.29,armLength:1.18},
 cleaner1:{height:2.12,head:1.10},cleaner2:{height:2.00,head:1.21}
});
export function applyNPCProportions(T,model,id,body){
 const cfg=NPC_PROPORTIONS[id];if(!cfg)return null;
 if(id==='fra')slimFrancescoArms(T,body);
 const geo=body.geometry;if(!geo.boundingBox)geo.computeBoundingBox();
 const {min,max}=geo.boundingBox,head=body.skeleton.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')==='head');
 if(!head)throw Error('Missing NPC head: '+id);
 const index=body.skeleton.bones.indexOf(head);
 const pivot=new T.Vector3().applyMatrix4(body.skeleton.boneInverses[index].clone().invert()).applyMatrix4(body.bindMatrix.clone().invert());
 // Scale the one native head joint uniformly, not the facial coordinates.
 // Rebalance the entire rig so the character's shoes-to-crown height stays
 // matched to the stage; seating IK is built only after the fit.
 // Roby's approved body and seating fit stay at their previous scale. Only the head size changes.
 const fittedHeight=max.y-min.y+(max.y-pivot.y)*((cfg.referenceHead??cfg.head)-1);
 if(!Number.isFinite(fittedHeight)||fittedHeight<.5)throw Error('Invalid NPC size: '+id);
 const scale=(cfg.baseHeight??cfg.height)/fittedHeight;
 const headLift=cfg.baseHeight?(cfg.height-cfg.baseHeight)/scale:0;
 if(headLift>0)fitTallNPC(T,body,headLift,cfg.armLength);
 head.scale.multiplyScalar(cfg.head);model.scale.setScalar(scale);
 model.updateMatrixWorld(true);
 const actualHeight=cfg.referenceHead?cfg.height+(max.y-pivot.y)*(cfg.head-cfg.referenceHead)*scale:cfg.height;
 return {height:actualHeight,factor:cfg.head,headLift};
}


// Change only arm cross-sections in the original bind mesh. Keep its UVs,
// topology, joint locations, leg/body/face geometry and animation tracks.
// Reuse the fitted geometry for clones of the same approved Francesco GLB.
const slimCache=new WeakMap();
export function slimFrancescoArms(T,body){
 const src=body.geometry;
 if(slimCache.has(src)){body.geometry=slimCache.get(src);return;}
 const names=body.skeleton.bones.map(b=>b.name.toLowerCase().replace(/[^a-z]/g,''));
 const bindInv=body.bindMatrix.clone().invert();
 const joint=i=>new T.Vector3().applyMatrix4(body.skeleton.boneInverses[i].clone().invert()).applyMatrix4(bindInv);
 const segments=new Map();
 for(const side of ['l','r']){
  const ids=['upperarm','forearm','hand'].map(n=>names.indexOf(n+side));
  if(ids.some(i=>i<0))throw Error('Missing Francesco arm joints');
  const points=ids.map(joint);
  for(let i=0;i<3;i++){
   const start=points[i],axis=(i<2?points[i+1].clone().sub(start):start.clone().sub(points[1]));
   const len=axis.length();axis.normalize();
   segments.set(ids[i],{start,axis,len,i,factor:[.76,.75,.91][i]});
  }
 }
 const geo=src.clone(),p=geo.attributes.position,n=geo.attributes.normal,si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight;
 const v=new T.Vector3(),radial=new T.Vector3(),normal=new T.Vector3(),dn=new T.Vector3(),move=new T.Vector3(),normalMove=new T.Vector3();
 let changed=0;
 for(let k=0;k<p.count;k++){
  v.fromBufferAttribute(p,k);move.set(0,0,0);normalMove.set(0,0,0);
  if(n)normal.fromBufferAttribute(n,k);
  for(let j=0;j<4;j++){
   const seg=segments.get(si.getComponent(k,j)),w=sw.getComponent(k,j);
   if(!seg||w<.001)continue;
   radial.copy(v).sub(seg.start);const t=radial.dot(seg.axis);
   // Purposely preserve the shoulder seam and blend near elbow/wrist.
   radial.addScaledVector(seg.axis,-t);
   const shoulder=seg.i===0?T.MathUtils.smoothstep(t/seg.len,.02,.40):1;
   const wrist=seg.i===2?T.MathUtils.lerp(.75,1,T.MathUtils.smoothstep(t/seg.len,-.04,.20)):1;
   const amount=(1-seg.factor)*shoulder*w*wrist;
   move.addScaledVector(radial,-amount);
   if(n){dn.copy(normal).addScaledVector(seg.axis,-normal.dot(seg.axis));normalMove.addScaledVector(dn,amount/(1-amount));}
  }
  if(move.lengthSq()<1e-12)continue;
  v.add(move);p.setXYZ(k,v.x,v.y,v.z);changed++;
  if(n){normal.add(normalMove).normalize();n.setXYZ(k,normal.x,normal.y,normal.z);}
 }
 if(!changed)throw Error('Francesco arm shape was not fitted');
 p.needsUpdate=true;if(n)n.needsUpdate=true;geo.computeBoundingBox();geo.computeBoundingSphere();
 slimCache.set(src,geo);slimCache.set(geo,geo);body.geometry=geo;
}

// Lengthen the existing anatomy, not the entire character. 2.50 world units
// correspond to 184 cm against Alice's 2.09 == 154 cm. Preserve face, shoes,
// palm geometry, body width, UV/materials, weights and all rotation clips.
// Both bone offsets and inverse bind transforms follow the new bind geometry.
const tallCache=new WeakMap();
function fitTallNPC(T,body,lift,armLength){
 const src=body.geometry,sk=body.skeleton,bones=sk.bones,oldInv=sk.boneInverses.slice();
 const names=bones.map(b=>b.name.toLowerCase().replace(/[^a-z]/g,''));
 const idx=n=>names.indexOf(n),bind=body.bindMatrix,ib=bind.clone().invert();
 const old=oldInv.map(inv=>new T.Vector3().applyMatrix4(inv.clone().invert()).applyMatrix4(ib));
 const hip=old[idx('pelvis')].y,neck=old[idx('neck')].y;
 const ankle=Math.max(old[idx('footl')].y,old[idx('footr')].y);
 if(!(neck>hip&&hip>ankle))throw Error('Invalid tall NPC anatomy');
 const clamp=T.MathUtils.clamp;
 const shift=y=>lift*(.70*clamp((y-ankle)/(hip-ankle),0,1)+.30*clamp((y-hip)/(neck-hip),0,1));
 const points=old.map(p=>p.clone().add(new T.Vector3(0,shift(p.y),0)));
 const segs=new Map();
 for(const side of ['l','r']){
  const [u,e,h]=['upperarm','forearm','hand'].map(n=>idx(n+side));
  if([u,e,h].some(i=>i<0))throw Error('Missing tall NPC arm');
  points[e].copy(points[u]).addScaledVector(old[e].clone().sub(old[u]),armLength);
  points[h].copy(points[e]).addScaledVector(old[h].clone().sub(old[e]),armLength);
  for(const [i,end] of [[u,e],[e,h],[h,h]]){
   const axis=old[end].clone().sub(old[i]),len=axis.length();axis.normalize();
   segs.set(i,{start:old[i],axis,len,delta:points[i].clone().sub(old[i]),scale:i===h?1:armLength});
  }
 }
 const key=lift.toFixed(7)+':'+armLength;
 let variants=tallCache.get(src);if(!variants){variants=new Map();tallCache.set(src,variants);}
 let g=variants.get(key);
 if(!g){
  g=src.clone();const p=g.attributes.position,n=g.attributes.normal,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
  const v=new T.Vector3(),normal=new T.Vector3(),nm=new T.Vector3(),d=new T.Vector3(),dn=new T.Vector3(),base=new T.Vector3(),move=new T.Vector3();
  for(let k=0;k<p.count;k++){
   v.fromBufferAttribute(p,k);base.set(0,shift(v.y),0);move.copy(base);
   if(n){normal.fromBufferAttribute(n,k);const slope=v.y>ankle&&v.y<hip?.70*lift/(hip-ankle):v.y>=hip&&v.y<neck?.30*lift/(neck-hip):0;nm.copy(normal);nm.y/=1+slope;}
   for(let j=0;j<4;j++){
    const seg=segs.get(si.getComponent(k,j)),w=sw.getComponent(k,j);if(!seg||w<.00001)continue;
    const t=clamp(d.copy(v).sub(seg.start).dot(seg.axis),0,seg.len);
    d.copy(seg.delta).addScaledVector(seg.axis,(seg.scale-1)*t).sub(base);
    move.addScaledVector(d,w);
    if(n){dn.copy(normal).addScaledVector(seg.axis,normal.dot(seg.axis)*(1/seg.scale-1));const slope=v.y>ankle&&v.y<hip?.70*lift/(hip-ankle):v.y>=hip&&v.y<neck?.30*lift/(neck-hip):0;dn.x-=normal.x;dn.y-=normal.y/(1+slope);dn.z-=normal.z;nm.addScaledVector(dn,w);}
   }
   v.add(move);p.setXYZ(k,v.x,v.y,v.z);
   if(n){nm.normalize();n.setXYZ(k,nm.x,nm.y,nm.z);}
  }
  p.needsUpdate=true;if(n)n.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();variants.set(key,g);
 }
 body.geometry=g;body.boundingSphere=g.boundingSphere.clone();body.boundingSphere.radius=body.boundingSphere.radius*1.35+.25;
 const worldDelta=points.map((p,i)=>p.clone().applyMatrix4(bind).sub(old[i].clone().applyMatrix4(bind)));
 const zero=new T.Vector3();
 for(let i=0;i<bones.length;i++){
  const parent=bones.indexOf(bones[i].parent);
  const local=worldDelta[i].clone().sub(parent>=0?worldDelta[parent]:zero);
  if(parent>=0)local.applyMatrix4(oldInv[parent]).sub(new T.Vector3().setFromMatrixPosition(oldInv[parent]));
  bones[i].position.add(local);
 }
 // SkeletonUtils.clone shares the inverse array with its source. Replace the
 // whole array so independently spawned multiplayer/preview rigs stay intact.
 sk.boneInverses=oldInv.map((inv,i)=>inv.clone().multiply(new T.Matrix4().makeTranslation(-worldDelta[i].x,-worldDelta[i].y,-worldDelta[i].z)));
}
