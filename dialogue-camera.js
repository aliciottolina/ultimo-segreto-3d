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

// Roby is a seated colleague or barista. The shot must show HIS face,
// even when the ordinary side-by-side dialogue composition prefers his back.
// The front angle is defined by the direction of his head, not the player.
export function robyDialogueShot(T,{face,heading,playerFace,aspect,fov=48,room,obstacles=[],distance=4.8,previous=null}){
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n)),vert=Math.tan(fov*Math.PI/360);
 const center=face.clone();center.y-=.20;
 const offsets=[0,.12,-.12,.25,-.25,.40,-.40,.56,-.56,.75,-.75,.95,-.95,1.08,-1.08];
 let best=null;
 for(const offset of offsets)for(const pitch of [.12,.22,.33,.06]){
  const yaw=heading+offset,u=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  let limit=Math.min(4.5,Math.max(1.7,distance));
  if(u.x>.0001)limit=Math.min(limit,(room.x-.18-center.x)/u.x);else if(u.x<-.0001)limit=Math.min(limit,(-room.x+.18-center.x)/u.x);
  if(u.z>.0001)limit=Math.min(limit,(room.z-.18-center.z)/u.z);else if(u.z<-.0001)limit=Math.min(limit,(-room.z+.18-center.z)/u.z);
  if(u.y>.0001)limit=Math.min(limit,(room.h-.38-center.y)/u.y);
  if(limit<.62)continue;
  // Offer a tighter camera in the space between Roby and the player when
  // a body or the table would otherwise cover his face.
  for(const d of [...new Set([Math.min(limit,3.10),Math.min(limit,2.25),Math.min(limit,1.65),Math.min(limit,1.15),Math.min(limit,.83)])]){
   if(d<.62)continue;
   const pos=center.clone().addScaledVector(u,d);
   if(obstacles.some(o=>o.containsPoint(pos)))continue;
   const sight=pos.clone().sub(face),len=sight.length();
   if(len<.57)continue;
   const visible=!Number.isFinite(closestCameraObstacle(T,obstacles,face,sight.clone().normalize(),len-.10,.08));
   // Detect a player between the lens and Roby at chest/head height.
   const dx=pos.x-face.x,dz=pos.z-face.z,len2=dx*dx+dz*dz;
   const t=((playerFace.x-face.x)*dx+(playerFace.z-face.z)*dz)/Math.max(.0001,len2);
   const cross=Math.hypot(playerFace.x-face.x-dx*t,playerFace.z-face.z-dz*t);
   const rayHeight=face.y+(pos.y-face.y)*t;
   // At very close distances the camera can be inside the player.
   const playerCover=t>.08&&t<1.10&&cross<.29&&rayHeight<playerFace.y+.20&&rayHeight>playerFace.y-1.10;
   // Maintain a readable medium close-up on a narrow phone as well as a PC.
   const halfHeight=Math.max(.68,.42/Math.max(.30,aspect));
   const depth=center.distanceTo(pos);
   const zoom=clamp(depth*vert/halfHeight,.28,2.05);
   const actualYaw=Math.atan2(pos.x-face.x,pos.z-face.z),front=Math.cos(actualYaw-heading);
   if(front<.42)continue; // never return a rear-facing or full-profile shot
   const score=(visible?100:-100)+(playerCover?-140:0)+front*66+Math.min(d,3.1)*2.1-.6*Math.abs(pitch-.15)+(previous?.yaw!==undefined?Math.cos(yaw-previous.yaw)*.35:0);
   if(!best||score>best.score)best={position:pos,look:center.clone(),zoom,yaw,pitch,score,visible,front,playerCover};
  }
 }
 return best;
}
