// Calibrated against the approved playable cast (roughly 2.09 scene units).
// Preserve individual silhouettes, height differences, facial mesh/UVs and rigs.
// Pau/Fra/Mike/Mirko already have sculpted stylized heads; re-fit the uniform head joint
// to the earlier world-space head heights instead of applying the former oversized multiplier.
export const NPC_PROPORTIONS=Object.freeze({
 carla:{height:2.08,head:1.10},pau:{height:2.12,head:.97},
 roby:{height:2.10,head:1.27},marta:{height:2.10,head:1.18},
 mike:{height:2.06,head:.90},fra:{height:2.15,head:.96},
 mirko:{height:2.10,head:.97},andre:{height:2.10,head:1.29},
 cleaner1:{height:2.12,head:1},cleaner2:{height:2.00,head:1}
});
export function applyNPCProportions(T,model,id,body){
 const cfg=NPC_PROPORTIONS[id];if(!cfg)return null;
 const geo=body.geometry;if(!geo.boundingBox)geo.computeBoundingBox();
 const {min,max}=geo.boundingBox,head=body.skeleton.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')==='head');
 if(!head)throw Error('Missing NPC head: '+id);
 const index=body.skeleton.bones.indexOf(head);
 const pivot=new T.Vector3().applyMatrix4(body.skeleton.boneInverses[index].clone().invert()).applyMatrix4(body.bindMatrix.clone().invert());
 // Scale the one native head joint uniformly, not the facial coordinates.
 // Rebalance the entire rig so the character's shoes-to-crown height stays
 // matched to the stage; seating IK is built only after the fit.
 const fittedHeight=max.y-min.y+(max.y-pivot.y)*(cfg.head-1);
 if(!Number.isFinite(fittedHeight)||fittedHeight<.5)throw Error('Invalid NPC size: '+id);
 head.scale.multiplyScalar(cfg.head);model.scale.setScalar(cfg.height/fittedHeight);
 model.updateMatrixWorld(true);
 return {height:cfg.height,factor:cfg.head};
}

