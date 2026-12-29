// Original fictional banknotes, room-wide cloth banner and lightweight instanced
// confetti. No physics engine, collisions, network mutations or per-note draw calls.
export const SALARY_CELEBRATION={start:24.48,duration:12.5,pullback:2.1};
const TAU=Math.PI*2;
const randFrom=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
export const SALARY_LINEUP=[
 [-1.23,.12,.08],[0,.12,0],[1.23,.12,-.08],
 [-1.70,2.77,.16],[-.56,2.77,.05],[.58,2.77,-.05],[1.72,2.77,-.16]
];
// Staggered rows nearer the desk keep all seven faces visible with the
// celebration camera physically INSIDE the front wall, including on mobile.
export const SALARY_FESTIVE_LINEUP=[
 [-1.65,.02,.14],[-.55,.02,.04],[.55,.02,-.04],[1.65,.02,-.14],
 [-1.10,1.65,.10],[0,1.65,0],[1.10,1.65,-.10]
];
// Around the glass case: the first place is the actual button-presser;
// the other six leave the handle and pressing arm unobstructed.
export const SALARY_BUTTON_CROWD=[
 [2.79,2.32],[1.45,1.15],[1.70,.15],[2.80,.28],[3.90,.35],[4.02,1.55],[4.04,2.71]
];
export function salaryCrowdCamera(T,aspect,returnToCarla=false){
 const aim=returnToCarla?new T.Vector3(0,1.15,.22):new T.Vector3(2.76,1.08,1.45);
 const distance=returnToCarla
  ?Math.max(6.7,4.7/(2*Math.tan(24*Math.PI/180)*Math.max(.35,aspect))*1.13+2.6)
  :Math.max(4.5,3.8/(2*Math.tan(24*Math.PI/180)*Math.max(.35,aspect))*1.08+.85);
 return {aim,position:new T.Vector3(aim.x+distance*(returnToCarla?.15:-.15),aim.y+distance*.38,aim.z+distance),zoom:1};
}

