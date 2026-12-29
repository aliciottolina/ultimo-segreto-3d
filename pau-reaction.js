// Pau is startled in her chair, stands up, then yells with her arms down.
// Keep the original seated posture and use the real rig, not animated props.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const ramp=(t,a,b)=>ease((t-a)/(b-a));
const pulse=(t,a,b,c)=>ramp(t,a,b)*(1-ramp(t,b,c));
const mix=(a,b,t)=>a+(b-a)*t;
const envelope=[0.0,0.0,0.0,0.0,0.0,0.76,0.86,0.34,0.03,0.02,0.99,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,0.93,0.95,0.91,0.86,0.81,0.79,0.83,0.91,1.0,1.0,0.69,0.16,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.12,0.88,0.92,0.54,0.22,0.22,0.88,0.62,0.05,1.0,1.0,1.0,1.0,0.92,1.0,0.52,0.7,0.88,0.42,0.0,0.82,0.93,0.84,0.41,0.0,0.79,1.0,0.0,0.79,1.0,1.0,1.0,1.0,0.93,0.97,1.0,1.0,1.0,0.96,1.0,0.84,0.77,0.47,0.15,0.0,0.0,0.0,0.0,0.0];
export function pauReaction(t,lineAt=3.45){
 t=Math.max(0,t);
 const shock=pulse(t,0,.14,.71),flinch=.60*pulse(t,.82,1.0,1.5)+.72*pulse(t,1.58,1.76,2.25);
 const question=ramp(t,1.42,2.15)*(1-ramp(t,2.75,lineAt-.20));
 const angry=ramp(t,lineAt-.32,lineAt+.28),q=Math.max(0,t-lineAt);
 const rise=ramp(t,lineAt-1.10,lineAt-.08),push=pulse(t,lineAt-1.10,lineAt-.55,lineAt-.08);
 const u=q*20,k=Math.floor(u),mouth=t>=lineAt?mix(envelope[k]??0,envelope[k+1]??0,u-k):0;
 const scan=question*Math.sin((t-1.42)*3.1);
 return {rise,mouth,angry:angry>.4,talking:t>=lineAt&&q<envelope.length/20,
  pitch:-.21*shock-.10*flinch+.055*angry+.035*mouth,
  yaw:.31*scan,roll:-.08*shock+.04*scan,
  chestPitch:-.24*shock-.13*flinch+.13*push+.035*angry,
  chestYaw:.07*scan,chestRoll:.06*shock};
}
export function reachPauReaction(T,actor,arms,pose){
 // Seated hands stay at rest; as she gets up, straighten upper arm and
 // forearm in the actor's down axis, with a tiny lateral clearance.
 if(pose.rise<.00001)return;
 const q=actor.getWorldQuaternion(new T.Quaternion());
 const align=(bone,next,target,weight)=>{
  const from=next.getWorldPosition(new T.Vector3()).sub(bone.getWorldPosition(new T.Vector3())).normalize();
  const delta=new T.Quaternion().setFromUnitVectors(from,target);
  const world=bone.getWorldQuaternion(new T.Quaternion());
  const parent=bone.parent.getWorldQuaternion(new T.Quaternion());
  const goal=parent.invert().multiply(delta).multiply(world).normalize();
  bone.quaternion.slerp(goal,weight).normalize();bone.updateWorldMatrix(false,true);
 };
 for(const chain of arms){
  if(!chain.upper||!chain.fore||!chain.hand)continue;
  const shoulder=actor.worldToLocal(chain.upper.getWorldPosition(new T.Vector3()));
  const side=Math.sign(shoulder.x)||chain.side||1;
  const down=new T.Vector3(side*.12,-1,.025).normalize().applyQuaternion(q);
  const foreDown=new T.Vector3(side*.015,-1,.045).normalize().applyQuaternion(q);
  align(chain.upper,chain.fore,down,pose.rise);
  align(chain.fore,chain.hand,foreDown,pose.rise);
 }
}
