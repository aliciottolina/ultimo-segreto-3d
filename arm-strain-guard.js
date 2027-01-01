import {ARM_STRAIN_PROFILES} from './arm-strain-profiles.js?v=229-arm';
// Sample the actual skin deformation at the most sensitive edges found in the
// approved mesh audit. Match the renderer's dual-quaternion skin blend; only
// a few dozen points per side are evaluated and only when an arm pose changes.
export function createStrainProbes(T,mesh,role){
 const profile=ARM_STRAIN_PROFILES[role],g=mesh.geometry,p=g.attributes.position,skin=g.attributes.skinIndex,w=g.attributes.skinWeight,blend=g.attributes.divaArmBlend;
 if(!profile||profile.count!==p.count||!skin||!w)return [];
 const bones=mesh.skeleton.bones,iv=mesh.skeleton.boneInverses;
 const mat=new T.Matrix4(),scale=new T.Vector3(),position=new T.Vector3(),q=new T.Quaternion(),dual=new T.Quaternion(),temp=new T.Vector3(),correction=new T.Vector3(),dq=new T.Quaternion(),d=new T.Quaternion(),qInv=new T.Quaternion(),meshScale=new T.Vector3();
 const data=Array.from({length:bones.length},()=>({m:new T.Matrix4(),r:new T.Quaternion(),d:new T.Quaternion(),scale:1}));
 return profile.sides.map(edges=>{
  const unique=[...new Set(edges.flat())],map=new Map(unique.map((id,k)=>[id,k]));
  const samples=unique.map(i=>{const p0=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.bindMatrix),indices=[],weights=[];let max=-1,ref=0;
   for(let j=0;j<4;j++){const id=skin.getComponent(i,j),v=w.getComponent(i,j);if(v<=.00001)continue;indices.push(id);weights.push(v);if(v>max){ref=id;max=v;}}
   return {p:p0,indices,weights,ref,blend:blend?.getX(i)??0,out:new T.Vector3()};
  });
  const links=edges.map(([a,b])=>{a=map.get(a);b=map.get(b);return {a,b,length:samples[a].p.distanceTo(samples[b].p)};}).filter(e=>e.length>.0025);
  const involved=[...new Set(samples.flatMap(s=>s.indices))];
  function stress(){
   mesh.updateWorldMatrix(true,false);mesh.getWorldScale(meshScale);const unit=Math.max(.001,meshScale.x);
   for(const i of involved){const v=data[i];bones[i].updateWorldMatrix(true,false);v.m.multiplyMatrices(bones[i].matrixWorld,iv[i]);v.m.decompose(position,v.r,scale);v.scale=scale.x;v.d.set(position.x,position.y,position.z,0).multiply(v.r);v.d.set(v.d.x*.5,v.d.y*.5,v.d.z*.5,v.d.w*.5);}
   for(const s of samples){
    const out=s.out.set(0,0,0),ref=data[s.ref].r;let rx=0,ry=0,rz=0,rw=0,dx=0,dy=0,dz=0,dw=0,sc=0,ws=0;
    for(let k=0;k<s.indices.length;k++){
     const v=data[s.indices[k]],weight=s.weights[k];out.addScaledVector(temp.copy(s.p).applyMatrix4(v.m),weight);
     if(s.blend>.0001){const r=v.r,dd=v.d,sign=ref.dot(r)<0?-weight:weight;rx+=r.x*sign;ry+=r.y*sign;rz+=r.z*sign;rw+=r.w*sign;dx+=dd.x*sign;dy+=dd.y*sign;dz+=dd.z*sign;dw+=dd.w*sign;sc+=weight*v.scale;ws+=weight;}
    }
    if(s.blend>.0001){const len=Math.max(.00001,Math.hypot(rx,ry,rz,rw));dq.set(rx/len,ry/len,rz/len,rw/len);d.set(dx/len,dy/len,dz/len,dw/len).multiply(qInv.copy(dq).invert());
     correction.copy(s.p).multiplyScalar(sc/Math.max(.00001,ws)).applyQuaternion(dq).add(temp.set(d.x*2,d.y*2,d.z*2));out.lerp(correction,s.blend);}
   }
   let severity=1;
   for(const e of links){const rest=e.length*unit,d=samples[e.a].out.distanceTo(samples[e.b].out),ratio=d/rest;
    // Ignore exceptional sub-millimetre variation. Protect stretched outer
    // elbow/shoulder edges as well as very severe pinching on inner surfaces.
    if(d-rest>.0035)severity=Math.max(severity,ratio/1.95);
    if(rest-d>.0017)severity=Math.max(severity,.46/Math.max(.05,ratio));
   }
   return severity;
  }
  return {stress};
 });
}
