import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const audit=JSON.parse(readFileSync(new URL('./avatar-v165-audit.json',import.meta.url)));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const game=readFileSync(new URL('./game.js',import.meta.url),'utf8');
const crew=readFileSync(new URL('./crew-avatar.js',import.meta.url),'utf8');
const managers=readFileSync(new URL('./manager-avatar.js',import.meta.url),'utf8');
const source=readFileSync(new URL('./approved-avatar.js',import.meta.url),'utf8');
const manifest=JSON.parse(source.match(/APPROVED_AVATARS=Object.freeze\((\{[^\n]+\})\);/)[1]);
assert.deepEqual(Object.keys(audit),['alice','sofia','elisabetta','lou','michela','pau']);
assert(!game.includes('attachAlice(T,actor)'));
assert(crew.includes("if(id==='alice')return attachAlice(T,actor)")&&crew.includes("if(id==='alice')return loadAlicePreview()"));
assert(game.includes('crew-avatar.js?v=170')&&game.includes('manager-avatar.js?v=168'));
assert(crew.includes('if(approvedDives.has(id))return loadApprovedAvatar(id)'));
assert(managers.includes("loadApprovedAvatar('pau')"));
for(const [id,a] of Object.entries(audit)){
 assert(a.topology.boundary<=6 && a.topology.nonmanifold===0 && a.topology.length<.004,id+' welded surface');
 const m=manifest[id];for(const k of Object.keys(m))assert.deepEqual(m[k],a[k],id+' manifest '+k);
 const gz=Buffer.concat(Array.from({length:a.parts},(_,i)=>readFileSync(new URL(a.root+'part-'+String(i).padStart(2,'0'),import.meta.url))));
 assert.equal(gz.length,a.gzipBytes);const glb=gunzipSync(gz);assert.equal(glb.length,a.bytes);assert.equal(sha(glb),a.rigSha256);
 assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(4),2);
 const jsonLength=glb.readUInt32LE(12);const j=JSON.parse(glb.toString('utf8',20,20+jsonLength));const bin=glb.subarray(28+jsonLength);
 assert(j.asset.generator.includes('locked original '+id+' face'));
 assert.deepEqual(j.animations.map(x=>x.name),['Idle','Walk','Sit']);
 assert.equal(j.skins[0].joints.length,20);
 const image=j.bufferViews[j.images[0].bufferView];assert.equal(sha(bin.subarray(image.byteOffset,image.byteOffset+image.byteLength)),a.textureSha256);
 const p=j.meshes[0].primitives[0],pos=j.accessors[p.attributes.POSITION],w=j.accessors[p.attributes.WEIGHTS_0],bones=j.accessors[p.attributes.JOINTS_0];
 assert.equal(j.accessors[p.indices].count/3,a.triangles);assert.equal(pos.count,a.vertices);assert.equal(w.count,pos.count);assert.equal(bones.count,pos.count);
 assert(w.normalized&&w.componentType===5121);assert.equal(bones.componentType,5121);
 const weights=j.bufferViews[w.bufferView].byteOffset;const indices=j.bufferViews[bones.bufferView].byteOffset;
 let rigid=0;
 for(let i=0;i<pos.count;i++){
  const k=4*i;let sum=0;for(let a=0;a<4;a++){sum+=bin[weights+k+a];assert(bin[indices+k+a]<20);}
  assert.equal(sum,255);if(bin[indices+k]===5&&bin[weights+k]===255)rigid++;
 }
 assert(rigid>=a.rigidFace,id+' facial rig');
 console.log('PASS',id,a.triangles+' triangles',a.headProtected+' original protected head positions',a.parts+' verified segments');
}
console.log('PASS all six original assets, model routing, texture hashes, and complete rig weights.');
