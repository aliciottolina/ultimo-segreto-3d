// Five original textured head meshes, reconstructed from matching frontal and
// profile concept sheets. Their original skeleton, pose and motion are retained.
const rowsURL=new URL('./assets/npcs/cast-portrait-v134.json',import.meta.url).href;
let cache;
const clamp=x=>Math.max(0,Math.min(1,x)),ga=(x,s)=>Math.exp(-.5*Math.pow(x/s,2));
export async function createCastHead(T,id){
 const rows=await (cache??=fetch(rowsURL).then(r=>{if(!r.ok)throw Error('Missing portraits');return r.json()})),rings=rows[id];
 const tex=await new T.TextureLoader().loadAsync(new URL('./assets/npcs/'+id+'-portrait-v134.jpg',import.meta.url).href);
 tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4;
 const pos=[],uv=[],index=[],n=rings.length-1,m=128;
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
  const v=i/n,a=j/m*2*Math.PI,c=Math.cos(a),s=Math.sin(a),[L,R,F,B,N]=rings[i];
  const x=s*(s>=0?R:L),f=Math.max(c,0);
  let z=(F-B)/2+(F+B)/2*(c>=0?Math.pow(f,.68):c);
  z+=N*ga(x,.026)*Math.pow(f,1.2)-.010*ga(Math.abs(x)-.064,.026)*ga(v-.40,.027)*f+.005*ga(Math.abs(x)-.078,.04)*ga(v-.54,.08)*f;
  pos.push(x,1.9-.48*v,z);uv.push(j/m,v);
 }
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;index.push(a,b,a+1,b,b+1,a+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
 const material=new T.MeshStandardMaterial({map:tex,roughness:.78,metalness:0,side:T.DoubleSide,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.10});
 const mesh=new T.Mesh(g,material);mesh.name=id+'-portrait';mesh.castShadow=true;mesh.receiveShadow=false;mesh.userData.aliceImported=true;
 const root=new T.Group();root.name=id+'-original-sculpt';root.userData.meshes=[mesh];root.add(mesh);return root;
}
export function disposeCastHead(root){for(const m of root.userData.meshes){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();}}
