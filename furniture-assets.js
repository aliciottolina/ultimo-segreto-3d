import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';

// Small, offline-compatible GLBs with baked PBR textures. Procedural geometry
// remains the fallback if a model is unavailable, including in safe3d mode.
const catalog=new Map(),templates=new Map();
const files={'chair':'chair.glb','sofa':'sofa.glb','plant':'plant.glb','coffee-table':'coffee-table.glb'};
export async function loadFurniture(timeout=8000){
 const loader=new GLTFLoader(),settled=new Map();
 const jobs=Object.entries(files).map(async ([kind,file])=>{
  try{
   const gltf=await loader.loadAsync(new URL('./assets/furniture/'+file,import.meta.url).href);
   const scene=gltf.scene;scene.updateMatrixWorld(true);
   const bounds=new T.Box3().setFromObject(scene),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
   if(bounds.isEmpty()||![size.x,size.y,size.z].every(v=>Number.isFinite(v)&&v>.01))throw Error('Invalid furniture bounds: '+kind);
   scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(m.map)m.map.anisotropy=16;
    if(m.normalMap){m.normalMap.anisotropy=16;m.normalScale?.multiplyScalar(.78);}
    if(kind==='plant'){m.roughness=Math.max(m.roughness,.72);m.metalness=0;if(/leaves/i.test(m.name))m.side=T.DoubleSide;}
    if(kind==='sofa'){m.metalness=0;m.roughness=Math.max(.87,m.roughness);}
    m.envMapIntensity=kind==='chair'?.64:.42;
   }}});
   settled.set(kind,{scene,bounds,size,center});
  }catch(e){console.warn('Furniture fallback:',kind,e?.message??e);}
 });
 let timer;await Promise.race([Promise.all(jobs),new Promise(resolve=>{timer=setTimeout(resolve,timeout)})]);clearTimeout(timer);
 for(const [kind,model] of settled)catalog.set(kind,model);
 return new Set(catalog.keys());
}
function template(kind,col){
 const key=kind+'|'+(kind==='sofa'?col:'');
 if(templates.has(key))return templates.get(key);
 const a=catalog.get(kind);if(!a)return null;
 const scene=a.scene.clone(true);
 if(kind==='sofa'){
  const tint=new T.Color(col).lerp(new T.Color(0xffffff),.10);
  scene.traverse(o=>{if(o.isMesh){const recolor=m=>{const mat=m.clone();mat.color.copy(tint);mat.metalness=0;mat.roughness=.91;return mat;};o.material=Array.isArray(o.material)?o.material.map(recolor):recolor(o.material);}});
 }
 const center=new T.Group();center.add(scene);
 scene.position.set(kind==='plant'?0:-a.center.x,-a.bounds.min.y,kind==='plant'?0:-a.center.z);
 templates.set(key,center);return center;
}
export function makeFurniture(m){
 const a=catalog.get(m.kind),source=template(m.kind,m.col);if(!source||!a)return null;
 const root=new T.Group(),model=source.clone(true);
 root.name='Furniture:'+m.kind;root.userData.furniture=m.kind;
 root.position.set(m.x-10,.003,m.z-8.55);root.rotation.y=m.yaw||0;root.add(model);
 // Match the exact procedural furniture footprints and interaction seat heights.
 // Source seat tops were measured by vertical raycasts through the cushion.
 if(m.kind==='chair'){
  model.scale.set(.84/a.size.x,.587/.814,.80/a.size.z);root.rotation.y+=Math.PI;
 }else if(m.kind==='sofa'){
  model.scale.set(2.56/a.size.x,.587/.396,1.055/a.size.z);
 }else if(m.kind==='plant'){
  const k=m.size||1;model.scale.set(1.21*k,1.76*k,1.21*k);
  root.rotation.y+=(m.x*1.713+m.z*.931)%(Math.PI*2);
 }else if(m.kind==='coffee-table'){
  model.scale.set(m.d/a.size.x,(m.height-.003)/a.size.y,m.w/a.size.z);
  root.rotation.y+=Math.PI/2;
 }
 return root;
}
