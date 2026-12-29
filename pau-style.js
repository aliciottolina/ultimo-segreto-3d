// Pau's own look. The original source face is rigidly attached to the head
// joint, while the tailored trousers and blouse keep the repaired Lou rig.
export async function loadPauStyle(T,textureLoader){
 const url=p=>new URL(p,import.meta.url).href;
 const [res,shirt,face,garmentRes]=await Promise.all([
  fetch(url('./assets/managers/pau-v116-head.bin')),
  textureLoader.loadAsync(url('./assets/managers/pau-v116-shirt.jpg')),
  textureLoader.loadAsync(url('./assets/managers/pau-v111.jpg')),
  fetch(url('./assets/managers/pau-v118-shirt-mask.bin'))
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
 const g=source.clone(),base=[],blouse=[],neck=[],cloth=new Uint8Array(g.attributes.position.count),sourcePos=source.attributes.position;
 const joints=source.attributes.skinIndex,weights=source.attributes.skinWeight;
 const coreIds=body.skeleton?.bones?.map((b,i)=>/^(root|pelvis|spine|chest)$/i.test(b.name)?i:-1).filter(i=>i>=0)??[0,1,2,3];
 const torsoWeights=new Float32Array(sourcePos.count);
 for(let i=0;i<sourcePos.count;i++){
  let core=0,total=0;
  for(let j=0;j<4;j++){const w=weights?.getComponent(i,j)??(j===0?1:0);total+=w;if(coreIds.includes(joints?.getComponent(i,j)??1))core+=w;}
  torsoWeights[i]=total>0?core/total:0;
 }
 for(let f=0;f<data.count;f++)if(data.mask[f>>3]&(1<<(f&7))){
  const ids=[source.index.getX(f*3),source.index.getX(f*3+1),source.index.getX(f*3+2)];
  const x=ids.reduce((v,i)=>v+sourcePos.getX(i),0)/3,y=ids.reduce((v,i)=>v+sourcePos.getY(i),0)/3,z=ids.reduce((v,i)=>v+sourcePos.getZ(i),0)/3;
  const tw=ids.reduce((v,i)=>v+torsoWeights[i],0)/3;
  const neckline=y>1.418&&y<1.531&&z>.014&&Math.abs(x-.008)<.15;
  const bare=neckline&&Math.abs(x-.008)<.016+.64*(y-1.418);
  // A continuous long untucked hem, independent of the old tight shirt's
  // coloured UV islands and belt. Clothing below the new hem stays black.
  const bodyBand=y>1.015&&y<1.475&&Math.abs(x-.01)<.24&&(tw>.30||y<1.22);
  const oldCloth=!!(data.garment[f>>3]&(1<<(f&7)));
  const isCloth=!bare&&(neckline||bodyBand||oldCloth),dest=bare?neck:isCloth?blouse:base;
  for(const i of ids){dest.push(i);if(isCloth)cloth[i]=1;}
 }
 if(base.length+blouse.length+neck.length<60000||blouse.length<10000)throw Error('Pau body cut');
 const pos=g.attributes.position,changes=new Float32Array(pos.count),frontSmooth=new Float32Array(pos.count),smooth=T.MathUtils.smoothstep;
 const skinIndices=new Uint16Array(pos.count*4),skinWeights=new Float32Array(pos.count*4);
 const findBone=(name,fallback)=>{const index=body.skeleton?.bones?.findIndex(b=>b.name.toLowerCase()===name);return index>=0?index:fallback;};
 const pelvisId=findBone('pelvis',1),spineId=findBone('spine',2),chestId=findBone('chest',3);
 for(let i=0;i<pos.count;i++){
  let total=0;for(let j=0;j<4;j++){skinIndices[i*4+j]=joints.getComponent(i,j);const w=Math.max(0,weights.getComponent(i,j));skinWeights[i*4+j]=w;total+=w;}
  if(total>0)for(let j=0;j<4;j++)skinWeights[i*4+j]/=total;else{skinIndices[4*i]=pelvisId;skinWeights[4*i]=1;}
 }
 // A single fabric plane, with analytical surface normals. The sculpted
 // folds from the old tight shirt must not survive under a white material.
 const frontZ=(x,y)=>.177+.006*(1-smooth(y,1.12,1.34))-.038*smooth(y,1.385,1.470)-.030*Math.pow(Math.min(1,Math.abs(x-.012)/.22),2);
 
 for(let i=0;i<pos.count;i++)if(cloth[i]){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),cx=.012,cz=-.002;
  // Loose rectangular-oval shirt cage: a generous straight side seam from
  // bust to hip and a single smooth chest fabric plane. This changes cloth
  // rather than scaling the character's waist, chest or skeleton.
  const sideLimit=1-smooth(Math.abs(x-cx),.205,.265);
  const lowerCore=(1-smooth(Math.abs(x-cx),.205,.255))*(1-smooth(y,1.19,1.29));
  const core=Math.max(lowerCore,smooth(torsoWeights[i],.22,.68));
  const torso=sideLimit*core*smooth(y,1.008,1.063)*(1-smooth(y,1.365,1.475));
  let nx=x,ny=y,nz=z;
  if(torso>.001){
   // The hem is over the hips, with almost no waist taper. The slightly
   // flattened oval drapes across both breasts instead of tracing them.
   const rx=.210+.012*(1-smooth(y,1.07,1.23));
   const rz=(z>=cz?.171:.152)+.009*(1-smooth(y,1.12,1.33));
   const dx=x-cx,dz=z-cz,angle=Math.atan2(dz,dx),power=2.65;
   const radial=Math.pow(Math.pow(Math.abs(dx/rx),power)+Math.pow(Math.abs(dz/rz),power),1/power);
   if(radial>.10){
    const folds=1+(.011*Math.sin(angle*7+.7)+.006*Math.sin(angle*11+1.4))*smooth(y,1.015,1.09)*(1-smooth(y,1.28,1.42));
    const fit=Math.min(.99,torso*.99);
    nx=T.MathUtils.lerp(x,cx+dx/radial*folds,fit);
    nz=T.MathUtils.lerp(z,cz+dz/radial*folds,fit);
   }
   // The original badge relief is already part of the shell. Its
   // central front is constrained to the drape, leaving no rectangle.
   const badge=(1-smooth(Math.abs(x-.008),.062,.120))*smooth(y,1.13,1.18)*(1-smooth(y,1.36,1.43))*smooth(z,.09,.13);
   if(badge>0){
    const mid=.168+.012*(1-smooth(y,1.11,1.30))-.025*smooth(y,1.34,1.43);
    nz=T.MathUtils.lerp(nz,mid-.023*Math.pow(Math.min(1,Math.abs(nx-cx)/.22),2),badge*.88);
   }
  }
  // Release the sleeve circumference a little, following the original
  // arm centreline and leaving the cuffs and hands undisturbed.
  const sleeve=(1-core)*smooth(Math.abs(x-cx),.17,.23)*smooth(y,1.005,1.09)*(1-smooth(y,1.40,1.50));
  if(sleeve>.001){
   const side=Math.sign(x-cx)||1,a=T.MathUtils.clamp((1.44-y)/.29,0,1),b=T.MathUtils.clamp((1.15-y)/.175,0,1);
   const centerX=side*(.183+.080*a+.072*b),centerZ=-.010+.010*a+.019*b;
   nx+=(x-centerX)*.20*sleeve;nz+=(z-centerZ)*.20*sleeve;
  }
  // The new blouse does not trace separate bust contours. Force every
  // frontal vertex (including the old scan's raised seams) onto one surface.
  const panel=(1-smooth(Math.abs(nx-cx),.151,.206))*smooth(y,1.090,1.170)*(1-smooth(y,1.410,1.467))*smooth(z,.025,.065);
  if(panel>.001){
   nz=T.MathUtils.lerp(nz,frontZ(nx,y),panel);
   frontSmooth[i]=panel;
   // The front shirt should follow the torso, never the rotating arm
   // bones. Replace their influences on this panel with smooth spine weights.
   const chest=smooth(y,1.19,1.31),pelvis=(1-smooth(y,1.095,1.19))*(1-chest),spine=Math.max(0,1-pelvis-chest);
   const blended=new Map();
   for(let j=0;j<4;j++){const k=i*4+j,b=skinIndices[k],w=skinWeights[k]*(1-panel);blended.set(b,(blended.get(b)||0)+w);}
   for(const [b,w] of [[pelvisId,pelvis],[spineId,spine],[chestId,chest]])blended.set(b,(blended.get(b)||0)+w*panel);
   const top=[...blended.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4),total=top.reduce((v,p)=>v+p[1],0)||1;
   for(let j=0;j<4;j++){skinIndices[i*4+j]=top[j]?.[0]??pelvisId;skinWeights[i*4+j]=(top[j]?.[1]??0)/total;}
  }
  pos.setXYZ(i,nx,ny,nz);changes[i]=Math.hypot(nx-x,ny-y,nz-z);
 }
 const indices=new Uint32Array(base.length+blouse.length+neck.length);indices.set(base);indices.set(blouse,base.length);indices.set(neck,base.length+blouse.length);g.setIndex(new T.BufferAttribute(indices,1));g.clearGroups();g.addGroup(0,base.length,0);g.addGroup(base.length,blouse.length,1);g.addGroup(base.length+blouse.length,neck.length,2);g.morphAttributes={};g.morphTargetsRelative=false;
 g.setAttribute('skinIndex',new T.BufferAttribute(skinIndices,4));g.setAttribute('skinWeight',new T.BufferAttribute(skinWeights,4));
 g.computeVertexNormals();const normals=g.attributes.normal,old=source.attributes.normal,v=new T.Vector3(),nv=new T.Vector3();
 for(let i=0;i<pos.count;i++){
  v.fromBufferAttribute(old,i);nv.fromBufferAttribute(normals,i).lerp(v,1-smooth(changes[i],.001,.012)).normalize();
  if(frontSmooth[i]>.001){const x=pos.getX(i),y=pos.getY(i),h=.0005;
   v.set(-(frontZ(x+h,y)-frontZ(x-h,y))/(2*h),-(frontZ(x,y+h)-frontZ(x,y-h))/(2*h),1).normalize();
   nv.lerp(v,frontSmooth[i]).normalize();
  }
  normals.setXYZ(i,nv.x,nv.y,nv.z);
 }
 g.computeBoundingBox();g.computeBoundingSphere();body.geometry=g;body.updateMorphTargets();
 const original=body.material.clone();original.map=data.shirt;original.roughness=.91;original.metalness=.06;original.needsUpdate=true;
 const neckSkin=new T.MeshStandardMaterial({color:0xe9a58b,roughness:.91,metalness:0});
 const fabricMaterial=new T.MeshStandardMaterial({color:0xf2f1ed,roughness:.94,metalness:0});
 fabricMaterial.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBlouseRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBlouseRest=position;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vBlouseRest;').replace('#include <color_fragment>',`#include <color_fragment>
   float centerTorso=1.0-smoothstep(.22,.255,abs(vBlouseRest.x-.012));
   float hem=1.0+ .010*cos((vBlouseRest.x-.012)*10.0);
   float dark=(1.0-smoothstep(hem-.002,hem+.004,vBlouseRest.y))*centerTorso;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.019,.019,.022),dark);
   float seam=exp(-pow(abs((vBlouseRest.y-hem-.009)/.0025),2.0))*centerTorso;
   diffuseColor.rgb*=1.0-.045*seam;
  `);
 };
 fabricMaterial.customProgramCacheKey=()=> 'pau-smooth-121';
 body.material=[original,fabricMaterial,neckSkin];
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
   {
   vec2 d=p.xy-vec2(.0837,1.754);
   float eu=dot(d,vec2(.87,.493))/.0245;
   float ev=dot(d,vec2(-.493,.87))/.012;
   float top=.95*pow(max(0.0,1.0-eu*eu),.67);
   float bot=-.76*pow(max(0.0,1.0-eu*eu),.64);
   float aperture=smoothstep(-1.0,-.86,eu)*(1.0-smoothstep(.83,1.0,eu))*smoothstep(bot-.09,bot+.09,ev)*(1.0-smoothstep(top-.10,top+.035,ev))*smoothstep(.050,.067,p.z);
   vec3 sclera=vec3(.90,.86,.83)-vec3(.16)*smoothstep(.28,.92,ev);
   sclera-=vec3(.065)*smoothstep(.70,1.0,abs(eu));
   vec2 ir=(d-vec2(.0008,.0006))/vec2(.0102,.0113);
   float radius=length(ir),angle=atan(ir.y,ir.x);
   float fibres=.013*sin(angle*25.0+radius*8.0)+.009*sin(angle*43.0-radius*7.0);
   vec3 iris=(vec3(.28,.17,.12)+vec3(.11,.085,.05)*(1.0-radius)+fibres)*(1.0-.38*smoothstep(.78,1.0,radius));
   iris=mix(iris,vec3(.055,.041,.039),1.0-smoothstep(.40,.50,radius));
   float spark=(1.0-smoothstep(.50,1.0,length((d-vec2(-.0022,.0044))/vec2(.0018,.0018))))*.82;
   iris=mix(iris,vec3(.95,.94,.92),spark);
   vec3 eye=mix(sclera,iris,1.0-smoothstep(.88,1.0,radius));
   diffuseColor.rgb=mix(diffuseColor.rgb,pow(clamp(eye,0.0,1.0),vec3(2.2)),aperture);
   }
  `);
 };
 skin.customProgramCacheKey=()=> 'pau-mature-119';
 const face=new T.Mesh(geo,skin);
 // No separate mouth object: only the existing lip and jaw vertices move.
 group.add(face,makePauBob(T));
 group.userData.mouth=value=>{face.morphTargetInfluences[0]=.48*T.MathUtils.clamp(value,0,1);};
 group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.userData.aliceImported=true;owned.push(o);}});
 actor.updateMatrixWorld(true);head.attach(group);return group;
}

export function attachPauNecklace(T,actor,model,chest,owned){
 const group=new T.Group();model.add(group);
 const gold=new T.MeshStandardMaterial({color:0xc9a15b,metalness:.64,roughness:.30});
 const points=[[-.067,1.525,.052],[-.063,1.495,.069],[-.047,1.471,.095],[-.023,1.451,.119],[.006,1.445,.129],[.033,1.454,.119],[.060,1.476,.091],[.074,1.511,.058],[.066,1.544,.007],[.041,1.549,-.054],[-.032,1.543,-.055],[-.067,1.528,.014]];
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),true,'centripetal');
 const chain=new T.Mesh(new T.TubeGeometry(curve,64,.0028,7,true),gold);group.add(chain);
 const pendant=new T.Mesh(new T.SphereGeometry(1,18,12),gold.clone());pendant.scale.set(.008,.0105,.0035);pendant.position.set(.007,1.434,.133);group.add(pendant);
 group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.userData.aliceImported=true;owned.push(o);}});
 actor.updateMatrixWorld(true);chest.attach(group);return group;
}
