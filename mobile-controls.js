// Mobile controls are deliberately screen-relative, not tank steering.
// The reference angle is captured at touch start and carried across doors.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const lerp=(a,b,t)=>a+(b-a)*t;
export const MOBILE_DEADZONE=.065;
export const MOBILE_TOP_SPEED=3.95;
export function mobileMotion(stickX,stickY,yaw){
 const magnitude=Math.hypot(stickX,stickY);
 if(magnitude<=MOBILE_DEADZONE)return {x:0,z:0,power:0,speed:0};
 const dx=stickX/magnitude,dy=-stickY/magnitude;
 const power=clamp((magnitude-MOBILE_DEADZONE)/(1-MOBILE_DEADZONE),0,1);
 // A useful minimum walking pace; a diagonal/sideways direction is never penalized.
 const speed=MOBILE_TOP_SPEED*(.42+.58*Math.pow(power,.7));
 return {x:Math.sin(yaw)*dy-Math.cos(yaw)*dx,z:Math.cos(yaw)*dy+Math.sin(yaw)*dx,power,speed};
}
export function movementFrameTime(raw){return clamp(Number.isFinite(raw)?raw:0,0,.24);}
export function movementSubsteps(dt){return Math.max(1,Math.ceil(dt/.034));}

// Fixed compass orientation. Shorten the boom in a tight space rather than
// choosing an opposite flank or swinging the entire room around the player.
export function mobileCameraPose({x,z,yaw,w,d,h,zoom,zone,conferenceOpen=false}){
 const s=Math.sin(yaw),c=Math.cos(yaw),scale=Math.max(.80,Math.min(1,w/20));
 const u=clamp(Math.log(Math.max(.44,zoom)/.44)/Math.log(2.4/.44),0,1),smooth=u*u*(3-2*u);
 const desired=lerp(6.55*scale,2.0,smooth),margin=.25;
 let minX=-w/2+margin,maxX=w/2-margin,minZ=-d/2+margin,maxZ=d/2-margin;
 if(zone==='hall'&&Math.abs(x)>.28&&(!conferenceOpen||Math.abs(z)>1.05)){if(x>0)minX=.25;else maxX=-.25;}
 let boom=desired;
 if(-s>.00001)boom=Math.min(boom,(maxX-x)/-s);else if(-s<-.00001)boom=Math.min(boom,(minX-x)/-s);
 if(-c>.00001)boom=Math.min(boom,(maxZ-z)/-c);else if(-c<-.00001)boom=Math.min(boom,(minZ-z)/-c);
 boom=Math.max(.10,boom);
 const px=clamp(x-s*boom,minX,maxX),pz=clamp(z-c*boom,minZ,maxZ);
 // Keep the entire character in frame even immediately beside a doorway.
 // The camera reframes vertically, never spins to find a different side.
 const actual=Math.hypot(px-x,pz-z);
 const referenceY=Math.min(h-.42,1.15+desired*.47);
 const py=clamp(1.20+actual*.47,2.58,h-.42);
 const ahead=lerp(.58,.10,smooth)*clamp(actual/2.0,.22,1);
 const lookDistance=Math.max(.22,actual+ahead);
 const targetX=px+s*lookDistance,targetZ=pz+c*lookDistance;
 const targetY=lerp(1.06,.96,smooth);
 const ref=Math.hypot(desired,referenceY-.94),dist=Math.hypot(actual,py-.94);
 const lens=lerp(.72,.87,smooth)*clamp(dist/ref,.40,1);
 return {px,py,pz,targetX,targetY,targetZ,lens,boom:actual};
}
