/**
 * DIVA CREW - experimental view-adaptive texture material.
 * Uses the real GLB mesh and its rest position, including skinned meshes.
 * This module does not replace or alter game movement, networking or voice.
 * Import THREE from the same Three.js version used by your project and pass it in.
 */
export async function makeDivaMaterial(THREE, mesh, meta, textureUrls) {
  const loader = new THREE.TextureLoader();
  const maps = await Promise.all(textureUrls.map(url => loader.loadAsync(url)));
  for (const map of maps) {
    map.colorSpace = THREE.SRGBColorSpace;
    map.flipY = true;
    map.anisotropy = 4;
  }
  const u = {
    divaMap0: {value:maps[0]}, divaMap1:{value:maps[0]},
    divaP0:{value:new THREE.Vector4()}, divaP1:{value:new THREE.Vector4()},
    divaY0:{value:0}, divaY1:{value:0}, divaBlend:{value:0},
    divaAmount:{value:1}
  };
  const original = mesh.material;
  const material = original.clone();
  // This preserves the standard material's skinning, shading and shadows.
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vDivaPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvDivaPosition = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vDivaPosition;
        uniform sampler2D divaMap0,divaMap1;
        uniform vec4 divaP0,divaP1;
        uniform float divaY0,divaY1,divaBlend,divaAmount;
        vec2 divaUV(vec4 v,float y){
          return vec2(dot(vDivaPosition.xz,v.xy)+v.z,vDivaPosition.y*v.w+y);
        }`)
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec4 c0=texture2D(divaMap0,divaUV(divaP0,divaY0));
        vec4 c1=texture2D(divaMap1,divaUV(divaP1,divaY1));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(c0,c1,divaBlend).rgb,divaAmount);`);
  };
  material.customProgramCacheKey = ()=>'diva-adaptive-v1';
  mesh.material = material;
  const cameraWorld = new THREE.Vector3(), local = new THREE.Vector3();
  function proj(view,idx) {
    const t=view.theta*Math.PI/180;
    u['divaMap'+idx].value=maps[view.sheet];
    u['divaP'+idx].value.set(Math.cos(t)*meta.scale*view.h/view.W,-Math.sin(t)*meta.scale*view.h/view.W,view.c/view.W,meta.scale*view.h/view.H);
    u['divaY'+idx].value=1-view.bottom/view.H+(meta.zmin+(meta.lo||0))*view.h/view.H;
  }
  function update(camera) {
    camera.getWorldPosition(cameraWorld);
    mesh.worldToLocal(local.copy(cameraWorld));
    const yaw=Math.atan2(local.x,local.z)*180/Math.PI;
    const elevation=Math.atan2(local.y-.5,Math.hypot(local.x,local.z));
    const best=meta.views.map(v=>({v,dist:Math.abs(((yaw-v.theta+540)%360+360)%360-180)})).sort((a,b)=>a.dist-b.dist);
    proj(best[0].v,0);proj(best[1].v,1);
    const ratio=best[0].dist/(best[0].dist+best[1].dist||1);
    u.divaBlend.value=ratio*ratio*(3-2*ratio);
    // Fall back gradually to fixed baked material for steep camera angles.
    u.divaAmount.value=1-Math.min(.85,Math.abs(elevation)*1.5);
  }
  function dispose() {mesh.material=original;material.dispose();maps.forEach(t=>t.dispose());}
  return {material,update,dispose};
}
