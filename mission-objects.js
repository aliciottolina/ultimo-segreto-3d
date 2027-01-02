import {DESK_ACTIONS} from './desk-props-data.js?v=227';
import {RELAX_LAYOUT} from './relax-layout.js?v=221';
// Approved objects share their coordinates with the multiplayer server.
// Remaining trial records will be replaced as Alice chooses their objects.
export const MISSION_OBJECTS=[
 {role:'alice',zone:'room4',id:'mission-pillow',kind:'pillow',name:'Cuscino',color:0xc2a4d8,x:7.41,y:.68,z:7.64,baseY:.595,ax:7.41,az:8.40,radius:.34,heldScale:1,pileScale:.27,gesture:'pickup'},
 {role:'sofia',zone:'dive',id:'mission-flower-plant',kind:'flowerplant',name:'Pianta',color:0x9b7ac4,x:.65,y:.90,z:7.8,baseY:0,ax:1.57,az:7.8,radius:.63,heldScale:.42,pileScale:.18,gesture:'pickup'},
 {role:'annalisa',zone:'hall',id:'trial-03',name:'Scatolina rossa',color:0xd86364,x:3.88,y:.141,z:13.40,ax:3.88,az:12.88,gesture:'dance'},
 {role:'michela',zone:'roaming',id:'mission-white-rabbit',kind:'rabbit',name:'Coniglietto',color:0xfff8f2,roaming:true,heldScale:1,pileScale:.25,worldScale:1.55,radius:.55,gesture:'pickup'},
 {role:'elisabetta',zone:'hall',id:'mission-garpez',kind:'woodleg',name:'Garpez',color:0x98633e,x:14.85,y:2.52,z:16.80,baseY:2.00,ax:14.85,az:15.65,yaw:Math.PI,radius:.62,heldScale:.64,pileScale:.27,gesture:'pickup'},
 {role:'federica',zone:'room4',id:'trial-06',name:'Scatolina azzurra',color:0x70acbb,...RELAX_LAYOUT.missionCoffee,gesture:'read'},
 {role:'lou',zone:'boss',id:'trial-07',name:'Scatolina verde',color:0x80a888,x:14.83,y:1.098,z:8.85,ax:13.72,az:8.85,gesture:'phone'}
];
export const OBJECT_BY_ROLE=Object.fromEntries(MISSION_OBJECTS.map(o=>[o.role,o]));
export const GESTURES=[...DESK_ACTIONS,'coffee','type','mouse','phone','read','groom','dance','hug','wash','paper','pickup','deliver','shrug','kick','kicknpc','kickreact','search','umbrella','jacket','calculator','printer','press','cry','cheer','talk','insult','socialhug','defend'];
export const CARLA_POSITION={x:10,z:8.22};
export const SALARY_BUTTON_POSITION={x:12.75,z:9.00};
export const SALARY_SCENE_MS=37000;
export const MISSION_PREFIX={pickup:'obj:',delivery:'delivery:',button:'salary:button',final:'salary:second'};

