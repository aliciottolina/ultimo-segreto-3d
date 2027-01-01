// Special two-shot across the executive desk. It is the only scene that
// requires this much optical compression: the visitor and seated manager
// cannot move closer because the original desk must remain between them.
const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export function executiveBlocking(origins,position,seats){
 const to=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
 return origins.map((o,i)=>{
  const heading=to(o,origins[1-i]),lens=to(o,position),turn=wrap(lens-heading),seat=seats[i];
  const fixed=seat!=null;
  // Open the standing visitor's shoulder toward the side of the desk.
  // Leave the seated manager's chair, pelvis and legs exactly where they are.
  const root=fixed?seat:heading+clamp(turn*.66,-1.69,1.69);
  const face=fixed?seat+clamp(wrap(heading-seat)+clamp(turn*.12,-.16,.16),-1,1):heading+clamp(turn*.65,-1.64,1.64);
  return {root,face,heading,lens,angle:Math.abs(wrap(lens-face)),fixed,chairFront:fixed?Math.cos(wrap(lens-seat)):1};
 });
}
// The current head anchors are measured before the conversation pose opens.
// Predict the anchor after the actor's small yaw change instead of fitting
// two stale (front/back facing) nose locations.
function predictedFaces(T,faces,origins,headings,blocking){
 return faces.map((f,i)=>{
  const delta=f.clone().sub(origins[i]);delta.y=0;
  delta.applyAxisAngle(new T.Vector3(0,1,0),wrap(blocking[i].face-headings[i]));
  return origins[i].clone().add(delta).setY(f.y);
 });
}
export function executiveDialogueShot(T,{faces,origins,aspect,room,seats=[null,0],headings=[0,0],headWidths=[.25,.25],topNdc=.43,canSee=()=>true}){
 const ratio=Math.max(.31,aspect),portrait=ratio<.88;
 const top=clamp(topNdc,.13,.70),bottom=.90,side=.94,tan=Math.tan(Math.PI*24/180);
 const center=faces[0].clone().add(faces[1]).multiplyScalar(.5);
 const front=Math.atan2(origins[0].x-origins[1].x,origins[0].z-origins[1].z);
 const candidates=[],worldUp=new T.Vector3(0,1,0);
 // Shoot diagonally down the length of the tabletop, NOT from the wide
 // side. Telephoto keeps relative head sizes ordinary even at this angle.
 for(const sign of [-1,1])for(const offset of (portrait?[.31,.36,.41,.46,.51,.56,.63,.70,.79,.90]:[.48,.63,.78,.92,1.10,1.30])){
  const yaw=front+sign*offset;
  for(const distance of (portrait?[9,12,16,20,24]:[7,10,14]))for(const lift of [.10,.42,.76]){
   const pos=center.clone().add(new T.Vector3(Math.sin(yaw)*distance,lift,Math.cos(yaw)*distance));
   const blocking=executiveBlocking(origins,pos,seats);
   if(blocking.some(b=>b.fixed&&b.chairFront<.32))continue;
   const targets=predictedFaces(T,faces,origins,headings,blocking);
   const look=targets[0].clone().add(targets[1]).multiplyScalar(.5);
   const fwd=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
   let metrics;
   function axes(){
    fwd.copy(look).sub(pos).normalize();right.crossVectors(fwd,worldUp).normalize();up.crossVectors(right,fwd).normalize();
   }
   function project(pt){const v=pt.clone().sub(pos),z=v.dot(fwd);return {x:v.dot(right)/(z*tan*ratio),y:v.dot(up)/(z*tan),z};}
   function measure(){
    axes();
    const heads=targets.map((f,i)=>{
     // Protect hair, ears and chin. The torso may crop below the chest:
     // this is a medium close-up rather than a full-body portrait.
     const w=headWidths[i];
     const samples=[];
     for(const dx of [-w,w])for(const dy of [-.16,.25]){
      const q=f.clone().addScaledVector(right,dx);q.y+=dy;
      samples.push(project(q));
     }
     return {center:project(f),minX:Math.min(...samples.map(v=>v.x)),maxX:Math.max(...samples.map(v=>v.x)),minY:Math.min(...samples.map(v=>v.y)),maxY:Math.max(...samples.map(v=>v.y))};
    });
    const minX=Math.min(...heads.map(h=>h.minX)),maxX=Math.max(...heads.map(h=>h.maxX)),
          minY=Math.min(...heads.map(h=>h.minY)),maxY=Math.max(...heads.map(h=>h.maxY));
    const torsoMin=Math.min(...targets.map(f=>project(f.clone().add(new T.Vector3(0,-.52,0))).y));
    return {heads,minX,maxX,minY,maxY,torsoMin};
   }
   // Fit the faces horizontally, then lower the subjects just below the
   // top dialogue card. Never aim at the floor merely to fill the rectangle.
   for(let it=0;it<4;it++){
    metrics=measure();
    const fit=Math.min(24,side*2/Math.max(.001,metrics.maxX-metrics.minX),(top+bottom)/Math.max(.001,metrics.maxY-metrics.torsoMin));
    const x=(metrics.minX+metrics.maxX)/2*tan*ratio;
    const y=(metrics.maxY-Math.min(top-.04,.32)/fit)*tan;
    const range=look.distanceTo(pos);
    look.copy(pos).addScaledVector(fwd,range).addScaledVector(right,clamp(x,-.1,.1)*range).addScaledVector(up,clamp(y,-.1,.1)*range);
   }
   metrics=measure();
   const {heads,minX,maxX,maxY,torsoMin}=metrics;
   const zoom=.985*Math.min(24,side/Math.max(.001,-minX,maxX),top/Math.max(.001,maxY),bottom/Math.max(.001,-torsoMin));
   if(!Number.isFinite(zoom)||zoom<1.10)continue;
   const sizes=heads.map(h=>(h.maxX-h.minX)*zoom/2);
   const ordered=[...heads].sort((a,b)=>a.center.x-b.center.x);
   const gap=(ordered[1].minX-ordered[0].maxX)*zoom;
   const depthRatio=Math.min(...heads.map(h=>h.center.z))/Math.max(...heads.map(h=>h.center.z));
   if(gap<.012||depthRatio<.76)continue;
   // The manager's face is lower than the standing visitor's. Leave a
   // separate silhouette for it, not just two non-overlapping head anchors.
   const chest=origins[0].clone().setY(targets[1].y),chestL=project(chest.clone().addScaledVector(right,-.25)).x, chestR=project(chest.clone().addScaledVector(right,.25)).x;
   const overlap=Math.min(chestR,heads[1].maxX)-Math.max(chestL,heads[1].minX);
   if(overlap*zoom>.035)continue;
   // A render-only near plane excludes the foreground cabinets, plants,
   // exterior walls and floor from this shot. It never cuts either actor
   // or the desk between them, and is reset as soon as the dialogue ends.
   const near=Math.max(.1,Math.min(...heads.map(h=>h.center.z))-.95);
   const cuts=[pos.x<-room.x+.04?'left':null,pos.x>room.x-.04?'right':null,pos.z<-room.z+.04?'back':null,pos.z>room.z-.04?'front':null].filter(Boolean);
   const worst=Math.max(...blocking.map(v=>v.angle)),quality=Math.min(...sizes);
   const score=quality*3300-depthRatio**-1*45-Math.max(0,worst-1.20)*180
      -Math.abs(gap-.08)*45-cuts.length*3-Math.abs(lift-.42)*7;
   candidates.push({position:pos,look,zoom,near,yaw,pitch:Math.atan2(pos.y-look.y,distance),score,blocking,targets,forward:fwd.clone(),right:right.clone(),cuts,depthRatio,gap,headSizes:sizes,headNdc:heads.map(h=>({x:h.center.x*zoom,y:h.center.y*zoom,r:(h.maxX-h.minX)*zoom/2,depth:h.center.z})),cinematic:true,close:true,telephoto:true,executive:true});
  }
 }
 candidates.sort((a,b)=>b.score-a.score);
 // Real triangle raycasts are performed only for the best few angles, not
 // against all candidates. Merged office material AABBs used to reject
 // virtually every tight view even when no object actually blocked a face.
 const tried=new Set();
 for(const shot of candidates){
  const key=Math.round(shot.yaw*45)+':'+Math.round(shot.position.y*5);
  if(tried.has(key))continue;tried.add(key);
  const checks=shot.targets.map(f=>canSee(f,shot)&&canSee(f.clone().add(new T.Vector3(0,.12,0)),shot));
  if(checks.every(Boolean)){shot.clear=true;return shot;}
  if(tried.size>=18)break;
 }
 // No deliberately invisible face: the caller falls back to the existing
 // validated conversation camera if the room is unusually obstructed.
 return null;
}
