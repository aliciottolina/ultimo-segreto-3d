// Pau's own look. The original source face is rigidly attached to the head
// joint, while the tailored trousers and blouse keep the repaired Lou rig.
export async function loadPauStyle(T,textureLoader){
 const url=p=>new URL(p,import.meta.url).href;
 const [res,shirt,face,garmentRes]=await Promise.all([
  fetch(url('./assets/managers/pau-v116-head.bin')),
  textureLoader.loadAsync(url('./assets/managers/pau-v116-shirt.jpg')),
  textureLoader.loadAsync(url('./assets/managers/pau-v111.jpg')),
  fetch(url('./assets/managers/pau-v117-shirt-mask.bin'))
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
 if(!garmentRes.ok||!garmentRes.body)throw Error('Missing Pau blouse');
 const garmentBuffer=await new Response(garmentRes.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),gv=new DataView(garmentBuffer);
 if(gv.getUint32(0,false)!==0x50534833||gv.getUint32(4,true)!==count||garmentBuffer.byteLength!==8+size)throw Error('Invalid Pau blouse');
 return {count,mask,position,normal,uv,index,shirt,face,garment:new Uint8Array(garmentBuffer,8)};
}
export function pauBody(T,body,data){
 const source=body.geometry;if(source.index?.count!==data.count*3)throw Error('Pau body topology');
 const g=source.clone(),base=[],blouse=[],cloth=new Uint8Array(g.attributes.position.count);
 for(let f=0;f<data.count;f++)if(data.mask[f>>3]&(1<<(f&7))){
  const isCloth=!!(data.garment[f>>3]&(1<<(f&7))),dest=isCloth?blouse:base;
  for(let j=0;j<3;j++){const i=source.index.getX(f*3+j);dest.push(i);if(isCloth)cloth[i]=1;}
 }
 if(base.length+blouse.length<60000||blouse.length<10000)throw Error('Pau body cut');
 const pos=g.attributes.position,changes=new Float32Array(pos.count),smooth=T.MathUtils.smoothstep;
 for(let i=0;i<pos.count;i++)if(cloth[i]){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),torso=(1-smooth(Math.abs(x),.16,.245))*smooth(y,1.00,1.10)*(1-smooth(y,1.40,1.49));
  if(torso<.001)continue;
  const nx=x*(1+.15*torso*Math.exp(-(((y-1.11)/.14)**2))),front=smooth(z,.060,.105)*smooth(y,1.12,1.24)*(1-smooth(y,1.39,1.48));
  const fabric=.150-.045*Math.pow(Math.min(1,Math.abs(x)/.19),2);
  const nz=z+(fabric-z)*.64*torso*front+.008*torso;
  pos.setXYZ(i,nx,y,nz);changes[i]=Math.hypot(nx-x,nz-z);
 }
 const indices=new Uint32Array(base.length+blouse.length);indices.set(base);indices.set(blouse,base.length);g.setIndex(new T.BufferAttribute(indices,1));g.clearGroups();g.addGroup(0,base.length,0);g.addGroup(base.length,blouse.length,1);g.morphAttributes={};g.morphTargetsRelative=false;
 g.computeVertexNormals();const normals=g.attributes.normal,old=source.attributes.normal,v=new T.Vector3(),nv=new T.Vector3();
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(old,i);nv.fromBufferAttribute(normals,i).lerp(v,1-smooth(changes[i],.001,.012)).normalize();normals.setXYZ(i,nv.x,nv.y,nv.z);}
 g.computeBoundingBox();g.computeBoundingSphere();body.geometry=g;body.updateMorphTargets();
 const original=body.material.clone();original.map=data.shirt;original.roughness=.91;original.metalness=.06;original.needsUpdate=true;
 body.material=[original,new T.MeshStandardMaterial({color:0xf2f1ed,roughness:.94,metalness:0})];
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
  color.setRGB(230*gold/255,211*gold/255,173*gold/255,T.SRGBColorSpace);colors.push(color.r,color.g,color.b);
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
 // Localized jaw/lip motion on Pau's own mesh, not a cut-out or a new face.
 const delta=new Float32Array(data.position.length);
 for(let i=0;i<data.position.length;i+=3){
  const x=data.position[i],y=data.position[i+1],z=data.position[i+2],dx=x-.058,dy=y-(1.663+.25*dx);
  const front=T.MathUtils.smoothstep(z,.105,.158),side=Math.exp(-(dx*dx)/.0020);
  const lower=Math.exp(-(((dy+.021)/.037)**2)),upper=Math.exp(-(((dy-.008)/.014)**2));
  delta[i+1]=front*side*(-.034*lower*(1-T.MathUtils.smoothstep(dy,-.004,.003))+.006*upper*T.MathUtils.smoothstep(dy,-.003,.009));
 }
 geo.morphAttributes.position=[new T.BufferAttribute(delta,3)];geo.morphTargetsRelative=true;
 const skin=new T.MeshStandardMaterial({map:data.face,roughness:.91,metalness:0,side:T.DoubleSide});
 skin.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPauRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPauRest = position;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPauRest;').replace('#include <map_fragment>',`#include <map_fragment>
   vec3 p=vPauRest;
   float front=smoothstep(.04,.12,p.z);
   float underEye=exp(-pow(abs((p.y-(1.730+.30*(p.x-.073)))/.0038),2.0)-pow(abs((p.x-.078)/.031),2.0));
   float crow=exp(-pow(abs((p.y-(1.746-.32*(p.x-.104)))/.0025),2.0)-pow(abs((p.x-.107)/.020),2.0));
   float smileLine=exp(-pow(abs((p.x-(.105-.30*(p.y-1.68)))/.005),2.0)-pow(abs((p.y-1.682)/.031),2.0));
   float forehead=exp(-pow(abs((p.y-(1.811+.05*p.x))/.0028),2.0)-pow(abs((p.x-.02)/.085),2.0));
   float maturity=clamp(.060*underEye+.045*crow+.030*smileLine+.026*forehead,0.0,.11)*front;
   diffuseColor.rgb*=1.0-maturity;
  `);
 };
 skin.customProgramCacheKey=()=> 'pau-mature-117';
 const face=new T.Mesh(geo,skin);
 const mouth=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({color:0x391b21,roughness:1}));
 mouth.position.set(.058,1.657,.182);mouth.rotation.set(0,-.22,.25);mouth.visible=false;group.add(face,makePauBob(T),mouth);
 group.userData.mouth=value=>{const open=T.MathUtils.clamp(value,0,1);face.morphTargetInfluences[0]=open;mouth.visible=open>.13;mouth.scale.set(.030,.003+.018*open,.006);mouth.position.y=1.664-.012*open;};
 group.traverse(o=>{if(o.isMesh){o.castShadow=o!==mouth;o.userData.aliceImported=true;owned.push(o);}});
 actor.updateMatrixWorld(true);head.attach(group);return group;
}
