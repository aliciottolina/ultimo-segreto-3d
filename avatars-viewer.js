import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {R} from './data.js?v=56';
const s=new T.Scene(),materials=new Map(),geometries=new Map();const roomGroup=new T.Group();
function material(col){if(!materials.has(col))materials.set(col,new T.MeshStandardMaterial({color:col,roughness:.72}));return materials.get(col)}
function geo(w,h,d){let key=[w,h,d].join(',');if(!geometries.has(key))geometries.set(key,new T.BoxGeometry(w,h,d));return geometries.get(key)}
function box(w,h,d,col,x,y,z,p=roomGroup){let m=new T.Mesh(geo(w,h,d),material(col));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m}
const sphere=new T.SphereGeometry(1,28,18);
function ball(x,y,z,rad,col,p=roomGroup,sc=[1,1,1]){let m=new T.Mesh(sphere,material(col));m.position.set(x,y,z);m.scale.set(...sc.map(v=>v*rad));m.castShadow=true;p.add(m);return m}
const shoeSoleGeo=new T.CylinderGeometry(1,1,.028,28);
function makeShoe(parent){
 const shoe=new T.Group();shoe.position.z=.06;parent.add(shoe);
 const sole=new T.Mesh(shoeSoleGeo,material(0xc9c7bf));sole.scale.set(.102,1,.174);sole.position.y=-.052;sole.castShadow=sole.receiveShadow=true;shoe.add(sole);
 const upper=ball(0,.009,0,.12,0xf4f2ee,shoe,[.84,.49,1.42]);upper.receiveShadow=true;
 return shoe;
}
// Seven individually styled, articulated avatars, based on the original character sheets.
// Keep the original joint positions and foot soles so movement, seating and camera stay unchanged.
const divaProfiles={
 alice:{hair:0x281a16,skin:0xe9b18e,shirt:0x27232a,pants:0x252328,shoe:0x222127,style:'straight',length:.60,glasses:0x241d24,body:.91,headY:-.04,eyes:0x594033,hoops:true,tattoo:true},
 sofia:{hair:0x181519,skin:0xcf986f,shirt:0x9b6946,pants:0x333139,shoe:0x29272b,style:'waves',length:.59,bangs:true,pattern:'leopard',body:.94,headY:.015,eyes:0x4c3025,hoops:true,tattoo:true,cargo:true},
 annalisa:{hair:0x9b3b20,skin:0xeebb9b,shirt:0x78253b,pants:0x56749a,shoe:0xe4c6a9,style:'curls',length:.37,glasses:0x27456c,body:1.04,headY:-.085,eyes:0x72513c,hoops:true,cuffs:true},
 michela:{hair:0xd9ae68,skin:0xf0c5a5,shirt:0x9a57a7,pants:0x626237,shoe:0xf1e8e1,style:'waves',length:.57,body:.89,headY:.045,eyes:0x6a8a82,hoops:true,skirt:true,offshoulder:true},
 elisabetta:{hair:0x352021,skin:0xd6a184,shirt:0x78243b,pants:0x51535b,shoe:0xb78b68,style:'straight',length:.54,body:.91,headY:.045,eyes:0x56372b,hoodie:true},
 federica:{hair:0xd7b174,skin:0xeac0a6,shirt:0xd29ab8,pants:0x7492ad,shoe:0xe8c5b6,style:'waves',length:.38,glasses:0x2d2330,pattern:'floral',body:1.08,headY:.045,eyes:0x53624d,hoops:true},
 lou:{hair:0x4c2824,skin:0xe0aa8c,shirt:0x822a3e,pants:0x454954,shoe:0xe5b7b1,style:'waves',length:.41,body:.88,headY:-.04,eyes:0x66503a,hoops:true}
};
const divaPatternCache=new Map();
function divaFabric(p){
 if(!p.pattern)return material(p.shirt);
 if(divaPatternCache.has(p.pattern))return divaPatternCache.get(p.pattern);
 const size=128,data=new Uint8Array(size*size*4),base=new T.Color(p.shirt).convertLinearToSRGB(),leopard=p.pattern==='leopard';
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,offset=(Math.floor(y/15)%2)*7,xx=((x+offset)%14)-7,yy=(y%15)-7;
  const r=Math.hypot(xx*.82,yy*1.1),ang=Math.atan2(yy,xx),spot=leopard?r<4.2+Math.sin(ang*3)*.65:r<2.1+2.25*Math.pow(Math.cos(ang*2.5),2);
  const c=spot?(leopard?(r<2?[.56,.31,.16]:[.16,.09,.07]):[.49,.12,.34]):[base.r,base.g,base.b];
  for(let k=0;k<3;k++)data[i+k]=Math.round(c[k]*255);data[i+3]=255;
 }
 const tex=new T.DataTexture(data,size,size,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 const m=new T.MeshStandardMaterial({map:tex,roughness:.88});divaPatternCache.set(p.pattern,m);return m;
}
// Mesh shapes are cached and batched per bone to keep the mobile draw count low.
const divaShapeCache=new Map();
const divaSpheres=[new T.SphereGeometry(1,10,8),new T.SphereGeometry(1,16,12),new T.SphereGeometry(1,24,16)];
function divaBall(x,y,z,rad,col,parent,sc=[1,1,1]){
 const g=divaSpheres[rad<.055?0:rad<.16?1:2],m=new T.Mesh(g,material(col));m.position.set(x,y,z);m.scale.set(...sc.map(v=>v*rad));m.castShadow=true;parent.add(m);return m;
}
function divaShape(points,depth,col,parent,x=0,y=0,z=0){
 const key=JSON.stringify(points);let shape=divaShapeCache.get(key);
 if(!shape){shape=new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),24);divaShapeCache.set(key,shape)}
 const mesh=new T.Mesh(shape,typeof col==='number'?material(col):col);mesh.position.set(x,y,z);mesh.scale.z=depth;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function divaLine(points,radius,color,parent){
 const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),mesh=new T.Mesh(new T.TubeGeometry(path,8,radius,6,false),material(color));mesh.castShadow=true;parent.add(mesh);return mesh;
}
function divaRing(x,y,z,r,thick,col,parent,sx=1,sy=1,angle=0){
 const key=r+':'+thick;let geo=divaShapeCache.get(key);if(!geo){geo=new T.TorusGeometry(r,thick,6,16);divaShapeCache.set(key,geo)}
 const m=new T.Mesh(geo,material(col));m.position.set(x,y,z);m.scale.set(sx,sy,1);m.rotation.z=angle;parent.add(m);return m;
}
function divaBatch(parent){
 const groups=new Map();for(const o of [...parent.children])if(o.isMesh&&!o.userData.footContact){const k=o.material.uuid;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)}
 for(const meshes of groups.values()){
  if(meshes.length<2)continue;
  const positions=[],normals=[],uvs=[],indices=[];let offset=0;
  for(const o of meshes){o.updateMatrix();const g=o.geometry.clone();g.applyMatrix4(o.matrix);
   const p=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv?.array;
   for(let i=0;i<p.length;i++)positions.push(p[i]);for(let i=0;i<n.length;i++)normals.push(n[i]);if(u)for(let i=0;i<u.length;i++)uvs.push(u[i]);else for(let i=0;i<p.length/3;i++)uvs.push(0,0);
   for(let i=0;i<(g.index?.count??g.attributes.position.count);i++)indices.push(offset+(g.index?g.index.getX(i):i));offset+=g.attributes.position.count;g.dispose();parent.remove(o);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,meshes[0].material);mesh.castShadow=meshes.some(o=>o.castShadow);mesh.receiveShadow=meshes.some(o=>o.receiveShadow);parent.add(mesh);
 }
}
function makeDivaActor(id){
 const p=divaProfiles[id],a=new T.Group();s.add(a);const skin=p.skin,shirt=divaFabric(p),pants=p.skirt?skin:p.pants,H=p.headY,face=new T.Group(),body=new T.Group();a.add(face,body);face.position.y=H;body.position.y=H*.65;body.scale.x=p.body;
 // Soft, adult caricature proportions rather than the old spherical head.
 divaBall(0,1.56,0,.225,skin,face,[.80,1.12,.82]);divaBall(0,1.43,.045,.145,skin,face,[.96,.68,.78]);
 divaShape([[0,1.27],[.077,1.27],[.083,1.39],[.071,1.45],[0,1.45]],.88,skin,body);
 for(const side of [-1,1]){
  divaBall(side*.177,1.555,-.003,.048,skin,face,[.54,1.14,.68]);
  divaBall(side*.175,1.552,.016,.027,0xb67c66,face,[.4,1,.55]);
  const x=side*.073;
  divaBall(x,1.605,.163,.047,0xf7e8df,face,[1,.51,.27]);divaBall(x,1.604,.177,.024,p.eyes,face,[.91,1,.35]);divaBall(x,1.603,.184,.012,0x231b1c,face,[.89,1,.4]);divaBall(x-.006,1.611,.188,.005,0xffffff,face);
  divaLine([[x-.046,1.608,.17],[x,1.624,.180],[x+.043,1.609,.167]],.006,0x392722,face);
  divaLine([[x-.043,1.65,.161],[x,1.661,.169],[x+.043,1.652,.158]],.008,p.hair,face);
  if(p.hoops)divaRing(side*.187,1.50,.017,.025,.0045,0xc3a05d,face,.73,1.14,side*.17);
 }
 divaBall(0,1.563,.174,.031,skin,face,[.66,1.28,1.02]);divaBall(0,1.543,.194,.022,skin,face,[1,.63,.58]);
 divaLine([[-.041,1.493,.158],[0,1.487,.171],[.041,1.493,.158]],.007,0x9d5350,face);
 if(p.glasses){
  for(const side of [-1,1]){
   const x=side*.079;
   divaLine([[x-.057,1.636,.191],[x+.052,1.636,.191],[x+.055,1.576,.191],[x-.050,1.576,.191],[x-.057,1.636,.191]],.008,p.glasses,face);
   divaLine([[x+side*.052,1.619,.191],[side*.175,1.617,.10],[side*.18,1.61,.008]],.006,p.glasses,face);
  }divaLine([[-.022,1.614,.197],[0,1.62,.204],[.022,1.614,.197]],.007,p.glasses,face);
 }
 if(id==='alice')divaRing(-.025,1.543,.204,.011,.0027,0xbeb7b2,face,.8,1);
 // Individual hair silhouettes: separate crown, rear hair and shaped locks.
 const shade=new T.Color(p.hair).multiplyScalar(1.17).getHex();
 divaBall(0,1.674,-.042,.223,p.hair,face,[.94,.83,.96]);
 divaBall(0,1.59-p.length*.34,-.108,.22,p.hair,face,[.90,p.length*2.3,.77]);
 if(p.style==='curls'){
  for(let i=0;i<30;i++){const t=i*2.399963,cy=1.35+(i%6)*.075,x=Math.sin(t)*(.17+(i%3)*.018),z=-.06+Math.cos(t)*.12;divaBall(x,cy,z,.096,i%5===0?shade:p.hair,face,[1,1.03,.86])}
  for(let i=0;i<8;i++){const t=i/7*Math.PI;divaBall(Math.cos(t)*.184,1.714+Math.sin(t)*.073,.04,.095,i%3===0?shade:p.hair,face)}
 }else{
  for(const side of [-1,1]){
   for(let j=0;j<4;j++){
    const q=.145+j*.016,y=1.59-p.length*.39-j*.012,o=divaBall(side*q,y,-.040-j*.025,.103,j===0?shade:p.hair,face,[.49,p.length*3.1,.94]);
    o.rotation.z=side*(p.style==='waves'?.10+j*.032:.075);
   }
   if(p.style==='waves')for(let j=0;j<4;j++){const y=1.57-j*(p.length*.22),x=side*(.183+.019*Math.sin(j*1.8)),m=divaBall(x,y,-.025,.067,j%2?shade:p.hair,face,[.77,1.52,1.03]);m.rotation.z=side*(j%2?.34:-.26)}
  }
 }
 if(p.bangs){for(let i=-3;i<=3;i++){let k=divaBall(i*.045,1.704-.002*Math.abs(i),.135,.070,p.hair,face,[.78,1.06,.68]);k.rotation.z=-i*.045;}}
 else{const swept=divaBall(-.067,1.72,.111,.154,p.hair,face,[.98,.38,.77]);swept.rotation.z=-.42;const side=divaBall(.117,1.71,.077,.105,shade,face,[.67,.66,1.0]);side.rotation.z=.47;}
 // Tailored torso, waist and hips. Existing bones are unchanged.
 divaShape([[0,.87],[.145,.87],[.173,.94],[.15,1.05],[.18,1.19],[.194,1.24],[.174,1.30],[.13,1.35],[.078,1.36],[0,1.36]],.73,shirt,body);
 divaShape([[0,.75],[.170,.75],[.196,.80],[.19,.88],[.17,.94],[0,.94]],.78,p.skirt?p.pants:p.pants,body);
 if(p.skirt){
  const skirt=new T.Mesh(new T.CylinderGeometry(.166,.255,.30,36,1,true),material(p.pants));skirt.position.y=.79;skirt.scale.z=.82;skirt.castShadow=true;body.add(skirt);
  for(let i=0;i<14;i++){const t=i*Math.PI/7;divaLine([[Math.cos(t)*.17,.935,Math.sin(t)*.14],[Math.cos(t)*.20,.79,Math.sin(t)*.16],[Math.cos(t)*.253,.645,Math.sin(t)*.202]],.012,0x4b4d2e,body)}
 }
 if(p.hoodie){divaBall(0,1.243,-.13,.14,p.shirt,body,[1.15,.85,.58]);divaLine([[0,1.33,.092],[0,1.12,.147],[0,.93,.12]],.009,0xc1ac9c,body);for(const q of [-1,1])divaLine([[q*.045,1.32,.10],[q*.06,1.17,.15]],.006,0xe0c9bd,body)}
 if(id==='alice'){divaRing(0,1.31,.10,.060,.005,0x9b9693,body,1,.45);divaRing(0,1.23,.151,.018,.004,0xccc6bc,body);divaBall(0,1.114,.146,.069,0x466e9a,body,[1.04,.71,.12]);}
 if(id==='lou'||id==='annalisa'){divaLine([[-.064,1.31,.104],[0,1.27,.146],[.064,1.31,.104]],.005,0xd3ae74,body);divaRing(0,1.25,.148,.014,.004,0xd3ae74,body)}
 const limbs=[];
 for(const side of [-1,1]){
  const arm=new T.Group();arm.position.set(side*.214*p.body,1.286+H*.60,0);a.add(arm);
  const sleeve=divaShape([[0,-.17],[.063,-.17],[.070,-.095],[.074,-.012],[.064,.035],[.040,.055],[0,.065]],.93,shirt,arm);
  if(p.offshoulder)sleeve.position.y=-.065;
  divaBall(0,-.186,0,.061,skin,arm,[.90,1.20,.88]);divaBall(0,-.245,0,.066,skin,arm,[.80,1.75,.82]);divaBall(0,-.39,.012,.066,skin,arm,[.74,1.03,.60]);divaBall(-side*.039,-.37,.029,.026,skin,arm,[.78,1.25,.8]);
  if(p.tattoo){for(let i=0;i<5;i++){const x=Math.sin(i*2.4)*.026;divaBall(x,-.20-i*.026,-.050,.019,0x53504d,arm,[1,.88,.17]);}divaRing(0,-.347,.004,.046,.006,0x29272b,arm,1,.85);}
  const leg=new T.Group();leg.position.set(side*.12,.8,0);a.add(leg);
  divaShape([[0,-.36],[.076,-.36],[.084,-.24],[.107,-.08],[.110,.019],[.081,.056],[0,.056]],.90,pants,leg);
  const shin=new T.Group();shin.position.y=-.36;leg.add(shin);
  divaShape([[0,-.35],[.062,-.35],[.072,-.25],[.088,-.13],[.076,0],[0,0]],.95,pants,shin);divaBall(0,-.006,0,.078,pants,shin,[1,1,.97]);
  if(p.cargo){box(.045,.15,.13,0x45434a,side*.086,-.14,0,leg);box(.055,.032,.14,0x38363c,side*.09,-.065,0,leg);box(.033,.11,.11,0x45434a,side*.07,-.15,0,shin)}
  if(p.cuffs)divaShape([[.063,-.35],[.074,-.35],[.074,-.30],[.064,-.30]],.95,0x9cacc1,shin);
  const foot=new T.Group();foot.position.y=-.35;shin.add(foot);const shoe=makeShoe(foot);
  shoe.children[1].material=material(p.shoe);divaBall(0,.026,-.036,.068,p.skirt?skin:p.pants,shoe,[.88,.8,.82]);
  for(let k=0;k<3;k++)box(.10,.012,.013,p.shoe===0x29272b?0x4b484a:0xf0e9e1,0,.048,.025+k*.027,shoe);
  divaBatch(arm);divaBatch(leg);divaBatch(shin);divaBatch(shoe);
  limbs.push({arm,leg,shin,foot,shoe,side});
 }
 divaBatch(face);divaBatch(body);a.userData={limbs,phase:0,role:id,stride:0};a.position.y=-.021;return a;
}


