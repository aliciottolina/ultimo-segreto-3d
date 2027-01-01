// Elbow volume preservation for native original skinned avatars.
// Local dual-quaternion blend on vertices influenced by both adjacent arm
// bones. Only the deformation changes; source positions, textures, UVs and
// topology are unchanged. Standard linear skinning remains everywhere else.
const nameOf = b => b.name.toLowerCase().replace(/[^a-z]/g,'');
const installed = new WeakSet();
const number = n => `${n}.0`;
const helpers = `
#ifdef USE_SKINNING
uniform float divaArmVolumeEnabled;
vec4 divaQMul(vec4 a, vec4 b) { return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz), a.w*b.w-dot(a.xyz,b.xyz)); }
vec3 divaQRotate(vec4 q, vec3 p) { return p+2.0*cross(q.xyz,cross(q.xyz,p)+q.w*p); }
vec4 divaRotation(mat4 m) {
 vec3 x=normalize(m[0].xyz), y=normalize(m[1].xyz), z=normalize(m[2].xyz);
 float tr=x.x+y.y+z.z;
 vec4 q;
 if(tr>0.0){float s=sqrt(max(1.0+tr,0.000001))*2.0;q=vec4((y.z-z.y)/s,(z.x-x.z)/s,(x.y-y.x)/s,.25*s);}
 else if(x.x>y.y && x.x>z.z){float s=sqrt(max(1.0+x.x-y.y-z.z,0.000001))*2.0;q=vec4(.25*s,(y.x+x.y)/s,(z.x+x.z)/s,(y.z-z.y)/s);}
 else if(y.y>z.z){float s=sqrt(max(1.0+y.y-x.x-z.z,0.000001))*2.0;q=vec4((y.x+x.y)/s,.25*s,(z.y+y.z)/s,(z.x-x.z)/s);}
 else {float s=sqrt(max(1.0+z.z-x.x-y.y,0.000001))*2.0;q=vec4((z.x+x.z)/s,(z.y+y.z)/s,.25*s,(x.y-y.x)/s);}
 return normalize(q);
}
void divaDQAdd(mat4 m, float w, vec4 ref, inout vec4 real, inout vec4 dual, inout float scale){
 if(w>0.00001){vec4 r=divaRotation(m);vec4 d=0.5*divaQMul(vec4(m[3].xyz,0.0),r);float k=dot(r,ref)<0.0?-w:w;real+=r*k;dual+=d*k;scale+=w*length(m[0].xyz);}
}
float divaJointWeight(float id){vec4 mask=1.0-step(vec4(0.1),abs(skinIndex-vec4(id)));return dot(mask,skinWeight);}
#endif
`;
function shaderFor(shader, indices, enabled){
 shader.uniforms.divaArmVolumeEnabled=enabled;
 const [ul,fl,ur,fr]=indices.map(number);
 const source=shader.vertexShader;
 if(!source.includes('#include <skinbase_vertex>')||!source.includes('#include <skinning_vertex>'))return;
 shader.vertexShader=source.replace('#include <skinning_pars_vertex>','#include <skinning_pars_vertex>\n'+helpers)
 .replace('#include <skinbase_vertex>',`#include <skinbase_vertex>
#ifdef USE_SKINNING
float divaUL=divaJointWeight(${ul}),divaFL=divaJointWeight(${fl}),divaUR=divaJointWeight(${ur}),divaFR=divaJointWeight(${fr});
// Correct only anatomical elbow blends, not shoulder, wrist, neck or face.
float divaMix=max(smoothstep(0.005,0.16,min(divaUL,divaFL))*smoothstep(0.60,0.94,divaUL+divaFL),smoothstep(0.005,0.16,min(divaUR,divaFR))*smoothstep(0.60,0.94,divaUR+divaFR));
divaMix*=divaArmVolumeEnabled;
vec4 divaReal=vec4(0.0,0.0,0.0,1.0),divaDual=vec4(0.0);float divaScale=1.0;
if(divaMix>0.0001){
 vec4 ref=divaRotation(skinWeight.x>=max(max(skinWeight.y,skinWeight.z),skinWeight.w)?boneMatX:(skinWeight.y>=max(skinWeight.z,skinWeight.w)?boneMatY:(skinWeight.z>=skinWeight.w?boneMatZ:boneMatW)));
 divaReal=vec4(0.0);divaScale=0.0;
 divaDQAdd(boneMatX,skinWeight.x,ref,divaReal,divaDual,divaScale);
 divaDQAdd(boneMatY,skinWeight.y,ref,divaReal,divaDual,divaScale);
 divaDQAdd(boneMatZ,skinWeight.z,ref,divaReal,divaDual,divaScale);
 divaDQAdd(boneMatW,skinWeight.w,ref,divaReal,divaDual,divaScale);
 divaScale/=max(dot(skinWeight,vec4(1.0)),0.00001);
 float norm=max(length(divaReal),0.00001);divaReal/=norm;divaDual/=norm;divaDual-=divaReal*dot(divaReal,divaDual);
}
#endif
`)
 .replace('#include <skinnormal_vertex>',`#ifdef USE_SKINNING
vec3 divaRestNormal=objectNormal;
#ifdef USE_TANGENT
vec3 divaRestTangent=objectTangent;
#endif
#endif
#include <skinnormal_vertex>
#ifdef USE_SKINNING
if(divaMix>0.0001){
 vec3 n=mat3(bindMatrixInverse)*divaQRotate(divaReal,mat3(bindMatrix)*divaRestNormal)*divaScale;
 objectNormal=mix(objectNormal,n,divaMix);
 #ifdef USE_TANGENT
 vec3 t=mat3(bindMatrixInverse)*divaQRotate(divaReal,mat3(bindMatrix)*divaRestTangent)*divaScale;
 objectTangent=mix(objectTangent,t,divaMix);
 #endif
}
#endif
`)
 .replace('#include <skinning_vertex>',`#ifdef USE_SKINNING
vec3 divaRestPosition=transformed;
#endif
#include <skinning_vertex>
#ifdef USE_SKINNING
if(divaMix>0.0001){vec3 p=(bindMatrix*vec4(divaRestPosition,1.0)).xyz;vec3 translation=2.0*divaQMul(divaDual,vec4(-divaReal.xyz,divaReal.w)).xyz;vec3 corrected=(bindMatrixInverse*vec4(divaQRotate(divaReal,p*divaScale)+translation,1.0)).xyz;transformed=mix(transformed,corrected,divaMix);}
#endif
`);
}
export function installArmVolume(T,mesh){
 if(!mesh?.isSkinnedMesh||installed.has(mesh))return false;
 const names=mesh.skeleton.bones.map(nameOf),indices=['upperarml','forearml','upperarmr','forearmr'].map(n=>names.indexOf(n));
 if(indices.some(i=>i<0))return false;
 const enabled={value:1};mesh.userData.armVolumeEnabled=enabled;
 function wrap(material){if(!material)return;const previous=material.onBeforeCompile,priorKey=material.customProgramCacheKey?.();material.onBeforeCompile=function(shader,renderer){previous?.call(this,shader,renderer);shaderFor(shader,indices,enabled);};material.customProgramCacheKey=()=> (priorKey||'')+'|diva-arm-volume-v1:'+indices.join(',');material.needsUpdate=true;}
 for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material])wrap(material);
 // Depth and distance use identical deformed positions, preventing detached
 // shadows from the preserved-volume skin in both directional and point light.
 mesh.customDepthMaterial=mesh.customDepthMaterial||new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:mesh.material.side});
 mesh.customDistanceMaterial=mesh.customDistanceMaterial||new T.MeshDistanceMaterial({side:mesh.material.side});
 wrap(mesh.customDepthMaterial);wrap(mesh.customDistanceMaterial);
 installed.add(mesh);return true;
}
