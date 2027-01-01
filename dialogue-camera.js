import {closestCameraObstacle} from './actor-picking.js?v=111';
// A two-person composition: frame head + upper body for BOTH speakers.
// Fit in projected screen space, so narrow mobile screens need not crop the
// player in order to showcase a seated colleague. No skinned-mesh raycasts.
export function dialogueShot(T,{faces,headings,aspect,fov=48,room,obstacles=[],previous=null,distance=4.8,roomLimit=null}){
 const center=faces[0].clone().add(faces[1]).multiplyScalar(.5);
 center.y-=.40;
 const dx=faces[1].x-faces[0].x,dz=faces[1].z-faces[0].z,sep=Math.hypot(dx,dz);
 const side=Math.atan2(dx,dz)+Math.PI/2,vert=Math.tan(fov*Math.PI/360);
 const right=new T.Vector3(),up=new T.Vector3(),forward=new T.Vector3(),delta=new T.Vector3();
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n)),candidates=[];
 // Perpendicular angles show both profiles. Other oblique angles are
 // considered when an office cabinet blocks the perpendicular shot.
 for(const sign of [0,Math.PI])for(const offset of [0,.28,-.28,.55,-.55,.86,-.86,1.10,-1.10])for(const pitch of [.17,.29,.43])candidates.push([side+sign+offset,pitch]);
 if(previous)candidates.unshift([previous.yaw,previous.pitch]);
 let best=null;
 const visibility=(face,pos)=>{
  const dir=pos.clone().sub(face),len=dir.length();
  if(len<.28)return false;
  return !Number.isFinite(closestCameraObstacle(T,obstacles,face,dir.normalize(),len-.14,.10));
 };
 for(const [yaw,pitch] of candidates){
  const u=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  const maxRange=clamp(Math.max(distance,sep*1.65+1.15),2.6,6.6);
  let d=maxRange;
  if(u.x>.0001)d=Math.min(d,(room.x-.20-center.x)/u.x);else if(u.x<-.0001)d=Math.min(d,(-room.x+.20-center.x)/u.x);
  if(u.z>.0001)d=Math.min(d,(room.z-.20-center.z)/u.z);else if(u.z<-.0001)d=Math.min(d,(-room.z+.20-center.z)/u.z);
  if(u.y>.0001)d=Math.min(d,(room.h-.50-center.y)/u.y);
  if(roomLimit)d=roomLimit(center,u,d);
  if(d<.58)continue;
  const blockage=closestCameraObstacle(T,obstacles,center,u,d,.16);
  if(Number.isFinite(blockage))d=Math.min(d,blockage-.18);
  if(d<.60)continue;
  const pos=center.clone().addScaledVector(u,d);
  if(obstacles.some(o=>o.containsPoint(pos)))continue;
  forward.copy(center).sub(pos).normalize();right.crossVectors(forward,new T.Vector3(0,1,0)).normalize();up.crossVectors(right,forward).normalize();
  let horizontal=0,vertical=0,invalid=false;
  const headNdc=[],depths=[];
  // World-space viewing envelope: both entire heads, shoulders, and upper
  // torso get a margin. Include vertical offset for seated/standing mismatch.
  for(const face of faces){
   delta.copy(face).sub(pos);const depth=delta.dot(forward);depths.push(depth);
   if(depth<.42){invalid=true;break;}
   headNdc.push({x:delta.dot(right)/(depth*vert*aspect),y:delta.dot(up)/(depth*vert)});
   for(const y of [-.90,-.43,.22])for(const x of [-.34,.34]){
    delta.copy(face).addScaledVector(right,x).add(new T.Vector3(0,y,0)).sub(pos);
    const depth=delta.dot(forward)-.13;
    if(depth<.25){invalid=true;break;}
    horizontal=Math.max(horizontal,Math.abs(delta.dot(right)/(depth*vert*aspect)));
    vertical=Math.max(vertical,Math.abs(delta.dot(up)/(depth*vert)));
   }
  }
  if(invalid)continue;
  const zoom=clamp(Math.min(1.40,.86/Math.max(.001,horizontal),.66/Math.max(.001,vertical)),.12,1.4);
  const xGap=Math.abs(headNdc[0].x-headNdc[1].x)*zoom;
  const minDepth=Math.min(...depths);
  const largestFace=.23/(minDepth*vert)*zoom;
  const visible=faces.map(face=>visibility(face,pos));
  const both=visible.every(Boolean);
  // Separate faces horizontally; reject a perfect over-the-shoulder view
  // where one character hides the other. Favor readable faces, not a crop.
  const front=faces.reduce((sum,face,i)=>{const dir=pos.clone().sub(face);const angle=Math.atan2(dir.x,dir.z);return sum+Math.cos(angle-headings[i]);},0);
  const continuity=previous?Math.cos(yaw-previous.yaw)*.55:0;
  // Match the requested dialogue orientation: local avatar on the left,
  // colleague on the right, unless room geometry makes that side impossible.
  const preferred=headNdc[0].x<headNdc[1].x;
  let score=(both?100:visible.filter(Boolean).length*21)+Math.min(.95,xGap)*10+Math.min(.18,largestFace)*35+front*.65+continuity+(preferred?34:0);
  score-=Math.max(0,.37-xGap)*24+Math.max(0,.85-minDepth)*30+Math.max(0,.18-zoom)*16;
  if(horizontal*zoom>.89||vertical*zoom>.75)score-=50;
  if(!best||score>best.score)best={position:pos,look:center.clone(),zoom,yaw,pitch,score,headNdc,visible};
 }
 return best;
}

