import {buildAvatarIndices} from './avatar-lod-core.js?v=214';
self.onmessage=({data})=>{
 try{const medium=buildAvatarIndices(data.mesh,1),far=buildAvatarIndices(data.mesh,2);self.postMessage({id:data.id,medium,far},[medium.buffer,far.buffer]);}
 catch(e){self.postMessage({id:data.id,error:String(e)});}
};
