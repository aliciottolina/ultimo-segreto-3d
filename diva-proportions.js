// Set head-to-stature ratios against Michela without touching the original
// GLB mesh, facial features, atlas, topology or animation data. Uniform native
// head scaling uses the existing neck/hair skin-weight transition.
export const DIVA_HEAD_SCALE=Object.freeze({
 alice:1.15,sofia:1.065,annalisa:1,michela:1,elisabetta:1.075,federica:1,lou:1.055
});
export function applyDivaProportions(T,model,id,body){
 const factor=DIVA_HEAD_SCALE[id]??1;
 if(!body)model.traverse(o=>{if(o.isSkinnedMesh&&(!body||o.geometry.attributes.position.count>body.geometry.attributes.position.count))body=o;});
 if(!body)throw Error('Missing Diva rig: '+id);
 const geo=body.geometry;if(!geo.boundingBox)geo.computeBoundingBox();
 const {min,max}=geo.boundingBox,originalHeight=max.y-min.y;
 if(factor===1)return {factor,height:originalHeight*model.scale.y};
 const bone=body.skeleton.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')==='head');
 if(!bone)throw Error('Missing Diva head: '+id);
 const headIndex=body.skeleton.bones.indexOf(bone);
 const pivot=new T.Vector3().applyMatrix4(body.skeleton.boneInverses[headIndex].clone().invert()).applyMatrix4(body.bindMatrix.clone().invert());
 // Scale uniformly from the anatomical joint and keep the total world height
 // unchanged. The face anchor follows the real head transform automatically.
 const scaledHeight=originalHeight+(max.y-pivot.y)*(factor-1);
 const height=originalHeight*model.scale.y;
 bone.scale.multiplyScalar(factor);
 model.scale.multiplyScalar(originalHeight/scaledHeight);
 model.updateMatrixWorld(true);
 return {factor,height};
}
