// Surface-aware strain smoothing. The native mesh, atlas, skin tone, topology
// and skeleton are kept; only the four arm-joint influences are repaired.
// Coincident UV seam vertices share exactly the same weight vector.
export function repairArmStrain(T,mesh,ids){
 const g=mesh.geometry,p=g.attributes.position,skin=g.attributes.skinIndex,w=g.attributes.skinWeight,ix=g.index;
 if(!p||!skin||!w||!ix)return 0;
 const B=mesh.skeleton.bones.length,N=p.count,S=new Set(ids.slice(0,6)),head=ids[10],neck=ids[9];
 const invBind=mesh.bindMatrix.clone().invert(),joint=i=>new T.Vector3().applyMatrix4(mesh.skeleton.boneInverses[i].clone().invert()).applyMatrix4(invBind);
 const sh=(joint(ids[0]).y+joint(ids[3]).y)*.5,lo=Math.min(joint(ids[2]).y,joint(ids[5]).y)-.15,hi=neck>=0?joint(neck).y-.015:sh+.10;
 const byVertex=new Int32Array(N);byVertex.fill(-1);const map=new Map(),vertices=[],counts=[],vals=[],arm=[];
 // Include body vertices next to the affected limb, but never touch head
 // or face vertices, or the rest of the legs.
 for(let i=0;i<N;i++){
  const y=p.getY(i);if(y<lo||y>hi)continue;
  let headWeight=0,armWeight=0;
  for(let k=0;k<4;k++){const a=skin.getComponent(i,k),v=w.getComponent(i,k);if(a===head)headWeight+=v;if(S.has(a))armWeight+=v;}
  if(headWeight>.001)continue;
  const key=Math.round(p.getX(i)*50000)+','+Math.round(y*50000)+','+Math.round(p.getZ(i)*50000);
  let u=map.get(key);
  if(u===undefined){u=vertices.length;map.set(key,u);vertices.push(i);counts.push(0);arm.push(0);for(let n=0;n<B;n++)vals.push(0);}
  counts[u]++;arm[u]+=armWeight;byVertex[i]=u;for(let k=0;k<4;k++)vals[u*B+skin.getComponent(i,k)]+=w.getComponent(i,k);
 }
 const M=vertices.length;if(M<4)return 0;
 const a0=Float32Array.from(vals);
 for(let i=0;i<M;i++){arm[i]/=counts[i];for(let j=0;j<B;j++)a0[i*B+j]/=counts[i];}
 const edgesA=[],edgesB=[],dist=[],seen=new Set();
 function edge(x,y){
  let a=byVertex[x],b=byVertex[y];if(a<0||b<0||a===b)return;if(a>b)[a,b]=[b,a];const key=a*M+b;if(seen.has(key))return;seen.add(key);
  const x0=vertices[a],x1=vertices[b],d=Math.hypot(p.getX(x0)-p.getX(x1),p.getY(x0)-p.getY(x1),p.getZ(x0)-p.getZ(x1));if(d>.18||d<1e-6)return;
  edgesA.push(a);edgesB.push(b);dist.push(d);
 }
 for(let i=0;i<ix.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);edge(a,b);edge(b,c);edge(c,a);}
 // Allow the relaxation to taper over the entire eligible surface;
 // a hard cutoff at a small graph ring would create a new stretched seam.
 const active=new Uint8Array(M);active.fill(1);
 const A=[],D=[],L=[];for(let e=0;e<edgesA.length;e++)if(active[edgesA[e]]&&active[edgesB[e]]){A.push(edgesA[e]*B);D.push(edgesB[e]*B);L.push(dist[e]);}
 // Limit the gradient of skin influences in actual mesh units. The usual
 // one-ring averaging misses the tiny edges of high-resolution UV meshes.
 // Relax the worst jumps across the *real connected surface* (not across
 // nearby but disconnected hands and clothing).
 const v=Float32Array.from(a0),armIndices=ids.slice(0,6);
 for(let pass=0;pass<150;pass++){
  let max=0;
  const backwards=(pass&1)!==0;
  for(let t=0;t<A.length;t++){
   const e=backwards?A.length-1-t:t,a=A[e],b=D[e],d=L[e];
   let da=0,db=0,limb=0,other=0;
   for(const k of armIndices){da+=v[a+k];db+=v[b+k];limb+=Math.abs(v[a+k]-v[b+k]);}
   if(Math.max(da,db)<.001)continue;
   for(let k=0;k<B;k++)other+=Math.abs(v[a+k]-v[b+k]);
   const cross=Math.abs(da-db);
   const severity=Math.max(cross/Math.max(.0005,d*4.2),limb/Math.max(.001,d*9),other/Math.max(.001,d*13));
   if(severity<=1.005)continue;
   const mix=.47*(1-1/severity);max=Math.max(max,severity);
   for(let k=0;k<B;k++){const delta=(v[b+k]-v[a+k])*mix;v[a+k]+=delta;v[b+k]-=delta;}
  }
  if(max<=1.01)break;
 }
 // Select the four strongest influences and keep their sum exactly one.
 // High-precision normalized weights avoid 8-bit seam stair steps.
 const ni=new Uint16Array(N*4),nw=new Float32Array(N*4);
 const groupIndex=new Uint16Array(M*4),groupWeight=new Uint16Array(M*4);
 for(let a=0;a<M;a++){
  let change=0;for(let j=0;j<B;j++)change+=Math.abs(v[a*B+j]-a0[a*B+j]);if(change<.0005&&arm[a]<.004){active[a]=0;continue;}
  const best=[0,0,0,0],score=[-1,-1,-1,-1];
  for(let k=0;k<B;k++){const f=v[a*B+k];for(let j=0;j<4;j++)if(f>score[j]){for(let m=3;m>j;m--){score[m]=score[m-1];best[m]=best[m-1];}score[j]=f;best[j]=k;break;}}
  const total=score.reduce((s,x)=>s+Math.max(0,x),0)||1;let sum=0;
  for(let j=0;j<4;j++){groupIndex[a*4+j]=best[j];const n=j===3?65535-sum:Math.floor(65535*Math.max(0,score[j])/total);groupWeight[a*4+j]=n;sum+=n;}
 }
 let changed=0;for(let i=0;i<N;i++){
  const a=byVertex[i],enabled=a>=0&&active[a];if(enabled)changed++;
  for(let k=0;k<4;k++){ni[i*4+k]=enabled?groupIndex[a*4+k]:skin.getComponent(i,k);nw[i*4+k]=enabled?groupWeight[a*4+k]/65535:w.getComponent(i,k);}
 }
 if(!changed)return 0;
 const geo=new T.BufferGeometry();geo.name=g.name;for(const [n,a] of Object.entries(g.attributes))if(n!=='divaArmBlend')geo.setAttribute(n,a);
 geo.setIndex(g.index);geo.groups=g.groups.map(x=>({...x}));geo.drawRange={...g.drawRange};geo.morphAttributes=g.morphAttributes;geo.morphTargetsRelative=g.morphTargetsRelative;geo.boundingBox=g.boundingBox?.clone()??null;geo.boundingSphere=g.boundingSphere?.clone()??null;
 geo.setAttribute('skinIndex',new T.BufferAttribute(ni,4));geo.setAttribute('skinWeight',new T.BufferAttribute(nw,4));mesh.geometry=geo;return changed;
}