// Frontal two-shot for Roby: both characters, including the standing Diva,
// must fit the actual viewport. A front three-quarter angle is preferred over
// a straight-on close-up which would leave the other person offscreen.
export function robyDialogueShot(T,{face,heading,playerFace,playerHeading=0,playerOrigin=null,robyOrigin=null,aspect,fov=48,room,obstacles=[],distance=4.8,previous=null,topNdc=null,bothFaces=false,turnLimits=[.62,.62],upperBody=false,roomLimit=null}){
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n)),vert=Math.tan(fov*Math.PI/360),ratio=Math.max(.30,aspect);
 const people=[
  {face:playerFace,origin:playerOrigin||playerFace,width:.44,bottom:.07,heading:playerHeading},
  {face,origin:robyOrigin||face,width:.45,bottom:.07,heading}
 ];
 const center=playerFace.clone().add(face).multiplyScalar(.5);
 const highest=Math.max(playerFace.y,face.y)+.24;
 // Leave space for the on-screen line of dialogue ABOVE the heads.
 // Aim intentionally above the body midpoint, not at either speaker alone.
 center.y=upperBody?(highest+Math.min(playerFace.y-.79,face.y-.69))/2+.12:(highest+.07)/2+.24;
 const safeTop=clamp(topNdc??(ratio<.88?.31:.58),.14,.65);
 const safeBottom=ratio<.88?.86:.88,safeSide=ratio<.88?.79:.86;
 const line=Math.atan2(face.x-playerFace.x,face.z-playerFace.z);
 const sep=Math.hypot(face.x-playerFace.x,face.z-playerFace.z);
 const candidates=[];
 for(const sign of [-1,1])for(const offset of [0,.16,-.16,.33,-.33,.52,-.52,.76,-.76,1.0,-1.0])candidates.push(line+sign*Math.PI/2+offset);
 for(const offset of [0,.25,-.25,.48,-.48,.72,-.72,.97,-.97,1.22,-1.22,1.47,-1.47])candidates.push(heading+offset);
 if(previous)candidates.unshift(previous.yaw);
 const unique=[...new Map(candidates.map(y=>[Math.round(Math.atan2(Math.sin(y),Math.cos(y))*100),y])).values()];
 const forward=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),worldUp=new T.Vector3(0,1,0),delta=new T.Vector3();
 let best=null;
 const visibility=(p,pos)=>{const ray=pos.clone().sub(p),len=ray.length();return len>.45&&!Number.isFinite(closestCameraObstacle(T,obstacles,p,ray.normalize(),len-.12,.10));};
 for(const yaw of unique)for(const pitch of [.08,.17,.27,.39]){
  const u=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  let limit=clamp(Math.max(distance,sep*1.65+1.50),3.0,6.6);
  if(u.x>.0001)limit=Math.min(limit,(room.x-.20-center.x)/u.x);else if(u.x<-.0001)limit=Math.min(limit,(-room.x+.20-center.x)/u.x);
  if(u.z>.0001)limit=Math.min(limit,(room.z-.20-center.z)/u.z);else if(u.z<-.0001)limit=Math.min(limit,(-room.z+.20-center.z)/u.z);
  if(u.y>.0001)limit=Math.min(limit,(room.h-.38-center.y)/u.y);
  if(roomLimit)limit=roomLimit(center,u,limit);
  if(limit<1.10)continue;
  for(const d of [...new Set([limit,Math.min(limit,3.8),Math.min(limit,2.7),Math.min(limit,1.7)])]){
   if(d<1.1)continue;
   const pos=center.clone().addScaledVector(u,d);
   if(obstacles.some(o=>o.containsPoint(pos)))continue;
   forward.copy(center).sub(pos).normalize();right.crossVectors(forward,worldUp).normalize();up.crossVectors(right,forward).normalize();
   let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,invalid=false;
   const heads=[],visible=[],envelopes=[];
   for(const p of people){
    delta.copy(p.face).sub(pos);let depth=delta.dot(forward);
    if(depth<.60){invalid=true;break;}
    heads.push({x:delta.dot(right)/(depth*vert*ratio),y:delta.dot(up)/(depth*vert),depth,r:.15/(depth*vert*ratio)});
    const envelope={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};
    // Conservative whole-body framing. The shoulder/hand volume has its
    // own width; the head has a tighter bound but extra overhead clearance.
    const points=upperBody?[[p.face.y+.23,.22,p.face],[p.face.y-.08,.24,p.face],[p.face.y-.33,.34,p.origin],[Math.max(.48,p.face.y-.70),.38,p.origin]]:[[p.face.y+.23,.22,p.face],[p.face.y-.08,.24,p.face],[p.face.y-.33,p.width,p.origin],[p.face.y-.65,p.width+.06,p.origin],[Math.max(.11,p.face.y-1.03),p.width,p.origin],[p.bottom,.29,p.origin]];
    for(const [y,w,base] of points){
     for(const side of [-1,1]){
      delta.set(base.x,y,base.z).addScaledVector(right,side*w).sub(pos);
      depth=delta.dot(forward)-.14;if(depth<.35){invalid=true;break;}
      const x=delta.dot(right)/(depth*vert*ratio),yNdc=delta.dot(up)/(depth*vert);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,yNdc);maxY=Math.max(maxY,yNdc);
      envelope.minX=Math.min(envelope.minX,x);envelope.maxX=Math.max(envelope.maxX,x);envelope.minY=Math.min(envelope.minY,yNdc);envelope.maxY=Math.max(envelope.maxY,yNdc);
     }
    }
    if(invalid)break;
    envelopes.push(envelope);visible.push(visibility(p.face,pos));
   }
   if(invalid||heads.length!==2)continue;
   const zoom=Math.min(upperBody?2.10:1.40,safeSide/Math.max(.001,-minX),safeSide/Math.max(.001,maxX),safeTop/Math.max(.001,maxY),safeBottom/Math.max(.001,-minY));
   if(!Number.isFinite(zoom)||zoom<.12)continue;
   const gap=Math.abs(heads[0].x-heads[1].x)*zoom;
   const radii=(heads[0].r+heads[1].r)*zoom;
   // Reject an over-the-shoulder composition: two heads must stay apart
   // even if the nearer character is standing and the other is seated.
   if(gap<Math.max(.21,radii+.075))continue;
   const front=Math.cos(Math.atan2(pos.x-face.x,pos.z-face.z)-heading);
   const otherFront=Math.cos(Math.atan2(pos.x-playerFace.x,pos.z-playerFace.z)-playerHeading);
   // Back or near-back shots of Roby are never selected. A front quarter
   // angle is the right compromise when the two speakers face one another.
   const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
   const facing=people.map((p,i)=>{const a=Math.atan2(pos.x-p.face.x,pos.z-p.face.z);return Math.cos(Math.max(0,Math.abs(wrap(a-p.heading))-turnLimits[i]));});
   if(!bothFaces&&front<.12)continue;
   const minFace=Math.min(...facing);
   const both=visible.every(Boolean),preferred=heads[0].x<heads[1].x;
   const headSize=Math.min(...heads.map(h=>h.r*zoom*ratio));
   const score=(both?125:visible.filter(Boolean).length*20)+(bothFaces?minFace*115+(facing[0]+facing[1])*18-Math.max(0,.15-minFace)*180:front*35+otherFront*8)+Math.min(1.1,gap)*21+Math.min(upperBody?.22:.13,headSize)*(upperBody?310:180)+Math.min(d,4.7)*(upperBody?.3:1.7)+(preferred?3:0)+(previous?Math.cos(yaw-previous.yaw)*1.8:0)-Math.max(0,.39-gap)*36;
   const scaleBox=b=>Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v*zoom]));
   if(!best||score>best.score)best={position:pos,look:center.clone(),zoom,yaw,pitch,score,visible:both,front,facing,headNdc:heads.map(h=>({x:h.x*zoom,y:h.y*zoom,r:h.r*zoom})),envelopes:envelopes.map(scaleBox),gap,safeTop,safeBottom,safeSide};
  }
 }
 return best;
}

