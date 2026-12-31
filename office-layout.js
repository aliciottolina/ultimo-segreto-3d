import {OFFICE_DOORS, ROOM_SIZES, STANDARD_DOOR} from './data.js?v=162';
// Shared placement for the Dive lounge table and its interactive objects.
export const DIVE_RELAX_TABLE={x:17,z:14.95,w:1.2,d:.6,mug:{dx:.28,dz:.07},book:{dx:-.22,dz:0}};
import {RELAX_LAYOUT} from './relax-layout.js?v=166';
export {RELAX_LAYOUT};
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
function color(s){if(Array.isArray(s))return s;return [parseInt(s.slice(1,3),16)/255,parseInt(s.slice(3,5),16)/255,parseInt(s.slice(5,7),16)/255]}
let roofStart=0,roofEnd=0,partition=[],partitionGlass=[],rugSurfaces=[],modelPlacements=[],propPlacements=[];
function markProp(id,start){propPlacements.push({id,start,end:data.length});}
let data=[],glassData=[],corridorData=[],obstacles=[],worldLabels=[],lights=[],shadowPoints=[];
function V(p,n,col,m=0){data.push(...p,...n,...color(col),m)}
function tri(a,b,c,col,m=0,n=null){n=n||unit(cross(sub(b,a),sub(c,a)));V(a,n,col,m);V(b,n,col,m);V(c,n,col,m)}
function quad(a,b,c,d,col,m=0,n=null){tri(a,b,c,col,m,n);tri(a,c,d,col,m,n)}
// Smooth bevels on usable furniture: rounded geometry with analytic normals.
function roundedFurniture(x,y,z,w,h,d,col,mat){
 const dims=[w/2,h/2,d/2],center=[x,y,z],r=Math.min(.055,w*.21,h*.21,d*.21),inner=dims.map(v=>v-r);
 const grid=dims.map((v,i)=>[-v,-inner[i],inner[i],v]);
 const P=(axis,sign,i,j)=>{let q=[0,0,0];q[axis]=sign*dims[axis];q[(axis+1)%3]=grid[(axis+1)%3][i];q[(axis+2)%3]=grid[(axis+2)%3][j];let base=q.map((v,k)=>Math.max(-inner[k],Math.min(inner[k],v))),n=unit(sub(q,base));return {p:add(center,add(base,mul(n,r))),n}};
 for(let axis=0;axis<3;axis++)for(const sign of [-1,1])for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  const pts=[P(axis,sign,i,j),P(axis,sign,i+1,j),P(axis,sign,i+1,j+1),P(axis,sign,i,j+1)];for(const k of [0,1,2,0,2,3])V(pts[k].p,pts[k].n,col,mat)
 }
}
// Proper padded furniture: controlled round-corner rectangular upholstery
// with analytic smooth normals, independently sized bevels and fabric seams.
function softBox(x,y,z,w,h,d,col,mat=2,radius=.07){
 const half=[w/2,h/2,d/2],bevel=Math.min(radius,...half.map(q=>q*.92)),inner=half.map(q=>q-bevel),center=[x,y,z];
 const grid=half.map((q,i)=>[-q,-inner[i]-bevel*.50,-inner[i],inner[i],inner[i]+bevel*.50,q]);
 function point(axis,sign,i,j){const q=[0,0,0];q[axis]=sign*half[axis];q[(axis+1)%3]=grid[(axis+1)%3][i];q[(axis+2)%3]=grid[(axis+2)%3][j];const core=q.map((v,k)=>Math.max(-inner[k],Math.min(inner[k],v))),n=unit(sub(q,core));return {p:add(center,add(core,mul(n,bevel))),n};}
 for(let axis=0;axis<3;axis++)for(const sign of [-1,1])for(let i=0;i<5;i++)for(let j=0;j<5;j++){const v=[point(axis,sign,i,j),point(axis,sign,i+1,j),point(axis,sign,i+1,j+1),point(axis,sign,i,j+1)];for(const k of [0,1,2,0,2,3])V(v[k].p,v[k].n,col,mat);}
}
function tint(col,amount){return color(col).map(v=>Math.max(0,Math.min(1,v*amount)));}
function tiltBatchX(from,y,z,angle){const c=Math.cos(angle),q=Math.sin(angle);for(let i=from;i<data.length;i+=10){let yy=data[i+1]-y,zz=data[i+2]-z,ny=data[i+4],nz=data[i+5];data[i+1]=y+yy*c-zz*q;data[i+2]=z+yy*q+zz*c;data[i+4]=ny*c-nz*q;data[i+5]=ny*q+nz*c;}}
function tiltBatchZ(from,x,y,angle){const c=Math.cos(angle),q=Math.sin(angle);for(let i=from;i<data.length;i+=10){let xx=data[i]-x,yy=data[i+1]-y,nx=data[i+3],ny=data[i+4];data[i]=x+xx*c-yy*q;data[i+1]=y+xx*q+yy*c;data[i+3]=nx*c-ny*q;data[i+4]=nx*q+ny*c;}}
// A real bound carpet has a narrow raised edge and inset woven border.
// This is visual only: the original rug collision/height data are untouched.
function rugBinding(x,y,z,w,d,col){if(w<.55||d<.55)return;const y1=y+.0012,edge=.04,inset=.085,shade=tint(col,.73),light=tint(col,1.12);const strip=(a,b,c,e,t)=>quad([a,y1,c],[b,y1,c],[b,y1,e],[a,y1,e],t,7,[0,1,0]);const l=x-w/2,r=x+w/2,f=z-d/2,g=z+d/2;strip(l,r,f,f+edge,shade);strip(l,r,g-edge,g,shade);strip(l,l+edge,f+edge,g-edge,shade);strip(r-edge,r,f+edge,g-edge,shade);strip(l+inset,r-inset,f+inset,f+inset+.018,light);strip(l+inset,r-inset,g-inset-.018,g-inset,light);strip(l+inset,l+inset+.018,f+inset+.018,g-inset-.018,light);strip(r-inset-.018,r-inset,f+inset+.018,g-inset-.018,light);}
function box(x,y,z,w,h,d,col,mat=0){if(mat===7){rugSurfaces.push({x,z,w,d,y:y+h/2});rugBinding(x,y+h/2,z,w,d,col);}if(y>.12&&y<2.2&&x>.4&&x<19.6&&z>.4&&z<16.7&&Math.min(w,h,d)>.085&&Math.max(w,h,d)<4.5&&mat!==4){roundedFurniture(x,y,z,w,h,d,col,mat);return}let a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,g=z+d/2;
quad([a,c,g],[b,c,g],[b,e,g],[a,e,g],col,mat,[0,0,1]);quad([b,c,f],[a,c,f],[a,e,f],[b,e,f],col,mat,[0,0,-1]);
quad([a,c,f],[a,c,g],[a,e,g],[a,e,f],col,mat,[-1,0,0]);quad([b,c,g],[b,c,f],[b,e,f],[b,e,g],col,mat,[1,0,0]);
quad([a,e,g],[b,e,g],[b,e,f],[a,e,f],col,mat,[0,1,0]);quad([a,c,f],[b,c,f],[b,c,g],[a,c,g],col,mat,[0,-1,0]);}
function ellipse(x,y,z,rx,ry,rz,col,mat=0,steps=16,rings=9){
for(let j=0;j<rings;j++){let v1=-Math.PI/2+j*Math.PI/rings,v2=v1+Math.PI/rings;for(let i=0;i<steps;i++){
let u=i*Math.PI*2/steps,u2=(i+1)*Math.PI*2/steps;let get=(a,b)=>[x+rx*Math.cos(b)*Math.cos(a),y+ry*Math.sin(b),z+rz*Math.cos(b)*Math.sin(a)];
let p=[get(u,v1),get(u2,v1),get(u2,v2),get(u,v2)];let n=p.map(q=>unit([(q[0]-x)/(rx*rx),(q[1]-y)/(ry*ry),(q[2]-z)/(rz*rz)]));if(j>0)for(const k of [0,1,2])V(p[k],n[k],col,mat);if(j<rings-1)for(const k of [0,2,3])V(p[k],n[k],col,mat)
}}}
function cylinder(x,y,z,rt,rb,h,col,mat=0,steps=22){let top=y+h/2,bot=y-h/2;for(let i=0;i<steps;i++){let a=i*2*Math.PI/steps,b=(i+1)*2*Math.PI/steps;let n=unit([Math.cos((a+b)/2),(rb-rt)/h,Math.sin((a+b)/2)]);let p=[x+rb*Math.cos(a),bot,z+rb*Math.sin(a)],q=[x+rb*Math.cos(b),bot,z+rb*Math.sin(b)],r=[x+rt*Math.cos(b),top,z+rt*Math.sin(b)],s=[x+rt*Math.cos(a),top,z+rt*Math.sin(a)];quad(p,q,r,s,col,mat,n);tri([x,top,z],s,r,col,mat,[0,1,0]);tri([x,bot,z],q,p,col,mat,[0,-1,0])}}
function rod(a,b,r,col){let dir=unit(sub(b,a)),u=unit(cross(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0])),v=cross(dir,u);for(let i=0;i<10;i++){let ang=i*Math.PI/5,ang2=ang+Math.PI/5,n=add(mul(u,Math.cos(ang)),mul(v,Math.sin(ang))),n2=add(mul(u,Math.cos(ang2)),mul(v,Math.sin(ang2)));let p=add(a,mul(n,r)),q=add(a,mul(n2,r)),rr=add(b,mul(n2,r)),s=add(b,mul(n,r));quad(p,q,rr,s,col,0,unit(add(n,n2)))}}
const obstacle=(x,z,w,d)=>obstacles.push({x,z,w,d});
// Rotate a small batch around a vertical pivot (monitor toe-in).
function rotateBatch(from,x,z,a){let c=Math.cos(a),q=Math.sin(a);for(let i=from;i<data.length;i+=10){let dx=data[i]-x,dz=data[i+2]-z,nx=data[i+3],nz=data[i+5];data[i]=x+dx*c+dz*q;data[i+2]=z-dx*q+dz*c;data[i+3]=nx*c+nz*q;data[i+5]=-nx*q+nz*c}for(const m of modelPlacements)if(m.start>=from&&m.end<=data.length){const dx=m.x-x,dz=m.z-z;m.x=x+dx*c+dz*q;m.z=z-dx*q+dz*c;m.yaw+=a;}}
function proportionBatch(from,x,z,sx,sy,sz){for(let i=from;i<data.length;i+=10){data[i]=x+(data[i]-x)*sx;data[i+1]*=sy;data[i+2]=z+(data[i+2]-z)*sz;const n=unit([data[i+3]/sx,data[i+4]/sy,data[i+5]/sz]);data[i+3]=n[0];data[i+4]=n[1];data[i+5]=n[2]}}
// Desk collections inspired by each DIVA's original character card.
// The colour choices are aesthetic translations, not new character traits.
export const DIVE_DESK_THEMES={
 alice:{panel:'#9774b8',side:'#c6b0df',drawer:'#e7d9f3',mat:'#ad77c8',mug:'#b984d5',chair:'#8e70ac',accent:'#714698',paper:'#f4e8fb',title:'Excel • Gatti • Puzzle',motif:'cat'},
 sofia:{panel:'#c77952',side:'#e8b786',drawer:'#f5d6b8',mat:'#9a6248',mug:'#b15f42',chair:'#b66b4b',accent:'#87452f',paper:'#fff0df',title:'Gestione caos • Caffè',motif:'coffee'},
 annalisa:{panel:'#b95879',side:'#e4a5b3',drawer:'#f4d0d5',mat:'#b04967',mug:'#b85468',chair:'#ab4d6f',accent:'#852d51',paper:'#fce7eb',title:'Teatro • Regia • Complotti',motif:'theatre'},
 michela:{panel:'#b18ad6',side:'#eac0e0',drawer:'#f4ddf2',mat:'#c48acb',mug:'#dc8fb9',chair:'#ae80c3',accent:'#8b4eae',paper:'#f9edfc',title:'Regina dei conigli',motif:'rabbit'},
 elisabetta:{panel:'#6378ad',side:'#a5b8dd',drawer:'#d8e1f4',mat:'#6e7ab3',mug:'#996781',chair:'#6376ab',accent:'#465b92',paper:'#eaf0fc',title:'Podcast • Fotografia • Stelle',motif:'moon'},
 federica:{panel:'#d18fa9',side:'#f0b9be',drawer:'#fce0e2',mat:'#db96af',mug:'#e6a8bb',chair:'#c4819a',accent:'#ab5177',paper:'#fff0f3',title:'La mamma del gruppo',motif:'heart'},
 lou:{panel:'#a76270',side:'#d9b17c',drawer:'#f4dfbc',mat:'#ae7880',mug:'#e8cdb5',chair:'#9d5a69',accent:'#803f55',paper:'#fff1dd',title:'Formazione • Reclutamento',motif:'check'}
};
function desk(r){
 const start=data.length;
 const [x,z]=r.desk,w=2.7,d=1.05,wood='#d8b98d',metal='#d6cbc1',cab='#f6eee4',theme=DIVE_DESK_THEMES[r.id]||DIVE_DESK_THEMES.alice;
 shadowPoints.push({x,z,rx:1.55,rz:.83});
 // Full pedestal and modesty panel, with ash-wood top and softly rounded edge.
 box(x,.98,z,w,.105,d,wood,1);box(x,1.027,z,w-.025,.025,d-.025,'#d9b78c',1);
 box(x,.53,z-.40,w-.14,.75,.07,theme.side);
 box(x-1.09,.46,z,.48,.86,.88,cab);box(x+1.09,.46,z,.48,.86,.88,cab);
 for(let a of [-1.09,1.09]){box(x+a,.045,z,.42,.09,.79,'#565b60');for(let i=0;i<3;i++){box(x+a,.23+i*.23,z+.45,.45,.21,.028,i===2?theme.panel:theme.drawer);box(x+a,.28+i*.23,z+.472,.19,.025,.023,'#a2917b')}}
 // Acoustic gray cubicle panels, aluminum rails and clipped notes.
 box(x,1.39,z-.57,2.77,.76,.072,theme.panel,2);box(x,1.75,z-.523,2.67,.045,.02,theme.drawer,2);box(x,1.79,z-.57,2.82,.047,.09,'#e1cfb5');
 for(let dx of [-1.38,1.38]){box(x+dx,1.38,z-.28,.069,.76,.64,theme.side,2);box(x+dx,1.79,z-.28,.088,.045,.67,'#e1cfb5')}
 for(let i=0;i<3;i++){let xx=x-1.08+i*.19,yy=1.66-(i%2)*.13;box(xx,yy,z-.523,.133,.125,.012,[theme.paper,'#fff6d5',theme.drawer][i]);for(let k=0;k<2;k++)box(xx,yy+.018-k*.032,z-.514,.078,.008,.003,'#8e8c82')}
 // Realistic dual-screen devices, angled inwards; Alice keeps three.
 const n=r.id==='alice'?3:2,span=n===3?.73:.89,mw=n===3?.70:.86,mh=mw*.58;
 for(let i=0;i<n;i++){let xx=x+(i-(n-1)/2)*span,zz=z-.20,from=data.length;box(xx,1.058,zz,.42,.028,.32,'#252b30');box(xx,1.21,zz,.075,.29,.085,'#2a3036');box(xx,1.53,zz,mw,mh,.075,'#252b30');box(xx,1.53,zz+.043,mw-.067,mh-.062,.016,'#49647a',4);
  box(xx,1.53-mh*.43,zz+.053,mw-.075,.026,.008,'#354658',4);box(xx-mw*.29,1.53-mh*.43,zz+.058,mw*.29,.014,.006,'#c4cbd0',3);
  // Distinct spreadsheet and contact panel, with actual display geometry.
  let contentX=xx+mw*.08,contentW=mw*.66,contentH=mh*.64;box(contentX,1.53+mh*.015,zz+.054,contentW,contentH,.008,i%2?'#e1e9e9':'#dbe6e2',4);box(contentX,1.53+contentH*.44,zz+.060,contentW,.035,.005,i%2?'#507e87':'#56897a',4);
  if(i%2){for(let j=0;j<4;j++){box(contentX-mw*.19,1.53+mh*.17-j*mh*.12,zz+.061,mw*.18,.018,.005,'#8baaad',4);box(contentX+mw*.075,1.53+mh*.17-j*mh*.12,zz+.061,mw*.27,.018,.005,['#617e89','#88a4a2','#73948b','#91aaa8'][j],4);}}
  else{for(let j=0;j<6;j++)box(contentX,1.53+mh*.22-j*mh*.08,zz+.060,contentW-.025,.005,.006,'#a1b9b1',4);for(let j=0;j<4;j++)box(contentX-contentW*.34+j*contentW*.23,1.53-mh*.005,zz+.063,.005,contentH-.07,.006,'#a9bcb7',4);for(let j=0;j<4;j++)box(contentX-contentW*.22,1.53+mh*.16-j*mh*.08,zz+.065,contentW*.18,.012,.004,'#658d79',4);}
  for(let k=0;k<3;k++){let yy=1.53+mh*.32-k*.074;box(xx-mw*.38,yy,zz+.054,.029,.035,.005,'#d7e3e5',3);box(xx-mw*.37,yy-.026,zz+.054,.060,.006,.003,'#a4b8c5',3)}
  box(xx+mw*.34,1.53-mh*.485,zz+.045,.014,.008,.006,'#84b798',3);
  rotateBatch(from,xx,zz,(i-(n-1)/2)*-.20);
  rod([xx,1.07,zz-.13],[xx+.12,1.053,z-.43],.012,'#393d41');
 }
 // Keyboard with individually modelled keys, mouse, headset and paper stack.
 softBox(x+.10,1.043,z+.29,1.53,.014,.40,theme.mat,2,.005);let propStart=data.length;box(x,1.065,z+.29,.80,.042,.25,'#232a30');for(let i=0;i<13;i++)for(let j=0;j<4;j++)box(x-.36+i*.055,1.091,z+.205+j*.046,.044,.010,.036,'#4c5257');box(x-.07,1.096,z+.38,.38,.012,.034,'#52595e');markProp('keyboard-'+r.id,propStart);propStart=data.length;
 ellipse(x+.60,1.074,z+.30,.074,.037,.122,'#343c42');box(x+.60,1.110,z+.275,.017,.007,.05,'#858d90');markProp('mouse-'+r.id,propStart);
 for(let i=0;i<3;i++){propStart=data.length;box(x+.91,1.066+i*.024,z+.28,.29,.020,.23,['#f5f2ea','#e6e2d9','#d9dce0'][i]);if(i===2)markProp('papers-'+r.id,propStart);}
 for(let i=0;i<2;i++){let xx=x+1.03-i*.13;box(xx,1.245,z-.31,.10,.41,.24,[theme.accent,theme.side][i]);box(xx,1.27,z-.183,.061,.17,.008,'#e1e2db');ellipse(xx,1.12,z-.178,.025,.025,.004,'#75797a',0,8,4);}
 propStart=data.length;cylinder(x-1.04,1.145,z+.30,.076,.065,.19,theme.mug,13);cylinder(x-1.04,1.242,z+.30,.060,.060,.007,'#4f3627');rod([x-1.11,1.21,z+.30],[x-1.18,1.14,z+.30],.018,theme.mug);markProp('mug-'+r.id,propStart);
 // Personal objects are decorative and stay inside the existing tabletop.
 // Keep keyboard / mouse / papers / mug geometry and action pivots unchanged.
 const lx=x-1.02,rx=x+.98,bz=z-.015;
 const low=(x,y,z,rx,ry,rz,col,mat=0)=>ellipse(x,y,z,rx,ry,rz,col,mat,10,5);
 const book=(x,z,y,w,d,h,col)=>{box(x,y,z,w,h,d,col);box(x,y,z+d/2+.001,w-.032,h*.66,.005,'#fff0dd');};
 const books=(x,z,cols)=>cols.forEach((c,i)=>book(x,z,1.065+i*.055,.35,.23,.05,c));
 const rabbit=(xx,zz,scale,c)=>{const a=scale;low(xx,1.05+.075*a,zz,.10*a,.085*a,.10*a,c,2);low(xx,1.05+.18*a,zz+.024*a,.081*a,.079*a,.068*a,c,2);for(const k of [-1,1]){low(xx+k*.036*a,1.05+.29*a,zz+.02*a,.026*a,.093*a,.024*a,c,2);low(xx+k*.036*a,1.05+.29*a,zz+.041*a,.011*a,.066*a,.007*a,'#e7a5b4');low(xx+k*.028*a,1.05+.19*a,zz+.087*a,.011*a,.013*a,.007*a,'#4c3a45');}};
 const cat=(xx,zz,c)=>{low(xx,1.14,zz,.10,.10,.095,c,2);low(xx,1.28,zz+.028,.08,.08,.075,c,2);for(const k of [-1,1]){const xx2=xx+k*.047;tri([xx2-.037,1.32,zz+.06],[xx2+.037,1.32,zz+.06],[xx2,1.395,zz+.027],c,0,[0,0,1]);low(xx+k*.029,1.29,zz+.098,.012,.010,.008,'#78633c');}rod([xx-.07,1.11,zz-.025],[xx-.17,1.08,zz-.06],.025,c);};
 if(r.id==='alice'){
  cat(lx,bz,'#e9dfd0');cat(rx,bz,'#9b8b83');books(rx,z-.35,['#8557b7','#62a08b','#d29acb']);
 }else if(r.id==='sofia'){
  books(lx,z-.06,['#e2a148','#c15f52','#b87ba9']);low(rx-.05,1.14,bz,.12,.08,.07,'#cf8744');rod([rx+.01,1.15,bz],[rx+.08,1.28,bz],.037,'#ce8647');low(rx+.12,1.30,bz,.067,.048,.045,'#d19452');rod([rx-.15,1.14,bz],[rx-.24,1.20,bz-.04],.024,'#ca8040');for(const k of [-1,1])rod([rx-.08,1.12,bz+k*.043],[rx-.10,1.06,bz+k*.068],.022,'#bf7239');
 }else if(r.id==='annalisa'){
  books(lx,z-.06,['#805067','#c38f53','#ae6172']);cylinder(rx,1.071,bz,.08,.105,.05,'#b78958',12,12);low(rx,1.19,bz,.113,.113,.113,'#9e7bc6',12);
  for(const k of [-1,1]){const xx=lx+k*.12;low(xx,1.31,z-.03,.087,.113,.036,k<0?'#e1b362':'#f1dfd0');for(const dx of [-.035,.035])low(xx+dx,1.335,z+.005,.022,.015,.006,'#5b4341');low(xx,1.275,z+.009,.032,.016,.006,k<0?'#934b58':'#65504a');}
 }else if(r.id==='michela'){
  rabbit(rx-.035,bz,.92,'#f1dfd0');rabbit(rx-.21,bz-.11,.67,'#ae927d');rabbit(rx+.115,bz-.13,.67,'#a7a5af');
  rod([lx,1.05,bz],[lx,1.34,bz],.023,'#c99ebc');low(lx,1.06,bz,.15,.025,.11,'#aa71ad',2);for(let j=0;j<10;j++){let t=j*Math.PI/10,t2=(j+1)*Math.PI/10;rod([lx+.13*Math.cos(t),1.31+.14*Math.sin(t),bz],[lx+.13*Math.cos(t2),1.31+.14*Math.sin(t2),bz],.019,'#ebacd1');}for(const k of [-1,1])low(lx+k*.13,1.30,bz,.05,.083,.061,'#d98bbb',2);
 }else if(r.id==='elisabetta'){
  // A real-looking camera and a standing podcast microphone.
  box(lx,1.14,bz,.26,.165,.135,'#393c49');box(lx-.055,1.24,bz,.12,.035,.075,'#505364');low(lx,1.145,bz+.087,.074,.074,.055,'#282d38');low(lx,1.145,bz+.136,.047,.047,.010,'#7b9cbf',12);
  cylinder(rx,1.061,bz,.10,.11,.027,'#414858',12,12);rod([rx,1.073,bz],[rx,1.31,bz],.021,'#343c4c');low(rx,1.37,bz,.06,.10,.05,'#ac7394',12);for(let i=0;i<4;i++)box(rx,1.33+i*.025,bz+.048,.083,.008,.007,'#dbbcc7');book(lx,z-.28,1.066,.29,.20,.045,'#627eac');
 }else if(r.id==='federica'){
  // Jewel box with a soft pink velvet interior and tiny bead bracelet.
  box(lx,1.095,bz,.34,.09,.24,'#d793b0');box(lx,1.18,bz-.105,.34,.20,.027,'#efb7c8');box(lx,1.151,bz,.29,.013,.19,'#9f668a',2);
  for(let i=0;i<12;i++){const t=i*2*Math.PI/12;low(lx+.08*Math.cos(t),1.168,bz+.063*Math.sin(t),.012,.012,.012,i%3?'#e7d2ab':'#b878a0',12);}
  box(rx,1.19,bz,.23,.27,.036,'#d1a26d',1);box(rx,1.19,bz+.022,.183,.22,.006,'#f9dbe3');low(rx-.043,1.222,bz+.029,.044,.035,.006,'#ca7193');low(rx+.043,1.222,bz+.029,.044,.035,.006,'#ca7193');tri([rx-.078,1.22,bz+.03],[rx+.078,1.22,bz+.03],[rx,1.13,bz+.03],'#ca7193',0,[0,0,1]);
 }else if(r.id==='lou'){
  // Lou's radio, binoculars and training manuals, as on her card.
  books(lx,z-.13,['#85495f','#3d3c45','#dda05b','#a55d79']);box(rx+.055,1.18,bz-.04,.126,.25,.115,'#374148');rod([rx+.085,1.30,bz-.04],[rx+.085,1.46,bz-.04],.014,'#343c40');box(rx+.055,1.23,bz+.020,.09,.045,.009,'#b9a170');for(let i=0;i<3;i++)box(rx+.055,1.18-i*.024,bz+.020,.077,.009,.009,'#9b9889');
  for(const k of [-1,1]){const xx=lx+k*.087;low(xx,1.10,z+.04,.078,.060,.12,'#333541');low(xx,1.10,z+.146,.066,.047,.016,'#718fa8',12);}box(lx,1.11,z+.04,.11,.050,.12,'#3e4148');
 }
 proportionBatch(start,x,z,.90,.88,.96);chair(x,z+1.03,theme.chair);obstacle(x,z,2.52*.90,.94*.96);
}
function chair(x,z,col){const batch=data.length,frame='#263438',mesh='#34474a',seat=tint(col,1.07);
 shadowPoints.push({x,z,rx:.48,rz:.51});
 for(let i=0;i<5;i++){let a=i*2*Math.PI/5,ex=x+.41*Math.cos(a),ez=z+.41*Math.sin(a);rod([x,.15,z],[ex,.098,ez],.032,'#38484a');rod([ex,.098,ez],[ex,.074,ez],.025,'#2c3638');ellipse(ex,.071,ez,.050,.056,.050,'#252c2e',0,10,5);}
 cylinder(x,.345,z,.065,.075,.45,'#7c8687',12);cylinder(x,.25,z,.105,.093,.24,'#354145');
 softBox(x,.558,z,.71,.12,.70,frame,0,.045);softBox(x,.615,z-.015,.73,.13,.72,seat,2,.056);
 // Support mechanism, adjustable arm brackets, a subtly reclined back.
 box(x,.49,z+.065,.36,.065,.32,'#303a3e');rod([x,.49,z+.13],[x,1.14,z+.33],.042,frame);
 let from=data.length;softBox(x,.998,z+.305,.73,.79,.115,frame,0,.051);softBox(x,1.005,z+.235,.644,.698,.072,mesh,2,.029);softBox(x,.80,z+.198,.54,.145,.07,tint(col,.9),2,.03);
 for(let i=0;i<6;i++)box(x-.265+i*.106,1.01,z+.185,.009,.59,.010,'#526467',2);tiltBatchX(from,.76,z+.23,.115);
 for(const k of [-1,1]){rod([x+k*.30,.56,z+.01],[x+k*.34,.80,z-.015],.027,frame);softBox(x+k*.355,.824,z-.01,.095,.07,.37,'#39494b',2,.029);}
 proportionBatch(batch,x,z,.94,.88,.94);
 modelPlacements.push({kind:'chair',x,z,col,yaw:0,start:batch,end:data.length});
}
// Broad-leaf indoor plants: curved leaf blades with a central crease and
// varied natural colours. Lower polygon cost than the old ellipsoid leaves.
function foliageLeaf(base,tip,w,col,twist=0){
 const d=sub(tip,base),side=unit(cross(d,[0,1,0])),up=unit(cross(side,d));
 // Rounded, tapered leaf with curved margins, asymmetric twist and a visible midrib.
 const pos=(t,v)=>{const span=Math.pow(Math.max(0,Math.sin(Math.PI*t)),.78)*w*(1+.11*v*Math.sin(t*5+twist)),arc=Math.sin(Math.PI*t);
  return add(add(add(base,mul(d,t)),mul(side,v*span)),mul(up,arc*w*.53-span*(.23*v*v+twist*.22*v)));};
 const vertex=(t,v)=>{const p=pos(t,v),n=unit(cross(sub(pos(Math.min(.9999,t+.005),v),pos(Math.max(.0001,t-.005),v)),sub(pos(Math.max(.001,Math.min(.999,t)),Math.min(1,v+.02)),pos(Math.max(.001,Math.min(.999,t)),Math.max(-1,v-.02)))));const normal=n[1]<0?mul(n,-1):n;
  const vein=Math.abs(v)<.00001?1.13:1-.055*Math.abs(v),tone=vein*(.91+.14*Math.sin(Math.PI*t)+.06*v);
  V(p,normal,tint(col,tone),14);};
 for(let j=0;j<6;j++){const a=j/6,b=(j+1)/6;for(const [l,r] of [[-1,-.08],[-.08,0],[0,.08],[.08,1]]){for(const [t,v] of [[a,l],[b,l],[b,r],[a,l],[b,r],[a,r]])vertex(t,v);}}
}
function plant(x,z,size=1){
 const batch=data.length;
 shadowPoints.push({x,z,rx:.43*size,rz:.43*size});let h=.54*size,pot=['#b88767','#d4cbb6','#739187'][(Math.floor(x+z)%3+3)%3];
 cylinder(x,h/2,z,.30*size,.245*size,h,pot,13);cylinder(x,h-.026*size,z,.313*size,.313*size,.055*size,pot,13);cylinder(x,h+.007,z,.273*size,.273*size,.018,'#4d4438');
 const offset=(x*2.39+z*.77),palette=['#355d39','#477744','#5c8147','#2f593c','#6a914e','#416a3b'];
 for(let i=0;i<11;i++){const a=i*2.399+offset,rad=(.15+.18*(i%4)/3)*size,base=[x,h,z],tip=[x+Math.cos(a)*rad,h+(.67+(i%5)*.13)*size,z+Math.sin(a)*rad],mid=add(add(base,mul(sub(tip,base),.53)),[Math.cos(a)*.045*size,0,Math.sin(a)*.045*size]);
  rod(base,mid,.009*size,'#52683e');rod(mid,tip,.0065*size,'#66844a');
  for(let k=1;k<=4;k++){const f=k/5,stem=add(base,mul(sub(tip,base),f)),ang=a+(k%2?1.12:-1.12)+Math.sin(i+k)*.33,length=(.22+.08*((i+k)%3))*size*(1.15-f*.27),end=add(stem,[Math.cos(ang)*length,(.065+Math.sin(i*1.9+k)*.068)*size,Math.sin(ang)*length]);foliageLeaf(stem,end,length*(.26+.04*Math.sin(i+k)),palette[(i+k)%palette.length],Math.sin(i*2+k)*.7);}
  foliageLeaf(tip,add(tip,[Math.cos(a)*.13*size,.14*size,Math.sin(a)*.13*size]),.057*size,palette[i%palette.length],.3);
 }
 modelPlacements.push({kind:'plant',x,z,size,pot,yaw:0,start:batch,end:data.length});
}
// Smooth warm acoustic plaster, slim perimeter shadow gaps and modern linear luminaires.
function finishedCeiling(w,d,h,large=false){
 const l=10-w/2,r=10+w/2,b=8.55-d/2,f=8.55+d/2,cream='#fff9ed',trim='#e1d7c6',rail='#a59b8c';
 box(10,h+.075,8.55,w+.18,.15,d+.18,cream);
 for(const x of [l+.18,r-.18]){box(x,h-.065,8.55,.33,.13,d-.40,trim);box(x+(x<10?.19:-.19),h-.042,8.55,.032,.024,d-.80,'#fdf2d4',3);}
 for(const z of [b+.20,f-.20]){box(10,h-.065,z,w-.65,.13,.30,trim);box(10,h-.042,z+(z<8.55?.18:-.18),w-.82,.024,.032,'#fdf2d4',3);}
 const rows=large?[l+3.1,10,r-3.1]:[10-w*.24,10+w*.24];
 const sections=large?3:2,span=(d-1.6)/sections;
 for(const x of rows)for(let i=0;i<sections;i++){const z=b+.8+(i+.5)*span,length=span*.67;
  box(x,h-.075,z,.25,.12,length,rail);box(x,h-.145,z,.15,.035,length-.14,'#fff6df',3);}
 // Alternating small recessed downlights add rhythm without the old tile grid.
 for(const x of large?[l+6.5,r-6.5]:[10])for(const z of [b+d*.24,b+d*.76]){
  cylinder(x,h-.055,z,.13,.13,.035,'#c7b9a2');cylinder(x,h-.083,z,.091,.091,.022,'#fff2d6',3);}
}
function shelving(x,z,w){
 const wood='#b39c7f',inside='#c0b49f',shelf='#e1d4be';
 // Real open shelves, not a single filled box with repeated squares.
 box(x,1.0,z-.226,w,2.0,.045,inside,1);
 for(const side of [-1,1])box(x+side*(w/2-.042),1.0,z,.084,2.0,.48,wood,1);
 for(const y of [.10,.55,1.10,1.65,1.97])box(x,y,z,w-.13,.055,.47,shelf,1);
 const palette=['#526469','#7f8985','#b4aca0','#617777','#957f70','#c2b9ab','#817b86'];
 for(let row=0;row<4;row++){
  const y=[.128,.578,1.128,1.678][row],head=[.35,.43,.43,.22][row],n=Math.max(5,Math.round((w-.22)/.23));
  const dist=(w-.23)/n;
  for(let i=0;i<n;i++){
   if((row*7+i*3)%11===5)continue;
   const xx=x-w/2+.116+(i+.5)*dist,col=palette[(row*2+i)%palette.length],h=head*(.84+.12*((i+row)%3)/2),dep=.32+((i*3+row)%3)*.015,ww=Math.min(dist-.02,.21);
   box(xx,y+h/2,z+.045,ww,h,dep,col);
   box(xx,y+h*.63,z+.045+dep/2+.004,ww*.68,Math.min(.10,h*.33),.009,'#e3dfd5');
   for(let line=0;line<2;line++)box(xx,y+h*.63-.014+line*.022,z+.045+dep/2+.009,ww*.43,.006,.003,'#9b9990');
   ellipse(xx,y+.043,z+.045+dep/2+.009,.022,.022,.006,'#41494a',12,10,5);
  }
 }
 obstacle(x,z,w,.5);
}
function couch(x,z,col='#596872',yaw=0){
 const batch=data.length;
 shadowPoints.push({x,z,rx:1.45,rz:.72});
 // Low timber plinth, upholstery with individually shaped rectangular seat
 // cushions, welt seams, softly inclined back and square accent pillows.
 box(x,.112,z,2.38,.13,.91,'#5d4b3b',1);
 for(const dx of [-1.04,1.04])for(const dz of [-.38,.38]){rod([x+dx,.015,z+dz],[x+dx*.94,.135,z+dz*.94],.033,'#8a6748');}
 softBox(x,.286,z,2.54,.32,1.02,tint(col,.87),2,.075);
 for(const side of [-1,1]){softBox(x+side*1.155,.57,z,.26,.56,1.04,tint(col,.92),2,.09);softBox(x+side*1.155,.835,z,.255,.075,1.01,tint(col,1.02),2,.033);}
 for(const dx of [-.73,0,.73]){
  softBox(x+dx,.492,z+.105,.705,.19,.765,col,2,.075);
  softBox(x+dx,.486,z+.105,.718,.025,.775,tint(col,.78),2,.01);
  // Padded backrest stays apart from the seat, with gently rounded corners.
  const from=data.length;softBox(x+dx,.795,z-.385,.72,.56,.235,tint(col,1.01),2,.105);softBox(x+dx,.79,z-.248,.64,.48,.035,tint(col,1.035),2,.015);tiltBatchX(from,.55,z-.36,-.14);
 }
 for(const k of [-1,1]){const xx=x+k*.82,yy=.775,zz=z-.12,from=data.length;const accent=k<0?'#d7c6a9':'#8ba69a';softBox(xx,yy,zz,.40,.39,.154,accent,2,.070);softBox(xx,yy,zz+.081,.35,.34,.018,tint(accent,.91),2,.008);tiltBatchZ(from,xx,yy,k*.19);tiltBatchX(from,yy,zz,-.23);}
 // A folded woven throw on the outer arm, with a matching fringe.
 const q=x-1.155;box(q,.882,z+.025,.25,.016,.42,'#e5d7c2',2);box(q-.129,.750,z+.025,.017,.26,.42,'#e5d7c2',2);for(let j=0;j<7;j++)box(q-.14,.61,z-.15+j*.058,.020,.025,.022,'#c9b8a0',2);
 obstacle(x,z,2.6,1.1);
 if(yaw)rotateBatch(batch,x,z,yaw);
 modelPlacements.push({kind:'sofa',x,z,col,yaw,start:batch,end:data.length});
}
function coffee(x=2.5,z=13,lounge=false){
 const compact=lounge==='compact',width=compact?1.50:2.7;
 box(x,.49,z,width,.98,.75,lounge?'#b9a2aa':'#c5b8a5');box(x,1.04,z,width+.15,.13,.88,lounge?'#c9b396':'#b88c57',1);
 for(let dx of (compact?[-.36,.36]:[-.88,0,.88])){box(x+dx,.49,z+.388,compact?.65:.80,.82,.03,'#eee4e6');box(x+dx,.74,z+.412,.22,.025,.019,'#62696c',12);}
 // Sculpted espresso maker: satin steel shell, separate brewing group,
 // drip-tray grille, water reservoir, pressure controls and cup.
 const m=x-(compact?.28:.67);softBox(m,1.36,z-.03,.69,.53,.51,'#343c40',0,.055);softBox(m,1.50,z+.21,.63,.24,.055,'#a8b2b4',12,.02);
 box(m,1.18,z+.255,.64,.145,.10,'#252f34');box(m,1.084,z+.15,.68,.057,.50,'#647074',12);
 for(let i=0;i<7;i++)box(m-.27+i*.09,1.118,z+.25,.055,.008,.28,'#303a3d',12);
 for(let k of [-1,1]){cylinder(m+k*.12,1.325,z+.28,.048,.045,.08,'#a5adae',12);rod([m+k*.12,1.28,z+.29],[m+k*.12,1.23,z+.29],.018,'#b0b9ba');}
 box(m-.17,1.54,z+.246,.23,.073,.017,'#20313a',4);for(let j=0;j<3;j++)ellipse(m+.075+j*.072,1.53,z+.245,.026,.026,.018,'#d7d9d4',12,12,6);
 cylinder(m+.45,1.225,z-.045,.093,.082,.30,'#b2bdbe',13);cylinder(m+.45,1.385,z-.045,.093,.093,.027,'#26383b',12);
 for(let dx of (compact?[.42]:lounge?[-.03]:[.65,.95])){const propStart=data.length;const cupZ=lounge?z+.23:z;cylinder(x+dx,1.17,cupZ,.07,.065,.15,'#ece8df',13);cylinder(x+dx,1.249,cupZ,.057,.057,.009,'#6a4930');rod([x+dx+.065,1.21,cupZ],[x+dx+.115,1.17,cupZ],.011,'#e8e5de');if(dx===(compact?.42:lounge?-.03:.65))markProp(x===2.5?'coffee':'relax-coffee',propStart);}
 // A small stacked tray, coffee tin and folded napkins within the counter.
 if(!lounge){box(x+.16,1.101,z+.20,.39,.025,.30,'#8c7661',1);box(x+.16,1.124,z+.20,.32,.020,.25,'#efe7d8',2);cylinder(x+.65,1.22,z-.24,.08,.08,.22,'#647d72',13);}else{cylinder(x+.04,1.235,z-.25,.105,.10,.27,'#915d42',13);cylinder(x+.04,1.38,z-.25,.108,.108,.024,'#b39374',12);}
 obstacle(x,z,width,.8);
}
// Tailored velvet seating: the large sofa has an individual cushion for
// every Diva, with the same seat height/width used by the animation rig.
function loungeSofa(q){
 const {x,z,yaw,seats,spacing,color:col}=q,batch=data.length,w=seats*spacing+.48;
 box(x,.11,z,w-.19,.13,.94,'#50342a',1);
 for(const dx of [-w/2+.24,0,w/2-.24])for(const dz of [-.39,.39])rod([x+dx,.018,z+dz],[x+dx*.98,.145,z+dz*.95],.032,'#81634d');
 softBox(x,.29,z,w,.36,1.08,tint(col,.84),2,.09);
 for(const side of [-1,1]){
  const ax=x+side*(w/2-.145);softBox(ax,.57,z,.29,.57,1.10,tint(col,.91),2,.10);
  softBox(ax,.83,z,.275,.10,1.06,tint(col,1.04),2,.046);
 }
 for(let i=0;i<seats;i++){
  const cx=x+(i-(seats-1)/2)*spacing;
  softBox(cx,.494,z+.115,spacing-.022,.20,.79,col,2,.079);
  softBox(cx,.48,z+.115,spacing-.015,.028,.805,tint(col,.80),2,.013);
  const from=data.length;
  softBox(cx,.82,z-.382,spacing-.018,.62,.29,tint(col,1.06),2,.106);
  softBox(cx,.80,z-.223,spacing-.085,.51,.035,tint(col,1.02),2,.018);
  tiltBatchX(from,.56,z-.365,-.13);
 }
 // Color accents refer to the film, without clipping into the seven seat positions.
 for(const side of [-1,1]){
  const px=x+side*(w/2-.40),pz=z-.20,py=.845,from=data.length,pillow=side<0?'#f0d7bc':'#e6b2cf';
  softBox(px,py,pz,.38,.35,.15,pillow,2,.06);softBox(px,py,pz+.081,.32,.30,.027,tint(pillow,1.06),2,.015);
  tiltBatchZ(from,px,py,side*.18);tiltBatchX(from,py,pz,-.24);
 }
 const fold=x-w/2+.145;box(fold,.892,z+.02,.25,.020,.45,'#d7c1af',2);box(fold-.13,.73,z+.025,.018,.32,.45,'#d7c1af',2);
 if(yaw)rotateBatch(batch,x,z,yaw);
 const rotated=Math.abs(Math.sin(yaw))>.5;obstacle(x,z,rotated?1.12:w,rotated?w:1.12);shadowPoints.push({x,z,rx:rotated?.74:w*.53,rz:rotated?w*.53:.74});
}
function relaxCurtain(x,z,w,h,side){
 // A drape is an actual folded fabric surface with folds and tieback, not a flat panel.
 const burgundy='#672642',steps=32;for(let i=0;i<steps;i++){
  const u=i/steps,v=(i+1)/steps,px=f=>x+(f-.5)*w,
  depth=f=>z+.066*Math.sin(f*Math.PI*10);
  const shade=tint(burgundy,.83+.14*(1+Math.cos((u+v)*Math.PI*5)));
  quad([px(u),.42,depth(u)],[px(v),.42,depth(v)],[px(v),h-.20,depth(v)],[px(u),h-.20,depth(u)],shade,2);
  quad([px(v),.42,depth(v)-.018],[px(u),.42,depth(u)-.018],[px(u),h-.20,depth(u)-.018],[px(v),h-.20,depth(v)-.018],shade,2);
 }
 rod([x-w*.54,h-.16,z-.045],[x+w*.54,h-.16,z-.045],.026,'#8b6a51');
 box(x,1.60,z+.074,w*.84,.064,.035,'#b99b77',2);
}
function relaxFloorLamp(x,z){
 cylinder(x,.038,z,.21,.23,.076,'#675244',12);rod([x,.07,z],[x,1.92,z],.023,'#b09673');
 cylinder(x,1.97,z,.16,.29,.39,'#e6c6a0',2);cylinder(x,1.77,z,.254,.254,.024,'#ffdea4',3);
 obstacle(x,z,.43,.43);shadowPoints.push({x,z,rx:.24,rz:.24});
}
function relaxPendant(x,z,h){
 rod([x,h-.04,z],[x,3.04,z],.016,'#765c49');
 cylinder(x,2.98,z,.13,.30,.25,'#9b7959',12);cylinder(x,2.847,z,.274,.274,.018,'#ffdaad',3);
}
// True window apertures: frame, mullions and isolated translucent panes.
// The exterior skyline is rendered at world depth by the Three.js scene.
function exteriorWindows(axis,centers,w,len){
 const wall='#ebe5db',frame='#3d5053',metal='#9fa8a6',bottom=.28,top=5.38;
 const panel=(lo,hi,y,h,col=wall,thick=.24,offset=-.075)=>{
  if(hi-lo<.005)return;if(axis==='x')box(offset,y,(lo+hi)/2,thick,h,hi-lo,col);else box((lo+hi)/2,y,offset,hi-lo,h,thick,col)
 };
 panel(0,len,bottom/2,bottom);panel(0,len,(top+5.7)/2,5.7-top);
 let last=0;
 for(const center of centers){let lo=center-w/2,hi=center+w/2;panel(last,lo,(bottom+top)/2,top-bottom);last=hi;
  const frameBar=(a,b,y,h,depth=.17)=>panel(a,b,y,h,frame,depth,.02);
  frameBar(lo,lo+.09,(bottom+top)/2,top-bottom);frameBar(hi-.09,hi,(bottom+top)/2,top-bottom);
  frameBar(lo,hi,bottom+.04,.08);frameBar(lo,hi,top-.04,.08);
  frameBar(center-.032,center+.032,(bottom+top)/2,top-bottom,.10);
  frameBar(lo+.09,hi-.09,2.77,.075);
  panel(lo-.045,hi+.045,bottom+.02,.075,metal,.34,.06);
  // Real glass is transparent; no opaque backing or painted buildings.
  const pt=(u,y,depth=.045)=>axis==='x'?[depth,y,u]:[u,y,depth];
  const n=axis==='x'?[1,0,0]:[0,0,1],save=data;data=glassData;
  quad(pt(lo+.09,bottom+.08),pt(hi-.09,bottom+.08),pt(hi-.09,top-.08),pt(lo+.09,top-.08),'#b2d8ec',10,n);
  // Soft reflections, barely visible over the true view outside.
  quad(pt(lo+.16,3.8,.051),pt(lo+.45,4.09,.051),pt(hi-.14,4.91,.051),pt(hi-.14,4.57,.051),'#e7f2ff',11,n);
  data=save;
 }
 panel(last,len,(bottom+top)/2,top-bottom);
}
function buildRoom(roles){
 data=[];glassData=[];corridorData=[];obstacles=[];shadowPoints=[];worldLabels=[];lights=[];
 const plaster='#f5eee8',frame='#697d82',wood='#d0a478',trim='#d9c6af';
 box(10,-.20,8.55,20.45,.38,17.45,'#747c80');
 // Seamless low-pile ash gray office carpet and tiled entrance strip.
 box(10,-.02,8.55,20.2,.045,17.2,'#bd9873',9);
 box(10,.012,16.0,20,.022,2.10,'#b78f6c',9);
 box(10,.014,2.0,6.0,.028,3.8,'#b7d0bc',7);
 box(10,.019,8.4,3.0,.025,9.3,'#8cc2ad',7);box(6.1,.022,14.4,3.9,.027,2.6,'#deb0c6',7);box(17,.022,14.0,3.9,.027,3.2,'#91c6c6',7);
 // Three exterior bays on the long wall and two on the rear wall: exactly
 // half of the original openings. Warm, solid plaster fills the intervening bays.
 exteriorWindows('x',[1.65,7.05,12.45],2.42,17.1);
 exteriorWindows('z',[4.06,15.94],2.28,20);
 for(let x of [0,20]){box(x,.11,8.5,.13,.22,17.0,trim);box(x,5.58,8.5,.14,.18,17.0,frame)}
 box(10,.11,.04,20,.22,.11,trim);box(10,5.58,.04,20,.18,.12,frame);
 box(10,2.85,.055,8.7,5.48,.10,'#80aaa1');for(let x=5.72;x<14.3;x+=.22)box(x,2.85,.125,.082,5.42,.045,'#d2a678',1);box(10,3.30,.16,8.45,.07,.055,'#b6b8b2',12);
 for(const x of [6.25,13.75]){box(x,2.32,.19,1.26,1.40,.065,'#564c3e',1);box(x,2.32,.232,1.13,1.27,.018,'#e9dcc0');ellipse(x-.22,2.48,.25,.28,.40,.007,'#b87e6f');ellipse(x+.20,2.18,.252,.34,.29,.008,'#6d9786');}
 // Full-height glass interior wall. Isolated translucent geometry is drawn last.
 function pane(x,z,w,h,axis,cy=2.84){
  const y0=cy-h/2,y1=cy+h/2;
  for(let k=0;k<3;k++){let lo=[y0,y0+h*.28,y0+h*.70][k],hi=[y0+h*.28,y0+h*.70,y1][k],a=axis==='x'?[x,lo,z-w/2]:[x-w/2,lo,z],b=axis==='x'?[x,lo,z+w/2]:[x+w/2,lo,z],c=axis==='x'?[x,hi,z+w/2]:[x+w/2,hi,z],d=axis==='x'?[x,hi,z-w/2]:[x-w/2,hi,z];
   let save=data;data=glassData;quad(a,b,c,d,k===1?'#8caab7':'#7599b1',k===1?6:5,axis==='x'?[-1,0,0]:[0,0,-1]);data=save;
  }
 }
 for(let z of [1.5,4.3,7.1,9.9,12.7,15.5]){
  // The interior partition retains its two central glazed bays and original
  // timber accents. Solid end panels remove unnecessary views and mullions.
  if(z===1.5||z===15.5){box(20.025,2.85,z===1.5?1.50:15.60,.24,5.70,3.0,plaster);continue;}
  box(20.025,2.85,z-1.36,.18,5.70,.18,frame);
  box(20.025,2.85,z+1.36,.18,5.70,.18,frame);
  if(z===4.3||z===12.7){box(20.01,2.85,z,.18,5.46,2.56,wood,1);for(let k=-1;k<=1;k++)box(19.905,2.85,z+k*.68,.03,5.44,.023,'#927358')}
  else {pane(20.01,z,2.58,5.28,'x');box(20.02,2.87,z,.12,.06,2.61,frame);box(20.02,5.48,z,.12,.07,2.62,frame)}
 }
 // The entrance to the hall is an interior partition, not a city facade.
 // Build a continuous opaque wall around the real hinged door opening.
 const dh=STANDARD_DOOR.openingHalf,dt=STANDARD_DOOR.openingTop,span=10-dh;
 for(const side of [-1,1]){
  const cx=10+side*(dh+span/2);
  box(cx,2.85,17.18,span,5.70,.22,plaster);
  box(cx,.11,17.025,span,.22,.07,trim);
 }
 box(10,(5.7+dt)/2,17.18,2*dh,5.7-dt,.22,plaster);
 // Keep the existing warm wood accents, without any exterior glazing.
 for(const x of [4.25,15.75]){
  box(x,2.85,17.022,2.64,5.46,.065,wood,1);
  for(let k=-1;k<=1;k++)box(x+k*.68,2.85,16.986,.023,5.40,.008,'#93765c');
 }
 // A visible adjoining corridor behind the glass, only rendered indoors when
 // camera is close; it is a scenic extension, not a new walkable map.
 let save=data;data=corridorData;
 box(21.65,-.025,8.55,3.3,.055,17.2,'#bd9873',9);box(23.32,2.85,8.55,.18,5.70,17.2,'#c5c7c4');
 for(let z=1.4;z<16.6;z+=2.6){box(23.20,2.85,z,.10,5.40,2.42,wood,1);box(23.13,2.85,z-.86,.055,5.36,.045,'#8d7866');box(23.13,2.85,z+.86,.055,5.36,.045,'#8d7866');box(23.17,.11,z,.13,.20,2.45,trim);box(21.7,5.69,z,1.76,.045,.23,'#f9f8ec',3)}
 box(21.65,5.78,8.55,3.3,.14,17.2,plaster);box(21.65,2.85,-.15,3.3,5.70,.18,plaster);box(21.65,2.85,17.22,3.3,5.70,.18,plaster);
 data=save;
 // Warm continuous ceiling, no distracting square grid.
 roofStart=data.length/10;finishedCeiling(20,17.1,5.7,true);
 roofEnd=data.length/10;
 // Wall-mounted blackboard is built by mission-notes.js. No cabinet or collision in its approach.
 // Neutral call centre furnishing; no changes to mission coordinates.
 roles.forEach(desk);shelving(2.4,2.35,2.6);shelving(17.5,2.35,2.6);coffee();couch(17,13.4,'#5cb4ac');couch(6.1,14.4,'#c484b4');
 const {x:tx,z:tz,w:tw,d:td,mug,book}=DIVE_RELAX_TABLE;
 {const start=data.length;box(tx,.38,tz,tw,.08,td,wood,1);for(let x of [tx-.5,tx+.5])box(x,.18,tz,.07,.36,.47,frame);modelPlacements.push({kind:'coffee-table',x:tx,z:tz,w:tw,d:td,height:.42,yaw:0,start,end:data.length});obstacle(tx,tz,tw,td);}
 for(let j=0;j<3;j++){const from=data.length;box(tx+book.dx,.438+j*.019,tz+book.dz,.32,.017,.22,['#ddd3bd','#8b9b8c','#ad7c80'][j]);if(j===2)markProp('dive-table-book',from);}
 let mugStart=data.length;cylinder(tx+mug.dx,.49,tz+mug.dz,.071,.061,.14,'#e5ded2',13);cylinder(tx+mug.dx,.565,tz+mug.dz,.055,.055,.006,'#684932');markProp('dive-table-mug',mugStart);
 [[.65,3.9],[19.35,4.2],[.7,14],[19.2,14],[19.35,7.8],[.65,7.8],[5.3,.7],[14.7,.7],[7.03,16.22],[12.97,16.22]].forEach(q=>plant(...q));
 // A subtle New Year's garland still hints at the celebration.
 for(let i=0;i<24;i++){let x=5.73+i*.37,y=3.89-.10*Math.sin(i*.68);ellipse(x,y,.19,.037,.045,.037,['#e6a74f','#e694b7','#8acdc4','#f9df9e'][i%4],3,8,5);if(i>0)rod([x-.37,3.89-.10*Math.sin((i-1)*.68),.18],[x,y,.18],.008,'#555f55')}
}

