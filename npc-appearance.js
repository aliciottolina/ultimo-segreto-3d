// Keep the authored textures and hair cutouts, but give all legacy NPCs
// a consistent matte surface under the existing room lights.
// Keep alpha masks only for existing hair cutouts, never fade the body.
// A texture-matched ambient component makes the older diffuse NPC textures
// read like the shaded Dive originals even on the side away from the key.
export function tuneNPCSurface(T,m){
 const atlas=m.map;
 if(atlas){m.emissiveMap=atlas;atlas.anisotropy=4;m.color.setScalar(.48);m.emissive.setScalar(.52);}
 else {m.emissiveMap=null;m.emissive.copy(m.color);m.emissiveIntensity=.65;}
 if(atlas)m.emissiveIntensity=1;
 m.toneMapped=false;m.opacity=1;m.transparent=false;m.depthWrite=true;
 m.roughness=.91;m.metalness=0;m.envMapIntensity=.10;
 m.side=T.DoubleSide;m.needsUpdate=true;return m;
}
export function npcSurfaceMaterial(T,source){
 const m=source.clone();
 if(m.normalMap&&m.normalScale)m.normalScale.multiplyScalar(.72);
 return tuneNPCSurface(T,m);
}

// Lightweight, seam-aware curved subdivision for the four legacy low-poly
// males only. No change to source vertices, appearance, UV atlas or skeleton.
// Share edge coordinates across UV seams; interpolate the skin influences.
const cache=new WeakMap();
export function refineNPCSurface(T,source){
 if(cache.has(source))return cache.get(source);
 const p=source.attributes.position,n=source.attributes.normal,uv=source.attributes.uv,
       si=source.attributes.skinIndex,sw=source.attributes.skinWeight,idx=source.index;
 if(!p||!n||!uv||!si||!sw||!idx||p.count>15000||source.groups.length>1)return source;
 const P=Array.from(p.array),N=Array.from(n.array),U=Array.from(uv.array),J=Array.from(si.array),W=Array.from(sw.array),I=[];
 const edges=new Map(),weld=new Map(),positions=new Map(),vertexIds=[];
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e5)).join(',');
  let q=weld.get(key);if(!q){q={id:weld.size,p:new T.Vector3().fromBufferAttribute(p,i),n:new T.Vector3(),count:0};weld.set(key,q);}
  q.n.add(new T.Vector3().fromBufferAttribute(n,i));q.count++;vertexIds[i]=q;
 }
 for(const v of weld.values()){v.coherence=v.n.length()/v.count;v.n.normalize();}
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3(),e=new T.Vector3();
 function midpoint(i,j){
  const key=i<j?i+':'+j:j+':'+i;if(edges.has(key))return edges.get(key);
  const x=vertexIds[i],y=vertexIds[j],wkey=x.id<y.id?x.id+':'+y.id:y.id+':'+x.id;
  let point=positions.get(wkey);
  if(!point){
   point=x.p.clone().lerp(y.p,.5);d.subVectors(y.p,x.p);
   // Smooth only coherent surfaces. Do not round sharp corners/hair seams.
   if(x.coherence>.80&&y.coherence>.80&&x.n.dot(y.n)>.60){
    e.copy(x.n).multiplyScalar(-d.dot(x.n)*.125).addScaledVector(y.n,d.dot(y.n)*.125);
    e.clampLength(0,Math.min(.008,d.length()*.10));point.add(e);
   }
   positions.set(wkey,point);
  }
  const k=P.length/3;P.push(point.x,point.y,point.z);
  a.fromBufferAttribute(n,i);b.fromBufferAttribute(n,j);c.addVectors(a,b);
  if(c.lengthSq()<1e-8)c.copy(a.lengthSq()>1e-8?a:b);if(c.lengthSq()<1e-8)c.set(0,1,0);c.normalize();N.push(c.x,c.y,c.z);
  U.push((uv.getX(i)+uv.getX(j))*.5,(uv.getY(i)+uv.getY(j))*.5);
  const weights=new Map();for(const v of [i,j])for(let q=0;q<4;q++){
   const jnt=si.getComponent(v,q),w=sw.getComponent(v,q)*.5;
   if(w>0)weights.set(jnt,(weights.get(jnt)||0)+w);
  }
  const best=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4),total=best.reduce((s,v)=>s+v[1],0)||1;
  for(let q=0;q<4;q++){J.push(best[q]?.[0]??0);W.push((best[q]?.[1]??0)/total);}
  edges.set(key,k);return k;
 }
 for(let i=0;i<idx.count;i+=3){
  const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2),ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
  I.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(J,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(W,4));g.setIndex(I);
 g.computeBoundingBox();g.computeBoundingSphere();cache.set(source,g);return g;
}

