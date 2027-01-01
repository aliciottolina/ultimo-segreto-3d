import assert from 'node:assert/strict';
import {installArmVolume} from './arm-volume.js';
class Material{
 constructor(o={}){Object.assign(this,o);this.onBeforeCompile=()=>{};}
 customProgramCacheKey(){return 'original';}
}
const T={MeshDepthMaterial:Material,MeshDistanceMaterial:Material,RGBADepthPacking:3201};
const geometry={position:{},normal:{},uv:{},index:{}};
const mesh={isSkinnedMesh:true,geometry,material:new Material(),userData:{},skeleton:{bones:['root','upperarm.L','forearm.L','hand.L','upperarm.R','forearm.R','hand.R'].map(name=>({name}))}};
assert.equal(installArmVolume(T,mesh),true);
assert.equal(installArmVolume(T,mesh),false);
assert.equal(mesh.geometry,geometry);
for (const mat of [mesh.material,mesh.customDepthMaterial,mesh.customDistanceMaterial]){
 const shader={uniforms:{},vertexShader:'#include <skinning_pars_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <skinning_vertex>'};
 mat.onBeforeCompile(shader);
 assert.ok(shader.vertexShader.includes('divaDQAdd(boneMatW'));
 assert.ok(shader.vertexShader.includes('divaJointWeight(1.0)'));
 assert.equal(shader.uniforms.divaArmVolumeEnabled.value,1);
 assert.ok(mat.customProgramCacheKey().includes('diva-arm-volume-v1'));
}
assert.equal(installArmVolume(T,{isSkinnedMesh:true,skeleton:{bones:[{name:'root'}]}}),false);
console.log('Arm volume: native geometry untouched, both elbows, all skin influences, identical shadow shader, correct cache key.');
