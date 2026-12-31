// Lightweight two-person shot. All coordinates are world-space; no skinning,
// no triangle raycasts, and no mutations of any avatar or room.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),unit=a=>mul(a,1/Math.max(1e-8,Math.hypot(...a)));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function rayHitsBounds(from,to,min,max){
 let lo=.012,hi=.975;
 for(let i=0;i<3;i++){const d=to[i]-from[i];if(Math.abs(d)<1e-8){if(from[i]<min[i]||from[i]>max[i])return false;continue;}
  let x=(min[i]-from[i])/d,y=(max[i]-from[i])/d;if(x>y)[x,y]=[y,x];lo=Math.max(lo,x);hi=Math.min(hi,y);if(lo>hi)return false;}
 return true;
}
export function shotBlockers(position,points,blockers){
 return blockers.filter(b=>points.some(p=>rayHitsBounds(position,p,b.min,b.max))).map(b=>b.actor);
}
export function socialInteractionShot({faces,origins,headings,aspect,fov=48,room,distance=4.4,blockers=[],furnitureClear=()=>true,roomLimit=null,top=.44,previous=null}){
 const vert=Math.tan(fov*Math.PI/360),ratio=Math.max(.31,aspect);
 const look=[(faces[0][0]+faces[1][0])/2,(faces[0][1]+faces[1][1])/2-.27,(faces[0][2]+faces[1][2])/2];
 const line=Math.atan2(origins[1][0]-origins[0][0],origins[1][2]-origins[0][2]);
 const points=[...faces,...faces.map((f,i)=>[origins[i][0],f[1]-.38,origins[i][2]])];
 let candidates=[];
 for(const sign of [-1,1])for(const offset of [0,.20,-.20,.42,-.42])for(const pitch of [.13,.29,.45]){
  const yaw=line+sign*Math.PI/2+offset,u=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
  let limit=Math.min(Math.max(distance,2.1),5.5);
  for(const [i,b] of [[0,room.x],[2,room.z]])if(Math.abs(u[i])>.0001)limit=Math.min(limit,((u[i]>0?b-.25:-b+.25)-look[i])/u[i]);
  limit=Math.min(limit,(room.h-.35-look[1])/u[1]);if(roomLimit)limit=roomLimit(look,u,limit);
  for(const d of [...new Set([limit,Math.min(limit,3.15),Math.min(limit,2.15),Math.min(limit,1.55)])]){
   if(d<1.20)continue;
   const position=add(look,mul(u,d)),forward=unit(sub(look,position)),right=unit(cross(forward,[0,1,0])),up=cross(right,forward);
   let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,bad=false;
   const project=p=>{const v=sub(p,position),depth=dot(v,forward);return [dot(v,right)/(depth*vert*ratio),dot(v,up)/(depth*vert),depth];};
   const heads=faces.map(project);
   for(let i=0;i<2;i++)for(const [p,w,h] of [[faces[i],.22,.23],[points[i+2],.36,.27]])for(const x of [-w,w])for(const y of [-h,h]){
    const q=project(add(add(p,mul(right,x)),[0,y,0]));if(q[2]<.42)bad=true;
    minX=Math.min(minX,q[0]);maxX=Math.max(maxX,q[0]);minY=Math.min(minY,q[1]);maxY=Math.max(maxY,q[1]);}
   if(bad||heads.some(v=>v[2]<.55))continue;
   const zoom=Math.min(2.0,.83/Math.max(.001,-minX),.83/Math.max(.001,maxX),top/Math.max(.001,maxY),.78/Math.max(.001,-minY));
   if(!Number.isFinite(zoom)||zoom<.15)continue;
   const gap=Math.abs(heads[0][0]-heads[1][0])*zoom,headSize=.18*zoom/(Math.max(...heads.map(h=>h[2]))*vert);
   if(gap<Math.min(.23,headSize/ratio*1.35))continue;
   const facing=faces.map((p,i)=>Math.cos(Math.atan2(position[0]-p[0],position[2]-p[2])-headings[i]));
   const quality=headSize*145+Math.min(.85,gap)*15+Math.min(...facing)*15-Math.abs(offset)*7+(heads[0][0]<heads[1][0]?2:0)+(previous?Math.cos(yaw-previous.yaw)*1.5:0);
   const blocked=shotBlockers(position,points,blockers);
   candidates.push({position,look,zoom,yaw,pitch,points,blocked,quality,frame:{minX:minX*zoom,maxX:maxX*zoom,minY:minY*zoom,maxY:maxY*zoom}});
  }
 }
 // Test the most promising angles first. A clear camera wins, even if it is
 // on the opposite side. If the group surrounds the pair, cut away only
 // the foreground bystander, not every other person.
 candidates.sort((a,b)=>(b.quality-b.blocked.length*150)-(a.quality-a.blocked.length*150));
 let best=null;
 for(const shot of candidates){
  const clear=points.map(p=>furnitureClear(p,shot.position));
  if(!clear[0]||!clear[1])continue;
  const score=shot.quality-shot.blocked.length*150+clear.filter(Boolean).length*30;
  if(!best||score>best.score)best={...shot,score,clear};
  if(clear.every(Boolean)&&!shot.blocked.length)return {...shot,score,clear};
 }
 return best;
}
