// These six avatars use the original approved shaded GLBs, not the legacy substitutes.
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
export const APPROVED_AVATARS=Object.freeze({"alice":{"root":"./assets/crew/alice-v217/","parts":11,"bytes":14604696,"gzipBytes":9417595,"face":[0,1.696,0.148],"clearance":0.125,"rigSha256":"6ac573f3e2135c8ac4b1fecb1438d946e589464baf15a524ed399322a290c614"},"sofia":{"root":"./assets/crew/sofia-v165/","parts":12,"bytes":15188592,"gzipBytes":9995826,"face":[0,1.692,0.154],"clearance":0.13,"rigSha256":"a013c7c25ffaa7aff6119bb535f43130cc83039e3f2af1fdda111f5281724765"},"elisabetta":{"root":"./assets/crew/elisabetta-v165/","parts":11,"bytes":13818500,"gzipBytes":9445291,"face":[0,1.705,0.16],"clearance":0.126,"rigSha256":"000f895ee7007a39252bf3ff8ac4be3a9fce25f4652a195007b2baca49af71ea"},"lou":{"root":"./assets/crew/lou-v165/","parts":12,"bytes":16655992,"gzipBytes":10582332,"face":[0,1.7,0.158],"clearance":0.13,"rigSha256":"a496fa212b766ee66ffea7c741b0d8be76cc35f8fe8dcddc2ed725879b25d169"},"michela":{"root":"./assets/crew/michela-v165/","parts":12,"bytes":15582548,"gzipBytes":10625274,"face":[0,1.693,0.157],"clearance":0.11,"rigSha256":"e2bfad4ba1243233f5e7bc4a49118d2c5c16b375439e3149e5e543ead5bf533f"},"pau":{"root":"./assets/managers/pau-v202/","parts":16,"bytes":22045916,"gzipBytes":13682744,"face":[0,1.472,0.163],"clearance":0.115,"rigSha256":"a6f3ec8474d66a0022aebe3e66287831160c8e635735d2fd804e692ae74bc6f5"},"carla":{"root":"./assets/managers/carla-v189/","parts":14,"bytes":19709632,"gzipBytes":12410073,"face":[0,1.505,0.126],"clearance":0.11799999999999998,"rigSha256":"5050f2f1d696655a8783131c5f6213133307d955d6ec1f02f6b28db55baf112c"},"fra":{"root":"./assets/npcs/fra-v202/","parts":12,"bytes":15491036,"gzipBytes":10111073,"face":[0,1.485,0.175],"clearance":0.109,"rigSha256":"d65388d9a8e986a0cba4961361f9c060de57867bd751c0d763b92f17b13cdfb8"},"mike":{"root":"./assets/npcs/mike-v203/","parts":12,"bytes":14413632,"gzipBytes":10139220,"face":[0,1.475,0.203],"clearance":0.135,"rigSha256":"7c1c2cf19211caec67446f5bc6a6b52bf800d5af53cb42a50bb5c2e1877ff202"},"mirko":{"root":"./assets/npcs/mirko-v204/","parts":13,"bytes":15275132,"gzipBytes":11065158,"face":[0,1.531,0.176],"clearance":0.114,"rigSha256":"a763612c165ab609866beffcbe33f4f362f96936ad959b899a449ea1ad1c1648"},"annalisa":{"root":"./assets/crew/annalisa-v207/","parts":13,"bytes":17486292,"gzipBytes":11508027,"face":[0,1.415,0.195],"clearance":0.114,"rigSha256":"80b66d40b744851edecef61c9c61e610159694939ef79025d86f334ece900e37"},"cleaner1":{"root":"./assets/npcs/bionda-v217/","parts":12,"bytes":16375268,"gzipBytes":10667390,"face":[0,1.478,0.145],"clearance":0.12,"rigSha256":"b9d76a3d5b6c5ed86c88310e0983250491411ccc5a76d20daada5c188e79f8d5"},"cleaner2":{"root":"./assets/npcs/castana-v216/","parts":12,"bytes":16290140,"gzipBytes":10408218,"face":[0,1.505,0.165],"clearance":0.108,"rigSha256":"25d17c6bd1095be3f55c3165e666356b63fd2059049dc0133a1ac08c5b8881e4"},"roby":{"root":"./assets/npcs/roby-v213/","parts":13,"bytes":17243424,"gzipBytes":11400501,"face":[0,1.695,0.223],"clearance":0.145,"rigSha256":"39bca6f958aea91dea4dd6dbf842dd40737695b80685977b4f548762b368ae01"},"marta":{"root":"./assets/npcs/marta-v218/","parts":16,"bytes":20988748,"gzipBytes":13845768,"face":[0.012,1.59,0.243],"clearance":0.14,"rigSha256":"b28599e85e71c4d9333f140265287ff5d8bb8aad97919dfc23c66aac7e7931f8"}});
const cache=new Map(),pending=[],models=[];
const smallDevice=(globalThis.navigator?.maxTouchPoints||0)>0||globalThis.navigator?.hardwareConcurrency<=4;
let activeModels=0;
function pumpModels(){while(activeModels<(smallDevice?1:2)&&models.length){const job=models.shift();activeModels++;job.run().then(job.resolve,job.reject).finally(()=>{activeModels--;pumpModels();});}}
function limitedModel(run){return new Promise((resolve,reject)=>{models.push({run,resolve,reject});pumpModels();});}
let active=0;
function pump(){
 while(active<(smallDevice?3:5)&&pending.length){
  const job=pending.shift();active++;
  job.run().then(job.resolve,job.reject).finally(()=>{active--;pump();});
 }
}
function limited(run){return new Promise((resolve,reject)=>{pending.push({run,resolve,reject});pump();});}
async function fetchPart(url){
 let last;
 for(let attempt=0;attempt<3;attempt++){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
  try{const response=await fetch(url,{signal:controller.signal});if(!response.ok)throw Error('HTTP '+response.status);return await response.arrayBuffer();}
  catch(e){last=e;if(attempt<2)await new Promise(r=>setTimeout(r,350*(attempt+1)));}finally{clearTimeout(timeout);}
 }
 throw last;
}
export function loadApprovedAvatar(id){
 const a=APPROVED_AVATARS[id];
 if(!a)return Promise.reject(Error('Unknown approved avatar: '+id));
 if(!cache.has(id)){
  const loading=limitedModel(async()=>{
   const parts=[];
   // Each model gets a chance to download, instead of flooding the radio with all 75 segments at once.
   let next=0;
   await Promise.all(Array.from({length:3},async()=>{
    while(next<a.parts){const i=next++,url=new URL(a.root+'part-'+String(i).padStart(2,'0'),import.meta.url);
     parts[i]=await limited(()=>fetchPart(url));}
   }));
   if(parts.reduce((n,p)=>n+p.byteLength,0)!==a.gzipBytes)throw Error('Incomplete approved avatar: '+id);
   const glb=await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   if(glb.byteLength!==a.bytes||new DataView(glb).getUint32(0,true)!==0x46546c67)throw Error('Invalid original GLB: '+id);
   if(globalThis.crypto?.subtle){
    const sum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',glb)),b=>b.toString(16).padStart(2,'0')).join('');
    if(sum!==a.rigSha256)throw Error('Wrong approved avatar checksum: '+id);
   }
   const gltf=await new GLTFLoader().parseAsync(glb,new URL('./assets/',import.meta.url).href);
   const doc=gltf.parser?.json;
   if(!doc?.asset?.generator?.includes('locked original '+id+' face')||!doc.skins?.length||!['Idle','Walk','Sit'].every(name=>gltf.animations.some(c=>c.name===name)))throw Error('Wrong approved avatar rig: '+id);
   return gltf;
  });
  cache.set(id,loading.catch(e=>{cache.delete(id);throw e;}));
 }
 return cache.get(id);
}


