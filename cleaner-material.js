// The uploaded cleaner atlas is baked and was previously displayed only as
// full-bright emission. Reuse that exact texture as a diffuse surface, with a
// restrained emissive fill to preserve the original colors/face in shadow.
export function cleanerMaterial(T,material){
 const m=material.clone(),atlas=m.emissiveMap??m.map;
 if(atlas){m.map=atlas;m.emissiveMap=atlas;atlas.anisotropy=4;}
 m.color.setScalar(.78);m.emissive.setScalar(.22);m.emissiveIntensity=1;
 m.roughness=.91;m.metalness=0;m.envMapIntensity=.24;
 m.toneMapped=true;m.side=T.DoubleSide;
 m.opacity=1;m.transparent=false;m.depthWrite=true;m.alphaTest=0;
 m.needsUpdate=true;
 return m;
}
