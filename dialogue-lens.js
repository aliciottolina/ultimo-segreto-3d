// Fixed, long-lens two-person dialogue composition. A camera is selected once
// from real room geometry; the performers, desk and chairs do not move.
// The entrance-side wall may temporarily cut away if a tiny room cannot
// accommodate the same optical distance. No wide-angle fallback.
export function dialogueObstacles(T,root){
 root.updateMatrixWorld(true);const out=[],size=new T.Vector3();
 function visit(o,wall=null,partition=false,roof=false){
  wall=o.userData.wall||wall;partition=partition||!!o.userData.partition;roof=roof||!!o.userData.roof;
  if(roof||o.userData.city||o.userData.npc||o.userData.limbs||o.userData.aliceImported||o.userData.footContact||o.userData.interactionOutline||o.userData.interactionMesh||o.isSprite)return;
  if(!o.visible&&!wall)return;
  if(o.isMesh&&(!o.material?.transparent||partition)){
   const g=o.geometry;if(g&&!g.boundingBox)g.computeBoundingBox();if(g?.boundingBox&&!g.boundingBox.isEmpty()){
    const b=g.boundingBox.clone().applyMatrix4(o.matrixWorld);b.getSize(size);
    if(!(size.x<.11&&size.y<.11&&size.z<.11)&&!(o.userData.office&&!wall&&!partition&&size.x>4&&size.z>3&&size.y>.5)&&size.y>.07){
     b.wallSide=wall;b.partition=partition;out.push(b);
    }
   }
  }
  for(const ch of o.children)visit(ch,wall,partition,roof);
 }
 for(const o of root.children)visit(o);return out;
}
export function dialogueWalls(position,room){
 return [position.x<-room.x+.04?'left':null,position.x>room.x-.04?'right':null,position.z<-room.z+.04?'back':null,position.z>room.z-.04?'front':null].filter(Boolean);
}
export function dialogueLens(T,{faces,origins,aspect,room,obstacles=[],bystanders=[],headWidths=[.29,.29],topNdc=.36,zone='',conferenceOpen=false,previous=null}){
 const ratio=Math.max(.31,aspect),portrait=ratio<.88,edge=portrait?.86:.89,top=T.MathUtils.clamp(topNdc,.13,.69),bottom=portrait?.77:.86;
 const tangent=Math.tan(24*Math.PI/180),center=faces[0].clone().add(faces[1]).multiplyScalar(.5);
 const line=Math.atan2(origins[1].x-origins[0].x,origins[1].z-origins[0].z),separation=Math.hypot(origins[1].x-origins[0].x,origins[1].z-origins[0].z),acrossDesk=separation>1.85;
 const u=new T.Vector3(),forward=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),worldUp=new T.Vector3(0,1,0),point=new T.Vector3(),ray=new T.Ray(),hit=new T.Vector3(),dir=new T.Vector3();
 const frames=faces.map((f,i)=>{
  const o=origins[i],w=headWidths[i],torso=o.clone().lerp(f,.35);
  return [[f,f.y+.29,w,.16],[f,f.y-.12,w,.15],[torso,f.y-.29,Math.max(w,.29),.14],[torso,f.y-.59,Math.max(w*.85,.25),.14]];
 });
 let best=null,clearBest=null;
 function visible(pt,pos,boxes,cuts){
  dir.copy(pos).sub(pt);const d=dir.length();ray.set(pt,dir.multiplyScalar(1/d));
  for(const b of boxes){
   if(cuts.includes(b.wallSide)||b.containsPoint(pt))continue;
   if(ray.intersectBox(b,hit)&&hit.distanceTo(pt)>.065&&hit.distanceTo(pt)<d-.12)return false;
  }return true;
 }
 function measure(pos,look){
  forward.copy(look).sub(pos).normalize();right.crossVectors(forward,worldUp).normalize();up.crossVectors(right,forward).normalize();
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;const heads=[],envelopes=[];
  for(let i=0;i<2;i++){
   const f=faces[i],w=headWidths[i];point.copy(f).sub(pos);let z=point.dot(forward);if(z<2.8)return null;
   heads.push({x:point.dot(right)/(z*tangent*ratio),y:point.dot(up)/(z*tangent),depth:z,r:w/(z*tangent*ratio)});
   const env={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};
   for(const [base,y,width,depth] of frames[i])for(const side of [-1,1]){
    point.set(base.x,y,base.z).addScaledVector(right,side*width).sub(pos);z=point.dot(forward)-depth;
    if(z<2.55)return null;
    const x=point.dot(right)/(z*tangent*ratio),v=point.dot(up)/(z*tangent);
    env.minX=Math.min(env.minX,x);env.maxX=Math.max(env.maxX,x);env.minY=Math.min(env.minY,v);env.maxY=Math.max(env.maxY,v);
   }
   minX=Math.min(minX,env.minX);maxX=Math.max(maxX,env.maxX);minY=Math.min(minY,env.minY);maxY=Math.max(maxY,env.maxY);envelopes.push(env);
  }return {minX,maxX,minY,maxY,heads,envelopes};
 }
 // Prefer a moderate diagonal: sufficiently close for readable expressions
 // without pointing the lens straight down the line between their faces.
 for(const sign of [-1,1])for(const offset of (acrossDesk?[0,.16,-.16,.33,-.33,.49,-.49,.65,-.65,.82,-.82,1.0,-1.0,1.13,-1.13,1.23,-1.23]:[0,.16,-.16,.33,-.33,.49,-.49,.65,-.65,.82,-.82,1.0,-1.0])){
  const yaw=line+sign*Math.PI/2+offset;u.set(Math.sin(yaw),0,Math.cos(yaw));
  let limit=Infinity;
  for(const [k,b] of [['x',room.x],['z',room.z]])if(Math.abs(u[k])>.0001)limit=Math.min(limit,((u[k]>0?b-.30:-b+.30)-center[k])/u[k]);
  const distances=[Math.min(limit,7.8),Math.min(limit,6.1),Math.min(limit,4.6),7.8,9.5,12.0,...(acrossDesk?[14.5]:[])];
  for(const d of [...new Set(distances.map(v=>+v.toFixed(3)))])for(const lift of [.10,.34]){
   if(d<3.65)continue;
   const pos=center.clone().addScaledVector(u,d);pos.y=T.MathUtils.clamp(center.y+lift,1.25,room.h-.6);
   // Never shoot through the glass dividing entrance and meeting room. A
   // legitimate conversation across the open door keeps both visible.
   if(zone==='hall'&&faces.some(f=>f.x*pos.x<0&&(!conferenceOpen||Math.abs(f.z+(pos.z-f.z)*(-f.x)/(pos.x-f.x))>1.0)))continue;
   const cuts=dialogueWalls(pos,room);
   if(obstacles.some(b=>!cuts.includes(b.wallSide)&&b.containsPoint(pos)))continue;
   const look=center.clone();let m;
   for(let iter=0;iter<3;iter++){
    m=measure(pos,look);if(!m)break;
    const zFit=Math.min(12,2*edge/Math.max(.001,m.maxX-m.minX),(top+bottom)/Math.max(.001,m.maxY-m.minY));
    const dx=(m.maxX+m.minX)*.5*tangent*ratio,dy=(m.maxY-top/zFit)*tangent;
    const len=look.distanceTo(pos);
    look.copy(pos).addScaledVector(forward,len).addScaledVector(right,T.MathUtils.clamp(dx,-.15,.15)*len).addScaledVector(up,T.MathUtils.clamp(dy,-.18,.18)*len);
   }
   m=measure(pos,look);if(!m)continue;
   const {minX,maxX,minY,maxY,heads,envelopes}=m;
   const zoom=Math.min(12,edge/Math.max(.001,maxX,-minX),top/Math.max(.001,maxY),bottom/Math.max(.001,-minY))*.975;
   // Hard optical constraints: no stretched near subject, no heads touching.
   const depthRatio=Math.min(...heads.map(h=>h.depth))/Math.max(...heads.map(h=>h.depth));
   const gap=Math.abs(heads[0].x-heads[1].x)*zoom,radii=(heads[0].r+heads[1].r)*zoom;
   if(zoom<1.02||depthRatio<.80||gap<radii*.93)continue;
   const headSize=Math.min(...heads.map(h=>h.r*zoom*ratio)),largest=Math.max(...heads.map(h=>h.r*zoom*ratio));
   const vis=faces.map(f=>visible(f,pos,obstacles,cuts)&&visible(f.clone().add(new T.Vector3(0,.15,0)),pos,obstacles,cuts));
   const peerVis=faces.map(f=>visible(f,pos,bystanders,[]));
   const torsoVis=frames.map(fr=>visible(fr[2][0].clone().setY(fr[2][1]),pos,obstacles,cuts));
   // Estimate familiar 3/4 faces with the standing torso opened modestly
   // toward the lens. Avoid ranking the nearest subject as "better".
   const facing=faces.map((f,i)=>{
    const dest=origins[1-i].clone().sub(origins[i]),cam=pos.clone().sub(f);
    const diff=Math.abs(Math.atan2(Math.sin(Math.atan2(cam.x,cam.z)-Math.atan2(dest.x,dest.z)),Math.cos(Math.atan2(cam.x,cam.z)-Math.atan2(dest.x,dest.z))));
    return Math.cos(Math.max(0,diff-Math.min(1.40,diff*.78)));
   });
   const score=vis.filter(Boolean).length*440+peerVis.filter(Boolean).length*105+torsoVis.filter(Boolean).length*26+depthRatio*(acrossDesk?105:180)
    +headSize*(portrait?(acrossDesk?5100:2750):1500)+Math.min(...facing)*(acrossDesk?65:125)+Math.min(d,10)*3-Math.abs(look.y-pos.y)/d*28
    -cuts.length*(acrossDesk?12:28)+(heads[0].x<heads[1].x?8:0)-Math.abs(top-maxY*zoom)*18
    -Math.max(0,largest-.24)*200+(previous?Math.cos(yaw-previous.yaw)*12:0);
   const candidate={position:pos,look,zoom,yaw,pitch:Math.atan2(pos.y-look.y,d),score,visible:vis.every(Boolean),clear:vis.every(Boolean)&&peerVis.every(Boolean),cuts,depthRatio,gap,headSizes:[headSize,largest],safeTop:top,safeBottom:bottom,safeSide:edge,cinematic:true,close:true,telephoto:true,facing,
    headNdc:heads.map(h=>({x:h.x*zoom,y:h.y*zoom,r:h.r*zoom,depth:h.depth})),
    envelopes:envelopes.map(e=>Object.fromEntries(Object.entries(e).map(([k,v])=>[k,v*zoom])))};
   if(!best||score>best.score)best=candidate;
   if(candidate.clear&&(!clearBest||score>clearBest.score))clearBest=candidate;
  }
 }
 return clearBest??best;
}
