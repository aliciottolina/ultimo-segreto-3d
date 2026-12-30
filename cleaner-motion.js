// The two original meshes differ in width, reach and face height. Keep the
// equipment and gestures on their true hands, never inside either uniform.
export function cleanerMotionTargets(id,mode,phase,ground=0){
 const blonde=id==='cleaner1';
 if(mode==='clean'){
  const sway=Math.sin(phase*5.2)*.22;
  const bottom=[.13+sway,ground+.041,blonde?.79:.65],top=[-.045+sway*.12,blonde?1.54:1.52,blonde?.38:.28];
  const point=t=>bottom.map((v,i)=>v+(top[i]-v)*t);
  return {bottom,top,left:point(.96),right:point(.85)};
 }
 if(mode==='snack'){
  const bite=.5+.5*Math.sin(phase*4.4-1.6);
  return {bite,left:[-.32,1.30,.46],right:[.32-.19*bite,1.20+.57*bite,.43-.18*bite]};
 }
 if(mode==='dance'){
  const beat=phase*7.5,hand=side=>{const wave=.5+.5*Math.sin(beat+side*Math.PI*.5);return [side*(.29+.17*wave),1.37+.45*wave,.17+.14*(1-wave)];};
  return {beat,left:hand(-1),right:hand(1)};
 }
 return {};
}
