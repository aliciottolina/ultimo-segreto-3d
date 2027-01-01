// Mobile controls: gesture-relative movement and a responsive, avatar-following camera.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const lerp=(a,b,t)=>a+(b-a)*t;
export const MOBILE_DEADZONE=.055;
export const MOBILE_TOP_SPEED=4.25;
export function mobileMotion(stickX,stickY,yaw){
 const magnitude=Math.hypot(stickX,stickY);
 if(magnitude<=MOBILE_DEADZONE)return {x:0,z:0,power:0,speed:0};
 const dx=stickX/magnitude,dy=-stickY/magnitude;
 const power=clamp((magnitude-MOBILE_DEADZONE)/(1-MOBILE_DEADZONE),0,1);
 const speed=MOBILE_TOP_SPEED*(.36+.64*Math.pow(power,.60));
 return {x:Math.sin(yaw)*dy-Math.cos(yaw)*dx,z:Math.cos(yaw)*dy+Math.sin(yaw)*dx,power,speed};
}
export function movementFrameTime(raw){return clamp(Number.isFinite(raw)?raw:0,0,.18);}
export function movementSubsteps(dt){return Math.max(1,Math.ceil(dt/.025));}
export function smoothAngle(current,target,dt){
 const diff=Math.atan2(Math.sin(target-current),Math.cos(target-current));
 return current+diff*(1-Math.exp(-Math.max(0,dt)*20));
}
// A collision-safe rear-follow camera. The horizontal heading always comes
// from the avatar, not from the surrounding walls. Only the boom, height
// and lens adapt to the available clearance.
const ease=(lo,hi,x)=>{const t=clamp((x-lo)/(hi-lo),0,1);return t*t*(3-2*t)};
export function mobileCameraPose({x,z,yaw,w,d,h,zoom,aspect=1,zone,conferenceOpen=false,previousSlide=0,previousSide=0,dt=0}){
 const s=Math.sin(yaw),c=Math.cos(yaw);
 const u=clamp(Math.log(Math.max(.44,zoom)/.44)/Math.log(2.4/.44),0,1),smooth=u*u*(3-2*u);
 const scale=clamp(Math.min(w/20,d/17.1),.64,1);
 const wide=clamp((.44-zoom)/.14,0,1);
 const desired=lerp(6.15*scale,2.50,smooth)+wide*3.0;
 // Project the requested camera endpoint onto the interior. Clamping the
 // endpoint (rather than clipping the whole rear ray) is essential: a tiny
 // turn alongside a wall must NOT make a distant camera jump forward.
 const margin=.38,minZ=-d/2+margin,maxZ=d/2-margin;
 let minX=-w/2+margin,maxX=w/2-margin,cameraSide=0;
 const doorway=zone==='hall'&&conferenceOpen&&Math.abs(z)<.85;
 if(zone==='hall'){
  cameraSide=(doorway&&Math.abs(x)<.52&&previousSide)||Math.sign(x)||-Math.sign(s)||1;
  if(cameraSide>0)minX=margin;else maxX=-margin;
 }
 const anchorX=clamp(x,minX,maxX),anchorZ=clamp(z,minZ,maxZ);
 // At the glass doorway shorten the boom BEFORE changing half-rooms.
 // This avoids a long snap across the divider during the actual crossing.
 const doorProximity=zone==='hall'&&conferenceOpen?(1-ease(.45,3.8,Math.abs(x)))*(1-ease(.55,2.4,Math.abs(z))):0;
 const travel=lerp(desired,Math.min(desired,1.55),doorProximity);
 const nx=clamp(anchorX-s*travel,minX,maxX),nz=clamp(anchorZ-c*travel,minZ,maxZ);
 const normalHorizontal=Math.hypot(nx-x,nz-z);
 const rear=(anchorX-nx)*s+(anchorZ-nz)*c;
 // Small additional shoulder movement only when the projected rear
 // placement is too short. The constant flank avoids sudden side flips.
 const need=2.15*(1-ease(.25,2.6,normalHorizontal))*(1-smooth*.28);
 const available=side=>Math.hypot(clamp(nx+c*side*need,minX,maxX)-nx,clamp(nz-s*side*need,minZ,maxZ)-nz);
 const positive=available(1),negative=available(-1);
 let side=Math.sign(previousSlide);
 if(side>0&&positive<Math.min(.22,negative*.35))side=-1;
 else if(side<0&&negative<Math.min(.22,positive*.35))side=1;
 else if(!side)side=positive>=negative?1:-1;
 const wanted=side*need;
 const slide=clamp(dt>0?lerp(previousSlide,wanted,1-Math.exp(-dt*13)):wanted,-need,need);
 let px=clamp(nx+c*slide,minX,maxX),pz=clamp(nz-s*slide,minZ,maxZ);
 // Through the OPEN conference doorway the camera travels through the
 // aperture instead of teleporting from one glass-enclosed half to the other.
 const apertureBlend=zone==='hall'&&conferenceOpen?(1-ease(.60,.85,Math.abs(z)))*(1-ease(.95,3.8,Math.abs(x))):0;
 if(apertureBlend>0){
  const passageX=clamp(x-s*travel,-w/2+margin,w/2-margin),passageZ=clamp(z-c*travel,-.82,.82);
  px=lerp(px,passageX,apertureBlend);pz=lerp(pz,passageZ,apertureBlend);
  if(Math.abs(px)<margin)pz=clamp(pz,-.82,.82);
 }
 const horizontal=Math.hypot(px-x,pz-z);
 const boom=Math.max(0,rear),safe=normalHorizontal;
 const targetY=lerp(1.18,1.05,smooth),normalAhead=lerp(1.6,.18,smooth),slope=Math.tan(lerp(.33+wide*.12,.24,smooth));
 // Lift progressively only when the camera becomes very close to a wall.
 // This maintains usable clearance above furniture and never leaves the room.
 const near=1-ease(.15,3.8,horizontal),ahead=lerp(normalAhead,.65,near)*lerp(1,.38,ease(.25,1.8,Math.abs((px-x)*c-(pz-z)*s)));
 const naturalY=clamp(targetY+slope*(horizontal+normalAhead),2.02,h-.45);
 let py=clamp(lerp(naturalY,lerp(3.75,3.05,smooth),near),2.02,h-.45);
 if(apertureBlend>0&&Math.abs(pz)<.85)py=lerp(Math.min(py,3.48),py,ease(.38,1.05,Math.abs(px)));
 const refY=clamp(targetY+slope*(desired+normalAhead),2.02,h-.45);
 const actual=Math.hypot(px-x,pz-z,py-.90);
 const ratio=clamp(actual/Math.hypot(desired,refY-.90),.25,1);
 const baseLens=lerp(.78*Math.pow(scale,.72),.92,smooth)-wide*.20;
 // Keep the approved scale in open space, widening the optics as the boom
 // retracts. Protect the manual close-up in narrow portrait viewports too.
 let lens=baseLens*Math.pow(ratio,.85*(1-smooth)+.35*smooth)*lerp(1,clamp(aspect/.50,.74,1),smooth);
 const targetX=x+s*ahead,targetZ=z+c*ahead,ty=lerp(targetY,1.12,near);
 // Analytically protect the head and feet, even on a doorway threshold
 // and at maximum manual zoom. The near-wall fallback cannot become a
 // sudden close-up or shrink Alice to an unrecognizable speck.
 const dx=targetX-px,dy=ty-py,dz=targetZ-pz,length=Math.hypot(dx,dy,dz)||1,flat=Math.hypot(dx,dz)||1;
 const fx=dx/length,fy=dy/length,fz=dz/length,rx=-dz/flat,rz=dx/flat;
 const ux=-rz*fy,uy=rz*fx-rx*fz,uz=rx*fy;
 const slopeFov=Math.tan(Math.PI*24/180);
 let lo=Infinity,hi=-Infinity,maxHorizontal=0,maxVertical=0;
 for(const height of [0,2.08])for(const side of [-.40,.40])for(const forward of [-.20,.20]){
  const vx=x+c*side+s*forward-px,vy=height-py,vz=z-s*side+c*forward-pz;
  const depth=Math.max(.12,vx*fx+vy*fy+vz*fz);
  const sx=(vx*rx+vz*rz)/(depth*slopeFov*aspect),sy=(vx*ux+vy*uy+vz*uz)/(depth*slopeFov);
  lo=Math.min(lo,sy);hi=Math.max(hi,sy);maxHorizontal=Math.max(maxHorizontal,Math.abs(sx));maxVertical=Math.max(maxVertical,Math.abs(sy));
 }
 const minHeight=lerp(.095,.075,wide);
 if(boom<2.6&&smooth<.25)lens=Math.max(lens,Math.min(minHeight*2/Math.max(.01,hi-lo),.39/Math.max(.01,maxHorizontal),baseLens));
 lens=Math.min(lens,.87/Math.max(.01,maxHorizontal,maxVertical));
 return {px,py,pz,targetX,targetY:ty,targetZ,lens,boom,slide,safe,desired,cameraSide};
}
