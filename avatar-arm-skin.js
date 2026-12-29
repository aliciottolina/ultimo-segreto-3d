// Retouch the weight transition of the original rigged mesh at shoulders,
// armpits and elbows. Some source meshes have almost binary chest/arm
// assignments on adjacent vertices; bending the arm stretches those faces
// into long spikes. Keep position, UV, textures, rig and original files intact.
const cache=new WeakMap();
export function refineArmSkinWeights(T,mesh,options={}){
 const source=mesh.geometry,skin=source.attributes.skinIndex,weight=source.attributes.skinWeight,pos=source.attributes.position;
 if(!mesh.isSkinnedMesh||!skin||!weight||!pos||!source.index)return;
 if(cache.has(source)){mesh.geometry=cache.get(source);return;}
 const bones=mesh.skeleton.bones,K=bones.length,N=pos.count;
 if(K>96||K<8)return;
 const name=b=>b.name.toLowerCase().replace(/[^a-z]/g,'');
 const armIds=bones.map((b,i)=>/^(upperarm|forearm|clavicle|shoulder|hand)[lr]$/.test(name(b))?i:-1).filter(i=>i>=0);
 if(armIds.length<6)return;
 const protectedIds=bones.map((b,i)=>/head|neck|shin|foot|toe|eye|finger|thumb/.test(name(b))?i:-1).filter(i=>i>=0);
 const thighIds=bones.map((b,i)=>/thigh/.test(name(b))?i:-1).filter(i=>i>=0);
 source.computeBoundingBox();const height=Math.max(.001,source.boundingBox.max.y-source.boundingBox.min.y),eps=height*0.000018;
 // Weld split UV/normal vertices for consistent deformation across seams.
 const ids=new Uint32Array(N),map=new Map(),vertices=[],counts=[];
 for(let i=0;i<N;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),key=Math.round(x/eps)+','+Math.round(y/eps)+','+Math.round(z/eps);
  let id=map.get(key);
  if(id===undefined){id=vertices.length;map.set(key,id);vertices.push([x,y,z]);counts.push(0);}
  ids[i]=id;counts[id]++;
 }
 const V=vertices.length,original=new Float32Array(V*K),active=new Uint8Array(V),eligible=new Uint8Array(V);
 for(let i=0;i<N;i++){const base=ids[i]*K;for(let k=0;k<4;k++){const b=skin.getComponent(i,k),v=weight.getComponent(i,k);if(b<K)original[base+b]+=v/counts[ids[i]];}}
 for(let i=0;i<V;i++){
  const base=i*K,arm=armIds.reduce((s,j)=>s+original[base+j],0),other=protectedIds.reduce((s,j)=>s+original[base+j],0);
  // Only diffuse in anatomy connected to the upper body, never in hair,
  // face, feet or legs. Vertices of the shoulder bridge may have zero arm weight.
  const thigh=thighIds.reduce((s,j)=>s+original[base+j],0),upperHip=vertices[i][1]>source.boundingBox.min.y+height*.48;
  eligible[i]=other<.08&&(thigh<.08||options.hipBridge&&upperHip&&thigh<.72)?1:0;active[i]=eligible[i]&&arm>.002?1:0;
 }
 const adjacency=Array.from({length:V},()=>new Set()),idx=source.index.array;
 for(let i=0;i+2<idx.length;i+=3){const a=ids[idx[i]],b=ids[idx[i+1]],c=ids[idx[i+2]];
  if(a!==b){adjacency[a].add(b);adjacency[b].add(a);}
  if(b!==c){adjacency[b].add(c);adjacency[c].add(b);}
  if(c!==a){adjacency[c].add(a);adjacency[a].add(c);}
 }
 // Extend through the connected shirt/skin at the armpit; disconnected
 // hair or objects cannot acquire arm weights.
 let region=active;
 for(let pass=0;pass<(options.hipBridge?18:9);pass++){const next=region.slice();for(let i=0;i<V;i++)if(eligible[i]&&!region[i])for(const j of adjacency[i])if(region[j]){next[i]=1;break;}region=next;}
 const work=[];for(let i=0;i<V;i++)if(region[i]&&adjacency[i].size)work.push(i);
 if(!work.length){cache.set(source,source);return;}
 // Diffuse locally along the real mesh topology. A mild original-weight
 // anchor prevents broad drift while repairing abrupt weight discontinuities.
 const links=work.map(i=>{
  const [x,y,z]=vertices[i],list=[];let total=0;
  for(const j of adjacency[i]){const v=vertices[j],d=Math.hypot(x-v[0],y-v[1],z-v[2]),w=1/Math.max(height*.0018,d);list.push([j,w]);total+=w;}
  return list.map(([j,w])=>[j*K,w/total]);
 });
 let curr=original.slice(),next=original.slice();
 for(let pass=0;pass<(options.hipBridge?66:30);pass++){
  for(let n=0;n<work.length;n++){
   const off=work[n]*K,neighbours=links[n];
   for(let j=0;j<K;j++){let avg=0;for(const [p,w] of neighbours)avg+=curr[p+j]*w;
    const anchor=options.hipBridge?.004:.015;next[off+j]=.30*curr[off+j]+(.70-anchor)*avg+anchor*original[off+j];}
  }
  [curr,next]=[next,curr];
 }
 const outputSkin=new Uint16Array(N*4),outputWeights=new Float32Array(N*4),ranked=[];
 for(let i=0;i<N;i++)for(let j=0;j<4;j++){outputSkin[i*4+j]=skin.getComponent(i,j);outputWeights[i*4+j]=weight.getComponent(i,j);}
 for(let i=0;i<V;i++)if(region[i]){
  ranked.length=0;const off=i*K;
  for(let j=0;j<K;j++)if(curr[off+j]>.00005)ranked.push(j);
  ranked.sort((a,b)=>curr[off+b]-curr[off+a]);
  const top=ranked.slice(0,4),total=top.reduce((s,j)=>s+curr[off+j],0);
  if(total>0){for(let j=0;j<4;j++){// Store packed four influences once per welded vertex.
   original[off+j*2]=top[j]??0;original[off+j*2+1]=top[j]===undefined?0:curr[off+top[j]]/total;
  }}
 }
 for(let i=0;i<N;i++)if(region[ids[i]]){const off=ids[i]*K;
  for(let j=0;j<4;j++){outputSkin[i*4+j]=original[off+j*2];outputWeights[i*4+j]=original[off+j*2+1];}}
 const geometry=new T.BufferGeometry();geometry.name=source.name;
 for(const [key,attribute] of Object.entries(source.attributes))geometry.setAttribute(key,attribute);
 if(source.index)geometry.setIndex(source.index);
 geometry.groups=source.groups.map(g=>({...g}));geometry.drawRange={...source.drawRange};geometry.morphAttributes={...source.morphAttributes};geometry.morphTargetsRelative=source.morphTargetsRelative;geometry.boundingBox=source.boundingBox?.clone()??null;geometry.boundingSphere=source.boundingSphere?.clone()??null;
 geometry.setAttribute('skinIndex',new T.BufferAttribute(outputSkin,4));
 geometry.setAttribute('skinWeight',new T.BufferAttribute(outputWeights,4));
 cache.set(source,geometry);mesh.geometry=geometry;
}