// Door frame shared by every room. Leaves the middle genuinely open.
function doorPoint(d,u,y,depth=0){
 if(d.side==='back')return[d.x+u,y,d.z+depth];
 if(d.side==='front')return[d.x-u,y,d.z-depth];
 if(d.side==='left')return[d.x+depth,y,d.z-u];
 return[d.x-depth,y,d.z+u];
}
function doorFrame(d){
 let c='#f3f1ec',a=doorPoint(d,0,2.03,.05),w=d.side==='front'||d.side==='back'?3.06:.20,dep=d.side==='front'||d.side==='back'?.20:3.06;
 for(let k of [-1,1]){let q=doorPoint(d,k*1.48,2.03,.05);box(...q,d.side==='front'||d.side==='back'?.12:.20,4.08,d.side==='front'||d.side==='back'?.20:.12,c)}
 box(...doorPoint(d,0,4.09,.05),w,.14,dep,c);box(...doorPoint(d,0,4.42,.09),w,.40,dep,'#e5ded2');
}
function payrollDesk(){shadowPoints.push({x:10,z:1.62,rx:1.8,rz:1});box(10,.46,1.50,3.6,.91,1.45,'#737d80');box(10,.98,1.50,3.8,.16,1.62,'#b28a64',1);box(10,.59,2.25,2.96,.49,.025,'#a3aaa9');box(10,.62,2.27,2.68,.016,.018,'#677175');cylinder(10,1.10,1.55,.62,.65,.16,'#b2b6b5');cylinder(10,1.21,1.55,.48,.53,.16,'#282e33');ellipse(10,1.38,1.55,.47,.22,.47,'#e63539',3,28,12);obstacle(10,1.50,3.8,1.6)}
// Everyday personal belongings, paperwork and functional furniture in the two private offices.
function livedInOffice(carla,l,r,accent,dark,wood,champagne){
 const ink='#56616b',paper='#f2eee5',metal='#727b7d',leather=carla?'#9b615c':'#586a65';
 function notebook(x,y,z,w,d,col,ang=0,open=false){
  const from=data.length;box(x,y+.017,z,w,.034,d,col);box(x,y+.037,z,w-.025,.014,d-.028,paper);
  if(open){box(x,y+.049,z,w-.015,.010,d-.016,'#faf6e9');box(x,y+.054,z,.016,.009,d-.025,'#c7c0b4');for(let i=0;i<6;i++)for(const side of [-1,1])box(x+side*w*.24,y+.056,z-d*.32+i*d*.115,w*.32,.005,.009,ink)}
  else{box(x,y+.05,z,w,.017,d,col);box(x-w*.39,y+.06,z,.019,.008,d-.025,champagne)}
  rotateBatch(from,x,z,ang);
 }
 function sheet(x,y,z,w,d,ang=0,grid=false){
  const from=data.length;box(x,y,z,w,.009,d,paper);
  for(let i=0;i<6;i++)box(x,y+.006,z-d*.32+i*d*.10,w*.77,.004,.007,grid?'#92a7a5':'#a2a3a1');
  if(grid)for(let i=0;i<4;i++)box(x-w*.38+i*w*.25,y+.007,z,.006,.003,d*.66,'#92a7a5');
  rotateBatch(from,x,z,ang);
 }
 function mug(x,y,z,col){cylinder(x,y+.080,z,.068,.060,.16,col);cylinder(x,y+.162,z,.055,.055,.006,'#594333');rod([x+.065,y+.126,z],[x+.117,y+.114,z],.014,col);rod([x+.117,y+.114,z],[x+.117,y+.062,z],.014,col);rod([x+.117,y+.062,z],[x+.065,y+.044,z],.014,col)}
 function lamp(x,y,z){
  cylinder(x,y+.025,z,.18,.19,.05,metal);
  rod([x,y+.05,z],[x-.03,y+.43,z],.022,metal);rod([x-.03,y+.43,z],[x+.20,y+.62,z+.02],.023,metal);
  ellipse(x+.21,y+.61,z+.02,.17,.075,.14,carla?'#b88983':'#72968a');ellipse(x+.21,y+.568,z+.02,.129,.014,.108,'#fff0c8',3,12,6);
 }
 function frame(x,y,z,w,h,col,ang=0){const from=data.length;box(x,y+h/2,z,w,h,.043,champagne);box(x,y+h/2,z+.025,w*.83,h*.81,.012,paper);box(x,y+h*.63,z+.034,w*.68,h*.41,.008,col);box(x-w*.16,y+h*.42,z+.039,w*.16,h*.24,.008,'#d7c3a9');box(x+w*.16,y+h*.40,z+.038,w*.18,h*.19,.007,'#6e8d83');rotateBatch(from,x,z,ang)}
 // Desk remains a working surface, not a showroom. Keep Carla's button and both nameplates unobstructed.
 lamp(8.43,1.06,6.45);
 sheet(8.49,1.065,7.40,.32,.40,-.12,carla);sheet(8.63,1.079,7.40,.30,.39,.19,carla);
 let propStart=data.length;notebook(11.13,1.105,6.85,.34,.28,carla?'#a16a79':'#637e83',-.12,true);markProp((carla?'carla':'boss')+'-notes',propStart);
 rod([11.00,1.175,6.79],[11.28,1.175,6.89],.012,ink);
 cylinder(11.70,1.16,6.45,.085,.075,.20,leather);
 for(let i=0;i<4;i++)rod([11.66+i*.027,1.20,6.43],[11.63+i*.041,1.40+(i%2)*.05,6.40+i*.016],.009,['#354650','#b28d78','#456f83','#9a737c'][i]);
 // Telephone, calculator and folder tray differ in each office.
 if(carla){
  let x=9.30,z=7.39;propStart=data.length;box(x,1.09,z,.27,.055,.34,'#454e52');box(x,1.121,z-.105,.22,.010,.082,'#a6bab0',4);for(let i=0;i<4;i++)for(let j=0;j<4;j++)box(x-.083+i*.055,1.127,z-.026+j*.049,.043,.012,.037,'#879394');markProp('carla-phone',propStart);
  for(let i=0;i<3;i++){box(11.62,1.078+i*.038,7.10,.33,.032,.42,['#926979','#cbab93','#81918d'][i]);box(11.62,1.093+i*.038,7.115,.29,.020,.37,paper)}
 }else{
  notebook(10.43,1.062,7.18,.54,.42,'#52676b',-.13,true);sheet(10.39,1.124,7.17,.23,.29,.12,false);
  box(11.62,1.10,7.09,.32,.076,.35,'#535a5c');for(let i=0;i<3;i++)for(let j=0;j<3;j++)box(11.54+i*.08,1.145,7.01+j*.07,.056,.012,.047,'#a8b0ad');
  propStart=data.length;rod([11.48,1.15,7.25],[11.76,1.15,7.25],.045,'#333c40');markProp('boss-phone',propStart);
 }
 // Filled console cabinets: printer, folders, personal picture, small vase.
 propStart=data.length;box(13.13,1.22,4.42,.78,.40,.48,'#d4d7d4');box(13.13,1.385,4.42,.72,.07,.45,'#adb5b6');box(13.13,1.21,4.674,.53,.105,.018,'#505d63');sheet(13.13,1.431,4.41,.30,.36,.06);markProp((carla?'carla':'boss')+'-printer',propStart);
 for(let i=0;i<5;i++){let x=14.02+i*.12;box(x,1.25,4.42,.106,.47,.40,['#879b99','#aba7ba','#c5b5a4','#667b85','#bba0a2'][i]);box(x,1.30,4.63,.068,.17,.012,paper)}
 frame(12.38,1.015,4.49,.28,.34,carla?'#b695aa':'#8ba69a',.12);
 // Right side credenza, a side-facing working cabinet with real drawers.
 const cx=r-.48,cz=8.85;
 box(cx,.46,cz,.61,.86,2.1,dark);box(cx,.94,cz,.69,.095,2.18,wood,1);obstacle(cx,cz,.69,2.18);shadowPoints.push({x:cx,z:cz,rx:.48,rz:1.15});
 for(let i=0;i<3;i++){let zz=cz-.70+i*.70;box(cx-.322,.48,zz,.025,.75,.66,accent);box(cx-.348,.70,zz,.035,.025,.18,champagne)}
 for(let i=0;i<3;i++)notebook(cx,.993+i*.054,cz-.57,.40,.52,['#c7a6a1','#748e83','#8d8193'][i],i*.08);
 cylinder(cx,1.14,cz+.57,.105,.085,.29,'#c6b6a4');for(let i=0;i<5;i++){const a=i*1.8;rod([cx,1.28,cz+.57],[cx+Math.cos(a)*.12,1.59+(i%2)*.06,cz+.57+Math.sin(a)*.15],.012,'#708364');ellipse(cx+Math.cos(a)*.12,1.58+(i%2)*.06,cz+.57+Math.sin(a)*.15,.095,.035,.060,'#8ba080',2,9,5)}
 // Personal pinboard (fixed flush against the left wall) with calendar, memos and reminders.
 const bx=l+.13,bz=6.9;let from=data.length;
 box(bx,2.08,bz,1.82,1.16,.06,champagne);box(bx,2.08,bz+.037,1.73,1.07,.027,'#b3a091');
 for(let i=0;i<6;i++){let x=bx-.57+(i%3)*.51,y=2.35-Math.floor(i/3)*.48;box(x,y,bz+.056,.33,.37,.012,['#eee8df','#dfca8f','#cedbd4','#ead1cc','#e2e4e6','#eae1ca'][i]);for(let k=0;k<4;k++)box(x,y+.08-k*.05,bz+.065,.23,.008,.004,'#8f9590');ellipse(x,y+.146,bz+.068,.019,.019,.009,'#9b626a',0,8,4)}
 rotateBatch(from,bx,bz,Math.PI/2);
 // Clock above the sideboard: hands and tick marks on a physical wall clock.
 const kx=r-.13,kz=10.6;from=data.length;ellipse(kx,2.62,kz,.30,.30,.045,champagne);ellipse(kx,2.62,kz+.045,.265,.265,.016,'#f3efe6',0,24,8);
 for(let i=0;i<12;i++){let a=i*Math.PI/6;ellipse(kx+.22*Math.sin(a),2.62+.22*Math.cos(a),kz+.063,.014,.014,.006,ink,0,8,4)}
 rod([kx,2.62,kz+.066],[kx-.115,2.70,kz+.066],.014,ink);rod([kx,2.62,kz+.068],[kx+.13,2.73,kz+.068],.009,ink);rotateBatch(from,kx,kz,-Math.PI/2);
 // Lounge corner with a soft throw, handbag, another cup, a book and a warm standing light.
 box(6.7,.023,11.38,3.8,.035,2.82,carla?'#e1c4c6':'#b9cbc0',7);
 box(5.47,.67,10.38,.40,.08,.56,carla?'#e9d8bd':'#d6b2a1',2);box(5.40,.45,10.53,.39,.40,.075,carla?'#e9d8bd':'#d6b2a1',2);
 for(let i=0;i<7;i++)rod([5.24+i*.055,.28,10.57],[5.23+i*.055,.22,10.58],.007,'#ebdfce');
 box(7.43,.67,10.45,.33,.30,.29,leather,2);for(let side of [-1,1]){rod([7.43+side*.11,.79,10.45],[7.43+side*.10,.95,10.45],.025,leather)}rod([7.33,.95,10.45],[7.53,.95,10.45],.025,leather);
 notebook(6.15,.46,11.48,.33,.42,carla?'#965e78':'#637b81',.24,true);propStart=data.length;mug(6.8,.46,11.54,'#ede2cc');markProp((carla?'carla':'boss')+'-coffee',propStart);
 cylinder(8.02,.045,9.25,.20,.21,.08,metal);rod([8.02,.09,9.25],[8.02,1.80,9.25],.026,champagne);cylinder(8.02,1.84,9.25,.18,.34,.34,'#eee5d6',2);cylinder(8.02,1.667,9.25,.28,.28,.035,'#fff1c8',3);obstacle(8.02,9.25,.40,.40);
 // Wastebasket next to the desk, with crumpled paper.
 cylinder(12.14,.20,7.39,.20,.15,.38,'#858d8b');cylinder(12.14,.395,7.39,.176,.176,.012,'#474e4d');
 for(let i=0;i<3;i++)ellipse(12.08+i*.055,.41,7.37+(i%2)*.06,.058,.035,.06,paper,0,8,5);obstacle(12.14,7.39,.40,.40);
}
function compactRoom(zone){
 data=[];glassData=[];corridorData=[];obstacles=[];shadowPoints=[];worldLabels=[];lights=[];
 const [w,d,h]=ROOM_SIZES[zone],l=10-w/2,r=10+w/2,b=8.55-d/2,f=8.55+d/2,door=OFFICE_DOORS[zone][0];
 const wall=({carla:'#e8d8d6',boss:'#dce4db',room3:'#e5e3d9',room4:'#e8e5de'})[zone]||'#e5e2dc',trim='#a79a87',wood='#c7a582',champagne='#b9a17c',bath=zone==='room3',relax=zone==='room4';
 box(10,-.18,8.55,w+.24,.35,d+.24,'#667073');box(10,-.02,8.55,w,.045,d,'#c7ab8b',9);
 // Full-sized furniture, inward walls and the shared ceiling height.
 for(const x of [l-.10,r+.10]){box(x,h/2,8.55,.20,h,d,wall);box(x+(x<10?.11:-.11),.10,8.55,.035,.20,d,trim)}
 const doorHalf=STANDARD_DOOR.openingHalf,doorTop=STANDARD_DOOR.openingTop;
 for(const [a,c] of [[l,10-doorHalf],[10+doorHalf,r]])box((a+c)/2,h/2,f+.10,c-a,h,.20,wall);
 box(10,(h+doorTop)/2,f+.10,doorHalf*2,h-doorTop,.20,wall);
 if(bath){
  box(10,h/2,b-.10,w,h,.20,wall);
  for(let x=l+.25;x<r;x+=.5)for(let y=.30;y<2.7;y+=.60)box(x,y,b+.025,.49,.59,.045,(Math.round(x*2)%4===0?'#d9e3df':'#e5e6e2'));
 }else if(relax){
  const {lo,hi,y0,y1}=RELAX_LAYOUT.window;
  for(const [a,c] of [[l,lo],[hi,r]])box((a+c)/2,h/2,b-.10,c-a,h,.20,wall);
  box((lo+hi)/2,y0/2,b-.10,hi-lo,y0,.20,wall);
  box((lo+hi)/2,(y1+h)/2,b-.10,hi-lo,h-y1,.20,wall);
  const panes=Math.ceil((hi-lo)/2.12);
  for(let i=0;i<=panes;i++)box(lo+(hi-lo)*i/panes,(y0+y1)/2,b+.02,.075,y1-y0,.14,'#697674');
  for(let i=0;i<panes;i++){const a=lo+(hi-lo)*i/panes+.04,c=lo+(hi-lo)*(i+1)/panes-.04,save=data;data=glassData;quad([a,y0,b],[c,y0,b],[c,y1,b],[a,y1,b],'#b4d7e8',10,[0,0,1]);data=save;}
  for(const y of [y0,y1])box((lo+hi)/2,y,b+.02,hi-lo,.08,.15,'#697674');
  box((lo+hi)/2,y0-.03,b+.14,hi-lo+.12,.09,.35,'#dcd5c9');
 }else{
  // Panoramic actual exterior glass, with white oak slatted wall sections.
  const lo=l+.72,hi=r-.72,y0=.42,y1=h-.20;
  box(10,.21,b-.09,w,.42,.18,wall);box(10,h-.10,b-.09,w,.20,.18,wall);
  for(const [aa,bb] of [[l,lo],[hi,r]])box((aa+bb)/2,(y0+y1)/2,b-.08,bb-aa,y1-y0,.18,wood,1);
  const n=relax?4:Math.ceil((hi-lo)/2.05);
  for(let i=0;i<=n;i++)box(lo+(hi-lo)*i/n,(y0+y1)/2,b+.02,.075,y1-y0,.14,relax?'#34394b':'#525e63');
  for(let i=0;i<n;i++){let a=lo+(hi-lo)*i/n+.04,c=lo+(hi-lo)*(i+1)/n-.04,save=data;data=glassData;quad([a,y0,b],[c,y0,b],[c,y1,b],[a,y1,b],'#b4d7e8',10,[0,0,1]);data=save;}
  box(10,y0,b+.02,hi-lo,.07,.15,relax?'#3e3a43':trim);box(10,y1,b+.02,hi-lo,.07,.15,relax?'#3e3a43':trim);box(10,relax?3.5:2.85,b+.02,hi-lo,.055,.12,relax?'#393a4b':trim);
  if(relax){relaxCurtain(lo+.29,b+.20,1.12,h,-1);relaxCurtain(hi-.25,b+.20,1.10,h,1);}
 }
 function cabinet(x,z,width,col='#bdc9c4'){
  box(x,.49,z,width,.90,.63,col);box(x,.97,z,width+.05,.08,.69,wood,1);for(let i=0;i<3;i++){let xx=x-width/2+(i+.5)*width/3;box(xx,.51,z+.33,width/3-.045,.79,.035,col);box(xx,.73,z+.36,.18,.025,.025,champagne)}obstacle(x,z,width,.69);
 }
 function pot(x,z,size=.8){plant(x,z,size);obstacle(x,z,.56*size,.56*size)}
 function decorPanel(x,z,shade){box(x,2.09,z,1.22,.93,.055,'#a9967d');box(x,2.09,z+.035,1.14,.85,.025,'#ede6d9');box(x-.20,2.10,z+.052,.40,.55,.013,shade);box(x+.28,2.22,z+.052,.30,.23,.012,'#d7ad99')}
 if(zone==='carla'||zone==='boss'){
  const carla=zone==='carla',accent=carla?'#c99ca4':'#a3b9ab',dark=carla?'#857071':'#758c88';
  box(10,.025,7.35,6.6,.044,4.35,accent,7);
  // Executive desk is open underneath and has a solid curved-edge oak top.
  const deskBatch=data.length;
  box(10,.98,7.0,3.70,.13,1.46,wood,1);box(10,1.048,7,3.66,.018,1.40,'#dbc3a7',1);
  box(8.42,.51,7.0,.42,.89,1.28,dark);box(11.57,.51,7.0,.49,.89,1.28,dark);box(10,.54,7.65,2.80,.65,.065,accent);
  for(let i=0;i<3;i++){box(11.57,.27+i*.23,6.34,.44,.20,.025,accent);box(11.57,.30+i*.23,6.32,.19,.023,.02,champagne)}
  obstacle(10,7,3.72*.88,1.48*.94);
  for(const x of [8.42,11.57])box(x,.038,7,.40,.07,1.17,dark);
  // Monitor angled toward the seated manager, keyboard, stationery, mug.
  let xx=8.93,zz=7.06,start=data.length;box(xx,1.07,zz,.42,.033,.24,'#333b40');box(xx,1.21,zz,.075,.29,.07,'#333b40');box(xx,1.48,zz,.85,.48,.06,'#2d363b');box(xx,1.48,zz-.039,.78,.42,.013,'#64849a',4);rotateBatch(start,xx,zz,.25);
  box(9.14,1.065,6.59,.66,.035,.23,'#343c42');for(let i=0;i<11;i++)for(let j=0;j<3;j++)box(8.85+i*.056,1.088,6.52+j*.049,.043,.012,.036,'#656b70');
  ellipse(9.62,1.075,6.59,.07,.034,.105,'#3b4549');for(let i=0;i<3;i++)box(11.15,1.067+i*.021,6.85,.34,.02,.28,['#eee9df','#c7d4ca','#d4b8ba'][i],1);cylinder(11.38,1.17,7.45,.076,.065,.19,'#f1e9dd');cylinder(11.38,1.267,7.45,.062,.062,.008,'#584134');
  proportionBatch(deskBatch,10,7,.88,.88,.94);
  start=data.length;chair(10,5.78,'#41494f');rotateBatch(start,10,5.78,Math.PI);obstacle(10,5.78,.78,.78);
  cabinet(13.45,4.38,2.65,accent);shelving(6.32,4.42,2.2);
  couch(6.43,10.25,carla?'#b98e99':'#8baa9f');{const start=data.length;box(6.43,.39,11.50,1.25,.12,.58,wood,1);for(const x of [6.00,6.86])box(x,.20,11.50,.075,.31,.40,champagne);modelPlacements.push({kind:'coffee-table',x:6.43,z:11.5,w:1.25,d:0.58,height:0.45,yaw:0,start,end:data.length});}obstacle(6.43,11.50,1.25,.58);
  start=data.length;decorPanel(r-.13,9.20,dark);rotateBatch(start,r-.13,9.20,-Math.PI/2);pot(5.15,7.9,.85);pot(14.78,11.9,1.05);pot(14.65,6.15,.74);pot(5.25,12.25,.68);
  livedInOffice(carla,l,r,accent,dark,wood,champagne);
 }else if(bath){
  // Two porcelain basin bowls, stone vanity, chrome faucets and towel shelves.
  box(10,.024,6.53,3.55,.030,.84,'#bdc9c2',7);
  box(10,.53,5.62,3.18,.88,.86,'#b3c5bf',1);box(10,1.02,5.62,3.38,.13,.98,'#ebece6',13);obstacle(10,5.62,3.38,.98);
  for(const x of [9.18,10.82]){ellipse(x,1.13,5.62,.49,.13,.32,'#f8f8f5',13);ellipse(x,1.20,5.62,.35,.035,.22,'#acbdc0');rod([x,1.08,5.27],[x,1.43,5.27],.034,'#aab6b8');rod([x,1.43,5.27],[x,1.43,5.52],.035,'#aab6b8');}
  // Privacy stall with door standing partly open; toilet and paper holder.
  box(12.58,1.26,7.20,2.35,2.40,.08,'#a1b0aa');obstacle(12.58,7.20,2.35,.09);
  box(12.58,1.26,10.25,2.35,2.40,.08,'#a1b0aa');obstacle(12.58,10.25,2.35,.09);
  box(11.50,1.26,9.72,.09,2.40,1.0,'#a1b0aa');obstacle(11.50,9.72,.09,1.0);
  box(13.30,.58,8.74,.44,.86,.75,'#f4f4ef');
   ellipse(12.81,.16,8.74,.33,.16,.28,'#f4f4ef',13);
   ellipse(12.68,.43,8.74,.48,.215,.38,'#f7f7f3',13);
   ellipse(12.68,.615,8.74,.31,.022,.215,'#a6babb',13);
   // Annular seat and sloping inner porcelain: the aperture remains visible when the hinged lid lifts.
   for(let i=0;i<40;i++){const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
    const ring=(angle,rx,rz,y)=>[12.68+rx*Math.cos(angle),y,8.74+rz*Math.sin(angle)];
    quad(ring(a,.44,.34,.62),ring(b,.44,.34,.62),ring(b,.39,.30,.70),ring(a,.39,.30,.70),'#f7f7f3',13);
    quad(ring(a,.39,.30,.70),ring(b,.39,.30,.70),ring(b,.30,.215,.70),ring(a,.30,.215,.70),'#ebefec',13,[0,1,0]);
    quad(ring(a,.30,.215,.70),ring(b,.30,.215,.70),ring(b,.25,.16,.625),ring(a,.25,.16,.625),'#d0dbd9',13);
   }
   obstacle(13.02,8.74,1.0,.85);
  cylinder(13.0,1.06,9.9,.10,.10,.23,'#f1efeb');box(13.04,.98,9.99,.23,.055,.10,champagne);
  cabinet(7.10,5.48,1.18,'#d2d2c7');pot(6.82,11.30,.72);pot(13.15,11.43,.78);
  cylinder(7.04,.30,7.3,.22,.21,.6,'#a4a9a7');box(6.26,1.28,8.55,.065,.18,.60,'#a2b9b1',2);box(6.29,1.25,8.55,.055,.075,.64,'#bac4c0');
 }else if(relax){
  // Ordinary daytime staff break room: left seating, right kitchen and dining.
  const layout=RELAX_LAYOUT,{sofas,table,dining,coffee:coffeePos,kitchen,microwave,lamps}=layout;
  box(6.6,.024,9.25,5.5,.04,4.4,'#c4beb1',7);
  for(const sofa of sofas)loungeSofa(sofa);
  for(const lamp of lamps)relaxFloorLamp(lamp.x,lamp.z);
  const screen=layout.screen;
  box(screen.x,screen.y,screen.z,screen.w,screen.h,.10,'#303335');
  box(screen.x,screen.y,screen.z-.056,screen.w-.09,screen.h-.09,.019,'#20272a');
  box(screen.x,screen.y-screen.h/2+.033,screen.z-.070,.045,.009,.006,'#626965');
  {const start=data.length;cabinet(screen.x,13.50,2.35,'#c8c6b9');rotateBatch(start,screen.x,13.50,Math.PI);}
  // Small kitchenette with everyday cupboards, sink and refrigerator.
  cabinet(11.12,4.45,1.58,'#b8c2b9');
  box(11.12,1.022,4.45,.64,.035,.43,'#a8b2b1',12);
  box(11.12,1.047,4.45,.52,.014,.32,'#71807e',12);
  rod([11.12,1.05,4.19],[11.12,1.34,4.19],.029,'#b8c1be');
  rod([11.12,1.34,4.19],[11.12,1.34,4.39],.029,'#b8c1be');
  rod([11.12,1.34,4.39],[11.12,1.28,4.39],.029,'#b8c1be');
  softBox(15.65,1.03,4.45,.76,2.06,.77,'#d6dad5',0,.055);
  box(15.65,1.42,4.85,.70,.025,.02,'#a4aaa8');
  for(const y of [.94,1.63])box(15.39,y,4.87,.035,.23,.04,'#7f8b87',12);
  obstacle(15.65,4.45,.77,.82);
  const {x:tx,z:tz,w:tw,d:td}=table;
  ellipse(tx,.44,tz,tw/2,.055,td/2,'#90735a',1,32,12);for(const dx of [-.68,.68]){cylinder(tx+dx,.235,tz,.10,.16,.39,'#75614b',12);cylinder(tx+dx,.045,tz,.18,.20,.045,'#75614b',12);}
  obstacle(tx,tz,tw,td);
  for(let i=0;i<3;i++){const from=data.length;box(tx-.16,.508+i*.025,tz-.06,.33,.023,.22,['#98536a','#e8d9c8','#765763'][i]);if(i===2)markProp('relax-book',from);}
  {const from=data.length;cylinder(tx+.35,.555,tz+.08,.07,.065,.12,'#e9dfd0');cylinder(tx+.35,.617,tz+.08,.054,.054,.006,'#684932');markProp('relax-mug',from);}
  // Warm oak dining table, neutral chairs with upholstered seats and slim timber frames.
  const {x:dx,z:dz,w:dw,d:dd,chairXs,chairZs}=dining;
  softBox(dx,.887,dz,dw,.09,dd,'#9d785e',1,.035);
  for(const a of [-1,1])for(const b of [-1,1])box(dx+a*(dw/2-.14),.435,dz+b*(dd/2-.13),.082,.87,.082,'#8e775e',1);
  obstacle(dx,dz,dw,dd);shadowPoints.push({x:dx,z:dz,rx:1.12,rz:.57});
  for(const [row,cz] of chairZs.entries())for(const cx of chairXs){
   const start=data.length;
   for(const a of [-1,1])for(const b of [-1,1])rod([cx+a*.225,.015,cz+b*.24],[cx+a*.205,.55,cz+b*.19],.034,'#a18a70');
   softBox(cx,.54,cz,.57,.10,.55,'#b5a19a',2,.044);
   for(const a of [-1,1])rod([cx+a*.22,.49,cz-.22],[cx+a*.22,1.02,cz-.26],.032,'#a18a70');
   softBox(cx,.97,cz-.24,.54,.25,.085,'#bba9a5',2,.035);
   if(row===1)rotateBatch(start,cx,cz,Math.PI);
   obstacle(cx,cz,.60,.59);shadowPoints.push({x:cx,z:cz,rx:.34,rz:.34});
  }
  for(const cx of chairXs)for(const side of [-1,1]){
   if(cx===chairXs.at(-1)&&side===-1)continue; // Roby’s laptop space
   const zz=dz+side*.245;box(cx,.936,zz,.42,.009,.29,'#c4c6b5',2);
   cylinder(cx,.949,zz,.132,.118,.020,'#f5f2e9',13);
   cylinder(cx,.963,zz,.105,.105,.007,'#e5e3dd',13);
   for(const shift of [-.165,.17])box(cx+shift,.954,zz,.018,.02,.19,'#9ca8a7',12);
  }
  // Compact coffee cabinet immediately beside the lounge, not a showy second counter.
  coffee(coffeePos.x,coffeePos.z,'compact');
  cabinet(kitchen.x,kitchen.z,kitchen.w,'#aab5ac');
  {const {x,z}=microwave;const start=data.length;
   softBox(x,1.225,z,.87,.43,.55,'#b6bfc0',12,.035);
   softBox(x-.11,1.225,z+.289,.58,.33,.036,'#303b3e',0,.024);
   box(x-.11,1.225,z+.313,.47,.235,.010,'#526063',4);
   box(x+.162,1.225,z+.319,.037,.27,.050,'#d1d8d5',12);
   box(x+.305,1.34,z+.294,.13,.057,.015,'#314746',4);
   for(let i=0;i<3;i++)box(x+.305,1.27-i*.042,z+.296,.087,.025,.014,'#e2e4de',12);
   softBox(x+.305,1.115,z+.318,.10,.09,.038,'#3b4548',12,.018);

  }
  for(const p of layout.plants)pot(p.x,p.z,.78);
 }
 // The ceiling keeps the original height and changes only its finish.
 roofStart=data.length/10;finishedCeiling(w,d,h);
 roofEnd=data.length/10;
}
// A freestanding designer wardrobe near the main (decorative) entrance.
// Jackets are modelled as separate draped volumes, not a flat image.
function entranceWardrobe(){
 const x=1.45,z=16.02,metal='#555b5b',brass='#b6a281';
 for(const side of [-1,1]){
  rod([x+side*.97,.12,z],[x+side*.97,2.51,z],.035,metal);
  rod([x+side*.97,.085,z-.31],[x+side*.97,.085,z+.31],.036,metal);
  cylinder(x+side*.97,.043,z-.29,.065,.065,.043,brass);
  cylinder(x+side*.97,.043,z+.29,.065,.065,.043,brass);
 }
 rod([x-.97,2.49,z],[x+.97,2.49,z],.042,brass);
 box(x,.19,z,1.91,.055,.57,'#c9b39a',1);
 // Extrude each garment silhouette, with front/back fabric and soft folds.
 function garment(cx,col,lapel,button,len){
  const upper=2.24,hem=upper-len;
  rod([cx,2.48,z],[cx,2.30,z],.010,brass);
  rod([cx,2.32,z],[cx-.25,2.16,z],.014,'#b49a7e');rod([cx,2.32,z],[cx+.25,2.16,z],.014,'#b49a7e');rod([cx-.25,2.16,z],[cx+.25,2.16,z],.014,'#b49a7e');
  // Tailored torso: graduated shoulder, waist, lining and hem.
  const ys=[hem,hem+.16,2.01,2.19,upper],widths=[.235,.20,.225,.25,.115],depths=[.078,.074,.09,.078,.050];
  for(let i=0;i<ys.length-1;i++){
   const y0=ys[i],y1=ys[i+1],w0=widths[i],w1=widths[i+1],d0=depths[i],d1=depths[i+1];
   for(const face of [-1,1])quad([cx-w0,y0,z+face*d0],[cx+w0,y0,z+face*d0],[cx+w1,y1,z+face*d1],[cx-w1,y1,z+face*d1],col,2,[0,0,face]);
   for(const side of [-1,1])quad([cx+side*w0,y0,z-d0],[cx+side*w1,y1,z-d1],[cx+side*w1,y1,z+d1],[cx+side*w0,y0,z+d0],col,2,[side,0,0]);
  }
  // Collar, open lapels, front seam and cuffs.
  for(const side of [-1,1]){
   let pts=[[cx+side*.145,2.19,z+.091],[cx+side*.23,2.06,z+.093],[cx+side*.065,1.86,z+.097]];
   tri(...pts,lapel,2,[0,0,1]);
   const y0=2.16,y1=hem+.08,sx=cx+side*.22,ex=cx+side*.31;
   const A=[sx-side*.07,y0,z-.062],B=[sx+side*.09,y0,z-.062],C=[ex+side*.055,y1,z-.047],D=[ex-side*.065,y1,z-.047];
   const front=p=>[p[0],p[1],z+(p[1]===y0?.064:.055)];
   quad(front(A),front(B),front(C),front(D),col,2,[0,0,1]);quad(D,C,B,A,col,2,[0,0,-1]);
   quad(A,front(A),front(D),D,col,2,[-side,0,0]);quad(B,C,front(C),front(B),col,2,[side,0,0]);
   box(ex,y1+.045,z,.12,.07,.111,lapel,2);
  }
  box(cx,(hem+1.91)/2,z+.091,.012,1.91-hem,.011,lapel);
  for(let i=0;i<3;i++)ellipse(cx+.036,1.80-i*.17,z+.105,.015,.015,.009,button,0,9,5);
  for(const side of [-1,1])box(cx+side*.13,hem+.25,z+.086,.11,.025,.013,lapel,2);
 }
 garment(.87,'#59656d','#424c52','#a4a8a3',.93);
 const coatStart=data.length;garment(1.45,'#ad8996','#8f707c','#d6c3b9',.82);markProp('hall-coat',coatStart);
 garment(2.03,'#a8b7ae','#7e968c','#d8ddd5',.89);
 obstacle(x,z,2.06,.64);shadowPoints.push({x,z,rx:1.04,rz:.33});
 // Weighted cylindrical umbrella holder, open dark recess and folded umbrella.
 const ux=2.77,uz=16.30;
 cylinder(ux,.28,uz,.215,.185,.55,'#727f7c');
 cylinder(ux,.559,uz,.201,.201,.025,'#b8b3a5');cylinder(ux,.575,uz,.175,.175,.014,'#3f4b4a');
 const umbrellaStart=data.length;cylinder(ux+.045,.75,uz-.045,.072,.036,.66,'#777787',2);
 cylinder(ux+.045,.73,uz-.045,.078,.078,.045,'#41474c');
 rod([ux+.045,.46,uz-.045],[ux+.045,1.15,uz-.045],.015,'#55585c');
 for(let i=0;i<10;i++){let t=i*Math.PI/10,t2=(i+1)*Math.PI/10;rod([ux+.045+.062*(1-Math.cos(t)),1.15+.062*Math.sin(t),uz-.045],[ux+.045+.062*(1-Math.cos(t2)),1.15+.062*Math.sin(t2),uz-.045],.019,'#51453e')}
 cylinder(ux+.045,.420,uz-.045,.020,.011,.10,'#4e5558');markProp('hall-umbrella',umbrellaStart);obstacle(ux,uz,.45,.45);
}
function buildOtherRoom(zone){
 if(zone!=='hall'){compactRoom(zone);return}
 data=[];glassData=[];corridorData=[];obstacles=[];shadowPoints=[];worldLabels=[];lights=[];
 let hall=zone==='hall',wall='#ebe5db',doors=OFFICE_DOORS[zone];
 box(10,-.20,8.55,20.45,.38,17.45,'#747c80');box(10,-.02,8.55,20.2,.045,17.2,'#bd9873',9);
 // Segmented walls around actual door apertures and lintels.
 for(let side of ['front','back','left','right']){
  if(hall&&side==='right'){let a=data.length,b=glassData.length;exteriorWindows('x',[1.65,4.35,7.05,9.75,12.45,15.15],2.42,17.1);for(let i=a;i<data.length;i+=10){data[i]=20-data[i];data[i+3]=-data[i+3]}for(let i=b;i<glassData.length;i+=10){glassData[i]=20-glassData[i];glassData[i+3]=-glassData[i+3]}continue}
  if(side==='back'&&!hall&&zone!=='room3'){exteriorWindows('z',[2.3,5.0,15.0,17.7],2.35,20);continue}
  const horizontal=side==='front'||side==='back',len=horizontal?20:17.1;
  let ds=doors.filter(d=>d.side===side).map(d=>horizontal?d.x:d.z).sort((a,b)=>a-b),last=0;if(hall&&side==='front')ds.push(5);const half=hall&&side==='front'?2.30:STANDARD_DOOR.openingHalf;
  let wallBox=(lo,hi,y=2.85,h=5.70,col=wall,mat=0)=>{
   if(hi-lo<.005)return;let mid=(lo+hi)/2;
   if(horizontal)box(mid,y,side==='front'?17.2:-.12,hi-lo,h,.24,col,mat);else box(side==='right'?20.12:-.12,y,mid,.24,h,hi-lo,col,mat);
  };
  for(let pos of ds){const top=side==='front'?4.09:STANDARD_DOOR.openingTop;wallBox(last,pos-half);wallBox(pos-half,pos+half,(5.7+top)/2,5.7-top);last=pos+half}
  wallBox(last,len);
  // Skirting and upper trim must stand proud of plaster. Previously both
  // used exactly the same wall faces, causing depth-buffer flicker.
  function trimBox(lo,hi,y,h,col){
   const thickness=.05,protrusion=.043,offset=protrusion-thickness/2;
   // Butt the horizontal trims against the west trim to avoid coplanar
   // caps at the two interior corners.
   if(horizontal)lo=Math.max(lo,protrusion);
   if(hi-lo<.005)return;
   const mid=(lo+hi)/2;
   if(horizontal)box(mid,y,side==='front'?17.08-offset:offset,hi-lo,h,thickness,col);
   else box(side==='right'?20-offset:offset,y,mid,thickness,h,hi-lo,col);
  }
  let boundaries=[0,...ds.flatMap(v=>[v-half,v+half]),len];for(let i=0;i<boundaries.length-1;i+=2){let lo=boundaries[i],hi=boundaries[i+1];trimBox(lo,hi,.12,.24,'#a69a87')}
  trimBox(0,len,5.57,.14,'#929da0');
 }
 // The doors' slim jambs are modelled by the scene renderer.
 // Natural wood wall cladding between the five usable destinations.
 if(hall){
  // The original 20 x 17.1 metre entry is divided exactly in half.
  // West: entry corridor and the five existing room doors.
  // East: a real conference room enclosed by full-height black-framed glass.
  // Oak-parquet hall, elegant reception and pastel lounge bench.
  box(5,.018,8.7,3.8,.025,11.0,'#b4ad99',7);
  box(7.7,.56,15.1,2.1,1.10,.72,'#b8c5bc',1);box(7.7,1.13,15.1,2.24,.12,.84,'#e7e1d6');obstacle(7.7,15.1,2.24,.8);
  for(let i=0;i<15;i++)box(6.73+i*.136,.56,15.48,.055,.90,.026,'#ae9474',1);
  box(7.45,1.15,15.06,.40,.045,.28,'#78898b');cylinder(8.36,1.30,15.13,.09,.075,.29,'#e1d6c6');
  // Upholstered waiting bench and low sculptural table along the glazed side.
  box(8.68,.37,12.80,1.75,.65,.65,'#b88693',2);box(8.68,.73,12.80,1.70,.13,.62,'#d8b8b8',2);obstacle(8.68,12.80,1.75,.70);
  for(const z of [1.1,11.1]){plant(8.85,z,.9);obstacle(8.85,z,.65,.65)}
  plant(2.6,1.05);entranceWardrobe();
  // Stone plinth and stepped timber cladding welcome visitors.
  box(5,.024,16.35,4.55,.035,1.45,'#e0d9ce',7);
  // Plain warm-white plaster between the new office doors.
  const frame='#333a3f',glass='#b2d8ec',left=0,right=17.1,doorLo=7.15,doorHi=9.95;const partitionStart=data.length,partitionGlassStart=glassData.length;
  // Actual glass barrier with a 2.8 m opening, black jambs, overhead track.
  box(10,5.55,8.55,.16,.22,17.1,frame);
  function glassPanel(lo,hi){if(hi-lo<.005)return;
   box(10,.09,(lo+hi)/2,.14,.12,hi-lo,frame);
   const segments=Math.max(1,Math.ceil((hi-lo)/2.45));
   for(let j=0;j<=segments;j++){let z=lo+(hi-lo)*j/segments;box(10,2.75,z,.15,5.45,.085,frame)}
   for(let j=0;j<segments;j++){let a=lo+(hi-lo)*j/segments+.045,b=lo+(hi-lo)*(j+1)/segments-.045;
    const save=data;data=glassData;quad([10,.16,a],[10,.16,b],[10,5.45,b],[10,5.45,a],glass,10,[1,0,0]);quad([10.013,4.52,a+.03],[10.013,4.52,b-.03],[10.013,4.58,b-.03],[10.013,4.58,a+.03],'#edf2f2',11,[1,0,0]);data=save;
   }
   obstacle(10,(lo+hi)/2,.15,hi-lo);
  }
  glassPanel(left,doorLo);glassPanel(doorHi,right);
  box(10,4.08,8.55,.17,.14,2.80,frame);{const save=data;data=glassData;quad([10,4.16,7.15],[10,4.16,9.95],[10,5.45,9.95],[10,5.45,7.15],glass,10,[1,0,0]);data=save;}
  partition=data.splice(partitionStart);partitionGlass=glassData.splice(partitionGlassStart);
  // The meeting room seen through the glass: oak table, charcoal acoustic
  // floor, managerial swivel seats and two suspended linear luminaires.
  box(15,.025,8.55,8.7,.045,15.4,'#6d8584',7);
  const tableBatch=data.length;
  box(15,.93,8.55,3.10,.15,9.0,'#cba77e',1);
  box(15,1.015,8.55,2.98,.035,8.86,'#d9b990',1);
  for(const z of [5.1,8.55,12.0]){box(15,.46,z,.18,.84,1.85,'#373d41');box(15,.07,z,2.55,.12,.25,'#4e5558')}
  proportionBatch(tableBatch,15,8.55,1,.88,1);obstacle(15,8.55,3.2,9.05);
  for(let i=0;i<5;i++){let z=4.95+i*1.80;for(const side of [-1,1]){let x=15+side*2.15,from=data.length;chair(x,z,'#3f474e');rotateBatch(from,x,z,side*Math.PI/2);obstacle(x,z,.72,.72)}}
  for(const z of [3.4,13.70]){let from=data.length;chair(15,z,'#3f474e');if(z<8.55)rotateBatch(from,15,z,Math.PI);obstacle(15,z,.72,.72)}
  // Meeting notepads, glasses, water bottles and a central cable channel.
  const meetingProps=data.length;
  for(let i=0;i<5;i++){let z=4.95+i*1.80;
   for(const side of [-1,1]){let x=15+side*.96;box(x,1.05,z,.31,.026,.26,'#e9e3da');box(x+.09,1.073,z+.03,.016,.018,.22,'#42566b');cylinder(15+side*.46,1.12,z+.31,.06,.055,.17,'#b1c8cc',13);cylinder(15+side*.46,1.217,z+.31,.047,.047,.025,'#6a8c80',12)}
   box(15,1.057,z,.13,.025,.25,'#4c565a');
  }
  proportionBatch(meetingProps,15,8.55,1,.88,1);
  for(const z of [6.1,11.0]){
    for(const zz of [z-1.30,z+1.30])rod([15,5.68,zz],[15,3.55,zz],.014,'#343c40');
    box(15,3.53,z,.18,.10,3.35,'#454e52');box(15,3.46,z,.13,.04,3.2,'#fff0ce',3);
  }
  box(15,2.65,.21,5.0,2.7,.12,'#253038');box(15,2.65,.29,4.78,2.45,.028,'#8aa4b6',4);
  box(15,.43,1.0,4.9,.84,.8,'#a79c8f',1);obstacle(15,1.0,4.9,.8);
  plant(18.9,1.1);plant(18.9,16.0);

 }else{
  // Bathroom has a solid privacy wall, not an exterior window.
  if(zone!=='room3'){box(10,2.85,.055,7.3,5.42,.1,'#b28a64',1);for(let x=6.5;x<13.7;x+=.71)box(x,2.85,.12,.028,5.4,.02,'#907357');}
  plant(1,1);plant(19,1);plant(1,16);plant(19,16);
  if(zone==='carla'){payrollDesk();shelving(3,2.35,2.65);shelving(17,2.35,2.65);couch(5.1,10.5,'#79938d');couch(14.9,10.5,'#a77880');box(10,.045,4.5,8.6,.04,4.5,'#b37a7d',7)}
  else if(zone==='room3'){
   // Ceramic vanity, bowls and restroom partitions.
   for(let x=0.5;x<20;x+=1)box(x,1.30,.025,.985,2.45,.075,'#e5e3dd');
   box(10,.52,1.6,5.3,1.03,1.25,'#a69b90',1);box(10,1.07,1.6,5.5,.15,1.43,'#f3f1e9');obstacle(10,1.6,5.5,1.43);
   for(const x of [8.6,11.4]){ellipse(x,1.16,1.64,.58,.11,.44,'#ffffff');ellipse(x,1.24,1.64,.40,.035,.28,'#adbfc4');rod([x,1.17,1.14],[x,1.48,1.14],.045,'#9bafb4');rod([x,1.48,1.14],[x,1.48,1.37],.04,'#9bafb4');}
   box(10,2.10,.13,5.35,1.55,.09,'#879b9d');box(10,2.10,.19,5.15,1.37,.028,'#cbdde1',4);
   for(const z of [4.5,8,11.5]){
    box(18.9,1.5,z-1.6,2.0,3.0,.13,'#c3c4bc');box(17.9,1.5,z,.1,3.0,3.2,'#b5bab4');obstacle(17.9,z,.15,3.2);
    box(19,.47,z,.78,.85,.58,'#f1f0eb');ellipse(18.55,.44,z,.53,.26,.40,'#f8f6f1');ellipse(18.55,.66,z,.41,.035,.30,'#aebfc2');
   }
   box(3.0,.83,2.1,1.3,1.65,.43,'#beb9ac');obstacle(3.0,2.1,1.3,.43);
  }else if(zone==='room4'){
   box(10,.026,8.35,9.3,.036,7.2,'#a7a49a',7);
   couch(5.2,6.1,'#9c7d91');couch(14.8,6.1,'#79968e');
   couch(10,11.25,'#7f8e98');box(10,.44,8.5,2.9,.13,1.4,'#b58f6e',1);for(let x of [8.85,11.15])box(x,.23,8.5,.09,.38,1.15,'#636d70');obstacle(10,8.5,2.9,1.4);
   coffee();shelving(17.3,2.5,2.8);
   box(10,2.42,.21,4.0,1.3,.10,'#796c61',1);box(10,2.42,.27,3.8,1.10,.025,'#e0cba9');box(9.2,2.57,.29,1.0,.65,.016,'#b17f90');box(10.7,2.34,.29,1.0,.68,.016,'#81a19b');
  }
  else if(zone==='boss'){box(10,.026,4.5,8.7,.04,5.0,'#8c94ad',7);box(10,.48,3.25,4.1,.94,1.65,'#777f83');box(10,1.00,3.25,4.3,.14,1.7,'#b28a64',1);box(10,1.4,3.08,.88,.65,.09,'#252b30');box(10,1.4,3.14,.80,.56,.022,'#506c80',4);chair(10,4.60,'#374653');obstacle(10,3.25,4.1,1.65);couch(5.1,10.5,'#79938d');couch(14.9,10.5,'#a77880');shelving(3,2.35,2.65);shelving(17,2.35,2.65)}
 }
 roofStart=data.length/10;finishedCeiling(20,17.1,5.7,true);
 roofEnd=data.length/10;
}

export function officeLayout(zone, roles, available=new Set()){
 partition=[];partitionGlass=[];rugSurfaces=[];modelPlacements=[];propPlacements=[];if(zone==='dive')buildRoom(roles);else buildOtherRoom(zone);
 const models=modelPlacements.filter(m=>available.has(m.kind)).map(m=>({...m,fallback:data.slice(m.start,m.end)}));
 const props=propPlacements.map(m=>({...m,raw:data.slice(m.start,m.end)}));
 const skip=[{start:roofStart*10,end:roofEnd*10},...models,...props].sort((a,b)=>a.start-b.start);
 let solid=[],cursor=0;for(const m of skip){if(m.start<cursor)throw Error('Overlapping furniture geometry');solid=solid.concat(data.slice(cursor,m.start));cursor=m.end;}solid=solid.concat(data.slice(cursor));
 return {solid,roof:data.slice(roofStart*10,roofEnd*10),glass:glassData,corridor:corridorData,partition,partitionGlass,obstacles,shadowPoints,rugSurfaces,models,props};
}


