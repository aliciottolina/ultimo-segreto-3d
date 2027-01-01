// Elbow volume preservation for native original skinned avatars.
// Local dual-quaternion blend on neighboring arm and shoulder bones. Only the deformation changes; source positions, textures, UVs and
// topology are unchanged. Standard linear skinning remains everywhere else.
const nameOf = b => b.name.toLowerCase().replace(/[^a-z]/g,'');
const installed = new WeakSet();
const number = n => `${n}.0`;
const helpers = `
#ifdef USE_SKINNING
uniform float divaArmVolumeEnabled;
attribute float divaArmBlend;
vec4 divaQMul(vec4 a, vec4 b) { return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz), a.w*b.w-dot(a.xyz,b.xyz)); }
vec3 divaQRotate(vec4 q, vec3 p) { return p+2.0*cross(q.xyz,cross(q.xyz,p)+q.w*p); }
vec4 divaRotation(mat4 m) {
 vec3 x=normalize(m[0].xyz), y=normalize(m[1].xyz), z=normalize(m[2].xyz);
 float tr=x.x+y.y+z.z;
 vec4 q;
 if(tr>0.0){float s=sqrt(max(1.0+tr,0.000001))*2.0;q=vec4((y.z-z.y)/s,(z.x-x.z)/s,(x.y-y.x)/s,.25*s);}
 else if(x.x>y.y && x.x>z.z){float s=sqrt(max(1.0+x.x-y.y-z.z,0.000001))*2.0;q=vec4(.25*s,(y.x+x.y)/s,(z.x+x.z)/s,(y.z-z.y)/s);}
 else if(y.y>z.z){float s=sqrt(max(1.0+y.y-x.x-z.z,0.000001))*2.0;q=vec4((y.x+x.y)/s,.25*s,(z.y+y.z)/s,(z.x-x.z)/s);}
 else {float s=sqrt(max(1.0+z.z-x.x-y.y,0.000001))*2.0;q=vec4((z.x+x.z)/s,(z.y+y.z)/s,.25*s,(x.y-y.x)/s);}
 return normalize(q);
}
void divaDQAdd(mat4 m, float w, vec4 ref, inout vec4 real, inout vec4 dual, inout float scale){
 if(w>0.00001){vec4 r=divaRotation(m);vec4 d=0.5*divaQMul(vec4(m[3].xyz,0.0),r);float k=dot(r,ref)<0.0?-w:w;real+=r*k;dual+=d*k;scale+=w*length(m[0].xyz);}
}
float divaJointWeight(float id){vec4 mask=1.0-step(vec4(0.1),abs(skinIndex-vec4(id)));return dot(mask,skinWeight);}
#endif
`;
function shaderFor(shader, indices, enabled){
 shader.uniforms.divaArmVolumeEnabled=enabled;
 const [ul,fl,hl,ur,fr,hr,ch,sp,pe,neck,head]=indices.map(number);
 const source=shader.vertexShader;
 if(!source.includes('#include <skinbase_vertex>')||!source.includes('#include <skinning_vertex>'))return;
 shader.vertexShader=source.replace('#include <skinning_pars_vertex>','#include <skinning_pars_vertex>\n'+helpers)
 .replace('#include <skinbase_vertex>',`#include <skinbase_vertex>
#ifdef USE_SKINNING
float divaMix=divaArmBlend*divaArmVolumeEnabled;
vec4 divaReal=vec4(0.0,0.0,0.0,1.0),divaDual=vec4(0.0);float divaScale=1.0;
if(divaMix>0.0001){
 vec4 ref=divaRotation(skinWeight.x>=max(max(skinWeight.y,skinWeight.z),skinWeight.w)?boneMatX:(skinWeight.y>=max(skinWeight.z,skinWeight.w)?boneMatY:(skinWeight.z>=skinWeight.w?boneMatZ:boneMatW)));
 divaReal=vec4(0.0);divaScale=0.0;
 divaDQAdd(boneMatX,skinWeight.x,ref,divaReal,divaDual,divaScale);
 divaDQAdd(boneMatY,skinWeight.y,ref,divaReal,divaDual,divaScale);
 divaDQAdd(boneMatZ,skinWeight.z,ref,divaReal,divaDual,divaScale);
 divaDQAdd(boneMatW,skinWeight.w,ref,divaReal,divaDual,divaScale);
 divaScale/=max(dot(skinWeight,vec4(1.0)),0.00001);
 float norm=max(length(divaReal),0.00001);divaReal/=norm;divaDual/=norm;divaDual-=divaReal*dot(divaReal,divaDual);
}
#endif
`)
 .replace('#include <skinnormal_vertex>',`#ifdef USE_SKINNING
vec3 divaRestNormal=objectNormal;
#ifdef USE_TANGENT
vec3 divaRestTangent=objectTangent;
#endif
#endif
#include <skinnormal_vertex>
#ifdef USE_SKINNING
if(divaMix>0.0001){
 vec3 n=mat3(bindMatrixInverse)*divaQRotate(divaReal,mat3(bindMatrix)*divaRestNormal)*divaScale;
 objectNormal=mix(objectNormal,n,divaMix);
 #ifdef USE_TANGENT
 vec3 t=mat3(bindMatrixInverse)*divaQRotate(divaReal,mat3(bindMatrix)*divaRestTangent)*divaScale;
 objectTangent=mix(objectTangent,t,divaMix);
 #endif
}
#endif
`)
 .replace('#include <skinning_vertex>',`#ifdef USE_SKINNING
vec3 divaRestPosition=transformed;
#endif
#include <skinning_vertex>
#ifdef USE_SKINNING
if(divaMix>0.0001){vec3 p=(bindMatrix*vec4(divaRestPosition,1.0)).xyz;vec3 translation=2.0*divaQMul(divaDual,vec4(-divaReal.xyz,divaReal.w)).xyz;vec3 corrected=(bindMatrixInverse*vec4(divaQRotate(divaReal,p*divaScale)+translation,1.0)).xyz;transformed=mix(transformed,corrected,divaMix);}
#endif
`);
}
// These weights depend only on the fitted bind rig, not on animation.
// Compute once; avoid eleven bone comparisons per vertex in every pass.
export function prepareArmBlend(T,geometry,indices,stable=false){
 if(geometry.attributes.divaArmBlend)return geometry.attributes.divaArmBlend;
 const skin=geometry.attributes.skinIndex,w=geometry.attributes.skinWeight;
 if(!skin||!w)return null;
 const n=skin.count,out=new Float32Array(n),sums=new Float32Array(11),smooth=T.MathUtils.smoothstep;
 const jointMap=new Map(indices.map((id,j)=>[id,j]).filter(([id])=>id>=0));
 for(let i=0;i<n;i++){
  sums.fill(0);for(let k=0;k<4;k++){const j=jointMap.get(skin.getComponent(i,k));if(j!==undefined)sums[j]+=w.getComponent(i,k);}
  const [ul,fl,hl,ur,fr,hr,ch,sp,pe,neck,head]=sums,torso=ch+sp+pe+neck;
  const elbow=Math.max(smooth(Math.min(ul,fl),.004,.13),smooth(Math.min(ur,fr),.004,.13));
  const wrist=Math.max(smooth(Math.min(fl,hl),.004,.13),smooth(Math.min(fr,hr),.004,.13));
  const shoulder=Math.max(smooth(Math.min(ul+fl,torso),.004,.16),smooth(Math.min(ur+fr,torso),.004,.16));
  out[i]=(stable?smooth(ul+fl+hl+ur+fr+hr,.025,.24):Math.max(elbow,wrist,shoulder*.90))*(1-smooth(head,0,.035));
 }
 const attr=new T.BufferAttribute(out,1);geometry.setAttribute('divaArmBlend',attr);return attr;
}
const fittingJobs=new WeakMap();let rigWorker=null,rigWorkerBroken=false,rigSerial=0;
const rigRequests=new Map();
function rejectRigJobs(error){rigWorkerBroken=true;rigWorker?.terminate();rigWorker=null;for(const req of rigRequests.values()){clearTimeout(req.timer);req.reject(error);}rigRequests.clear();}
function getRigWorker(){
 if(rigWorkerBroken||typeof Worker==='undefined')return null;
 if(!rigWorker){
  try{rigWorker=new Worker(new URL('./arm-fit-worker.js?v=229-arm',import.meta.url),{type:'module'});
   rigWorker.onmessage=({data})=>{const req=rigRequests.get(data.id);if(!req)return;rigRequests.delete(data.id);clearTimeout(req.timer);data.error?req.reject(Error(data.error)):req.resolve(data);};
   rigWorker.onerror=()=>rejectRigJobs(Error('Rig worker unavailable'));
  }catch(e){rejectRigJobs(e);}
 }
 return rigWorker;
}
export async function prepareArmVolumeAsync(T,mesh){
 if(!mesh?.isSkinnedMesh)return;
 const original=mesh.geometry,indices=['upperarml','forearml','handl','upperarmr','forearmr','handr','chest','spine','pelvis','neck','head'].map(n=>mesh.skeleton.bones.findIndex(b=>nameOf(b)===n));
 if(indices.slice(0,6).some(i=>i<0)||fitted.has(original)||!getRigWorker())return;
 const attrs=original.attributes;
 if(!original.index||!attrs.position||!attrs.skinIndex||!attrs.skinWeight||[attrs.position,attrs.skinIndex,attrs.skinWeight].some(a=>a.isInterleavedBufferAttribute))return;
 let job=fittingJobs.get(original);
 if(!job){
  job=(async()=>{
   const id=++rigSerial,attributes={};
   for(const name of ['position','skinIndex','skinWeight']){const a=attrs[name];attributes[name]={array:a.array.slice(),itemSize:a.itemSize,normalized:a.normalized};}
   const index=original.index.array.slice();
   const data=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>rejectRigJobs(Error('Rig worker timeout')),22000);rigRequests.set(id,{resolve,reject,timer});
    try{rigWorker.postMessage({id,attributes,index,indices,bindMatrix:mesh.bindMatrix.toArray(),boneInverses:mesh.skeleton.boneInverses.map(m=>m.toArray())},[index.buffer,...Object.values(attributes).map(a=>a.array.buffer)]);}
    catch(e){clearTimeout(timer);rigRequests.delete(id);reject(e);}
   });
   // Source positions, texture coordinates, normals and indices stay shared.
   const g=new T.BufferGeometry();g.name=original.name;
   for(const [name,attr] of Object.entries(attrs))g.setAttribute(name,attr);
   g.setIndex(original.index);g.groups=original.groups.map(x=>({...x}));g.drawRange={...original.drawRange};g.morphAttributes=original.morphAttributes;g.morphTargetsRelative=original.morphTargetsRelative;
   g.boundingBox=original.boundingBox?.clone()??null;g.boundingSphere=original.boundingSphere?.clone()??null;
   g.setAttribute('skinIndex',new T.BufferAttribute(data.skinIndex,4,data.indexNormalized));g.setAttribute('skinWeight',new T.BufferAttribute(data.skinWeight,4,data.weightNormalized));g.setAttribute('divaArmBlend',new T.BufferAttribute(data.blend,1));
   fitted.set(original,g);fitted.set(g,g);
   return g;
  })().catch(e=>{console.warn('Background arm fit: using local rig',e);return null;});
  fittingJobs.set(original,job);
 }
 const result=await job;if(result)mesh.geometry=result;
}
export function installArmVolume(T,mesh,options={}){
 if(!mesh?.isSkinnedMesh||installed.has(mesh))return false;
 const names=mesh.skeleton.bones.map(nameOf),indices=['upperarml','forearml','handl','upperarmr','forearmr','handr','chest','spine','pelvis','neck','head'].map(n=>names.indexOf(n));
 if(indices.slice(0,6).some(i=>i<0))return false;
 if(!options.preserveWeights)fitArmWeights(T,mesh,indices);
 if(!prepareArmBlend(T,mesh.geometry,indices,!!options.stableBlend))return false;
 const enabled={value:1};mesh.userData.armVolumeEnabled=enabled;
 function wrap(material){if(!material)return;const previous=material.onBeforeCompile,priorKey=material.customProgramCacheKey?.();material.onBeforeCompile=function(shader,renderer){previous?.call(this,shader,renderer);shaderFor(shader,indices,enabled);};material.customProgramCacheKey=()=> (priorKey||'')+'|diva-arm-volume-v3:'+indices.join(',');material.needsUpdate=true;}
 for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material])wrap(material);
 // Depth and distance use identical deformed positions, preventing detached
 // shadows from the preserved-volume skin in both directional and point light.
 mesh.customDepthMaterial=mesh.customDepthMaterial||new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:mesh.material.side});
 mesh.customDistanceMaterial=mesh.customDistanceMaterial||new T.MeshDistanceMaterial({side:mesh.material.side});
 wrap(mesh.customDepthMaterial);wrap(mesh.customDistanceMaterial);
 installed.add(mesh);return true;
}

