import {ARM_STRAIN_PROFILES} from './arm-strain-profiles.js?v=229-arm';
const cached=new WeakMap(),data=new Map();
async function read(role){
 if(!data.has(role))data.set(role,(async()=>{
  const r=await fetch(new URL('./assets/arm-strain-v227/'+role+'.bin',import.meta.url),{signal:AbortSignal.timeout?.(10000)});
  if(!r.ok||!r.body)throw Error('Missing calibrated arm skin '+role);
  return new DataView(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 })().catch(e=>{data.delete(role);throw e;}));
 return data.get(role);
}
export async function applyArmStrainPatch(T,mesh,role){
 const profile=ARM_STRAIN_PROFILES[role];if(!profile)return false;
 const source=mesh.geometry,attrs=source.attributes,si=attrs.skinIndex,sw=attrs.skinWeight;
 if(profile.count!==si.count||mesh.skeleton.bones.length!==20)return false;
 let promise=cached.get(source);
 if(!promise){
  promise=(async()=>{
   const p=await read(role);
   if(p.getUint32(0,false)!==0x41524d32||p.getUint32(4,true)!==si.count||p.byteLength!==12+16*p.getUint32(8,true))throw Error('Wrong arm patch '+role);
   const count=si.count,ids=new Uint16Array(count*4),weights=new Float32Array(count*4);
   for(let i=0;i<count;i++)for(let k=0;k<4;k++){ids[4*i+k]=si.getComponent(i,k);weights[4*i+k]=sw.getComponent(i,k);}
   let prev=-1;
   for(let i=0;i<p.getUint32(8,true);i++){
    const o=12+i*16,j=p.getUint32(o,true);if(j<=prev||j>=count)throw Error('Invalid arm vertex '+role);prev=j;
    let sum=0;
    for(let k=0;k<4;k++){const id=p.getUint8(o+4+k),v=p.getUint16(o+8+k*2,true);if(id>=20)throw Error('Invalid arm bone '+role);ids[j*4+k]=id;weights[j*4+k]=v/65535;sum+=v;}
    if(sum!==65535)throw Error('Unnormalized arm weight '+role);
   }
   const g=new T.BufferGeometry();g.name=source.name;
   for(const [key,a] of Object.entries(attrs))if(key!=='divaArmBlend')g.setAttribute(key,a);
   g.setIndex(source.index);g.groups=source.groups.map(x=>({...x}));g.drawRange={...source.drawRange};g.morphAttributes=source.morphAttributes;g.morphTargetsRelative=source.morphTargetsRelative;g.boundingBox=source.boundingBox?.clone()??null;g.boundingSphere=source.boundingSphere?.clone()??null;
   g.setAttribute('skinIndex',new T.BufferAttribute(ids,4));g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));return g;
  })().catch(e=>{cached.delete(source);throw e;});cached.set(source,promise);
 }
 mesh.geometry=await promise;return true;
}
