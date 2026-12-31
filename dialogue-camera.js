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
