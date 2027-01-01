// Calibrated against the approved playable cast (roughly 2.09 scene units).
// Preserve individual silhouettes, height differences, facial mesh/UVs and rigs.
// Keep the taller, readable head proportions requested for the three seated NPCs.
export const NPC_PROPORTIONS=Object.freeze({
 carla:{height:2.08,head:1.34},pau:{height:2.12,head:1.22},
 roby:{height:2.10,head:1.27},marta:{height:2.10,head:1.18},
 mike:{height:2.06,head:.90},fra:{height:2.15,head:.96},
 mirko:{height:2.10,head:1.23},andre:{height:2.10,head:1.29},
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
 const fittedHeight=max.y-min.y+(max.y-pivot.y)*(cfg.head-1);
 if(!Number.isFinite(fittedHeight)||fittedHeight<.5)throw Error('Invalid NPC size: '+id);
 head.scale.multiplyScalar(cfg.head);model.scale.setScalar(cfg.height/fittedHeight);
 model.updateMatrixWorld(true);
 return {height:cfg.height,factor:cfg.head};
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
