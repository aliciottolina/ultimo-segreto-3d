// Indexed, rig-preserving screen-space LOD. No texture, skin weight or source
// position is rewritten: only edges within small cells are collapsed. Lock UV
// seams, do not connect separate surfaces, and keep close-ups on original mesh.
export function buildAvatarIndices({pos,normal,uv,skin,weight,index},quality=1){
 const n=pos.length/3, parent=new Uint32Array(n), cells=new Int32Array(n*3), locked=new Uint8Array(n), dominant=new Uint16Array(n), height={min:Infinity,max:-Infinity};
 for(let i=0;i<n;i++){parent[i]=i;height.min=Math.min(height.min,pos[i*3+1]);height.max=Math.max(height.max,pos[i*3+1]);}
 const h=Math.max(.4,height.max-height.min), seam=new Map();
 for(let i=0;i<n;i++){
  const p=i*3,u=i*2,j=i*4;
  const key=Math.round(pos[p]*1e5)+','+Math.round(pos[p+1]*1e5)+','+Math.round(pos[p+2]*1e5);
  const a=seam.get(key);
  if(a===undefined)seam.set(key,i);else{locked[i]=locked[a]=1;}
  if(skin&&weight){let b=0;for(let k=1;k<4;k++)if(weight[j+k]>weight[j+b])b=k;dominant[i]=skin[j+b];}
  const head=(pos[p+1]-height.min)/h>.765;
  // Fine cells for face/hair, larger for the body. The separate zones cannot
  // collapse into one another at the neck. Use only in smaller views.
  const size=h*(head?(quality===1?.0032:.0060):(quality===1?.0064:.0130));
  cells[p]=Math.floor(pos[p]/size)*2+Number(head);cells[p+1]=Math.floor(pos[p+1]/size);cells[p+2]=Math.floor(pos[p+2]/size);
 }
 seam.clear();
 const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 function merge(a,b){
  if(locked[a]||locked[b]||dominant[a]!==dominant[b])return;
  const p=a*3,q=b*3,u=a*2,v=b*2;
  if(cells[p]!==cells[q]||cells[p+1]!==cells[q+1]||cells[p+2]!==cells[q+2])return;
  if(normal&&normal[p]*normal[q]+normal[p+1]*normal[q+1]+normal[p+2]*normal[q+2]<.64)return;
  if(uv&&(Math.abs(uv[u]-uv[v])>.022||Math.abs(uv[u+1]-uv[v+1])>.022))return;
  a=root(a);b=root(b);if(a!==b)parent[Math.max(a,b)]=Math.min(a,b);
 }
 for(let i=0;i<index.length;i+=3){const a=index[i],b=index[i+1],c=index[i+2];merge(a,b);merge(b,c);merge(c,a);}
 const result=new Uint32Array(index.length);let k=0;
 for(let i=0;i<index.length;i+=3){const a=root(index[i]),b=root(index[i+1]),c=root(index[i+2]);if(a===b||b===c||c===a)continue;result[k++]=a;result[k++]=b;result[k++]=c;}
 return result.slice(0,k);
}
