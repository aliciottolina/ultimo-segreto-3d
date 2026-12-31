import assert from 'node:assert/strict';
import {ELBOW_PATCHES,applyElbowPatch} from './elbow-patches.js';
import {gunzipSync} from 'node:zlib';
const names=['root','pelvis','spine','chest','neck','head','upperarm.L','forearm.L','hand.L','thigh.L','shin.L','foot.L','toe.L','upperarm.R','forearm.R','hand.R','thigh.R','shin.R','foot.R','toe.R'];
class Geometry{constructor(){this.attributes={};}setAttribute(k,v){this.attributes[k]=v;}setIndex(v){this.index=v;}}
class Attribute{constructor(array,itemSize,normalized=false){this.array=array;this.itemSize=itemSize;this.normalized=normalized;this.count=array.length/itemSize;}getComponent(i,k){return this.array[i*this.itemSize+k]/(this.normalized?255:1);}}
const T={BufferGeometry:Geometry,BufferAttribute:Attribute};
for(const [id,p] of Object.entries(ELBOW_PATCHES)){
 const bytes=gunzipSync(Buffer.from(p.data,'base64'));
 assert.equal(bytes.length,p.changed*12);
 let previous=-1;
 for(let k=0;k<p.changed;k++){
  const off=k*12,i=bytes.readUInt32LE(off);
  assert.ok(i>previous&&i<p.count);previous=i;
  assert.ok([...bytes.subarray(off+4,off+8)].every(i=>i<names.length));
  assert.equal([...bytes.subarray(off+8,off+12)].reduce((a,b)=>a+b,0),255);
 }
 const position={count:p.count,getY:()=>1.2},normal={},uv={},index={},source={attributes:{position,normal,uv,skinIndex:new Attribute(new Uint8Array(4*p.count),4),skinWeight:new Attribute(new Uint8Array(4*p.count).fill(0),4,true)},index,groups:[],drawRange:{start:0,count:Infinity},morphAttributes:{}};
 const body={geometry:source,skeleton:{bones:names.map(name=>({name}))}};
 assert.equal(await applyElbowPatch(T,body,id),true);
 assert.equal(body.geometry.attributes.position,position);assert.equal(body.geometry.attributes.normal,normal);assert.equal(body.geometry.attributes.uv,uv);assert.equal(body.geometry.index,index);
 assert.notEqual(body.geometry.attributes.skinWeight,source.attributes.skinWeight);
 for(let k=0;k<p.changed;k++){const off=k*12,i=bytes.readUInt32LE(off);assert.deepEqual([...body.geometry.attributes.skinWeight.array.subarray(i*4,i*4+4)],[...bytes.subarray(off+8,off+12)]);}
 const other={geometry:source,skeleton:body.skeleton};await applyElbowPatch(T,other,id);assert.equal(other.geometry,body.geometry,'shared geometry reuse');
}
assert.equal(await applyElbowPatch(T,{},'federica'),false);
await assert.rejects(()=>applyElbowPatch(T,{geometry:{attributes:{position:{count:1}}},skeleton:{bones:[]}},'alice'),/mismatch/);
console.log('Elbow patches: six original rigs, normalized weights, immutable geometry, cached instances, topology guards: OK');
