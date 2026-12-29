// Pick a character using a few anatomical bounds, never its textured and
// skinned triangles. This avoids skinning tens of thousands of vertices on
// every mobile tap or camera-collision query.
export function worldPickMeshes(root,camera=false){
 const result=[];
 function walk(o){
  if(!o.visible||o.userData.city||o.userData.npc||o.userData.limbs||o.userData.aliceImported||o.userData.footContact||o.userData.interactionOutline||o.isSprite)return;
  if(o.isMesh&&(!camera||!o.material?.transparent)&&(!camera||!o.userData.interactionMesh))result.push(o);
  for(const child of o.children)walk(child);
 }
 for(const o of root.children)walk(o);return result;
}
export function cameraOccluders(T,root){
 root.updateMatrixWorld(true);
 const boxes=[];
 for(const mesh of worldPickMeshes(root,true)){
  const g=mesh.geometry;if(!g)continue;if(!g.boundingBox)g.computeBoundingBox();
  if(!g.boundingBox||g.boundingBox.isEmpty())continue;
  const bbox=g.boundingBox.clone().applyMatrix4(mesh.matrixWorld),size=bbox.getSize(new T.Vector3());
  // Small desktop objects do not warrant a retreating camera.
  if(size.x<.11&&size.y<.11&&size.z<.11)continue;
  // Merged materials for separate pieces of furniture can span most of the
  // office without being one solid wall. Do not treat those empty spans as
  // obstructing the entire dialogue view.
  if(mesh.userData.office&&!mesh.userData.wall&&size.x>4&&size.z>3&&size.y>.5)continue;
  boxes.push(bbox);
 }
 return boxes;
}
export function closestCameraObstacle(T,boxes,from,dir,far,near=.16){
 const ray=new T.Ray(from,dir),p=new T.Vector3();let best=far,found=false;
 for(const box of boxes){
  // If the focus lies in a furniture bound, it is not an intervening solid.
  // This is common at the edge of a desk or chair.
  if(box.containsPoint(from))continue;
  if(!ray.intersectBox(box,p))continue;
  const dist=p.distanceTo(from);if(dist>=near&&dist<best){best=dist;found=true;}
 }
 return found?best:Infinity;
}
export function actorFaceWorld(T,actor){
 if(actor.userData.aliceModel?.faceWorld)return actor.userData.aliceModel.faceWorld();
 if(actor.userData.faceRig?.head?.parent&&actor.userData.faceRig.head.visible&&actor.userData.faceRig.head.parent===actor)return actor.userData.faceRig.head.localToWorld(new T.Vector3(0,.05,.13));
 const h=actor.userData.aliceModel?.height??1.86;
 return actor.localToWorld(new T.Vector3(0,h-.19,.105));
}
export function pickActor(T,ray,actors,maxDistance=Infinity){
 let best=null,depth=maxDistance;
 for(const actor of actors){
  if(!actor?.parent||!actor.visible)continue;let visible=true;for(let p=actor.parent;p;p=p.parent)if(!p.visible){visible=false;break}if(!visible)continue;
  actor.updateWorldMatrix(true,false);
  const local=new T.Ray().copy(ray).applyMatrix4(actor.matrixWorld.clone().invert()),h=actor.userData.aliceModel?.height??1.86,manager=!!actor.userData.manager;
  const face=actor.worldToLocal(actorFaceWorld(T,actor).clone()),p=new T.Vector3();
  // Head and torso cover the rendered character even while gesturing.
  // A seated manager has no leg pick volume under the desk.
  const shapes=[
   new T.Sphere(face,manager?.25:.23),
   new T.Box3(new T.Vector3(-.34,Math.max(manager?h*.44:0,h*.36),-.23),new T.Vector3(.34,h*.84,.40))
  ];
  if(!manager)shapes.push(new T.Box3(new T.Vector3(-.25,.04,-.20),new T.Vector3(.25,h*.48,.30)));
  for(const shape of shapes){const hit=shape instanceof T.Sphere?local.intersectSphere(shape,p):local.intersectBox(shape,p);
   if(!hit)continue;const world=actor.localToWorld(p.clone()),distance=world.distanceTo(ray.origin);
   if(distance<depth){depth=distance;best={actor,distance};}
  }
 }
 return best;
}