function canvasTexture(T,w,h,paint){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;paint(cv.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function makeBillTexture(T){
 return canvasTexture(T,384,192,(g,w,h)=>{
  g.fillStyle='#cee4ab';g.fillRect(0,0,w,h);
  g.strokeStyle='#467956';g.lineWidth=7;g.strokeRect(8,8,w-16,h-16);
  g.strokeStyle='#88ae79';g.lineWidth=2;g.strokeRect(20,20,w-40,h-40);
  for(let i=0;i<20;i++){g.beginPath();g.ellipse(w/2,h/2,112-i*3.1,73-i*2.7,i*.19,0,TAU);g.stroke();}
  g.fillStyle='#e3edc8';g.fillRect(113,44,158,104);g.strokeStyle='#618b62';g.strokeRect(113,44,158,104);
  g.fillStyle='#315b3b';g.textAlign='center';g.textBaseline='middle';g.font='900 48px Arial';g.fillText('100',192,82);g.font='bold 22px Arial';g.fillText('DIVA',192,125);
  g.font='900 32px Arial';g.fillText('100',52,42);g.fillText('100',332,150);
  g.font='bold 12px Arial';g.fillText('DIVA CREW',192,29);g.fillText('BONUS STIPENDI',192,163);
 });
}
function makeBannerTexture(T){
 return canvasTexture(T,2048,320,(g,w,h)=>{
  g.fillStyle='#fff5d5';g.fillRect(0,0,w,h);
  g.fillStyle='#2d6557';g.fillRect(0,0,w,18);g.fillRect(0,h-18,w,18);
  g.strokeStyle='#c99738';g.lineWidth=5;g.strokeRect(24,25,w-48,h-50);
  // Large two-line text remains legible even in a portrait mobile overview.
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#214d45';
  g.font='900 105px Arial';g.fillText('CONGRATULAZIONI,',w/2,100,w-200);
  g.font='900 119px Arial';g.fillText('ORA SIETE RICCHE!',w/2,222,w-200);
  g.fillStyle='#c99738';for(const x of [70,w-70])for(const y of [65,h-65]){
   g.beginPath();g.moveTo(x,y-20);g.lineTo(x+7,y-7);g.lineTo(x+20,y);g.lineTo(x+7,y+7);g.lineTo(x,y+20);g.lineTo(x-7,y+7);g.lineTo(x-20,y);g.lineTo(x-7,y-7);g.closePath();g.fill();
  }
 });
}
export function createSalaryCelebration(T,room,{width=11,depth=9.5,height=5.7,obstacles=[],rugs=[],mobile=false}={}){
 const group=new T.Group();group.name='Salary celebration';group.userData.interactionOutline=true;room.add(group);
 const rnd=randFrom(20261231),dummy=new T.Object3D(),resources=[];
 const billTex=makeBillTexture(T),bannerTex=makeBannerTexture(T);resources.push(billTex,bannerTex);
 const ground=(x,z)=>Math.max(.018,...rugs.filter(q=>Math.abs(x-q.x)<q.w/2&&Math.abs(z-q.z)<q.d/2).map(q=>q.y+.012));
 function sample(){
  let x=0,z=0;
  for(let j=0;j<90;j++){x=(rnd()-.5)*(width-.70);z=(rnd()-.5)*(depth-.70);if(!obstacles.some(o=>Math.abs(x-o.x)<o.w/2+.11&&Math.abs(z-o.z)<o.d/2+.11))break;}
  return [x,z];
 }
 function layer(count,bills){
  const geom=new T.PlaneGeometry(bills?.30:.069,bills?.155:.115);
  const mat=new T.MeshBasicMaterial({map:bills?billTex:null,side:T.DoubleSide,toneMapped:false});
  const mesh=new T.InstancedMesh(geom,mat,count);mesh.name=bills?'Banknotes':'Confetti';mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.castShadow=false;mesh.receiveShadow=false;group.add(mesh);resources.push(geom,mat);
  const colors=bills?[0xffffff,0xf1ffdc,0xd2f3d9,0xffefbf]:[0xf5c54e,0xfa6e99,0x68c8cf,0xae87ec,0xf38650,0x66cc8f,0xfff0a3];
  const particles=Array.from({length:count},(_,i)=>{
   const [x,z]=sample(),size=.76+rnd()*.54,delay=.65+rnd()*6.05,fall=(bills?3.5:2.7)+rnd()*2.0;
   mesh.setColorAt(i,new T.Color(colors[i%colors.length]));
   return {x,z,size,delay,fall,ground:ground(x,z)+rnd()*.013,startY:height-.43+rnd()*.28,driftX:(rnd()-.5)*1.8,driftZ:(rnd()-.5)*1.6,phase:rnd()*TAU,spin:(rnd()-.5)*8,flat:rnd()*TAU};
  });
  return {mesh,particles,bills};
 }
 const bills=layer(mobile?230:380,true),confetti=layer(mobile?440:780,false);
 const banner=new T.Group();banner.position.set(0,3.98,-depth/2+.43);group.add(banner);
 const clothGeo=new T.PlaneGeometry(width-.18,1.58),clothMat=new T.MeshBasicMaterial({map:bannerTex,side:T.DoubleSide,toneMapped:false});resources.push(clothGeo,clothMat);
 const cloth=new T.Mesh(clothGeo,clothMat);cloth.position.y=-.79;banner.add(cloth);
 const rodGeo=new T.CylinderGeometry(.026,.026,width-.05,12),rodMat=new T.MeshStandardMaterial({color:0xb9974c,metalness:.28,roughness:.48});resources.push(rodGeo,rodMat);
 const rod=new T.Mesh(rodGeo,rodMat);rod.rotation.z=Math.PI/2;banner.add(rod);
 let settled=false;
 function update(t){
  if(settled&&t>=SALARY_CELEBRATION.duration)return;
  banner.visible=t>.48;cloth.scale.y=Math.max(.001,smooth((t-.48)/1.20));cloth.position.y=-.79*cloth.scale.y;
  for(const layer of [bills,confetti]){
   const {mesh,particles,bills:isBill}=layer;
   for(let i=0;i<particles.length;i++){
    const p=particles[i],elapsed=t-p.delay,life=clamp(elapsed/p.fall,0,1);
    if(elapsed<0){dummy.scale.setScalar(0);dummy.position.set(p.x,p.startY,p.z);}
    else if(life>=1){dummy.scale.setScalar(p.size);dummy.position.set(p.x,p.ground,p.z);dummy.rotation.set(-Math.PI/2,0,p.flat);}
    else{
     const swirl=Math.sin(life*Math.PI),ease=life*life*.30+life*.70;
     dummy.scale.setScalar(p.size);
     dummy.position.set(clamp(p.x+swirl*(p.driftX+.43*Math.sin(p.phase+elapsed*2.6)),-width/2+.18,width/2-.18),p.ground+(p.startY-p.ground)*(1-ease),clamp(p.z+swirl*(p.driftZ+.32*Math.cos(p.phase+elapsed*1.9)),-depth/2+.18,depth/2-.18));
     dummy.rotation.set(p.phase+elapsed*(isBill?3.8:5.7),elapsed*p.spin,p.flat+elapsed*1.5);
    }
    dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   }
   mesh.instanceMatrix.needsUpdate=true;
  }
  settled=t>=SALARY_CELEBRATION.duration;
 }
 update(-1);
 return {group,update,dispose(){group.removeFromParent();for(const o of resources)o.dispose();},counts:{bills:bills.particles.length,confetti:confetti.particles.length}};
}
// An interior wide-angle shot: never move beyond any wall or above the
// ceiling. Adapt the optics, rather than the physical camera distance,
// to fit the full banner and the seven standing Divas on a portrait screen.
export function celebrationCamera(T,aspect,width=11,depth=9.5){
 const position=new T.Vector3(0,2.95,depth/2-.55),aim=new T.Vector3(0,1.5,-.4);
 const probe=new T.PerspectiveCamera(48,Math.max(.35,aspect),.1,125);
 probe.position.copy(position);probe.lookAt(aim);probe.updateMatrixWorld(true);
 let limit=1;
 const fit=(x,y,z)=>{const p=new T.Vector3(x,y,z).project(probe);limit=Math.max(limit,Math.abs(p.x)/.94,Math.abs(p.y)/.89);};
 for(const x of [-(width-.18)/2,(width-.18)/2])for(const y of [2.40,3.98])fit(x,y,-depth/2+.43);
 for(const [x,z] of SALARY_FESTIVE_LINEUP)for(const dx of [-.35,.35])for(const y of [0,2.08])fit(x+dx,y,z);
 return {position,aim,zoom:1/limit};
}
