import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {DESK_PROPS,DESK_SLOTS} from './desk-props-data.js?v=227';

// Lightweight, original, reusable models; all solid pieces of a prop are
// batched into one vertex-colour mesh. No external files or extra textures.
const meshes=new Map(),labelMaterials=new Map();let sharedMaterial=null;
const bookTitles={agenda:'AGENDA',chaos:'ANTI-CAOS',dossier:'TOP SECRET',stars:'LE STELLE',training:'FORMAZIONE'};
const palette={agenda:0x9d78bd,chaos:0xbf704b,dossier:0x9d3d56,stars:0x42527e,training:0x7d394d};
function modelBuilder(T){
 const pieces=[];
 const add=(geo,p,col,rot=[0,0,0],scale=[1,1,1])=>{
  const m=new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...rot)),new T.Vector3(...scale));geo.applyMatrix4(m);
  const c=new T.Color(col);const n=geo.attributes.position.count,colors=new Float32Array(n*3);
  for(let i=0;i<n;i++)c.toArray(colors,3*i);
  geo.setAttribute('color',new T.BufferAttribute(colors,3));if(geo.index){const o=geo;geo=geo.toNonIndexed();o.dispose();}
  // Uniform attribute sets allow every component to merge into one draw call.
  pieces.push(geo);
 };
 const b=(p,w,h,d,c,rot)=>add(new T.BoxGeometry(w,h,d),p,c,rot);
 const e=(p,rx,ry,rz,c,rot)=>add(new T.SphereGeometry(1,12,8),p,c,rot,[rx,ry,rz]);
 const cy=(p,rt,rb,h,c,rot)=>add(new T.CylinderGeometry(rt,rb,h,16),p,c,rot);
 const tor=(p,r,t,c,rot,arc=Math.PI*2)=>add(new T.TorusGeometry(r,t,6,22,arc),p,c,rot);
 const rod=(a,z,r,c)=>{const a0=new T.Vector3(...a),d=new T.Vector3(...z).sub(a0);const pos=a0.addScaledVector(d,.5);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());add(new T.CylinderGeometry(r,r,d.length(),8),pos.toArray(),c,new T.Euler().setFromQuaternion(q).toArray().slice(0,3));};
 const poly=(points,depth,p,c,rot)=>{const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();const geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,steps:1});add(geo,p,c,rot);};
 const finish=()=>{
  const geometry=mergeGeometries(pieces,false);pieces.forEach(g=>g.dispose());geometry.computeBoundingBox();const center=geometry.boundingBox.getCenter(new T.Vector3());geometry.translate(-center.x,-center.y,-center.z);geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return {geometry,center,height:geometry.boundingBox.max.y-geometry.boundingBox.min.y};
 };
 return {b,e,cy,tor,rod,poly,add,finish};
}
function build(T,kind,variant){
 const {b,e,cy,tor,rod,poly,add,finish}=modelBuilder(T),ivory=0xfff0d7,ink=0x34343c,rose=0xce779b,metal=0xd4b383;
 const ball=(p,r,c)=>e(p,r,r,r,c);
 const button=(p,r,col)=>cy(p,r,r,.009,col);
 const bookColor=palette[kind];
 if(bookColor){
  if(variant==='open'){
   // Real spread, crease, pages and printed diagrams.
   for(const side of [-1,1]){
    const x=side*.09;b([x,.014,0],.176,.025,.225,bookColor,[0,0,side*.035]);b([x,.031,0],.167,.009,.214,ivory,[0,0,side*.035]);
    b([x,.038,-.078],.14,.005,.021,bookColor);
    for(let i=0;i<6;i++)b([x-(i%3===2?.016:0),.039,-.041+i*.022],i%3===2?.104:.138,.003,.006,0xb7aa9c);
    if(kind==='stars'){for(const [dx,dz] of [[-.055,-.032],[.034,.015],[.01,.055]])b([x+dx,.041,dz],.013,.003,.013,0xbda270,[0,Math.PI/4,0]);}
   }b([0,.021,0],.010,.026,.228,bookColor);
  }else{
   b([0,.022,0],.252,.044,.188,bookColor);b([.008,.026,.003],.232,.026,.177,ivory);b([0,.053,0],.268,.012,.199,bookColor);b([-.132,.030,0],.012,.052,.199,bookColor);
   b([.004,.061,-.045],.187,.003,.035,0xf4ddc9);for(let i=0;i<3;i++)b([.005,.061,.008+i*.017],.125-i*.022,.003,.006,0xe3c4b8);
   if(kind==='stars'){for(const [dx,dz] of [[-.065,.040],[.06,-.012],[.035,.057]])b([dx,.065,dz],.018,.004,.018,0xf0cb77,[0,Math.PI/4,0]);}
   if(kind==='agenda')for(let i=0;i<5;i++)tor([-.122+i*.0,.052,-.073+i*.035],.015,.004,0xc7b6dc,[0,Math.PI/2,0]);
   if(kind==='dossier')b([0,.064,.053],.10,.004,.019,0xe2a55a);
  }
 }else if(kind==='cat'||kind==='bunny'){
  const fur=kind==='cat'?0xd6c6b8:0xffe6dc,cream=0xfff5e9,blush=0xe5a7b3;
  e([0,.095,0],.103,.095,.081,fur);e([0,.207,.026],.093,.079,.075,fur);
  e([0,.087,.067],.066,.071,.023,cream);
  for(const s of [-1,1]){
   e([s*.079,.044,.064],.047,.042,.049,fur);e([s*.092,.119,.039],.036,.068,.035,fur,[.20,0,s*.27]);
   if(kind==='cat'){poly([[-.041,0],[.041,0],[0,.089]],.033,[s*.059,.255,.016],fur);poly([[-.024,0],[.024,0],[0,.055]],.003,[s*.059,.265,.050],blush);}
   else{e([s*.042,.322,.016],.030,.094,.026,fur,[0,0,-s*.13]);e([s*.044,.327,.039],.015,.069,.009,blush,[0,0,-s*.13]);}
   e([s*.035,.213,.093],.012,.015,.008,ink);ball([s*.030,.219,.100],.004,0xffffff);e([s*.053,.185,.092],.018,.009,.004,blush);
  }
  e([0,.185,.101],.014,.009,.008,0xa26d78);e([0,.17,.095],.024,.012,.009,cream);
  if(kind==='cat'){rod([-.078,.07,-.04],[-.145,.09,-.07],.026,fur);rod([-.145,.09,-.07],[-.145,.167,-.074],.026,fur);ball([-.145,.167,-.074],.026,fur);}
  else ball([0,.075,-.081],.041,cream);
 }else if(kind==='puzzle'){
  const colors=[0xb994d1,0x89bdb0,0xeba9c0,0xf0ca87,0x7797be];
  b([0,.011,0],.32,.022,.22,0xc59b72);b([0,.023,0],.302,.008,.204,0xeeeadb);
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){if(i===2&&j===3)continue;
   const xx=(j-1.5)*.069,zz=(i-1)*.059,c=colors[(i*4+j)%colors.length];b([xx,.031,zz],.064,.010,.054,c);e([xx+.029,.033,zz],.015,.006,.014,c);e([xx,.033,zz+.024],.015,.006,.014,c);
  }
 }else if(kind==='piece'){
  b([0,.007,0],.062,.014,.052,0xf0ca87);e([.029,.007,0],.015,.007,.015,0xf0ca87);e([0,.007,.024],.015,.007,.014,0xf0ca87);
 }else if(kind==='mug'){
  cy([0,.092,0],.081,.067,.166,0xb86546);cy([0,.179,0],.071,.071,.005,0x5c3626);tor([0,.179,0],.076,.007,0xf1c5a5,[Math.PI/2,0,0]);tor([.087,.10,0],.045,.013,0xb86546,[0,0,0]);b([0,.084,.074],.075,.050,.003,0xe8c5a2);for(let i=0;i<3;i++)b([0,.077+i*.014,.077],.048-i*.007,.005,.003,0x6d4636);
 }else if(kind==='bonsai'){
  // Small ceramic planter, branching trunk and clustered canopy.
  const ceramic=0x8e7263,soil=0x4b392e,bark=0x76513a;
  b([0,.034,0],.25,.068,.18,ceramic);b([0,.071,0],.266,.019,.193,0xb9a18b);b([0,.080,0],.23,.005,.158,soil);
  for(const s of [-1,1])b([s*.086,.008,0],.046,.016,.12,0x6d554b);
  rod([0,.081,0],[-.016,.185,.012],.025,bark);rod([-.016,.185,.012],[.035,.285,.008],.018,bark);
  rod([-.012,.15,.008],[-.098,.213,-.014],.014,bark);rod([.004,.225,.01],[.101,.258,-.022],.012,bark);
  rod([.035,.28,.008],[-.025,.336,-.01],.010,bark);
  for(const [x,y,z,rx,ry,rz] of [[-.105,.227,-.02,.083,.045,.066],[.091,.267,-.02,.080,.045,.065],[-.025,.344,-.015,.071,.048,.061],[.012,.300,.043,.065,.037,.057],[-.06,.223,.045,.057,.032,.046]]){
   e([x,y,z],rx,ry,rz,0x42733e);e([x-rx*.22,y+ry*.40,z+rz*.12],rx*.70,ry*.68,rz*.72,0x749d50);
  }
 }else if(kind==='wateringcan'){
  const c=0x69a6a0;
  e([0,.065,0],.061,.059,.046,c);cy([0,.126,0],.030,.030,.009,0x345d5a);
  tor([-.060,.071,0],.040,.008,c,[0,0,0]);
  rod([.04,.058,0],[.102,.095,0],.014,c);rod([.102,.095,0],[.145,.128,0],.011,c);
  e([.148,.130,0],.020,.015,.020,0x508781);
 }else if(kind==='sanitizer'){
  const pale=0xc6e8ed,blue=0x62bbbe;
  b([0,.071,0],.087,.142,.069,pale);e([0,.135,0],.043,.028,.034,pale);
  b([0,.055,.036],.073,.076,.003,0xf4f8f2);b([0,.052,.039],.041,.012,.002,blue);b([0,.052,.040],.012,.040,.002,blue);
  cy([0,.165,0],.021,.028,.024,0xf4f6f7);cy([0,.185,0],.009,.009,.023,0xd4e1e3);
  b([.011,.201,0],.067,.014,.025,0xf0f6f6);b([.040,.193,0],.013,.018,.022,0xd8e3e3);
 }else if(kind==='webcam'){
  const charcoal=0x333942;
  b([0,.014,0],.137,.028,.078,charcoal);b([0,.055,0],.037,.067,.039,0x525b65);
  e([0,.107,0],.096,.056,.044,charcoal);b([0,.106,.037],.153,.070,.009,0x20262d);
  cy([0,.107,.045],.033,.033,.014,0x505c73,[Math.PI/2,0,0]);cy([0,.107,.055],.022,.022,.010,0x182a3d,[Math.PI/2,0,0]);e([-.008,.118,.062],.008,.007,.003,0x88afcf);
  e([.058,.123,.044],.007,.007,.003,0x68c994);
 }else if(kind==='family'){
  const wood=0xb88a71,cream=0xfff0e2;
  b([0,.12,0],.204,.24,.028,wood);b([0,.12,.016],.174,.208,.006,cream);
  b([0,.061,.021],.162,.017,.002,0xe9c5ac);
  // A decorative family silhouette; no invented likenesses.
  for(const [x,y,r,c] of [[-.047,.146,.020,0xab7b83],[.047,.146,.020,0x9a8baf],[0,.117,.016,0xe0a47c]]){
   e([x,y,.022],r,r,.003,c);e([x,y-r*1.65,.022],r*1.25,r*1.40,.003,c);
  }
  if(variant!=='held')rod([0,.112,-.018],[0,.008,-.075],.009,wood);
 }else if(kind==='polish'){
  // Rounded-square lacquer bottle with glass-coloured base, label and cap.
  const pink=0xd34b8a,cap=0x29272e;
  if(variant==='brush'){
   cy([0,.126,0],.022,.025,.070,cap);
   cy([0,.061,0],.0035,.004,.064,0x35323a);
   e([0,.018,0],.008,.016,.005,pink);
  }else{
   b([0,.010,0],.082,.020,.069,0xe7bdcf);
   b([0,.056,0],.082,.082,.069,pink);
   for(const side of [-1,1])e([side*.032,.056,0],.011,.041,.035,pink);
   b([0,.062,.036],.055,.041,.003,0xf6e6e9);
   b([0,.067,.039],.036,.005,.002,0xb85d85);
   b([0,.053,.039],.022,.004,.002,0xb85d85);
   b([-.030,.060,.036],.006,.055,.002,0xf1a9c8);
   cy([0,.098,0],.021,.028,.018,pink);
   cy([0,.108,0],.018,.018,.008,0xe8a6c5);
   if(variant==='open')cy([0,.113,0],.011,.011,.003,0x932b58);
   else{cy([0,.138,0],.022,.025,.062,cap);cy([0,.171,0],.022,.022,.005,0x44404a);}
  }
 }else if(kind==='crystal'){
  cy([0,.021,0],.095,.115,.042,0x8e643c);cy([0,.057,0],.073,.089,.030,metal);ball([0,.153,0],.103,0xa890d9);e([-.039,.198,.066],.037,.028,.012,0xded0f9);e([.040,.117,.077],.022,.031,.009,0x6657b2);
 }else if(kind==='mask'){
  // Gold/ivory theatrical half-mask with open eyes and a sculpted nose.
  const shape=new T.Shape();[[-.145,.035],[-.119,.087],[-.066,.084],[-.022,.047],[0,.059],[.022,.047],[.066,.084],[.119,.087],[.145,.035],[.107,-.048],[.047,-.057],[0,-.018],[-.047,-.057],[-.107,-.048]].forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  for(const s of [-1,1]){const hole=new T.Path();hole.absellipse(s*.077,.032,.035,.017,0,Math.PI*2,true,s*.22);shape.holes.push(hole);}
  add(new T.ExtrudeGeometry(shape,{depth:.021,bevelEnabled:false,curveSegments:9}),[0,.106,0],0xe9c688);
  for(const s of [-1,1]){e([s*.077,.163,.028],.039,.006,.003,0xf4ecdc,[0,0,s*.20]);
   e([s*.108,.091,.026],.018,.015,.006,0xc15e76);
  }e([0,.114,.032],.025,.046,.026,0xf4d9a8);rod([.13,.076,0],[.15,.011,-.01],.008,0x704354);
 }else if(kind==='headset'){
  tor([0,.125,0],.116,.016,0xe5a4c9,[0,0,0],Math.PI);
  tor([0,.125,0],.108,.008,0x866681,[0,0,0],Math.PI);
  for(const s of [-1,1]){b([s*.114,.096,0],.030,.075,.028,0xd6a2c6);e([s*.123,.065,0],.047,.064,.048,0xc96d9f);e([s*.093,.065,0],.023,.052,.039,0x75536d);}
 }else if(kind==='candy'){
  // A pastel candy jar with recognisable individually wrapped sweets.
  cy([0,.092,0],.087,.081,.176,0xdac0e5);cy([0,.188,0],.097,.097,.022,0xd58fb4);ball([0,.214,0],.023,0xe4b3cc);
  b([0,.093,.083],.132,.073,.005,0xffeee2);for(const [i,c] of [0xe1a449,0x9f86c6,0xc96f97].entries()){e([(i-1)*.039,.096,.088],.015,.016,.006,c);}
 }else if(kind==='sweet'){
  e([0,.02,0],.035,.019,.023,0xe0a1bc);for(const s of [-1,1])poly([[0,0],[s*.028,.016],[s*.028,-.016]],.013,[s*.03,.02,-.006],0xe9bbd4);
 }else if(kind==='mic'){
  cy([0,.094,0],.032,.029,.168,0x45495b);if(variant!=='held')cy([0,.021,0],.067,.073,.021,0x404552);e([0,.204,0],.049,.064,.046,0xb17eac);for(let i=0;i<5;i++)tor([0,.176+i*.013,0],.045-.003*Math.abs(i-2),.003,0xd2bbc8,[Math.PI/2,0,0]);b([0,.107,.032],.026,.018,.006,0xd9acbd);
 }else if(kind==='camera'){
  b([0,.072,0],.249,.137,.095,0x303641);b([-.061,.147,0],.089,.023,.059,0x4a4b55);b([.078,.147,0],.045,.014,.040,0xbca6b7);cy([0,.083,.073],.070,.073,.071,0x202530,[Math.PI/2,0,0]);cy([0,.083,.115],.055,.055,.014,0x7b98b9,[Math.PI/2,0,0]);cy([0,.083,.123],.038,.038,.009,0x343d5e,[Math.PI/2,0,0]);b([-.079,.113,.051],.041,.023,.007,0xe9dfca);
 }else if(kind==='jewels'){
  b([0,.043,0],.255,.086,.176,0xc67c9f);b([0,.089,0],.224,.013,.149,0x925577);
  if(variant==='open'){b([0,.161,-.08],.255,.158,.024,0xe6a8c4,[.15,0,0]);b([0,.161,-.065],.225,.134,.006,0x965778,[.15,0,0]);for(let i=0;i<10;i++){let t=i*Math.PI*2/10;ball([.066*Math.cos(t),.105,.043*Math.sin(t)],.011,i%3===0?0xc477a3:metal);}tor([.079,.106,-.043],.020,.005,metal,[Math.PI/2,0,0]);}
  else {b([0,.102,0],.266,.027,.184,0xe9afc9);b([0,.105,.094],.036,.033,.012,metal);tor([0,.119,0],.029,.005,metal,[Math.PI/2,0,0]);}
 }else if(kind==='bracelet'){
  if(variant!=='held')b([0,.012,0],.149,.024,.149,0xe5aec8);
  const y=variant==='held'?.007:.037;for(let i=0;i<14;i++){const t=i*Math.PI*2/14;ball([Math.cos(t)*.051,y,Math.sin(t)*.051],.011,i%4===0?0xbd7097:metal);}
  ball([0,y,.068],.014,0xd88da9);
 }else if(kind==='mirror'){
  cy([0,.036,0],.064,.067,.025,0xd58ea9);cy([0,.050,0],.054,.054,.007,0xc7d8e5);tor([0,.055,0],.058,.005,metal,[Math.PI/2,0,0]);b([0,.025,.083],.036,.023,.082,0xd58ea9);b([-.020,.055,.010],.008,.002,.046,0xf1f2eb,[0,.45,0]);
 }else if(kind==='binoculars'){
  for(const s of [-1,1]){cy([s*.059,.063,0],.043,.044,.151,0x36434a,[Math.PI/2,0,0]);cy([s*.059,.063,.078],.050,.050,.022,0x30343c,[Math.PI/2,0,0]);cy([s*.059,.063,.092],.035,.035,.007,0x7394af,[Math.PI/2,0,0]);cy([s*.059,.063,-.082],.034,.034,.032,0x42424c,[Math.PI/2,0,0]);}b([0,.063,-.005],.065,.047,.10,0x48515b);cy([0,.092,-.005],.027,.027,.022,0x232e36);
 }else if(kind==='radio'){
  b([0,.081,0],.093,.159,.059,0x37434b);b([0,.118,.033],.066,.029,.007,0xc7bd78);for(let i=0;i<5;i++)b([0,.073-i*.010,.033],.064,.003,.005,0x92979a);cy([.028,.208,0],.007,.010,.103,0x272c32);cy([-.025,.171,0],.013,.013,.016,0x1f292f);b([.051,.105,0],.011,.033,.029,0x96717e);
 }
 return finish();
}
export function personalModel(T,kind,variant='desk'){
 const key=kind+':'+variant;if(!meshes.has(key))meshes.set(key,build(T,kind,variant));
 const data=meshes.get(key);
 sharedMaterial??=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.015,envMapIntensity:.35});
 const group=new T.Group(),mesh=new T.Mesh(data.geometry,sharedMaterial);
 mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.sharedInteractionGeometry=true;group.add(mesh);
 group.userData.modelHeight=data.height;group.userData.kind=kind;
 if(kind==='puzzle'&&variant==='desk'){const piece=personalModel(T,'piece');piece.position.set(.100,.036,.122);piece.userData.loosePiece=true;group.add(piece);}
 if(kind==='family'&&typeof document!=='undefined'){
  if(!labelMaterials.has(kind)){const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;const ctx=canvas.getContext('2d');ctx.fillStyle='#ffefe0';ctx.fillRect(0,0,256,64);ctx.fillStyle='#805b62';ctx.font='bold 44px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('FAMILY',128,34);const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;labelMaterials.set(kind,{material:new T.MeshStandardMaterial({map,roughness:.88}),geo:new T.PlaneGeometry(.145,.035)});}
  const l=labelMaterials.get(kind),label=new T.Mesh(l.geo,l.material);label.position.set(-data.center.x,.061-data.center.y,.024-data.center.z);label.userData.sharedInteractionGeometry=true;group.add(label);
 }
 if(bookTitles[kind]&&variant==='desk'&&typeof document!=='undefined'){
  if(!labelMaterials.has(kind)){const canvas=document.createElement('canvas');canvas.width=256;canvas.height=96;const ctx=canvas.getContext('2d');ctx.fillStyle='#f8e6d3';ctx.fillRect(0,0,256,96);ctx.strokeStyle='#c9a58b';ctx.lineWidth=5;ctx.strokeRect(4,4,248,88);ctx.fillStyle='#4b3546';ctx.font='bold 33px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(bookTitles[kind],128,48,230);const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;labelMaterials.set(kind,{material:new T.MeshStandardMaterial({map,roughness:.88}),geo:new T.PlaneGeometry(.183,.069)});}
  const l=labelMaterials.get(kind),label=new T.Mesh(l.geo,l.material);label.rotation.x=-Math.PI/2;label.position.set(0,.067-data.center.y,-.034-data.center.z);label.userData.sharedInteractionGeometry=true;group.add(label);
 }
 return group;
}
export function makePersonalDesks(T,roles,toX,toZ,group,station){
 const map=group.userData.objectProps,props=[];
 for(const d of DESK_PROPS){
  const [x,z]=roles.find(r=>r.id===d.owner).desk,[dx,dz]=DESK_SLOTS[d.slot];
  const model=personalModel(T,d.kind),base=.91476;
  const scale=d.kind==='bunny'?.84:d.kind==='mic'?.90:1;
  model.scale.setScalar(scale);model.position.set(toX(x+dx),0,toZ(z+dz));
  model.rotation.y=d.kind==='polish'?-.16:d.kind==='bonsai'?.12:d.kind==='cat'||d.kind==='bunny'?-.10:d.kind==='camera'?.12:0;
  // Use the rotated mesh's real bounds, including handles and decorations.
  model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model);
  const left=toX(x)-1.20,right=toX(x)+1.20,back=toZ(z)-.492,front=toZ(z)+.492;
  model.position.x+=Math.max(0,left-bounds.min.x)-Math.max(0,bounds.max.x-right);
  model.position.z+=Math.max(0,back-bounds.min.z)-Math.max(0,bounds.max.z-front);
  model.position.y=base+.001-bounds.min.y;
  const px=x+model.position.x-toX(x),pz=z+model.position.z-toZ(z);
  model.userData.objectId=d.id;model.userData.home=model.position.toArray();group.add(model);map.set(d.id,model);
  const q=station(d.id,d.name,px,z+.82,[px,model.position.y,pz],'gesture',{gesture:d.action,message:d.message,personal:d,precise:true});
  q.hit.radius=.20;q.prop=model;model.userData.target=q;props.push(q);
 }
 return props;
}

