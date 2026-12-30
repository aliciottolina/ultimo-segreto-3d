// The blonde cleaner has a separately tailored, fully skinned work uniform.
// Retain the native face, hair, hands, shoes and animation skeleton.
const armName=/^(upperarm|forearm|hand|clavicle|shoulder)[lr]$/;
const boneName=b=>b.name.toLowerCase().replace(/[^a-z]/g,'');
export function sculptCleaner1(T,g,hair,bones){
 const p=g.attributes.position,skin=g.attributes.skinIndex,weights=g.attributes.skinWeight,ss=T.MathUtils.smoothstep;
 if(hair.length!==p.count)throw Error('Blonde cleaner hair topology mismatch');
 const ids=new Set(bones.map((b,i)=>armName.test(boneName(b))?i:-1).filter(i=>i>=0)),headId=bones.findIndex(b=>boneName(b)==='head');
 const hand=new Uint8Array(p.count),keep=new Uint8Array(p.count);
 for(let i=0;i<p.count;i++){
  const ox=p.getX(i),oy=p.getY(i),oz=p.getZ(i),ax=Math.abs(ox),h=hair[i];
  let arm=0;for(let j=0;j<4;j++)if(ids.has(skin.getComponent(i,j)))arm+=weights.getComponent(i,j);
  hand[i]=arm>.50&&oy<1.037&&ax>.235?1:0;
  keep[i]=h||oy>1.465&&(oy>1.54||ax<.12)||oy<.15||hand[i]?1:0;
  let x=ox,y=oy,z=oz;
  if(hand[i])x+=Math.sign(x)*.016;
  if(oy>1.40||h){
   // Correct the original tilted pose and round out the jaw/cheeks without
   // moving the whites of the eyes or mouth separately from the face.
   const a=-.21*ss(oy,1.44,1.67),c=Math.cos(a),s=Math.sin(a),dx=x+.005,dy=y-1.63;
   x=c*dx-s*dy-.005;y=s*dx+c*dy+1.63;
   const head=ss(oy,1.49,1.62),cheeks=ss(oy,1.55,1.64)*(1-ss(oy,1.71,1.81)),jaw=ss(oy,1.49,1.56)*(1-ss(oy,1.63,1.71));
   const faceSide=ss(Math.abs(ox),.026,.080);x*=1+.056*head+.20*cheeks*faceSide+.21*jaw*faceSide;z*=1+.035*head+.065*cheeks;
   y=1.69+(y-1.69)*(1-.032*head);y-=.011*jaw*(1-h);
   // Subtle full cheek profile and a thicker neck, without added objects.
   z+=.018*cheeks*ss(Math.abs(x),.030,.068)*ss(oz,.055,.13)*(1-ss(Math.abs(x),.135,.19))*(1-h);
   const neck=ss(oy,1.44,1.50)*(1-ss(oy,1.55,1.61))*(1-h);
   x*=1+.13*neck;
   const locks=h*ss(oy,1.39,1.47)*(1-ss(oy,1.54,1.78));y-=.100*locks;
   if(h&&headId>=0){skin.setXYZW(i,headId,0,0,0);weights.setXYZW(i,1,0,0,0);}
  }
  p.setXYZ(i,x,y,z);
 }
 const src=g.index.array,indices=[];
 for(let i=0;i<src.length;i+=3){const a=src[i],b=src[i+1],c=src[i+2];if(keep[a]+keep[b]+keep[c]>=2)indices.push(a,b,c);}
 g.setIndex(new T.BufferAttribute(new Uint32Array(indices),1));p.needsUpdate=true;skin.needsUpdate=true;weights.needsUpdate=true;
 return g;
}
function makeBuilder(T){
 const pos=[],idx=[],col=[],joint=[],weight=[],C=64,color=new T.Color();
 function ring(points,weights,colorAt){
  const first=pos.length/3;
  for(let j=0;j<C;j++){const a=j*Math.PI*2/C,xyz=points(a,j);pos.push(...xyz);const w=weights(a,j).filter(q=>q[0]>=0&&q[1]>.0001).sort((a,b)=>b[1]-a[1]).slice(0,4);let sum=w.reduce((s,q)=>s+q[1],0)||1;for(let k=0;k<4;k++){joint.push(w[k]?.[0]??0);weight.push((w[k]?.[1]??0)/sum);}color.setHex(colorAt(a,j));col.push(color.r,color.g,color.b);}
  return first;
 }
 function join(a,b,flip=false){for(let j=0;j<C;j++){const x=a+j,y=a+(j+1)%C,z=b+(j+1)%C,w=b+j;if(flip)idx.push(x,z,y,x,w,z);else idx.push(x,y,z,x,z,w);}}
 function geometry(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;}
 return {ring,join,geometry};
}
const shade=(hex,f)=>{const r=Math.min(255,Math.round(((hex>>16)&255)*f)),g=Math.min(255,Math.round(((hex>>8)&255)*f)),b=Math.min(255,Math.round((hex&255)*f));return (r<<16)|(g<<8)|b;};
export function blondeUniformGeometry(T,bones){
 const bone=n=>bones.findIndex(b=>boneName(b)===n);
 const pelvis=bone('pelvis'),spine=bone('spine'),chest=bone('chest'),neck=bone('neck'),ss=T.MathUtils.smoothstep;
 const make=()=>makeBuilder(T),uniform=make(),pants=make();
 const teal=0x347780,trim=0x72aeb0,navy=0x303c48;
 // A loose scrub tunic: continuous torso with round abdomen, a natural
 // shoulder line and a generous hem. No belt, badge or molded breast seam.
 const rings=[
  [.848,.293,.211,-.014],[.862,.299,.215,-.012],[.882,.301,.218,-.008],
  [.923,.299,.222,-.003],[.98,.290,.221,.006],[1.045,.281,.223,.009],
  [1.11,.272,.218,.011],[1.18,.264,.208,.009],[1.245,.260,.202,.012],
  [1.306,.254,.178,.002],[1.367,.256,.154,-.009],[1.419,.242,.131,-.011],
  [1.449,.205,.108,-.009],[1.473,.151,.093,-.002],[1.488,.096,.079,.003],
  [1.493,.083,.073,.006],[1.486,.078,.069,.006]];
 let last=null;
 for(const [y,rx,rz,cz] of rings){
  const ring=uniform.ring(a=>{
   const sn=Math.sin(a),co=Math.cos(a),power=.76+.15*ss(y,.93,1.22);
   const fold=1+.009*Math.sin(a*7+.9)*ss(y,.90,1.00)*(1-ss(y,1.24,1.43));
   // Small shallow V at the collar's front.
   const v=.033*ss(y,1.44,1.487)*Math.max(0,co)**12;
   return [rx*Math.sign(sn)*Math.abs(sn)**power*fold,y-v,cz+rz*Math.sign(co)*Math.abs(co)**power*fold];
  },()=>{
   const p=(1-ss(y,.96,1.13))*.88,c=ss(y,1.18,1.34),n=ss(y,1.43,1.50)*.28;
   return [[pelvis,p*(1-c)],[spine,(1-p)*(1-c)],[chest,c*(1-n)],[neck,c*n]];
  },(a)=>shade(y>=1.486?trim:teal,.985+.015*Math.cos(a*3)+.01*Math.sin(y*63)));
  if(last!==null)uniform.join(last,ring);last=ring;
 }
 // Sleeve centerlines and joint-aware blended skinning. Embedded shoulder
 // caps overlap the shirt across every arm pose; wrists terminate in cuffs.
 for(const side of [-1,1]){
  const suffix=side<0?'l':'r',upper=bone('upperarm'+suffix),fore=bone('forearm'+suffix),hand=bone('hand'+suffix);
  const sleeve=[
   [1.440,.169,-.010,.084,.085],[1.414,.207,-.009,.095,.089],[1.366,.230,-.008,.097,.091],
   [1.309,.247,-.005,.091,.087],[1.248,.266,-.002,.083,.078],[1.190,.281,.003,.075,.074],
   [1.151,.295,.007,.072,.070],[1.111,.309,.010,.068,.066],[1.072,.323,.012,.062,.060],
   [1.034,.337,.016,.055,.052],[1.016,.345,.017,.052,.050],[1.007,.346,.016,.050,.048],
   [1.012,.346,.016,.045,.044]];
  last=null;
  for(const [y,cx,cz,rx,rz] of sleeve){
   const ring=uniform.ring(a=>[side*(cx+rx*Math.sin(a)*.965),y+rx*Math.sin(a)*.258,cz+rz*Math.cos(a)],()=>{
    const shoulder=ss(y,1.31,1.445)*.78,elbow=ss(y,1.10,1.20),wrist=(1-ss(y,1.00,1.035))*.13;
    return [[chest,shoulder],[upper,(1-shoulder)*elbow],[fore,(1-shoulder)*(1-elbow)*(1-wrist)],[hand,(1-shoulder)*(1-elbow)*wrist]];
   },a=>shade(y<1.026?trim:teal,.985+.015*Math.cos(a*4)));
   if(last!==null)uniform.join(last,ring,side<0);last=ring;
  }
 }
 // Straight, generously fitted dark trousers. Their upper join is underneath
 // the tunic, so the knees bend independently without exposing a split.
 for(const side of [-1,1]){
  const suffix=side<0?'l':'r',thigh=bone('thigh'+suffix),shin=bone('shin'+suffix),foot=bone('foot'+suffix);
  const leg=[
   [.122,.152,-.019,.070,.078],[.146,.151,-.020,.075,.082],[.19,.151,-.021,.080,.086],
   [.265,.147,-.023,.085,.090],[.36,.138,-.012,.092,.094],[.45,.133,.004,.099,.100],
   [.53,.129,.014,.101,.103],[.615,.127,.005,.112,.122],[.70,.127,-.002,.126,.140],
   [.775,.127,-.010,.128,.145],[.84,.127,-.016,.132,.153],[.92,.127,-.012,.134,.159],
   [.955,.127,-.009,.134,.158]];
  last=null;
  for(const [y,cx,cz,rx,rz] of leg){
   const ring=pants.ring(a=>{
    const f=1+.008*Math.cos(a*4)+.007*Math.sin(a*7+y*22)*(1-ss(y,.74,.91));
    return [side*(cx+rx*Math.sin(a)*f),y,cz+rz*Math.cos(a)*f];
   },()=>{
    const t=ss(y,.46,.61),p=ss(y,.81,.97)*.86,f=(1-ss(y,.12,.205))*.43;
    return [[pelvis,t*p],[thigh,t*(1-p)],[shin,(1-t)*(1-f)],[foot,(1-t)*f]];
   },a=>shade(navy,.98+.018*Math.cos(a*3)+.01*Math.sin(y*36)));
   if(last!==null)pants.join(last,ring,side<0);last=ring;
  }
 }
 return [uniform.geometry(),pants.geometry()];
}
export function attachBlondeUniform(T,body){
 return blondeUniformGeometry(T,body.skeleton.bones).map((g,i)=>{
  const mesh=new T.SkinnedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,side:T.DoubleSide}));
  if(!i){
   // Two subtle patch pockets and cloth seams follow the tunic in its bind
   // space, so these details never float or stretch independently.
   mesh.material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vScrubRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvScrubRest=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vScrubRest;').replace('#include <color_fragment>',`#include <color_fragment>
     vec3 p=vScrubRest;float x=abs(p.x);
     float front=smoothstep(.115,.165,p.z);
     float pocket=(smoothstep(.105,.111,x)*(1.0-smoothstep(.227,.234,x)))*smoothstep(.926,.933,p.y)*(1.0-smoothstep(1.055,1.062,p.y))*front;
     float edge=min(min(abs(x-.111),abs(x-.228)),min(abs(p.y-.933),abs(p.y-1.059)));
     float seam=pocket*(1.0-smoothstep(.001,.006,edge));
     float opening=pocket*exp(-pow(abs(p.y-1.055)/.005,2.0));
     float hem=exp(-pow(abs(p.y-.869)/.003,2.0));
     diffuseColor.rgb*=1.0+.045*pocket-.13*seam-.11*opening-.045*hem;
    `);
   };mesh.material.customProgramCacheKey=()=> 'blonde-cleaner-uniform-v142';
  }
  mesh.name=i?'Cleaner straight trousers':'Cleaner loose tunic';mesh.bind(body.skeleton,body.bindMatrix);body.add(mesh);
  mesh.castShadow=true;mesh.receiveShadow=false;mesh.frustumCulled=false;mesh.userData.aliceImported=true;mesh.userData.ownedCleanerGarment=true;return mesh;
 });
}
