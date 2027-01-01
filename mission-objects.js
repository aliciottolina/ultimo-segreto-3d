import {DESK_ACTIONS} from './desk-props-data.js?v=227';
import {RELAX_LAYOUT} from './relax-layout.js?v=221';
// Provisional collection targets for the first gameplay test.
// Replace these records when the personal objects have been agreed, leaving
// the gameplay, synchronization, interaction animations and delivery intact.
export const MISSION_OBJECTS=[
 {role:'alice',zone:'dive',id:'trial-01',name:'Scatolina lilla',color:0xb671c7,x:17.13,y:.531,z:14.80,ax:17.13,az:15.64,gesture:'read'},
 {role:'sofia',zone:'dive',id:'trial-02',name:'Scatolina arancio',color:0xd49765,x:2.55,y:1.245,z:13.12,ax:2.55,az:14.02,gesture:'coffee'},
 {role:'annalisa',zone:'hall',id:'trial-03',name:'Scatolina rossa',color:0xd86364,x:3.88,y:.141,z:13.40,ax:3.88,az:12.88,gesture:'dance'},
 {role:'michela',zone:'room4',id:'trial-04',name:'Scatolina rosa',color:0xe392c0,...RELAX_LAYOUT.missionBook,gesture:'read'},
 {role:'elisabetta',zone:'room3',id:'trial-05',name:'Scatolina viola',color:0x896eac,x:10,y:1.196,z:5.68,ax:10,az:6.62,gesture:'groom'},
 {role:'federica',zone:'room4',id:'trial-06',name:'Scatolina azzurra',color:0x70acbb,...RELAX_LAYOUT.missionCoffee,gesture:'read'},
 {role:'lou',zone:'boss',id:'trial-07',name:'Scatolina verde',color:0x80a888,x:14.83,y:1.098,z:8.85,ax:13.72,az:8.85,gesture:'phone'}
];
export const OBJECT_BY_ROLE=Object.fromEntries(MISSION_OBJECTS.map(o=>[o.role,o]));
export const GESTURES=[...DESK_ACTIONS,'coffee','type','mouse','phone','read','groom','dance','hug','wash','paper','pickup','deliver','shrug','kick','kicknpc','kickreact','search','umbrella','jacket','calculator','printer','press','cry','cheer','talk','insult','socialhug','defend'];
export const CARLA_POSITION={x:10,z:8.22};
export const SALARY_BUTTON_POSITION={x:12.75,z:9.00};
export const SALARY_SCENE_MS=37000;
export const MISSION_PREFIX={pickup:'obj:',delivery:'delivery:',button:'salary:button',final:'salary:second'};

