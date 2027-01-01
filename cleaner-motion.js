// The two original meshes differ in width, reach and face height. Keep the
// equipment and gestures on their true hands, never inside either uniform.
export function cleanerMotionTargets(id,mode,phase,ground=0){
 const blonde=id==='cleaner1',size=blonde?1:1.12/1.25;
 if(mode==='clean'){
  const sway=Math.sin(phase*3.4)*.10;
  if(blonde){
   // A wider diagonal sweep for the robust source sculpt. Both wrists
   // use distinct grip points; neither forearm folds into the chest.
   const bottom=[1.23+sway,ground+.041,.48],top=[-.25+sway*.12,1.77,.35];
   const point=t=>bottom.map((v,i)=>v+(top[i]-v)*t);
   return {bottom,top,left:point(.94),right:point(.70)};
  }
  // A diagonal shaft with two separated grips. The hand targets stay in
  // front of each cleaner's actual torso rather than overlapping at center.
  const bottom=[(.69+sway)*size,ground+.041,(blonde?.76:.60)*size],top=[(-.09+sway*.12)*size,1.62*size,(blonde?.36:.25)*size];
  const point=t=>bottom.map((v,i)=>v+(top[i]-v)*t);
  return {bottom,top,left:point(.94),right:point(.82)};
 }
 if(mode==='snack'){
  const bite=.5+.5*Math.sin(phase*4.4-1.6);
  return {bite,left:[-.32,1.30,.46],right:[.32-.19*bite,1.20+.57*bite,.43-.18*bite]};
 }
 if(mode==='dance'){
  const beat=phase*7.5,hand=side=>{const wave=.5+.5*Math.sin(beat+side*Math.PI*.5);return [side*(.29+.17*wave),1.37+.45*wave,.17+.14*(1-wave)];};
  return {beat,left:hand(-1).map(v=>v*size),right:hand(1).map(v=>v*size)};
 }
 return {};
}
