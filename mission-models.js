// Original, lightweight mission objects; no external asset or texture dependency.
// Every collectible uses the same geometry in the office, hand and salary pile.
export function makeMissionModel(T,kind){
 if(kind==='rabbit')return makeWhiteRabbit(T);
 const g=new T.Group();
 const mat=(color,roughness=.86)=>new T.MeshStandardMaterial({color,roughness});
 const mesh=(geo,m,p,rot)=>{const a=new T.Mesh(geo,m);a.position.set(...p);if(rot)a.rotation.set(...rot);a.castShadow=a.receiveShadow=true;g.add(a);return a;};
 const oval=(p,scale,m,rot)=>{const a=mesh(new T.SphereGeometry(1,16,10),m,p,rot);a.scale.set(...scale);return a;};
 const tube=(a,b,r,m)=>{const p=new T.Vector3(...a),d=new T.Vector3(...b).sub(p);const q=mesh(new T.CylinderGeometry(r*.83,r,d.length(),9),m,p.addScaledVector(d,.5).toArray());q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return q;};
 if(kind==='pillow'){
  const fabric=mat(0xc8b4dd,.98),thread=mat(0x9f87bc,.96),geom=new T.SphereGeometry(1,36,22),v=geom.attributes.position;
  const pow=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e);
  for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),z=v.getZ(i);v.setXYZ(i,.29*pow(x,.52),.083+.083*y*(.92+.08*Math.cos(x*7)),.185*pow(z,.52));}
  geom.computeVertexNormals();mesh(geom,fabric,[0,0,0]);
  const pts=Array.from({length:48},(_,i)=>{const a=i/48*Math.PI*2;return new T.Vector3(.288*pow(Math.cos(a),.52),.083,.183*pow(Math.sin(a),.52));});
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),64,.004,5,true),thread,[0,0,0]);
 }else if(kind==='flowerplant'){
  const ceramic=mat(0xc4b49e),rim=mat(0xd0c1ac),soil=mat(0x4d4034),stem=mat(0x47663c),colors=[mat(0x365d3a),mat(0x4b7641),mat(0x668b4c)];
  mesh(new T.CylinderGeometry(.30,.245,.49,20),ceramic,[0,.245,0]);
  mesh(new T.CylinderGeometry(.314,.314,.055,20),rim,[0,.47,0]);
  mesh(new T.CylinderGeometry(.278,.278,.016,20),soil,[0,.499,0]);
  for(let i=0;i<11;i++){const angle=i*2.399,rad=.17+(i%4)*.045,h=.93+(i%5)*.11;
   const tip=[Math.cos(angle)*rad,h,Math.sin(angle)*rad];tube([0,.50,0],tip,.010,stem);
   for(let j=1;j<=4;j++){const f=j/5,base=[tip[0]*f,.50+(tip[1]-.50)*f,tip[2]*f],a=angle+(j%2?1:-1)*.92,len=.17+(j%3)*.035;
    const end=[base[0]+Math.cos(a)*len,base[1]+.065,base[2]+Math.sin(a)*len];
    const center=base.map((v,k)=>(v+end[k])/2),leaf=oval(center,[.058,.014,len*.57],colors[(i+j)%3]);leaf.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...end).sub(new T.Vector3(...base)).normalize());
   }
  }
  // Exactly one small lilac blossom, on a separate stem among the leaves.
  const bloom=[.055,1.42,.09],petal=mat(0xb68cdd,.9),middle=mat(0xf0cd88);
  tube([0,.50,0],bloom,.007,stem);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;oval([bloom[0]+.043*Math.cos(a),bloom[1]+.009*Math.sin(a),bloom[2]+.043*Math.sin(a)],[.034,.014,.026],petal,[0,-a,0]);}
  oval(bloom,[.023,.018,.023],middle);
 }else if(kind==='woodleg'){
  const wood=mat(0x98603b,.75),warm=mat(0xb0784b,.83),grain=mat(0x70472e,.92);
  // A sculpted wooden leg on display: continuous tapered calf, bent knee and
  // a carved foot, intentionally an original stylised interpretation.
  const rings=[
   [0,.084,.085,0,.055],[.08,.067,.067,0,.007],[.23,.081,.075,-.018,0],[.40,.119,.091,-.04,0],[.55,.105,.091,-.022,0],[.66,.100,.105,.035,0],[.76,.126,.115,.045,0],[.92,.109,.102,.017,0],[1.04,.091,.083,0,0]
  ];
  const pts=[],idx=[],N=28;
  for(const [y,rx,rz,cx,cz] of rings)for(let k=0;k<N;k++){const a=k/N*Math.PI*2;pts.push(cx+rx*Math.cos(a),y,cz+rz*Math.sin(a));}
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<N;k++){const a=j*N+k,b=j*N+(k+1)%N;idx.push(a,a+N,b,b,a+N,b+N);}
  idx.push(...Array.from({length:N-2},(_,i)=>[0,i+1,i+2]).flat());const top=(rings.length-1)*N;idx.push(...Array.from({length:N-2},(_,i)=>[top,top+i+2,top+i+1]).flat());
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pts,3));geom.setIndex(idx);geom.computeVertexNormals();mesh(geom,wood,[0,0,0]);
  oval([0,.071,.104],[.092,.071,.185],wood);oval([0,.042,.209],[.087,.038,.085],warm);
  for(let i=0;i<5;i++){const a=-.8+i*.38,points=rings.slice(1,-1).map(([y,rx,rz,cx,cz])=>new T.Vector3(cx+rx*Math.sin(a+Math.sin(y*9+i)*.04),y,cz+(rz+.001)*Math.cos(a+Math.sin(y*9+i)*.04)));
   mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),36,.0018,4,false),grain,[0,0,0]);}
 }
 return g;
}
export function makeGarpezCase(T){
 const g=new T.Group(),frame=new T.MeshStandardMaterial({color:0x5b4538,roughness:.65}),back=new T.MeshStandardMaterial({color:0xe9ded0,roughness:.9});
 const glass=new T.MeshPhysicalMaterial({color:0xd9edf2,transparent:true,opacity:.11,roughness:.12,metalness:.06,depthWrite:false,side:T.DoubleSide});
 const box=(w,h,d,x,y,z,material)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=material!==glass;m.receiveShadow=true;g.add(m);return m;};
 // Backing fixes the case to the wall; its shelf actually supports the leg.
 box(.94,1.39,.075,0,.55,-.245,back);
 for(const y of [-.08,1.20])box(1.02,.08,.54,0,y,.033,frame);
 for(const x of [-.48,.48])for(const z of [-.205,.265])box(.055,1.23,.055,x,.56,z,frame);
 for(const x of [-.48,.48])box(.012,1.23,.48,x,.56,.035,glass);
 box(.93,1.23,.012,0,.56,.265,glass);
 box(.32,.08,.20,0,-.041,.03,frame);
 return g;
}