// Shared dialogue camera for every NPC and player: a strict lateral axis,
// with two separately fitted head/shoulder envelopes and clear sight rays.
// Only the view changes; the actors, chairs and desks keep their positions.
export function lateralDialogueShot(T,{faces,origins,aspect,fov=48,room,obstacles=[],bystanders=[],distance=4.8,topNdc=.56,roomLimit=null,previous=null,headWidths=[.30,.30],canSee=null}){
 const ratio=Math.max(.30,aspect),vert=Math.tan(fov*Math.PI/360),clamp=T.MathUtils.clamp;
 const top=clamp(topNdc,.13,.68),bottom=.87,sideMargin=ratio<.88?.83:.88;
 const line=Math.atan2(origins[1].x-origins[0].x,origins[1].z-origins[0].z);
 const center=origins[0].clone().add(origins[1]).multiplyScalar(.5);
 const highest=Math.max(...faces.map(f=>f.y+.31)),lowest=Math.min(...faces.map(f=>f.y-.57));
 // The bubble occupies the upper screen. Offset the target so both crowns
 // are below it, while including shoulders and chest of the lower speaker.
 center.y=(highest+lowest)/2+(highest-lowest)*(.5-top/(top+bottom));
 const maxD=clamp(Math.max(distance,origins[0].distanceTo(origins[1])*1.1+1.4),2.6,6.6);
 const forward=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),worldUp=new T.Vector3(0,1,0),delta=new T.Vector3(),ray=new T.Vector3();
 const clear=(pt,pos,boxes)=>{ray.copy(pos).sub(pt);const d=ray.length();return d>.38&&!Number.isFinite(closestCameraObstacle(T,boxes,pt,ray.multiplyScalar(1/d),d-.10,.09));};
 let best=null;const ranked=[];
 for(const sign of [-1,1])for(const offset of [0,.12,-.12,.24,-.24,.36,-.36])for(const pitch of [.04,.13,.22,.31]){
  const yaw=line+sign*Math.PI/2+offset,u=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  let limit=maxD;
  if(u.x>.0001)limit=Math.min(limit,(room.x-.20-center.x)/u.x);else if(u.x<-.0001)limit=Math.min(limit,(-room.x+.20-center.x)/u.x);
  if(u.z>.0001)limit=Math.min(limit,(room.z-.20-center.z)/u.z);else if(u.z<-.0001)limit=Math.min(limit,(-room.z+.20-center.z)/u.z);
  if(u.y>.0001)limit=Math.min(limit,(room.h-.30-center.y)/u.y);
  if(roomLimit)limit=roomLimit(center,u,limit);
  if(limit<.85)continue;
  for(const d of [...new Set([limit,Math.min(limit,3.8),Math.min(limit,2.7),Math.min(limit,1.8)])]){
   const pos=center.clone().addScaledVector(u,d);if(pos.y<.85||obstacles.some(b=>b.containsPoint(pos)))continue;
   forward.copy(center).sub(pos).normalize();right.crossVectors(forward,worldUp).normalize();up.crossVectors(right,forward).normalize();
   let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,invalid=false;
   const heads=[],envelopes=[];
   for(let i=0;i<2;i++){
    const f=faces[i],o=origins[i],w=headWidths[i];
    delta.copy(f).sub(pos);let z=delta.dot(forward);if(z<.50){invalid=true;break;}
    heads.push({x:delta.dot(right)/(z*vert*ratio),y:delta.dot(up)/(z*vert),depth:z,r:w/(z*vert*ratio)});
    const envelope={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};
    // A conservative head volume (including hair) plus chest; use
    // actor origin for the shoulders and actual rig face for the head.
    for(const [base,y,width] of [[f,f.y+.31,w],[f,f.y-.12,w],[o,f.y-.30,.34],[o,f.y-.57,.35]]){
     for(const side of [-1,1]){
      delta.set(base.x,y,base.z).addScaledVector(right,side*width).sub(pos);z=delta.dot(forward)-.14;if(z<.23){invalid=true;break;}
      const x=delta.dot(right)/(z*vert*ratio),yNdc=delta.dot(up)/(z*vert);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,yNdc);maxY=Math.max(maxY,yNdc);
      envelope.minX=Math.min(envelope.minX,x);envelope.maxX=Math.max(envelope.maxX,x);envelope.minY=Math.min(envelope.minY,yNdc);envelope.maxY=Math.max(envelope.maxY,yNdc);
     }
    }
    if(invalid)break;envelopes.push(envelope);
   }
   if(invalid||heads.length!==2)continue;
   const zoom=Math.min(2.6,sideMargin/Math.max(.001,maxX,-minX),top/Math.max(.001,maxY),bottom/Math.max(.001,-minY));
   if(!Number.isFinite(zoom)||zoom<.10)continue;
   const gap=Math.abs(heads[0].x-heads[1].x)*zoom;
   // For very close faces, require a visible gap at least between eyes.
   if(gap<Math.max(.15,(heads[0].r+heads[1].r)*zoom*.53))continue;
   const visible=canSee?[true,true]:faces.map(f=>[f,f.clone().add(new T.Vector3(0,.14,0))].every(pt=>clear(pt,pos,obstacles)));
   const unblocked=faces.map(f=>clear(f,pos,bystanders));
   const facing=faces.map((f,i)=>{
    const target=origins[1-i].clone().sub(origins[i]),cam=pos.clone().sub(f);
    const diff=Math.atan2(Math.sin(Math.atan2(cam.x,cam.z)-Math.atan2(target.x,target.z)),Math.cos(Math.atan2(cam.x,cam.z)-Math.atan2(target.x,target.z)));
    // A small 18-degree open head pose (not a root/seat turn) is permitted.
    return Math.cos(Math.max(0,Math.abs(diff)-.31));
   });
   const minFace=Math.min(...facing),headSize=Math.min(...heads.map(h=>h.r*zoom*ratio));
   const score=visible.filter(Boolean).length*100+unblocked.filter(Boolean).length*16+minFace*90+Math.min(.3,headSize)*180+Math.min(1.3,gap)*14-Math.abs(offset)*45+(heads[0].x<heads[1].x?2:0)+(previous?Math.cos(yaw-previous.yaw)*3:0);
   const candidate={position:pos,look:center.clone(),zoom,yaw,pitch,score,visible:visible.every(Boolean),facing,gap,headNdc:heads.map(h=>({x:h.x*zoom,y:h.y*zoom,r:h.r*zoom})),envelopes:envelopes.map(e=>Object.fromEntries(Object.entries(e).map(([k,v])=>[k,v*zoom]))),points:faces.map(f=>f.toArray()),safeTop:top,safeBottom:bottom,safeSide:sideMargin};
   if(canSee)ranked.push(candidate);else if(!best||score>best.score)best=candidate;
  }
 }
 if(canSee){
  // Test exact surfaces only on the strongest geometric candidates.
  // Avoid hundreds of expensive mesh raycasts on the mobile main thread.
  ranked.sort((a,b)=>b.score-a.score);
  for(const candidate of ranked.slice(0,32)){
   const vis=faces.map(f=>[f,f.clone().add(new T.Vector3(0,.14,0))].every(pt=>canSee(pt,candidate.position)));
   candidate.visible=vis.every(Boolean);candidate.score-=100*vis.filter(v=>!v).length;
   if(!best||candidate.score>best.score)best=candidate;
   if(candidate.visible)return candidate;
  }
 }
 return best;
}

