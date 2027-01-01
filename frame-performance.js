export function frameInterval({mobile=false,low=false,pressure=false,relief=false,tier=1,modal=false,cinematic=false}={}){
 if(modal&&!cinematic)return 100;
 if(low||relief||tier===0)return mobile?1000/30:1000/35;
 if(mobile)return pressure||cinematic?1000/30:1000/45;
 return pressure?1000/45:1000/60;
}
export function createFramePacer(){
 let elapsed=0,next=0;
 return {
  reset(){elapsed=0;next=0;},
  step(now,raw,interval){
   elapsed+=Math.max(0,Number.isFinite(raw)?raw:0);
   if(next&&now+2<next)return null;
   const dt=elapsed;elapsed=0;
   next=next?Math.max(now+interval*.25,next+interval):now+interval;
   return dt;
  }
 };
}
export function selectActorLOD({pixelHeight,local,companion,social,cinematic,mobile,pressure,relief,previous}){
 return {pixels:pixelHeight,protectedActor:!!(companion||social||cinematic||local&&pixelHeight>450),mobile,pressure,relief,previous};
}
