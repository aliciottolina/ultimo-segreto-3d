// Custom straight, centre-parted hair and a slim oval face for the brunette.
// The hairstyle is a 3D sculpt attached to the existing head joint.
const fringeRemnants=new Set([55027,55028,55029,55030,55031,55032,55033,55603,55604,55605,55606,55607,55608,55609,55610,56143,56144,56145,56146,56147,56148,56149,56150,56600,56601,56602,56603,57058,57059,57060,57061,57062,57063,57064,57576,57577,57578,57579,57580,57581,57582,57584,58026,58027,58028,58029,58030,58494,58495,58496,58497,58498,58499,58500,58505,58506,58984,58985,58986,58987,58988,58989,58990,58991,58992,58993,59441,59442,59443,59444,59445,59446,59447,59456,59457,59458,59871,59872,59873,59874,59875,59876,59877,59878,59885,60342,60343,60344,60345,60346,60347,60348,60359,60360,60361,60363,60722,60724,60725,60726,60727,60728,60729,60730,60731,60744,60745,60746,61085,61086,61087,61088,61089,61090,61091,61092,61093,61094,61113,61114,61115,61116,61117,61118,61467,61468,61469,61470,61471,61472,61473,61474,61475,61476,61477,61478,61479,61480,61481,61482,61483,61506,61507,61508,61509,61510,61511,61512,61513,61514,61515,61516,61857,61858,61859,61860,61861,61862,61863,61864,61865,61866,61880,61881,61882,61883,61884,61885,61886,61887,62216,62217,62218,62219,62220,62221,62222,62223,62224,62225,62226,62248,62249,62691,62692,62693,62694,62695,62696,62697,62698,62699,62700,62701,62702,62703,62704,62705,62706,62707,62708,62709,62710,62711,62712,62713,62714,62715,62716,62717,62718,62719,62720,62721,62722,62723,62724,62725,62726,62727,62728,62729,62730,62731,62732,62733,62734,62735,62736,62737,62738,62739,62740,62741,62742,62743,62744,62745,62746,62747,62748,62749,62750,62751,62752,62753,62757,62758,62759,62760,62761,62763,62766,62768,62769,62770,62771,62773,62839,62840,62841,62842,62843,62844,62845,62846,62847,62848,62849,62850,62851,62852,63173,63174,63175,63176,63177,63178,63179,63180,63181,63182,63183,63515,63516,63517,63518,63519,63520,63521,63522,63852,63853,63854,63855,63856,63857,63858,64190,64191,64192,64193,64508,64509,64510,64511,64512,64513,64838,64839,64840,64841,64842,64843,64844,64845,64846,64847,64848,64849,64850,64851,64852,64853,65217,65218,65219,65220,65221,65222,65223,65224,65225,65226,65227,65573,65574,65575,65576,65577,65578,65579,65580,65581,65582,65583,65584,65943,65944,65945,65946,65947,65948,65949,65950,65951,65952,66289,66290,66292,66293,66294,66295,66296,66297,66298,66299,66300,66643,66644,66645,66646,66647,66648,66654,66655,66656,66657,67020,67021,67022,67023,67024,67029,67030,67031,67032,67033,67035,67036,67037,67406,67407,67478,67881]);
export function sculptCleaner2(T,g,hair){
 const p=g.attributes.position,ss=T.MathUtils.smoothstep;
 if(hair.length!==p.count)throw Error('Cleaner hair topology mismatch');
 const old=g.index.array,keep=[];
 const oldHair=i=>hair[i]||fringeRemnants.has(i)||p.getX(i)>.070&&p.getY(i)>1.743&&p.getZ(i)>.132;
 for(let i=0;i<old.length;i+=3){const a=old[i],b=old[i+1],c=old[i+2];if(!oldHair(a)&&!oldHair(b)&&!oldHair(c))keep.push(a,b,c);}
 g.setIndex(new T.BufferAttribute(new Uint32Array(keep),1));
 for(let i=0;i<p.count;i++){
  const ox=p.getX(i),oy=p.getY(i),oz=p.getZ(i),ax=Math.abs(ox);
  let x=ox,y=oy,z=oz;
  const t=ss(y,.20,.75)*(1-ss(y,1.30,1.49))*(1-ss(ax,.17,.32));x*=1-.09*t;z*=1-.05*t;
  // Upright head, slimmer jaw, a slightly longer face and a less prominent nose.
  const a=-.23*ss(oy,1.49,1.65),c=Math.cos(a),s=Math.sin(a),dx=x+.005,dy=y-1.63;
  x=c*dx-s*dy-.005;y=s*dx+c*dy+1.63;
  const head=ss(oy,1.52,1.60),jaw=ss(oy,1.54,1.60)*(1-ss(oy,1.66,1.74));
  const cheek=ss(oy,1.61,1.67)*(1-ss(oy,1.73,1.78)),front=ss(oz,.055,.14);
  x*=1-.035*head-.12*jaw-.035*cheek;
  y=1.69+(y-1.69)*(1+.065*head);
  const nose=Math.exp(-(((ox-.006)/.030)**2)-(((oy-1.662)/.05)**2))*ss(oz,.14,.196);
  z-=.014*nose;
  // A subtler, less upturned smile. Keep the native lips and eye topology.
  y-=.007*front*Math.exp(-(((oy-1.608)/.037)**2))*ss(ax,.028,.070)*(1-ss(ax,.083,.11));
  p.setXYZ(i,x,y,z);
 }
 p.needsUpdate=true;
}
export function straightHairGeometry(T){
 const N=144,K=48,vertices=[],colors=[],indices=[],color=new T.Color(),ss=T.MathUtils.smoothstep;
 const cx=.006,cz=.018,top=1.914,shoulder=1.337;
 for(let k=0;k<=K;k++)for(let j=0;j<=N;j++){
  const u=k/K,theta=2*Math.PI*j/N,phi=Math.atan2(Math.sin(theta),Math.cos(theta)),angle=Math.abs(phi);
  // A high centre part opens the forehead and falls to straight lengths on both sides.
  const sides=ss(angle,.61,1.39),hairline=1.821-.036*ss(angle,.06,.65);
  const tip=shoulder+.026*Math.cos(theta)+.009*Math.sin(theta*5)+.004*Math.sin(theta*15)+.003*Math.cos(theta*31);
  const bottom=T.MathUtils.lerp(hairline,tip,sides);
  const part=Math.exp(-((angle/.035)**2))*ss(u,.04,.32)*(1-ss(u,.80,1));
  const y=top-(top-bottom)*u-.005*part;
  const dome=y>=1.745?Math.sqrt(Math.max(0,1-((y-1.745)/(top-1.745))**2)):1;
  const lower=1-ss(y,1.33,1.60),end=ss(u,.89,1);
  const rx=(.157+.010*lower-.008*end)*dome,rz=(.198-.013*lower-.009*end)*dome;
  const grooves=(.0020*Math.sin(theta*57+.50*u)+.0009*Math.cos(theta*93-.2*u))*Math.sin(Math.PI*u)**.38;
  const arc=theta+.026*Math.sin(theta*2)*Math.sin(Math.PI*u);
  const x=cx+(rx+grooves)*Math.sin(arc),z=cz+(rz+grooves)*Math.cos(arc)-.027*lower;
  vertices.push(x,y,z);
  const tone=(.89+.065*Math.sin(theta*29+.6*u)+.027*Math.cos(theta*73+.4*u))*(.86+.16*ss(u,0,.33));
  color.setRGB(60*tone/255,36*tone/255,23*tone/255,T.SRGBColorSpace);colors.push(color.r*(1+.45*part),color.g*(1+.45*part),color.b*(1+.45*part));
 }
 for(let k=0;k<K;k++)for(let j=0;j<N;j++){const a=k*(N+1)+j,b=a+N+1;indices.push(a,b,a+1,a+1,b,b+1);}
 // Finished inner edge avoids an infinitesimally thin silhouette.
 const edge=vertices.length/3;
 for(let j=0;j<=N;j++){const i=3*(K*(N+1)+j);vertices.push(cx+(vertices[i]-cx)*.90,vertices[i+1]+.011,cz+(vertices[i+2]-cz)*.90);colors.push(colors[i]*.80,colors[i+1]*.80,colors[i+2]*.80);}
 for(let j=0;j<N;j++){const a=K*(N+1)+j,b=edge+j;indices.push(a,a+1,b,a+1,b+1,b);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
 const n=g.attributes.normal;for(let k=1;k<=K;k++){const a=k*(N+1),b=a+N,v=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}
 g.computeBoundingSphere();return g;
}
export function attachCleanerStraightHair(T,body){
 const h=body.skeleton.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'')==='head');if(!h)throw Error('Cleaner head joint missing');
 const geo=straightHairGeometry(T),mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:0,side:T.DoubleSide}));
 geo.applyMatrix4(body.bindMatrix.clone().premultiply(body.skeleton.boneInverses[body.skeleton.bones.indexOf(h)]));h.add(mesh);
 mesh.castShadow=true;mesh.receiveShadow=false;mesh.userData.aliceImported=true;mesh.userData.ownedStraightHair=true;return mesh;
}