// A cinematic eye-level two-shot. Match the subjects' eye line instead of
// orbiting above them; fit their crowns, faces and upper torsos independently.
// The scene never moves to accommodate the camera.
export function cinematicDialogueShot(T,{faces,origins,aspect,fov=48,room,obstacles=[],bystanders=[],distance=4.8,topNdc=.56,roomLimit=null,previous=null,headWidths=[.30,.30],canSee=null}){
 const ratio=Math.max(.30,aspect),vert=Math.tan(fov*Math.PI/360),clamp=T.MathUtils.clamp;
 const top=clamp(topNdc,.13,.68),bottom=.89,safeSide=ratio<.88?.94:.90;
 const line=Math.atan2(origins[1].x-origins[0].x,origins[1].z-origins[0].z),sep=Math.hypot(origins[1].x-origins[0].x,origins[1].z-origins[0].z);
 const faceCenter=faces[0].clone().add(faces[1]).multiplyScalar(.5);
 const center=origins[0].clone().add(origins[1]).multiplyScalar(.5).lerp(faceCenter,.38);
 const eye=faceCenter.y,highest=Math.max(...faces.map(f=>f.y+.29)),lowest=Math.min(...faces.map(f=>f.y-.79));
 const targetY=(highest*bottom+lowest*top)/(top+bottom);
 const maxD=clamp(Math.max(distance,sep*1.25+1.25),2.6,6.6);
 const forward=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),worldUp=new T.Vector3(0,1,0),delta=new T.Vector3(),ray=new T.Vector3();
 const clear=(pt,pos,boxes)=>{ray.copy(pos).sub(pt);const d=ray.length();return d>.38&&!Number.isFinite(closestCameraObstacle(T,boxes,pt,ray.multiplyScalar(1/d),d-.10,.075));};
 // Three-quarter poses open the shoulders and head toward this lateral
 // lens; modest offsets offer a natural composition around a desk.
 const angles=[];for(const sign of [-1,1])for(const offset of [0,.13,-.13,.27,-.27,.45,-.45,.62,-.62])angles.push({yaw:line+sign*Math.PI/2+offset,offset});
 let best=null,ranked=[];
 for(const {yaw,offset} of angles){
  const u=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
  let limit=maxD;
  if(u.x>.0001)limit=Math.min(limit,(room.x-.23-center.x)/u.x);else if(u.x<-.0001)limit=Math.min(limit,(-room.x+.23-center.x)/u.x);
  if(u.z>.0001)limit=Math.min(limit,(room.z-.23-center.z)/u.z);else if(u.z<-.0001)limit=Math.min(limit,(-room.z+.23-center.z)/u.z);
  const lensOrigin=new T.Vector3(center.x,clamp(eye-.055,.98,room.h-.38),center.z);
  if(roomLimit)limit=roomLimit(lensOrigin,u,limit);
  if(limit<1.0)continue;
  for(const d of [...new Set([limit,Math.min(limit,4.0),Math.min(limit,3.05),Math.min(limit,2.25),Math.min(limit,1.60)])]){
   const pos=lensOrigin.clone().addScaledVector(u,d);if(obstacles.some(b=>b.containsPoint(pos)))continue;
   for(const aimOffset of [0,-.15,.15,-.38,-.60]){
    // Optical axis stays near eye level; never select the overhead pitch
    // of the old camera. The dialogue bubble determines the vertical margin.
    const look=new T.Vector3(center.x,clamp(targetY+aimOffset,pos.y-.83,pos.y+.29),center.z);
    forward.copy(look).sub(pos).normalize();right.crossVectors(forward,worldUp).normalize();up.crossVectors(right,forward).normalize();
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,invalid=false;const heads=[],envelopes=[];
    for(let i=0;i<2;i++){
     const f=faces[i],o=origins[i],w=headWidths[i];
     delta.copy(f).sub(pos);let z=delta.dot(forward);if(z<.65){invalid=true;break;}
     heads.push({x:delta.dot(right)/(z*vert*ratio),y:delta.dot(up)/(z*vert),depth:z,r:w/(z*vert*ratio)});
     const torso=o.clone().lerp(f,.35),envelope={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};
     for(const [base,y,width] of [[f,f.y+.29,w],[f,f.y-.12,w],[torso,f.y-.31,ratio<.88?.27:.33],[torso,f.y-.79,ratio<.88?.25:.34]]){
      for(const side of [-1,1]){
       delta.set(base.x,y,base.z).addScaledVector(right,side*width).sub(pos);z=delta.dot(forward)-.12;if(z<.32){invalid=true;break;}
       const nx=delta.dot(right)/(z*vert*ratio),ny=delta.dot(up)/(z*vert);
       minX=Math.min(minX,nx);maxX=Math.max(maxX,nx);minY=Math.min(minY,ny);maxY=Math.max(maxY,ny);
       envelope.minX=Math.min(envelope.minX,nx);envelope.maxX=Math.max(envelope.maxX,nx);envelope.minY=Math.min(envelope.minY,ny);envelope.maxY=Math.max(envelope.maxY,ny);
      }
     }
     if(invalid)break;envelopes.push(envelope);
    }
    if(invalid||heads.length!==2)continue;
    const zoom=Math.min(2.85,safeSide/Math.max(.001,maxX,-minX),top/Math.max(.001,maxY),bottom/Math.max(.001,-minY));
    if(!Number.isFinite(zoom)||zoom<.12)continue;
    const gap=Math.abs(heads[0].x-heads[1].x)*zoom;
    if(gap<Math.max(.22,(heads[0].r+heads[1].r)*zoom*.72))continue;
    const visible=canSee?[true,true]:faces.map(f=>[f,f.clone().add(new T.Vector3(0,.14,0))].every(pt=>clear(pt,pos,obstacles)));
    const unblocked=faces.map(f=>clear(f,pos,bystanders));
    const facing=faces.map((f,i)=>{
     const target=faces[1-i].clone().sub(f),cam=pos.clone().sub(f),diff=Math.atan2(Math.sin(Math.atan2(cam.x,cam.z)-Math.atan2(target.x,target.z)),Math.cos(Math.atan2(cam.x,cam.z)-Math.atan2(target.x,target.z)));
     return Math.cos(Math.abs(diff-clamp(diff*.52,-.72,.72)));
    });
    const minFace=Math.min(...facing),headSize=Math.min(...heads.map(h=>h.r*zoom*ratio));const depthRatio=Math.min(...heads.map(h=>h.depth))/Math.max(...heads.map(h=>h.depth));
    // Prioritize both equally legible faces, not a close shot of one and
    // the other's back. The two subjects share the lens on the same side.
    const crown=maxY*zoom*.965,topUse=clamp(crown/top,0,1);
    const score=visible.filter(Boolean).length*130+unblocked.filter(Boolean).length*22+minFace*115+headSize*330+topUse*(ratio<.88?15:6)+Math.min(1.3,gap)*11+depthRatio*12-Math.abs(offset)*16-(Math.abs(look.y-pos.y)/d)*12+(heads[0].x<heads[1].x?2.5:0)+(previous?Math.cos(yaw-previous.yaw)*12:0);
    const candidate={position:pos,look,zoom:zoom*.965,yaw,pitch:Math.atan2(pos.y-look.y,d),score,visible:visible.every(Boolean),facing,gap,headNdc:heads.map(h=>({x:h.x*zoom*.965,y:h.y*zoom*.965,r:h.r*zoom*.965})),envelopes:envelopes.map(e=>Object.fromEntries(Object.entries(e).map(([k,v])=>[k,v*zoom*.965]))),points:faces.map(f=>f.toArray()),safeTop:top,safeBottom:bottom,safeSide,cinematic:true};
    if(canSee)ranked.push(candidate);else if(!best||score>best.score)best=candidate;
   }
  }
 }
 if(canSee){
  ranked.sort((a,b)=>b.score-a.score);
  for(const candidate of ranked.slice(0,32)){
   const vis=faces.map(f=>[f,f.clone().add(new T.Vector3(0,.14,0))].every(pt=>canSee(pt,candidate.position)));
   candidate.visible=vis.every(Boolean);candidate.score-=130*vis.filter(v=>!v).length;
   if(!best||candidate.score>best.score)best=candidate;
   if(candidate.visible)return candidate;
  }
 }
 return best;
}

