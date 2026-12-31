// Desktop crowd scheduling: never change the approved mesh, material or rig.
// An urgent gesture, a newly visible actor or an expired pose is never deferred.
export function createPeerPoseBudget(limit=3){
 let used=0;
 return {
  reset(){used=0;},
  take({urgent=false,elapsed=0,moving=false}={}){
   const overdue=elapsed>=(moving?.085:.19);
   if(!urgent&&!overdue&&used>=limit)return false;
   used++;return true;
  },
  get used(){return used;}
 };
}

// Preserve real shadows on the nearest visible peers and dialogue subjects;
// other peers keep their existing low-cost shadow silhouettes and foot contacts.
export function selectDetailedPeerShadows(peers,limit=2){
 const exact=new Set(peers.filter(p=>p.protected).map(p=>p.actor));
 const candidates=peers.filter(p=>!p.protected&&p.visible&&p.distance<=(p.wasDetailed?4.6:4.2))
  .sort((a,b)=>(a.distance-(a.wasDetailed?.40:0))-(b.distance-(b.wasDetailed?.40:0)));
 for(const p of candidates){if(exact.size>=limit)break;exact.add(p.actor);}
 return exact;
}
export function crowdShadowInterval(tier,moving){
 return moving?(tier===0?480:340):(tier===0?650:480);
}
