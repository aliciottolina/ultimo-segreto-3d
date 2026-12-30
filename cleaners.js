// Two named-by-role fictional cleaners follow a continuous, office-wide
// itinerary. Absolute office coordinates match the existing door layout.
const V=(zone,points,pause=-1)=>({zone,points,pause});
export const CLEANER_VISITS=[
 V('dive',[[10,17.1],[10,15.9],[10.5,12.5],[10.5,4.0],[5.5,4.0],[5.5,9.0],[5.5,12.5],[10,12.5],[10,17.1]],4),
 V('hall',[[5,0],[5,2.55],[0,2.55]]),
 V('room4',[[10,12.95],[10.5,11.4],[11.3,9.4],[11.3,7.35],[11.3,6.62],[11.9,6.6],[11.7,9.25],[10.5,11.4],[10,12.95]],4),
 V('hall',[[0,2.55],[2.25,2.55],[2.25,6.55],[0,6.55]]),
 V('boss',[[10,13.3],[10,11.7],[9.2,10.6],[9.2,8.7],[11.1,8.7],[11.1,11.7],[10,13.3]],4),
 V('hall',[[0,6.55],[2.25,6.55],[2.25,10.55],[0,10.55]]),
 V('carla',[[10,13.3],[10,11.7],[9.2,10.6],[9.2,8.7],[11.1,8.7],[11.1,11.7],[10,13.3]],4),
 V('hall',[[0,10.55],[2.25,10.55],[2.25,14.55],[0,14.55]]),
 V('room3',[[10,12.3],[10,11.0],[8.3,9.5],[8.45,7.3],[10,7.25],[10,10.8],[10,12.3]],3),
 V('hall',[[0,14.55],[3.6,14.55],[3.6,8.55],[11.35,8.55],[11.35,11.25],[11.35,8.55],[5,8.55],[5,0]],4)
];
const SPEED=.86,PAUSE=5.1;
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const lerp=(a,b,t)=>a+(b-a)*t;
const angle=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
const wrap=(v,m)=>((v%m)+m)%m;
const shortest=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const visits=CLEANER_VISITS.map(v=>{
 const markers=[0];for(let i=1;i<v.points.length;i++)markers.push(markers[i-1]+dist(v.points[i-1],v.points[i]));
 const length=markers.at(-1),pauseAt=v.pause<0?Infinity:markers[v.pause]/SPEED;
 return {...v,markers,length,pauseAt,duration:length/SPEED+(Number.isFinite(pauseAt)?PAUSE:0)};
});
export const CLEANER_CYCLE=visits.reduce((sum,v)=>sum+v.duration,0);
function along(v,s){
 let i=v.markers.findIndex((m,j)=>j>0&&m>=s);
 if(i<1)i=v.points.length-1;
 const a=v.points[i-1],b=v.points[i],fraction=(s-v.markers[i-1])/(v.markers[i]-v.markers[i-1]);
 return {x:lerp(a[0],b[0],fraction),z:lerp(a[1],b[1],fraction),heading:angle(a,b)};
}
export function sampleCleaner(id,seconds){
 const offset=id==='cleaner2'?CLEANER_CYCLE*.47:0,global=seconds+offset,cycle=Math.floor(global/CLEANER_CYCLE);
 let t=wrap(global,CLEANER_CYCLE),index=0;
 while(index<visits.length-1&&t>=visits[index].duration){t-=visits[index].duration;index++;}
 const v=visits[index],rest=t>=v.pauseAt&&t<v.pauseAt+PAUSE,at=rest?v.pauseAt:t-(t>=v.pauseAt+PAUSE?PAUSE:0),s=Math.min(v.length,at*SPEED);
 const pos=along(v,s),cart=along(v,s-.78),next=along(v,Math.min(v.length,s+.23)),prev=along(v,Math.max(0,s-.23));
 // Gentle heading around corners while the cart follows the exact path.
 const hd=dist([prev.x,prev.z],[next.x,next.z])>.0001?angle([prev.x,prev.z],[next.x,next.z]):pos.heading;
 return {zone:v.zone,x:pos.x,z:pos.z,heading:rest?pos.heading:hd,cartX:cart.x,cartZ:cart.z,cartHeading:cart.heading,mode:rest?(id==='cleaner1'?'snack':'dance'):'clean',event:rest?cycle+':'+index:null,phase:rest?t-v.pauseAt:at,distance:s};
}
