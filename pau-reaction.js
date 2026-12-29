// Exaggerated but seated reaction to the fictional office mishap. Values
// are in actor-local axes; arms use the real rig rather than detached props.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const ramp=(t,a,b)=>ease((t-a)/(b-a));
const pulse=(t,a,b,c)=>ramp(t,a,b)*(1-ramp(t,b,c));
const mix=(a,b,t)=>a+(b-a)*t;
const keys=(t,frames)=>{
 for(let i=1;i<frames.length;i++)if(t<=frames[i][0]){
  const [a,...v]=frames[i-1],[b,...w]=frames[i],u=ramp(t,a,b);
  return v.map((x,j)=>mix(x,w[j],u));
 }
 return frames.at(-1).slice(1);
};
// Recoil -> protective hands -> puzzled look -> angry accusation.
export function pauReaction(t,lineAt=3.45){
 t=Math.max(0,t);
 const shock=pulse(t,0,.14,.71),flinch=.60*pulse(t,.82,1.0,1.5)+.72*pulse(t,1.58,1.76,2.25);
 const guard=ramp(t,.04,.32)*(1-ramp(t,1.05,2.25));
 const question=ramp(t,1.42,2.15)*(1-ramp(t,2.75,lineAt+.10));
 const angry=ramp(t,lineAt-.32,lineAt+.28);
 const q=Math.max(0,t-lineAt);
 // Distinct stresses: "Ciccine", the accusation and finally "Sofia!".
 const beat=Math.max(pulse(q,.10,.39,.82),.82*pulse(q,1.20,1.48,1.98),pulse(q,2.23,2.67,3.35));
 const palm=Math.max(pulse(q,.48,.84,1.22),pulse(q,1.60,1.93,2.45),.65*pulse(q,2.70,3.02,3.65));
 // [extra lateral spread, shoulder-relative height, forward reach, strength]
 const L=keys(t,[[0,.03,-.20,.12,0],[.15,.12,.20,.20,1],[.48,.13,.28,.22,1],[1.12,.10,.20,.25,1],[1.78,.17,-.03,.30,.97],[2.50,.19,-.12,.32,.78],[lineAt,.13,-.22,.22,.38]]);
 const R=keys(t,[[0,.03,-.20,.12,0],[.15,.13,.23,.20,1],[.48,.14,.27,.25,1],[1.12,.11,.17,.22,1],[1.78,.16,-.05,.30,.94],[2.50,.19,.015,.33,.84],[lineAt,.10,-.18,.25,.60]]);
 if(t<lineAt){const aftershock=pulse(t,1.58,1.76,2.25);L[1]+=.15*aftershock;R[1]+=.19*aftershock;L[3]=Math.max(L[3],aftershock);R[3]=Math.max(R[3],aftershock);}
 if(t>=lineAt){L[0]=.12+.05*palm;L[1]=-.21+.17*palm;L[2]=.23+.09*palm;L[3]=.50+.44*palm;R[0]=.07+.10*beat;R[1]=-.16+.29*beat;R[2]=.25+.14*beat;R[3]=.66+.34*beat;}
 const scan=question*Math.sin((t-1.42)*3.1);
 return {L,R,angry:angry>.4,talking:t>=lineAt,
  pitch:-.21*shock-.10*flinch+.13*angry+.11*beat,
  yaw:.31*scan-.13*beat,
  roll:-.10*shock+.07*scan-.06*palm,
  chestPitch:-.24*shock-.13*flinch+.085*guard+.14*angry+.10*beat,
  chestYaw:.10*scan-.10*beat,
  chestRoll:.10*shock-.05*palm};
}
export function reachPauReaction(T,actor,arms,pose,reachArm){
 for(const chain of arms){
  if(!chain.upper||!chain.fore||!chain.hand)continue;
  const shoulder=actor.worldToLocal(chain.upper.getWorldPosition(new T.Vector3()));
  const side=Math.sign(shoulder.x)||chain.side||1;
  const [spread,height,forward,weight]=side<0?pose.L:pose.R;
  // Keep the hands on their own sides, within their actual limb lengths,
  // clear of the face and above the chair's desk.
  const goal=[side*(Math.abs(shoulder.x)+spread),shoulder.y+height,shoulder.z+forward];
  reachArm(T,actor,chain,goal,weight,pose.talking?(side>0?-.20:.22):.08);
 }
}
