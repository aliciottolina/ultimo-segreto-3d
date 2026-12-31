// Both executive desks share the layout in office-layout.js:
// center (10,7), top 3.70*.88 x 1.46*.94, seated manager (10,5.78).
// Here coordinates are game world coordinates (X=x-10, Z=z-8.55).
export const MANAGER_DESK=Object.freeze({x:0,z:-1.55,halfWidth:1.63,halfDepth:.70});
const front=MANAGER_DESK.z+MANAGER_DESK.halfDepth;
export function isManagerVisitor(p){
 return Math.abs(p.x-MANAGER_DESK.x)<=1.12&&p.z>=front+.27&&p.z<=front+1.50;
}
export function managerVisitorStance(origin,valid,reachable){
 // Keep a player already centered on the visitor side. Never offer a
 // candidate behind the desk or beside the manager's chair.
 if(isManagerVisitor(origin)&&Math.abs(origin.x)<=.85&&origin.z>=front+.40&&origin.z<=front+1.12&&valid(origin.x,origin.z))return {x:origin.x,z:origin.z,score:0};
 const candidates=[];
 for(const dz of [.62,.86,1.08])for(const x of [0,.48,-.48,.78,-.78]){
  const z=front+dz;if(!valid(x,z))continue;
  candidates.push({x,z,score:Math.hypot(x-origin.x,z-origin.z)+Math.abs(x)*.68+(dz-.62)*.35});
 }
 return candidates.sort((a,b)=>a.score-b.score).find(reachable)??null;
}
// A portrait screen cannot fit two opposite, waist-up profiles side by side
// at once without revealing their legs. Use a short widescreen presentation
// only in narrow portrait view; normal gameplay always fills the display.
export function managerViewport(width,height){
 const aspect=width/height;
 if(aspect>=1.15)return {x:0,y:0,width,height,aspect,letterbox:false};
 const h=Math.round(width/1.85);
 return {x:0,y:Math.round((height-h)/2),width,height:h,aspect:width/h,letterbox:true};
}
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),unit=a=>mul(a,1/Math.max(1e-8,Math.hypot(...a)));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function managerSideShot({playerFace,managerFace,playerOrigin,managerOrigin,room,aspect,fov=48,distance=4.5,canSee=()=>true}){
 const faces=[playerFace,managerFace],origins=[playerOrigin,managerOrigin],vert=Math.tan(fov*Math.PI/360);
 const line=Math.atan2(managerOrigin[0]-playerOrigin[0],managerOrigin[2]-playerOrigin[2]);
 const high=Math.max(...faces.map(f=>f[1]))+.20,low=Math.min(...faces.map(f=>f[1]-.59));
 const center=[(playerFace[0]+managerFace[0])/2,(high+low)/2+.035,(playerFace[2]+managerFace[2])/2];
 const candidates=[];
 for(const sign of [-1,1])for(const offset of [0,.12,-.12,.24,-.24])for(const pitch of [.10,.20,.30]){
  const yaw=line+sign*Math.PI/2+offset,u=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
  let d=Math.max(2.2,Math.min(distance,5.8));
  for(const [i,b] of [[0,room.x],[2,room.z]])if(Math.abs(u[i])>.0001)d=Math.min(d,((u[i]>0?b-.33:-b+.33)-center[i])/u[i]);
  d=Math.min(d,(room.h-.38-center[1])/u[1]);if(d<1.6)continue;
  for(const range of [...new Set([d,Math.min(d,3.8),Math.min(d,2.7)])]){
  const position=add(center,mul(u,range)),forward=unit(sub(center,position)),right=unit(cross(forward,[0,1,0])),up=cross(right,forward);
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,bad=false;
  for(let i=0;i<2;i++){
   const face=faces[i],root=origins[i];
   // Entire head, shoulders and chest, irrespective of standing/seated height.
   for(const [base,y,w] of [[face,.20,.20],[face,-.12,.23],[root,face[1]-root[1]-.36,.34],[root,face[1]-root[1]-.60,.30]])for(const side of [-1,1]){
    const p=add(add(base,[0,y,0]),mul(right,w*side)),v=sub(p,position),z=dot(v,forward);
    if(z<.40){bad=true;continue;}
    const x=dot(v,right)/(z*vert*aspect),yNdc=dot(v,up)/(z*vert);
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,yNdc);maxY=Math.max(maxY,yNdc);
   }
  }
  if(bad)continue;
  const zoom=Math.min(2.25,.87/Math.max(.001,-minX),.87/Math.max(.001,maxX),.78/Math.max(.001,maxY),.86/Math.max(.001,-minY));
  if(!Number.isFinite(zoom)||zoom<.2)continue;
  const headSize=zoom/Math.max(...faces.map(f=>dot(sub(f,position),forward)));
  const preferred=dot(sub(playerFace,managerFace),right)<0;
  const quality=headSize*75-Math.abs(offset)*15-Math.abs(pitch-.20)*3+(preferred?1:0);
  candidates.push({position,look:center,zoom,yaw,pitch,offset,quality,frame:{minX:minX*zoom,maxX:maxX*zoom,minY:minY*zoom,maxY:maxY*zoom}});
  }
 }
 candidates.sort((a,b)=>b.quality-a.quality);
 let best=null;
 for(const shot of candidates){
  // Both faces must be visible. The desk naturally masks some of the lower
  // torso; prefer an unobstructed chest, but never hide the desk itself.
  const visible=faces.map(f=>canSee(f,shot.position));
  if(!visible.every(Boolean))continue;
  const chest=faces.map((f,i)=>canSee([origins[i][0],f[1]-.29,origins[i][2]],shot.position));
  const score=shot.quality+chest.filter(Boolean).length*20;
  if(!best||score>best.score)best={...shot,score,visible,chest};
  if(chest.every(Boolean))return {...shot,score,visible,chest};
 }
 return best;
}
