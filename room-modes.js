// Fixed room codes are intentionally separate database namespaces.
// Arbitrary existing private room codes continue working without test privileges.
export const TEST_ROOM='PROVA',FINAL_ROOM='DIVA';
export const isTestRoom=room=>room===TEST_ROOM;
export const validRoom=room=>typeof room==='string'&&(room===TEST_ROOM||room===FINAL_ROOM||/^[A-Z0-9]{6,12}$/.test(room));
export const TEST_ACTIONS=['collect-self','collect-all','deliver-all','pay','gossip','finale','film','simulate-on','simulate-off','stage','reset'];
// Spawn points verified against the real room collision map, away from doors.
export const TEST_STAGES={
 dive:{spawn:[10,13.60],crowd:[[3.65,15.5],[4.6,15.5],[5.55,15.5],[6.5,15.5],[13.15,15.5],[14.1,15.5],[15.05,15.5]]},
 hall:{spawn:[9.35,14.6],crowd:[[3.65,15.5],[4.6,15.5],[5.55,15.5],[11.25,15.5],[12.2,15.5],[13.15,15.5],[14.1,15.5]]},
 carla:{spawn:[10.05,10.8],crowd:[[5.3,11.7],[8.15,11.7],[9.1,11.7],[11,11.7],[11.95,11.7],[12.9,11.7],[13.85,11.7]]},
 boss:{spawn:[10.05,10.8],crowd:[[5.3,11.7],[8.15,11.7],[9.1,11.7],[11,11.7],[11.95,11.7],[12.9,11.7],[13.85,11.7]]},
 room3:{spawn:[9.75,9.8],crowd:[[6.9,10.7],[7.85,10.7],[8.8,10.7],[11.65,10.7],[12.6,10.7],[6.9,8.9],[7.85,8.9]]},
 room4:{spawn:[10.35,10.45],crowd:[[8.45,9.55],[9.4,9.55],[11.3,9.55],[12.25,9.55],[13.2,9.55],[11.3,11.35],[13.2,11.35]]}
};
export function simulatedPlayers(real,roles,state){
 if(!state?.simulated||!TEST_STAGES[state.zone])return [];
 const occupied=new Set(real.map(p=>p.role));
 return roles.flatMap((role,i)=>{if(occupied.has(role))return [];const [x,y]=TEST_STAGES[state.zone].crowd[i];return [{player_id:'sim-'+role,role,zone:state.zone,x,y,heading:Math.PI,action:'',simulated:true}]});
}
