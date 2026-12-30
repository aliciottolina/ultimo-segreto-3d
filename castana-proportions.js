// Castana's uploaded sculpt/UV atlas stays immutable. Increase the head as
// one uniform 3D volume; only the neck and hanging hair blend into the body.
// This is an instance-specific proportion adjustment, not a facial redraw.
const HEAD_FACTOR=1.30;
const PIVOT_Y=1.395;
const PIVOT_Z=-.020;
const expectedVertices=220275;
const cache=new WeakMap();
const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
export function resizeCastana(T,body){
 const source=body.geometry,p=source.attributes.position;
 if(p.count!==expectedVertices)throw Error('Castana proportions: wrong original mesh');
 const headIndex=body.skeleton.bones.findIndex(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')==='head');
 if(headIndex<0)throw Error('Castana proportions: missing original head joint');
 let geometry=cache.get(source);
 if(!geometry){
  const pos=p.clone(),idx=source.attributes.skinIndex,weights=source.attributes.skinWeight;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(y<=1.22)continue;
   let hw=0;for(let j=0;j<4;j++)if(idx.getComponent(i,j)===headIndex)hw+=weights.getComponent(i,j);
   const blend=Math.max(smooth(1.375,1.445,y),smooth(1.22,1.32,y)*hw);
   if(blend<=0)continue;
   const s=1+(HEAD_FACTOR-1)*blend;
   pos.setXYZ(i,x*s,PIVOT_Y+(y-PIVOT_Y)*s,PIVOT_Z+(z-PIVOT_Z)*s);
  }
  geometry=new T.BufferGeometry();geometry.name=source.name+' proportion adjustment';
  for(const [key,attribute] of Object.entries(source.attributes))geometry.setAttribute(key,key==='position'?pos:attribute);
  geometry.setIndex(source.index);geometry.groups=source.groups.map(g=>({...g}));geometry.drawRange={...source.drawRange};geometry.morphAttributes={...source.morphAttributes};geometry.morphTargetsRelative=source.morphTargetsRelative;
  geometry.computeBoundingBox();geometry.computeBoundingSphere();cache.set(source,geometry);
 }
 // Move the head joint consistently with its new rest geometry. Head/neck
 // rotations remain the original animation tracks; the face is still rigid.
 const head=body.skeleton.bones[headIndex],old=body.skeleton.boneInverses[headIndex].clone().invert(),origin=new T.Vector3().setFromMatrixPosition(old),pivot=new T.Vector3(0,PIVOT_Y,PIVOT_Z),shift=origin.clone().sub(pivot).multiplyScalar(HEAD_FACTOR-1);
 head.position.add(shift);
 const inverses=body.skeleton.boneInverses.map(m=>m.clone());inverses[headIndex].multiply(new T.Matrix4().makeTranslation(-shift.x,-shift.y,-shift.z));body.skeleton.boneInverses=inverses;
 body.geometry=geometry;body.boundingSphere=geometry.boundingSphere.clone();body.boundingSphere.radius=body.boundingSphere.radius*1.35+.25;
 body.updateWorldMatrix(true,true);
}