// Retouch only skin influences along the actual connected arm surface.
// Keep rest vertices, normals, textures, UV seams, skeleton and all clips
// unchanged. A fitted geometry is cached once per source model, including
// clones used by online players. The head and all non-arm areas are locked.
const fitted=new WeakMap();
export function fitArmWeights(T,mesh,indices){
 const original=mesh.geometry;if(fitted.has(original)){mesh.geometry=fitted.get(original);return;}
 const src=repairArmIslands(T,mesh,indices)??original;
 mesh.geometry=src;const p=src.attributes.position,skin=src.attributes.skinIndex,w=src.attributes.skinWeight,ix=src.index;
 if(!p||!skin||!w||!ix||mesh.skeleton.bones.length>64)return;
 const [ul,fl,hl,ur,fr,hr,ch,sp,pe,neck,head]=indices,N=p.count,B=mesh.skeleton.bones.length;
 const armIds=new Set([ul,fl,hl,ur,fr,hr]),bindInv=mesh.bindMatrix.clone().invert();
 const joint=i=>new T.Vector3().applyMatrix4(mesh.skeleton.boneInverses[i].clone().invert()).applyMatrix4(bindInv);
 const left=[ul,fl,hl].map(joint),right=[ur,fr,hr].map(joint);
 const neckY=neck>=0?joint(neck).y:Math.max(left[0].y,right[0].y)+.075;
 const active=new Int32Array(N);active.fill(-1);const map=new Map(),vertices=[],sideIds=[],values=[];
 const pt=new T.Vector3(),v=new T.Vector3();
 for(let i=0;i<N;i++){
  pt.fromBufferAttribute(p,i);let arm=0,headWeight=0,maxWeight=0,leftW=0,rightW=0;
  for(let k=0;k<4;k++){
   const j=skin.getComponent(i,k),a=w.getComponent(i,k);
   if(armIds.has(j)){arm+=a;if(j===ul||j===fl||j===hl)leftW+=a;else rightW+=a;}
   if(j===head)headWeight+=a;maxWeight=Math.max(maxWeight,a);
  }
  if(headWeight>.001||pt.y>neckY-.012)continue;
  const isLeft=leftW+rightW>.015?leftW>=rightW:pt.distanceToSquared(left[0])<pt.distanceToSquared(right[0]),chain=isLeft?left:right;
  // Include just the mixed joint zones and their adjacent rigid skin.
  // Never diffuse weights across a gap into the trousers or the face.
  const length=chain[0].distanceTo(chain[1])+chain[1].distanceTo(chain[2]),radius=Math.max(.045,length*.19);
  const close=chain.some(q=>q.distanceToSquared(pt)<radius*radius);
  const shoulderDist=chain[0].distanceToSquared(pt);
  if(!((arm>.004&&(close||maxWeight<.987||arm<.997))||shoulderDist<radius*radius*.82))continue;
  if(!arm&&Math.abs(pt.x)<Math.abs(chain[0].x)*.58)continue;
  const key=Math.round(pt.x*100000)+','+Math.round(pt.y*100000)+','+Math.round(pt.z*100000);
  let group=map.get(key);
  if(group===undefined){group=vertices.length;map.set(key,group);vertices.push(i);sideIds.push(isLeft?0:1);for(let j=0;j<B;j++)values.push(0);for(let k=0;k<4;k++)values[group*B+skin.getComponent(i,k)]+=w.getComponent(i,k);}
  active[i]=group;
 }
 const M=vertices.length;if(M<4){fitted.set(original,src);fitted.set(src,src);return;}
 const linksA=[],linksB=[],weights=[],degree=new Float32Array(M);
 const edge=(x,y)=>{
  const a=active[x],b=active[y];if(a<0||b<0||a===b||sideIds[a]!==sideIds[b])return;
  pt.fromBufferAttribute(p,x);v.fromBufferAttribute(p,y);const d=pt.distanceTo(v);if(d>.16)return;
  const factor=1/Math.sqrt(Math.max(.003,d));linksA.push(a);linksB.push(b);weights.push(factor);degree[a]+=factor;degree[b]+=factor;
 };
 for(let i=0;i<ix.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);edge(a,b);edge(b,c);edge(c,a);}
 let current=Float32Array.from(values),next=new Float32Array(M*B),sum=new Float32Array(M*B);
 for(let pass=0;pass<9;pass++){
  sum.fill(0);
  for(let e=0;e<linksA.length;e++){
   const a=linksA[e]*B,b=linksB[e]*B,f=weights[e];
   for(let j=0;j<B;j++){sum[a+j]+=current[b+j]*f;sum[b+j]+=current[a+j]*f;}
  }
  for(let i=0;i<M;i++){const a=i*B,k=degree[i]>0?1/degree[i]:0;for(let j=0;j<B;j++)next[a+j]=k?.42*current[a+j]+.55*sum[a+j]*k+.03*values[a+j]:current[a+j];}
  [current,next]=[next,current];
 }
 const ids=skin.clone(),ws=w.clone(),groupIds=new Uint8Array(M*4),groupWeights=new Uint8Array(M*4);
 // Quantize the four strongest influences while making their sum exactly
 // 255; shared vertices on an atlas seam get precisely the same weights.
 for(let i=0;i<M;i++){
  const a=i*B,best=[0,0,0,0],score=[-1,-1,-1,-1];
  for(let j=0;j<B;j++)for(let k=0;k<4;k++)if(current[a+j]>score[k]){for(let m=3;m>k;m--){score[m]=score[m-1];best[m]=best[m-1];}score[k]=current[a+j];best[k]=j;break;}
  let total=score.reduce((s,v)=>s+Math.max(0,v),0),quant=score.map(v=>255*Math.max(0,v)/Math.max(.0001,total)),ints=quant.map(Math.floor),left=255-ints.reduce((s,v)=>s+v,0);
  const order=[0,1,2,3].sort((a,b)=>(quant[b]-ints[b])-(quant[a]-ints[a]));for(let k=0;k<left;k++)ints[order[k%4]]++;
  for(let k=0;k<4;k++){groupIds[i*4+k]=best[k];groupWeights[i*4+k]=ints[k];}
 }
 for(let i=0;i<N;i++){const g=active[i];if(g<0||!degree[g])continue;for(let k=0;k<4;k++){ids.setComponent(i,k,groupIds[g*4+k]);ws.setComponent(i,k,groupWeights[g*4+k]/255);}}
 const geo=new T.BufferGeometry();geo.name=src.name;for(const [name,attr] of Object.entries(src.attributes))geo.setAttribute(name,attr);
 geo.setAttribute('skinIndex',ids);geo.setAttribute('skinWeight',ws);geo.setIndex(src.index);geo.groups=src.groups.map(g=>({...g}));geo.drawRange={...src.drawRange};geo.morphAttributes={...src.morphAttributes};geo.morphTargetsRelative=src.morphTargetsRelative;geo.boundingBox=src.boundingBox?.clone()??null;geo.boundingSphere=src.boundingSphere?.clone()??null;
 fitted.set(original,geo);fitted.set(src,geo);fitted.set(geo,geo);mesh.geometry=geo;mesh.userData.armFitStats={jointVertices:M,totalVertices:N};
}

