// The same cinematic can run in any room without navigating the player or
// touching mission state. Snapshot only scene-graph membership/visibility;
// the live collision map, target list and network identity remain untouched.
export function createSalaryStage(scene,origin,carla,pau,city){
 const rooms=[...new Set([origin,carla,pau])];
 const snapshot=o=>({o,parent:o.parent,visible:o.visible});
 const saved=rooms.map(snapshot),savedCity=city?snapshot(city):null;
 let closed=false;
 const restore=({o,parent,visible})=>{
  if(o.parent!==parent){o.removeFromParent();if(parent)parent.add(o);}
  o.visible=visible;
 };
 return {
  show(room){
   if(closed||!rooms.includes(room))return;
   for(const g of rooms)g.visible=g===room;
   if(room.parent!==scene)scene.add(room);
   if(city){room.add(city);city.visible=true;}
  },
  restore(){
   if(closed)return;closed=true;
   for(const record of saved)restore(record);
   if(savedCity)restore(savedCity);
  }
 };
}
