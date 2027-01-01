import {registeredArm,blendArmPose} from './arm-safety.js?v=229-arm';
import {DESK_PROPS} from './desk-props-data.js?v=227';
// In-world interaction timing. The visible object and both arm targets use
// the same phase, so the object cannot appear before the grasp or stay held
// after the animation has finished.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)};
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const key=(t,frames)=>{if(t<=frames[0][0])return frames[0][1];for(let i=1;i<frames.length;i++)if(t<=frames[i][0])return mix(frames[i-1][1],frames[i][1],ease(frames[i-1][0],frames[i][0],t));return frames.at(-1)[1];};
const pulse=(t,a,b,c)=>ease(a,b,t)*(1-ease(b,c,t));

export const INTERACTION_DURATION={coffee:4200,read:4750,phone:4400,umbrella:4700,jacket:4200,search:4100,paper:3200,pickup:2400,deliver:2400,type:3500,mouse:3300,calculator:3300,wash:3800,groom:3400,hug:3400,printer:3000,press:1800,dance:3400,shrug:2500,kick:3000,kicknpc:2900,kickreact:2900,cry:4400,cheer:3800,talk:4400,insult:4400,socialhug:5000,defend:4400,...Object.fromEntries(DESK_PROPS.map(p=>[p.action,p.duration]))};
export const CARRIED=new Set(['coffee','read','phone','umbrella','jacket','search','paper','pickup','deliver']);
export function interactionPose(action,t,y,anchor=[0,y-.28,.52],context={}){
 t=clamp(t,0,1);const [x,ay,z]=anchor,sw=Math.sin(t*Math.PI*12),two=['read','jacket','search','pickup','deliver'].includes(action);
 const lift=ease(.17,.37,t)*(1-ease(.74,.94,t)),grasp=ease(.08,.19,t)*(1-ease(.94,1,t));
 const reach=ease(0,.15,t)*(1-ease(.88,1,t));let left=null,right=null,rollLeft=0,rollRight=0,reachLeft=reach,reachRight=reach;
 const width=clamp(context.width??.22,.16,.29),restL=[-width-.07,y-.33,.11],restR=[width+.07,y-.33,.11];
 const rel=(side,xx,yy,zz)=>[side*xx,y+yy,zz];

 if(CARRIED.has(action)){
  let center=[0,y-.27,.40],span=.13;
  if(action==='coffee'){const sip=ease(.36,.51,t)*(1-ease(.62,.77,t));center=[.060,y+.07+.14*sip,.30-.08*sip];span=.07}
  if(action==='phone'){center=[width+.055,y+.12,.13];span=.055}
  if(action==='read'||action==='search'){center=[0,y-.19,.40];span=.145}
  if(action==='umbrella'){center=[.17,y+.11+.045*sw,.37];span=.06}
  if(action==='jacket'){center=[0,y-.07,.42];span=.25}
  if(action==='paper'){center=[.23,y+.15,.17+.18*Math.sin(t*8)];span=.035}
  if(action==='pickup'||action==='deliver'){center=[0,y-.25,.44];span=.12}
  const picked=action==='deliver'?1-ease(.18,.48,t):action==='pickup'?ease(.17,.37,t):lift;
  const from=[x,ay,z],p=mix(from,center,picked);
  if(two){left=[p[0]-.10-(span-.10)*picked,p[1],p[2]];right=[p[0]+.10+(span-.10)*picked,p[1],p[2]];}
  else right=[p[0]+(action==='coffee'?span:0),p[1],p[2]];
  if(action==='phone'){const explain=pulse(t,.38,.55,.72);left=rel(-1,width+.095,-.15,.22);reachLeft=reach*explain;}
  if(action==='read'||action==='search'){const page=pulse(t,.48,.60,.71);right[1]+=.065*page;right[0]-=.036*page;}
  rollLeft=action==='read'||action==='search'?.22:0;rollRight=action==='phone'?-.18:action==='coffee'?.12:action==='read'||action==='search'?.22:0;
  return {left,right,reach,grasp,lift,carry:true,center,span,two,rollLeft,rollRight,reachLeft,reachRight,toss:action==='paper'?ease(.46,.79,t):0};
 }
 if(action==='type'){left=[x-.14,ay+.045+.023*sw,z];right=[x+.14,ay+.045-.023*sw,z];rollLeft=-.18;rollRight=-.18}
 else if(action==='mouse'||action==='calculator'){right=[x+.025*Math.sin(t*12),ay+.055+Math.max(0,sw)*.024,z+.023*Math.cos(t*10)];rollRight=-.24}
 else if(action==='wash'){left=[x-.065,ay+.035+.026*sw,z];right=[x+.065,ay+.035-.026*sw,z+.03*sw]}
 else if(action==='hug'){left=[x-.23,Math.max(ay,y-.25),z-.04];right=[x+.23,Math.max(ay,y-.25),z-.04]}
 else if(action==='printer'||action==='press'){const press=pulse(t,.23,.47,.70);right=[x,ay+.15-.12*press,z];rollRight=-.12}
 else if(action==='kicknpc'||action==='kickreact'){const bang=pulse(t,.24,.48,.8);left=rel(-1,width+.13,-.13+.14*bang,.14);right=rel(1,width+.13,-.13+.19*bang,.14)}
 else if(action==='kick'){left=rel(-1,width+.13,-.13,.14);right=rel(1,width+.13,-.13,.14)}
 else if(action==='groom'){right=key(t,[[0,restR],[.25,rel(1,width+.02,.13,.12)],[.48,rel(1,width+.04,.19,.09)],[.65,rel(1,width+.025,.11,.14)],[1,restR]]);left=restL}
 else if(action==='dance'){
  left=key(t,[[0,restL],[.19,rel(-1,width+.17,-.05,.15)],[.34,rel(-1,width+.13,.15,.22)],[.50,rel(-1,width+.10,-.18,.24)],[.68,rel(-1,width+.19,.11,.12)],[.84,rel(-1,width+.08,-.13,.22)],[1,restL]]);
  right=key(t,[[0,restR],[.19,rel(1,width+.09,.15,.23)],[.34,rel(1,width+.17,-.12,.18)],[.50,rel(1,width+.13,.13,.21)],[.68,rel(1,width+.08,-.17,.30)],[.84,rel(1,width+.14,.12,.19)],[1,restR]]);
  rollLeft=.12*Math.sin(t*17);rollRight=-rollLeft;
 }
 else if(action==='cry'){
  left=key(t,[[0,restL],[.27,rel(-1,width*.72,.045,.24)],[.50,rel(-1,width*.70,.06,.24)],[.76,rel(-1,width*.75,.04,.22)],[1,restL]]);
  right=key(t,[[0,restR],[.18,rel(1,width*.75,.04,.24)],[.42,rel(1,width*.70,.06,.24)],[.65,rel(1,width*.72,.04,.25)],[.82,rel(1,.16,-.02,.23)],[1,restR]]);
  left[1]+=.014*Math.sin(t*30)*pulse(t,.24,.55,.86);right[1]-=.010*Math.sin(t*30)*pulse(t,.24,.55,.86);
 }
 else if(action==='cheer'){
  left=key(t,[[0,restL],[.18,rel(-1,width+.07,-.12,.24)],[.37,rel(-1,width+.12,.18,.22)],[.54,rel(-1,width+.12,.08,.23)],[.68,rel(-1,width+.13,.20,.23)],[.84,rel(-1,width+.11,-.04,.20)],[1,restL]]);
  right=key(t,[[0,restR],[.18,rel(1,width+.11,.18,.19)],[.37,rel(1,width+.13,.20,.22)],[.54,rel(1,width+.10,.12,.20)],[.68,rel(1,width+.14,.20,.23)],[.84,rel(1,width+.08,-.03,.22)],[1,restR]]);
 }
 else if(action==='talk'){
  // Natural turn-taking: one open hand explains, the other rests.
  const a=pulse(t,.10,.27,.45),b=pulse(t,.43,.59,.79),c=pulse(t,.72,.83,.94);
  left=rel(-1,width+.10,-.15,.29);right=rel(1,width+.10,-.07,.30);reachLeft=reach*Math.max(b,.48*c);reachRight=reach*Math.max(a,c);
  rollLeft=.25*b;rollRight=.25*Math.max(a,c);
 }
 else if(action==='insult'){
  const emphatic=Math.max(pulse(t,.19,.31,.43),pulse(t,.45,.58,.72),.58*pulse(t,.72,.81,.94));
  left=rel(-1,width+.08,-.26,.035);reachLeft=reach*.35*ease(.12,.25,t)*(1-ease(.82,.95,t));
  right=mix(rel(1,width+.07,-.20,.18),rel(1,width+.03,.04,.39),emphatic);rollRight=-.16;
 }
 else if(action==='defend'){
  const protest=pulse(t,.12,.34,.65),retort=pulse(t,.53,.73,.92);
  left=mix(restL,rel(-1,width+.13,-.03,.25),protest);right=mix(restR,rel(1,width+.12,.04,.32),Math.max(protest,retort));rollLeft=.18;rollRight=.18;
 }
 else if(action==='socialhug'){
  const open=key(t,[[0,[.0]],[.16,[1]],[.34,[.50]],[.69,[.40]],[.84,[.85]],[1,[0]]])[0];
  const close=ease(.21,.41,t)*(1-ease(.69,.85,t));
  const dist=clamp(Math.abs(z)-.20,.29,.43),otherY=clamp(ay-y,-.28,.08);
  const targetY=y+otherY-.15,span=width+.04+.12*open-.08*close;
  const midY=y-.19+otherY*close;
  left=mix(restL,[-span,midY,dist-.035*(1-close)],ease(.05,.20,t)*(1-ease(.84,.98,t)));
  right=mix(restR,[span,targetY-.12*(1-close),dist],ease(.05,.20,t)*(1-ease(.84,.98,t)));
  rollLeft=.12*close;rollRight=.12*close;
 }
 else if(action==='shrug'){left=rel(-1,width+.14,-.04,.24);right=rel(1,width+.14,-.04,.24);rollLeft=.30;rollRight=.30}

 return {left,right,reach,grasp:0,lift:0,carry:false,two:!!left&&!!right,rollLeft,rollRight,reachLeft,reachRight,toss:0};
}
// The rig's .L/.R names are anatomical. The game uses signed actor-local
// coordinates instead. Determine that coordinate from each real shoulder,
// not from the order/name of the bones (Rodin's L is actually positive X).
export function resolveInteractionSides(T,actor,chains){
 const valid=(chains||[]).filter(c=>c.upper&&c.fore&&c.hand);
 const sorted=valid.map(chain=>({chain,x:actor.worldToLocal(chain.upper.getWorldPosition(new T.Vector3())).x})).sort((a,b)=>a.x-b.x);
 if(sorted.length===2)return sorted.map((c,i)=>({...c.chain,side:i===0?-1:1}));
 return sorted.map(c=>({...c.chain,side:Math.sign(c.x)||c.chain.side||1}));
}
// Analytic two-bone IK with an anatomically outward elbow. Each target and
// pole is defined in actor coordinates; the source GLB and walk/sit clips are
// untouched. Shoulders, elbows and wrists keep their original bone lengths.
export function reachArm(T,actor,chain,localTarget,weight=1,wristRoll=0){
 const {upper,fore,hand}=chain||{};if(!upper||!fore||!hand||!localTarget||weight<.001)return;
 const safety=registeredArm(chain),basePose=safety?[upper.quaternion.clone(),fore.quaternion.clone(),hand.quaternion.clone()]:null;
 actor.updateWorldMatrix(true,false);
 const A=upper.getWorldPosition(new T.Vector3()),B=fore.getWorldPosition(new T.Vector3()),C=hand.getWorldPosition(new T.Vector3());
 const shoulder=actor.worldToLocal(A.clone()),side=Math.sign(shoulder.x)||chain.side||1;
 const localGoal=new T.Vector3(...localTarget);
 // Wrists can meet at the centre, but must never cross through the chest
 // to the opposite shoulder. The forearm remains in front of the torso.
 localGoal.x=side*Math.max(.035,side*localGoal.x);
 localGoal.z=Math.max(shoulder.z+.025,localGoal.z);
 const goal=actor.localToWorld(localGoal);if(!safety)goal.lerpVectors(C,goal,clamp(weight,0,1));
 const L=A.distanceTo(B),M=B.distanceTo(C);if(L<.01||M<.01)return;
 const rigged=upper.isBone&&fore.isBone,gesture=actor.userData.interaction?.action??'',faceGesture=['cry','groom','phone','coffee','mask','headset','mirror','snack'].includes(gesture);
 const maxFlex=safety?Math.min(1.63,safety.profile.elbow+.34):rigged?(faceGesture?2.05:1.88):2.30;
 const minReach=Math.sqrt(Math.max(.0001,L*L+M*M+2*L*M*Math.cos(maxFlex)));
 const dir=goal.clone().sub(A),d=clamp(dir.length(),Math.max(Math.abs(L-M)+.009,minReach),(L+M)*.95);
 if(dir.lengthSq()<1e-8)return;dir.normalize();goal.copy(A).addScaledVector(dir,d);
 const q=actor.getWorldQuaternion(new T.Quaternion());
 const along=(L*L-M*M+d*d)/(2*d),bend=Math.sqrt(Math.max(0,L*L-along*along));
 const base=A.clone().addScaledVector(dir,along);
 // Pick the bend plane that keeps the elbow on the same lateral side,
 // below/outside the shoulder, and avoids the impossible inside-torso bend.
 const neutral=B.clone().sub(A).normalize();
 // A single continuous bend plane avoids a jump between competing elbow
 // solutions. The pole follows the body, not the camera or viewing angle.
 const outward=new T.Vector3(side*.72,-1,.10).applyQuaternion(q).normalize();
 const pole=outward.clone().addScaledVector(dir,-outward.dot(dir));
 if(pole.lengthSq()<.001){pole.set(side,0,0).applyQuaternion(q);pole.addScaledVector(dir,-pole.dot(dir));}
 if(pole.lengthSq()<.00001)return;
 pole.normalize();
 const elbow=base.clone().addScaledVector(pole,bend);
 if(!elbow)return;
 // Native anatomical shoulder cone for every imported rig. A raised
 // wrist comes from elbow flexion and forward shoulder rotation, rather
 // than forcing the upper arm sideways and dragging the chest/sleeve.
 // Keep the approved bone lengths and allow realistic face-level reaches.
 if(rigged){
  const inv=q.clone().invert(),u=elbow.clone().sub(A).normalize().applyQuaternion(inv);
  const localGoalDir=goal.clone().sub(A).normalize().applyQuaternion(inv);
  const frontal=Math.max(0,u.z),lateral=Math.abs(u.x),above=Math.max(0,localGoalDir.y);
  const maxAngle=clamp(.69+.40*frontal/(frontal+lateral+.06)+.16*above,.69,1.17);
  const angle=Math.acos(clamp(-u.y,-1,1));
  // A tighter limit for the original Annalisa sleeves is retained, except
  // face-level gestures can lift a little further forward.
  const role=actor.userData.role??actor.userData.npc,fragile=['annalisa','carla','pau','mike','fra','mirko','cleaner1','cleaner2'].includes(role);
  const limit=actor.userData.role==='annalisa'?Math.min(maxAngle,faceGesture?.79:.69):fragile?Math.min(maxAngle,faceGesture?.94:.87):maxAngle;
  const start=limit-.20;
  if(angle>start){
   const safe=start+(limit-start)*Math.tanh((angle-start)/(limit-start));
   const flat=new T.Vector3(u.x,0,Math.max(-.12,u.z));
   if(flat.lengthSq()<1e-8)flat.set(side*.50,0,.8);
   flat.normalize();
   // An elbow must remain on its own side: soft cap on lateral flare.
   const cap=faceGesture?.74:.64;
   flat.x=clamp(flat.x,-cap,cap);
   flat.z=Math.max(.10,flat.z);
   flat.normalize();
   u.set(0,-Math.cos(safe),0).addScaledVector(flat,Math.sin(safe));
   elbow.copy(A).addScaledVector(u.applyQuaternion(q),L);
  }
  const upperAxis=elbow.clone().sub(A).normalize(),lowerAxis=goal.clone().sub(elbow).normalize();
  const flex=upperAxis.angleTo(lowerAxis),bounded=clamp(flex,.10,maxFlex);
  if(Math.abs(flex-bounded)>.0001){
   const toward=lowerAxis.clone().addScaledVector(upperAxis,-lowerAxis.dot(upperAxis));
   if(toward.lengthSq()<.0001)toward.set(0,0,1).applyQuaternion(q).addScaledVector(upperAxis,-new T.Vector3(0,0,1).applyQuaternion(q).dot(upperAxis));
   toward.normalize();lowerAxis.copy(upperAxis).multiplyScalar(Math.cos(bounded)).addScaledVector(toward,Math.sin(bounded));
  }
  goal.copy(elbow).addScaledVector(lowerAxis,M);
 }
 const bendNormal=elbow.clone().sub(A).cross(goal.clone().sub(elbow)).normalize();
 const originalUpper=B.clone().sub(A).normalize();
 const forward=new T.Vector3(0,0,1).applyQuaternion(q);
 const referenceNormal=originalUpper.clone().cross(forward).normalize();
 
 const rotate=(bone,from,to,twistWeight=0)=>{
  if(from.lengthSq()<1e-9||to.lengthSq()<1e-9)return;
  from.normalize();to.normalize();
  const delta=new T.Quaternion();
  if(from.dot(to)<-.9995){
   // The default shortest-arc fallback chooses different arbitrary axes
   // near 180 degrees. A common anatomical plane stops that wrist flip.
   const axis=bendNormal.clone().addScaledVector(from,-bendNormal.dot(from));
   if(axis.lengthSq()>1e-7)delta.setFromAxisAngle(axis.normalize(),Math.PI);
   else delta.setFromUnitVectors(from,to);
  }else delta.setFromUnitVectors(from,to);
  if(twistWeight&&referenceNormal.lengthSq()>.1&&bendNormal.lengthSq()>.1){
   const ref=referenceNormal.clone().applyQuaternion(delta);ref.addScaledVector(to,-ref.dot(to)).normalize();
   let want=bendNormal.clone().addScaledVector(to,-bendNormal.dot(to)).normalize();
   // The hinge plane is unsigned; choose the nearest direction instead of
   // flipping the sleeve and skin around the bone's long axis.
   if(want.dot(ref)<0)want.negate();
   const angle=Math.atan2(to.dot(ref.clone().cross(want)),clamp(ref.dot(want),-1,1));
   delta.premultiply(new T.Quaternion().setFromAxisAngle(to,clamp(angle,-.28,.28)*twistWeight*weight));
  }
  const world=bone.getWorldQuaternion(new T.Quaternion()),parent=bone.parent.getWorldQuaternion(new T.Quaternion());
  bone.quaternion.copy(parent.invert().multiply(delta).multiply(world)).normalize();bone.updateWorldMatrix(false,true);
 };
 rotate(upper,B.clone().sub(A),elbow.clone().sub(A),safety?0:upper.isBone?.10:0);fore.getWorldPosition(B);hand.getWorldPosition(C);rotate(fore,C.clone().sub(B),goal.clone().sub(B),safety?0:fore.isBone?.08:0);
 if(Math.abs(wristRoll)>.01){
  const axis=goal.clone().sub(B).normalize().applyQuaternion(hand.parent.getWorldQuaternion(new T.Quaternion()).invert());
  hand.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,clamp(wristRoll,-.20,.20)*side*(safety?1:weight))).normalize();hand.updateWorldMatrix(false,true);
 }
 if(safety)blendArmPose(T,chain,basePose,weight,!!(actor.userData.ambient?.seated||actor.userData.networkSeated||actor.userData.previousPoseAction==='sit'));
}
