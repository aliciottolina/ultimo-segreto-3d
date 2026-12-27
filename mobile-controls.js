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
// Wide third-person follow: same heading as the avatar, never an independent orbit.
// Restore the approved panoramic distance and compensate for narrow rooms/walls
// with optical framing, rather than abruptly rotating or enlarging the avatar.
export function mobileCameraPose({x,z,yaw,w,d,h,zoom,aspect=1}){
 const s=Math.sin(yaw),c=Math.cos(yaw);
 const u=clamp(Math.log(Math.max(.44,zoom)/.44)/Math.log(2.4/.44),0,1),smooth=u*u*(3-2*u);
 const scale=clamp(Math.min(w/20,d/17.1),.64,1);
 const wide=clamp((.44-zoom)/.14,0,1);
 const desired=lerp(8.6*scale,2.50,smooth)+wide*.85;
 const margin=.32,minX=-w/2+margin,maxX=w/2-margin,minZ=-d/2+margin,maxZ=d/2-margin;
 let safe=desired;
 if(-s>.00001)safe=Math.min(safe,(maxX-x)/-s);else if(-s<-.00001)safe=Math.min(safe,(minX-x)/-s);
 if(-c>.00001)safe=Math.min(safe,(maxZ-z)/-c);else if(-c<-.00001)safe=Math.min(safe,(minZ-z)/-c);
 const minimum=lerp(3.6*(.85+.15*scale),1.85,smooth);
 const boom=clamp(safe,Math.min(minimum,desired),desired);
 const px=x-s*boom,pz=z-c*boom;
 const targetY=lerp(1.18,1.05,smooth),ahead=lerp(1.6,.18,smooth);
 const slope=Math.tan(lerp(.45,.24,smooth));
 const py=clamp(targetY+slope*(boom+ahead),2.02,h-.35);
 const refY=clamp(targetY+slope*(desired+ahead),2.02,h-.35);
 const ratio=clamp(Math.hypot(boom,py-.90)/Math.hypot(desired,refY-.90),.50,1);
 const baseLens=lerp(.62*Math.pow(scale,.82),.92,smooth)-wide*.055;
 const lens=baseLens*Math.pow(ratio,.75*(1-smooth))*lerp(1,clamp(aspect/.50,.74,1),smooth);
 return {px,py,pz,targetX:x+s*ahead,targetY,targetZ:z+c*ahead,lens,boom};
}
