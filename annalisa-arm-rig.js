// Animation-only correction for the exact approved Annalisa v145 model.
// No positions, normals, UVs, face, materials or original GLB are replaced.
let patchPromise;
const corrected=new WeakMap();
function loadPatch(){
 return patchPromise??=(async()=>{
  const response=await fetch(new URL('./assets/crew/annalisa-rig/arm-rig-v147.bin',import.meta.url));
  if(!response.ok||!response.body)throw Error('Annalisa arm rig unavailable');
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),v=new DataView(bytes);
  if(v.byteLength<84||v.getUint32(0,false)!==0x414e5231)throw Error('Invalid Annalisa rig patch');
  const total=v.getUint32(4,true),count=v.getUint32(8,true);
  if(total!==222728||v.byteLength!==84+count*12||count>total)throw Error('Annalisa rig topology mismatch');
  const joints=[];for(let i=0;i<6;i++)joints.push([v.getFloat32(12+i*12,true),v.getFloat32(16+i*12,true),v.getFloat32(20+i*12,true)]);
  return {total,count,joints,v};
 })().catch(e=>{patchPromise=null;throw e;});
}
export async function repairAnnalisaArms(T,body){
 const patch=await loadPatch(),source=body.geometry,positions=source.attributes.position;
 if(positions.count!==patch.total)throw Error('Wrong approved Annalisa geometry');
 let geometry=corrected.get(source);
 if(!geometry){
  const oldIndices=source.attributes.skinIndex,oldWeights=source.attributes.skinWeight;
  const ids=new Uint8Array(positions.count*4),weights=new Uint8Array(positions.count*4);
  for(let i=0;i<positions.count;i++)for(let k=0;k<4;k++){ids[4*i+k]=oldIndices.getComponent(i,k);weights[4*i+k]=Math.round(oldWeights.getComponent(i,k)*255);}
  for(let k=0;k<patch.count;k++){
   const off=84+12*k,i=patch.v.getUint32(off,true);
   if(i>=positions.count||positions.getY(i)>=1.445)throw Error('Protected head/face region in arm patch');
   for(let j=0;j<4;j++){ids[i*4+j]=patch.v.getUint8(off+4+j);weights[i*4+j]=patch.v.getUint8(off+8+j);}
  }
  geometry=new T.BufferGeometry();geometry.name=source.name;
  for(const [key,attribute] of Object.entries(source.attributes))geometry.setAttribute(key,attribute);
  geometry.setIndex(source.index);geometry.groups=source.groups.map(g=>({...g}));geometry.drawRange={...source.drawRange};
  geometry.morphAttributes={...source.morphAttributes};geometry.morphTargetsRelative=source.morphTargetsRelative;
  geometry.boundingBox=source.boundingBox?.clone()??null;geometry.boundingSphere=source.boundingSphere?.clone()??null;
  geometry.setAttribute('skinIndex',new T.BufferAttribute(ids,4));geometry.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true));
  corrected.set(source,geometry);
 }
 // Refit elbow and wrist inside the original sleeve/hand. Bone axes and
 // animation quaternions remain compatible, and bind pose geometry is exact.
 const names=['upperarm.L','forearm.L','hand.L','upperarm.R','forearm.R','hand.R'];
 const sanitize=n=>n.toLowerCase().replace(/[^a-z]/g,'');
 const indices=names.map(n=>body.skeleton.bones.findIndex(b=>sanitize(b.name)===sanitize(n)));
 if(indices.some(i=>i<0))throw Error('Missing Annalisa arm chain');
 const inverses=body.skeleton.boneInverses.map(m=>m.clone());
 for(let i=0;i<6;i++){
  const bone=body.skeleton.bones[indices[i]],absolute=new T.Vector3(...patch.joints[i]);
  // The source bind skeleton has identity rotations and a translated chest.
  const parent=i%3===0?new T.Vector3(0,1.305,-.015):new T.Vector3(...patch.joints[i-1]);
  bone.position.copy(absolute).sub(parent);
  inverses[indices[i]].makeTranslation(-absolute.x,-absolute.y,-absolute.z);
 }
 body.skeleton.boneInverses=inverses;body.geometry=geometry;
 body.updateWorldMatrix(true,true);
}
