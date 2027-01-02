// Mission text is deliberately centralized here. Replace each provisional
// clue when the seven real personal objects have been agreed, without
// touching the world geometry, multiplayer API or salary cinematic.
export const CARLA_NOTICE={
 heading:'DIVE CREW',
 title:'Per tutte le Dive',
 paragraphs:[
  'Ragazze, è arrivato il mio unico giorno di lavoro del mese e ho bisogno del vostro aiuto per premere il tasto!',
  'Sulla scrivania di ognuna di voi ho lasciato un post-it. Leggetelo per capire che cosa dovete cercare.',
  'Quando avrete trovato il vostro oggetto, portatemelo in ufficio. Ho bisogno di tutte voi!'
 ],
 signature:'Carla'
};
export const DESK_CLUES={
 alice:'Il confine tra i buoni propositi e altri cinque minuti.',
 sofia:'Non ha mai fatto un contratto, ma continua a crescere.',
 annalisa:'Cerca una piccola scatolina rossa. Quando la trovi, portala a Carla.',
 michela:'La soluzione non resterà ad aspettarti.',
 elisabetta:'Il falegname avrebbe qualcosa da ridire.',
 federica:'Cerca una piccola scatolina azzurra. Quando la trovi, portala a Carla.',
 lou:'Cerca una piccola scatolina verde. Quando la trovi, portala a Carla.'
};
export const BOARD_LOCATION={x:11.46,y:1.99,z:.287,ax:11.46,az:1.50};
export const BOARD_READ_TASK='notice:carla';
export const boardReadInRoom=tasks=>tasks.some(q=>q.task===BOARD_READ_TASK);
export const nearCarlaNotice=(zone,x,z)=>zone==='dive'&&Math.hypot(x-BOARD_LOCATION.ax,z-BOARD_LOCATION.az)<=1.8;
export function deskNoteLocation(r){
 const [x,z]=r.desk;
 // Countertops are actually scaled to 88% of their original vertical size.
 return {x:x-.655,y:.9203,z:z+.31,ax:x-.82,az:z+.86};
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

export function buildMissionNotes(T,{group,roles,themes,station,textureCanvas,canvasMap,toX,toZ,valid,boardRead=false}){
 const paperMaterial=cv=>{const map=canvasMap(cv);return new T.MeshStandardMaterial({map,roughness:.92,metalness:0,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.065});};
 const fit=(ctx,text,width,px,weight=800,family='system-ui, sans-serif')=>{
  ctx.font=weight+' '+px+'px '+family;while(ctx.measureText(text).width>width&&px>10){ctx.font=weight+' '+(--px)+'px '+family;}return px;
 };
 function paper(w,h,cv,backColor=0xffeed3){
  const g=new T.Group();
  // A real thin sheet (not a rigid plaque): the top adheres to the surface,
  // the lower edge and one corner curl away, with tiny diagonal creases.
  const geom=new T.PlaneGeometry(w,h,18,18),pos=geom.attributes.position,amplitude=Math.min(w,h)*.021;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),u=x/w+.5,v=y/h+.5,lo=1-v;
   const folds=(Math.abs(Math.sin(u*11+v*9))*.33+Math.abs(Math.sin(u*22-v*13))*.14)*lo;
   const corner=Math.pow(u,6)*Math.pow(lo,4)*2.1;
   pos.setXYZ(i,x+Math.sin(v*13)*amplitude*.11*lo,y+Math.sin(u*17)*amplitude*.09*lo,.002+amplitude*(folds+corner+.21*lo*lo));
  }
  pos.needsUpdate=true;geom.computeVertexNormals();
  // Subtle adhesive strip and soft creases printed into the paper texture.
  const ctx=cv.getContext('2d');ctx.save();ctx.fillStyle='rgba(117,87,36,.045)';ctx.fillRect(0,0,cv.width,cv.height*.12);
  for(const [x0,y0,x1,y1] of [[.06,.53,.73,.92],[.45,.20,.98,.69],[.36,.98,.98,.77]]){
   ctx.lineWidth=Math.max(1,cv.width*.004);ctx.strokeStyle='rgba(104,77,32,.065)';ctx.beginPath();ctx.moveTo(x0*cv.width,y0*cv.height);ctx.lineTo(x1*cv.width,y1*cv.height);ctx.stroke();
   ctx.strokeStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.moveTo(x0*cv.width,y0*cv.height+2);ctx.lineTo(x1*cv.width,y1*cv.height+2);ctx.stroke();
  }ctx.restore();
  const mat=paperMaterial(cv);mat.side=T.DoubleSide;
  const face=new T.Mesh(geom,mat);face.castShadow=true;face.receiveShadow=true;g.add(face);return g;
 }
 // Giant wall-mounted slate, with the original readable mission note.
 const board=new T.Group();board.name='Lavagna delle Dive';board.userData.wall='back';group.add(board);
 const boardTarget=station('carla-notice','Lavagna delle Dive',BOARD_LOCATION.ax,BOARD_LOCATION.az,[BOARD_LOCATION.x,BOARD_LOCATION.y,BOARD_LOCATION.z],'mission-notice',{precise:true,boardReach:true});
 boardTarget.hit.radius=.82;
 const slate=textureCanvas(1536,704),hc=slate.getContext('2d');
 const grad=hc.createLinearGradient(0,0,1536,704);grad.addColorStop(0,'#262b28');grad.addColorStop(.55,'#171c1b');grad.addColorStop(1,'#222725');
 hc.fillStyle=grad;hc.fillRect(0,0,1536,704);
 let seed=807;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296};
 for(let i=0;i<8500;i++){hc.fillStyle=rand()<.52?'rgba(234,239,231,.035)':'rgba(0,0,0,.06)';hc.fillRect(rand()*1536,rand()*704,1+rand()*2,1+rand()*2);}
 hc.save();hc.globalAlpha=.045;hc.lineCap='round';hc.strokeStyle='#e2e4d8';
 for(let i=0;i<46;i++){const x=70+rand()*1396,y=90+rand()*550;hc.lineWidth=7+rand()*14;hc.beginPath();hc.moveTo(x,y);hc.lineTo(Math.min(1490,x+60+rand()*250),y+rand()*10-5);hc.stroke();}
 hc.restore();
 // Hand-drawn uppercase chalk strokes, with individual irregularities.
 const glyph={
 D:[[[0,1],[0,0],[.45,0],[.86,.19],[.94,.53],[.76,.82],[.42,1],[0,1]]],
 I:[[[.12,0],[.80,0]],[[.46,0],[.46,1]],[[.12,1],[.80,1]]],
 V:[[[0,0],[.46,1],[.92,0]]],
 E:[[[.88,0],[0,0],[0,1],[.88,1]],[[0,.50],[.66,.50]]],
 C:[[[.88,.17],[.66,.02],[.26,.04],[.06,.32],[.04,.69],[.3,.96],[.82,.88]]],
 R:[[[0,1],[0,0],[.52,0],[.85,.13],[.90,.32],[.70,.47],[0,.49]],[[.40,.49],[.94,1]]],
 W:[[[0,0],[.23,1],[.49,.33],[.71,1],[.98,0]]],
 L:[[[0,0],[0,1],[.87,1]]],
 G:[[[.88,.17],[.66,.02],[.26,.04],[.06,.32],[.04,.69],[.3,.96],[.82,.88],[.90,.55],[.54,.55]]],
 T:[[[0,0],[.92,0]],[[.46,0],[.46,1]]],
 Q:[[[.48,0],[.17,.09],[.04,.42],[.08,.76],[.33,.97],[.70,.96],[.91,.73],[.94,.40],[.77,.10],[.48,0]],[[.60,.70],[.99,1.08]]],
 U:[[[0,0],[.02,.68],[.14,.91],[.44,1],[.76,.93],[.91,.70],[.92,0]]]
 };
 hc.lineCap='round';hc.lineJoin='round';
 const chalkPath=(path,width=8)=>{
  for(let pass=0;pass<4;pass++){
   hc.beginPath();for(let j=0;j<path.length;j++){const [x,y]=path[j],xx=x+(rand()-.5)*2.8,yy=y+(rand()-.5)*2.8;j?hc.lineTo(xx,yy):hc.moveTo(xx,yy);}
   hc.strokeStyle=pass===0?'rgba(226,228,214,.77)':'rgba(250,248,232,.25)';hc.lineWidth=pass===0?width:Math.max(1.7,width*.4+rand()*width*.45);hc.stroke();
  }
 };
 const chalkText=(title,x,y,step,letterW,letterH,width)=>{
  for(let i=0;i<title.length;i++){
   const strokes=glyph[title[i]];if(!strokes)continue;
   const xx=x+i*step+(rand()-.5)*7,yy=y+(rand()-.5)*10;
   for(const path of strokes)chalkPath(path.map(([px,py])=>[xx+px*letterW,yy+py*letterH]),width);
  }
 };
 // Header in the centre of the slate; instructions on the left,
 // the original pinned note on the right, with a chalk arrow pointing to it.
 const title=CARLA_NOTICE.heading;
 chalkText(title,(1536-((title.length-1)*106+77))/2,91,106,77,112,9);
 chalkPath([[337,240],[520,244],[715,240],[965,236],[1199,241]],4);
 chalkText('LEGGETE QUI',105,342,69,51,76,6);
 chalkPath([[502,491],[590,500],[700,496],[813,478],[905,456],[990,438]],7);
 chalkPath([[929,417],[990,438],[946,484]],7);
 const frameMat=new T.MeshStandardMaterial({color:0x756047,roughness:.82,metalness:0});
 const frame=new T.Mesh(new T.BoxGeometry(5.62,2.60,.075),frameMat);frame.position.set(toX(10),2.27,toZ(.241));board.add(frame);
 const slateMap=canvasMap(slate);
 const slateFace=new T.Mesh(new T.PlaneGeometry(5.42,2.40),new T.MeshStandardMaterial({map:slateMap,roughness:1,emissive:0xffffff,emissiveMap:slateMap,emissiveIntensity:.13}));
 slateFace.position.set(toX(10),2.27,toZ(.281));slateFace.userData.target=boardTarget;board.add(slateFace);
 const tray=new T.Mesh(new T.BoxGeometry(5.22,.065,.16),frameMat);tray.position.set(toX(10),1.025,toZ(.34));board.add(tray);
 const chalk=new T.Mesh(new T.BoxGeometry(.16,.035,.035),new T.MeshStandardMaterial({color:0xefe9d4,roughness:.92}));chalk.position.set(toX(11.62),1.076,toZ(.34));chalk.rotation.y=.18;board.add(chalk);
 const eraser=new T.Mesh(new T.BoxGeometry(.20,.06,.10),new T.MeshStandardMaterial({color:0x66574c,roughness:.96}));eraser.position.set(toX(11.94),1.085,toZ(.34));board.add(eraser);
 const cv=textureCanvas(512,424),g=cv.getContext('2d'),gradient=g.createLinearGradient(0,0,0,424);
 gradient.addColorStop(0,'#fff5cf');gradient.addColorStop(1,'#f3d9a1');g.fillStyle=gradient;g.fillRect(0,0,512,424);
 g.fillStyle='#59463b';g.font='800 52px system-ui';g.textAlign='center';g.fillText('PER LE DIVE',256,100);
 g.strokeStyle='#a08662';g.lineWidth=5;g.lineCap='round';for(let i=0;i<4;i++){g.beginPath();g.moveTo(55,150+i*35);g.lineTo(430-(i%2)*28,150+i*35);g.stroke();}
 g.fillStyle='#694741';g.font='italic 64px Georgia';g.textAlign='right';g.fillText('Carla',456,370);
 const main=paper(1.13,.91,cv,0xe8c06a);main.position.set(toX(BOARD_LOCATION.x),BOARD_LOCATION.y,toZ(BOARD_LOCATION.z));main.rotation.z=-.052;main.userData.target=boardTarget;board.add(main);
 // The yellow note adheres along the top edge; there is no rigid backing or pin.
 boardTarget.prop=main;
 // One actual named clue on the left side of every desk, separate from the
 // keyboard, mug and ordinary paper stack. All are readable in solo testing;
 // online reading the note is personal, without exposing anyone else's clue.
 const desks=[];
 for(const r of roles){
  const p=deskNoteLocation(r),theme=themes[r.id],cv=textureCanvas(384,340),ctx=cv.getContext('2d');
  ctx.fillStyle='#fff4bc';ctx.fillRect(0,0,384,340);ctx.fillStyle=theme?.paper||'#f2e7da';ctx.fillRect(0,0,384,67);
  ctx.fillStyle=theme?.accent||'#624c60';ctx.fillRect(0,65,384,8);ctx.textAlign='center';ctx.textBaseline='middle';fit(ctx,'POST-IT',340,58,900);ctx.fillText('POST-IT',192,34);
  ctx.fillStyle='#343632';fit(ctx,r.name.toUpperCase(),340,48,800);ctx.fillText(r.name.toUpperCase(),192,131);
  ctx.strokeStyle='#b8b2a1';ctx.lineWidth=4;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(46,189+i*30);ctx.lineTo(338-(i%2)*50,189+i*30);ctx.stroke();}
  ctx.fillStyle=theme?.accent||'#624c60';ctx.font='italic 30px Georgia';ctx.textAlign='right';ctx.fillText('Carla',336,310);
  const note=paper(.31,.28,cv,0xe8e0cb);note.position.set(toX(p.x),p.y,toZ(p.z));note.rotation.order='YXZ';note.rotation.x=-Math.PI/2;note.rotation.y=-.095;note.visible=!!boardRead;group.add(note);
  let approach={x:p.ax,z:p.az};
  if(valid&&!valid(toX(approach.x),toZ(approach.z),true)){
   const [x,z]=r.desk;const choices=[[-.95,.96],[-.65,1.08],[-1.28,.83],[-1.45,.68],[1.10,.88]];
   for(const [dx,dz] of choices){const xx=x+dx,zz=z+dz;if(valid(toX(xx),toZ(zz),true)){approach={x:xx,z:zz};break;}}
  }
  const q=station('clue-'+r.id,'Post-it',approach.x,approach.z,[p.x,p.y,p.z],'mission-clue',{owner:r.id,precise:true});q.hit.radius=.24;q.prop=note;note.userData.target=q;desks.push(q);
 }
 return {boardTarget,desks};
}
