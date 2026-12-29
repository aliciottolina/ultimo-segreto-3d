// Five original sculpted heads. The surfaces are sampled continuously, with
// integrated cheeks, nose, jaw, sockets, lips and separately sculpted hair.
const CAST={
 marta:{skin:0xe9aa88,hair:0x49251f,iris:0x5b4233,lip:0xb12b55,wide:1.04,long:1.0,jaw:.94,nose:.92,eye:1.14,beard:0,hairline:.04,woman:true},
 mike:{skin:0xdfa684,hair:0x4a3327,iris:0x644d34,lip:0xa86a61,wide:1.16,long:.95,jaw:1.19,nose:1.15,eye:.94,beard:.46,hairline:.13,round:true},
 fra:{skin:0xe7b394,hair:0x806444,iris:0x627875,lip:0xb27768,wide:.84,long:1.08,jaw:.97,nose:1.22,eye:.90,beard:.02,hairline:.00,quiff:true},
 mirko:{skin:0xd9a07f,hair:0x4b2c20,iris:0x604938,lip:0xa66b60,wide:1.01,long:1.03,jaw:1.22,nose:1.02,eye:1.0,beard:.27,hairline:.035,part:true},
 andre:{skin:0xc68a6b,hair:0x302725,iris:0x554039,lip:0x9c5d52,wide:1.04,long:1.00,jaw:1.13,nose:.96,eye:.94,beard:.80,hairline:.06,buzz:true}
};
const sq=x=>x*x,gauss=(x,s)=>Math.exp(-sq(x/s)),clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
// y in unscaled model metres, z points toward the viewer.
const profile=[
 [1.451,.025,.040,.016],[1.475,.072,.077,.022],[1.515,.111,.112,.005],
 [1.555,.136,.128,-.002],[1.605,.150,.137,-.006],[1.655,.156,.141,-.007],
 [1.705,.153,.143,-.010],[1.755,.142,.135,-.013],[1.805,.119,.110,-.018],
 [1.850,.073,.075,-.021],[1.875,.002,.003,-.020]
];
function shapeAt(y,p){let i=0;while(i<profile.length-2&&y>profile[i+1][0])i++;
 const a=profile[i],b=profile[i+1],pr=profile[Math.max(0,i-1)],nx=profile[Math.min(profile.length-1,i+2)],d=b[0]-a[0],u=clamp((y-a[0])/d),u2=u*u,u3=u2*u;
 const c=k=>(2*u3-3*u2+1)*a[k]+(u3-2*u2+u)*d*(b[k]-pr[k])/(b[0]-pr[0])+(-2*u3+3*u2)*b[k]+(u3-u2)*d*(nx[k]-a[k])/(nx[0]-a[0]);const jaw=gauss(y-1.54,.064);return [Math.max(.001,c(1))*p.wide*(1+(p.jaw-1)*jaw),Math.max(.001,c(2)),c(3)];
}
function anatomy(x,y,p){
 const ax=Math.abs(x),ex=.068*p.wide;
 const nose=p.nose*(.045*gauss(x,.027)*gauss(y-1.605,.034)+.020*gauss(x,.020)*gauss(y-1.645,.062)+.012*gauss(ax-.023,.016)*gauss(y-1.592,.015));
 const orbital=-.012*gauss(ax-ex,.035)*gauss(y-1.665,.021);
 const brow=(p.woman?.007:.014)*gauss(ax-ex,.052)*gauss(y-1.700,.017);
 const cheek=(p.round?.019:.010)*gauss(ax-.092*p.wide,.040)*gauss(y-1.610,.030);
 const muzzle=.012*gauss(x,.046)*gauss(y-1.558,.038);
 const chin=.014*gauss(x,.055)*gauss(y-1.497,.024);
 return nose+orbital+brow+cheek+muzzle+chin;
}
function front(x,y,p){const [w,d,c]=shapeAt(y,p);return c+d*Math.sqrt(Math.max(0,1-sq(x/Math.max(.001,w))))+anatomy(x,y,p);}
function py(y,p){return 1.65+(y-1.65)*p.long;}
export function createCastHead(T,id){
 const p=CAST[id];if(!p)throw Error('Missing cast profile: '+id);
 const root=new T.Group();root.name=id+'-original-sculpt';
 const skin=new T.Color(p.skin),hair=new T.Color(p.hair),iris=new T.Color(p.iris),lip=new T.Color(p.lip);
 const baseMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.81,metalness:0,side:T.DoubleSide});
 const hairMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:0,side:T.DoubleSide});
 const eyeMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.37,metalness:0,side:T.DoubleSide});
 const meshes=[];
 function surface(name,nv,nu,fn,mat=baseMat){const pos=[],col=[],indices=[];for(let i=0;i<=nv;i++)for(let j=0;j<=nu;j++){const v=fn(i/nv,j/nu);pos.push(v[0],v[1],v[2]);col.push(v[3].r,v[3].g,v[3].b);}for(let i=0;i<nv;i++)for(let j=0;j<nu;j++){const a=i*(nu+1)+j,b=a+nu+1;indices.push(a,b,a+1,b,b+1,a+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name;m.castShadow=true;m.receiveShadow=false;root.add(m);meshes.push(m);return m;}
 function oval(name,x,y,z,rx,ry,rz,color,mat=baseMat){return surface(name,24,32,(v,u)=>{const a=Math.PI*v,b=2*Math.PI*u;return [x+rx*Math.sin(a)*Math.sin(b),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.cos(b),color.clone().multiplyScalar(.95+.05*Math.sin(a))]},mat)}
 function skinColor(x,y,z,angle){const c=skin.clone(),f=smooth(.15,.80,Math.cos(angle));const micro=.008*Math.sin(x*460+y*317)*Math.sin(y*541-z*412);
  c.multiplyScalar(.96+micro+.04*gauss(y-1.68,.12));if(f>.01){
   const blush=(p.woman?.28:.12)*gauss(Math.abs(x)-.098*p.wide,.041)*gauss(y-1.606,.031)*f;c.lerp(new T.Color(0xc87b73),blush);
   const ex=.068*p.wide;const dark=(p.woman?.36:.105)*gauss(Math.abs(x)-ex,.040)*gauss(y-1.687,.019)*f;c.lerp(new T.Color(p.woman?0x755065:0x8f6c60),dark);
   const moustache=gauss(y-1.566,.015)*gauss(x,.057),chin=gauss(y-1.512,.052)*(1-.70*gauss(y-1.546,.012)),side=gauss(Math.abs(x)-.119*p.wide,.034)*gauss(y-1.575,.062);
   const beard=p.beard*clamp(Math.max(.80*moustache,chin,.90*side))*f*(.74+.10*Math.sin(x*700)*Math.sin(y*661));
   c.lerp(hair,beard);const nost=.45*gauss(Math.abs(x)-.025,.007)*gauss(y-1.590,.006)*f;c.lerp(new T.Color(0x714338),nost);
  }return c;
 }
 surface('sculpted face',96,112,(v,u)=>{const y=1.451+(1.875-1.451)*v,a=2*Math.PI*u,[w,d,c]=shapeAt(y,p),x=w*Math.sin(a),z=c+d*Math.cos(a)+anatomy(x,y,p)*smooth(.12,.75,Math.cos(a));return [x,py(y,p),z,skinColor(x,y,z,a)]});
 // Neck overlaps the existing shoulder neckline but is rigidly head-weighted.
 surface('neck',24,40,(v,u)=>{const a=2*Math.PI*u,r=(.067+.015*(1-v))*p.wide;return [r*Math.sin(a),1.335+v*.176,-.020+r*.78*Math.cos(a),skin.clone().multiplyScalar(.92+.08*v)]});
 for(const side of [-1,1]){
  const ex=side*.068*p.wide,ey=1.666,halfW=.038*p.eye,halfH=(p.woman?.017:.0135)*p.eye;
  // Almond patch embedded in the sculpt, with smooth curved eyeball, iris and pupil.
  surface('eye '+side,32,40,(v,u)=>{const tx=u*2-1,ty=v*2-1,edge=Math.pow(Math.max(0,1-tx*tx),.66),x=ex+halfW*tx,y=ey+halfH*ty*edge+side*tx*.0024;
   const bulb=Math.max(0,(1-tx*tx)*(1-ty*ty)),z=front(x,y,p)+.0035+.010*bulb;
   const dx=x-ex,dy=y-ey,rad=Math.hypot(dx,dy),ri=p.woman?.015:.014;
   const c=new T.Color(0xf4eee5);if(rad<ri){c.copy(iris).multiplyScalar(.88+.14*Math.sin(Math.atan2(dy,dx)*19));c.lerp(new T.Color(0x282321),smooth(ri*.83,ri,rad)*.63);}
   if(rad<ri*.45)c.setHex(0x171719);if(Math.hypot(dx+.004,dy-.006)<.0025)c.setHex(0xffffff);
   const border=smooth(.86,1,Math.abs(ty))*(p.woman&&ty>0?.92:.46);c.lerp(new T.Color(p.woman?0x332127:0x80584c),border);
   return [x,py(y,p),z,c];
  },eyeMat);
  surface('brow '+side,8,36,(v,u)=>{const q=u*2-1,x=ex+q*.044*p.eye,y=1.706+(p.woman?.010:.005)*(1-q*q)+side*q*(p.woman?.004:.006)+(v-.5)*(p.woman?.007:.010)*Math.pow(Math.max(0,1-q*q),.5);return [x,py(y,p),front(x,y,p)+.0023,hair.clone().multiplyScalar(.92+.10*Math.sin(u*42))]});
  const earX=side*.151*p.wide;
  oval('ear '+side,earX,py(1.622,p),-.008,.030,.049,.026,skin);oval('inner ear '+side,earX+side*.007,py(1.623,p),.013,.014,.028,.009,skin.clone().lerp(new T.Color(0xaf6b63),.43));
  if(p.woman){const gold=new T.Color(0xe4b958);const e=oval('earring '+side,earX,py(1.576,p),.016,.010,.018,.009,gold);e.castShadow=false;}
 }
 // Thin, shaped lips are a continuous surface rather than a black opening.
 const mw=(p.woman?.050:.044)*p.wide;
 surface('lips',16,56,(v,u)=>{const q=u*2-1,t=v*2-1,x=q*mw,edge=Math.pow(Math.max(0,1-q*q),.65),cup=gauss(Math.abs(q)-.27,.20),y=1.546+(p.woman?.005:.003)*q*q+edge*t*(t>0?(p.woman?.009:.0045)*(1+.28*cup):(p.woman?.013:.006));const c=lip.clone().multiplyScalar(.98+.10*Math.sin(v*Math.PI));if(Math.abs(t)<.11)c.lerp(new T.Color(0x6a3736),.55);return [x,py(y,p),front(x,y,p)+.003+.003*edge*(1-t*t),c]});
 // Individually styled hair cap. No recolored/flattened shoulder-length wig.
 surface('hair',48,120,(v,u)=>{const a=u*2*Math.PI,f=Math.cos(a),side=Math.sin(a),frontness=smooth(-.2,.9,f),line=p.woman?1.52+.255*frontness:1.60+(.150+p.hairline*.28)*frontness;
  const recession=!p.woman?p.hairline*.20*gauss(Math.abs(side)-.62,.24)*frontness:0;
  const asym=(p.part?.018*side:p.quiff?.013*Math.sin(a+.7):p.woman?.021*Math.sin(a+.55):0)*frontness;
  const low=line+recession+asym+(p.buzz?.028*frontness:0),baseY=1.875-(1.875-low)*v,y=baseY+(p.buzz?.006:.014)*(1-v),[w,d,c]=shapeAt(baseY,p);
  const grooves=Math.sin((p.quiff?32:46)*a+v*(p.part?5:p.quiff?9:3))*Math.sin(v*Math.PI/2),density=p.buzz?.009:p.quiff?.027:.018;
  const lift=(p.quiff?.022:0)*gauss(a-.25,.65)*Math.sin(v*Math.PI);
  const radius=(density+.003)*Math.sin(v*Math.PI/2)+grooves*(p.buzz?.0008:.0028);
  const wx=w+radius,zz=d+radius;const x=wx*Math.sin(a)*smooth(0,.038,v),z=c+zz*Math.cos(a)*smooth(0,.038,v);
  const color=hair.clone().multiplyScalar(.88+.15*(.5+.5*grooves)+.12*frontness);
  return [x,py(y,p)+lift,z,color];
 },hairMat);
 if(p.woman){
  // Soft waves behind the neck and shoulders; open forehead and eyes.
  surface('long wavy back hair',52,80,(v,u)=>{const a=(.59+u*(2*Math.PI-1.18)),y=1.77-v*(.43+.060*Math.pow(Math.sin(u*19+.6),2));const rr=.154*p.wide+.016*Math.sin(v*10+u*18)+.012*v;const taper=1-.09*smooth(.82,1,v);const x=rr*Math.sin(a)*taper,z=-.042+(.14+.022*v)*Math.cos(a)*taper;return [x,py(y,p),z,hair.clone().multiplyScalar(.87+.16*(.5+.5*Math.sin(a*43+v*12)))]},hairMat);
 }
 // Batch surfaces by shader, preserving actual geometric features and vertex
 // colors, to keep the conference room draw-call budget mobile-friendly.
 const merged=[];for(const mat of [baseMat,hairMat,eyeMat]){
  const parts=meshes.filter(o=>o.material===mat);if(!parts.length)continue;
  const position=[],color=[],normal=[],index=[];let off=0;
  for(const part of parts){const g=part.geometry;position.push(...g.attributes.position.array);color.push(...g.attributes.color.array);normal.push(...g.attributes.normal.array);for(const n of g.index.array)index.push(n+off);off+=g.attributes.position.count;part.removeFromParent();g.dispose();}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setIndex(index);g.computeBoundingBox();g.computeBoundingSphere();const mesh=new T.Mesh(g,mat);mesh.name=id+'-head-surface';mesh.castShadow=true;root.add(mesh);merged.push(mesh);
 }
 root.userData.meshes=merged;return root;
}
export function disposeCastHead(head){const mats=new Set();head.traverse(o=>{if(o.isMesh){o.geometry.dispose();mats.add(o.material);}});for(const mat of mats)mat.dispose();head.removeFromParent();}
