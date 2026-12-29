// Original, smoothly skinned shirts for the five staged characters. The old
// lanyards, fitted blouse and decorative belt are never reused.
const STYLES={
 marta:{shirt:0xac2d65,pants:0x36303b,skin:0xe9aa88,width:[.218,.195,.205,.226,.237],depth:[.119,.10,.118,.15,.13]},
 mike:{shirt:0x385d67,pants:0x303a44,skin:0xdfa684,width:[.244,.286,.282,.252,.249],depth:[.154,.193,.181,.150,.132]},
 fra:{shirt:0x3c4656,pants:0x444b54,skin:0xe7b394,width:[.169,.151,.160,.188,.217],depth:[.099,.096,.105,.119,.113]},
 mirko:{shirt:0x4b6989,pants:0x3b4149,skin:0xd9a07f,width:[.203,.202,.195,.221,.244],depth:[.113,.122,.119,.128,.120]},
 andre:{shirt:0x705048,pants:0x393e3d,skin:0xc68a6b,width:[.214,.217,.205,.230,.247],depth:[.122,.132,.125,.133,.123]}
};
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function castBodyStyle(T,id){const c=STYLES[id];return {shirt:new T.Color(c.shirt),pants:new T.Color(c.pants),skin:new T.Color(c.skin),shoe:new T.Color(0x30343a)};}
export function createCastTorso(T,id,body){
 const style=STYLES[id],base=new T.Color(style.shirt),position=[],colors=[],indices=[],weights=[],joints=[],uv=[];
 const names=body.skeleton.bones.map(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')),pelvis=names.indexOf('pelvis'),spine=names.indexOf('spine'),chest=names.indexOf('chest');
 const R=[[.825,style.width[0]*1.12,style.depth[0]*1.16],[.88,style.width[0]*1.06,style.depth[0]*1.08],[1.00,style.width[1],style.depth[1]],[1.12,style.width[2],style.depth[2]],[1.26,style.width[3],style.depth[3]],[1.365,style.width[4]+.017,style.depth[4]],[1.405,.196,.11],[1.435,.076,.067],[1.437,.067,.058]];
 function shape(y,k){let i=0;while(i<R.length-2&&y>R[i+1][0])i++;const a=R[i],b=R[i+1],pr=R[Math.max(0,i-1)],nx=R[Math.min(R.length-1,i+2)],d=b[0]-a[0],u=clamp((y-a[0])/d),t=u*u,h=t*u;return(2*h-3*t+1)*a[k]+(h-2*t+u)*d*(b[k]-pr[k])/(b[0]-pr[0])+(-2*h+3*t)*b[k]+(h-t)*d*(nx[k]-a[k])/(nx[0]-a[0]);}
 const N=58,M=64;
 for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const y=mix(.825,1.437,i/N),a=j/M*Math.PI*2,f=Math.cos(a),q=Math.sin(a),w=shape(y,1),d=shape(y,2);
  const x=w*q,z=-.023+d*f;
  position.push(x,y,z);uv.push(j/M,i/N);
  const c=base.clone().multiplyScalar(.96+.035*Math.sin(a*7+y*30)*Math.sin(a*2)+.018*Math.cos(y*116));
  const hem=1-smooth(.829,.846,y),neck=smooth(1.411,1.434,y);c.multiplyScalar(1-.12*hem-.25*neck);if(id==='mike'&&y>1.418&&y<1.429)c.lerp(new T.Color(0x9bb7b5),.44);
  // A discrete collar seam and placket with small matte buttons.
  if(id!=='marta'&&f>.75){const placket=(1-smooth(.010,.014,Math.abs(x)))*smooth(1.12,1.17,y)*(1-smooth(1.37,1.40,y));c.multiplyScalar(1-.09*placket);for(const by of [1.18,1.26,1.34])if(Math.hypot(x,y-by)<.007)c.multiplyScalar(.52);}
  if(id==='marta'&&f>.5)c.lerp(new T.Color(0xb54177),.08*neck);
  colors.push(c.r,c.g,c.b);
  const a1=smooth(.91,1.15,y),a2=smooth(1.12,1.32,y);joints.push(pelvis,spine,chest,0);weights.push(1-a1,a1*(1-a2),a1*a2,0);
 }
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;indices.push(a,a+1,b,b,a+1,b+1);}
 // Continuous cloth sleeves follow the real upper-arm and forearm bones.
 for(const side of [-1,1]){
  const arm=names.indexOf(side<0?'upperarml':'upperarmr'),fore=names.indexOf(side<0?'forearml':'forearmr'),hand=names.indexOf(side<0?'handl':'handr');
  const off=position.length/3,ny=48,na=40,big=id==='mike'?1.13:id==='fra'?.90:1;
  const rings=[[1.424,.164,-.005,.014,.025],[1.384,.202,-.014,.069,.077],[1.35,.221,-.026,.077,.083],[1.29,.251,-.039,.067,.067],[1.22,.284,-.036,.060,.055],[1.15,.307,-.022,.052,.059],[1.09,.319,-.009,.055,.057],[1.025,.332,.007,.054,.053],[.997,.344,.024,.048,.050]];
  function r(y,k){let j=0;while(j<rings.length-2&&y<rings[j+1][0])j++;const a=rings[j],b=rings[j+1],u=clamp((a[0]-y)/(a[0]-b[0]));return mix(a[k],b[k],u);}
  for(let i=0;i<=ny;i++)for(let j=0;j<=na;j++){
   const y=mix(1.424,.997,i/ny),a=j/na*Math.PI*2,rx=r(y,3)*big,rz=r(y,4)*big;
   position.push(side*(r(y,1)+rx*Math.sin(a)),y,r(y,2)+rz*Math.cos(a));uv.push(j/na,i/ny);
   const c=base.clone().multiplyScalar(.96+.024*Math.cos(a*4+i*.34)-.10*(1-smooth(1.006,1.027,y)));colors.push(c.r,c.g,c.b);
   const aw=smooth(1.405,1.27,y),fw=1-smooth(1.10,1.20,y),hw=.28*(1-smooth(.998,1.022,y));
   // Increasing arm influence down the shoulder, then elbow and wrist transitions.
   const ar=1-smooth(1.28,1.44,y);joints.push(chest,arm,fore,hand);weights.push(1-ar,ar*(1-fw),ar*fw*(1-hw),ar*fw*hw);
  }
  for(let i=0;i<ny;i++)for(let j=0;j<na;j++){const a=off+i*(na+1)+j,b=a+na+1;if(side>0)indices.push(a,b,a+1,b,b+1,a+1);else indices.push(a,a+1,b,b,a+1,b+1);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 const size=64,fabric=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,v=225+10*Math.sin(x*2.7)*Math.sin(y*2.7)+7*Math.sin(x*12.7+y*87.3);fabric.set([v,v,v,255],i);}const weave=new T.DataTexture(fabric,size,size);weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(6,6);weave.magFilter=T.LinearFilter;weave.minFilter=T.LinearMipmapLinearFilter;weave.generateMipmaps=true;weave.needsUpdate=true;const mat=new T.MeshStandardMaterial({vertexColors:true,map:weave,bumpMap:weave,bumpScale:.0018,roughness:.89,side:T.DoubleSide});
 const mesh=new T.SkinnedMesh(g,mat);mesh.name=id+'-clean-shirt';mesh.bind(body.skeleton,body.bindMatrix);mesh.castShadow=true;mesh.receiveShadow=false;mesh.frustumCulled=false;mesh.userData.aliceImported=true;body.add(mesh);return mesh;
}
