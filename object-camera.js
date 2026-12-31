// Fixed, collision-aware insert shot for a single avatar and an interaction.
// Coordinates are world-space [x,y,z]. No dependency on avatar geometry,
// renderer, or DOM: the caller supplies the real room visibility test.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/Math.max(1e-8,len(a)));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function objectInteractionShot({face,work,object,heading,aspect,fov=48,room,distance=4.4,preferredSide=-1,canSee=()=>true,roomLimit=null,tableAction=false,holding=false,handPoints=null,desk=false}){
 if([face,work,object].some(p=>!p||p.length!==3||p.some(v=>!Number.isFinite(v))))return null;
 const ratio=Math.max(.31,aspect),narrow=ratio<.88,vert=Math.tan(fov*Math.PI/360);
 const upWorld=[0,1,0],sideWorld=[Math.cos(heading),0,-Math.sin(heading)];
 const hands=handPoints?.length?handPoints:[add(work,mul(sideWorld,.16)),add(work,mul(sideWorld,-.16))];
 const torso=[face[0],face[1]-.42,face[2]];
 const high=face[1]+.23,low=Math.min(work[1]-.23,(holding?work[1]:object[1])-.11,face[1]-.72);
 // Face + hands + object, rather than a full-body portrait. Bias slightly
 // upward so the hands do not collide with the persistent mobile controls.
 const look=[face[0]*.48+work[0]*(holding?.52:.39)+object[0]*(holding?0:.13),(high+low)*.5+.08,face[2]*.48+work[2]*(holding?.52:.39)+object[2]*(holding?0:.13)];
 const targets=[{p:face,w:.19,h:.23},{p:work,w:.32,h:.23},...(holding?[]:[{p:object,w:.16,h:.15}]),...hands.map(p=>({p,w:.09,h:.08})),{p:[face[0],Math.max(low,face[1]-.68),face[2]],w:.29,h:.08}];
 const candidates=[];
 for(const sign of [preferredSide,-preferredSide])for(const offset of (desk?[1.32,1.52,1.72,1.93,2.12]:[.85,1.20,1.52,.40,1.88]))for(const pitch of (desk?[.18,.34,.49,.64]:[.22,.43,.64,.79]))for(const factor of (desk?[.48,.65,.82]:[1,.65,.46])){
  const yaw=heading+sign*offset,u=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
  let d=clamp(distance*factor,1.48,5.6);
  for(const [i,b] of [[0,room.x],[2,room.z]])if(Math.abs(u[i])>.0001)d=Math.min(d,((u[i]>0?b-.22:-b+.22)-look[i])/u[i]);
  d=Math.min(d,(room.h-.30-look[1])/u[1]);
  if(roomLimit)d=roomLimit(look,u,d);
  if(d<1.20)continue;
  const pos=add(look,mul(u,d)),forward=unit(sub(look,pos)),right=unit(cross(forward,upWorld)),up=cross(right,forward);
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,invalid=false;
  for(const {p,w,h} of targets)for(const x of [-w,w])for(const y of [-h,h]){
   const v=sub(add(add(p,mul(right,x)),mul(upWorld,y)),pos),z=dot(v,forward);
   if(z<.40){invalid=true;continue;}
   const x0=dot(v,right)/(z*vert*ratio),y0=dot(v,up)/(z*vert);
   minX=Math.min(minX,x0);maxX=Math.max(maxX,x0);minY=Math.min(minY,y0);maxY=Math.max(maxY,y0);
  }
  if(invalid)continue;
  const side=narrow?.80:.86,top=narrow?.52:.68,bottom=narrow?.73:.83;
  const zoom=Math.min(1.75,side/Math.max(.001,-minX),side/Math.max(.001,maxX),top/Math.max(.001,maxY),bottom/Math.max(.001,-minY));
  if(!Number.isFinite(zoom)||zoom<.22)continue;
  const faceDepth=dot(sub(face,pos),forward),faceSize=.19*zoom/(faceDepth*vert);
  const objectDepth=dot(sub(object,pos),forward),gap=Math.abs(dot(sub(face,pos),right)/faceDepth-dot(sub(object,pos),right)/objectDepth)*zoom/(vert*ratio);
  // Side preference is deliberately weak: seeing both hands and the
  // actual prop must win over the old preferred-side heuristic.
  const quality=faceSize*70+Math.min(gap,.7)*7-Math.abs(offset-(desk?1.52:1.10))*2.5-Math.max(0,offset-(desk?1.77:1.50))*18+(sign===preferredSide?.8:0)+(pitch===.43?1:0)+(tableAction?pitch*4:0)+(desk?Math.max(0,3.8-d)*2:0);
  candidates.push({position:pos,look,zoom,yaw,pitch,quality,frame:{minX:minX*zoom,maxX:maxX*zoom,minY:minY*zoom,maxY:maxY*zoom}});
 }
 candidates.sort((a,b)=>b.quality-a.quality);
 let best=null;
 for(const shot of candidates){
  const faceClear=canSee(face,shot.position);
  if(!faceClear)continue;
  const workClear=canSee(work,shot.position),objectClear=canSee(object,shot.position);
  const handClear=hands.map(p=>canSee(p,shot.position));
  const torsoClear=canSee(torso,shot.position);
  const visible={face:faceClear,work:workClear,object:objectClear,hands:handClear,torso:torsoClear};
  const all=faceClear&&workClear&&torsoClear&&(holding||objectClear)&&handClear.every(Boolean);
  const score=shot.quality+(faceClear?90:0)+(workClear?170:0)+(torsoClear?45:0)+(objectClear?(tableAction?135:holding?0:60):0)+handClear.filter(Boolean).length*85;
  if(!best||score>best.score)best={...shot,score,visible};
  if(all)return {...shot,score,visible};
 }
 return best&&best.visible.face&&(best.visible.work||best.visible.object||best.visible.hands.some(Boolean))?best:null;
}
