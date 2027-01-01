// The avatar and its locomotion must agree on the direction of travel.
// Only direct touch steering uses this short acceleration / turning envelope;
// navigated paths, scripted movements, gestures and camera zoom are unchanged.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
export function createTouchWalkSync(){
 let speed=0;
 return {
  reset(){speed=0;},
  step(targetSpeed,desiredHeading,visibleHeading,dt){
   const error=wrap(desiredHeading-visibleHeading);
   // Turn in place for a reversal instead of sliding sideways while the
   // torso catches up; smoothly resume the established top speed.
   const a=clamp((Math.cos(error)-.12)/.82,0,1);
   const target=Math.max(0,targetSpeed)*a*a*(3-2*a);
   speed=target<=speed?target:speed+(target-speed)*(1-Math.exp(-Math.max(0,dt)*20));
   const heading=visibleHeading+clamp(error,-.20,.20);
   return {x:Math.sin(heading),z:Math.cos(heading),speed,heading};
  }
 };
}
// Static/ambient shadows may still be budgeted, but the player's shadow
// must be in the same frame as the player, including the last footfall.
export function createPlayerShadowSync(){
 let previous=null,settleUntil=-Infinity;
 return {
  step(now,{actor,zone,x,z,yaw,moving}){
   const changed=!previous||actor!==previous.actor||zone!==previous.zone;
   const moved=changed||Math.hypot(x-previous.x,z-previous.z)>.001||Math.abs(wrap(yaw-previous.yaw))>.002;
   if(moving||moved||previous?.moving)settleUntil=now+300;
   const refresh=moving||moved||now<=settleUntil;
   previous={actor,zone,x,z,yaw,moving};
   return refresh;
  }
 };
}
