// Lightweight, static doorway geometry. It uses the actual adjacent room's
// original coordinates and colours, but only a bounded entrance-area glimpse.
// Never instantiate a second full room, imported models, mirrors or skyline
// during a movement frame.
export const PORTAL_TRIANGLE_BUDGET=4800;
const normals={front:[0,1],back:[0,-1],left:[-1,0],right:[1,0]};
export const wrapAngle=v=>Math.atan2(Math.sin(v),Math.cos(v));
export function doorBasis(door){const [nx,nz]=normals[door.side];return {nx,nz,tx:nz,tz:-nx};}
export function localDoorCoordinates(door,x,z){const {nx,nz,tx,tz}=doorBasis(door),dx=x-(door.x-10),dz=z-(door.z-8.55);return {depth:dx*nx+dz*nz,lateral:dx*tx+dz*tz};}
export function doorwaySpawn(door,x,z,isValid){
 const {nx,nz,tx,tz}=doorBasis(door),cx=door.x-10,cz=door.z-8.55,k=localDoorCoordinates(door,x,z);
 const lateral=Math.max(-.35,Math.min(.35,k.lateral));
 // Complete the threshold crossing in clear floor space, not on the
 // collision margin or with an actor trapped halfway inside the jamb.
 for(const depth of [.58,.72,.90,1.10,1.35,1.65,2.0])for(const offset of [lateral,lateral*.5,0,.24,-.24]){
  const px=cx-nx*depth+tx*offset,pz=cz-nz*depth+tz*offset;if(isValid(px,pz))return {x:px,z:pz};
 }
 return null;
}
export function portalGeometryData(layout,door,budget=PORTAL_TRIANGLE_BUDGET){
 const {nx,nz,tx,tz}=doorBasis(door),cx=door.x,cz=door.z,candidates=[];
 const rawBatches=[layout.solid,layout.partition,layout.glass,layout.partitionGlass,layout.roof,...(layout.models||[]).map(m=>m.fallback),...(layout.props||[]).map(m=>m.raw)];
 for(let batch=0;batch<rawBatches.length;batch++){
  const raw=rawBatches[batch];if(!raw?.length)continue;
  for(let i=0;i<raw.length;i+=30){
   let loD=Infinity,hiD=-Infinity,loL=Infinity,hiL=-Infinity;
   for(const off of [0,10,20]){const x=raw[i+off]-cx,z=raw[i+off+2]-cz,depth=-(x*nx+z*nz),lat=x*tx+z*tz;loD=Math.min(loD,depth);hiD=Math.max(hiD,depth);loL=Math.min(loL,lat);hiL=Math.max(hiL,lat);}
   if(hiD<-.12||loD>6.8||loL>4.0||hiL< -4.0)continue;
   const ax=raw[i+10]-raw[i],ay=raw[i+11]-raw[i+1],az=raw[i+12]-raw[i+2],bx=raw[i+20]-raw[i],by=raw[i+21]-raw[i+1],bz=raw[i+22]-raw[i+2],
    vx=ay*bz-az*by,vy=az*bx-ax*bz,vz=ax*by-ay*bx,area=vx*vx+vy*vy+vz*vz;
   if(area<1e-18)continue;
   // Large architectural planes have priority. Detailed furniture near the
   // jamb follows; distant tiny triangles never consume the whole budget.
   const score=area/(1+Math.max(0,loD)*.15);
   candidates.push({raw,i,score,flip:vx*raw[i+3]+vy*raw[i+4]+vz*raw[i+5]<0});
  }
 }
 if(candidates.length>budget)candidates.sort((a,b)=>b.score-a.score);
 const chosen=candidates.slice(0,budget),position=new Float32Array(chosen.length*9),normal=new Float32Array(position.length),color=new Float32Array(position.length);
 const lin=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
 let k=0;
 for(const {raw,i,flip} of chosen){for(const off of flip?[0,20,10]:[0,10,20]){const j=i+off;position[k]=raw[j]-10;position[k+1]=raw[j+1];position[k+2]=raw[j+2]-8.55;normal[k]=raw[j+3];normal[k+1]=raw[j+4];normal[k+2]=raw[j+5];color[k]=lin(raw[j+6]);color[k+1]=lin(raw[j+7]);color[k+2]=lin(raw[j+8]);k+=3;}}
 return {position,normal,color,count:chosen.length};
}
