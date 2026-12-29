// Mission text is deliberately centralized here. Replace each provisional
// clue when the seven real personal objects have been agreed, without
// touching the world geometry, multiplayer API or salary cinematic.
export const CARLA_NOTICE={
 heading:'DIVE, LEGGETE QUI!',
 title:'Per tutte le Dive',
 paragraphs:[
  'Ragazze, è arrivato il mio unico giorno di lavoro del mese e ho bisogno del vostro aiuto per premere il tasto!',
  'Sulla scrivania di ognuna di voi ho lasciato un indizio. Leggetelo per capire che cosa dovete cercare.',
  'Quando avrete trovato il vostro oggetto, portatemelo in ufficio. Ho bisogno di tutte voi!'
 ],
 signature:'Carla'
};
export const DESK_CLUES={
 alice:'Cerca una piccola scatolina lilla. Quando la trovi, portala a Carla.',
 sofia:'Cerca una piccola scatolina arancione. Quando la trovi, portala a Carla.',
 annalisa:'Cerca una piccola scatolina rossa. Quando la trovi, portala a Carla.',
 michela:'Cerca una piccola scatolina rosa. Quando la trovi, portala a Carla.',
 elisabetta:'Cerca una piccola scatolina viola. Quando la trovi, portala a Carla.',
 federica:'Cerca una piccola scatolina azzurra. Quando la trovi, portala a Carla.',
 lou:'Cerca una piccola scatolina verde. Quando la trovi, portala a Carla.'
};
export const BOARD_LOCATION={x:10,y:2.13,z:.302,ax:10,az:2.65};
export function deskNoteLocation(r){
 const [x,z]=r.desk;
 // Countertops are actually scaled to 88% of their original vertical size.
 return {x:x-.655,y:.967,z:z+.31,ax:x-.82,az:z+.86};
}
export function emptyNoteProgress(){return {board:false,clues:{}};}
export function noteStage({progress,mode,role,roles,picked,done,pressed,second}){
 if(second)return 'meeting';
 if(pressed)return 'pressed';
 if(roles.every(r=>done[r.id]))return 'button';
 const active=mode==='solo'?roles.map(r=>r.id):[role];
 if(active.some(id=>picked[id]&&!done[id]))return 'delivery';
 if(active.every(id=>done[id]))return 'wait';
 if(!progress.board)return 'board';
 if(active.some(id=>!done[id]&&!picked[id]&&!progress.clues[id]))return 'desk';
 return 'search';
}
export function noteCanRead(mode,role,owner){return mode==='solo'||role===owner;}