// Free interaction orbit, independent of the walking camera and animation.
// Keep the original framing baseline while walls retract the physical lens.
export function interactionOrbitShot(T,{target,yaw,pitch,radius,zoom,room,obstacles=[],roomLimit=null}){
 const clamp=T.MathUtils.clamp;
 const direction=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).normalize();
 let distance=radius;
 if(direction.x>.0001)distance=Math.min(distance,(room.x-.24-target.x)/direction.x);else if(direction.x<-.0001)distance=Math.min(distance,(-room.x+.24-target.x)/direction.x);
 if(direction.z>.0001)distance=Math.min(distance,(room.z-.24-target.z)/direction.z);else if(direction.z<-.0001)distance=Math.min(distance,(-room.z+.24-target.z)/direction.z);
 if(direction.y>.0001)distance=Math.min(distance,(room.h-.30-target.y)/direction.y);else if(direction.y<-.0001)distance=Math.min(distance,(.42-target.y)/direction.y);
 if(roomLimit)distance=roomLimit(target,direction,distance);
 distance=Math.max(.31,distance);
 const blocked=closestCameraObstacle(T,obstacles,target,direction,distance,.13);
 if(Number.isFinite(blocked))distance=Math.max(.31,Math.min(distance,blocked-.12));
 const position=target.clone().addScaledVector(direction,distance);
 position.x=clamp(position.x,-room.x+.22,room.x-.22);position.z=clamp(position.z,-room.z+.22,room.z-.22);position.y=clamp(position.y,.42,room.h-.30);
 return {position,look:target.clone(),zoom:clamp(zoom*distance/Math.max(.31,radius),.08,3.2),distance};
}

