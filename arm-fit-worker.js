import {repairArmStrain} from './repair-arm-weights.js?v=229-arm';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {fitArmWeights,prepareArmBlend} from './arm-volume.js?v=229-arm';
self.onmessage=({data})=>{
 try{
  const {id,attributes,index,indices,bindMatrix,boneInverses}=data,g=new T.BufferGeometry();
  for(const [name,a] of Object.entries(attributes))g.setAttribute(name,new T.BufferAttribute(a.array,a.itemSize,a.normalized));
  g.setIndex(new T.BufferAttribute(index,1));
  const mesh={geometry:g,bindMatrix:new T.Matrix4().fromArray(bindMatrix),skeleton:{bones:boneInverses.map(()=>({})),boneInverses:boneInverses.map(m=>new T.Matrix4().fromArray(m))},userData:{}};
  fitArmWeights(T,mesh,indices);repairArmStrain(T,mesh,indices);const geo=mesh.geometry,blend=prepareArmBlend(T,geo,indices,true).array,skinIndex=geo.attributes.skinIndex.array,skinWeight=geo.attributes.skinWeight.array;
  self.postMessage({id,blend,skinIndex,skinWeight,indexNormalized:geo.attributes.skinIndex.normalized,weightNormalized:geo.attributes.skinWeight.normalized},[blend.buffer,skinIndex.buffer,skinWeight.buffer]);
 }catch(e){self.postMessage({id:data.id,error:String(e)});}
};
