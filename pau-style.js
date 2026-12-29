// Pau's own look. The original source face is rigidly attached to the head
// joint, while the tailored trousers and blouse keep the repaired Lou rig.
export async function loadPauStyle(T,textureLoader){
 const url=p=>new URL(p,import.meta.url).href;
 const [res,shirt,face]=await Promise.all([
  fetch(url('./assets/managers/pau-v116-head.bin')),
  textureLoader.loadAsync(url('./assets/managers/pau-v116-shirt.jpg')),
  textureLoader.loadAsync(url('./assets/managers/pau-v111.jpg'))
 ]);
 if(!res.ok||!res.body)throw Error('Missing Pau wardrobe');
 const buffer=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),v=new DataView(buffer);
 if(v.getUint32(0,false)!==0x50415532)throw Error('Wrong Pau wardrobe');
 const count=v.getUint32(4,true),n=v.getUint32(8,true),f=v.getUint32(12,true),size=v.getUint32(16,true);
 if(size!==Math.ceil(count/8)||buffer.byteLength!==20+size+32*n+12*f)throw Error('Invalid Pau wardrobe');
 const mask=new Uint8Array(buffer,20,size);
 // DataView handles the compressed file even if the mask is not word aligned.
 let off=20+size;
 const floats=len=>{const a=new Float32Array(len);for(let i=0;i<len;i++,off+=4)a[i]=v.getFloat32(off,true);return a;};
 const position=floats(n*3),normal=floats(n*3),uv=floats(n*2),index=new Uint32Array(f*3);
 for(let i=0;i<index.length;i++,off+=4)index[i]=v.getUint32(off,true);
 if(index.some(i=>i>=n))throw Error('Pau head index');
 for(const tex of [shirt,face]){tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;}
 return {count,mask,position,normal,uv,index,shirt,face};
}
export function pauBody(T,body,data){
 const source=body.geometry;if(source.index?.count!==data.count*3)throw Error('Pau body topology');
 const g=source.clone(),indices=new Uint32Array(source.index.count);let cursor=0;
 for(let f=0;f<data.count;f++)if(data.mask[f>>3]&(1<<(f&7))){
  indices[cursor++]=source.index.getX(f*3);indices[cursor++]=source.index.getX(f*3+1);indices[cursor++]=source.index.getX(f*3+2);
 }
 if(cursor<60000)throw Error('Pau body cut');
 g.setIndex(new T.BufferAttribute(indices.slice(0,cursor),1));g.clearGroups();g.morphAttributes={};g.morphTargetsRelative=false;
 g.computeBoundingBox();g.computeBoundingSphere();body.geometry=g;body.updateMorphTargets();
 body.material=body.material.clone();body.material.map=data.shirt;body.material.roughness=.91;body.material.metalness=.06;body.material.needsUpdate=true;
 body.boundingSphere=g.boundingSphere.clone();body.boundingSphere.radius=body.boundingSphere.radius*1.35+.25;
}
export function makePauBob(T){
 const A=112,B=30,vertices=[],colors=[],indices=[],color=new T.Color();
 for(let k=0;k<=B;k++)for(let j=0;j<=A;j++){
  const u=k/B,theta=2*Math.PI*j/A,angle=Math.abs(Math.atan2(Math.sin(theta),Math.cos(theta)));
  let blend=T.MathUtils.clamp((angle-.58)/.67,0,1);blend=blend*blend*(3-2*blend);
  const hairline=1.838-.012*Math.sin(theta),bottom=T.MathUtils.lerp(hairline,1.525+.002*Math.max(0,-Math.cos(theta)),blend);
  const y=1.937-(1.937-bottom)*u;
  const dome=y>=1.744?Math.sqrt(Math.max(0,1-((y-1.744)/.194)**2)):1;
  const radial=dome*(1-.105*Math.pow(T.MathUtils.clamp((1.70-y)/.184,0,1),4));
  const rip=.0009*Math.sin(theta*58+u*1.8)*Math.sin(Math.PI*u);
  vertices.push(.013+(.177*radial+rip)*Math.sin(theta),y,-.006+(.181*radial+rip)*Math.cos(theta));
  const gold=(.88+.025*Math.sin(theta*23)+.012*Math.cos(theta*61))*(.95+.05*u);
  color.setRGB(241*gold/255,208*gold/255,153*gold/255,T.SRGBColorSpace);colors.push(color.r,color.g,color.b);
 }
 for(let k=0;k<B;k++)for(let j=0;j<A;j++){const a=k*(A+1)+j,c=a+A+1;indices.push(a,c,a+1,a+1,c,c+1);}
 // Finish the crown and curl the blunt edge inward slightly, so the bob
 // remains a solid-looking volume when the user orbits around the NPC.
 const top=vertices.length/3;vertices.push(.013,1.938,-.006);colors.push(...colors.slice(0,3));
 for(let j=0;j<A;j++)indices.push(top,j,j+1);
 const hem=vertices.length/3;
 for(let j=0;j<=A;j++){const a=B*(A+1)+j,i=a*3;vertices.push(.013+(vertices[i]-.013)*.86,vertices[i+1]+.010,-.006+(vertices[i+2]+.006)*.86);colors.push(colors[i]*.80,colors[i+1]*.80,colors[i+2]*.80);}
 for(let j=0;j<A;j++){const a=B*(A+1)+j,b=hem+j;indices.push(a,a+1,b,a+1,b+1,b);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
 // The meridians match at the part; smooth normals between the seam vertices.
 const n=g.attributes.normal;
 for(let k=0;k<=B;k++){const a=k*(A+1),b=a+A,v=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}
 return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:0,side:T.DoubleSide}));
}
export function attachPauHead(T,actor,model,head,data,owned){
 const group=new T.Group();model.add(group);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(data.position,3));geo.setAttribute('normal',new T.BufferAttribute(data.normal,3));geo.setAttribute('uv',new T.BufferAttribute(data.uv,2));geo.setIndex(new T.BufferAttribute(data.index,1));geo.computeBoundingSphere();
 const face=new T.Mesh(geo,new T.MeshStandardMaterial({map:data.face,roughness:.87,metalness:0,side:T.DoubleSide}));
 group.add(face,makePauBob(T));group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.userData.aliceImported=true;owned.push(o);}});
 actor.updateMatrixWorld(true);head.attach(group);return group;
}