const $=id=>document.getElementById(id);
const canvas=$('preview'),stage=$('stage'), status=$('status');
let renderer, camera, selected=null, model=null, angle=.13,pitch=.08,distance=4.5,aim=1,dirty=false;
const cache=new Map(),pointers=new Map();
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 camera=new T.PerspectiveCamera(33,1,.05,30);
 s.add(new T.HemisphereLight(0xfff9f0,0x9ca6a4,2.1));
 const key=new T.DirectionalLight(0xffefdc,3.0);key.position.set(-3,6,5);s.add(key);
 const fill=new T.DirectionalLight(0xcfe8ff,1.2);fill.position.set(4,3,1);s.add(fill);
 const back=new T.DirectionalLight(0xffe6d5,1.8);back.position.set(1,5,-4);s.add(back);
 const floor=new T.Mesh(new T.CylinderGeometry(.66,.7,.07,64),new T.MeshStandardMaterial({color:0xbacdc1,roughness:.8,metalness:.05}));floor.position.y=-.062; s.add(floor);
 function render(){
  dirty=false;const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  const cp=Math.cos(pitch);camera.position.set(Math.sin(angle)*distance*cp,aim+Math.sin(pitch)*distance,Math.cos(angle)*distance*cp);camera.lookAt(0,aim,0);renderer.render(s,camera);
 }
 function refresh(){if(!dirty){dirty=true;requestAnimationFrame(render)}}
 function fit(){angle=.13;pitch=.08;distance=4.5;aim=1;refresh()}
 function zoom(factor){distance=T.MathUtils.clamp(distance*factor,1.45,7);refresh()}
 function choose(id){
  const q=R.find(r=>r.id===id);if(!q)return;
  if(model)model.visible=false;if(!cache.has(id)){const a=makeDivaActor(id);a.position.y=-.024;cache.set(id,a)}model=cache.get(id);model.visible=true;selected=id;
  const current=model;
  if(!current.userData.aliceModel){status.hidden=false;status.textContent='Caricamento avatar 3D…';const req=id==='alice'?import('./alice-avatar.js?v=84').then(m=>m.attachAlice(T,current)):import('./crew-avatar.js?v=87').then(m=>m.attachCrew(T,current));req.then(()=>{if(current.userData.aliceModel){current.userData.aliceModel.update(false,.016,'',0,.59,()=>0);if(model===current){status.hidden=true;refresh();}}}).catch(e=>{if(model===current){status.hidden=false;status.textContent='Avatar non caricato. Riprova selezionandolo di nuovo.'}console.error(e)})}else status.hidden=true;
  $('name').textContent=q.name;$('tag').textContent=q.tag;
  for(const button of $('choices').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.id===id));
  fit();
 }
 for(const q of R){const b=document.createElement('button');b.dataset.id=q.id;b.setAttribute('aria-pressed','false');const img=document.createElement('img');img.src='./avatars/'+q.id+'.webp';img.alt='';const span=document.createElement('span');span.textContent=q.name;b.append(img,span);b.onclick=()=>choose(q.id);$('choices').append(b)}
 const params=new URLSearchParams(location.search);choose(R.some(q=>q.id===params.get('id'))?params.get('id'):'alice');
 const pinchDistance=()=>{const p=[...pointers.values()];return p.length===2?Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y):0};
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.classList.add('dragging')});
 canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),before=pinchDistance();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const after=pinchDistance();if(before>0&&after>0)zoom(before/after)}else{angle-=(e.clientX-old.x)*.012;pitch=T.MathUtils.clamp(pitch+(e.clientY-old.y)*.009,-.60,.85);refresh()}});
 function end(e){pointers.delete(e.pointerId);if(!pointers.size)canvas.classList.remove('dragging')}
 canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0015))},{passive:false});
 $('left').onclick=()=>{angle+=Math.PI/4;refresh()};$('right').onclick=()=>{angle-=Math.PI/4;refresh()};$('plus').onclick=()=>zoom(.8);$('minus').onclick=()=>zoom(1.25);$('reset').onclick=fit;$('face').onclick=()=>{distance=1.65;aim=1.52;angle=.13;pitch=.05;refresh()};
 canvas.addEventListener('keydown',e=>{const f={ArrowLeft:()=>{angle+=.20},ArrowRight:()=>{angle-=.20},ArrowUp:()=>{pitch=Math.min(.85,pitch+.10)},ArrowDown:()=>{pitch=Math.max(-.60,pitch-.10)},'+':()=>zoom(.85),'-':()=>zoom(1.18)}[e.key];if(f){e.preventDefault();f();refresh()}});
 new ResizeObserver(refresh).observe(stage);refresh();
 window.addEventListener('pagehide',()=>renderer.dispose());
}catch(e){status.hidden=false;status.textContent='Il visualizzatore 3D non si è avviato. Ricarica la pagina in Chrome o Safari.';console.error(e)}

