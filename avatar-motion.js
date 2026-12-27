// Adapt a baked walk cycle without changing its steps, hip motion or other clips.
// The shoulders retain the original contralateral timing. Elbows and wrists
// follow with a small phase lag, and their movement stays close to the relaxed
// resting pose instead of swinging rigidly.
export function softenWalkArms(T,walkClip,idleClip){
 if(!walkClip||!idleClip)return walkClip;
 const relaxed=walkClip.clone(),restByName=new Map(idleClip.tracks.map(t=>[t.name,t]));
 const rest=new T.Quaternion(),sample=new T.Quaternion(),output=new T.Quaternion();
 for(let i=0;i<relaxed.tracks.length;i++){
  const dst=relaxed.tracks[i],src=walkClip.tracks[i],idle=restByName.get(src.name);
  if(!idle||!src.name.endsWith('.quaternion')||src.getValueSize()!==4)continue;
  const name=src.name.slice(0,-11).toLowerCase().replace(/[^a-z0-9]/g,'');
  const shoulder=/upperarm[lr]$/.test(name),elbow=/forearm[lr]$/.test(name),wrist=/hand[lr]$/.test(name);
  if(!shoulder&&!elbow&&!wrist)continue;
  // Respect the original rig's axes and bend direction, irrespective of how
  // GLTFLoader sanitizes joint names. Preserve a little more elbow flexibility.
  const blend=shoulder?.58:elbow?.67:.30,delay=shoulder?0:elbow?.025:.055;
  const first=src.times[0],last=src.times[src.times.length-1],period=last-first;
  rest.fromArray(idle.values,0).normalize();
  const interpolant=src.createInterpolant(new Float32Array(4));
  for(let k=0;k<dst.times.length;k++){
   let time=dst.times[k];
   if(period>0&&delay>0)time=first+((time-first-delay*period)%period+period)%period;
   sample.fromArray(interpolant.evaluate(time)).normalize();
   output.copy(rest).slerp(sample,blend).normalize().toArray(dst.values,k*4);
  }
  // The source is a loop. Guarantee a seamless arm loop even if a loader
  // duplicated the endpoint with a different quaternion sign.
  if(dst.times.length>1&&period>0){
   const end=(dst.times.length-1)*4;
   for(let j=0;j<4;j++)dst.values[end+j]=dst.values[j];
  }
 }
 return relaxed;
}
