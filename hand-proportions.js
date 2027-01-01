// Local bind-mesh sizing: retain the calibrated shoulder/elbow weights,
// skeleton, wrist pivot, tattoos, UVs and original topology. Never scale a
// hand bone (that would interfere with dual-quaternion skinning and props).
export const HAND_SCALE=Object.freeze({
 alice:[.79,.81],sofia:[.85,.84],elisabetta:[.86,.86],lou:[.80,.84],
 michela:[.76,.81],federica:[.86,.86],annalisa:[.92,.91],
 carla:[.86,.84],pau:[1,1],cleaner1:[.81,.85],cleaner2:[.87,.85],
 marta:[.78,.82],mike:[.83,.81],fra:[.86,.87],mirko:[.88,.84],
 andre:[1,1],roby:[1,1]
});
const cache=new WeakMap();
const norm=b=>b.name.toLowerCase().replace(/[^a-z]/g,'');
export function fitHandProportions(T,mesh,id){
 const [lengthScale,widthScale]=HAND_SCALE[id]??[1,1];
 if(lengthScale===1&&widthScale===1)return null;
 const src=mesh.geometry,old=src.attributes.position,skin=src.attributes.skinIndex,weights=src.attributes.skinWeight,normals=src.attributes.normal;
 if(!old||!skin||!weights||!mesh.skeleton)return null;
 const names=mesh.skeleton.bones.map(norm),invBind=mesh.bindMatrix.clone().invert();
 const joint=i=>new T.Vector3().applyMatrix4(mesh.skeleton.boneInverses[i].clone().invert()).applyMatrix4(invBind);
 const arms=['l','r'].map(s=>{
  const hand=names.indexOf('hand'+s),fore=names.indexOf('forearm'+s);
  if(hand<0||fore<0)return null;
  const wrist=joint(hand),axis=wrist.clone().sub(joint(fore)).normalize();
  return {hand,fore,wrist,axis};
 }).filter(Boolean);
 if(arms.length!==2)return null;
 const key=id+arms.map(a=>a.wrist.toArray().map(n=>n.toFixed(5)).join(',')).join('|');
 let variants=cache.get(src);if(!variants){variants=new Map();cache.set(src,variants);}
 if(variants.has(key)){mesh.geometry=variants.get(key);return mesh.geometry.userData.handFit;}
 // Copy only the two changed attributes; do not duplicate the large
 // original texture coordinates, triangle index or repaired arm weights.
 const g=new T.BufferGeometry();g.name=src.name;g.userData={...src.userData};
 for(const [name,attr] of Object.entries(src.attributes))g.setAttribute(name,attr);
 g.setIndex(src.index);g.groups=src.groups.map(x=>({...x}));g.drawRange={...src.drawRange};g.morphAttributes=src.morphAttributes;g.morphTargetsRelative=src.morphTargetsRelative;
 const p=old.clone(),n=normals?.clone();g.setAttribute('position',p);if(n)g.setAttribute('normal',n);
 const ss=T.MathUtils.smoothstep,point=new T.Vector3(),delta=new T.Vector3(),radial=new T.Vector3(),normal=new T.Vector3(),nr=new T.Vector3();let changed=0,maxMove=0;
 for(let i=0;i<old.count;i++){
  // Hand and forearm influences protect nearby pockets, thighs, sleeves and
  // torso from accidental edits, even when the bind hands touch clothing.
  let l=0,r=0;for(let k=0;k<4;k++){const b=skin.getComponent(i,k),w=weights.getComponent(i,k);if(b===arms[0].hand||b===arms[0].fore)l+=w;if(b===arms[1].hand||b===arms[1].fore)r+=w;}
  const weight=Math.max(l,r);if(weight<.42)continue;const a=arms[l>=r?0:1];
  point.fromBufferAttribute(old,i);delta.copy(point).sub(a.wrist);const t=delta.dot(a.axis);if(t<=0||t>.34)continue;
  radial.copy(delta).addScaledVector(a.axis,-t);const radius=radial.length();if(radius>.19)continue;
  const gate=ss(weight,.42,.90)*(1-ss(radius,.13,.19))*(1-ss(t,.28,.34));
  const s=ss(t,0,.085),dS=t<.085?6*(t/.085)*(1-t/.085)/.085:0;
  const L=1-(1-lengthScale)*s*gate,W=1-(1-widthScale)*s*gate;
  const axialDerivative=Math.max(.55,L-(1-lengthScale)*gate*t*dS);
  const shift=Math.hypot((1-L)*t,(1-W)*radius);if(shift<1e-6)continue;
  point.copy(a.wrist).addScaledVector(a.axis,t*L).addScaledVector(radial,W);p.setXYZ(i,point.x,point.y,point.z);
  if(n){normal.fromBufferAttribute(normals,i);const na=normal.dot(a.axis);nr.copy(normal).addScaledVector(a.axis,-na).divideScalar(W);
   const coupling=-(1-widthScale)*gate*dS;
   normal.copy(nr).addScaledVector(a.axis,(na-coupling*nr.dot(radial))/axialDerivative).normalize();n.setXYZ(i,normal.x,normal.y,normal.z);}
  changed++;maxMove=Math.max(maxMove,shift);
 }
 if(!changed)return null;
 g.computeBoundingBox();g.computeBoundingSphere();g.userData.handFit={changed,maxMove,lengthScale,widthScale};
 variants.set(key,g);cache.set(g,new Map([[key,g]]));mesh.geometry=g;return g.userData.handFit;
}
