// Mobile controls: compass-relative movement and a stable, responsive camera.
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
// A wide, oblique third-person view. There is NO automatic orbit as the actor
// walks or crosses a door. The room-side cutaway handles minimal external
// clearance instead of collapsing the camera onto the actor's head.
export function mobileCameraPose({x,z,yaw,w,d,h,zoom,aspect=1,zone,conferenceOpen=false}){
 const s=Math.sin(yaw),c=Math.cos(yaw),portrait=aspect<.9;
 const u=clamp(Math.log(Math.max(.44,zoom)/.44)/Math.log(2.4/.44),0,1),smooth=u*u*(3-2*u);
 const scale=clamp(Math.min(w,d)/13,.88,1);
 const wide=clamp((.44-zoom)/.14,0,1);
 const desired=lerp((portrait?4.65:5.45)*scale,2.25,smooth)+wide*.60;
 const margin=.32,minX=-w/2+margin,maxX=w/2-margin,minZ=-d/2+margin,maxZ=d/2-margin;
 let safe=desired;
 if(-s>.00001)safe=Math.min(safe,(maxX-x)/-s);else if(-s<-.00001)safe=Math.min(safe,(minX-x)/-s);
 if(-c>.00001)safe=Math.min(safe,(maxZ-z)/-c);else if(-c<-.00001)safe=Math.min(safe,(minZ-z)/-c);
 // Keep a useful clearance just behind the avatar when a wall/door is near.
 const boom=clamp(safe,desired*.70,desired);
 const px=x-s*boom,pz=z-c*boom;
 const targetY=lerp(1.05,1.00,smooth),ahead=lerp(portrait?.66:.95,.12,smooth);
 const py=clamp(targetY+Math.tan(lerp(.43,.25,smooth))*(boom+ahead),2.02,h-.30);
 // Reduce the optical magnification by 20% without changing wall clearance,
 // door behavior or the user's zoom controls.
 const lens=(lerp(portrait?.88:.93,.86,smooth)-wide*.065)*.80;
 return {px,py,pz,targetX:x+s*ahead,targetY,targetZ:z+c*ahead,lens,boom};
}