// A sculpted GLB often has the wrist/inner sleeve touching the torso in
// projection. A horizontal coordinate-only rig contaminates the detached
// forearm with pelvis/torso weights, or the blouse with arm weights. Weld
// only coincident points, then identify the actual separate arm islands
// under the armpit using mesh connectivity. Rebind those islands to their
// native arm chain, and keep the torso on its own joints. No remeshing.
function repairArmIslands(T,mesh,indices){
 const src=mesh.geometry,p=src.attributes.position,skin=src.attributes.skinIndex,w=src.attributes.skinWeight,ix=src.index;
 if(!p||!skin||!w||!ix)return null;
 const [ul,fl,hl,ur,fr,hr,ch,sp,pe,neck,head]=indices;if(pe<0||ch<0||sp<0)return null;
 const B=mesh.skeleton.bones.length,armSet=new Set([ul,fl,hl,ur,fr,hr]),ib=mesh.bindMatrix.clone().invert();
 const joint=i=>new T.Vector3().applyMatrix4(mesh.skeleton.boneInverses[i].clone().invert()).applyMatrix4(ib);
 const chains=[[ul,fl,hl],[ur,fr,hr]],points=chains.map(c=>c.map(joint)),pelvis=joint(pe);
 const sh=(points[0][0].y+points[1][0].y)*.5,el=(points[0][1].y+points[1][1].y)*.5,span=sh-el;
 if(span<.06)return null;
 const upperCut=sh-span*.20,byVertex=new Int32Array(p.count);byVertex.fill(-1);
 const keys=new Map(),vertices=[],ys=[],lweight=[],rweight=[],bodyWeight=[],v=new T.Vector3();
 let seeds=[-1,-1],seedScore=[Infinity,Infinity],bodySeed=-1,bodyScore=Infinity;
 for(let i=0;i<p.count;i++){
  const y=p.getY(i);if(y>=upperCut)continue;
  const x=p.getX(i),z=p.getZ(i),key=Math.round(x*100000)+','+Math.round(y*100000)+','+Math.round(z*100000);
  let id=keys.get(key);
  if(id===undefined){
   let l=0,r=0,h=0;for(let k=0;k<4;k++){const a=skin.getComponent(i,k),f=w.getComponent(i,k);if(chains[0].includes(a))l+=f;if(chains[1].includes(a))r+=f;if(a===head)h+=f;}
   if(h>.001)continue;
   id=vertices.length;keys.set(key,id);vertices.push(i);ys.push(y);lweight.push(l);rweight.push(r);bodyWeight.push(1-l-r);
   v.set(x,y,z);
   for(let j=0;j<2;j++){const f=j===0?l:r,d=v.distanceToSquared(points[j][2])+Math.max(0,.72-f)*10;if(d<seedScore[j]){seeds[j]=id;seedScore[j]=d;}}
   const d=v.distanceToSquared(pelvis)+Math.max(0,l+r-.08)*10;if(d<bodyScore){bodySeed=id;bodyScore=d;}
  }
  byVertex[i]=id;
 }
 const M=vertices.length;if(M<100||seeds.some(i=>i<0)||bodySeed<0)return null;
 const parent=new Int32Array(M),sizes=new Int32Array(M);
 function root(i){let j=i;while(parent[j]!==j)j=parent[j];while(parent[i]!==i){const k=parent[i];parent[i]=j;i=k;}return j;}
 function unite(a,b){if(a===b)return;a=root(a);b=root(b);if(a===b)return;if(sizes[a]<sizes[b])[a,b]=[b,a];parent[b]=a;sizes[a]+=sizes[b];}
 let cut=null,roots=null;
 for(const fraction of [.24,.40,.55,.70,.85,1.00,1.15,1.30,1.45,1.60]){
  const y=sh-span*fraction;if(seeds.some(i=>ys[i]>=y)||ys[bodySeed]>=y)continue;
  for(let i=0;i<M;i++){parent[i]=i;sizes[i]=1;}
  // Actual indexed mesh edges, not spatial proximity to another limb.
  for(let k=0;k<ix.count;k+=3){const a=byVertex[ix.getX(k)],b=byVertex[ix.getX(k+1)],c=byVertex[ix.getX(k+2)];if(a>=0&&b>=0&&ys[a]<y&&ys[b]<y)unite(a,b);if(b>=0&&c>=0&&ys[b]<y&&ys[c]<y)unite(b,c);if(c>=0&&a>=0&&ys[c]<y&&ys[a]<y)unite(c,a);}
  const l=root(seeds[0]),r=root(seeds[1]),body=root(bodySeed);if(l===r||l===body||r===body||sizes[l]<24||sizes[r]<24)continue;
  let lw=0,rw=0;for(let i=0;i<M;i++){if(ys[i]>=y)continue;const k=root(i);if(k===l)lw+=lweight[i];if(k===r)rw+=rweight[i];}
  if(lw/sizes[l]<.63||rw/sizes[r]<.63)continue;
  cut=y;roots=[l,r,body];break;
 }
 if(cut===null)return null;
 const ids=skin.clone(),ws=w.clone(),weights=new Float32Array(B),target=new Float32Array(B),original=new Float32Array(B);
 const axes=points.map(([A,E,H])=>{const a=E.clone().sub(A).normalize(),b=H.clone().sub(E).normalize();return [a.clone().add(b).normalize(),b];});
 const smooth=T.MathUtils.smoothstep;
 function commit(i){
  const best=[0,0,0,0],score=[-1,-1,-1,-1];for(let j=0;j<B;j++)for(let k=0;k<4;k++)if(weights[j]>score[k]){for(let m=3;m>k;m--){score[m]=score[m-1];best[m]=best[m-1];}score[k]=weights[j];best[k]=j;break;}
  let total=score.reduce((s,v)=>s+Math.max(0,v),0),q=score.map(v=>255*Math.max(0,v)/Math.max(.0001,total)),ints=q.map(Math.floor),left=255-ints.reduce((s,v)=>s+v,0);const order=[0,1,2,3].sort((a,b)=>(q[b]-ints[b])-(q[a]-ints[a]));for(let k=0;k<left;k++)ints[order[k%4]]++;
  for(let k=0;k<4;k++){ids.setComponent(i,k,best[k]);ws.setComponent(i,k,ints[k]/255);}
 }
 let changed=0;const tmp=new T.Vector3();
 for(let i=0;i<p.count;i++){
  const id=byVertex[i];if(id<0||ys[id]>=cut)continue;const k=root(id),side=roots.indexOf(k);if(side<0)continue;
  const mix=1-smooth(p.getY(i),cut-span*.28,cut);if(mix<.001)continue;
  original.fill(0);for(let n=0;n<4;n++)original[skin.getComponent(i,n)]+=w.getComponent(i,n);
  target.fill(0);
  if(side<2){
   const [A,E,H]=points[side],axis=axes[side],chain=chains[side];
   v.fromBufferAttribute(p,i);const t=tmp.copy(v).sub(E).dot(axis[0]),s=tmp.copy(v).sub(H).dot(axis[1]);
   const e=smooth(t,-span*.25,span*.25),h=smooth(s,-span*.19,span*.19);
   target[chain[0]]=1-e;target[chain[1]]=e*(1-h);target[chain[2]]=e*h;
   // Isolate from the torso irrespective of the original radial weighting.
  }else{
   let total=0,arm=0;for(let j=0;j<B;j++)if(armSet.has(j))arm+=original[j];else{total+=original[j];target[j]=original[j];}
   if(arm<.003)continue;
   if(total>.01)for(let j=0;j<B;j++)target[j]/=total;else{const y=p.getY(i);const a=Math.abs(y-joint(ch).y),b=Math.abs(y-joint(sp).y),c=Math.abs(y-pelvis.y);target[a<=b&&a<=c?ch:b<=c?sp:pe]=1;}
  }
  for(let j=0;j<B;j++)weights[j]=original[j]+(target[j]-original[j])*mix;
  commit(i);changed++;
 }
 if(!changed)return null;
 const geo=new T.BufferGeometry();geo.name=src.name;for(const [name,attr] of Object.entries(src.attributes))geo.setAttribute(name,attr);
 geo.setAttribute('skinIndex',ids);geo.setAttribute('skinWeight',ws);geo.setIndex(src.index);geo.groups=src.groups.map(g=>({...g}));geo.drawRange={...src.drawRange};geo.morphAttributes={...src.morphAttributes};geo.morphTargetsRelative=src.morphTargetsRelative;geo.boundingBox=src.boundingBox?.clone()??null;geo.boundingSphere=src.boundingSphere?.clone()??null;
 mesh.userData.armIsolation={cut,changed,counts:roots.slice(0,2).map(i=>sizes[i])};return geo;
}