// Baked repair data for the seven approved source meshes: only joint IDs
// and weights, compressed. This avoids smoothing tens of thousands of
// vertices on the phone as avatars arrive in the multiplayer room.
const downloads=new Map(),bakedGeometry=new WeakMap();
export function loadArmSkinPatch(id){
 if(!downloads.has(id))downloads.set(id,(async()=>{
  if(typeof DecompressionStream!=='function')return null;
  try{
   const url=new URL('./assets/arm-skin/'+id+'.bin?v=106',import.meta.url),res=await fetch(url);
   if(!res.ok||!res.body)return null;
   const data=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),view=new DataView(data);
   if(view.byteLength<8||view.getUint32(0,false)!==0x44415331)return null;
   const sections=[],n=view.getUint32(4,true);let offset=8;
   if(n>16)return null;
   for(let i=0;i<n;i++){if(offset+8>data.byteLength)return null;
    const count=view.getUint32(offset,true),changed=view.getUint32(offset+4,true);offset+=8;
    if(changed){if(offset+count*8>data.byteLength)return null;sections.push({count,data:new Uint8Array(data,offset,count*8)});offset+=count*8;}
    else sections.push({count,data:null});
   }
   return offset===data.byteLength?sections:null;
  }catch(err){console.warn('Skin patch unavailable',id,err);return null;}
 })());
 return downloads.get(id);
}
export function applyArmSkinPatch(T,model,sections){
 const meshes=[];model.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o);});
 if(!sections||sections.length!==meshes.length||meshes.some((m,i)=>m.geometry.attributes.position.count!==sections[i].count)){
  for(const m of meshes)refineArmSkinWeights(T,m);
  return;
 }
 for(let i=0;i<meshes.length;i++){
  const mesh=meshes[i],source=mesh.geometry,section=sections[i];
  if(!section.data)continue;
  if(bakedGeometry.has(source)){mesh.geometry=bakedGeometry.get(source);continue;}
  const geometry=new T.BufferGeometry();geometry.name=source.name;
  for(const [key,attribute] of Object.entries(source.attributes))geometry.setAttribute(key,attribute);
  if(source.index)geometry.setIndex(source.index);
  geometry.groups=source.groups.map(g=>({...g}));geometry.drawRange={...source.drawRange};geometry.morphAttributes={...source.morphAttributes};geometry.morphTargetsRelative=source.morphTargetsRelative;geometry.boundingBox=source.boundingBox?.clone()??null;geometry.boundingSphere=source.boundingSphere?.clone()??null;
  const ids=new Uint8Array(section.count*4),weights=new Float32Array(section.count*4);
  for(let n=0;n<section.count;n++)for(let j=0;j<4;j++){ids[n*4+j]=section.data[n*8+j];weights[n*4+j]=section.data[n*8+4+j]/255;}
  geometry.setAttribute('skinIndex',new T.BufferAttribute(ids,4));geometry.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  bakedGeometry.set(source,geometry);mesh.geometry=geometry;
 }
}