export function buildMissionNotes(T,{group,roles,themes,station,textureCanvas,canvasMap,toX,toZ,valid}){
 const paperMaterial=cv=>{const map=canvasMap(cv);return new T.MeshStandardMaterial({map,roughness:.92,metalness:0,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.065});};
 const fit=(ctx,text,width,px,weight=800,family='system-ui, sans-serif')=>{
  ctx.font=weight+' '+px+'px '+family;while(ctx.measureText(text).width>width&&px>10){ctx.font=weight+' '+(--px)+'px '+family;}return px;
 };
 function paper(w,h,cv,backColor=0xffeed3){
  const g=new T.Group();
  const back=new T.Mesh(new T.BoxGeometry(w+.010,h+.010,.009),new T.MeshStandardMaterial({color:backColor,roughness:.98}));
  const face=new T.Mesh(new T.PlaneGeometry(w,h),paperMaterial(cv));face.position.z=.0055;g.add(back,face);return g;
 }
 // Original physical board; no floating HUD marker. Paper and sign move
 // together with the back wall in overview mode.
 const board=new T.Group();board.userData.wall='back';group.add(board);
 const boardTarget=station('carla-notice','Foglietto di Carla',BOARD_LOCATION.ax,BOARD_LOCATION.az,[BOARD_LOCATION.x,BOARD_LOCATION.y,BOARD_LOCATION.z],'mission-notice',{precise:true,boardReach:true});
 boardTarget.hit.radius=.64;
 const headerCanvas=textureCanvas(1024,112),hc=headerCanvas.getContext('2d');
 hc.fillStyle='#fffbec';hc.fillRect(0,0,1024,112);hc.strokeStyle='#ad4a49';hc.lineWidth=7;hc.strokeRect(4,4,1016,104);
 hc.fillStyle='#aa353c';hc.textAlign='center';hc.textBaseline='middle';fit(hc,CARLA_NOTICE.heading,950,83,900);hc.fillText(CARLA_NOTICE.heading,512,55);
 const header=paper(3.76,.31,headerCanvas,0xf5ebd2);header.position.set(toX(10),2.71,toZ(.288));header.userData.target=boardTarget;board.add(header);
 const generic=textureCanvas(160,115),gc=generic.getContext('2d');
 gc.fillStyle='#fffef6';gc.fillRect(0,0,160,115);gc.fillStyle='#ddd7c2';gc.fillRect(0,0,160,10);gc.strokeStyle='#827a62';gc.globalAlpha=.52;gc.lineWidth=3.5;gc.lineCap='round';
 for(let i=0;i<4;i++){gc.beginPath();gc.moveTo(20,33+i*16);gc.lineTo(120-(i%3)*16,33+i*16);gc.stroke();}
 gc.globalAlpha=1;
 const notePositions=[];
 for(const side of [-1,1])for(let row=0;row<2;row++)for(let col=0;col<4;col++)notePositions.push({x:10+side*(.83+col*.39),y:2.36-row*.37+((col%2)*.035-.02),turn:side*(col%2?.085:-.055)+(row?-.04:0)});
 const decorations=new T.InstancedMesh(new T.PlaneGeometry(.31,.255),new T.MeshStandardMaterial({map:canvasMap(generic),color:0xffffff,roughness:.98,side:T.DoubleSide}),notePositions.length);
 const palette=[0xffe6a3,0xe9b9cf,0xc0dfc9,0xc5d5eb,0xecccb0,0xffefb9],dummy=new T.Object3D();
 for(let i=0;i<notePositions.length;i++){
  const p=notePositions[i];dummy.position.set(toX(p.x),p.y,toZ(.285+(i%3)*.002));dummy.rotation.set(0,0,p.turn);dummy.updateMatrix();decorations.setMatrixAt(i,dummy.matrix);decorations.setColorAt(i,new T.Color(palette[i%palette.length]));
 }
 decorations.instanceMatrix.needsUpdate=true;decorations.instanceColor.needsUpdate=true;board.add(decorations);
 const cv=textureCanvas(512,424),g=cv.getContext('2d'),gradient=g.createLinearGradient(0,0,0,424);
 gradient.addColorStop(0,'#ffeeb1');gradient.addColorStop(1,'#ffda79');g.fillStyle=gradient;g.fillRect(0,0,512,424);g.fillStyle='#efcb72';g.fillRect(0,0,512,22);
 g.fillStyle='#783c37';g.font='800 52px system-ui';g.textAlign='center';g.fillText('PER LE DIVE',256,100);
 g.strokeStyle='#9f7950';g.lineWidth=5;g.lineCap='round';for(let i=0;i<4;i++){g.beginPath();g.moveTo(55,150+i*35);g.lineTo(430-(i%2)*28,150+i*35);g.stroke();}
 g.fillStyle='#7d3c3b';g.font='italic 64px Georgia';g.textAlign='right';g.fillText('Carla',456,370);
 const main=paper(.88,.70,cv,0xe8c06a);main.position.set(toX(BOARD_LOCATION.x),BOARD_LOCATION.y,toZ(BOARD_LOCATION.z));main.rotation.z=-.035;main.userData.target=boardTarget;board.add(main);
 const pin=new T.Mesh(new T.SphereGeometry(.027,10,8),new T.MeshStandardMaterial({color:0xb5373c,roughness:.55}));pin.position.set(.03,.321,.019);main.add(pin);boardTarget.prop=main;
 // One actual named clue on the left side of every desk, separate from the
 // keyboard, mug and ordinary paper stack. All are readable in solo testing;
 // online reading the note is personal, without exposing anyone else's clue.
 const desks=[];
 for(const r of roles){
  const p=deskNoteLocation(r),theme=themes[r.id],cv=textureCanvas(384,340),ctx=cv.getContext('2d');
  ctx.fillStyle='#fffdf3';ctx.fillRect(0,0,384,340);ctx.fillStyle=theme?.paper||'#f2e7da';ctx.fillRect(0,0,384,67);
  ctx.fillStyle=theme?.accent||'#624c60';ctx.fillRect(0,65,384,8);ctx.textAlign='center';ctx.textBaseline='middle';fit(ctx,'INDIZIO',340,58,900);ctx.fillText('INDIZIO',192,34);
  ctx.fillStyle='#343632';fit(ctx,r.name.toUpperCase(),340,48,800);ctx.fillText(r.name.toUpperCase(),192,131);
  ctx.strokeStyle='#b8b2a1';ctx.lineWidth=4;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(46,189+i*30);ctx.lineTo(338-(i%2)*50,189+i*30);ctx.stroke();}
  ctx.fillStyle=theme?.accent||'#624c60';ctx.font='italic 30px Georgia';ctx.textAlign='right';ctx.fillText('Carla',336,310);
  const note=paper(.31,.28,cv,0xe8e0cb);note.position.set(toX(p.x),p.y,toZ(p.z));note.rotation.order='YXZ';note.rotation.x=-Math.PI/2+.23;note.rotation.y=-.095;group.add(note);
  let approach={x:p.ax,z:p.az};
  if(valid&&!valid(toX(approach.x),toZ(approach.z),true)){
   const [x,z]=r.desk;const choices=[[-.95,.96],[-.65,1.08],[-1.28,.83],[-1.45,.68],[1.10,.88]];
   for(const [dx,dz] of choices){const xx=x+dx,zz=z+dz;if(valid(toX(xx),toZ(zz),true)){approach={x:xx,z:zz};break;}}
  }
  const q=station('clue-'+r.id,'Indizio',approach.x,approach.z,[p.x,p.y,p.z],'mission-clue',{owner:r.id,precise:true});q.hit.radius=.24;q.prop=note;note.userData.target=q;desks.push(q);
 }
 return {boardTarget,desks};
}
