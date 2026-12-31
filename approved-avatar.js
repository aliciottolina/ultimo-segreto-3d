// These six avatars use the original approved shaded GLBs, not the legacy substitutes.
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
export const APPROVED_AVATARS=Object.freeze({"alice":{"root":"./assets/crew/alice-v163/","parts":12,"bytes":17548352,"gzipBytes":10777977,"face":[0,1.696,0.148],"clearance":0.125,"rigSha256":"5688848422f84ac9cb6c29b7b6f52f7e3410d37ba99125b9fd44b69cb1402115"},"sofia":{"root":"./assets/crew/sofia-v163/","parts":13,"bytes":18542520,"gzipBytes":11448388,"face":[0,1.692,0.154],"clearance":0.13,"rigSha256":"a7aa4a0fa53bacd852ec93641bb097af7716e7b0ed78d8842f579824ebf76f99"},"elisabetta":{"root":"./assets/crew/elisabetta-v163/","parts":12,"bytes":16226280,"gzipBytes":10279335,"face":[0,1.705,0.16],"clearance":0.126,"rigSha256":"c797109275c6ec96ecbfeda7eab25828e0045b014e3c0603fb92172d9ffa5740"},"lou":{"root":"./assets/crew/lou-v163/","parts":13,"bytes":18941972,"gzipBytes":11525008,"face":[0,1.7,0.158],"clearance":0.13,"rigSha256":"63007a63a3663316c91505896a6e4489af710a669f572bfd940002306c439c68"},"michela":{"root":"./assets/crew/michela-v163/","parts":13,"bytes":17332164,"gzipBytes":11239079,"face":[0,1.693,0.157],"clearance":0.11,"rigSha256":"e5d838176bf6ab348752bb1814edd9d3be380fd9cdf0bc368ad5c2c48c7c5bef"},"pau":{"root":"./assets/managers/pau-v163/","parts":12,"bytes":17504068,"gzipBytes":10310567,"face":[0,1.695,0.16],"clearance":0.12,"rigSha256":"82fcbbb6bf0f7f4f858069a30aa4136b6b86bf7930887c1fae5ad41be5b5321b"}});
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
