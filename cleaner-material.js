// Baked shaded original avatars: use their original atlas exactly like the
// playable avatars, with a small diffuse component to receive room lighting.
// No ACES remapping on an already shaded atlas; never use translucent skin.
export function cleanerMaterial(T,material){
 const m=material.clone(),atlas=m.emissiveMap??m.map;
 if(atlas){m.map=atlas;m.emissiveMap=atlas;atlas.anisotropy=4;}
 m.color.setScalar(.14);m.emissive.setScalar(.86);m.emissiveIntensity=1;
 m.roughness=.91;m.metalness=0;m.envMapIntensity=.08;
 m.toneMapped=false;m.side=T.DoubleSide;
 m.opacity=1;m.transparent=false;m.depthWrite=true;m.alphaTest=0;
 m.needsUpdate=true;
 return m;
}
