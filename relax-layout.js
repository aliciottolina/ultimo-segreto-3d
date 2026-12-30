// Sala relax coordinates shared by the room mesh, mission objects, and finale.
// Keep the original room envelope, entrance, and walkable central aisle.
export const RELAX_LAYOUT={
 sofas:[
  {x:7.05,z:9.60,yaw:Math.PI,seats:4,spacing:.72,color:'#a2ada6'},
  {x:4.48,z:7.22,yaw:Math.PI/2,seats:3,spacing:.72,color:'#a7aca6'}
 ],
 table:{x:7.05,z:7.40,w:1.65,d:.70},
 screen:{x:7.05,z:3.26,y:2.08,w:2.45,h:1.38},
 window:{lo:10.45,hi:15.65,y0:1.70,y1:4.30},
 dining:{x:13.70,z:10.90,w:2.18,d:.94,chairXs:[13.15,14.25],chairZs:[9.81,11.99]},
 coffee:{x:13.55,z:4.45},microwave:{x:14.45,z:4.45},
 bar:{x:13.80,z:7.05,frontX:13.80,frontZ:8.12,w:2.02,d:.76},
 lamps:[{x:4.04,z:4.65}],
 plants:[{x:4.00,z:12.70},{x:15.85,z:13.05}],
 missionBook:{x:6.62,y:.61,z:7.40,ax:6.62,az:8.24},
 missionCoffee:{x:13.77,y:1.22,z:4.45,ax:13.77,az:5.50},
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