// Rounded anatomical rabbit, not the desk's seated plush. Four distinct paws,
// long articulated ears, little nose, tail and a low, natural crouch.
export function makeWhiteRabbit(T){
 const root=new T.Group(),body=new T.Group();root.add(body);
 const fur=new T.MeshStandardMaterial({color:0xfff8f0,roughness:.96}),inner=new T.MeshStandardMaterial({color:0xe3adb8,roughness:.92}),dark=new T.MeshStandardMaterial({color:0x382a2a,roughness:.52}),noseMat=new T.MeshStandardMaterial({color:0xd599a4,roughness:.78}),white=new T.MeshStandardMaterial({color:0xffffff,roughness:.8});
 const geo=new T.SphereGeometry(1,16,12);
 const el=(parent,p,size,mat=fur,rz=0)=>{const a=new T.Mesh(geo,mat);a.position.set(...p);a.scale.set(...size);a.rotation.z=rz;a.castShadow=true;a.receiveShadow=true;parent.add(a);return a;};
 el(body,[0,.145,-.046],[.125,.132,.193]);
 el(body,[0,.145,.105],[.100,.106,.106]);
 const head=new T.Group();head.position.set(0,.222,.158);body.add(head);
 el(head,[0,0,0],[.103,.103,.105]);el(head,[0,-.035,.081],[.064,.050,.064]);
 for(const s of [-1,1]){
  el(head,[s*.077,.017,.066],[.020,.024,.016],dark);el(head,[s*.081,.024,.077],[.006,.007,.004],white);
  el(head,[s*.042,-.030,.077],[.035,.034,.036]);
 }
 const nose=el(head,[0,-.030,.135],[.021,.013,.012],noseMat);el(head,[0,-.047,.128],[.008,.013,.005],dark);
 const ears=[],feet=[];
 for(const s of [-1,1]){
  const ear=new T.Group();ear.position.set(s*.052,.077,-.02);ear.rotation.z=-s*.12;ear.rotation.x=-.14;head.add(ear);
  el(ear,[0,.105,0],[.035,.116,.031]);el(ear,[0,.111,.023],[.022,.088,.012],inner);ears.push(ear);
  const hind=new T.Group();hind.position.set(s*.079,.062,-.105);body.add(hind);
  el(hind,[0,.050,0],[.066,.093,.095]);el(hind,[0,-.033,.045],[.051,.029,.085]);
  const front=new T.Group();front.position.set(s*.055,.057,.127);body.add(front);
  el(front,[0,-.018,.032],[.033,.038,.058]);feet.push({hind,front,side:s});
 }
 const tail=el(body,[0,.153,-.233],[.065,.070,.062]);
 root.userData.rabbitParts={body,head,ears,feet,nose,tail};return root;
}
export function animateWhiteRabbit(model,p){
 const a=model.userData.rabbitParts;if(!a)return;
 const beat=p.phase*Math.PI*2,air=p.rest?0:Math.sin(Math.PI*p.phase),sniff=Math.sin(p.clock*.023);
 a.body.scale.set(1+.025*air,1-.045*air,1+.07*air);
 a.body.rotation.x=p.rest?.012*Math.sin(p.clock*.006):.10*Math.cos(beat)*air;
 a.head.rotation.x=p.rest?.035*sniff:-.035*air;
 a.nose.scale.y=.013*(1+.11*sniff);
 a.ears.forEach((ear,i)=>{ear.rotation.x=-.14-.23*air+.06*Math.sin(p.clock*.008+i*1.1);ear.rotation.z=(i===0?1:-1)*.12+.05*Math.sin(p.clock*.004+i);});
 for(const f of a.feet){f.hind.rotation.x=.45*air*Math.sin(beat+.6);f.front.rotation.x=-.42*air*Math.sin(beat+.6);}
 a.tail.rotation.x=.12*Math.sin(beat)*air;
}