// Portrait dialogue close-up: use a longer lens from a clear diagonal, fit
// the two actual faces and shoulders in projection, and aim at their screen
// bounds rather than the midpoint of the desk. A single real camera keeps
// the office, both participants, and their positions unchanged.
export function closeDialogueShot(T,{faces,origins,aspect,fov=48,room,obstacles=[],bystanders=[],distance=4.8,topNdc=.56,roomLimit=null,previous=null,headWidths=[.30,.30],canSee=null}){
 const ratio=Math.max(.30,aspect),portrait=ratio<.88,vert=Math.tan(fov*Math.PI/360),clamp=T.MathUtils.clamp;
 const top=clamp(topNdc,.13,.69),bottom=.78,edge=portrait?.94:.92;
 const center=faces[0].clone().add(faces[1]).multiplyScalar(.5),line=Math.atan2(origins[1].x-origins[0].x,origins[1].z-origins[0].z);
 const sep=Math.hypot(origins[1].x-origins[0].x,origins[1].z-origins[0].z),maxRange=clamp(Math.max(distance,sep*1.35+1.35),3.4,7.0);
 const points=faces.map((f,i)=>{
  const o=origins[i],torso=o.clone().lerp(f,.48),w=headWidths[i];
  // The head is a true volume. The lower edge is a chest-level crop,
  // not a waist/feet constraint disguised as a portrait.
  return [[f,f.y+(w>=.34?.34:.29),w],[f,f.y-.12,w],[torso,f.y-.29,Math.max(w,.29)],[torso,f.y-.52,Math.max(w*.83,.25)]];
 });
 const u=new T.Vector3(),forward=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),axis=new T.Vector3(0,1,0),delta=new T.Vector3(),ray=new T.Vector3();
 const clear=(pt,pos,boxes)=>{ray.copy(pos).sub(pt);const d=ray.length();return d>.38&&!Number.isFinite(closestCameraObstacle(T,boxes,pt,ray.multiplyScalar(1/d),d-.10,.075));};
 // Recenter horizontal angular bounds using a real change of camera aim;
 // no off-axis projection or view-offset state can leak into gameplay.
 function measure(pos,look){
  forward.copy(look).sub(pos).normalize();right.crossVectors(forward,axis).normalize();up.crossVectors(right,forward).normalize();
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;const heads=[],envelopes=[];
  for(let i=0;i<2;i++){
   const f=faces[i],w=headWidths[i];delta.copy(f).sub(pos);let z=delta.dot(forward);if(z<.65)return null;
   heads.push({x:delta.dot(right)/(z*vert*ratio),y:delta.dot(up)/(z*vert),depth:z,r:w/(z*vert*ratio)});
   const env={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};
   for(const [base,y,width] of points[i])for(const side of [-1,1]){
    delta.set(base.x,y,base.z).addScaledVector(right,side*width).sub(pos);z=delta.dot(forward)-.07;if(z<.48)return null;
    const nx=delta.dot(right)/(z*vert*ratio),ny=delta.dot(up)/(z*vert);
    env.minX=Math.min(env.minX,nx);env.maxX=Math.max(env.maxX,nx);env.minY=Math.min(env.minY,ny);env.maxY=Math.max(env.maxY,ny);
   }
   minX=Math.min(minX,env.minX);maxX=Math.max(maxX,env.maxX);minY=Math.min(minY,env.minY);maxY=Math.max(maxY,env.maxY);envelopes.push(env);
  }
  return {minX,maxX,minY,maxY,heads,envelopes};
 }
 const ranked=[];
 const angles=portrait?[0,.22,-.22,.42,-.42,.59,-.59,.73,-.73,.86,-.86,1.00,-1.00]:[0,.18,-.18,.36,-.36,.52,-.52,.68,-.68,.82,-.82];
 for(const sign of [-1,1])for(const offset of angles){
  const yaw=line+sign*Math.PI/2+offset;u.set(Math.sin(yaw),0,Math.cos(yaw));
  let limit=maxRange;
  for(const [key,b] of [['x',room.x],['z',room.z]])if(Math.abs(u[key])>.0001)limit=Math.min(limit,((u[key]>0?b-.29:-b+.29)-center[key])/u[key]);
  const lensOrigin=new T.Vector3(center.x,clamp(center.y-.16,1.01,room.h-.38),center.z);
  if(roomLimit)limit=roomLimit(lensOrigin,u,limit);
  if(limit<1.10)continue;
  for(const d of [...new Set([limit,Math.min(limit,4.7),Math.min(limit,3.8),Math.min(limit,3.0),Math.min(limit,2.25),Math.min(limit,1.75)])]){
   if(d<1.1)continue;
   const pos=lensOrigin.clone().addScaledVector(u,d);if(obstacles.some(o=>o.containsPoint(pos)))continue;
   const look=center.clone();let result=null;
   // Fit the near and far heads equally to the visible screen. This removes
   // the old 12% zoom loss and avoids giant foreground desks caused by an
   // unnecessarily wide lens.
   for(let j=0;j<3;j++){
    result=measure(pos,look);if(!result)break;
    const {minX,maxX,minY,maxY}=result;
    const zFit=Math.min(3.2,2*edge/Math.max(.001,maxX-minX),(top+bottom)/Math.max(.001,maxY-minY));
    const dx=(maxX+minX)*.5*vert*ratio;
    // Use all room below the speech bubble, and keep the crowns close to
    // its lower border, even when width (rather than height) is the limit.
    const dy=(maxY-top/Math.max(.001,zFit))*vert;
    const len=look.distanceTo(pos);
    look.copy(pos).addScaledVector(forward,len).addScaledVector(right,clamp(dx,-.38,.38)*len).addScaledVector(up,clamp(dy,-.26,.26)*len);
   }
   result=measure(pos,look);if(!result)continue;
   const {minX,maxX,minY,maxY,heads,envelopes}=result;
   const zoom=Math.min(3.2,edge/Math.max(.001,maxX,-minX),top/Math.max(.001,maxY),bottom/Math.max(.001,-minY))*.985;
   if(!Number.isFinite(zoom)||zoom<.12)continue;
   const gap=Math.abs(heads[0].x-heads[1].x)*zoom,radii=(heads[0].r+heads[1].r)*zoom;
   if(gap<Math.max(.19,radii*.86))continue;
   const facing=faces.map((f,i)=>{
    const target=faces[1-i].clone().sub(f),cam=pos.clone().sub(f),turn=Math.atan2(Math.sin(Math.atan2(cam.x,cam.z)-Math.atan2(target.x,target.z)),Math.cos(Math.atan2(cam.x,cam.z)-Math.atan2(target.x,target.z)));
    return Math.cos(Math.abs(turn-clamp(turn*.67,-1.0,1.0)));
   });
   const minFace=Math.min(...facing),headSizes=heads.map(h=>h.r*zoom*ratio);
   const minSize=Math.min(...headSizes),maxSize=Math.max(...headSizes),balance=minSize/maxSize;
   // A diagonal can use portrait width much better than the old strict
   // lateral frame. Never sacrifice one participant's face for the other.
   if(minFace<.24||balance<.60)continue;
   const visible=canSee?[true,true]:faces.map(f=>[f,f.clone().add(new T.Vector3(0,.14,0))].every(pt=>clear(pt,pos,obstacles)));
   const unblocked=faces.map(f=>clear(f,pos,bystanders));
   const crown=Math.max(...envelopes.map(e=>e.maxY))*zoom;
   const chest=Math.min(...envelopes.map(e=>e.minY))*zoom;
   const score=visible.filter(Boolean).length*300+unblocked.filter(Boolean).length*40+minSize*(portrait?2300:1150)+(minSize+maxSize)*(portrait?330:120)+balance*16+minFace*24
    +Math.min(zoom,1.05)*38-Math.max(0,.50-zoom)*115-Math.max(0,.40-minFace)*60
    -Math.abs(top-crown)*18- Math.abs(look.y-pos.y)/d*8+(heads[0].x<heads[1].x?2.5:0)+(previous?Math.cos(yaw-previous.yaw)*4:0);
   const candidate={position:pos,look,zoom,yaw,pitch:Math.atan2(pos.y-look.y,d),score,visible:visible.every(Boolean),facing,gap,headNdc:heads.map(h=>({x:h.x*zoom,y:h.y*zoom,r:h.r*zoom})),envelopes:envelopes.map(e=>Object.fromEntries(Object.entries(e).map(([k,v])=>[k,v*zoom]))),points:faces.map(f=>f.toArray()),safeTop:top,safeBottom:bottom,safeSide:edge,cinematic:true,close:true,headSizes,balance,chest};
   ranked.push(candidate);
  }
 }
 ranked.sort((a,b)=>b.score-a.score);
 if(canSee){
  for(const candidate of ranked.slice(0,24)){
   if(faces.every(f=>[f,f.clone().add(new T.Vector3(0,.14,0))].every(pt=>canSee(pt,candidate.position))))return candidate;
  }
  return null;
 }
 return ranked.find(p=>p.visible)??ranked[0]??null;
}
