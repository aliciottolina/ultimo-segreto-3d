// In-world interaction timing. The visible object and both arm targets use
// the same phase, so the object cannot appear before the grasp or stay held
// after the animation has finished.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)};
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
export const INTERACTION_DURATION={coffee:4200,read:4750,phone:4400,umbrella:4700,jacket:4200,search:4100,paper:3200,pickup:2400,deliver:2400,type:3500,mouse:3300,calculator:3300,wash:3800,groom:3400,hug:3400,printer:3000,press:1800,dance:3400,shrug:2500,kick:3000};
export const CARRIED=new Set(['coffee','read','phone','umbrella','jacket','search','paper','pickup','deliver']);
export function interactionPose(action,t,y,anchor=[0,y-.28,.52]){
 t=clamp(t,0,1);const [x,ay,z]=anchor,sw=Math.sin(t*Math.PI*12),two=['read','jacket','search','pickup','deliver'].includes(action);
 const lift=ease(.17,.37,t)*(1-ease(.74,.94,t)),grasp=ease(.08,.19,t)*(1-ease(.94,1,t));
 const reach=ease(0,.15,t)*(1-ease(.91,1,t));let left=null,right=null;
 if(CARRIED.has(action)){
  let center=[0,y-.27,.40],span=.13;
  if(action==='coffee'){center=[.045,y+.22+.035*Math.sin(t*9),.24];span=.08}
  if(action==='phone'){center=[.25,y+.24,.055];span=.055}
  if(action==='read'||action==='search'){center=[0,y-.17,.42];span=.144}
  if(action==='umbrella'){center=[.17,y+.11+.045*sw,.37];span=.06}
  if(action==='jacket'){center=[0,y-.07,.42];span=.25}
  if(action==='paper'){center=[.23,y+.15,.17+.18*Math.sin(t*8)];span=.035}
  if(action==='pickup'||action==='deliver'){center=[0,y-.25,.44];span=.12}
  const picked=action==='deliver'?1-ease(.18,.48,t):action==='pickup'?ease(.17,.37,t):lift;
  const from=[x,ay,z],p=mix(from,center,picked);
  if(two){left=[p[0]-.10-(span-.10)*picked,p[1],p[2]];right=[p[0]+.10+(span-.10)*picked,p[1],p[2]];}
  else right=[p[0]+(action==='coffee'?span:0),p[1],p[2]];
  return {left,right,reach,grasp,lift,carry:true,center,span,two,toss:action==='paper'?ease(.46,.79,t):0};
 }
 if(action==='type'){left=[x-.14,ay+.045+.023*sw,z];right=[x+.14,ay+.045-.023*sw,z]}
 else if(action==='mouse'||action==='calculator'){right=[x+.025*Math.sin(t*12),ay+.055+Math.max(0,sw)*.024,z+.023*Math.cos(t*10)]}
 else if(action==='wash'){left=[x-.065,ay+.035+.026*sw,z];right=[x+.065,ay+.035-.026*sw,z+.03*sw]}
 else if(action==='hug'){left=[x-.23,Math.max(ay,y-.25),z-.04];right=[x+.23,Math.max(ay,y-.25),z-.04]}
 else if(action==='printer'||action==='press'||action==='kick'){right=[x,ay+.06+.12*Math.max(0,sw),z]}
 else if(action==='groom'){right=[.24,y+.28+.055*sw,.065];left=[-.22,y-.30,.15]}
 else if(action==='dance'){left=[-.31,y+.07*sw,.33];right=[.31,y-.07*sw,.33]}
 else if(action==='shrug'){left=[-.35,y-.04,.24];right=[.35,y-.04,.24]}
 return {left,right,reach,grasp:0,lift:0,carry:false,two:!!left&&!!right,toss:0};
}
// Analytic two-bone arm IK; all inputs are in avatar-local metres. Used by
// both the approved rigged avatars and articulated lightweight fallback.
export function reachArm(T,actor,chain,localTarget,weight=1){
 const {upper,fore,hand}=chain||{};if(!upper||!fore||!hand||!localTarget||weight<.001)return;
 actor.updateWorldMatrix(true,false);
 const A=upper.getWorldPosition(new T.Vector3()),B=fore.getWorldPosition(new T.Vector3()),C=hand.getWorldPosition(new T.Vector3());
 const goal=actor.localToWorld(new T.Vector3(...localTarget));goal.lerpVectors(C,goal,clamp(weight,0,1));
 const L=A.distanceTo(B),M=B.distanceTo(C);if(L<.01||M<.01)return;
 const dir=goal.clone().sub(A),d=clamp(dir.length(),Math.abs(L-M)+.002,L+M-.002);
 if(dir.lengthSq()<1e-8)return;dir.normalize();goal.copy(A).addScaledVector(dir,d);
 const q=actor.getWorldQuaternion(new T.Quaternion()),pole=new T.Vector3((chain.side||1)*.52,-.72,.10).applyQuaternion(q);
 pole.addScaledVector(dir,-pole.dot(dir));if(pole.lengthSq()<.0001)pole.set(0,0,1).applyQuaternion(q).addScaledVector(dir,-new T.Vector3(0,0,1).applyQuaternion(q).dot(dir));pole.normalize();
 const along=(L*L-M*M+d*d)/(2*d),bend=Math.sqrt(Math.max(0,L*L-along*along)),elbow=A.clone().addScaledVector(dir,along).addScaledVector(pole,bend);
 const rotate=(bone,from,to)=>{if(from.lengthSq()<1e-9||to.lengthSq()<1e-9)return;const delta=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()),world=bone.getWorldQuaternion(new T.Quaternion()),parent=bone.parent.getWorldQuaternion(new T.Quaternion());bone.quaternion.copy(parent.invert().multiply(delta).multiply(world)).normalize();bone.updateWorldMatrix(false,true)};
 rotate(upper,B.clone().sub(A),elbow.clone().sub(A));fore.getWorldPosition(B);hand.getWorldPosition(C);rotate(fore,C.clone().sub(B),goal.clone().sub(B));
}
