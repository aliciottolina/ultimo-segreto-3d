// Provisional collection targets for the first gameplay test.
// Replace these records when the personal objects have been agreed, leaving
// the gameplay, synchronization, interaction animations and delivery intact.
export const MISSION_OBJECTS=[
 {role:'alice',zone:'dive',id:'trial-01',name:'Scatolina lilla',color:0xb671c7,x:16.68,y:.61,z:12.03,ax:15.85,az:11.05,gesture:'read'},
 {role:'sofia',zone:'dive',id:'trial-02',name:'Scatolina arancio',color:0xd49765,x:2.55,y:1.24,z:13.12,ax:2.55,az:14.02,gesture:'coffee'},
 {role:'annalisa',zone:'hall',id:'trial-03',name:'Scatolina rossa',color:0xd86364,x:3.88,y:.23,z:13.40,ax:3.88,az:12.88,gesture:'dance'},
 {role:'michela',zone:'room4',id:'trial-04',name:'Scatolina rosa',color:0xe392c0,x:10.20,y:.65,z:8.29,ax:10.20,az:9.33,gesture:'read'},
 {role:'elisabetta',zone:'room3',id:'trial-05',name:'Scatolina viola',color:0x896eac,x:10,y:1.27,z:5.68,ax:10,az:6.62,gesture:'groom'},
 {role:'federica',zone:'room4',id:'trial-06',name:'Scatolina azzurra',color:0x70acbb,x:6.37,y:1.17,z:10.85,ax:7.78,az:10.85,gesture:'read'},
 {role:'lou',zone:'boss',id:'trial-07',name:'Scatolina verde',color:0x80a888,x:14.83,y:1.12,z:8.85,ax:13.72,az:8.85,gesture:'phone'}
];
export const OBJECT_BY_ROLE=Object.fromEntries(MISSION_OBJECTS.map(o=>[o.role,o]));
export const GESTURES=['coffee','type','mouse','phone','read','groom','dance','hug','wash','paper','pickup','deliver','shrug','kick','search','umbrella','jacket','calculator','printer','press','cry','cheer','talk','insult','socialhug','defend'];
export const CARLA_POSITION={x:10,z:8.22};
export const SALARY_BUTTON_POSITION={x:12.75,z:10.15};
export const SALARY_SCENE_MS=16750;
export const MISSION_PREFIX={pickup:'obj:',delivery:'delivery:',button:'salary:button',final:'salary:second'};

