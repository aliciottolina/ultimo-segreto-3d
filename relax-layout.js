// Sala relax coordinates shared by the room mesh, mission objects, and finale.
// Keep the original room envelope, entrance, and walkable central aisle.
export const RELAX_LAYOUT={
 sofas:[
  {x:8.95,z:5.48,yaw:0,seats:7,spacing:.73,color:'#763350'},
  {x:5.65,z:8.02,yaw:Math.PI/2,seats:2,spacing:.76,color:'#a29a99'}
 ],
 table:{x:9.0,z:7.89,w:2.26,d:1.04},
 dining:{x:7.15,z:10.85,w:2.18,d:.94,chairXs:[6.60,7.70],chairZs:[9.76,11.94]},
 coffee:{x:13.48,z:5.17},microwave:{x:14.38,z:5.15},
 bar:{x:13.47,z:7.38,frontX:13.47,frontZ:8.48,w:2.02,d:.76},
 lamps:[{x:5.51,z:5.52},{x:12.0,z:4.65}],
 missionBook:{x:8.43,y:.61,z:7.89,ax:8.43,az:8.82},
 missionCoffee:{x:13.70,y:1.22,z:5.15,ax:13.70,az:6.20},
 guest3:{x:9.1,z:7.40}
};
// Roby works at his laptop until the salaries unlock his second job.
export const ROBY_STAGE={
 seat:{x:RELAX_LAYOUT.dining.chairXs[1],z:RELAX_LAYOUT.dining.chairZs[0],yaw:0,seated:true,kind:'laptop'},
 bar:{x:RELAX_LAYOUT.bar.x,z:RELAX_LAYOUT.bar.z-.69,yaw:0,seated:false,kind:'serve'},
 laptop:{x:RELAX_LAYOUT.dining.chairXs[1],z:RELAX_LAYOUT.dining.z-.26,y:.936}
};
// Local seat positions rotated with their actual piece of furniture.
export function sofaSpots(sofa){
 const cs=Math.cos(sofa.yaw),sn=Math.sin(sofa.yaw);
 return Array.from({length:sofa.seats},(_,i)=>{
 const dx=(i-(sofa.seats-1)/2)*sofa.spacing,front=.10,approach=.96;
 return {x:sofa.x+dx*cs+front*sn,z:sofa.z-dx*sn+front*cs,approachX:sofa.x+dx*cs+approach*sn,approachZ:sofa.z-dx*sn+approach*cs,heading:sofa.yaw};
 });
}
