// These six avatars use the original approved shaded GLBs, not the legacy substitutes.
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
export const APPROVED_AVATARS=Object.freeze({"alice":{"root":"./assets/crew/alice-v165/","parts":12,"bytes":15342924,"gzipBytes":10031257,"face":[0,1.696,0.148],"clearance":0.125,"rigSha256":"bb5e68db415f994123905400c875c0769179d5a892fd562e77c55e826ef349ff"},"sofia":{"root":"./assets/crew/sofia-v165/","parts":12,"bytes":15188592,"gzipBytes":9995826,"face":[0,1.692,0.154],"clearance":0.13,"rigSha256":"a013c7c25ffaa7aff6119bb535f43130cc83039e3f2af1fdda111f5281724765"},"elisabetta":{"root":"./assets/crew/elisabetta-v165/","parts":11,"bytes":13818500,"gzipBytes":9445291,"face":[0,1.705,0.16],"clearance":0.126,"rigSha256":"000f895ee7007a39252bf3ff8ac4be3a9fce25f4652a195007b2baca49af71ea"},"lou":{"root":"./assets/crew/lou-v165/","parts":12,"bytes":16655992,"gzipBytes":10582332,"face":[0,1.7,0.158],"clearance":0.13,"rigSha256":"a496fa212b766ee66ffea7c741b0d8be76cc35f8fe8dcddc2ed725879b25d169"},"michela":{"root":"./assets/crew/michela-v165/","parts":12,"bytes":15582548,"gzipBytes":10625274,"face":[0,1.693,0.157],"clearance":0.11,"rigSha256":"e2bfad4ba1243233f5e7bc4a49118d2c5c16b375439e3149e5e543ead5bf533f"},"pau":{"root":"./assets/managers/pau-v165/","parts":11,"bytes":15564424,"gzipBytes":9591797,"face":[0,1.695,0.16],"clearance":0.12,"rigSha256":"5e8dcdaf3e01c093614b9b241664ed9889a2501fd60eaa27322e117e23a8293b"},"carla":{"root":"./assets/managers/carla-v189/","parts":14,"bytes":19709632,"gzipBytes":12410073,"face":[0,1.505,0.126],"clearance":0.11799999999999998,"rigSha256":"5050f2f1d696655a8783131c5f6213133307d955d6ec1f02f6b28db55baf112c"}});
const cache=new Map(),pending=[];
let active=0;
function pump(){
 while(active<5&&pending.length){
  const job=pending.shift();active++;
  job.run().then(job.resolve,job.reject).finally(()=>{active--;pump();});
 }
}
function limited(run){return new Promise((resolve,reject)=>{pending.push({run,resolve,reject});pump();});}
async function fetchPart(url){
 let last;
 for(let attempt=0;attempt<3;attempt++){
  try{const response=await fetch(url);if(!response.ok)throw Error('HTTP '+response.status);return await response.arrayBuffer();}
  catch(e){last=e;if(attempt<2)await new Promise(r=>setTimeout(r,350*(attempt+1)));}
 }
 throw last;
}
export function loadApprovedAvatar(id){
 const a=APPROVED_AVATARS[id];
 if(!a)return Promise.reject(Error('Unknown approved avatar: '+id));
 if(!cache.has(id)){
  const loading=(async()=>{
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
  })();
  cache.set(id,loading.catch(e=>{cache.delete(id);throw e;}));
 }
 return cache.get(id);
}

