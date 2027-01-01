// Keep the full-detail approved rig for close interactions. A single worker
// prepares index-only LODs in the background, once per fitted source geometry.
const records=new WeakMap(),bindings=new WeakMap(),jobs=[];let worker=null,running=null,serial=0,unavailable=false;
function lightweight(T,source,indices){
 const g=new T.BufferGeometry();g.name=source.name+' (distance LOD)';
 for(const [name,attr] of Object.entries(source.attributes))g.setAttribute(name,attr);
 g.morphAttributes=source.morphAttributes;g.morphTargetsRelative=source.morphTargetsRelative;
 g.setIndex(new T.BufferAttribute(indices,1));g.boundingBox=source.boundingBox?.clone()??null;g.boundingSphere=source.boundingSphere?.clone()??null;
 return g;
}
function pump(){
 if(unavailable||running||!jobs.length)return;
 if(typeof Worker==='undefined'){unavailable=true;jobs.length=0;return;}
 try{
  if(!worker){
   worker=new Worker(new URL('./avatar-lod-worker.js?v=214',import.meta.url),{type:'module'});
   worker.onmessage=({data})=>{
    if(!running||data.id!==running.id)return;const job=running;running=null;
    try{if(!data.error){const {T,source,record}=job;record.levels=[source,lightweight(T,source,data.medium),lightweight(T,source,data.far)];record.ready=true;}}catch(e){console.warn('Avatar distance detail:',e);}
    setTimeout(pump,30);
   };
   worker.onerror=()=>{unavailable=true;running=null;jobs.length=0;worker?.terminate();worker=null;};
  }
  running=jobs.shift();const source=running.source,attributes=source.attributes,mesh={};
  for(const [to,from] of Object.entries({pos:'position',normal:'normal',uv:'uv',skin:'skinIndex',weight:'skinWeight'})){
   const a=attributes[from];if(a&&!a.isInterleavedBufferAttribute)mesh[to]=a.array.slice();
  }
  mesh.index=source.index.array.slice();
  worker.postMessage({id:running.id,mesh},Object.values(mesh).map(a=>a.buffer));
 }catch(e){console.warn('Avatar distance detail:',e);running=null;setTimeout(pump,100);}
}
export function registerAvatarLOD(T,mesh){
 if(!mesh?.isSkinnedMesh||bindings.has(mesh))return;
 const source=mesh.geometry;
 if(!source.index||source.index.count<90000||source.groups.length>1||source.attributes.position.isInterleavedBufferAttribute)return;
 let record=records.get(source);
 if(!record){record={levels:[source],ready:false};records.set(source,record);jobs.push({id:++serial,T,source,record});setTimeout(pump,0);}
 bindings.set(mesh,{record,level:0});
}
export function setAvatarLOD(mesh,level){
 const b=bindings.get(mesh);if(!b)return 0;level=b.record.ready?Math.max(0,Math.min(2,level|0)):0;
 if(b.level!==level){mesh.geometry=b.record.levels[level];b.level=level;}return level;
}
export function avatarLODLevel({pixels,protectedActor=false,mobile=false,pressure=false,relief=false,previous=0}){
 if(protectedActor)return 0;
 // Hysteresis keeps the index buffer stable at the threshold. In small
 // on-screen views all levels retain the original textures and proportions.
 const near=relief?480:pressure?(mobile?450:365):mobile?355:285;
 const far=relief?245:pressure?(mobile?235:185):mobile?190:145;
 if(previous===2&&pixels<far*1.12)return 2;
 if(pixels<far*.90)return 2;
 if(previous!==0&&pixels<near*1.12)return 1;
 return pixels<near*.90?1:0;
}
export function currentAvatarLOD(mesh){return bindings.get(mesh)?.level??0;}
