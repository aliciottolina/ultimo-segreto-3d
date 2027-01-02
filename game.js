import {mountOfficialFilm} from './official-microfilm.js?v=248';
import {avatarLODLevel,currentAvatarLOD,setAvatarLOD} from './avatar-lod.js?v=214';
import {frameInterval,createFramePacer,selectActorLOD} from './frame-performance.js?v=214';
import {managerVisitorStance,isManagerVisitor,managerViewport,managerSideShot} from './manager-dialogue.js?v=185';
import {objectInteractionShot} from './object-camera.js?v=187';
import {cameraObstacleBounds,deskStance,isDeskFront,deskApproachRoute,DESK_CHAIR_OFFSET,clearDeskRay,targetRayDepth} from './desk-visibility.js?v=188';
import {createPeerPoseBudget,selectDetailedPeerShadows,crowdPolicy} from './crowd-performance.js?v=186';
import {socialInteractionShot,shotBlockers} from './social-camera.js?v=186';
import {isTestRoom,validRoom,TEST_STAGES} from './room-modes.js?v=162';
import {ROBY_STAGE,diningSeats} from './relax-layout.js?v=247';
import {crewLobbyMarkup,mountCrewLobby} from './crew-lobby.js?v=231';
import {loadCrewPreview} from './crew-avatar.js?v=231';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {R, OFFICE_ZONES, OFFICE_DOORS, ROOM_SIZES, STANDARD_DOOR} from './data.js?v=162';
import {officeLayout,DIVE_DESK_THEMES,DIVE_RELAX_TABLE,RELAX_LAYOUT} from './office-layout.js?v=247';
import {doorwaySpawn,portalGeometryData,wrapAngle} from './door-flow.js?v=101';
import {INTERACTION_DURATION,CARRIED,interactionPose,reachArm,resolveInteractionSides} from './interaction-motion.js?v=229-arm';
import {DESK_PROP_BY_ACTION} from './desk-props-data.js?v=227';
import {makeMissionModel,makeGarpezCase,animateWhiteRabbit} from './mission-models.js?v=242';
import {sampleRabbit,RABBIT_CAPTURE_RADIUS} from './rabbit-route.js?v=244';
import {makePersonalDesks,personalModel} from './desk-personal.js?v=227';
import {MISSION_OBJECTS,OBJECT_BY_ROLE,CARLA_POSITION,SALARY_BUTTON_POSITION,SALARY_SCENE_MS,GESTURES} from './mission-objects.js?v=244';
import {createSalaryCelebration,celebrationCamera,salaryCrowdCamera,SALARY_BUTTON_CROWD,SALARY_LINEUP,SALARY_FESTIVE_LINEUP,SALARY_CELEBRATION} from './salary-celebration.js?v=156';
import {CARLA_NOTICE,DESK_CLUES,emptyNoteProgress,noteStage,noteCanRead,buildMissionNotes,boardReadInRoom} from './mission-notes.js?v=244';
import {PAU_BLAST,createPauBlast,unlockPauAudio,playPauAudio,stopPauAudio,playPauVoice,playCarlaVoice,stopPauVoice,playCleanerYuppi,playMartaMutter,stopMartaMutter,setGameAudioMuted} from './pau-blast.js?v=152';
import {createSalaryStage} from './replay-scene.js?v=114';
import {pauReaction,reachPauReaction} from './pau-reaction.js?v=120';
import {dialogueDock} from './speech-layout.js?v=139';
import {worldPickMeshes,cameraOccluders,closestCameraObstacle,actorFaceWorld,pickActor} from './actor-picking.js?v=111';
import {dialogueShot,robyDialogueShot,lateralDialogueShot,cinematicDialogueShot,closeDialogueShot,interactionOrbitShot} from './dialogue-camera.js?v=224';
import {dialogueLens,dialogueObstacles,dialogueBlocking} from './dialogue-lens.js?v=234';
import {executiveDialogueShot} from './executive-shot.js?v=235';
import {createRigGaze,seatedStance,isDialogue} from './conversation-gaze.js?v=231';
import {NPC_NAMES,SELF_ACTIONS,SOCIAL_ACTIONS,npcLine,encodeSocial,decodeSocial} from './npc-dialogues.js?v=159';
import {martaStage,meetingStage,robyStage,STAGED_NPCS,MARTA_LINES} from './npc-stage.js?v=166';
import {sampleCleaner,CLEANER_CYCLE} from './cleaners.js?v=157';
import {cleanerMotionTargets} from './cleaner-motion.js?v=209';
import {makeCleanerProps} from './cleaner-props.js?v=128';
import {loadFurniture,makeFurniture} from './furniture-assets.js?v=221';
import {makeDepthLighting} from './visual-fx.js?v=79';
import {makeOfficeVoice} from './voice.js?v=152';
import {FINAL_VIDEO,FINAL_HOSTS,FINAL_ROLES,BAR,GOSSIP_END_MS,RELAX_INTRO_MS,SOFIA_LINE,finaleEligible,finaleSnapshot,gossipCue,cleanerMeetingPose,relaxSlots,relaxPose,relaxCameraPose} from './finale.js?v=247';
import {MOBILE_DEADZONE,MOBILE_TOP_SPEED,mobileMotion,movementFrameTime,movementSubsteps,mobileCameraPose,smoothAngle} from './mobile-controls.js?v=238';
import {createTouchWalkSync,createPlayerShadowSync} from './walking-sync.js?v=237';
const $=id=>document.getElementById(id), roles=Object.fromEntries(R.map(r=>[r.id,r]));
const s=new T.Scene();s.background=new T.Color(0xc9d1cf);
let graphicsLost=false,lowGraphics=false,desktopRelief=false,crowdPressure=false,mobileRelief=false,closeDialogueQuality=false;
const mobileRender=(matchMedia('(pointer:coarse)').matches||(globalThis.navigator?.maxTouchPoints||0)>0)&&Math.min(innerWidth,innerHeight)<900;
// A sharp, anti-aliased image is the default; only the lighter graphics fallback may render below CSS resolution.
const pixelCap=()=>Math.min(lowGraphics?.95:mobileRender?(crowdPressure?(closeDialogueQuality&&!mobileRelief?1.75:1.5):2):crowdPressure?1.75:Math.max(2,Math.min(2.5,devicePixelRatio||1)),Math.max(.85,Math.sqrt((mobileRender?3200000:8294400)/Math.max(1,innerWidth*innerHeight))));
const pixelFloor=()=>Math.min(pixelCap(),lowGraphics?.72:mobileRender?(mobileRelief?.82:closeDialogueQuality?1.22:crowdPressure?.92:1):desktopRelief?.80:closeDialogueQuality?1.20:.95);
const preferredPixelRatio=()=>Math.max(pixelFloor(),Math.min(pixelCap(),lowGraphics?.85:mobileRender?(closeDialogueQuality&&!mobileRelief?1.75:1.45):closeDialogueQuality?2:1.65));

function graphicsMessage(message){
 const panel=$('graphicsError');if(!panel)return;
 $('graphicsMessage').textContent=message;panel.hidden=!message;
}
function createRenderer(){
 const safe=new URLSearchParams(globalThis.location?.search||'').get('safe3d')==='1';
 const normal={antialias:true,powerPreference:'high-performance'};
 const light={antialias:false,powerPreference:'default'};
 const low={antialias:false,powerPreference:'low-power'};
 const choices=safe?[low,light,normal]:[normal,light,low];
 let lastError;
 for(const options of choices){
  // Separate canvases are essential: attributes cannot be changed on a
  // WebGL context once it has been allocated.
  const canvas=document.createElement('canvas');
  let context=null;
  try{
   context=canvas.getContext('webgl2',{alpha:true,depth:true,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false,failIfMajorPerformanceCaveat:false,...options});
   if(!context||context.isContextLost?.())throw new Error('WebGL2 context unavailable');
   const renderer=new T.WebGLRenderer({canvas,context,...options,failIfMajorPerformanceCaveat:false});
   lowGraphics=options!==normal;
   return renderer;
  }catch(err){
   lastError=err;
   try{context?.getExtension?.('WEBGL_lose_context')?.loseContext();}catch{}
   canvas.remove?.();
  }
 }
 graphicsMessage('Chrome non riesce ad avviare la grafica 3D. Chiudi le altre schede del gioco, chiudi completamente Chrome e riaprilo. Poi premi Riprova in modalità leggera.');
 throw lastError||new Error('WebGL2 non disponibile');
}
const c=new T.PerspectiveCamera(48,innerWidth/innerHeight,.1,125),r=createRenderer();
const depthLighting=makeDepthLighting(T,r,false);
let performanceTier=lowGraphics?0:1,renderRatio=preferredPixelRatio(),frameAverage=1/60,qualityCount=0,qualityTime=0,slowFrames=0,lastShadow=-Infinity,fastWindows=0,slowWindows=0,lastQualityChange=0;
let movingNow=false,lastFrameDraw=-Infinity,shadowDirty=true,renderFailures=0;
let perfP90=0,perfSlowShare=0,perfSamples=[],perfDrawCalls=0,perfTriangles=0,perfLOD=0,perfFull=0;
const drawPacer=createFramePacer();let lastDetailUpdate=-Infinity;
const touchWalkSync=createTouchWalkSync(),playerShadowSync=createPlayerShadowSync();
const pendingRigs=new Map(),rigActors=new Set(),rigJobs=new Map();let loadingRigs=0,nextRigAt=0;
let groupPolicy=crowdPolicy(0,mobileRender,false);
const peerPoseBudget=createPeerPoseBudget(3);let peerSpawns=0,perfPeerPoses=0,perfShadowPeers=0;

r.setPixelRatio(renderRatio);r.setSize(innerWidth,innerHeight);r.localClippingEnabled=true;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=mobileRender?1.04:.98;document.body.prepend(r.domElement);r.domElement.style.position='absolute';r.domElement.style.inset='0';r.domElement.style.zIndex='0';document.body.style.isolation='isolate';
r.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();graphicsLost=true;graphicsMessage('La grafica 3D si è interrotta. Sto aspettando il ripristino…');});
r.domElement.addEventListener('webglcontextrestored',()=>{graphicsLost=false;performanceTier=0;drawPacer.reset();renderRatio=preferredPixelRatio();r.setPixelRatio(renderRatio);r.shadowMap.needsUpdate=true;shadowDirty=true;lastFrameDraw=-Infinity;renderFailures=0;graphicsMessage('');});

// Warm cinematic key, neutral daylight fill and softer contact shading.
const roomHemisphere=new T.HemisphereLight(0xf1f1ea,0xa99b86,.76);s.add(roomHemisphere);
const sun=new T.DirectionalLight(0xffe6c6,1.88);sun.position.set(-9,12,-6);sun.castShadow=true;const shadowSize=Math.min(r.capabilities.maxTextureSize,lowGraphics?512:mobileRender?1536:3072);sun.shadow.mapSize.set(shadowSize,shadowSize);sun.shadow.normalBias=.008;sun.shadow.bias=-.00006;sun.shadow.radius=3.6;Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14});s.add(sun);
const windowFill=new T.DirectionalLight(0xcce3ff,.55);windowFill.position.set(-12,6,-7);s.add(windowFill);
const softFill=new T.DirectionalLight(0xffdbb9,.20);softFill.position.set(6,5,-4);s.add(softFill);
// Three reusable local luminaires: warm pools under the ceiling and by the seating.
// No extra shadow maps: the directional key supplies coherent real shadows.
const interiorLights=[0xffe7c6,0xffeed8,0xffdfb5].map(color=>{const light=new T.PointLight(color,0,15,2);s.add(light);return light;});
function lightRoom(id){
 const b=bounds(id),compact=b.w<15,bright=id==='dive',positions=id==='hall'?[[-.25,-.28],[.28,0],[-.25,.31]]:[[-.30,-.20],[.29,.10],[.10,.35]];
 // Reuse the same fixtures, shadow map and rendering budget. A brighter
 // neutral bounce restores visibility even in areas hidden from the windows.
 roomHemisphere.color.setHex(bright?0xfff8f2:0xf1f1ea);roomHemisphere.groundColor.setHex(bright?0xeadecf:0xa99b86);roomHemisphere.intensity=bright?1.38:.76;
 for(let i=0;i<interiorLights.length;i++){const light=interiorLights[i],[x,z]=positions[i];light.position.set(x*b.w,b.h-(i===2?1.30:.8),z*b.d);light.color.setHex(bright?[0xfff1de,0xfff6e8,0xffecd9][i]:[0xffe7c6,0xffeed8,0xffdfb5][i]);light.intensity=(compact?[12,15,8]:bright?[35,42,30]:[21,27,17])[i]*(lowGraphics?.76:1);light.distance=compact?10:14;}
 if(id==='room3'){sun.intensity=.85;windowFill.intensity=.22;}else{sun.intensity=bright?2.05:1.88;windowFill.intensity=bright?.90:.56;}
 softFill.intensity=bright?.48:.20;r.toneMappingExposure=bright?(mobileRender?1.16:1.13):(mobileRender?1.04:.98);
 s.environmentIntensity=bright?(mobileRender?.47:.43):(mobileRender?.38:.33);
 if(id==='room4'){
  roomHemisphere.color.setHex(0xf6f5eb);roomHemisphere.groundColor.setHex(0xc0b4a1);roomHemisphere.intensity=1.18;
  sun.intensity=1.96;windowFill.intensity=.74;softFill.intensity=.32;r.toneMappingExposure=mobileRender?1.09:1.04;s.environmentIntensity=.40;
 }

}
// A small image-based lighting probe with window-shaped reflectors gives
// polished surfaces a real range of reflections instead of a uniform shine.
// Keep the low-power mobile path unchanged, and gracefully keep direct light
// if the device cannot generate a PMREM.
if(!lowGraphics){
 try{
  const probe=new T.Scene();probe.background=new T.Color(0xa6b6bd);
  const lightPanel=(w,h,x,y,z,color,intensity)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide}));m.material.color.multiplyScalar(intensity);m.position.set(x,y,z);m.lookAt(0,0,0);probe.add(m);};
  lightPanel(7,4,-6,2,-2,0xe3f0ff,2.0);lightPanel(5,3,4,4,3,0xffe6c4,1.25);lightPanel(5,5,0,-5,0,0xb28b66,.52);
  const gen=new T.PMREMGenerator(r),rt=gen.fromScene(probe,.08,.1,30);s.environment=rt.texture;s.environmentIntensity=mobileRender?.38:.33;gen.dispose();probe.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
 }catch(err){console.warn('Reflections skipped in this graphics mode',err);}
}
let roomGroup=new T.Group();s.add(roomGroup);const materials=new Map(),geometries=new Map();
function material(col){if(!materials.has(col))materials.set(col,new T.MeshStandardMaterial({color:col,roughness:.72}));return materials.get(col)}
function geo(w,h,d){let key=[w,h,d].join(',');if(!geometries.has(key))geometries.set(key,new T.BoxGeometry(w,h,d));return geometries.get(key)}
function box(w,h,d,col,x,y,z,p=roomGroup){let m=new T.Mesh(geo(w,h,d),material(col));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m}
const sphere=new T.SphereGeometry(1,28,18);
function ball(x,y,z,rad,col,p=roomGroup,sc=[1,1,1]){let m=new T.Mesh(sphere,material(col));m.position.set(x,y,z);m.scale.set(...sc.map(v=>v*rad));m.castShadow=true;p.add(m);return m}
function cyl(rad,h,col,x,y,z,p=roomGroup){let m=new T.Mesh(new T.CylinderGeometry(rad,rad*.86,h,16),material(col));m.position.set(x,y,z);m.castShadow=true;p.add(m);return m}
// Plaques are fixed-size physical objects, not billboard sprites.
function plaque(parent,text,x,y,z,w,h,face=1,target=null,style='metal'){
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=face<0?Math.PI:0;parent.add(g);
 const dark=style==='metal',cv=document.createElement('canvas');cv.width=1024;cv.height=Math.round(1024*h/w);const ctx=cv.getContext('2d');
 const grad=ctx.createLinearGradient(0,0,0,cv.height);grad.addColorStop(0,dark?'#4b5051':'#f3efe6');grad.addColorStop(1,dark?'#252b2d':'#d8d1c4');ctx.fillStyle=grad;ctx.fillRect(0,0,cv.width,cv.height);
 ctx.fillStyle=dark?'#e8e4d8':'#30383a';const deskName=target?.type==='desk'||target?.type==='salary'||!!roles[target?.id]||R.some(r=>r.name===text)||target?.id==='bossdesk';ctx.font=(deskName?'800 ':'700 ')+Math.round(cv.height*(deskName ? .80 : .52))+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,cv.height*.5,cv.width*(deskName ? .94 : .88));
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(r.capabilities.getMaxAnisotropy(),mobileRender?8:16);
 const backing=box(w+.016,h+.016,.025,dark?0x42484a:0xb6b0a5,0,0,0,g);
 const mat=new T.MeshStandardMaterial({map:tex,roughness:.65,emissive:0x626262,emissiveMap:tex,emissiveIntensity:.13,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);mesh.position.z=.0135;mesh.userData.plaque=true;mesh.userData.target=target;g.add(mesh);
 return g;
}
function resizeSigns(){} // physical lettering never scales with the camera
const X=x=>x-10,Z=z=>z-8.55;
function bounds(id=zone){const [w,d,h]=ROOM_SIZES[id];return {x:w/2,z:d/2,h,w,d}}
let obs=[],targets=[],zone='dive',role='alice',mode='online',room='',joined=false,connected=false,others=[],done={},pressed=false,ready=false,near=null,seated=null,target=null,path=[],busy=false;
let playerId=sessionStorage.getItem('diva-player')||crypto.randomUUID(),token=sessionStorage.getItem('diva-token')||crypto.randomUUID();sessionStorage.setItem('diva-player',playerId);sessionStorage.setItem('diva-token',token);
let saved;try{saved=JSON.parse(localStorage.getItem('diva3d-objects-v1')||'{}')}catch{saved={}}
let soloDone=saved.done||{},soloPicked=saved.picked||{},soloPressed=!!saved.pressed,soloSecond=!!saved.second;
let picked={...soloPicked},second=soloSecond,sceneSeen=soloPressed,cinematic=null,missionBusy=false;
let soloSalaryAt=Number(saved.salaryAt)||0,soloFinaleRow=saved.finaleRow||null,salaryAt=soloSecond?(soloSalaryAt||Date.now()):null,finaleState=null,finaleClock=null,finalePlayed=false,storyVoiceKey='',storyUtterance=null;
const storyNow=()=>mode==='online'&&finaleClock?finaleClock.server+(performance.now()-finaleClock.received):Date.now();
let notesRead={},roomBoardRead=false,roomBoardAt=0;
try{const v=JSON.parse(localStorage.getItem('diva3d-notes-v1')||'{}');if(v&&typeof v==='object'&&!Array.isArray(v))notesRead=v;}catch{}
const currentRabbit=()=>sampleRabbit(storyNow(),room,roomBoardRead?roomBoardAt:0);
const noteKey=()=>mode==='online'?'room:'+room+':'+role:'solo';
function missionNoteProgress(){const p=notesRead[noteKey()];return {board:mode==='online'?roomBoardRead:!!p?.board,clues:p?.clues&&typeof p.clues==='object'?p.clues:{}};}
function recordNoteRead(owner=null){
 const p=missionNoteProgress();if(owner)p.clues={...p.clues,[owner]:true};else p.board=true;
 notesRead[noteKey()]=p;try{localStorage.setItem('diva3d-notes-v1',JSON.stringify(notesRead));}catch{}
 hudSignature='';renderUI();
}
function resetNoteReading(){delete notesRead[noteKey()];try{localStorage.setItem('diva3d-notes-v1',JSON.stringify(notesRead));}catch{}}
function storyStage(){return noteStage({progress:missionNoteProgress(),mode,role,roles:R,picked,done,pressed,second});}
const htmlText=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function missionDirection(stage=storyStage()){
 return ({meeting:finalePlayed?'Godetevi il resto della pausa.':'Raggiungete il bar di Roby in sala relax.',pressed:'Carla sta cercando il pulsante giusto.',button:'Riunitevi da Carla.',delivery:'Porta a Carla l’oggetto che hai trovato.',board:'Leggi il messaggio di Carla sulla lavagna dell’Ufficio Dive.',desk:mode==='solo'?'Cerca i post-it sulle scrivanie delle Dive.':'Sulla tua scrivania c’è un post-it lasciato da Carla.',wait:'Aspetta che le altre Dive consegnino i loro oggetti.',search:'Leggi il post-it, trova il tuo oggetto e portalo da Carla.'})[stage];
}

let testState=null,lastRoomLatency=null,lastRoomError='';
const testRoomEnabled=()=>joined&&mode==='online'&&isTestRoom(room)&&!!testState;
done={};picked={};pressed=false;second=false;sceneSeen=false;salaryAt=null;soloFinaleRow=null;
const norm=v=>String(v??'').toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function obstacle(w,d,x,z){obs.push({w,d,x,z})}
function prop(id,name,x,z,type,more={}){targets.push({id,name,x,z,type,...more})}
// Parquet with the original layout: long staggered oak planks, subtly
// varied warm wood, fine grain and thin joints instead of square tiles.
// Original deterministic material artwork. Grain follows individual boards,
// with cathedral grain, subtle knots, pores and fine bevels between boards.
function materialRng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};}
function textureCanvas(w,h){const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv;}
function detailedCanvas(w,h,scale=lowGraphics?1:mobileRender?1.5:2){const cv=textureCanvas(Math.round(w*scale),Math.round(h*scale));cv.getContext('2d').scale(cv.width/w,cv.height/h);return cv;}
function canvasMap(cv){const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(r.capabilities.getMaxAnisotropy(),lowGraphics?2:mobileRender?8:16);return tex;}
let woodMap,woodRelief;
function parquetTexture(){
 if(woodMap)return woodMap;
 const W=1536,H=1152,rows=20,pw=W/3,rh=H/rows,cv=detailedCanvas(W,H,lowGraphics||mobileRender?1:1.5),g=cv.getContext('2d'),rng=materialRng(8731);
 const tones=[[174,143,109],[168,136,102],[184,153,119],[161,128,95],[180,146,110],[172,140,105]];
 for(let row=0;row<rows;row++){
  const offset=(row%3)*pw/3,y=row*rh;
  for(let n=0;n<3;n++){
   const x=n*pw+offset,c=tones[Math.floor(rng()*tones.length)],noise=rng()*7-3,grain=[];
   const knotX=rng()*pw,knotY=rng()*rh,knotted=rng()>.57;
   for(let j=0;j<68;j++)grain.push([rng()*rh,rng()*8+1,rng()*Math.PI*2,rng()*2.0+.9,rng()>.60,rng()*.42+.2]);
   for(const shift of [-W,0,W]){
    const xx=x+shift;if(xx>=W||xx+pw<=0)continue;g.save();g.beginPath();g.rect(xx,y,pw,rh);g.clip();
    g.fillStyle=`rgb(${c.map(v=>Math.round(v+noise)).join(',')})`;g.fillRect(xx,y,pw,rh);
    // Long organic pores bend around the occasional darker heartwood knot.
    for(const [gy,amp,phase,freq,dark,width] of grain){g.strokeStyle=dark?'rgba(75,43,23,.17)':'rgba(250,229,193,.18)';g.lineWidth=width;g.beginPath();for(let k=0;k<=pw;k+=7){let q=(k-knotX)/60,deflect=knotted?Math.exp(-q*q)*Math.sin((gy-knotY)/rh*Math.PI)*9:0;let yy=y+gy+Math.sin(k/pw*freq*2*Math.PI+phase)*amp*.37+Math.sin(k*.030+phase)*.72+deflect;if(k===0)g.moveTo(xx+k,yy);else g.lineTo(xx+k,yy);}g.stroke();}
    if(knotted){g.save();g.translate(xx+knotX,y+knotY);g.rotate(-.08);for(let ring=7;ring>0;ring--){g.strokeStyle=`rgba(84,48,28,${.055+(7-ring)*.021})`;g.lineWidth=.85;g.beginPath();g.ellipse(0,0,5+ring*3,1+ring*.81,0,0,Math.PI*2);g.stroke();}g.fillStyle='rgba(87,48,28,.32)';g.beginPath();g.ellipse(0,0,4.2,1.6,0,0,Math.PI*2);g.fill();g.restore();}
    g.fillStyle='rgba(52,36,23,.34)';g.fillRect(xx,y,1.2,rh);g.fillRect(xx,y+rh-1.6,pw,1.6);g.fillStyle='rgba(255,235,201,.24)';g.fillRect(xx+1.5,y+.5,pw-3,1);g.restore();
   }
  }
 }
 // Finely mottled open grain, not a repetitive glossy plastic surface.
 const img=g.getImageData(0,0,cv.width,cv.height),px=img.data;for(let i=0;i<px.length;i+=4){const d=(rng()-.5)*8;px[i]+=d;px[i+1]+=d;px[i+2]+=d;}g.putImageData(img,0,0);
 woodMap=canvasMap(cv);woodRelief=woodMap.clone();woodRelief.colorSpace=T.NoColorSpace;woodRelief.needsUpdate=true;return woodMap;
}
let parquetMaterial,parquetGeometry;
function floor(){
 const b=bounds();parquetMaterial??=new T.MeshStandardMaterial({map:parquetTexture(),bumpMap:woodRelief,bumpScale:.008,roughness:.64,roughnessMap:woodRelief,metalness:.015});parquetGeometry??=new T.PlaneGeometry(20.2,17.2);
 // The same continuous oak parquet throughout every interior, independently
 // of room size; rugs are separate geometry over the timber.
 parquetMaterial.map.repeat.set(4,17.1/4.0);parquetMaterial.bumpMap.repeat.copy(parquetMaterial.map.repeat);
 const floorGeo=parquetGeometry.clone(),uv=floorGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*b.w/20,uv.getY(i)*b.d/17.1);const mesh=new T.Mesh(floorGeo,parquetMaterial);mesh.scale.set(b.w/20.2,b.d/17.2,1);mesh.rotation.x=-Math.PI/2;mesh.position.y=.003;mesh.receiveShadow=true;mesh.userData.parquet=true;roomGroup.add(mesh)
}
// Import the original office layout into the existing Three.js renderer.
// Correct inconsistent triangle winding in the source meshes using their normals.
const officeMaterials=new Map(),surfaceMaps=new Map();
function materialTexture(kind){
 if(surfaceMaps.has(kind))return surfaceMaps.get(kind);
 const n=kind==='wood'?512:kind==='fabric'||kind==='rug'?384:256,cv=textureCanvas(n,n),g=cv.getContext('2d'),rng=materialRng(({wood:829,fabric:213,rug:398,plaster:611,metal:75,ceramic:406})[kind]||119);
 const img=g.createImageData(n,n),a=img.data;
 // Seamless thread and plaster microtexture, with a much finer weave than
 // the old block-colour surfaces. Keep diffuse texture and normal relief subtle.
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let value;
  if(kind==='wood'){let f=Math.sin(x*.024+Math.sin(y*.010)*2.1)*.5+Math.sin(x*.18+Math.sin(y*.021)*1.8)*.25+Math.sin(x*.64+Math.sin(y*.035)*.6)*.10;value=231+f*17+(rng()-.5)*13;}
  else if(kind==='fabric'||kind==='rug'){const carpet=kind==='rug',wx=Math.sin(x*Math.PI/3),wy=Math.sin(y*Math.PI/3),cross=wx*wy;
   const fleck=Math.sin(x*.31+y*.14)*Math.sin(y*.19-x*.081),slub=Math.sin(x*.071+Math.sin(y*.045)*1.5)*Math.sin(y*.13);
   value=(carpet?213:221)+cross*13+fleck*5+slub*6+(rng()-.5)*(carpet?38:29)+Math.sin((x-y)*Math.PI/6)*3;}
  else if(kind==='metal'){value=224+Math.sin(y*.8)*7+(rng()-.5)*14;}
  else if(kind==='ceramic'){value=239+Math.sin(x*.023+y*.017)*2.2+(rng()-.5)*4;}
  else{value=240+Math.sin(x*.055+y*.026)*2.1+(rng()-.5)*10;}
  const k=(y*n+x)*4;a[k]=a[k+1]=a[k+2]=value;a[k+3]=255;
 }
 g.putImageData(img,0,0);const map=canvasMap(cv),bump=map.clone();bump.colorSpace=T.NoColorSpace;bump.needsUpdate=true;let pair={map,bump};surfaceMaps.set(kind,pair);return pair;
}
let contactGeometry,contactMaterial;
function contactShadows(points){
 if(!contactMaterial){const cv=document.createElement('canvas');cv.width=cv.height=128;let g=cv.getContext('2d'),grad=g.createRadialGradient(64,64,3,64,64,64);grad.addColorStop(0,'rgba(35,29,25,.59)');grad.addColorStop(.45,'rgba(35,29,25,.30)');grad.addColorStop(1,'rgba(39,26,21,0)');g.fillStyle=grad;g.fillRect(0,0,128,128);contactMaterial=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,opacity:.88});contactGeometry=new T.PlaneGeometry(2,2)}
 const mesh=new T.InstancedMesh(contactGeometry,contactMaterial,points.length),o=new T.Object3D();o.rotation.x=-Math.PI/2;for(let i=0;i<points.length;i++){const q=points[i];o.position.set(X(q.x),groundAt(X(q.x),Z(q.z))+.004,Z(q.z));o.scale.set(q.rx*1.35,q.rz*1.35,1);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)}roomGroup.add(mesh)
}
function makeOfficeMesh(raw, glass=false, keepFloor=false, roof=false, partition=false,parent=roomGroup,origin=null){
 const batches=new Map(),tmp=new T.Color(),b=bounds(),seen=new Set();
 for(let i=0;i<raw.length;i+=30){
  const m=raw[i+9];if(m===9&&!keepFloor)continue;
  const materialKey=glass?'glass'+m:m===3?'light':roof?'ceiling':m===4?'screen':m===7?'rug':m===2?'fabric':m===1?'wood':m===12?'metal':m===13?'ceramic':m===14?'leaf':'solid';
  const xs=[raw[i],raw[i+10],raw[i+20]],ys=[raw[i+1],raw[i+11],raw[i+21]],zs=[raw[i+2],raw[i+12],raw[i+22]];
  let wall='';if(!keepFloor&&!roof&&Math.max(...ys)>.08){if(Math.max(...xs)<10-b.x+.46)wall='left';else if(Math.min(...xs)>10+b.x-.46)wall='right';else if(Math.max(...zs)<8.55-b.z+.46)wall='back';else if(Math.min(...zs)>8.55+b.z-.46)wall='front'}
  const corridorSide=keepFloor?((xs[0]+xs[1]+xs[2])/3>20.2?'right':'front'):'';
  const key=materialKey+'|'+wall+'|'+corridorSide;
  let v=batches.get(key);if(!v)batches.set(key,v={pos:[],norm:[],col:[],uv:[],materialKey,wall,corridorSide});
  const ax=raw[i+10]-raw[i],ay=raw[i+11]-raw[i+1],az=raw[i+12]-raw[i+2],bx=raw[i+20]-raw[i],by=raw[i+21]-raw[i+1],bz=raw[i+22]-raw[i+2];
  const cx=ay*bz-az*by,cy=az*bx-ax*bz,cz=ax*by-ay*bx;
  if(cx*cx+cy*cy+cz*cz<1e-20)continue;
  const flip=cx*raw[i+3]+cy*raw[i+4]+cz*raw[i+5]<0;
  // Axis-aligned faces can overlap exactly at trim/partition joints.
  // Deduplicate only coincident, same-facing flat triangles.
  if((Math.abs(cx)<1e-10&&Math.abs(cy)<1e-10)||(Math.abs(cx)<1e-10&&Math.abs(cz)<1e-10)||(Math.abs(cy)<1e-10&&Math.abs(cz)<1e-10)){
   const face=[0,10,20].map(o=>[0,1,2].map(j=>Math.round(raw[i+o+j]*1e5)).join(',')).sort().join('|')+'|'+[3,4,5].map(j=>Math.round(raw[i+j]*1e3)).join(',');
   if(seen.has(face))continue;seen.add(face);
  }
  for(const off of flip?[0,20,10]:[0,10,20]){let j=i+off;v.pos.push(X(raw[j])-(origin?.x??0),raw[j+1]-(origin?.y??0),Z(raw[j+2])-(origin?.z??0));v.norm.push(raw[j+3],raw[j+4],raw[j+5]);tmp.setRGB(raw[j+6],raw[j+7],raw[j+8],T.SRGBColorSpace);v.col.push(tmp.r,tmp.g,tmp.b);
   const nx=Math.abs(raw[j+3]),ny=Math.abs(raw[j+4]),nz=Math.abs(raw[j+5]),xx=raw[j],yy=raw[j+1],zz=raw[j+2];
   if(materialKey==='wood'){if(ny>.6)v.uv.push(xx*.55,zz*1.9);else v.uv.push(yy*.65,(nx>nz?zz:xx)*2.1)}
   else if(materialKey==='fabric'||materialKey==='rug'){const tiles=materialKey==='rug'?1.0:1.55;v.uv.push((nx>nz&&nx>ny?zz:xx)*tiles,(ny>.6?zz:yy)*tiles);}else v.uv.push((nx>nz&&nx>ny?zz:xx)*1.7,(ny>.6?zz:yy)*1.7)
  }
 }
 for(const [,v] of batches){if(!v.pos.length)continue;const key=v.materialKey;const geometry=new T.BufferGeometry();for(const [name,arr] of [['position',v.pos],['normal',v.norm],['color',v.col]])geometry.setAttribute(name,new T.Float32BufferAttribute(arr,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(v.uv,2));
  if(!officeMaterials.has(key)){const transparent=key.startsWith('glass'),mapped=['wood','fabric','rug','solid','metal','ceramic','ceiling'].includes(key),tex=mapped?materialTexture(['solid','ceiling'].includes(key)?'plaster':key):null;const MaterialClass=!lowGraphics&&!mobileRender&&['fabric','rug','ceramic'].includes(key)?T.MeshPhysicalMaterial:T.MeshStandardMaterial;const cloth=key==='fabric'||key==='rug';officeMaterials.set(key,new MaterialClass({...(MaterialClass===T.MeshPhysicalMaterial?(cloth?{sheen:.48,sheenColor:0xe9e1d2,sheenRoughness:.88}:{clearcoat:.22,clearcoatRoughness:.34}):{}),vertexColors:true,map:tex?.map??null,bumpMap:tex?.bump??null,roughnessMap:['wood','fabric','rug','metal'].includes(key)?tex?.bump??null:null,bumpScale:({wood:.014,fabric:.020,rug:.013,solid:.0025,ceiling:.001,metal:.0015,ceramic:.001})[key]??0,roughness:transparent?.12:({screen:.29,wood:.43,fabric:.96,rug:1,metal:.30,ceramic:.22,leaf:.82,solid:.82,ceiling:.94})[key]??.69,metalness:key==='metal'?.48:transparent?.12:0,envMapIntensity:transparent?.85:key==='metal'?.8:key==='ceramic'?.42:key==='leaf'?.12:key==='fabric'?.10:.32,emissive:key==='light'?0xe9d5a9:key==='screen'?0x1e3549:key==='ceiling'?0xe9dfce:0,emissiveIntensity:key==='light'?1.10:key==='screen'?.23:key==='ceiling'?.42:0,transparent,opacity:transparent?(key==='glass10'?.10:key==='glass11'?.14:key==='glass6'?.36:.18):1,depthWrite:!transparent,side:transparent||key==='leaf'?T.DoubleSide:T.FrontSide}));}
  const mesh=new T.Mesh(geometry,officeMaterials.get(key));mesh.castShadow=!glass&&!roof;mesh.receiveShadow=!glass&&!roof;mesh.userData.office=true;mesh.userData.wall=origin?'':v.wall;mesh.userData.corridor=keepFloor?v.corridorSide:false;mesh.userData.roof=roof;
  if(glass)mesh.renderOrder=key==='glass11'?2:1;
  if(partition){mesh.material=mesh.material.clone();mesh.userData.partition=true;mesh.userData.baseOpacity=mesh.material.opacity;mesh.userData.baseTransparent=mesh.material.transparent;mesh.userData.baseDepthWrite=mesh.material.depthWrite;mesh.userData.baseCastShadow=mesh.castShadow;}
  parent.add(mesh);
 }
}
function buildObjectProps(props){
 const result=new Map();roomGroup.userData.objectProps=result;
 for(const {id,raw} of props){if(!raw.length)continue;const min=new T.Vector3(Infinity,Infinity,Infinity),max=new T.Vector3(-Infinity,-Infinity,-Infinity);for(let i=0;i<raw.length;i+=10){const x=X(raw[i]),y=raw[i+1],z=Z(raw[i+2]);min.x=Math.min(min.x,x);min.y=Math.min(min.y,y);min.z=Math.min(min.z,z);max.x=Math.max(max.x,x);max.y=Math.max(max.y,y);max.z=Math.max(max.z,z);}
 const origin=min.clone().add(max).multiplyScalar(.5),group=new T.Group();group.position.copy(origin);group.userData.objectId=id;group.userData.home=origin.toArray();makeOfficeMesh(raw,false,false,false,false,group,origin);roomGroup.add(group);result.set(id,group);}
}
// Framed contemporary prints mounted only on opaque wall bays.
const artMaps=new Map();
function framedArt(side,along,y,w,h,variant=0){
 const b=bounds(),g=new T.Group();g.userData.wall=side;const inset=zone==='dive'?side==='right'?.15:.085:.045;
 if(side==='left'||side==='right'){g.position.set(side==='left'?-b.x+inset:b.x-inset,y,Z(along));g.rotation.y=side==='left'?Math.PI/2:-Math.PI/2;}
 else {g.position.set(X(along),y,side==='back'?-b.z+inset:b.z-inset);g.rotation.y=side==='back'?0:Math.PI;}
 roomGroup.add(g);
 const frame=box(w,h,.058,variant%2?0x9b8064:0x544e44,0,0,0,g);frame.castShadow=true;
 box(w-.08,h-.08,.018,0xf5eee0,0,0,.038,g);
 if(!artMaps.has(variant)){
  const cv=textureCanvas(384,480),ctx=cv.getContext('2d'),rng=materialRng(690+variant*132);
  const palette=[['#efe3ce','#59776b','#c69b81','#a5b4a1','#c4a27b'],['#e9dfd0','#727b90','#c3939c','#4f655a','#d2ad89'],['#f1e8d8','#a77f68','#456a63','#c3bd98','#d0b4a4'],['#fff1dc','#55a49c','#ee9caa','#b7d8c6','#edc56c'],['#fff0e9','#a677b5','#ec9b74','#f0c1d6','#e1b76e'],['#fff2e0','#438f98','#f0b464','#a0d4c8','#e5a9bd']][variant%6];
  ctx.fillStyle=palette[0];ctx.fillRect(0,0,384,480);
  // Original layered gouache landscape/abstract botanical forms.
  function shape(c,draw){ctx.fillStyle=c;ctx.beginPath();draw();ctx.closePath();ctx.fill();}
  shape(palette[1],()=>{ctx.moveTo(-20,405);ctx.bezierCurveTo(45,236,126,180,210,210);ctx.bezierCurveTo(280,235,325,363,404,324);ctx.lineTo(404,500);ctx.lineTo(-20,500)});
  shape(palette[3],()=>{ctx.moveTo(-14,300);ctx.bezierCurveTo(110,355,210,127,400,223);ctx.lineTo(400,495);ctx.lineTo(-14,495)});
  shape(palette[2],()=>{ctx.ellipse(variant%2?105:274,133,61,65,0,0,7)});
  shape(palette[4],()=>{ctx.moveTo(-20,430);ctx.bezierCurveTo(105,330,225,465,410,343);ctx.lineTo(410,500);ctx.lineTo(-20,500)});
  ctx.strokeStyle=palette[1];ctx.lineWidth=3.2;
  for(let i=0;i<4;i++){const x=50+i*29,yy=445-i*15;ctx.beginPath();ctx.moveTo(x,yy);ctx.quadraticCurveTo(x+55,yy-125,x+30,yy-180);ctx.stroke();for(let j=1;j<=4;j++){const v=j/5,xx=x+30*Math.sin(v*2),y=yy-180*v;shape(palette[1],()=>{ctx.ellipse(xx+(j%2?21:-21),y,8,27,j%2?.9:-.9,0,7)});}}
  const pixels=ctx.getImageData(0,0,384,480),a=pixels.data;for(let i=0;i<a.length;i+=4){const d=(rng()-.5)*12;a[i]+=d;a[i+1]+=d;a[i+2]+=d;}ctx.putImageData(pixels,0,0);artMaps.set(variant,canvasMap(cv));
 }
 const m=new T.Mesh(new T.PlaneGeometry(w-.23,h-.23),new T.MeshStandardMaterial({map:artMaps.get(variant),roughness:.96,emissive:0xffffff,emissiveIntensity:.065,emissiveMap:artMaps.get(variant)}));m.position.z=.051;g.add(m);
}
function wallDecor(id){
 if(id==='dive'){
  for(const [z,k] of [[4.35,3],[9.75,4],[15.15,5]])framedArt('left',z,2.65,1.35,1.65,k);
  framedArt('right',1.50,2.53,1.42,1.66,4);framedArt('right',15.60,2.60,1.32,1.60,5);
  framedArt('front',7.0,2.65,1.22,1.50,3);framedArt('front',13.0,2.65,1.22,1.50,4);
 }else if(id==='hall'){
  for(const [z,k] of [[4.55,0],[8.55,1],[12.55,2]])framedArt('left',z,2.52,1.0,1.35,k);
  framedArt('back',8.4,2.5,1.15,1.51,2);framedArt('front',16.6,2.55,1.6,1.75,1);
 }else if(id==='room4'){
  framedArt('right',10.8,2.43,1.25,1.55,5);framedArt('front',13.5,2.36,1.30,1.50,3);
 }else if(id==='carla'||id==='boss'){
  framedArt('left',8.55,2.55,1.63,1.86,id==='carla'?1:0);framedArt('front',7.9,2.46,1.10,1.45,id==='carla'?2:1);
 }else if(id==='room3'){framedArt('left',10.1,2.12,.84,1.08,0);}
}
// Small original graphic motifs printed on the personal workstation signs.
function drawDiveMotif(g,kind,x,y,size,c){
 g.save();g.translate(x,y);g.scale(size,size);g.fillStyle=c;g.strokeStyle=c;g.lineWidth=.09;g.lineCap='round';g.lineJoin='round';
 const oval=(x,y,rx,ry)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();};
 if(kind==='cat'){g.beginPath();g.moveTo(-.55,-.24);g.lineTo(-.52,-.72);g.lineTo(-.17,-.46);g.quadraticCurveTo(0,-.52,.17,-.46);g.lineTo(.52,-.72);g.lineTo(.55,-.24);g.bezierCurveTo(.8,.59,-.8,.59,-.55,-.24);g.fill();g.fillStyle='#fff';oval(-.19,-.05,.065,.075);oval(.19,-.05,.065,.075);}
 else if(kind==='rabbit'){oval(0,.1,.48,.41);oval(-.20,-.44,.15,.42);oval(.20,-.44,.15,.42);g.fillStyle='#fff5f4';oval(-.20,-.45,.065,.28);oval(.20,-.45,.065,.28);g.fillStyle='#503e54';oval(-.16,.06,.055,.067);oval(.16,.06,.055,.067);}
 else if(kind==='coffee'){g.beginPath();g.roundRect(-.54,-.27,.83,.68,.12);g.fill();g.beginPath();g.arc(.28,.02,.28,-Math.PI/2,Math.PI/2);g.stroke();for(const n of [-.32,-.05,.20]){g.beginPath();g.moveTo(n,-.39);g.quadraticCurveTo(n+.15,-.54,n,-.71);g.stroke();}}
 else if(kind==='heart'){g.beginPath();g.moveTo(0,.52);g.bezierCurveTo(-1,-.15,-.45,-.84,0,-.39);g.bezierCurveTo(.45,-.84,1,-.15,0,.52);g.fill();}
 else if(kind==='moon'){g.beginPath();g.arc(0,0,.58,-1.03,4.27);g.quadraticCurveTo(-.12,-.15,.30,-.50);g.fill();oval(.57,-.33,.07,.07);oval(.45,.4,.045,.045);}
 else if(kind==='theatre'){for(const k of [-1,1]){oval(k*.29,0,.30,.45);g.save();g.fillStyle='#fce7eb';oval(k*.29-.095,-.10,.055,.05);oval(k*.29+.095,-.10,.055,.05);g.strokeStyle='#fce7eb';g.beginPath();g.arc(k*.29,k===-1?.09:.25,.13,k===-1?0:Math.PI,k===-1?Math.PI:Math.PI*2);g.stroke();g.restore();}}
 else {g.strokeRect(-.4,-.54,.8,1.04);for(let j=0;j<3;j++){g.beginPath();g.moveTo(-.27,-.28+j*.27);g.lineTo(-.18,-.21+j*.27);g.lineTo(-.06,-.34+j*.27);g.stroke();g.beginPath();g.moveTo(.04,-.26+j*.27);g.lineTo(.28,-.26+j*.27);g.stroke();}}
 g.restore();
}
function diveDeskPlaque(role,target){
 const theme=DIVE_DESK_THEMES[role.id];if(!theme)return;
 const [x,z]=role.desk,cv=detailedCanvas(512,160),g=cv.getContext('2d');g.fillStyle=theme.paper;g.fillRect(0,0,512,160);g.fillStyle=theme.accent;g.fillRect(0,0,101,160);drawDiveMotif(g,theme.motif,49,80,54,'#ffffff');
 g.fillStyle=theme.accent;g.font='900 53px system-ui';g.textBaseline='middle';g.fillText(role.name,120,57,375);g.font='600 21px system-ui';g.fillText(theme.title,121,119,373);
 const map=canvasMap(cv),mat=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.18,roughness:.82,side:T.FrontSide});
 // Both faces of the acoustic panel show the owner's name and identity.
 for(const face of [-1,1]){const mesh=new T.Mesh(new T.PlaneGeometry(1.38,.431),mat);mesh.position.set(X(x),1.24,Z(z-.57*.96)+face*.037);mesh.rotation.y=face<0?Math.PI:0;mesh.userData.plaque=true;mesh.userData.target=target;roomGroup.add(mesh);}
}
// Original fictional desktop interfaces. These use procedural 2D textures,
// so monitors show real-looking working screens without external images.
const displayMaps=new Map();
function displayTexture(id,index){
 const key=id+':'+index;if(displayMaps.has(key))return displayMaps.get(key);
 const cv=detailedCanvas(512,288),g=cv.getContext('2d'),rng=materialRng(814+index*53+id.charCodeAt(0)*13);
 const theme=DIVE_DESK_THEMES[id],accent=theme?.accent||'#345367';
 g.fillStyle='#283948';g.fillRect(0,0,512,288);
 for(let j=0;j<4;j++){g.fillStyle=['#a2c6cd','#d8c4a0','#b3c9b9','#d0b1c0'][j];g.fillRect(9,12+j*45,15,15);g.fillStyle='#c2d0d5';g.fillRect(7,31+j*45,21,2);}
 const x=39,y=10,W=462,H=257;
 g.fillStyle='#e3e7e5';g.fillRect(x,y,W,H);g.fillStyle=accent;g.fillRect(x,y,W,24);
 const style=(id==='alice'||index===0)?0:id==='lou'||id==='federica'?1:id==='elisabetta'?2:3;
 g.font='bold 11px sans-serif';g.fillStyle='#f2f5f2';g.fillText(['Pannello operativo · Riepilogo','Agenda · Organizzazione','Note e comunicazioni','Consulenza · Scheda attività'][style],x+11,y+16);
 g.fillStyle='#f5f6f4';g.fillRect(x,y+24,W,26);g.font='9px sans-serif';g.fillStyle='#49575c';g.fillText('File     Modifica     Visualizza     Strumenti',x+8,y+39);g.fillStyle='#bcc8c5';g.fillRect(x,y+49,W,1);
 if(style===0){
  const cols=[36,75,92,76,80,61],labels=['ID','Attività','Categoria','Stato','Importo','Note'];let xx=x+8;
  g.fillStyle='#487c69';g.fillRect(xx,y+57,W-16,19);g.font='bold 8px sans-serif';
  for(let col=0;col<cols.length;col++){g.fillStyle='#eff3ee';g.fillText(labels[col],xx+4,y+69);xx+=cols[col];}
  for(let row=0;row<12;row++){const yy=y+76+row*14;g.fillStyle=row%2?'#f7f8f6':'#e6eee9';g.fillRect(x+8,yy,W-16,14);let xx=x+8;g.font='8px sans-serif';
   for(let j=0;j<cols.length;j++){g.strokeStyle='#c9d4cd';g.strokeRect(xx,yy,cols[j],14);g.fillStyle='#556467';g.fillText(j===0?String(101+row):j===1?['Verifica','Controllo','Riepilogo'][row%3]:j===2?['Operativo','Amministrazione'][row%2]:j===3?['In corso','Completato'][row%2]:j===4?(rng()*80+10).toFixed(2):'—',xx+4,yy+10);xx+=cols[j];}
  }
 }else{
  g.fillStyle='#c8d6d2';g.fillRect(x+8,y+57,97,H-65);g.font='bold 10px sans-serif';g.fillStyle='#42565a';g.fillText('Attività',x+17,y+75);
  for(let j=0;j<5;j++){g.fillStyle=j===1?'#87aea8':'#e4e9e6';g.fillRect(x+14,y+85+j*28,84,20);g.font='9px sans-serif';g.fillStyle='#3e5458';g.fillText(['Panoramica','In corso','Riepilogo','Archivio','Appunti'][j],x+19,y+98+j*28);}
  const xx=x+117,ww=W-128;g.fillStyle='#fcfcf8';g.fillRect(xx,y+57,ww,H-65);g.font='bold 16px sans-serif';g.fillStyle=accent;g.fillText(style===1?'Pianificazione attività':style===2?'Comunicazioni':'Consulenza',xx+12,y+79);
  for(let j=0;j<4;j++){let yy=y+92+j*36;g.fillStyle=['#e3ebe5','#e7e9ef','#f2e9e3','#e5eceb'][j];g.fillRect(xx+10,yy,ww-20,28);g.fillStyle='#53696c';g.font='bold 9px sans-serif';g.fillText(['Riepilogo','Attività pianificate','Aggiornamenti','Promemoria'][j],xx+18,yy+12);g.fillStyle='#9daeb0';g.fillRect(xx+18,yy+18,ww*.55,3);}
 }
 if(theme&&index>0&&(id!=='alice'||index===2)){
  g.fillStyle=theme.paper;g.fillRect(x,y,W,H);g.fillStyle=theme.accent;g.fillRect(x,y,W,35);g.font='bold 17px sans-serif';g.fillStyle='#fff';g.fillText(theme.title,x+13,y+23,W-26);
  if(id==='alice'){const palette=['#b88dca','#e8b5d3','#916eb8','#89bdb0','#d3a6e2','#f1cb91'];for(let row=0;row<5;row++)for(let col=0;col<9;col++){const xx=x+18+col*47,yy=y+49+row*39;g.fillStyle=palette[(row*7+col*11)%palette.length];g.fillRect(xx,yy,45,37);g.beginPath();g.arc(xx+45,yy+18,7,0,Math.PI*2);g.fill();g.fillStyle=theme.paper;g.beginPath();g.arc(xx+23,yy,6,0,Math.PI*2);g.fill();}}
  else if(id==='elisabetta'){g.fillStyle='#252743';g.fillRect(x+12,y+46,W-24,112);g.strokeStyle='#b798e4';g.lineWidth=2;g.beginPath();for(let j=0;j<210;j++){let xx=x+23+j*2,yy=y+102+Math.sin(j*.72)*(9+29*Math.abs(Math.sin(j*.053)));j?g.lineTo(xx,yy):g.moveTo(xx,yy);}g.stroke();g.font='bold 15px sans-serif';g.fillStyle=theme.accent;g.fillText('Podcast · Registrazione',x+18,y+185);g.fillStyle='#f6dbe0';g.fillRect(x+18,y+198,W-36,31);}
  else if(id==='annalisa'){g.font='bold 19px sans-serif';g.fillStyle=theme.accent;g.fillText('Teatro, regia e misteri',x+17,y+61);const notes=[['INDIZI',x+25,y+97],['TEATRO',x+171,y+143],['IPOTESI',x+317,y+94]];g.strokeStyle='#c37d87';g.lineWidth=3;g.beginPath();notes.forEach((a,i)=>i?g.lineTo(a[1]+54,a[2]+28):g.moveTo(a[1]+54,a[2]+28));g.stroke();notes.forEach(([label,xx,yy],i)=>{g.fillStyle=['#f5d79c','#f9e1d5','#e7c7da'][i];g.fillRect(xx,yy,112,62);g.fillStyle=theme.accent;g.font='bold 12px sans-serif';g.fillText(label,xx+9,yy+22);g.fillRect(xx+9,yy+36,75,3);});}
  else if(id==='michela'){g.fillStyle=theme.accent;for(const dx of [-104,0,104])drawDiveMotif(g,'rabbit',x+W/2+dx,y+139,47,dx===0?'#dca5c6':dx<0?'#bc9c83':'#a9a4b9');g.fillStyle=theme.accent;g.font='bold 21px sans-serif';g.textAlign='center';g.fillText('Team conigli',x+W/2,y+224);g.textAlign='start';}
  else{g.font='bold 18px sans-serif';g.fillStyle=theme.accent;g.fillText(id==='sofia'?'Piano anti-caos':id==='lou'?'Formazione e organizzazione':'Agenda del team',x+19,y+69);const labels=id==='sofia'?['Caffè','Pianificazione','Gestione caos','Problem solving']:id==='lou'?['Formazione','Reclutamento','Operazione spionaggio','Pianificazione']:['Ascoltare','Affiancare','Supportare','Promemoria'];labels.forEach((label,i)=>{g.fillStyle=i%2?'#ffffff':theme.drawer;g.fillRect(x+15,y+83+i*37,W-30,30);g.fillStyle=theme.accent;g.font='bold 13px sans-serif';g.fillText('✓  '+label,x+27,y+104+i*37);});}
 }
 g.fillStyle='#20343c';g.fillRect(0,272,512,16);for(let j=0;j<5;j++){g.fillStyle='#96babc';g.fillRect(12+j*23,277,9,6);}g.font='9px sans-serif';g.fillStyle='#eef1ed';g.fillText('31/12',463,283);
 const tex=canvasMap(cv);tex.anisotropy=Math.min(r.capabilities.getMaxAnisotropy(),mobileRender?8:16);displayMaps.set(key,tex);return tex;
}
function deskDisplays(role){
 const [x,z]=role.desk,n=role.id==='alice'?3:2,span=n===3?.73:.89,mw=n===3?.70:.86,mh=mw*.58;
 for(let i=0;i<n;i++){
  const xx=x+(i-(n-1)/2)*span,zz=z-.20,angle=(i-(n-1)/2)*-.20,cs=Math.cos(angle),sn=Math.sin(angle);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
   const dx=u*(mw-.069)/2,dz=.074;
   return [X(x+(xx+dx*cs+dz*sn-x)*.90),(1.53+v*(mh-.064)/2)*.88,Z(z+(zz-dx*sn+dz*cs-z)*.96)];
  });
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
  const map=displayTexture(role.id,i),mat=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.28,roughness:.45,metalness:0});
  const mesh=new T.Mesh(geo,mat);mesh.castShadow=false;mesh.receiveShadow=false;roomGroup.add(mesh);
 }
}
// Slim textile roller shades give the actual external glazing architectural
// depth and soften the busiest views without adding or removing windows.
function windowShades(id){
 const b=bounds();
 function shade(side,along,width,drop){
  const g=new T.Group();g.userData.wall=side;
  if(side==='left'||side==='right'){g.position.set(side==='left'?-b.x+.13:b.x-.13,5.27,Z(along));g.rotation.y=side==='left'?Math.PI/2:-Math.PI/2;}
  else{g.position.set(X(along),5.27,-b.z+.13);}
  roomGroup.add(g);
  box(width+.11,.12,.15,0xd7d3c9,0,.03,0,g);
  const fabric=box(width,.99*drop,.028,0xdad7ca,0,-drop/2-.022,.061,g);fabric.material=new T.MeshStandardMaterial({color:0xe5e0d1,map:materialTexture('fabric').map,roughness:.98,side:T.DoubleSide});
  box(width+.01,.043,.045,0xb6b0a4,0,-drop-.025,.06,g);
 }
 if(id==='dive'){shade('left',1.65,2.24,.35);shade('left',12.45,2.24,.30);shade('back',15.94,2.11,.38);}
 else if(id==='hall'){shade('right',4.35,2.22,1.16);shade('right',12.45,2.22,.84);}
 else if(['carla','boss'].includes(id)){const w=b.w-1.44,n=Math.ceil(w/2.05),width=w/n;for(let j=0;j<n;j++)if(j%2===0)shade('back',10-w/2+(j+.5)*width,width-.14,.75+(j%3)*.17);}
}
function station(id,name,x,z,spot,type,extra={}){
 let q={id,name,x:X(x),z:Z(z),type,...extra};if(spot)q.hit={x:X(spot[0]),y:spot[1],z:Z(spot[2]),radius:.48};targets.push(q);
 // Objects are identified by their furniture and the proximity action.

 return q;
}
// A real three-dimensional city beyond the windows. The buildings have
// different positions, depths, façades, windows and rooftop equipment.
let cityGroup;
const skylinePlane=new T.Plane(new T.Vector3(0,1,0),1000),cityWindowPlane=new T.Plane(new T.Vector3(0,1,0),1000);
function updateCityView(group,b){
 // The city is independent of optical zoom. At wide angles, remove only
 // the foreground half of the skyline so towers cannot cover the office.
 group.visible=true;
 const outside=Math.abs(c.position.x)>b.x+.10||Math.abs(c.position.z)>b.z+.15||c.position.y>b.h+.20;
 const forward=new T.Vector3(-c.position.x,0,-c.position.z);
 if(outside&&forward.lengthSq()>.02)skylinePlane.setFromNormalAndCoplanarPoint(forward.normalize(),new T.Vector3());
 else skylinePlane.setComponents(0,1,0,1000);
 // The city is visible through actual windows, not through an opaque wall
 // temporarily cut away for third-person camera clearance.
 if(zone==='dive'&&cutawayState.front)cityWindowPlane.setComponents(0,0,-1,b.z+.1);
 else if((mobileRender?cameraZoom>MIN_ZOOM:cameraZoom>=DEFAULT_ZOOM)&&zone==='hall')cityWindowPlane.setComponents(1,0,0,-b.x-.1);
 else if((mobileRender?cameraZoom>MIN_ZOOM:cameraZoom>=DEFAULT_ZOOM)&&['boss','carla','room4'].includes(zone))cityWindowPlane.setComponents(0,0,-1,-b.z-.1);
 else cityWindowPlane.setComponents(0,1,0,1000);
}
function cityExterior(){
 if(!cityGroup){
  cityGroup=new T.Group();cityGroup.userData.city=true;
  const ground=new T.Mesh(new T.PlaneGeometry(125,125),new T.MeshBasicMaterial({color:0xb1b5b7}));ground.rotation.x=-Math.PI/2;ground.position.y=-12.2;cityGroup.add(ground);
  // Low-contrast, atmospheric blue-to-horizon sky.
  const cv=document.createElement('canvas');cv.width=4;cv.height=256;const ctx=cv.getContext('2d'),grad=ctx.createLinearGradient(0,0,0,256);
  grad.addColorStop(0,'#78a5cc');grad.addColorStop(.34,'#aacbe4');grad.addColorStop(.57,'#e9ecdf');grad.addColorStop(1,'#c9d0ce');ctx.fillStyle=grad;ctx.fillRect(0,0,4,256);
  const skyMap=new T.CanvasTexture(cv);skyMap.colorSpace=T.SRGBColorSpace;
  const sky=new T.Mesh(new T.SphereGeometry(76,24,12),new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,depthWrite:false,toneMapped:false}));sky.renderOrder=-10;cityGroup.add(sky);
  let seed=8127;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const towers=[],caps=[],panes=[],frames=[],facades=[[],[]],d=new T.Object3D();
  const palette=[0x87908e,0x9a9e99,0xb5b0a5,0x7d919e,0xb2b7b9,0x9c9587,0xa7a0a0];
  // Streets divide the surrounding blocks; no building intrudes into the office.
  for(let ix=-5;ix<=4;ix++)for(let iz=-5;iz<=4;iz++){
   if(ix>=-1&&ix<=1&&iz>=-1&&iz<=1)continue;if(rand()<.17)continue;
   const x=ix*9.2+(rand()-.5)*2.3,z=iz*9.2+(rand()-.5)*2.3;
   if(x>-16&&x<16&&z>-14&&z<14)continue;
   const w=3.3+rand()*3.2,dep=3.1+rand()*3.1,h=10.4+rand()*16.0,y=-12.0+h/2;
   let tint=new T.Color(palette[Math.floor(rand()*palette.length)]);tint.lerp(new T.Color(0xb9cbd7),Math.min(.62,Math.hypot(x,z)/95));
   towers.push([x,y,z,w,h,dep,tint]);caps.push([x,y+h/2+.065,z,w+.14,.13,dep+.14,tint.clone().multiplyScalar(.82)]);
   if(rand()>.36)caps.push([x+w*.15,y+h/2+.46,z-dep*.15,w*.28,.8,dep*.27,tint.clone().multiplyScalar(.84)]);
   const office=rand()>.42,spacing=office?1.18:1.08,floors=Math.floor(h/spacing),cols=Math.max(2,Math.floor(w/(office?.59:.84))),rows=Math.max(2,Math.floor(dep/(office?.59:.84)));
   // Mobile skyline facades use mipmapped textures rather than thousands of window cubes.
   if(mobileRender){
    const panels=facades[office?1:0],shade=tint.clone().lerp(new T.Color(0xffffff),.42);
    panels.push([x,y,z+dep/2+.025,w,h,0,shade],[x,y,z-dep/2-.025,w,h,Math.PI,shade],[x+w/2+.025,y,z,dep,h,Math.PI/2,shade],[x-w/2-.025,y,z,dep,h,-Math.PI/2,shade]);
    continue;
   }
   const border=tint.clone().multiplyScalar(office?.67:.83),glazing=office?[0x486573,0x62818d,0x9ab5bd,0x718c9a]:[0x4a6978,0x627d85,0x7d939a,0x8c9fa2];
   for(let floor=1;floor<floors;floor++){
    const yy=-12+floor*spacing,lift=office?.74:.64;
    for(const side of [-1,1]){
     // Floor slabs and window reveals give the city parallax and depth.
     frames.push([x,yy-lift*.58,z+side*(dep/2+.033),w+.08,.045,.059,border,side>0?0:Math.PI]);
     frames.push([x+side*(w/2+.033),yy-lift*.58,z,.059,.045,dep+.08,border,side*Math.PI/2]);
     for(let k=0;k<cols;k++){let xx=x-w/2+(k+.5)*w/cols,shade=rand(),cc=new T.Color(shade>.966?0xcbb99a:glazing[Math.min(3,Math.floor(shade*4))]);panes.push([xx,yy,z+side*(dep/2+.017),w/cols*(office?.83:.66),lift,.029,cc,side>0?0:Math.PI]);}
     for(let k=0;k<rows;k++){let zz=z-dep/2+(k+.5)*dep/rows,shade=rand(),cc=new T.Color(shade>.966?0xcbb99a:glazing[Math.min(3,Math.floor(shade*4))]);panes.push([x+side*(w/2+.017),yy,zz,.029,lift,dep/rows*(office?.83:.66),cc,side*Math.PI/2]);}
    }
   }
   if(office){for(const side of [-1,1]){let span=floors*spacing-.2,mid=-12+span/2;for(let i=1;i<cols;i++)frames.push([x-w/2+i*w/cols,mid,z+side*(dep/2+.045),.039,span,.065,border,side>0?0:Math.PI]);for(let i=1;i<rows;i++)frames.push([x+side*(w/2+.045),mid,z-dep/2+i*dep/rows,.065,span,.039,border,side*Math.PI/2]);}}

  }
  const geo=new T.BoxGeometry(1,1,1),flatGeo=new T.PlaneGeometry(1,1);
  function batch(items,mat,facade=false){
   mat.clippingPlanes=[skylinePlane,cityWindowPlane];const chunks=new Map();
   // Keep the exact near skyline. Thin window faces on distant buildings
   // use their original colours and positions, with no invisible box backs.
   // Spatial batches allow the GPU to skip whole city blocks out of view.
   for(const item of items){const [x,,z]=item,flat=facade&&Math.hypot(x,z)>26,key=mobileRender?'mobile':`${Math.floor(x/18)}:${Math.floor(z/18)}:${flat}`;let chunk=chunks.get(key);if(!chunk){chunk={flat,items:[]};chunks.set(key,chunk);}chunk.items.push(item);}
   for(const chunk of chunks.values()){
    const mesh=new T.InstancedMesh(chunk.flat?flatGeo:geo,mat,chunk.items.length);
    for(let i=0;i<chunk.items.length;i++){const [x,y,z,w,h,dep,col,ang=0]=chunk.items[i];d.position.set(x,y,z);
     if(chunk.flat){const xFace=Math.abs(Math.sin(ang))>.5;d.rotation.set(0,ang,0);d.position.x+=Math.sin(ang)*w/2;d.position.z+=Math.cos(ang)*dep/2;d.scale.set(xFace?dep:w,h,1);}
     else{d.rotation.set(0,0,0);d.scale.set(w,h,dep);}
     d.updateMatrix();mesh.setMatrixAt(i,d.matrix);mesh.setColorAt(i,col);
    }
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();cityGroup.add(mesh);
   }
  }
  batch(towers,new T.MeshStandardMaterial({roughness:.88,color:0xffffff}));batch(caps,new T.MeshStandardMaterial({roughness:.9,color:0xffffff}));
  if(mobileRender){
   for(let kind=0;kind<2;kind++){
    const cv=textureCanvas(256,768),ctx=cv.getContext('2d'),rnd=materialRng(976+kind);
    ctx.fillStyle=kind?'#aab5bc':'#b4b1a9';ctx.fillRect(0,0,256,768);
    const cols=kind?7:5,rows=21,dx=256/cols,dy=768/rows;
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
     const x=j*dx,y=i*dy,grad=ctx.createLinearGradient(x,y,x+dx,y+dy);
     grad.addColorStop(0,rnd()>.94?'#d9c8a9':'#557584');grad.addColorStop(1,'#91a7ab');
     ctx.fillStyle=grad;ctx.fillRect(x+dx*.13,y+dy*.11,dx*.74,dy*.70);
     ctx.fillStyle='#e2e0d7';ctx.fillRect(x+dx*.09,y+dy*.84,dx*.82,dy*.05);
    }
    const tex=canvasMap(cv),mat=new T.MeshBasicMaterial({map:tex,color:0xffffff,clippingPlanes:[skylinePlane,cityWindowPlane]});
    const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,facades[kind].length);
    for(let i=0;i<facades[kind].length;i++){const [x,y,z,w,h,ang,col]=facades[kind][i];d.position.set(x,y,z);d.rotation.set(0,ang,0);d.scale.set(w,h,1);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);mesh.setColorAt(i,col);}
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;cityGroup.add(mesh);
   }
  }else{
   batch(frames,new T.MeshStandardMaterial({roughness:.85,color:0xffffff}),true);batch(panes,new T.MeshStandardMaterial({color:0xffffff,roughness:.23,metalness:.22,envMapIntensity:.30,emissive:0x21333c,emissiveIntensity:.13}),true);
  }
 }
 roomGroup.add(cityGroup);
}
// Hinged, panelled doors. Only the five listed connections get an
// interaction target; the main entrance is decorative and never opens.
let doorVisuals=new Map(),doorPortals=new Map();let pendingDoor=null,autoDoor=null,doorCrossedAt=-Infinity,conferenceDoor=null,conferenceOpen=false,conferenceAngle=0,conferenceBlock=null;
const roomCache=new Map(),roomRetryAt=new Map(),openConnections=new Set(),doorMotions=new Map();let conferenceMotion={progress:0,requested:false,hold:0};
const connectionKey=(from,to)=>[from,to].sort().join(':');
const motionFor=(d,from=zone)=>doorMotions.get(connectionKey(from,d.to));
const motionEase=m=>T.MathUtils.smoothstep(m?.progress??0,0,1);
const doorAngle=(d,from=zone)=>Math.PI*.48*motionEase(motionFor(d,from));
const isDoorOpen=(d,from=zone)=>doorAngle(d,from)>.001;

const doorYaw=d=>({front:0,back:Math.PI,left:-Math.PI/2,right:Math.PI/2})[d.side];
const doorCenter=d=>new T.Vector3(X(d.x),0,Z(d.z));
const doorOut=d=>new T.Vector3(Math.sin(doorYaw(d)),0,Math.cos(doorYaw(d)));
const apertureWidth=(from,d)=>STANDARD_DOOR.width;
const apertureHeight=(from,d)=>STANDARD_DOOR.height;
function doorTransform(from,d){
 const back=OFFICE_DOORS[d.to].find(b=>b.to===from),angle=doorYaw(back)+Math.PI-doorYaw(d);
 return {back,angle,map(v){return v.clone().sub(doorCenter(d)).applyAxisAngle(new T.Vector3(0,1,0),angle).add(doorCenter(back))}};
}
function doorCoordinates(d,x,z){
 const dx=x-X(d.x),dz=z-Z(d.z),n=doorOut(d);
 return {depth:dx*n.x+dz*n.z,lateral:dx*n.z-dz*n.x};
}
function passAt(x,z){
 for(const d of OFFICE_DOORS[zone]){const k=doorCoordinates(d,x,z);if(doorAngle(d)>1.28&&Math.abs(k.lateral)<STANDARD_DOOR.openingHalf-.27&&k.depth>=-.73&&k.depth<.30)return d}
 return null;
}
// A doorway is an actual 3D opening. Its adjoining room is drawn in the
// same scene and depth buffer, with material clipping at the jambs.
const doorwayPreviews=new Set(),doorY=new T.Vector3(0,1,0);const visiblePortals=new Set();
function makePortal(d,g){
 doorPortals.set(d.id,{d,frame:g,preview:null,planes:Array.from({length:5},()=>new T.Plane()),pairs:[]});
}
function buildPortalGlances(layout){
 const glances=new Map();
 for(const d of OFFICE_DOORS[zone]){
  try{const a=portalGeometryData(layout,d),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a.position,3));g.setAttribute('normal',new T.BufferAttribute(a.normal,3));g.setAttribute('color',new T.BufferAttribute(a.color,3));g.computeBoundingSphere();glances.set(d.id,g);}
  catch(e){console.warn('Doorway glimpse:',d.id,e);}
 }
 roomGroup.userData.portalGlances=glances;
}
function releaseDoorwayPreview(p){
 if(p.preview){p.preview.removeFromParent();p.preview.traverse(o=>{if(o.isMesh){o.material.dispose();if(o.userData.ownedPortalGeometry)o.geometry.dispose();}});}
 p.preview=null;p.previewGeometry=null;
}
function buildDoorwayPreview(p,from){
 const tr=doorTransform(from,p.d),dest=roomCache.get(p.d.to),g=dest?.group.userData.portalGlances?.get(tr.back.id)??null;
 if(p.preview&&p.previewGeometry===g)return p.preview;
 releaseDoorwayPreview(p);
 const root=new T.Group();root.rotation.y=-tr.angle;
 root.position.copy(doorCenter(p.d)).sub(doorCenter(tr.back).applyAxisAngle(doorY,-tr.angle));
 root.visible=false;p.preview=root;p.previewGeometry=g;doorwayPreviews.add(p);
 const mat=(color,vertexColors=false)=>new T.MeshStandardMaterial({color,vertexColors,roughness:.91,clippingPlanes:p.planes,clipIntersection:false,side:T.DoubleSide});
 if(g&&g.attributes.position.count){
  const mesh=new T.Mesh(g,mat(0xffffff,true));mesh.castShadow=false;mesh.receiveShadow=false;root.add(mesh);
 }else{
  // If the destination is still loading, keep a small architectural preview
  // behind the opening. The real room is constructed only outside the draw loop.
  const entry=new T.Group();entry.position.copy(doorCenter(tr.back));entry.rotation.y=doorYaw(tr.back);root.add(entry);
  const piece=(w,h,d,x,y,z,color)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat(color));mesh.position.set(x,y,z);mesh.userData.ownedPortalGeometry=true;entry.add(mesh);};
  piece(5.8,.08,6.8,0,-.04,-3.4,0xb99872);piece(5.8,4.0,.13,0,2,-6.8,0xe3ded3);piece(.13,4,6.8,-2.9,2,-3.4,0xdedbd4);piece(.13,4,6.8,2.9,2,-3.4,0xdedbd4);
 }
 return root;
}
function captureRoom(){return {group:roomGroup,targets,obs,doorVisuals,doorPortals,conferenceDoor,conferenceOpen,conferenceAngle,conferenceBlock,ambientPeople}}
function restoreRoom(state){
 roomGroup=state.group;targets=state.targets;obs=state.obs;doorVisuals=state.doorVisuals;doorPortals=state.doorPortals;conferenceDoor=state.conferenceDoor;conferenceOpen=state.conferenceOpen;conferenceAngle=state.conferenceAngle;conferenceBlock=state.conferenceBlock;ambientPeople=state.ambientPeople;
}
function ensureRoom(to){
 if(roomCache.has(to))return roomCache.get(to);
 const from=zone,old=captureRoom();let state=null,building=null;
 try{
  zone=to;constructRoom();building=roomGroup;state=captureRoom();state.group.visible=false;state.group.removeFromParent();roomCache.set(to,state);roomRetryAt.delete(to);return state;
 }catch(e){
  building=building??roomGroup;if(building&&building!==old.group){building.visible=false;building.removeFromParent();}roomRetryAt.set(to,performance.now()+2200);throw e;
 }finally{
  // Even an exception during room construction must never replace the
  // current collision map, door list, lighting context or active room.
  zone=from;restoreRoom(old);old.group.visible=true;if(old.group.parent!==s)s.add(old.group);
  if(cityGroup){cityGroup.visible=from!=='room3';if(cityGroup.visible)old.group.add(cityGroup);}
  $('zone').textContent=OFFICE_ZONES[from];
 }
}
function hideDoorwayPreviews(){
 for(const p of doorwayPreviews){if(p.preview){p.preview.visible=false;p.preview.removeFromParent();}if(p.returns)p.returns.removeFromParent();p.external=false;}
 visiblePortals.clear();
}
function activateRoom(to){
 const from=zone,old=captureRoom();if(roomCache.has(zone))roomCache.set(zone,old);
 const state=ensureRoom(to);
 try{
  if(old.group!==state.group){old.group.visible=false;old.group.removeFromParent();}
  zone=to;if(from==='room3'&&to!=='room3')stopMartaMutter();restoreRoom(state);state.group.visible=true;if(state.group.parent!==s)s.add(state.group);
  hideDoorwayPreviews();shadowDirty=true;lastDetailUpdate=-Infinity;
  if(cityGroup){cityGroup.visible=zone!=='room3';if(cityGroup.visible)roomGroup.add(cityGroup);}
  lightRoom(zone);r.shadowMap.needsUpdate=true;
  if(zone==='boss'&&pressed&&sceneSeen&&!cinematic){try{animatePauDamage(makePauDamage(state),PAU_BLAST.settled)}catch(e){console.warn('PAU room effect:',e)}}
  if(zone==='carla'&&second&&!cinematic&&!salaryCelebration)settleSalaryCelebration(state);
  for(const d of OFFICE_DOORS[zone])for(const v of doorVisuals.get(d.id)||[])v.pivot.rotation.y=v.side*doorAngle(d);
  $('zone').textContent=OFFICE_ZONES[zone];
  if(from!==to){hideSocialMenu();clearSpeech();if(to==='boss')toast('Pau: «'+npcLine('pau','enter',role)+'»');else if(from==='boss')toast('Pau: «'+npcLine('pau','exit',role)+'»');}
 }catch(e){
  if(state.group!==old.group){state.group.visible=false;state.group.removeFromParent();}
  zone=from;restoreRoom(old);old.group.visible=true;if(old.group.parent!==s)s.add(old.group);
  if(cityGroup){cityGroup.visible=from!=='room3';if(cityGroup.visible)old.group.add(cityGroup);}
  hideDoorwayPreviews();lightRoom(from);$('zone').textContent=OFFICE_ZONES[from];throw e;
 }
}
// The camera never uses the previous room as its viewpoint in normal play.
function cameraDoorway(){return null;}
function renderPortals(dt=0){
 const view=new T.Vector3();c.getWorldDirection(view);const visibleNow=new Set(),candidates=[];
 const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
 for(const p of doorPortals.values()){
  if(!isDoorOpen(p.d)||(rearCutaway||portraitView?.lateralFrame?.telephoto&&!portraitView.manualOrbit)&&cutawayState[p.d.side]||p.previewFailed)continue;
  const n=doorOut(p.d),center=doorCenter(p.d),cameraDepth=doorCoordinates(p.d,c.position.x,c.position.z).depth,delta=center.clone().add(new T.Vector3(0,1.3,0)).sub(c.position);
  const opening=new T.Box3().setFromCenterAndSize(center.clone().addScaledVector(doorY,STANDARD_DOOR.openingTop/2),new T.Vector3(Math.abs(n.x)>.5?.40:STANDARD_DOOR.width+.30,STANDARD_DOOR.openingTop+.35,Math.abs(n.z)>.5?.40:STANDARD_DOOR.width+.30));
  if(cameraDepth>=-.015||delta.dot(view)<-1.6||delta.length()>(mobileRender?13:28)||!frustum.intersectsBox(opening))continue;
  candidates.push({p,n,center,distance:delta.lengthSq()});
 }
 candidates.sort((a,b)=>a.distance-b.distance);
 // Rendering an open doorway must be a cheap cosmetic operation, never a
 // synchronous room build, a duplicate skyline or a second animated scene.
 for(const {p,n,center} of candidates.slice(0,mobileRender?1:2)){
  try{
   const root=buildDoorwayPreview(p,zone);if(root.parent!==s)s.add(root);
   const boundary=center.clone().addScaledVector(n,-.002);p.planes[0].setFromNormalAndCoplanarPoint(n,boundary);
   const right=new T.Vector3(n.z,0,-n.x),half=STANDARD_DOOR.openingHalf+.025,top=STANDARD_DOOR.openingTop+.025;
   const corners=[center.clone().addScaledVector(right,-half).addScaledVector(doorY,-.025),center.clone().addScaledVector(right,half).addScaledVector(doorY,-.025),center.clone().addScaledVector(right,half).addScaledVector(doorY,top),center.clone().addScaledVector(right,-half).addScaledVector(doorY,top)];
   const mid=center.clone().addScaledVector(doorY,top/2);
   for(let i=0;i<4;i++){const plane=p.planes[i+1];plane.setFromCoplanarPoints(c.position,corners[i],corners[(i+1)%4]);if(plane.distanceToPoint(mid)<0)plane.negate();}
   root.visible=true;visibleNow.add(p);
  }catch(e){p.previewFailed=true;releaseDoorwayPreview(p);console.warn('Doorway preview unavailable:',p.d.id,e);}
 }
 for(const p of visiblePortals)if(!visibleNow.has(p)&&p.preview){p.preview.visible=false;p.preview.removeFromParent();}
 visiblePortals.clear();for(const p of visibleNow)visiblePortals.add(p);
}

function mainEntrance(){
 const g=new T.Group();g.position.set(X(5),0,Z(17.06));g.userData.wall='front';roomGroup.add(g);
 const bronze=0x9d8a6c,champagne=0xc9b58e,black=0x41494b;
 const metal=new T.MeshStandardMaterial({color:champagne,metalness:.62,roughness:.30});g.userData.ownedMat=metal;
 const rail=(w,h,d,x,y,z)=>{let o=box(w,h,d,champagne,x,y,z,g);o.material=metal;return o};
 // An architectural champagne-bronze portal with actual glazed leaves and sidelights.
 for(const side of [-1,1]){rail(.16,4.15,.30,side*2.28,2.07,0);rail(.085,4.0,.13,side*1.50,2,0);}
 rail(4.64,.18,.32,0,4.08,0);rail(4.60,.075,.28,0,.045,0);
 const glazing=new T.MeshStandardMaterial({color:0xf8f7f3,transparent:false,opacity:1,depthWrite:true,roughness:.88,metalness:0,side:T.DoubleSide});
 for(const [x,w] of [[-1.89,.65],[-.75,1.37],[.75,1.37],[1.89,.65]]){
  let pane=new T.Mesh(geo(w,3.83,.028),glazing);pane.position.set(x,2.0,0);pane.userData.entranceLeaf=true;g.add(pane);for(let z of [-.04,.04]){rail(w,.035,.02,x,3.53,z);rail(w,.012,.02,x,3.44,z)}
 }
 for(const side of [-1,1]){rail(.075,3.98,.11,side*.075,2,0);rail(1.43,.065,.09,side*.75,.10,0);rail(1.43,.065,.09,side*.75,3.96,0);for(const face of [-1,1]){rail(.055,.91,.065,side*.28,1.95,face*.145);for(const y of [1.53,2.37])rail(.055,.055,.15,side*.28,y,face*.083)}}
 // Backlit stone surround and a fixed elegant plaque on the header.
 box(4.48,.34,.14,0xded7c8,0,4.30,-.10,g);plaque(g,'INGRESSO PRINCIPALE',0,4.30,-.19,2.72,.24,-1,null,'metal');
 // Small visible vestibule beyond the noninteractive entrance.
 box(4.60,.12,2.15,0xcac5bb,0,-.061,1.02,g);box(4.60,4.20,.15,0xb9c5c6,0,2.10,2.09,g);
 for(const side of [-1,1]){box(.14,4.15,2.2,0xd4cab8,side*2.24,2.07,1.02,g);box(.10,3.8,.12,bronze,side*1.43,1.99,2.0,g)}
 box(4.60,.14,2.2,0xe5e0d7,0,4.15,1.02,g);box(3.2,.06,.22,0xffeee0,0,4.06,1.05,g);
}
// Real planar mirror, low-resolution and refreshed at most 8 times/sec.
// It only renders while visible indoors, avoiding a continuous extra pass in overview.
let reflectionActive=false;
function mirror(x,y,z,w,h,angle=0,wall='back'){
 const group=new T.Group();group.position.set(X(x),y,Z(z));group.rotation.y=angle;group.userData.wall=wall;roomGroup.add(group);
 box(w+.10,h+.10,.075,0xb5a180,0,0,0,group);
 const rt=new T.WebGLRenderTarget(384,384,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
 const matrix=new T.Matrix4(),virtual=new T.PerspectiveCamera();
 const mat=new T.ShaderMaterial({uniforms:{mirrorMap:{value:rt.texture},mirrorMatrix:{value:matrix},mirrorReady:{value:0}},vertexShader:'uniform mat4 mirrorMatrix; varying vec4 vMirror; void main(){vec4 world=modelMatrix*vec4(position,1.0); vMirror=mirrorMatrix*world; gl_Position=projectionMatrix*viewMatrix*world;}',fragmentShader:'uniform sampler2D mirrorMap; uniform float mirrorReady; varying vec4 vMirror; void main(){vec2 uv=vMirror.xy/vMirror.w*0.5+0.5; vec3 col=texture2D(mirrorMap, clamp(uv,vec2(0.001),vec2(0.999))).rgb; gl_FragColor=vec4(mix(vec3(0.42,0.48,0.50),col*0.93+vec3(0.035),mirrorReady),1.0); #include <colorspace_fragment>\n }'.replace('; #include',';\n #include')});
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);mesh.position.z=.044;mesh.userData.mirrorTarget=rt;group.add(mesh);
 let last=-Infinity,lastPos=new T.Vector3(Infinity,Infinity,Infinity),lastRot=new T.Quaternion(),lastZoom=-1;
 mesh.onBeforeRender=(renderer,scene,cam)=>{
  if(reflectionActive||cam!==c||movingNow||portraitView?.kind==='interaction'||action&&action!=='sit'||performanceTier===0||modal||(mobileRender?cameraZoom<=MIN_ZOOM:cameraZoom<DEFAULT_ZOOM))return;
  const elapsed=performance.now()-last,moved=lastPos.distanceToSquared(cam.position)>.000025||lastRot.angleTo(cam.quaternion)>.003||Math.abs(lastZoom-cam.zoom)>.002;if(elapsed<(mobileRender?850:500)||(!moved&&elapsed<1400))return;
  const p=new T.Vector3(),n=new T.Vector3(0,0,1),q=new T.Quaternion();mesh.getWorldPosition(p);mesh.getWorldQuaternion(q);n.applyQuaternion(q);
  const from=cam.position.clone().sub(p);if(from.dot(n)<=0)return;
  last=performance.now();lastPos.copy(cam.position);lastRot.copy(cam.quaternion);lastZoom=cam.zoom;const dir=new T.Vector3();cam.getWorldDirection(dir);virtual.copy(cam,false);virtual.position.copy(cam.position).addScaledVector(n,-2*from.dot(n));virtual.up.set(0,1,0).reflect(n);virtual.lookAt(virtual.position.clone().add(dir.reflect(n)));virtual.updateMatrixWorld(true);matrix.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse);
  const backup=renderer.getRenderTarget(),oldClip=renderer.clippingPlanes,auto=renderer.shadowMap.autoUpdate;
  reflectionActive=true;mesh.visible=false;
  try{renderer.shadowMap.autoUpdate=false;renderer.clippingPlanes=[new T.Plane().setFromNormalAndCoplanarPoint(n,p)];renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,virtual);mat.uniforms.mirrorReady.value=1}
  finally{renderer.setRenderTarget(backup);renderer.clippingPlanes=oldClip;renderer.shadowMap.autoUpdate=auto;mesh.visible=true;reflectionActive=false}
 };
 return group;
}
// Directly applied lettering in the door finish, without a dark floating badge.
function doorLettering(parent,text,x,y,z,w,h,face,target,dark=true){
 const cv=document.createElement('canvas');cv.width=1024;cv.height=Math.round(1024*h/w);const ctx=cv.getContext('2d');
 if(mobileRender){ctx.fillStyle='#000';ctx.fillRect(0,0,cv.width,cv.height);}
 ctx.font='650 '+Math.round(cv.height*.70)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=mobileRender?'#fff':dark?'#394844':'#f8f2e7';ctx.fillText(text,512,cv.height*.52,cv.width*.94);
 const tex=new T.CanvasTexture(cv);tex.colorSpace=mobileRender?T.NoColorSpace:T.SRGBColorSpace;tex.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());
 const m=mobileRender?new T.MeshBasicMaterial({color:dark?0x394844:0xf8f2e7,alphaMap:tex,transparent:true,alphaTest:.015,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}):new T.MeshStandardMaterial({map:tex,alphaTest:.16,roughness:.58,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.13,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m);mesh.position.set(x,y,z);mesh.rotation.y=face<0?Math.PI:0;mesh.userData.plaque=true;mesh.userData.target=target;parent.add(mesh);return mesh;
}
const doorFinishCache=new Map();
function doorFinish(type){
 if(doorFinishCache.has(type))return doorFinishCache.get(type);
 const cv=document.createElement('canvas');cv.width=256;cv.height=1024;const g=cv.getContext('2d'),colors=type==='bath'?['#c8d2c8','#edf0e7','#becbc3']:type==='relax'?['#cfb9c9','#efe2e9','#c9b9c8']:type==='dive'?['#8faaa9','#dce9e5','#a0bcb7']:type==='reeded'?['#c2baa7','#e8e4d7','#b8c2bb']:['#a7bbb7','#e4ece6','#b7c9c4'];
 const grad=g.createLinearGradient(0,0,256,1024);grad.addColorStop(0,colors[0]);grad.addColorStop(.46,colors[1]);grad.addColorStop(1,colors[2]);g.fillStyle=grad;g.fillRect(0,0,256,1024);
 if(type==='reeded')for(let x=0;x<256;x+=12){g.fillStyle='rgba(255,255,255,.28)';g.fillRect(x,0,3,1024);g.fillStyle='rgba(97,100,92,.16)';g.fillRect(x+5,0,2,1024);}
 else if(type!=='bath'){g.fillStyle='rgba(255,255,255,.16)';g.fillRect(24,12,8,1000);g.fillRect(38,12,2,1000);}
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(r.capabilities.getMaxAnisotropy(),mobileRender?8:16);
 const mat=new T.MeshStandardMaterial({map,roughness:type==='bath'?.67:.30,metalness:type==='bath'?0:.07,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.08});doorFinishCache.set(type,mat);return mat;
}
function makeDoorVisual(d){
 const g=new T.Group();g.position.set(X(d.x),0,Z(d.z));
 const hallDoor=zone==='hall'?d:OFFICE_DOORS.hall.find(q=>q.to===zone);
 const hallYaw=hallDoor.side==='left'?Math.PI/2:0;
 g.rotation.y=hallYaw+(zone==='hall'?0:doorTransform('hall',hallDoor).angle);
 g.userData.wall=d.side;g.userData.doorId=d.id;roomGroup.add(g);
 const target=station(d.id,d.name,d.ax,d.az,null,'door',{d});
 const {width:doorW,height:doorH,openingHalf,openingTop}=STANDARD_DOOR,half=doorW/2;
 const white=new T.MeshStandardMaterial({color:0xf4f1eb,metalness:0,roughness:.86}),metal=new T.MeshStandardMaterial({color:0x9ca4a7,metalness:.28,roughness:.48});g.userData.ownedMat=white;
 const trim=(parent,w,h,dep,x,y,z)=>{let o=box(w,h,dep,0xf4f1eb,x,y,z,parent);o.material=white;return o};
 // One slim rectangular jamb around a single solid leaf. The surrounding
 // wall itself fills all space above and to the sides.
 for(const side of [-1,1])trim(g,.073,openingTop,.26,side*(openingHalf-.0365),openingTop/2,0);
 trim(g,openingHalf*2,.073,.26,0,openingTop-.0365,0);
 trim(g,doorW,.018,.12,0,.009,0);
 const pivot=new T.Group();pivot.position.x=-half;g.add(pivot);const leaf=new T.Group();leaf.position.x=half;pivot.add(leaf);
 const panel=box(doorW-.025,doorH-.006,.075,0xf8f7f3,0,doorH/2,0,leaf);
 panel.material=new T.MeshStandardMaterial({color:0xf8f7f3,transparent:false,opacity:1,roughness:.88,metalness:0,depthWrite:true,side:T.DoubleSide});
 panel.userData.doorMaterial=true;panel.userData.target=target;
 // Small brushed-metal lever handle, at a human-scale height.
 for(const face of [-1,1]){
  const hx=half-.14,hy=1.13;
  let plate=new T.Mesh(new T.CylinderGeometry(.057,.057,.020,20),metal);plate.rotation.x=Math.PI/2;plate.position.set(hx,hy,face*.05);leaf.add(plate);plate.userData.target=target;
  const stem=new T.Mesh(new T.CylinderGeometry(.023,.023,.09,14),metal);stem.rotation.x=Math.PI/2;stem.position.set(hx,hy,face*.092);leaf.add(stem);stem.userData.target=target;
  const lever=new T.Mesh(new T.CylinderGeometry(.021,.021,.18,14),metal);lever.rotation.z=Math.PI/2;lever.position.set(hx-.073,hy,face*.131);leaf.add(lever);lever.userData.target=target;
  doorLettering(leaf,(face===1?hallDoor.name:'Ingresso').toUpperCase(),0,doorH*.73,face*.041,doorW-.21,.25,face,target,true);
 }
 g.userData.secondMat=metal;doorVisuals.set(d.id,[{pivot,side:-1}]);pivot.rotation.y=-doorAngle(d);makePortal(d,g);
}

function buildConferenceDoor(){
 const g=new T.Group();g.position.set(X(10),0,Z(8.55));g.rotation.y=Math.PI/2;g.userData.conferenceDoor=true;roomGroup.add(g);
 const black=0x30383d,hinges=[],q=station('conference-in','Sala convegni',8.9,8.55,null,'conference'),outside=station('conference-out','Sala convegni',11.1,8.55,null,'conference');
 for(const side of [-1,1]){
  const pivot=new T.Group();pivot.position.x=side*1.36;g.add(pivot);
  const leaf=new T.Group();leaf.position.x=-side*.68;pivot.add(leaf);
  const pane=new T.Mesh(geo(1.23,3.84,.028),new T.MeshStandardMaterial({color:0xb8dbe8,transparent:true,opacity:.13,depthWrite:false,roughness:.22,side:T.DoubleSide}));pane.position.y=2.0;leaf.add(pane);
  for(const x of [-.65,.65])box(.065,4.0,.085,black,x,2.0,0,leaf);
  for(const y of [.05,3.95])box(1.35,.075,.085,black,0,y,0,leaf);
  for(const z of [-.10,.10]){box(.040,.82,.055,0xc0ad8e,-side*.50,1.85,z,leaf);if(side===-1){const name=box(1.15,.34,.018,0xe4e9e3,0,3.12,z*.42,leaf);name.material=material(0xf1eee8);doorLettering(leaf,'SALA CONVEGNI',0,3.12,z*.61,1.08,.29,Math.sign(z),z<0?q:outside,true);}}
  hinges.push({pivot,side});
 }
 g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.userData.partition=true;o.userData.baseOpacity=o.material.opacity;o.userData.baseTransparent=o.material.transparent;o.userData.baseDepthWrite=o.material.depthWrite;o.userData.baseCastShadow=o.castShadow}});
 conferenceDoor=hinges;conferenceAngle=Math.PI*.43*motionEase(conferenceMotion);conferenceOpen=conferenceAngle>.82;for(const v of hinges)v.pivot.rotation.y=v.side*conferenceAngle;
 conferenceBlock={x:X(10),z:Z(8.55),w:.17,d:2.8};if(!conferenceOpen)obs.push(conferenceBlock);

}
// Presence sensors work on both sides, and consider every connected player's
// replicated position. A small hysteresis and delay prevent chatter at edges.
function doorOccupants(){
 const positions=[{zone,x:a.position.x,z:a.position.z}];
 for(const p of others){if(OFFICE_ZONES[p.zone]&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.y)))positions.push({zone:p.zone,x:X(Number(p.x)),z:Z(Number(p.y))});}
 for(const entry of roamingCleaners)if(entry.sample)positions.push({zone:entry.sample.zone,x:X(entry.sample.x),z:Z(entry.sample.z)});
 if(!picked.michela&&!done.michela){const rabbit=currentRabbit();positions.push({zone:rabbit.zone,x:X(rabbit.x),z:Z(rabbit.z)});}
 return positions;
}
function advanceDoor(m,occupied,dt){
 if(occupied){m.requested=true;m.hold=.14;}
 else{m.hold=Math.max(0,m.hold-dt);if(m.hold<=0)m.requested=false;}
 const rate=m.requested?1/.46:1/.52;
 m.progress=T.MathUtils.clamp(m.progress+(m.requested?1:-1)*rate*dt,0,1);
}
function inSensor(d,p,keep){
 const k=doorCoordinates(d,p.x,p.z);
 return k.depth>=-(keep?2.45:2.30)&&k.depth<=.4&&Math.abs(k.lateral)<(keep?1.52:1.08);
}
function updateAutomaticDoors(dt,positions=doorOccupants()){
 for(const d of OFFICE_DOORS.hall){
  const key=connectionKey('hall',d.to),back=OFFICE_DOORS[d.to].find(b=>b.to==='hall');
  let m=doorMotions.get(key);if(!m){m={progress:0,requested:false,hold:0};doorMotions.set(key,m);}
  const sense=positions.some(p=>p.zone==='hall'?inSensor(d,p,m.requested):p.zone===d.to?inSensor(back,p,m.requested):false);
  advanceDoor(m,sense,dt);
  if(m.progress>0||m.requested)openConnections.add(key);else openConnections.delete(key);
  // Cached rooms and live previews use exactly the same hinge angle.
  for(const [id,door] of [['hall',d],[d.to,back]]){
   const visuals=id===zone?doorVisuals:roomCache.get(id)?.doorVisuals;
   for(const v of visuals?.get(door.id)||[])v.pivot.rotation.y=v.side*doorAngle(door,id);
  }
 }
 const cm=conferenceMotion;
 const occupied=positions.some(p=>p.zone==='hall'&&Math.abs(p.x)<(cm.requested?3.35:2.60)&&Math.abs(p.z)<(cm.requested?1.95:1.60));
 advanceDoor(cm,occupied,dt);
 const angle=Math.PI*.43*motionEase(cm),passable=angle>.82;
 const hall=zone==='hall'?null:roomCache.get('hall');
 if(zone==='hall'&&conferenceDoor){
  conferenceAngle=angle;conferenceOpen=passable;
  for(const v of conferenceDoor)v.pivot.rotation.y=v.side*angle;
  if(passable){const i=obs.indexOf(conferenceBlock);if(i!==-1)obs.splice(i,1)}else if(!obs.includes(conferenceBlock))obs.push(conferenceBlock);
 }else if(hall?.conferenceDoor){
  hall.conferenceAngle=angle;hall.conferenceOpen=passable;
  for(const v of hall.conferenceDoor)v.pivot.rotation.y=v.side*angle;
  if(passable){const i=hall.obs.indexOf(hall.conferenceBlock);if(i!==-1)hall.obs.splice(i,1)}else if(!hall.obs.includes(hall.conferenceBlock))hall.obs.push(hall.conferenceBlock);
 }
}
let ambientPeople=[];
let roomWarmPending=false;
function warmAdjacent(){
 if(loadingRigs||crowdPressure&&frameAverage>.045||roomWarmPending||pendingDoor||graphicsLost||document.hidden||movingNow||portraitView||action&&action!=='sit'||!roomCache.size)return;
 const candidates=OFFICE_DOORS[zone].filter(d=>!roomCache.has(d.to)&&performance.now()>=(roomRetryAt.get(d.to)||0));
 if(!candidates.length)return;
 const nearest=candidates.sort((d,e)=>Math.hypot(X(d.x)-a.position.x,Z(d.z)-a.position.z)-Math.hypot(X(e.x)-a.position.x,Z(e.z)-a.position.z))[0];
 if(!modal&&Math.hypot(X(nearest.x)-a.position.x,Z(nearest.z)-a.position.z)>7.1)return;
 const from=zone;roomWarmPending=true;
 const run=()=>{roomWarmPending=false;if(loadingRigs||crowdPressure&&frameAverage>.045||cinematic||zone!==from||pendingDoor||graphicsLost||movingNow||portraitView||action&&action!=='sit'||document.hidden||roomCache.has(nearest.to))return;try{ensureRoom(nearest.to)}catch(e){console.warn('Room preload:',e)}};
 if('requestIdleCallback' in window)requestIdleCallback(run,{timeout:850});else setTimeout(run,120);
}
function buildRoom(){
 if(!roomCache.size){s.remove(roomGroup);constructRoom();lightRoom(zone);roomCache.set(zone,captureRoom());}
 else activateRoom(zone);
}
let availableFurniture=new Set();
function constructRoom(){
 ambientPeople=[];roomGroup=new T.Group();s.add(roomGroup);targets=[];doorVisuals=new Map();doorPortals=new Map();conferenceDoor=null;conferenceOpen=false;conferenceAngle=0;conferenceBlock=null;floor();
 const layout=officeLayout(zone,R,availableFurniture);buildPortalGlances(layout);roomGroup.userData.rugs=layout.rugSurfaces.map(q=>({...q,x:X(q.x),z:Z(q.z)}));obs=layout.obstacles.map(o=>({...o,x:X(o.x),z:Z(o.z)}));makeOfficeMesh(layout.solid);buildObjectProps(layout.props||[]);for(const placement of layout.models){let model=null;try{model=makeFurniture(placement);}catch(e){console.warn('Furniture fallback',placement.kind,e);}if(model){model.userData.furnitureKind=placement.kind;roomGroup.add(model);}else makeOfficeMesh(placement.fallback);}makeOfficeMesh(layout.roof,false,false,true);makeOfficeMesh(layout.glass,true);if(layout.partition?.length)makeOfficeMesh(layout.partition,false,false,false,true);if(layout.partitionGlass?.length)makeOfficeMesh(layout.partitionGlass,true,false,false,true);makeOfficeMesh(layout.corridor,false,true);contactShadows(layout.shadowPoints);wallDecor(zone);windowShades(zone);if(zone==='dive')for(const q of R)deskDisplays(q);if(zone!=='room3')cityExterior();
 for(const d of OFFICE_DOORS[zone])makeDoorVisual(d);
 if(zone==='hall'){mainEntrance();buildConferenceDoor()}if(zone==='room3'){mirror(10,2.02,4.89,3.28,1.32,0,'back');const lamp=box(3.21,.055,.10,0xfff1de,X(10),2.77,Z(4.96));lamp.userData.wall='back';}
 const seats=(id,name,x,z)=>station(id,name,x,z+.86,null,'seat',{sx:X(x),sz:Z(z),heading:0});
 const greenery=coords=>coords.forEach(([x,z],i)=>{const obstruction={x:X(x),z:Z(z),w:.57,d:.57};if(zone==='dive'&&x===.65&&z===7.8){roomGroup.userData.missionPlantObstacle=obstruction;if(!picked.sofia&&!done.sofia)obs.push(obstruction);return;}obs.push(obstruction);station('plant-'+i,'Pianta',Math.max(1.1,Math.min(18.9,x)),Math.max(1.1,Math.min(15.8,z+.55)),[x,.9,z],'gesture',{gesture:'hug',message:'Un abbraccio alla pianta. Anche lei ne aveva bisogno.'})});
 if(zone==='dive'){
  for(const q of R){const [x,z]=q.desk;const t=null;const mount=new T.Group();mount.position.set(X(x),1.88*.88,Z(z-.57*.96));roomGroup.add(mount);box(.99,.16,.09,0x666d70,0,-.045,0,mount);plaque(mount,q.name,0,.0,.054,.94,.18,1,t,'metal');plaque(mount,q.name,0,.0,-.054,.94,.18,-1,t,'metal');diveDeskPlaque(q,t);station('chair-'+q.id,'Sedia di '+q.name,x+.74,z+DESK_CHAIR_OFFSET,null,'seat',{sx:X(x),sz:Z(z+DESK_CHAIR_OFFSET),heading:Math.PI})}
  station('coffee','Macchinetta del caffè',3.15,13.8,[1.83,1.42,13.21],'coffee');seats('sofa-left','Divano relax',6.1,14.4);seats('sofa-right','Divano relax',17,13.4);
  station('table','Tavolino relax',DIVE_RELAX_TABLE.x,DIVE_RELAX_TABLE.z+.61,[DIVE_RELAX_TABLE.x,.42,DIVE_RELAX_TABLE.z],'inspect',{message:'Sul tavolino ci sono riviste e appunti della squadra.'});
  station('shelf-1','Archivio',2.4,3.15,null,'inspect',{message:'Cartelline e documenti dell’ufficio.'});station('shelf-2','Archivio',17.5,3.15,null,'inspect',{message:'L’archivio della DIVE ROOM.'});buildMissionNotes(T,{group:roomGroup,roles:R,themes:DIVE_DESK_THEMES,station,textureCanvas,canvasMap,toX:X,toZ:Z,valid,boardRead:missionNoteProgress().board});
  greenery([[.65,3.9],[19.35,4.2],[.7,14],[19.2,14],[19.35,7.8],[.65,7.8],[5.3,.7],[14.7,.7],[7.03,16.22],[12.97,16.22]]);
 }else if(zone==='hall'){
  greenery([[2.6,1.05],[18.9,1.1],[18.9,16.0]]);
  station('coat-rack','Appendiabiti',1.45,15.30,null,'inspect',{message:'Tre giacche appese al guardaroba.'});station('umbrella-stand','Portaombrelli',2.93,15.66,null,'inspect',{message:'Un ombrello ripiegato, pronto per essere usato.'});
  for(let i=0;i<5;i++){let z=4.95+i*1.80;for(const side of [-1,1]){let x=15+side*2.15;station('conf-seat-'+i+'-'+side,'Sedia convegni',x+side*.72,z,null,'seat',{sx:X(x),sz:Z(z),heading:-side*Math.PI/2})}}
  roomGroup.userData.meetingClock=0;roomGroup.userData.meetingScreen=buildMeetingDisplay();for(const id of ['fra','mirko','andre'])addStageNpc(id);
 }
 else{
  if(zone==='room4'){
   const {sofas,table,dining,coffee:counter,microwave,guest3}=RELAX_LAYOUT;
   for(const slot of relaxSlots(sofas))station('finale-seat-'+slot.role,'Divano relax',slot.approachX,slot.approachZ,null,'seat',{sx:X(slot.x),sz:Z(slot.z),heading:slot.heading});
   for(const seat of diningSeats(dining)){
    station('mensa-seat-'+seat.row+'-'+seat.col,'Sedia mensa',seat.approachX,seat.approachZ,[seat.x,.65,seat.z],'seat',{sx:X(seat.x),sz:Z(seat.z),heading:seat.heading,afterSalary:seat.roby});
   }
   station('relax-coffee','Macchinetta del caffè',counter.machineX,counter.z+.95,[counter.machineX,1.42,counter.z+.21],'coffee');
   station('relax-table','Tavolino relax',table.x,table.z+.90,[table.x,.49,table.z],'inspect',{message:'Riviste e caffè per la pausa.'});
   station('relax-microwave','Microonde',microwave.x,microwave.z+.95,[microwave.x,1.225,microwave.z+.30],'inspect',{message:'È ora di scaldare il pranzo!'});
   // Mike eats secretly by the back corner rather than among the sofas.
   addStageNpc('mike');const roby=addStageNpc('roby');buildRobyLaptop(roby);buildRobyBar();
  }else if(zone==='carla'||zone==='boss'){
   const carla=zone==='carla',name=carla?'Carla':'Pau',q=station(carla?'carla-delivery':'bossdesk',carla?'Metti l’oggetto sul pulsante':'Scrivania di Pau',carla?SALARY_BUTTON_POSITION.x-1.10:10,carla?SALARY_BUTTON_POSITION.z:8.20,carla?[SALARY_BUTTON_POSITION.x,1.48,SALARY_BUTTON_POSITION.z]:[10,1.02,7.63],carla?'delivery':'gesture',{gesture:'search',message:'La scrivania di Pau. Meglio non fare domande.'});
   const mount=new T.Group();mount.position.set(X(10.03),1.14*.88,Z(7+.70*.94));roomGroup.add(mount);box(.74,.13,.08,0x8e9b9b,0,-.05,0,mount);plaque(mount,name,0,0,.05,.70,.18,1,carla?null:q);
   roomGroup.userData.managerNpc=addManager(carla?'carla':'pau',10,5.78);
   station(zone+'-sofa1','Divano',8.05,10.25,null,'seat',{sx:X(6.43),sz:Z(10.25),heading:0});
   station(zone+'-files','Archivio',6.32,5.0,null,'inspect',{message:'Documenti e cartelline.'});
   station(zone+'-sideboard','Mobile porta documenti',13.6,8.85,null,'inspect',{message:carla?'Registri, raccoglitori e appunti per il lavoro di Carla.':'Agenda, raccoglitori e appunti di Pau.'});
  }else if(zone==='room3'){
   station('bath-mirror','Specchio',10,6.5,null,'inspect',{message:'Uno specchio illuminato sopra il lavabo.'});
   buildBathLid();addStageNpc('marta');
  }
 }

 addOfficeInteractions();
 addMissionProps();
 bindInteractionObjects();
 $('zone').textContent=OFFICE_ZONES[zone];
}

// One physical object can offer a funny in-place gesture or be collected by its owner.
function objectTarget(id,name,hx,hy,hz,ax,az,gesture,message,radius=.32){
 const q=station(id,name,ax,az,[hx,hy,hz],'gesture',{gesture,message});
 q.hit.radius=radius;return q;
}
function addOfficeInteractions(){
 const obj=objectTarget;
 if(zone==='dive'){
  makePersonalDesks(T,R,X,Z,roomGroup,station);
  obj('dive-table-mug','Tazza sul tavolino',DIVE_RELAX_TABLE.x+DIVE_RELAX_TABLE.mug.dx,.54,DIVE_RELAX_TABLE.z+DIVE_RELAX_TABLE.mug.dz,DIVE_RELAX_TABLE.x+.28,DIVE_RELAX_TABLE.z+.70,'coffee','Una pausa meritata.',.25);
  obj('dive-table-book','Riviste',DIVE_RELAX_TABLE.x+DIVE_RELAX_TABLE.book.dx,.46,DIVE_RELAX_TABLE.z+DIVE_RELAX_TABLE.book.dz,DIVE_RELAX_TABLE.x-1.04,DIVE_RELAX_TABLE.z,'read','Legge con aria molto professionale.',.30);
  for(const q of targets){if(q.id.startsWith('shelf-')){q.type='gesture';q.gesture='search';}}
 }else if(zone==='hall'){
  obj('hall-coat','Giacca',1.45,1.9,16.02,1.45,15.26,'jacket','Sfilata aziendale.',.65);
  obj('hall-umbrella','Ombrello',2.815,.85,16.255,2.85,15.61,'umbrella','L’ombrello diventa un microfono.',.48);
 }else if(zone==='room4'){
  const {table,coffee:counter}=RELAX_LAYOUT;
  obj('relax-book','Riviste',table.x-.16,.56,table.z-.06,table.x-1.48,table.z,'read','Legge un articolo impegnatissimo.',.38);
  obj('relax-mug','Tazza',table.x+.35,.59,table.z+.08,table.x+.35,table.z+.91,'coffee','Ancora un caffè.',.22);
  obj('relax-archive','Mobiletto',counter.x,0.62,counter.z+.4,counter.x,counter.z+.93,'search','Cerca snack nascosti.',.55);
  obj('relax-plant','Pianta',15.85,.7,13.05,15.10,13.05,'hug','Un abbraccio vegetale.',.55);
 }else if(zone==='room3'){
  obj('bath-sink','Lavabo',9.18,1.18,5.62,9.2,6.85,'wash','Lava le mani con grande entusiasmo.',.40);
  obj('bath-mirror-action','Specchio',10.82,2.1,4.90,10.7,6.79,'groom','Prova una posa da copertina.',.68);
  station('bath-toilet','Water',12.15,8.74,[12.82,.7,8.74],'seat',{sx:X(12.60),sz:Z(8.74),heading:-Math.PI/2});
  obj('bath-bin','Cestino',7.04,.35,7.30,7.65,7.38,'paper','Tentativo di canestro.',.40);
 }else if(zone==='carla'||zone==='boss'){
  obj(zone+'-printer','Stampante',13.13,1.28,4.42,13.13,5.25,'printer','Una pacchetta alla stampante. Ha deciso di scioperare.',.50);
  obj(zone+'-phone',zone==='boss'?'Telefono':'Calcolatrice',9.30,.98,7.39,9.25,8.25,zone==='boss'?'phone':'calculator','Una pratica urgentissima.',.26);
  obj(zone+'-notes','Agenda',11.13,1.10,6.85,12.1,7.75,'read','Controlla gli appunti.',.30);
  obj(zone+'-waste','Cestino',12.14,.39,7.39,12.70,7.95,'paper','Canestro!',.32);
  obj(zone+'-coffee','Tazza',6.80,.55,11.54,7.45,12.15,'coffee','Caffè anche qui.',.25);
 }
}
function bindInteractionObjects(){
 const props=roomGroup.userData.objectProps||new Map();
 const aliases={table:'dive-table-book','relax-table':'relax-book','coat-rack':'hall-coat','umbrella-stand':'hall-umbrella','bath-mirror':'bath-mirror-action'};
 for(const q of targets){
  if(q.type==='inspect'&&/Archivio|Mobile porta documenti/.test(q.name)){q.type='gesture';q.gesture='search';q.message='Sfoglia i documenti alla ricerca di qualcosa di utile.';}const alias=targets.find(t=>t.id===aliases[q.id]);
  if(alias){q.interactionAlias=true;q.type=alias.type;q.gesture=alias.gesture;q.message=alias.message;q.hit={...alias.hit};q.alias=alias.id;q.x=alias.x;q.z=alias.z;}
  const prop=props.get(q.alias||q.id);
  if(prop){q.prop=prop;if(q.type==='gesture'&&q.id!=='hall-coat'&&q.id!=='hall-umbrella')q.hit={...q.hit,x:prop.position.x,y:prop.position.y,z:prop.position.z};}
  if(q.personal){
   const [dx,dz]=roles[q.personal.owner].desk,desk={x:X(dx),z:Z(dz)};
   const hit=q.prop?.position??q.hit,stance=deskStance(desk,hit,(x,z)=>valid(x,z,true),(x,z)=>!targets.some(t=>t.type==='seat'&&Math.hypot(x-t.sx,z-t.sz)<.44));
   if(stance){q.x=stance.x;q.z=stance.z;q.frontStance=stance;}q.precise=true;q.desk=desk;
   continue;
  }
  if(q.type==='gesture'||q.type==='coffee'){
   if(!q.hit){q.hit={x:q.x,y:1.15,z:q.z-.55,radius:.33};}
   // Find a genuinely walkable approach, favoring the original aisle.
   const hit=q.prop?.position??q.hit,dx=q.x-hit.x,dz=q.z-hit.z,yaw=Math.atan2(dx,dz);let best=null;
   for(const radius of [.52,.62,.72,.84,.96,1.10,1.24])for(const offset of [0,.28,-.28,.55,-.55,.88,-.88,1.3,-1.3,1.8,-1.8,Math.PI]){
    const x=hit.x+Math.sin(yaw+offset)*radius,z=hit.z+Math.cos(yaw+offset)*radius;
    if(!valid(x,z,true)||targets.some(t=>t.type==='seat'&&Math.hypot(x-t.sx,z-t.sz)<.44))continue;
    const score=radius+.24*Math.abs(offset)+.28*Math.hypot(x-q.x,z-q.z);if(!best||score<best.score)best={x,z,score};
   }
   if(best){q.x=best.x;q.z=best.z;q.precise=true;}
  }
 }
}
// A compact, temporary kiosk in the existing room; the full redesign is intentionally deferred.
function makeDrinkTray(parent){
 const tray=new T.Group(); tray.name='Vassoio bevande';parent.add(tray);
 box(.55,.025,.35,0x765741,0,0,0,tray);
 const handleGeo=new T.TorusGeometry(.025,.006,6,12),handleMat=new T.MeshStandardMaterial({color:0xf0dfc8,roughness:.65});
 for(let i=0;i<7;i++){const x=(i%4-1.5)*.117,z=(Math.floor(i/4)-.5)*.142;
  cyl(.047,.105,i%2?0xf9e9cd:0xf3dbba,x,.067,z,tray);cyl(.040,.004,i%2?0x70412a:0x9a6b3d,x,.121,z,tray);const h=new T.Mesh(handleGeo,handleMat);h.rotation.y=Math.PI/2;h.position.set(x,.070,z+.049);tray.add(h);
 }
 return tray;
}
function buildRobyLaptop(npc){
 const p=ROBY_STAGE.laptop,g=new T.Group();g.name='Portatile di Roby';g.position.set(X(p.x),p.y,Z(p.z));roomGroup.add(g);
 box(.52,.035,.34,0x353c44,0,.022,0,g);
 const keyboard=textureCanvas(512,320),kc=keyboard.getContext('2d');kc.fillStyle='#414952';kc.fillRect(0,0,512,320);kc.fillStyle='#151a20';
 for(let row=0;row<5;row++)for(let col=0;col<13;col++)kc.fillRect(25+col*36,18+row*34,29,25);
 kc.fillStyle='#7b838c';kc.fillRect(183,225,146,69);
 const pad=new T.Mesh(new T.PlaneGeometry(.498,.323),new T.MeshBasicMaterial({map:canvasMap(keyboard),toneMapped:false}));pad.rotation.x=-Math.PI/2;pad.position.y=.041;g.add(pad);
 const hinge=new T.Group();hinge.position.set(0,.035,.155);hinge.rotation.x=.18;g.add(hinge);box(.52,.325,.025,0x303841,0,.162,0,hinge);
 const screen=textureCanvas(512,310),sc=screen.getContext('2d');sc.fillStyle='#e7eef1';sc.fillRect(0,0,512,310);sc.fillStyle='#29465e';sc.fillRect(0,0,512,55);sc.font='bold 23px sans-serif';sc.fillStyle='#fff';sc.fillText('Annunci di lavoro',22,35);
 for(let i=0;i<4;i++){sc.fillStyle='#fff';sc.fillRect(18,70+56*i,476,47);sc.fillStyle='#536c7d';sc.fillRect(31,81+56*i,220-i*19,8);sc.fillStyle='#bac9d0';sc.fillRect(31,98+56*i,340-i*23,6);}
 const display=new T.Mesh(new T.PlaneGeometry(.476,.28),new T.MeshBasicMaterial({map:canvasMap(screen),toneMapped:false}));display.rotation.y=Math.PI;display.position.set(0,.164,-.015);hinge.add(display);
 roomGroup.userData.roby={actor:npc,laptop:g,active:null,obstacle:{x:X(ROBY_STAGE.bar.x),z:Z(ROBY_STAGE.bar.z),w:.64,d:.52}};
}
function buildRobyBar(){
 const g=new T.Group();g.name='Bar di Roby';g.position.set(X(BAR.x),0,Z(BAR.z));roomGroup.add(g);
 // A modest, colourful mobile coffee kiosk with a striped fabric awning.
 const teal=0x508c89,rose=0xb64d7d,cream=0xffecd4,wood=0xb48160;
 box(BAR.w,.95,.68,teal,0,.49,0,g);
 box(BAR.w+.12,.105,.78,wood,0,1.025,0,g);
 box(BAR.w-.10,.70,.043,0xf5c4d6,0,.52,.350,g);
 for(let i=0;i<12;i++)box(.025,.68,.032,0xf9e2e8,-.88+i*.16,.52,.376,g);
 box(BAR.w-.08,.048,.045,rose,0,.92,.391,g);
 box(BAR.w-.08,.048,.045,rose,0,.14,.391,g);
 plaque(g,'BAR DI ROBY',0,.54,.403,1.43,.30,1,null,'paper');
 for(const side of [-1,1]){
  const wheel=cyl(.12,.06,0x4b4d51,side*.80,.13,-.31,g);wheel.rotation.z=Math.PI/2;
  for(const z of [-.27,.28])box(.065,1.32,.065,0xeccba9,side*.94,1.73,z,g);
 }
 const awning=new T.Group();awning.position.set(0,2.43,.02);awning.rotation.x=.12;g.add(awning);
 box(BAR.w+.20,.065,1.22,cream,0,0,0,awning);
 const stripeW=(BAR.w+.22)/10;
 for(let i=0;i<10;i++){
  const color=i%2?cream:rose,xx=(i-4.5)*stripeW;
  box(stripeW+.004,.026,1.24,color,xx,.044,0,awning);
  box(stripeW+.004,.18,.035,color,xx,-.10,.623,awning);
 }
 box(BAR.w+.16,.055,.05,teal,0,-.196,.642,awning);
 // Counter equipment and the drinks tray retain their true interaction anchors.
 box(.67,.055,.24,0x604536,-.66,1.13,-.20,g);
 plaque(g,'CAFFÈ · CIOCCOLATA',-.66,1.34,-.16,.65,.26,1,null,'paper');
 box(.55,.45,.35,0x3e4547,.51,1.31,-.07,g);box(.45,.065,.30,0x777e7b,.51,1.09,.04,g);box(.33,.23,.13,0xaab8b6,.51,1.27,.13,g);
 for(let i=0;i<3;i++){cyl(.065,.13,cream,-.55+i*.145,1.145,-.12,g);}
 const tray=makeDrinkTray(g);tray.position.set(-.19,1.10,.10);
 const hit=station('roby-bar','Bar di Roby',BAR.frontX,BAR.frontZ,[BAR.x,1.14,BAR.z],'inspect',{message:'Oggi offre Sofia! Accomodatevi in sala relax.',afterSalary:true});
 hit.precise=false;g.userData.target=hit;roomGroup.userData.robyBar={group:g,tray,obstacle:{x:X(BAR.x),z:Z(BAR.z),w:BAR.w+.12,d:BAR.d}};
 syncRobyBar({group:roomGroup,obs});
}
function syncRobyBar(state){
 const bar=state?.group?.userData?.robyBar;if(!bar)return;bar.group.visible=!!second;if(!second){bar.tray.visible=true;const tray=state.group.userData.finalTray;if(tray){tray.removeFromParent();delete state.group.userData.finalTray;}}
 const i=state.obs.indexOf(bar.obstacle);if(second&&i<0)state.obs.push(bar.obstacle);else if(!second&&i>=0)state.obs.splice(i,1);
 const r=state.group.userData.roby;if(!r)return;const active=!!second;r.laptop.visible=!active;
 if(r.active!==active){r.active=active;const pose=robyStage(active),npc=r.actor,st=npc.userData.stage;
  npc.position.set(X(pose.x),pose.seated?-.22:0,Z(pose.z));npc.rotation.y=pose.yaw;npc.userData.ambient.seated=pose.seated;npc.userData.ambient.heading=pose.yaw;npc.userData.ambient.home.copy(npc.position);
  st.pose=pose;st.hold=0;st.clock=0;npc.userData.socialUntil=0;npc.userData.socialSource=null;clearInteraction(npc);st.reachPose={};st.headPose=[0,0,0];npc.userData.cachedSeat=null;npc.userData.cachedSeatZone=null;shadowDirty=true;
 }
 const at=state.obs.indexOf(r.obstacle);if(active&&at<0)state.obs.push(r.obstacle);else if(!active&&at>=0)state.obs.splice(at,1);
}
// The collected object and its delivered representation share the same model.
function makeMissionBox(o,parent,scale=1){
 const g=new T.Group();g.scale.setScalar(scale);parent.add(g);
 if(o.kind){g.add(makeMissionModel(T,o.kind));return g;}
 box(.31,.22,.25,o.color,0,.11,0,g);box(.33,.045,.27,0xdedbc8,0,.228,0,g);
 box(.035,.035,.15,0x45484b,0,.263,0,g);const tag=box(.08,.075,.011,0xf5ebd8,.06,.11,.132,g);tag.castShadow=false;
 return g;
}
function placeRabbit(q,p,group){
 const active=p.zone===q.rabbitZone&&!picked.michela&&!done.michela;
 q.rabbitActive=active;
 if(q.visual.visible!==active){q.visual.visible=active;shadowDirty=true;}
 if(!active)return;
 const x=X(p.x),z=Z(p.z),y=groundAt(x,z,group)+p.hop*(q.item.worldScale??1);
 q.x=x;q.z=z;q.hit.x=x;q.hit.z=z;q.hit.y=y+.24*(q.item.worldScale??1);
 q.visual.position.set(x,y,z);q.visual.rotation.y=p.heading;
 animateWhiteRabbit(q.visual.children[0],p);
 shadowDirty=true;
}
function updateRabbit(){
 const p=currentRabbit();
 for(const state of roomCache.values()){
  const q=state.group.userData.rabbitTarget;
  if(q)placeRabbit(q,p,state.group);
 }
}
function addMissionProps(){
 const rabbit=OBJECT_BY_ROLE.michela;
 if(rabbit?.roaming){
  const q=station(rabbit.id,rabbit.name,10,8.55,[10,.24,8.55],'collect',{item:rabbit,roaming:true,rabbitZone:zone});q.hit.radius=rabbit.radius;
  const g=makeMissionBox(rabbit,roomGroup,rabbit.worldScale??1);q.visual=g;g.userData.target=q;g.visible=false;roomGroup.userData.rabbitTarget=q;
  placeRabbit(q,currentRabbit(),roomGroup);
 }
 for(const o of MISSION_OBJECTS.filter(q=>q.zone===zone&&!q.roaming)){
  const q=station(o.id,o.name,o.ax,o.az,[o.x,o.y,o.z],'collect',{item:o});q.hit.radius=o.radius??.38;
  const g=makeMissionBox(o,roomGroup);g.position.set(X(o.x),o.baseY??o.y-.11,Z(o.z));g.rotation.y=o.yaw??.12;
  if(o.kind==='woodleg'){const display=makeGarpezCase(T);display.position.set(X(o.x),o.baseY,Z(o.z));display.rotation.y=o.yaw;roomGroup.add(display);q.display=display;}
  q.visual=g;g.visible=!picked[o.role]&&!done[o.role];
 }
 if(zone==='carla'){
  const x=SALARY_BUTTON_POSITION.x,z=SALARY_BUTTON_POSITION.z;
  const g=new T.Group();g.position.set(X(x),0,Z(z));roomGroup.add(g);
  box(1.03,.12,.98,0x44484a,0,.06,0,g);
  box(.88,.90,.83,0x57494c,0,.55,0,g);
  box(.97,.08,.92,0xb7a388,0,1.04,0,g);
  box(.77,.035,.68,0x252a2d,0,1.105,0,g);
  cyl(.36,.09,0x34383b,0,1.16,0,g);
  const cap=ball(0,1.26,0,1,0xe7192e,g,[.29,.135,.29]);
  cap.material=new T.MeshStandardMaterial({color:0xe60e25,roughness:.27,metalness:.1,emissive:0xa90d17,emissiveIntensity:.32});
  roomGroup.userData.salaryCap=cap;
  const lid=new T.Group();lid.position.set(0,1.17,-.41);g.add(lid);
  const glassMat=new T.MeshPhysicalMaterial({color:0xc9eef8,transparent:true,opacity:.18,roughness:.12,metalness:.08,depthWrite:false,side:T.DoubleSide});
  const pane=(w,h,d,x,y,z)=>{const m=new T.Mesh(geo(w,h,d),glassMat);m.position.set(x,y,z);lid.add(m);};
  pane(.84,.018,.82,0,.48,.41);pane(.018,.48,.82,-.42,.24,.41);pane(.018,.48,.82,.42,.24,.41);
  pane(.84,.48,.018,0,.24,.82);pane(.84,.48,.018,0,.24,0);
  for(const xx of [-.42,.42]){box(.026,.49,.026,0x8e9da0,xx,.24,.82,lid);box(.026,.49,.026,0x8e9da0,xx,.24,0,lid);box(.026,.026,.84,0x8e9da0,xx,.48,.41,lid);}
  for(const zz of [0,.82])box(.86,.026,.026,0x8e9da0,0,.48,zz,lid);
  box(.22,.04,.06,0xb4a58c,0,.38,.86,lid);
  const button=station('carla','Pulsantone di Carla',x,z+.91,[x,1.29,z],'salary');
  button.hit.radius=.66;button.precise=true;button.prop=g;g.userData.target=button;roomGroup.userData.salaryLid=lid;roomGroup.userData.salaryStand=g;roomGroup.userData.salaryTarget=button;
  plaque(g,'BONIFICI',0,.78,.443,.72,.19,1,button,'paper');
  obs.push({x:X(x),z:Z(z),w:1.04,d:1.0});
  // The actual correct switch is a comically tiny, hidden tabletop prop.
  const small=new T.Group();small.position.set(X(10.24),.9487,Z(6.43));roomGroup.add(small);
  box(.095,.035,.085,0x33363c,0,0,0,small);cyl(.020,.025,0xe82e3d,0,.026,0,small);
  small.visible=false;roomGroup.userData.salarySmall=small;
  // Show the actual delivered boxes directly on the red button. Counteract
  // the cap's geometry scale so the pile is a rigid child and lowers with it.
  const pile=new T.Group();pile.name='Oggetti consegnati sul pulsante';cap.add(pile);
  pile.scale.set(1/cap.scale.x,1/cap.scale.y,1/cap.scale.z);
  const slots=[[-.17,-.078],[0,-.078],[.17,-.078],[-.17,.078],[0,.078],[.17,.078],[0,0]];
  roomGroup.userData.weights=MISSION_OBJECTS.map((o,i)=>{
   const m=makeMissionBox(o,pile,o.pileScale??.50),[x,z]=slots[i];m.position.set(x,.104+(i===6?.145:0),z);
   m.visible=!!done[o.role];return {role:o.role,m};
  });
  // Reflow only the delivered objects into occupied slots, regardless of
  // the order in which the Dive arrive; the top box never floats in mid-air.
  layoutSalaryWeights(roomGroup);

 }
}
function isActiveTarget(q){
 if(q.type==='mission-clue'&&!missionNoteProgress().board)return false;
 if(q.afterSalary&&!second||q.beforeSalary&&second)return false;
 if(q.type==='seat'&&ambientPeople.some(n=>n.userData.stage&&n.userData.ambient.seated&&n.position.distanceToSquared(new T.Vector3(q.sx,n.position.y,q.sz))<.32))return false;
 if(q.type==='collect')return (!q.roaming||q.rabbitActive)&&!picked[q.item.role]&&!done[q.item.role];
 if(q.type==='second')return pressed&&!second;
 if(q.type==='salary')return !pressed;
 if(q.type==='delivery')return !pressed&&MISSION_OBJECTS.some(o=>picked[o.role]&&!done[o.role]&&(mode==='solo'||o.role===role));
 return true;
}
function layoutSalaryWeights(group,preview=false){
 const boxes=group?.userData.weights;if(!boxes)return;
 let index=0;
 const slots=[[-.17,-.078],[0,-.078],[.17,-.078],[-.17,.078],[0,.078],[.17,.078],[0,0]];
 const delivered=boxes.filter(({role})=>preview||done[role]);
 // Center a small number of boxes; then fill a compact 3-by-2 base.
 const partial={1:[[0,0]],2:[[-.085,0],[.085,0]],3:[[-.17,0],[0,0],[.17,0]],4:[[-.085,-.078],[.085,-.078],[-.085,.078],[.085,.078]],5:[[-.17,-.078],[0,-.078],[.17,-.078],[-.085,.078],[.085,.078]]};
 const layout=partial[delivered.length]||slots;
 for(const {role:rid,m} of boxes){
  const show=preview||!!done[rid];
  if(show){const [x,z]=layout[index];const y=.104+(index===6?.145:0);if(m.position.x!==x||m.position.y!==y||m.position.z!==z)shadowDirty=true;m.position.set(x,y,z);index++;}
  if(m.visible!==show){m.visible=show;shadowDirty=true;}
 }
}
function updateMissionVisuals(){
 if(cinematic?.preview)return;
 if(!pressed&&pauDamage)resetPauDamage();
 if(second&&!cinematic&&roomCache.has('carla')&&!salaryCelebration)settleSalaryCelebration(roomCache.get('carla'));
 if(pressed&&sceneSeen&&!cinematic&&roomCache.has('boss')&&!pauDamage)animatePauDamage(makePauDamage(roomCache.get('boss')),PAU_BLAST.settled);
 const showPostIts=missionNoteProgress().board;
 for(const state of roomCache.values()){
  for(const q of state.targets)if(q.type==='mission-clue'&&q.prop&&q.prop.visible!==showPostIts){q.prop.visible=showPostIts;shadowDirty=true;}
  for(const q of state.targets)if(q.visual&&!q.roaming){
   const visible=q.type==='second'?pressed&&sceneSeen&&!cinematic:!picked[q.item.role]&&!done[q.item.role];
   if(q.visual.visible!==visible){q.visual.visible=visible;shadowDirty=true;}
  }
  const plantObstacle=state.group.userData.missionPlantObstacle;
  if(plantObstacle){const active=!picked.sofia&&!done.sofia,i=state.obs.indexOf(plantObstacle);if(active&&i<0)state.obs.push(plantObstacle);else if(!active&&i>=0)state.obs.splice(i,1);}
  syncRobyBar(state);
  layoutSalaryWeights(state.group);
 }
 updateRabbit();
}

const looks={guest1:{hair:0x49332b,skin:0xe6b28f,shirt:0xc68991,pants:0x4d565a,bob:true},guest2:{hair:0xc49b67,skin:0xf0c6a9,shirt:0x86a297,pants:0x3e4c59,long:true},guest3:{hair:0x292326,skin:0xb98466,shirt:0xb8a5c5,pants:0x43434d,curly:true},guest4:{hair:0x855a3f,skin:0xe2af8c,shirt:0xb5b8d1,pants:0x65727c,bangs:true,bob:true},guest5:{hair:0x362b26,skin:0xd19c7e,shirt:0xe1b999,pants:0x47535d,long:true},pau:{hair:0xe3c68a,skin:0xe9b99a,shirt:0xf4f3ef,pants:0x18191b,bob:true},carla:{hair:0x422c24,skin:0xe2ad8d,shirt:0x9a627c,pants:0x333139,bob:true},alice:{hair:0x493125,skin:0xeec2af,shirt:0x342c3c,pants:0x26262d,long:true,glasses:true},sofia:{hair:0x211a20,skin:0xdfa77f,shirt:0x9a6b45,pants:0x342b32,bangs:true},annalisa:{hair:0xa7432d,skin:0xedbc9c,shirt:0xa12e49,pants:0x6782a8,curly:true,glasses:true},michela:{hair:0xe3b976,skin:0xf3c7a6,shirt:0xb977b8,pants:0x7a8255,long:true,skirt:true},elisabetta:{hair:0x4b2a23,skin:0xddb48e,shirt:0x8c344a,pants:0x514c4c,long:true},federica:{hair:0xd8ba87,skin:0xedbf9f,shirt:0xcc92ad,pants:0x738cae,bob:true,glasses:true},lou:{hair:0x634032,skin:0xdcb18c,shirt:0x983c48,pants:0x535052,bob:true}};
// A real flat outsole gives the shoe a continuous contact patch instead of
// the single tangent point of the old oval shoe.
const shoeSoleGeo=new T.CylinderGeometry(1,1,.028,28);
function makeShoe(parent){
 const shoe=new T.Group();shoe.position.z=.06;parent.add(shoe);
 const sole=new T.Mesh(shoeSoleGeo,material(0xc9c7bf));sole.scale.set(.102,1,.174);sole.position.y=-.052;sole.castShadow=sole.receiveShadow=true;shoe.add(sole);
 const upper=ball(0,.009,0,.12,0xf4f2ee,shoe,[.84,.49,1.42]);upper.receiveShadow=true;
 return shoe;
}
// Seven individually styled, articulated avatars, based on the original character sheets.
// Keep the original joint positions and foot soles so movement, seating and camera stay unchanged.
const divaProfiles={
 alice:{hair:0x281a16,skin:0xeec2af,shirt:0x27232a,pants:0x252328,shoe:0x222127,style:'straight',length:.60,glasses:0x241d24,body:.91,headY:-.04,eyes:0x594033,hoops:true,tattoo:true},
 sofia:{hair:0x181519,skin:0xcf986f,shirt:0x9b6946,pants:0x333139,shoe:0x29272b,style:'waves',length:.59,bangs:true,pattern:'leopard',body:.94,headY:.015,eyes:0x4c3025,hoops:true,tattoo:true,cargo:true},
 annalisa:{hair:0x9b3b20,skin:0xeebb9b,shirt:0x78253b,pants:0x56749a,shoe:0xe4c6a9,style:'curls',length:.37,glasses:0x27456c,body:1.04,headY:-.085,eyes:0x72513c,hoops:true,cuffs:true},
 michela:{hair:0xd9ae68,skin:0xf0c5a5,shirt:0x9a57a7,pants:0x626237,shoe:0xf1e8e1,style:'waves',length:.57,body:.89,headY:.045,eyes:0x6a8a82,hoops:true,skirt:true,offshoulder:true},
 elisabetta:{hair:0x352021,skin:0xd6a184,shirt:0x78243b,pants:0x51535b,shoe:0xb78b68,style:'straight',length:.54,body:.91,headY:.045,eyes:0x56372b,hoodie:true},
 federica:{hair:0xd7b174,skin:0xeac0a6,shirt:0xd29ab8,pants:0x7492ad,shoe:0xe8c5b6,style:'waves',length:.38,glasses:0x2d2330,pattern:'floral',body:1.08,headY:.045,eyes:0x53624d,hoops:true},
 lou:{hair:0x4c2824,skin:0xe0aa8c,shirt:0x822a3e,pants:0x454954,shoe:0xe5b7b1,style:'waves',length:.41,body:.88,headY:-.04,eyes:0x66503a,hoops:true}
};
looks.cleaner1={hair:0xb28b50,skin:0xd29b78,shirt:0x377b85,pants:0x303c48,long:true};
looks.cleaner2={hair:0x59372c,skin:0xd29b78,shirt:0x397d83,pants:0x39464d,long:true};
Object.assign(looks,{roby:{hair:0x493a31,skin:0xe9b58e,shirt:0x1f314d,pants:0x536d8c},marta:{hair:0x43241c,skin:0xe9b58e,shirt:0xc52c69,pants:0x353039,long:true},mike:{hair:0x33231b,skin:0xd9a184,shirt:0x375c63,pants:0x394147},fra:{hair:0x6a543f,skin:0xeab392,shirt:0x323640,pants:0x484951},mirko:{hair:0x503322,skin:0xdeaf92,shirt:0x486786,pants:0x3c4651},andre:{hair:0x362e28,skin:0xd19a78,shirt:0x6a4b3b,pants:0x444444}});
for(const id of Object.keys(NPC_NAMES)){
 const k=looks[id];
 divaProfiles[id]={hair:id==='pau'?0xd9b46b:k.hair,skin:k.skin,shirt:k.shirt,pants:k.pants,shoe:0x343238,style:k.curly?'curls':k.long?'waves':'straight',length:k.long?.53:k.curly?.38:.31,body:.97,headY:0,eyes:0x68584a,bangs:k.bangs,hoops:id==='carla'};
}
Object.assign(divaProfiles.cleaner1,{cleaner:true,full:true,body:1.45,style:'waves',length:.60,shoe:0x333e45,eyes:0x766347,headY:0});
Object.assign(divaProfiles.cleaner2,{cleaner:true,body:.89,style:'straight',length:.58,shoe:0x333e45,eyes:0x59402f,headY:-.04,bangs:false});
Object.assign(divaProfiles.marta,{style:'waves',length:.55,hoops:true,makeup:true});divaProfiles.mike.glasses=0x302b2a;for(const id of ['mike','fra','mirko','andre','roby'])Object.assign(divaProfiles[id],{male:true,style:'short',length:.10,body:id==='mike'?1.47:id==='roby'?1.42:id==='fra'?.72:1.04,full:id==='mike'||id==='roby'});
const divaPatternCache=new Map();
function divaFabric(p){
 if(!p.pattern)return material(p.shirt);
 if(divaPatternCache.has(p.pattern))return divaPatternCache.get(p.pattern);
 const size=128,data=new Uint8Array(size*size*4),base=new T.Color(p.shirt).convertLinearToSRGB(),leopard=p.pattern==='leopard';
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,offset=(Math.floor(y/15)%2)*7,xx=((x+offset)%14)-7,yy=(y%15)-7;
  const r=Math.hypot(xx*.82,yy*1.1),ang=Math.atan2(yy,xx),spot=leopard?r<4.2+Math.sin(ang*3)*.65:r<2.1+2.25*Math.pow(Math.cos(ang*2.5),2);
  const c=spot?(leopard?(r<2?[.56,.31,.16]:[.16,.09,.07]):[.49,.12,.34]):[base.r,base.g,base.b];
  for(let k=0;k<3;k++)data[i+k]=Math.round(c[k]*255);data[i+3]=255;
 }
 const tex=new T.DataTexture(data,size,size,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 const m=new T.MeshStandardMaterial({map:tex,roughness:.88});divaPatternCache.set(p.pattern,m);return m;
}
// Mesh shapes are cached and batched per bone to keep the mobile draw count low.
const divaShapeCache=new Map();
const divaSpheres=[new T.SphereGeometry(1,10,8),new T.SphereGeometry(1,16,12),new T.SphereGeometry(1,24,16)];
function divaBall(x,y,z,rad,col,parent,sc=[1,1,1]){
 const g=divaSpheres[rad<.055?0:rad<.16?1:2],m=new T.Mesh(g,material(col));m.position.set(x,y,z);m.scale.set(...sc.map(v=>v*rad));m.castShadow=true;parent.add(m);return m;
}
function divaShape(points,depth,col,parent,x=0,y=0,z=0){
 const key=JSON.stringify(points);let shape=divaShapeCache.get(key);
 if(!shape){shape=new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),24);divaShapeCache.set(key,shape)}
 const mesh=new T.Mesh(shape,typeof col==='number'?material(col):col);mesh.position.set(x,y,z);mesh.scale.z=depth;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function divaLine(points,radius,color,parent){
 const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),mesh=new T.Mesh(new T.TubeGeometry(path,8,radius,6,false),material(color));mesh.castShadow=true;parent.add(mesh);return mesh;
}
function divaRing(x,y,z,r,thick,col,parent,sx=1,sy=1,angle=0){
 const key=r+':'+thick;let geo=divaShapeCache.get(key);if(!geo){geo=new T.TorusGeometry(r,thick,6,16);divaShapeCache.set(key,geo)}
 const m=new T.Mesh(geo,material(col));m.position.set(x,y,z);m.scale.set(sx,sy,1);m.rotation.z=angle;parent.add(m);return m;
}
function divaBatch(parent){
 const groups=new Map();for(const o of [...parent.children])if(o.isMesh&&!o.userData.footContact){const k=o.material.uuid;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)}
 for(const meshes of groups.values()){
  if(meshes.length<2)continue;
  const positions=[],normals=[],uvs=[],indices=[];let offset=0;
  for(const o of meshes){o.updateMatrix();const g=o.geometry.clone();g.applyMatrix4(o.matrix);
   const p=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv?.array;
   for(let i=0;i<p.length;i++)positions.push(p[i]);for(let i=0;i<n.length;i++)normals.push(n[i]);if(u)for(let i=0;i<u.length;i++)uvs.push(u[i]);else for(let i=0;i<p.length/3;i++)uvs.push(0,0);
   for(let i=0;i<(g.index?.count??g.attributes.position.count);i++)indices.push(offset+(g.index?g.index.getX(i):i));offset+=g.attributes.position.count;g.dispose();parent.remove(o);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,meshes[0].material);mesh.castShadow=meshes.some(o=>o.castShadow);mesh.receiveShadow=meshes.some(o=>o.receiveShadow);parent.add(mesh);
 }
}
function makeDivaActor(id){
 const p=divaProfiles[id],a=new T.Group();s.add(a);const skin=p.skin,shirt=divaFabric(p),pants=p.skirt?skin:p.pants,H=p.headY,face=new T.Group(),body=new T.Group(),brows=[];a.add(face,body);face.position.y=H;body.position.y=H*.65;body.scale.x=p.body;if(p.full){body.scale.z=1.28;face.scale.x=1.24;}
 // Soft, adult caricature proportions rather than the old spherical head.
 divaBall(0,1.56,0,.225,skin,face,[p.male?.85:.80,1.12,.82]);divaBall(0,1.43,.045,.145,skin,face,[p.male?1.06:.96,.68,.78]);
 divaShape([[0,1.27],[.077,1.27],[.083,1.39],[.071,1.45],[0,1.45]],.88,skin,body);
 for(const side of [-1,1]){
  divaBall(side*.177,1.555,-.003,.048,skin,face,[.54,1.14,.68]);
  divaBall(side*.175,1.552,.016,.027,0xb67c66,face,[.4,1,.55]);
  const x=side*.073;
  divaBall(x,1.605,.163,.047,0xf7e8df,face,[1,.51,.27]);divaBall(x,1.604,.177,.024,p.eyes,face,[.91,1,.35]);divaBall(x,1.603,.184,.012,0x231b1c,face,[.89,1,.4]);divaBall(x-.006,1.611,.188,.005,0xffffff,face);
  divaLine([[x-.046,1.608,.17],[x,1.624,.180],[x+.043,1.609,.167]],.006,0x392722,face);
  if(NPC_NAMES[id]){const brow=new T.Group();brow.position.set(x,1.65,.161);face.add(brow);divaLine([[-.043,0,0],[0,.011,.008],[.043,.002,-.003]],.008,p.hair,brow);brows.push({brow,side});}else divaLine([[x-.043,1.65,.161],[x,1.661,.169],[x+.043,1.652,.158]],.008,p.hair,face);
  if(p.hoops)divaRing(side*.187,1.50,.017,.025,.0045,0xc3a05d,face,.73,1.14,side*.17);
 }
 divaBall(0,1.563,.174,.031,skin,face,[.66,1.28,1.02]);divaBall(0,1.543,.194,.022,skin,face,[1,.63,.58]);
 divaLine([[-.041,1.493,.158],[0,1.487,.171],[.041,1.493,.158]],p.makeup?.012:.007,p.makeup?0xb72254:0x9d5350,face);if(p.male&&id!=='fra'){divaBall(0,1.445,.090,.120,p.hair,face,[.92,.52,.65]);}
 if(p.glasses){
  for(const side of [-1,1]){
   const x=side*.079;
   divaLine([[x-.057,1.636,.191],[x+.052,1.636,.191],[x+.055,1.576,.191],[x-.050,1.576,.191],[x-.057,1.636,.191]],.008,p.glasses,face);
   divaLine([[x+side*.052,1.619,.191],[side*.175,1.617,.10],[side*.18,1.61,.008]],.006,p.glasses,face);
  }divaLine([[-.022,1.614,.197],[0,1.62,.204],[.022,1.614,.197]],.007,p.glasses,face);
 }
 if(id==='alice')divaRing(-.025,1.543,.204,.011,.0027,0xbeb7b2,face,.8,1);
 // Individual hair silhouettes: separate crown, rear hair and shaped locks.
 const shade=new T.Color(p.hair).multiplyScalar(1.17).getHex();
 divaBall(0,1.674,-.042,.223,p.hair,face,[.94,.83,.96]);
 divaBall(0,1.59-p.length*.34,-.108,.22,p.hair,face,[.90,p.length*2.3,.77]);
 if(p.style==='short'){divaBall(0,1.70,-.012,.21,p.hair,face,[.88,.54,.88]);}
 else if(p.style==='curls'){
  for(let i=0;i<30;i++){const t=i*2.399963,cy=1.35+(i%6)*.075,x=Math.sin(t)*(.17+(i%3)*.018),z=-.06+Math.cos(t)*.12;divaBall(x,cy,z,.096,i%5===0?shade:p.hair,face,[1,1.03,.86])}
  for(let i=0;i<8;i++){const t=i/7*Math.PI;divaBall(Math.cos(t)*.184,1.714+Math.sin(t)*.073,.04,.095,i%3===0?shade:p.hair,face)}
 }else{
  for(const side of [-1,1]){
   for(let j=0;j<4;j++){
    const q=.145+j*.016,y=1.59-p.length*.39-j*.012,o=divaBall(side*q,y,-.040-j*.025,.103,j===0?shade:p.hair,face,[.49,p.length*3.1,.94]);
    o.rotation.z=side*(p.style==='waves'?.10+j*.032:.075);
   }
   if(p.style==='waves')for(let j=0;j<4;j++){const y=1.57-j*(p.length*.22),x=side*(.183+.019*Math.sin(j*1.8)),m=divaBall(x,y,-.025,.067,j%2?shade:p.hair,face,[.77,1.52,1.03]);m.rotation.z=side*(j%2?.34:-.26)}
  }
 }
 if(p.bangs){for(let i=-3;i<=3;i++){let k=divaBall(i*.045,1.704-.002*Math.abs(i),.135,.070,p.hair,face,[.78,1.06,.68]);k.rotation.z=-i*.045;}}
 else{const swept=divaBall(-.067,1.72,.111,.154,p.hair,face,[.98,.38,.77]);swept.rotation.z=-.42;const side=divaBall(.117,1.71,.077,.105,shade,face,[.67,.66,1.0]);side.rotation.z=.47;}
 if(id==='pau'){
  divaBall(.073,1.607,.192,.064,0x171719,face,[1.03,.82,.39]);
  divaLine([[.01,1.60,.184],[-.10,1.69,.13],[-.18,1.71,0],[-.12,1.70,-.16]],.010,0x171719,face);
  divaLine([[.13,1.625,.17],[.17,1.64,.06],[.16,1.68,-.10]],.011,0x171719,face);
 }
 // Tailored torso, waist and hips. Existing bones are unchanged.
 divaShape([[0,.87],[.145,.87],[.173,.94],[.15,1.05],[.18,1.19],[.194,1.24],[.174,1.30],[.13,1.35],[.078,1.36],[0,1.36]],.73,shirt,body);
 divaShape([[0,.75],[.170,.75],[.196,.80],[.19,.88],[.17,.94],[0,.94]],.78,p.skirt?p.pants:p.pants,body);
 if(p.skirt){
  const skirt=new T.Mesh(new T.CylinderGeometry(.166,.255,.30,36,1,true),material(p.pants));skirt.position.y=.79;skirt.scale.z=.82;skirt.castShadow=true;body.add(skirt);
  for(let i=0;i<14;i++){const t=i*Math.PI/7;divaLine([[Math.cos(t)*.17,.935,Math.sin(t)*.14],[Math.cos(t)*.20,.79,Math.sin(t)*.16],[Math.cos(t)*.253,.645,Math.sin(t)*.202]],.012,0x4b4d2e,body)}
 }
 if(p.cleaner){
  // Work tunic, washable apron, pale collar and practical apron pocket.
  divaShape([[0,.64],[.198,.64],[.207,.76],[.195,.94],[.166,1.01],[0,1.01]],.83,0xacc5c3,body);
  divaLine([[-.10,1.33,.092],[0,1.22,.147],[.10,1.33,.092]],.010,0xd4e3df,body);
  box(.115,.065,.016,0xe3e8df,.085,1.17,.145,body);
  box(.15,.115,.019,0x84a8a7,0,.83,.174,body);
  divaLine([[-.16,.975,.11],[0,.975,.165],[.16,.975,.11]],.014,0x668d8c,body);
 }
 if(p.hoodie){divaBall(0,1.243,-.13,.14,p.shirt,body,[1.15,.85,.58]);divaLine([[0,1.33,.092],[0,1.12,.147],[0,.93,.12]],.009,0xc1ac9c,body);for(const q of [-1,1])divaLine([[q*.045,1.32,.10],[q*.06,1.17,.15]],.006,0xe0c9bd,body)}
 if(id==='alice'){divaRing(0,1.31,.10,.060,.005,0x9b9693,body,1,.45);divaRing(0,1.23,.151,.018,.004,0xccc6bc,body);divaBall(0,1.114,.146,.069,0x466e9a,body,[1.04,.71,.12]);}
 if(id==='lou'||id==='annalisa'){divaLine([[-.064,1.31,.104],[0,1.27,.146],[.064,1.31,.104]],.005,0xd3ae74,body);divaRing(0,1.25,.148,.014,.004,0xd3ae74,body)}
 const limbs=[];
 for(const side of [-1,1]){
  const arm=new T.Group();arm.position.set(side*.214*p.body,1.286+H*.60,0);a.add(arm);
  const sleeve=divaShape([[0,-.17],[.063,-.17],[.070,-.095],[.074,-.012],[.064,.035],[.040,.055],[0,.065]],.93,shirt,arm);
  if(p.offshoulder)sleeve.position.y=-.065;
  divaBall(0,-.17,0,.061,skin,arm,[.90,.85,.88]);const elbow=new T.Group();elbow.position.y=-.19;arm.add(elbow);divaBall(0,-.065,0,.066,skin,elbow,[.80,1.35,.82]);const hand=new T.Group();hand.position.set(0,-.19,.012);elbow.add(hand);divaBall(0,0,0,.066,p.cleaner?0xe1bb65:skin,hand,[.74,1.03,.60]);divaBall(-side*.039,.02,.017,.026,p.cleaner?0xe1bb65:skin,hand,[.78,1.25,.8]);
  if(p.tattoo){for(let i=0;i<5;i++){const x=Math.sin(i*2.4)*.026;divaBall(x,-.20-i*.026,-.050,.019,0x53504d,arm,[1,.88,.17]);}divaRing(0,-.347,.004,.046,.006,0x29272b,arm,1,.85);}
  const leg=new T.Group();leg.position.set(side*.12*(p.full?1.30:1),.8,0);if(p.full)leg.scale.x=1.22;a.add(leg);
  divaShape([[0,-.36],[.076,-.36],[.084,-.24],[.107,-.08],[.110,.019],[.081,.056],[0,.056]],.90,pants,leg);
  const shin=new T.Group();shin.position.y=-.36;leg.add(shin);
  divaShape([[0,-.35],[.062,-.35],[.072,-.25],[.088,-.13],[.076,0],[0,0]],.95,pants,shin);divaBall(0,-.006,0,.078,pants,shin,[1,1,.97]);
  if(p.cargo){box(.045,.15,.13,0x45434a,side*.086,-.14,0,leg);box(.055,.032,.14,0x38363c,side*.09,-.065,0,leg);box(.033,.11,.11,0x45434a,side*.07,-.15,0,shin)}
  if(p.cuffs)divaShape([[.063,-.35],[.074,-.35],[.074,-.30],[.064,-.30]],.95,0x9cacc1,shin);
  const foot=new T.Group();foot.position.y=-.35;shin.add(foot);const shoe=makeShoe(foot);
  shoe.children[1].material=material(p.shoe);divaBall(0,.026,-.036,.068,p.skirt?skin:p.pants,shoe,[.88,.8,.82]);
  for(let k=0;k<3;k++)box(.10,.012,.013,p.shoe===0x29272b?0x4b484a:0xf0e9e1,0,.048,.025+k*.027,shoe);
  divaBatch(arm);divaBatch(elbow);divaBatch(hand);divaBatch(leg);divaBatch(shin);divaBatch(shoe);
  limbs.push({arm,elbow,hand,leg,shin,foot,shoe,side});
 }
 divaBatch(face);divaBatch(body);a.userData={limbs,phase:0,role:id,stride:0};
 {const head=new T.Group();a.add(head);head.position.y=1.53+H;face.position.y=-1.53;head.add(face);const mouth=NPC_NAMES[id]?divaBall(0,-.045,.168,.026,0x8e4845,head,[1.10,.14,.24]):null;a.userData.faceRig={head,brows,mouth};}
a.position.y=-.021;return a;
}

// Keep NPCs in cached, offstage rooms dormant. Admit rig jobs one at
// a time on mobile, two on PC; prioritize the local Diva and conversation.
function queueActorRig(actor,kind='crew'){
 if(!actor||actor.userData.aliceModel)return;
 rigActors.add(actor);if(!pendingRigs.has(actor)&&!rigJobs.has(actor))pendingRigs.set(actor,kind);
}
function liveRigActor(actor){
 if(!actor.parent||!actor.visible)return false;
 for(let p=actor.parent;p;p=p.parent){if(!p.visible)return false;if(p===s)return true;}
 return false;
}
function approvedActorReady(actor){return !rigActors.has(actor)||!!actor.userData.aliceModel;}
function renderApprovedWorld(){
 // Render no provisional character, detached accessory or provisional shadow.
 // Keep logical visibility intact for pathfinding, culling and the rig queue.
 const hidden=[];for(const actor of rigActors)if(actor.visible&&!approvedActorReady(actor)){actor.visible=false;hidden.push(actor);}
 try{r.render(s,c);}finally{for(const actor of hidden)actor.visible=true;}
}
function ensureActorRig(actor){
 if(actor.userData.aliceModel||!rigActors.has(actor))return Promise.resolve();
 if(rigJobs.has(actor))return rigJobs.get(actor);
 const kind=pendingRigs.get(actor)|| (actor.userData.manager?'manager':'crew');pendingRigs.delete(actor);loadingRigs++;
 const job=(kind==='manager'?import('./manager-avatar.js?v=231').then(m=>m.attachManager(T,actor)):import('./crew-avatar.js?v=231').then(m=>m.attachCrew(T,actor))).then(()=>{
  if(!actor.userData.aliceModel&&rigActors.has(actor))throw Error('Modello non disponibile');
  shadowDirty=true;lastDetailUpdate=-Infinity;
 }).catch(error=>{
  if(actor.parent&&rigActors.has(actor)){actor.userData.rigRetryAt=performance.now()+8000;pendingRigs.set(actor,kind);}
  throw error;
 }).finally(()=>{rigJobs.delete(actor);loadingRigs--;nextRigAt=performance.now()+120;});
 rigJobs.set(actor,job);return job;
}
function pumpActorRigs(now){
 if(lobbyPreview||document.hidden||graphicsLost||pendingDoor||now<nextRigAt||loadingRigs>=(mobileRender?1:2))return;
 let chosen=null,best=-Infinity;
 for(const [actor,kind] of pendingRigs){
  if(actor.userData.aliceModel||!actor.parent){pendingRigs.delete(actor);continue;}
  if(now<(actor.userData.rigRetryAt||0))continue;
  const cast=!!(cinematic&&(cinematic.lineup?.some(e=>e.actor===actor)||cinematic.manager===actor||cinematic.state?.group.userData.managerNpc===actor));
  if(actor!==a&&!cast&&!liveRigActor(actor))continue;
  const priority=(cast?500:0)+(actor===a?1000:actor===portraitView?.companion?700:actorInView(actor)?200:0)-Math.hypot(actor.position.x-a.position.x,actor.position.z-a.position.z);
  if(priority>best){best=priority;chosen=[actor,kind];}
 }
 if(!chosen)return;
 const [actor]=chosen;nextRigAt=now+120;
 ensureActorRig(actor).catch(e=>console.warn('Avatar '+actor.userData.role+': nuovo tentativo in attesa',e));
}
function makeActor(id){if(divaProfiles[id]){const actor=makeDivaActor(id);if(!NPC_NAMES[id]&&globalThis.location?.protocol?.startsWith('http')){queueActorRig(actor);}return actor;}let a=new T.Group();s.add(a);let {hair,skin,shirt,pants,long,bob,bangs,curly,glasses,skirt}=looks[id];ball(0,1.58,0,.24,skin,a,[.86,1.1,.85]);ball(0,1.65,-.08,.25,hair,a,[1,1.15,.85]);ball(0,1.78,0,.22,hair,a,[1,.55,1]);if(long||bob||curly)for(let q of [-1,1])ball(q*.19,long?1.43:1.55,-.075,.145,hair,a,[.55,long?2.45:1.65,1.2]);if(bangs)ball(0,1.73,.14,.18,hair,a,[1,.4,.5]);if(curly)for(let i=0;i<8;i++){let t=i*Math.PI/4;ball(Math.sin(t)*.23,1.65+Math.cos(t)*.16,-.04,.105,hair,a)}for(let x of [-.085,.085]){ball(x,1.61,.192,.025,0x352a26,a);if(glasses){let m=new T.Mesh(new T.TorusGeometry(.064,.009,8,22),material(id==='annalisa'?0x345f89:0x26262d));m.position.set(x,1.61,.203);a.add(m)}}if(glasses)box(.045,.018,.018,0x26262d,0,1.61,.21,a);ball(0,1.55,.205,.035,skin,a);ball(0,1.12,0,.28,shirt,a,[.85,1.25,.56]);ball(0,.84,0,.24,pants,a,[1,.7,.7]);if(skirt)ball(0,.77,0,.25,pants,a,[1.15,.8,.75]);const limbs=[];for(let side of [-1,1]){let arm=new T.Group();arm.position.set(side*.25,1.3,0);a.add(arm);ball(0,-.17,0,.095,shirt,arm,[.85,2.1,.85]);ball(0,-.38,0,.075,skin,arm,[.8,1.8,.8]);let leg=new T.Group();leg.position.set(side*.12,.8,0);a.add(leg);ball(0,-.175,0,.104,pants,leg,[.87,2.0,.90]);const shin=new T.Group();shin.position.y=-.36;leg.add(shin);ball(0,-.175,0,.086,pants,shin,[.88,2.28,.92]);const foot=new T.Group();foot.position.y=-.35;shin.add(foot);const shoe=makeShoe(foot);limbs.push({arm,leg,shin,foot,shoe,side})}a.userData={limbs,phase:0,role:id,stride:0};a.position.y=-.021;return a}
// Ambient colleagues are purely local scenery; they do not consume player slots.
function ambientPerson(id,x,z,heading,activity,seated=false,phase=0){
 const npc=makeActor(id);s.remove(npc);roomGroup.add(npc);npc.position.set(X(x),seated?-.24:0,Z(z));npc.rotation.y=heading;const style=looks[id];
 const {head,mouth}=npc.userData.faceRig;
 if(activity==='coffee'||activity==='coffeechat'){
  const hand=npc.userData.limbs.find(l=>l.side===1),cup=new T.Group();cup.position.set(-.018,-.22,.066);hand.hand.add(cup);cup.position.set(-.018,.015,.066);hand.cup=cup;
  const col=id==='guest1'?0xe9ddd1:0xc1d4ca;
  cyl(.072,.145,col,0,.065,0,cup);cyl(.060,.008,0x56372a,0,.141,0,cup);
  const handle=new T.Mesh(new T.TorusGeometry(.041,.011,9,20),material(col));handle.position.set(.079,.067,0);cup.add(handle);
 }
 npc.userData.ambient={id,activity,seated,phase,head,mouth,heading,home:npc.position.clone()};
 npc.userData.npc=id;
 if(activity==='wash'){
  const water=new T.Mesh(new T.CylinderGeometry(.014,.019,.205,8),new T.MeshStandardMaterial({color:0xc2e9f1,transparent:true,opacity:.61,roughness:.18,depthWrite:false}));water.position.set(X(x),1.325,Z(5.52));roomGroup.add(water);water.userData.doorMaterial=true;npc.userData.ambient.water=water;
 }
 ambientPeople.push(npc);
 if(!seated)obs.push({x:X(x),z:Z(z),w:.43,d:.43});
 updateAmbientPerson(npc,0);return npc;
}
// The toilet lid is a separate hinged mesh, not baked into the static bathroom.
function buildBathLid(){
 const pivot=new T.Group();pivot.position.set(X(13.055),.711,Z(8.74));roomGroup.add(pivot);
 ball(-.375,.021,0,1,0xf5f6f1,pivot,[.375,.034,.291]);
 roomGroup.userData.toiletLid=pivot;
}
function updateBathLid(dt){
 const pivot=roomGroup.userData.toiletLid;if(!pivot)return;
 const marta=ambientPeople.find(n=>n.userData.npc==='marta'),pose=marta?.userData.stage?.pose;
 const local=seated?.seat?.id==='bath-toilet'||(seatTransfer?.kind==='stand'&&Math.hypot(seatTransfer.fromX-X(12.6),seatTransfer.fromZ-Z(8.74))<.2);
 const peer=others.some(o=>o.zone==='room3'&&o.action==='sit'&&Math.hypot(o.x-12.6,o.y-8.74)<.28);
 const goal=-Math.PI*.49*Math.max(pose?.lid||0,local||peer?1:0);
 const old=pivot.rotation.z;
 // Marta's timeline opens the lid completely before the seated pose starts.
 pivot.rotation.z=local||peer?T.MathUtils.lerp(old,goal,1-Math.exp(-dt*12)):goal;
 if(Math.abs(old-pivot.rotation.z)>.0001)shadowDirty=true;
}
// The new named cast uses the same skinned models and world-space arm IK as the Dive avatars.
function addStageNpc(id){
 const d=STAGED_NPCS[id],npc=makeActor(id);s.remove(npc);roomGroup.add(npc);npc.position.set(X(d.x),d.seated?-.22:0,Z(d.z));npc.rotation.y=d.yaw;
 const {head,mouth}=npc.userData.faceRig;npc.userData.npc=id;npc.userData.stage={clock:0,hold:0,lastCue:null};npc.userData.ambient={id,activity:'stage',seated:!!d.seated,phase:0,head,mouth,heading:d.yaw,home:npc.position.clone()};
 if(id==='mike'){const pack=new T.Group(),chip=new T.Group();for(const g of [pack,chip]){g.userData.interactionProp=true;npc.add(g);}box(.16,.22,.07,0xd78e33,0,.06,0,pack);box(.163,.035,.075,0x9b443a,0,.165,0,pack);box(.16,.027,.073,0x9b443a,0,-.045,0,pack);ball(0,.067,.041,.046,0xffddb0,pack,[1.15,.85,.18]);box(.064,.037,.018,0xf5c071,0,.012,.035,chip);npc.userData.stage.pack=pack;npc.userData.stage.chip=chip;}
 ambientPeople.push(npc);if(id==='mike')obs.push({x:X(d.x),z:Z(d.z),w:.46,d:.45});
 if(globalThis.location?.protocol?.startsWith('http'))queueActorRig(npc);
 return npc;
}
function holdStage(actor,ms=8000){if(actor?.userData.stage)actor.userData.stage.hold=performance.now()+ms;}
function buildMeetingDisplay(){
 const canvas=textureCanvas(768,392),ctx=canvas.getContext('2d'),tex=canvasMap(canvas);const material=new T.MeshBasicMaterial({map:tex,color:0xffffff,toneMapped:false});const mesh=new T.Mesh(new T.PlaneGeometry(4.78,2.45),material);mesh.position.set(X(15),2.65,Z(.313));roomGroup.add(mesh);
 return {canvas,ctx,tex,last:-1};
}
function paintMeetingScreen(display,slide){if(!display||display.last===slide)return;display.last=slide;const {canvas,ctx,tex}=display,w=canvas.width,h=canvas.height;ctx.fillStyle=slide?'#edf4f2':'#17232b';ctx.fillRect(0,0,w,h);if(slide){ctx.fillStyle='#214d56';ctx.fillRect(0,0,w,85);ctx.fillStyle='#fff';ctx.font='bold 34px sans-serif';ctx.fillText(['','PROGETTO SEMPLIFICAZIONE','NUOVO FLUSSO','RISULTATI ATTESI'][slide],34,54);ctx.fillStyle='#4b777b';ctx.font='22px sans-serif';ctx.fillText(['','PIÙ PASSAGGI, PIÙ INNOVAZIONE','CONFERMA DELLA CONFERMA','COMPLESSITÀ IN CRESCITA'][slide],40,132);ctx.strokeStyle='#c2d0cd';ctx.lineWidth=2;for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(42,180+i*42);ctx.lineTo(w-42,180+i*42);ctx.stroke();}if(slide===1||slide===2){for(let i=0;i<7;i++){const hh=[70,95,82,124,111,138,154][(i+slide)%7];ctx.fillStyle=i%2?'#79aa9c':'#527c94';ctx.fillRect(58+i*95,340-hh,60,hh)}}else{for(let i=0;i<3;i++){ctx.fillStyle='#6f9d99';ctx.beginPath();ctx.arc(57,185+i*68,10,0,Math.PI*2);ctx.fill();ctx.fillStyle='#435d67';ctx.fillRect(88,179+i*68,490-i*75,12);}}}tex.needsUpdate=true;}
function stageHead(npc,yaw,pitch,roll=0){const d=npc.userData,model=d.aliceModel,st=d.stage,alpha=1-Math.exp(-st.step*7),v=st.headPose??=[0,0,0];v[0]=T.MathUtils.lerp(v[0],yaw,alpha);v[1]=T.MathUtils.lerp(v[1],pitch,alpha);v[2]=T.MathUtils.lerp(v[2],roll,alpha);if(model?.stageHead)model.stageHead(...v);else{const h=d.ambient.head;h.rotation.set(v[1],v[0],v[2]);}}
function stageReach(npc,side,offset,weight=1){const arms=interactionArms(npc),chain=arms.find(l=>l.side===side);if(!chain)return;const shoulder=npc.worldToLocal(chain.upper.getWorldPosition(new T.Vector3()));const st=npc.userData.stage,alpha=1-Math.exp(-st.step*8),scale=(npc.userData.aliceModel?.height??1.90)/1.90;
 const goalOffset=(st.reachPose??={})[side]??=[0,-.34,.08,0];for(let i=0;i<3;i++)goalOffset[i]=T.MathUtils.lerp(goalOffset[i],offset[i]*scale,alpha);goalOffset[3]=T.MathUtils.lerp(goalOffset[3],weight,alpha);
 const goal=[shoulder.x+goalOffset[0],shoulder.y+goalOffset[1],shoulder.z+goalOffset[2]];reachArm(T,npc,chain,goal,goalOffset[3]);}
const meetingRoles=new Set(['fra','mirko','andre']),MEETING_RANGE=1.65;
function nearMeeting(){
 return zone==='hall'&&a.position.x>.15&&ambientPeople.some(n=>meetingRoles.has(n.userData.npc)&&Math.hypot(n.position.x-a.position.x,n.position.z-a.position.z)<=MEETING_RANGE);
}
function stageDialogue(npc,cue){
 const st=npc.userData.stage;if(!cue||st.lastCue===cue.key||modal||cinematic||socialState||target?.type==='social')return;
 if(npc.userData.npc==='marta'){
  if(zone!=='room3')return;st.lastCue=cue.key;playMartaMutter(cue.voice,()=>zone==='room3'&&!modal&&!cinematic&&!socialState);return;
 }
 if(!nearMeeting()||speech&&speech.until>performance.now())return;
 const remaining=Math.max(0,cue.end-meetingStage(roomGroup.userData.meetingClock||0).t);if(remaining<2.6)return;
 st.lastCue=cue.key;speak(npc,actorName(npc),cue.line);
 if(speech){speech.ambientMeeting=true;speech.until=Math.min(speech.until,performance.now()+remaining*1000);}
}
function updateStageNpc(npc,dt){
 const d=npc.userData,k=d.ambient,st=d.stage,now=performance.now(),held=st.hold>now;if(!held)st.clock+=dt;const t=st.clock;
 let moving=false,kind='idle',pose=null,meeting=null;
 if(k.id==='marta')pose=martaStage(t);
 else if(k.id==='mike')pose=STAGED_NPCS.mike;
 else if(k.id==='roby')pose=robyStage(!!second);
 else{meeting=meetingStage(roomGroup.userData.meetingClock||0);pose=k.id==='fra'?meeting.fra:STAGED_NPCS[k.id];}
 if(!held||!st.pose)st.pose=pose;else pose=st.pose;
 moving=!!pose.moving&&!held;kind=pose.kind||k.id;k.seated=!!pose.seated;k.heading=pose.yaw;
 npc.position.x=X(pose.x);npc.position.z=Z(pose.z);npc.rotation.y+=wrapAngle(pose.yaw-npc.rotation.y)*Math.min(1,dt*11);k.home.copy(npc.position);
 st.poseTime=(st.poseTime||0)+dt;const didPose=animateActor(npc,moving,dt,k.seated?'sit':'');if(!didPose)return;st.step=Math.min(.12,st.poseTime);st.poseTime=0;
 if(moving){st.reachPose={};st.headPose=[0,0,0];return;}
 if(k.id==='marta'){
  if(kind==='mirror'){const wave=.5+.5*Math.sin(t*2.35);stageReach(npc,1,[-.10,.17+.16*wave,.22],.86);stageReach(npc,-1,[-.06,-.22,.19],.52);stageHead(npc,.035*Math.sin(t*1.2),.028*Math.sin(t*1.5),0);if(!held)stageDialogue(npc,pose.cue);}
  else if(k.seated){stageReach(npc,-1,[0,-.32,.22],.76);stageReach(npc,1,[0,-.32,.23],.78);stageHead(npc,.08*Math.sin(t*.7),.035+.025*Math.sin(t*1.2));}
 }else if(k.id==='mike'){
  const bite=.5+.5*Math.sin(t*3.1),peek=Math.sin(t*.9),fit=npc.userData.crewRigged?1:0;stageReach(npc,-1,[.045,-.27,.33],1);stageReach(npc,1,[-.08-.12*bite*fit,-.24+(.38-.04*fit)*bite,.32-.11*bite],1);stageHead(npc,.17*peek,.045+.045*bite,0);
  const arms=interactionArms(npc),place=(g,side)=>{const h=arms.find(l=>l.side===side)?.hand;if(h){g.position.copy(npc.worldToLocal(h.getWorldPosition(new T.Vector3())));g.position.z+=.055;}};place(st.pack,-1);place(st.chip,1);st.pack.visible=true;st.chip.visible=bite<.85;
 }else if(k.id==='roby'){
  if(k.seated){stageReach(npc,-1,[.035,-.33+.015*Math.sin(t*7),.39],.88);stageReach(npc,1,[-.035,-.33+.02*Math.sin(t*7+1),.39],.88);stageHead(npc,.04*Math.sin(t*1.1),.10+.025*Math.sin(t*1.7));}
  else{const serve=.5+.5*Math.sin(t*2);stageReach(npc,-1,[.07,-.29,.40],.88);stageReach(npc,1,[-.06,-.27+.055*serve,.40+.03*serve],.92);stageHead(npc,.11*Math.sin(t*.8),.04+.035*serve);}
 }else if(meeting){
  const cue=meeting.cue,isSpeaker=cue?.speaker===k.id,beat=meeting.t,gesture=.5+.5*Math.sin(beat*3.4),fra=meeting.fra;
  const listenerTarget=cue?.speaker&&cue.speaker!==k.id?(cue.speaker==='fra'?fra:STAGED_NPCS[cue.speaker]):k.id==='fra'?STAGED_NPCS[beat%8<4?'mirko':'andre']:fra;
  const look=wrapAngle(Math.atan2(listenerTarget.x-pose.x,listenerTarget.z-pose.z)-npc.rotation.y);
  if(k.id==='fra'){
   if(pose.pointing){stageReach(npc,1,[.04,.35,.40],1);stageReach(npc,-1,[0,-.25,.12],.8);}
   else if(isSpeaker){stageReach(npc,1,[.13,.05+.19*gesture,.34],.95);stageReach(npc,-1,[-.09,-.14+.15*Math.sin(beat*2.4),.27],.84);}
   else{stageReach(npc,-1,[-.10,-.18,.24],.55);stageReach(npc,1,[.10,-.13,.22],.48);}
   stageHead(npc,pose.pointing?0:T.MathUtils.clamp(look,-.78,.78),.035*Math.sin(beat*1.8));
  }else{
   stageHead(npc,T.MathUtils.clamp(look,-1.0,1.0),.030*Math.sin(beat*1.8+(k.id==='andre'?2:0)),0);
   stageReach(npc,-1,[0,-.27,.27],.84);
   stageReach(npc,1,isSpeaker?[.08,.02+.12*gesture,.29]:[.02,-.26+.035*Math.sin(beat*2.3),.28],.90);
  }
  if(isSpeaker&&!held)stageDialogue(npc,cue);
 }
}
function updateAmbientPerson(npc,dt){
 const k=npc.userData.ambient;if(npc.userData.socialUntil>performance.now())return;if(npc.userData.stage){updateStageNpc(npc,dt);return;}k.phase+=dt;if(npc.userData.managerModel){npc.rotation.y=k.heading;animateActor(npc,false,dt,'');return;}const t=k.phase,gesture=Math.sin(t*2.15),wave=.5+.5*Math.sin(t*1.1),type=k.activity;
 // Alternating speaking/listening, along with subtle head nods and blinking-like pauses.
 const talking=(type==='chat'||type==='coffeechat'||type==='coffee')&&(Math.sin(t*.86+(type==='chat'?1.5:0))>.12);
 k.mouth.scale.y=talking?.006+.012*(.5+.5*Math.sin(t*12)):.006;
 k.head.rotation.x=.045*Math.sin(t*1.85)+(talking?.025*Math.sin(t*4.4):0);
 k.head.rotation.y=type==='groom'?.22*Math.sin(t*.9):.10*Math.sin(t*1.1);
 k.head.rotation.z=.035*Math.sin(t*1.3);
 npc.rotation.y=k.heading+(type==='manager'?0:type==='groom'?.15*Math.sin(t*.69):.05*Math.sin(t*.8));
 if(k.seated)poseSeated(npc,k.seatHeight??.62);else groundActor(npc,0);
 for(const l of npc.userData.limbs){
  const arm=l.arm,elbow=l.elbow,side=l.side;let pitch=-.09,bend=-.14,roll=side*.09;
  if(type==='wash'){
   pitch=-1.05+.075*Math.sin(t*5+side);bend=-.54+.12*Math.sin(t*6+side);roll=-side*.43;
   k.head.rotation.x=.13+.04*Math.sin(t*2);if(k.water){k.water.material.opacity=.55+.08*Math.sin(t*13);k.water.scale.x=k.water.scale.z=.92+.12*Math.sin(t*17)}
  }else if(type==='groom'){
   if(side===-1){const touch=T.MathUtils.smoothstep(wave,.35,.82);pitch=-.4-touch*1.2;bend=-.35-touch*.95;roll=-side*.18;}
   else{pitch=-.32+.08*gesture;bend=-.48;roll=side*.11}
  }else if(l.cup){
   const sip=T.MathUtils.smoothstep(.5+.5*Math.sin(t*.69),.68,.96);
   pitch=-.46-1.10*sip;bend=-.69-.64*sip;roll=-side*.28;
   l.cup.rotation.x=-(pitch+bend)+.15*sip;l.cup.rotation.z=-roll;
  }else if(talking){
   pitch=-.30-.26*(.5+.5*gesture);bend=-.38-.46*(.5+.5*Math.sin(t*2.7+side));roll=side*.17;
  }else if(k.seated){pitch=-.64;bend=-.42;roll=side*.12}
  arm.rotation.set(pitch,0,roll);elbow.rotation.set(bend,0,0);
 }
}
function updateAmbient(dt){if(zone==='hall'&&roomGroup.userData.meetingScreen){roomGroup.userData.meetingClock+=dt;paintMeetingScreen(roomGroup.userData.meetingScreen,meetingStage(roomGroup.userData.meetingClock).screen);}for(const npc of ambientPeople){
 const d=npc.userData;if(d.cleaner)continue;if(d.socialUntil>performance.now()){if(d.stage?.pack){d.stage.pack.visible=d.stage.chip.visible=false;}if(d.ambient.seated&&isDialogue(d.socialGesture)&&!d.manager)animateActor(npc,false,dt,'sit');else animateActor(npc,false,dt,d.socialGesture);npcExpression(npc,d.socialAngry,d.socialGesture==='talk'||d.socialGesture==='defend'||d.socialGesture==='insult',performance.now()/1000);}
 else{if(d.socialUntil){d.socialUntil=0;d.socialSource=null;npc.position.copy(d.ambient.home);npc.rotation.y=d.ambient.heading;d.managerLook=0;for(const limb of d.limbs)if(limb.cup)limb.cup.visible=true;clearInteraction(npc);}
 updateAmbientPerson(npc,dt);if(d.npc==='pau')npcExpression(npc,!!d.speechAngry||role==='sofia'&&Math.hypot(npc.position.x-a.position.x,npc.position.z-a.position.z)<2.8,speech?.actor===npc,performance.now()/1000);else if(speech?.actor===npc)npcExpression(npc,false,true,performance.now()/1000);}
}if(zone==='room3')updateBathLid(dt);}
function npcExpression(npc,angry=false,talking=false,t=0){
 npc.userData.fallbackGaze?.reset();
 if(npc.userData.managerModel){npc.userData.aliceModel.expression(angry,talking,t);return;}const f=npc.userData.faceRig;if(!f)return;
 for(const {brow,side} of f.brows){brow.rotation.z=angry?side*.36:0;brow.position.y=angry?1.637:1.65;}
 f.head.rotation.x=angry?.10:0;f.head.rotation.z=angry?.025*Math.sin(t*5):0;
 f.mouth.scale.y=talking?.006+.009*(.5+.5*Math.sin(t*12)):.004;
}
function addManager(id,x,z){
 const npc=makeActor(id);s.remove(npc);roomGroup.add(npc);npc.position.set(X(x),0,Z(z));npc.rotation.y=0;npc.userData.manager=id;npc.userData.npc=id;
 const {head,mouth}=npc.userData.faceRig;npc.userData.ambient={id,activity:'manager',seated:true,seatHeight:.59,heading:0,phase:0,head,mouth,home:npc.position.clone()};
 ambientPeople.push(npc);obs.push({x:X(x),z:Z(z),w:.43,d:.43});updateAmbientPerson(npc,0);
 if(globalThis.location?.protocol?.startsWith('http'))queueActorRig(npc,'manager');return npc;
}
// The cleaners are a unique roaming cast, not extra multiplayer slots.
// Their route time is shared by clients online; brief social holds are local
// so a moving NPC never walks away from somebody opening the interaction menu.
const roamingCleaners=[];let cleanerClockMode='',cleanerSoloEpoch=0;
function ensureRoamingCleaners(){
 if(roamingCleaners.length)return;
 for(const id of ['cleaner1','cleaner2']){
  const actor=makeActor(id);actor.scale.setScalar(1);actor.visible=false;
  actor.userData.npc=id;
  const {head,mouth}=actor.userData.faceRig;
  actor.userData.ambient={id,activity:'clean',seated:false,heading:0,phase:0,head,mouth,home:actor.position.clone()};
  const props=makeCleanerProps(T,actor,{box,ball,cyl,material,batch:divaBatch});
  props.cart.visible=false;s.add(props.cart);
  const entry={id,actor,props,list:null,sample:null,bias:0,heldAt:null,holdUntil:0,lastEvent:null,poseAt:0,lastZone:null};
  actor.userData.cleaner=entry;roamingCleaners.push(entry);
  props.mop.userData.interactionProp=true;
  for(const g of [props.pack,props.chip,...props.poms]){g.userData.interactionProp=true;actor.add(g);}
  if(globalThis.location?.protocol?.startsWith('http'))queueActorRig(actor);
 }
}
function holdCleaner(actor,ms=8000,replace=false){
 const entry=actor?.userData?.cleaner;if(!entry)return;
 const until=performance.now()+ms;entry.holdUntil=replace?until:Math.max(entry.holdUntil,until);
}
function removeCleanerFromList(entry){if(entry.list){const i=entry.list.indexOf(entry.actor);if(i>=0)entry.list.splice(i,1);entry.list=null;}}
function hideRoamingCleaners(){for(const entry of roamingCleaners){entry.actor.visible=false;entry.props.cart.visible=false;removeCleanerFromList(entry);}}
function cleanerPose(entry,mode,p,dt,now){
 const actor=entry.actor,d=actor.userData,{mop,shaft,grip,head,pack,chip,poms}=entry.props;
 mop.visible=mode==='clean';pack.visible=chip.visible=mode==='snack';for(const pom of poms)pom.visible=mode==='dance';
 if(d.socialUntil>now){
  actor.position.y-=d.cleanerHop||0;d.cleanerHop=0;animateActor(actor,false,dt,d.socialGesture);if(d.socialGesture==='kickreact'){const u=(now-d.kickReactionStart)/INTERACTION_DURATION.kicknpc;const p=T.MathUtils.clamp((u-.34)/.37,0,1);d.cleanerHop=.16*Math.sin(Math.PI*p);actor.position.y+=d.cleanerHop;}npcExpression(actor,d.socialAngry,d.socialGesture==='talk'||d.socialGesture==='defend'||d.socialGesture==='insult',now/1000);return;
 }
 if(d.socialUntil){d.socialUntil=0;d.socialSource=null;actor.position.y-=d.cleanerHop||0;d.cleanerHop=0;clearInteraction(actor);}
 const phase=p.phase;
 // Slow work pace and small, separately animated mop strokes.
 if(mode==='clean'){
  animateActor(actor,true,dt,'');
  const ground=(groundAt(actor.position.x,actor.position.z)-actor.position.y)/actor.scale.y,pose=cleanerMotionTargets(entry.id,'clean',phase,ground);
  const bottom=new T.Vector3(...pose.bottom),top=new T.Vector3(...pose.top);
  head.position.copy(bottom);head.position.y=ground+.005;head.rotation.y=.35*Math.sin(phase*5.2);
  const vector=top.clone().sub(bottom),length=vector.length(),direction=vector.clone().normalize();
  shaft.position.copy(bottom).addScaledVector(vector,.5);shaft.scale.y=length;shaft.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction);
  grip.position.copy(top).addScaledVector(direction,-.06);grip.quaternion.copy(shaft.quaternion);
  const arms=interactionArms(actor);
  reachArm(T,actor,arms.find(l=>l.side===-1),pose.left,1);
  reachArm(T,actor,arms.find(l=>l.side===1),pose.right,1);
  if(d.aliceModel?.stageHead)d.aliceModel.stageHead(.05*Math.sin(phase*3.4),.15+.025*Math.sin(phase*3.4),0);else{d.ambient.head.rotation.x=.12+.03*Math.sin(phase*3);d.ambient.mouth.scale.y=.004;}
 }else if(mode==='walk'){
   animateActor(actor,true,dt,'');
 }else if(mode==='snack'){
  animateActor(actor,false,dt,'');
  const pose=cleanerMotionTargets(entry.id,'snack',phase),bite=pose.bite,arms=interactionArms(actor);
  reachArm(T,actor,arms.find(l=>l.side===-1),pose.left,1);
  reachArm(T,actor,arms.find(l=>l.side===1),pose.right,1);
  if(d.aliceModel?.stageHead)d.aliceModel.stageHead(0,.06+.045*bite,0);else{d.ambient.head.rotation.x=.08+.055*bite;d.ambient.mouth.scale.y=.005+.015*Math.max(0,bite-.55);}
  chip.visible=bite<.9;
 }else if(mode==='dance'){
  animateActor(actor,false,dt,'dance');const arms=interactionArms(actor),pose=cleanerMotionTargets(entry.id,'dance',phase),beat=pose.beat;
  for(const arm of arms)reachArm(T,actor,arm,arm.side<0?pose.left:pose.right,1);
  actor.position.y+=.045*Math.max(0,Math.sin(beat));if(d.aliceModel?.stageHead)d.aliceModel.stageHead(0,0,.065*Math.sin(beat*.5));else{d.ambient.head.rotation.z=.12*Math.sin(beat*.5);d.ambient.mouth.scale.y=phase<1.6?.022:.006;}
 }else{
  animateActor(actor,false,dt,'');npcExpression(actor,false,speech?.actor===actor,now/1000);
 }
 actor.updateMatrixWorld(true);
 const hands=interactionArms(actor),place=(g,side,offset)=>{if(!g.visible)return;const h=hands.find(l=>l.side===side)?.hand;if(h){g.position.copy(actor.worldToLocal(h.getWorldPosition(new T.Vector3())));g.position.add(new T.Vector3(...offset));}};
 place(pack,-1,[0,.025,.055]);place(chip,1,[0,.025,.04]);for(let i=0;i<poms.length;i++)place(poms[i],i?1:-1,[0,.015,.065]);
}
function updateCleaners(now,dt){
 ensureRoamingCleaners();
 const current=mode+':'+room;
 if(cleanerClockMode!==current){cleanerClockMode=current;cleanerSoloEpoch=now;for(const e of roamingCleaners){e.bias=0;e.heldAt=null;e.holdUntil=0;e.lastEvent=null;e.lastZone=null;e.kickPark=null;}}
 const seconds=mode==='online'?Date.now()/1000:(now-cleanerSoloEpoch)/1000;
 for(const entry of roamingCleaners){
  const actor=entry.actor,d=actor.userData,props=entry.props,held=entry.holdUntil>now||d.socialUntil>now;
  if(held&&entry.heldAt===null)entry.heldAt=seconds;
  if(!held&&entry.heldAt!==null){entry.bias+=Math.max(0,seconds-entry.heldAt);entry.heldAt=null;entry.kickPark=null;}
  const gossip=second&&salaryAt?cleanerMeetingPose(entry.id,storyNow()-salaryAt):null;
   if(gossip){if(d.socialUntil)clearInteraction(actor);d.socialUntil=0;entry.holdUntil=0;}
   const p=gossip||sampleCleaner(entry.id,(entry.heldAt??seconds)-entry.bias);entry.sample=p;
  if(entry.id==='cleaner2'&&p.mode==='dance'&&!held&&p.event!==entry.lastEvent){
   entry.lastEvent=p.event;
   // Non-positional audio reaches adjacent/other rooms at lower gain.
   if(p.phase<1.35&&!modal){playCleanerYuppi(p.zone!==zone);}
  }
  if(p.zone!==zone){actor.visible=false;props.cart.visible=false;removeCleanerFromList(entry);continue;}
  const newlyVisible=!actor.visible||entry.list!==ambientPeople||entry.lastZone!==zone;
  if(entry.list!==ambientPeople){removeCleanerFromList(entry);ambientPeople.push(actor);entry.list=ambientPeople;}
  if(actor.parent!==roomGroup)roomGroup.add(actor);if(props.cart.parent!==roomGroup)roomGroup.add(props.cart);
  actor.visible=props.cart.visible=true;entry.lastZone=zone;
  actor.position.set(X(p.x),actor.position.y,Z(p.z));d.ambient.home.copy(actor.position);d.ambient.heading=p.heading;
  const park=entry.kickPark;const cx=park&&!park.hide?park.x:X(p.cartX),cz=park&&!park.hide?park.z:Z(p.cartZ);props.cart.position.set(cx,groundAt(cx,cz),cz);props.cart.rotation.y=park&&!park.hide?park.heading:p.cartHeading;if(park?.hide)props.cart.visible=false;
  if(newlyVisible){actor.rotation.y=p.heading;entry.poseAt=0;}
  if(!(d.socialUntil>now)){
   const yaw=p.heading+(p.mode==='dance'&&!held?.19*Math.sin(p.phase*5):0);
   actor.rotation.y+=wrapAngle(yaw-actor.rotation.y)*Math.min(1,dt*9);
  }
  // 25 Hz pose updates, continuous movement every rendered frame.
  const poseInterval=d.socialUntil>now||portraitView?.companion===actor?40:actorInView(actor)?(crowdPressure?50:40):100;
  if(now-entry.poseAt>=poseInterval||newlyVisible){const elapsed=entry.poseAt?Math.min(.15,(now-entry.poseAt)/1000):dt;entry.poseAt=now;cleanerPose(entry,gossip?p.mode:held?'idle':p.mode,p,elapsed,now);}
  shadowDirty=true;
 }
}

let a=makeActor(role);const remote=new Map(),parkedRemote=new Map(),remoteParking=new T.Group();a.position.set(0,-.021,5.05);a.rotation.y=Math.PI;c.position.set(0,4.4,11.05);
function releaseActor(actor){
 if(!actor)return;pendingRigs.delete(actor);rigActors.delete(actor);clearInteraction(actor);actor.removeFromParent();actor.userData.aliceModel?.dispose?.();
 // Dispose actor-owned resources; shared primitive geometries and textures are left intact.
 const cachedGeo=new Set([...geometries.values(),sphere,shoeSoleGeo,contactGeometry,...divaShapeCache.values(),...divaSpheres]);
 const cachedMat=new Set([...materials.values(),...divaPatternCache.values(),footShadowMaterial,contactMaterial]);
 for(const root of [actor,...(actor.userData.detachedFallback||[])])root.traverse(o=>{if(o.isSprite){o.material.map?.dispose();o.material.dispose();}else if(o.isMesh&&!o.userData.aliceImported&&!o.userData.shadowOnlyProxy){if(!cachedGeo.has(o.geometry))o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])if(!cachedMat.has(m))m.dispose();}});
 actor.clear();
}

const peerShadowMaterial=new T.MeshBasicMaterial({color:0xffffff,colorWrite:false,depthWrite:false,side:T.DoubleSide});
let peerShadowGeometry=null;
function makePeerShadowGeometry(){
 if(peerShadowGeometry)return peerShadowGeometry;
 const positions=[],normals=[];
 const part=(g,x,y,z,sx,sy,sz)=>{g.scale(sx,sy,sz);g.translate(x,y,z);const src=g.index?g.toNonIndexed():g;positions.push(...src.attributes.position.array);normals.push(...src.attributes.normal.array);if(src!==g)src.dispose();g.dispose();};
 part(new T.SphereGeometry(1,8,6),0,1.58,0,.19,.24,.18);
 part(new T.CapsuleGeometry(.23,.48,2,8),0,1.05,0,1,1,.65);
 for(const sign of [-1,1]){
  part(new T.CapsuleGeometry(.095,.58,2,6),sign*.31,.98,0,1,1,.90);
  part(new T.CapsuleGeometry(.13,.62,2,7),sign*.13,.47,0,1,1,.90);
 }
 peerShadowGeometry=new T.BufferGeometry();peerShadowGeometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));peerShadowGeometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));peerShadowGeometry.computeBoundingSphere();return peerShadowGeometry;
}
function setPeerShadowMode(actor,cheap){
 const d=actor.userData,model=d.aliceModel;if(!model)return;
 if(d.shadowProxyActive===cheap&&d.shadowProxyModel===model)return;
 // A new rig may have arrived after the fallback actor was created.
 if(d.shadowProxyModel!==model){d.shadowProxyModel=model;d.shadowOriginals=model.meshes.map(m=>[m,m.castShadow]);}
 for(const [mesh,casts] of d.shadowOriginals)mesh.castShadow=casts&&!cheap;
 if(cheap){
  if(!d.shadowProxy){const mesh=new T.Mesh(makePeerShadowGeometry(),peerShadowMaterial);mesh.castShadow=true;mesh.receiveShadow=false;mesh.userData.shadowOnlyProxy=true;mesh.userData.interactionOutline=true;actor.add(mesh);d.shadowProxy=mesh;}
  d.shadowProxy.visible=true;
 }else if(d.shadowProxy)d.shadowProxy.visible=false;
 d.shadowProxyActive=cheap;shadowDirty=true;
}
const poseFrustum=new T.Frustum(),poseProjection=new T.Matrix4(),poseSphere=new T.Sphere(new T.Vector3(),1.35);
let poseFrustumReady=false;
function refreshPoseFrustum(){poseFrustum.setFromProjectionMatrix(poseProjection.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));poseFrustumReady=true;}
function actorInView(actor){if(!poseFrustumReady)return true;const h=actor.userData.aliceModel?.height??1.90;poseSphere.center.set(actor.position.x,actor.position.y+h*.5,actor.position.z);poseSphere.radius=Math.max(1.35,h*.70);return poseFrustum.intersectsSphere(poseSphere);}
const lodPoint=new T.Vector3(),lodCameraPoint=new T.Vector3();
function updateAvatarDetail(now,force=false){
 if(!force&&now-lastDetailUpdate<190)return;
 lastDetailUpdate=now;perfLOD=perfFull=0;
 for(const actor of [a,...remote.values(),...ambientPeople]){
  const d=actor.userData,model=d.aliceModel;if(!model||!actor.visible)continue;
  lodPoint.set(actor.position.x,actor.position.y+(model.height??1.8)*.5,actor.position.z);
  lodCameraPoint.copy(lodPoint).applyMatrix4(c.matrixWorldInverse);
  const height=Math.abs(c.projectionMatrix.elements[5])*(model.height??1.8)*innerHeight*.5/Math.max(.3,-lodCameraPoint.z);
  const partner=actor===portraitView?.companion;
  const protectedActor=!!(partner||actor===a&&!!portraitView||d.socialPartner&&Math.hypot(actor.position.x-a.position.x,actor.position.z-a.position.z)<3.0);
  for(const mesh of model.meshes){
   if(!mesh.isSkinnedMesh)continue;
   const previous=currentAvatarLOD(mesh);
   const level=closeDialogueQuality&&(actor===a||partner)&&!lowGraphics?0:avatarLODLevel(selectActorLOD({pixelHeight:actorInView(actor)?height:0,local:actor===a,companion:protectedActor,social:actor===socialState?.partner,cinematic:!!cinematic,mobile:mobileRender,pressure:crowdPressure,relief:mobileRelief||desktopRelief||performanceTier===0,previous}));
   if(setAvatarLOD(mesh,level)>0)perfLOD++;else perfFull++;
  }
 }
}
function updatePeerShadowBudget(){
 const peers=[];
 for(const actor of [...remote.values(),...ambientPeople]){
  const d=actor.userData;if(!d.aliceModel?.meshes?.length)continue;
  peers.push({actor,distance:Math.hypot(actor.position.x-c.position.x,actor.position.z-c.position.z),visible:actorInView(actor),wasDetailed:d.shadowProxyActive===false,protected:socialState?.partner===actor||portraitView?.companion===actor||gazingActors.has(actor)||!!d.cleaner&&Math.hypot(actor.position.x-a.position.x,actor.position.z-a.position.z)<3.0});
 }
 const economical=crowdPressure||performanceTier===0||mobileRender;const exact=economical?selectDetailedPeerShadows(peers,Math.min(groupPolicy.shadowLimit??2,mobileRender?1:2)):null;perfShadowPeers=0;
 for(const {actor} of peers){
  const d=actor.userData,cheap=economical&&!exact.has(actor);
  setPeerShadowMode(actor,cheap);if(!cheap)perfShadowPeers++;
  if(cheap&&d.shadowProxy){d.shadowProxy.scale.x=d.npc==='cleaner1'?1.40:1;d.shadowProxy.scale.z=d.npc==='cleaner1'?1.25:1;d.shadowProxy.position.y=groundAt(actor.position.x,actor.position.z)-actor.position.y;d.shadowProxy.scale.y=((d.networkSeated||d.ambient?.seated)?1.22:d.aliceModel.height??1.8)/1.82;}
 }
}
function parkRemoteActor(id,actor){
 clearInteraction(actor);gazeRig(actor)?.reset();gazingActors.delete(actor);actor.userData.conversationHeading=null;actor.userData.socialPartner=null;
 actor.visible=false;remoteParking.add(actor);parkedRemote.set(id,actor);remote.delete(id);shadowDirty=true;
}
function restoreRemoteActor(id,roleId,nx,nz,heading){
 let actor=parkedRemote.get(id);if(!actor)return null;parkedRemote.delete(id);
 if(actor.userData.role!==roleId){releaseActor(actor);return null;}
 s.add(actor);actor.visible=true;actor.position.set(nx,0,nz);actor.rotation.y=heading;const d=actor.userData;
 for(const key of ['packet','remoteFromX','remoteFromZ','remoteGoalX','remoteGoalZ','remotePacketAt','remoteTravelMs','cachedSeat','previousPoseAction','previousMoving','poseElapsed','poseDeadline','lastSocialPacket'])delete d[key];
 d.networkMoving=false;d.networkSeated=false;shadowDirty=true;return actor;
}

function setRole(id){if(id===role)return;let old=a.position.clone(),rot=a.rotation.y;releaseActor(a);role=id;a=makeActor(id);a.position.copy(old);a.rotation.y=rot;shadowDirty=true;renderUI()}

// Feet are solved against the actual walking surface, not the avatar pivot.
// The rug list is stored with each room, so it remains correct after a doorway transition.
function groundAt(x,z,group=cinematic?.phase==='button'||cinematic?.phase==='small'||cinematic?.phase==='celebration'?cinematic.old:cinematic?.phase==='pau'?cinematic.state.group:roomGroup){
 let y=.003;for(const q of group?.userData.rugs||[])if(Math.abs(x-q.x)<=q.w/2&&Math.abs(z-q.z)<=q.d/2)y=Math.max(y,q.y);return y;
}
function footGround(actor,side,forward){
 const sn=Math.sin(actor.rotation.y),cs=Math.cos(actor.rotation.y);
 return groundAt(actor.position.x+side*.12*cs+forward*sn,actor.position.z-side*.12*sn+forward*cs);
}
function solveLeg(l,down,forward){
 const upper=.36,lower=.35,dist=T.MathUtils.clamp(Math.hypot(down,forward),.03,upper+lower-.00001);
 const hip=Math.atan2(-forward,down)-Math.acos(T.MathUtils.clamp((upper*upper+dist*dist-lower*lower)/(2*upper*dist),-1,1));
 const bend=Math.PI-Math.acos(T.MathUtils.clamp((upper*upper+lower*lower-dist*dist)/(2*upper*lower),-1,1));
 l.leg.rotation.x=hip;l.shin.rotation.x=bend;l.shin.scale.y=1;l.foot.rotation.x=-(hip+bend);
}
let footShadowMaterial;
function footContact(actor,l,forward,ground,lift=0,lateral=l.side*.12){
 if(!contactGeometry)return;
 // Independent tight ambient occlusion, unaffected by directional-shadow
 // bias or the lower shadow-map resolution on mobile.
 if(!footShadowMaterial){
  const cv=document.createElement('canvas');cv.width=cv.height=128;
  const g=cv.getContext('2d'),grad=g.createRadialGradient(64,64,1,64,64,64);
  grad.addColorStop(0,'rgba(35,29,25,.82)');grad.addColorStop(.46,'rgba(35,29,25,.68)');grad.addColorStop(.72,'rgba(35,29,25,.34)');grad.addColorStop(1,'rgba(35,29,25,0)');
  g.fillStyle=grad;g.fillRect(0,0,128,128);
  footShadowMaterial=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 }
 if(!l.contact){
  l.contact=new T.Mesh(contactGeometry,footShadowMaterial.clone());l.contact.rotation.x=-Math.PI/2;l.contact.userData.footContact=true;actor.add(l.contact);
 }
 l.contact.position.set(lateral,ground+.010-actor.position.y,forward+.06);
 l.contact.scale.set(.13+lift*.23,.205+lift*.24,1);
 l.contact.material.opacity=1-.85*T.MathUtils.smoothstep(lift,0,.12);
 l.contact.visible=true;
}
function actorGroundShadow(actor){
 if(!contactGeometry||!contactMaterial)return;
 let mesh=actor.userData.groundShadow;
 if(!mesh){mesh=new T.Mesh(contactGeometry,contactMaterial.clone());mesh.material.toneMapped=false;mesh.material.opacity=.62;mesh.rotation.x=-Math.PI/2;mesh.scale.set(.40,.27,1);mesh.userData.footContact=true;actor.add(mesh);actor.userData.groundShadow=mesh;}
 const d=actor.userData;
 if(d.npc){
  const seated=!!d.ambient?.seated,wide=['mike','roby','cleaner1'].includes(d.npc);
  mesh.scale.set(d.npc==='cleaner1'?.61:wide?.52:.40,seated?.43:d.npc==='cleaner1'?.35:.30,1);
  mesh.material.opacity=.72;
  mesh.position.set(0,groundAt(actor.position.x,actor.position.z)+.007-actor.position.y,seated?.18:.015);
 }else mesh.position.set(0,groundAt(actor.position.x,actor.position.z)+.007-actor.position.y,.015);
}
function groundActor(actor,stride=0){
 const d=actor.userData,feet=d.limbs.map(l=>{const phase=d.phase+(l.side===1?Math.PI:0),forward=Math.cos(phase)*.24*stride,lift=Math.pow(Math.max(0,Math.sin(phase)),1.6)*.075*stride;return {l,forward,lift,ground:footGround(actor,l.side,forward+.06)}});
 // Lower the hips just enough for the longest stride; the stance foot remains planted.
 actor.position.y=Math.min(...feet.map(f=>f.ground+f.lift+.066+Math.sqrt(.709*.709-f.forward*f.forward)-.8));
 for(const f of feet){solveLeg(f.l,.8+actor.position.y-f.ground-f.lift-.066,f.forward);footContact(actor,f.l,f.forward,f.ground,f.lift);}actorGroundShadow(actor);
}
function poseSeated(actor,seatHeight){
 actor.position.y=seatHeight-.672;
 for(const l of actor.userData.limbs){
  const hip=-1.24,kneeY=actor.position.y+.8-.36*Math.cos(hip),forward=-.36*Math.sin(hip);
  const shinLength=Math.max(.35,kneeY-footGround(actor,l.side,forward+.06)-.066);
  l.leg.rotation.x=hip;l.shin.rotation.x=-hip;l.shin.scale.y=shinLength/.35;l.foot.rotation.x=0;
  // Counter-scale the shoe so only the lower leg stretches to the seat's height.
  l.foot.scale.y=.35/shinLength;footContact(actor,l,forward,footGround(actor,l.side,forward+.06));
 }actorGroundShadow(actor);
}
function seatProfile(q){const sofa=!!q&&/divano/i.test(q.name);return {height:q?.id==='bath-toilet'?.70:.59,front:sofa?.50:.35,sofa};}
const heldPosition=new T.Vector3(),heldLeft=new T.Vector3(),heldRight=new T.Vector3();
function interactionArms(actor){
 const d=actor.userData,rig=d.aliceModel??d.limbs;
 if(d.interactionArmRig!==rig||!d.interactionArmChains){
  d.interactionArmRig=rig;
  const chains=d.aliceModel?.arms??d.limbs?.map(l=>({upper:l.arm,fore:l.elbow,hand:l.hand,side:l.side}))??[];
  d.interactionArmChains=resolveInteractionSides(T,actor,chains);
 }
 return d.interactionArmChains;
}
function clearInteraction(actor){
 const d=actor?.userData,state=d?.interaction;if(!state)return;
 if(state.source&&state.sourceHeld){const source=state.source;source.userData.heldCount=Math.max(0,(source.userData.heldCount||1)-1);if(!source.userData.heldCount){source.visible=true;source.userData.polishOpen?.removeFromParent();delete source.userData.polishOpen;}}
 if(state.puzzlePart){state.puzzlePart.visible=true;if(!state.puzzlePlaced&&state.puzzleStart)state.puzzlePart.position.copy(state.puzzleStart);}
 if(state.source&&state.originalPose){state.source.position.copy(state.originalPose.position);state.source.quaternion.copy(state.originalPose.quaternion);}
 if(state.visual){state.visual.removeFromParent();state.visual.traverse(o=>{if(o.isMesh&&!o.userData.sharedInteractionGeometry&&!Array.from(geometries.values()).includes(o.geometry)&&o.geometry!==sphere)o.geometry.dispose();});}
 d.interaction=null;shadowDirty=true;
}
function makeInteractionVisual(actor,state){
 const action=state.action,g=new T.Group();g.userData.interactionProp=true;actor.add(g);
 const pageColor=0xfff8e9,cover=zone==='room4'?0x9eaeb1:zone==='dive'?0xad7c80:0x9a7a91;
 const model=(src,parent=g)=>{for(const child of src.children){if(!child.isMesh)continue;const m=new T.Mesh(child.geometry,child.material);m.userData.sharedInteractionGeometry=true;parent.add(m);m.position.copy(child.position);m.rotation.copy(child.rotation);m.scale.copy(child.scale);m.castShadow=true;}};
 if(action==='read'||action==='search'){
  // Full-sized open magazine: two pages, a central spine, article columns,
  // headline and illustration. Held across both palms, not a floating block.
  const id=state.target?.alias||state.target?.id||'',sheet=id.startsWith('papers-'),agenda=id.endsWith('-notes'),w=sheet?.26:agenda||action==='search'?.32:.38,d=sheet?.30:.27;const open=new T.Group();g.add(open);state.openBook=open;
  if(state.source&&action==='read'){const closed=new T.Group();g.add(closed);model(state.source,closed);state.closedBook=closed;open.visible=false;}
  box(w,.018,d,action==='search'?0x849b98:cover,0,0,0,open);
  if(sheet){
   box(w-.012,.012,d-.012,pageColor,0,.014,0,open);box(w*.70,.003,.026,0x596f75,0,.022,-.108,open);
   for(let j=0;j<10;j++)box(w*(j%3===2?.55:.82),.003,.005,0xa9a59b,-.008,.024,-.070+j*.019,open);
   box(w*.32,.003,.017,0x839c90,-.055,.024,.12,open);
  }else for(const side of [-1,1]){
   const page=new T.Group();page.position.x=side*w/4;page.rotation.z=side*.035;open.add(page);
   box(w*.49,.012,d-.014,pageColor,0,.014,0,page);
   box(w*.35,.003,.026,side===-1?0x4e6870:0xa16e79,0,.022,-.097,page);
   if(side===-1&&!agenda&&action==='read'){box(w*.34,.003,.075,0xb7c9bd,0,.023,-.043,page);box(w*.22,.004,.046,0x758e91,.018,.025,-.035,page);}
   for(let j=0;j<(side===-1&&!agenda&&action==='read'?5:10);j++)box(w*(j%3===2?.24:.36),.003,.005,0xa9a59b,-.008,.024,(side===-1&&!agenda&&action==='read'?.015:-.065)+j*.018,page);
  }
  if(!sheet)box(.009,.027,d-.01,0xc3b9ab,0,.016,0,open);
 }else if(action==='coffee'){
  if(state.source)model(state.source);
  else{cyl(.075,.16,0xe8e0d1,0,0,0,g);cyl(.059,.013,0x684632,0,.081,0,g);const handle=new T.Mesh(new T.TorusGeometry(.045,.012,6,12),material(0xe8e0d1));handle.position.set(.085,0,0);g.add(handle);}
 }else if(action==='phone'){
  if(state.source)model(state.source);else{box(.26,.055,.055,0x303940,0,0,0,g);for(const x of [-.11,.11])box(.065,.073,.085,0x303940,x,0,0,g);}
 }else if(action==='umbrella'||action==='jacket'){if(state.source)model(state.source);else if(action==='umbrella'){cyl(.055,.60,0x787580,0,0,0,g);box(.055,.10,.055,0x4d4640,0,.35,0,g);}else box(.48,.48,.06,0xad8996,0,0,0,g);}
 else if(action==='paper'){const piece=ball(0,0,0,.065,0xf1eddf,g,[1,.85,1.1]);piece.rotation.z=.45;}
 else if(action==='pickup'||action==='deliver'){
  const item=state.target?.item??OBJECT_BY_ROLE[actor.userData.role];
  if(item?.kind){const prop=makeMissionModel(T,item.kind);prop.scale.setScalar(item.heldScale??.5);prop.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(prop);prop.position.sub(bounds.getCenter(new T.Vector3()));g.add(prop);}
  else{const color=item?.color??0xb671c7;box(.29,.20,.25,color,0,0,0,g);box(.31,.035,.27,0xdedbc8,0,.11,0,g);box(.035,.035,.15,0x45484b,0,.14,0,g);}
 }
 else if(action==='wash'){for(let i=0;i<7;i++){const drop=ball(0,0,0,.012,0x9cdbef,g,[.7,1.75,.7]);drop.castShadow=false;}}
 g.traverse(o=>{if(o.isMesh)o.userData.interactionMesh=true;});
 g.visible=false;state.visual=g;return g;
}
function remoteInteractionTarget(actor,action){
 const eligible=q=>(q.gesture===action||q.type==='coffee'&&action==='coffee'||q.type==='collect'&&action==='pickup'||q.type==='delivery'&&action==='deliver'||q.type==='second'&&action==='press');
 let best=null,dist=2.1;for(const q of targets){if(!eligible(q))continue;const d=Math.hypot(actor.position.x-q.x,actor.position.z-q.z);if(d<dist){best=q;dist=d;}}return best;
}
// Personal gestures use the same anatomically constrained arm solver as
// the approved rigs, but have their own object geometry and hand targets.
function initPersonalInteraction(actor,state,d){
 const parent=new T.Group();parent.userData.interactionProp=true;actor.add(parent);
 const heldKind=d.mode==='puzzle'?'piece':d.mode==='snack'?'sweet':d.mode==='bonsai'?'wateringcan':d.kind;
 const heldVariant=d.mode==='polish'?'brush':['bracelet','mic','family'].includes(d.mode)?'held':'desk';
 const closed=personalModel(T,heldKind,heldVariant);parent.add(closed);state.personalClosed=closed;
 if(['read','agenda','jewels'].includes(d.mode)){const open=personalModel(T,d.kind,'open');open.visible=false;parent.add(open);state.personalOpen=open;}
 if(d.mode==='puzzle'&&state.source){
  state.puzzlePart=state.source.children.find(o=>o.userData.loosePiece);
  if(state.puzzlePart){state.puzzleStart=state.puzzlePart.position.clone();state.puzzlePart.visible=true;}
 }
 if(d.mode==='bonsai'){
  state.waterDrops=Array.from({length:4},()=>{const drop=new T.Mesh(new T.SphereGeometry(.008,8,6),material(0x85bed8));drop.scale.set(.65,1.4,.65);drop.castShadow=false;drop.visible=false;parent.add(drop);return drop;});
 }
 if(d.mode==='camera'){const flash=new T.Mesh(new T.SphereGeometry(.044,8,6),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.94,depthWrite:false}));flash.position.set(-.08,.04,.07);flash.visible=false;parent.add(flash);state.personalFlash=flash;}
 parent.traverse(o=>{if(o.isMesh)o.userData.interactionMesh=true;});
 parent.visible=false;state.visual=parent;
}
function animatePersonalInteraction(actor,state,t,h,anchor,width,left,right){
 const d=DESK_PROP_BY_ACTION[state.action],mode=d.mode,g=state.visual;if(!g)return;
 const smooth=(a,b)=>T.MathUtils.smoothstep(t,a,b),lift=smooth(.15,.35)*(1-smooth(.76,.94)),reach=smooth(0,.15)*(1-smooth(.91,1));
 const hold=smooth(.33,.46)*(1-smooth(.69,.82)),wave=Math.sin(t*21);
 const face=actor.worldToLocal(actorFaceWorld(T,actor));const headY=Math.min(h+.43,face.y),mouthY=face.y-.105;
 const mix=(a,b,k)=>a.map((v,i)=>T.MathUtils.lerp(v,b[i],k));
 const two=['hug','read','agenda','crystal','mask','headset','camera','binoculars','jewels','family'].includes(mode);
 let center=[0,h-.19,.34],span=.105,offset=[0,.035,.035],roll=0,rx=0,rz=0,yaw=0;
 if(mode==='hug'){center=[0,h-.22+.018*wave,.31];span=.079;offset=[0,.075,.025];roll=.15;}
 else if(mode==='read'||mode==='agenda'){center=[0,h-.22,.39];span=.12;offset=[0,.025,.02];rx=-.55;roll=.20;}
 else if(mode==='jewels'){center=[0,h-.28,.38];span=.105;offset=[0,.046,.025];rx=-.19;}
 else if(mode==='crystal'){center=[0,h-.16+.043*Math.sin(t*14)*hold,.36];span=.09;offset=[0,.062,.025];roll=.14;}
 else if(mode==='sip'){center=[.11,T.MathUtils.lerp(h-.16,mouthY,hold),.32-.065*hold];offset=[-.065,.035,.015];rx=-.43*hold;rz=.06*hold;}
 else if(mode==='snack'){center=[.08,T.MathUtils.lerp(h-.20,mouthY,hold),.35-.075*hold];offset=[0,.015,.025];}
 else if(mode==='family'){center=[0,h-.23,.36];span=.092;offset=[0,.03,.025];yaw=Math.PI;rx=.12;roll=.08;}
 else if(mode==='bonsai'){center=[Math.max(.09,anchor[0]-.12),anchor[1]+.23,Math.max(.25,anchor[2]-.07)];offset=[.018,.025,0];rz=-.62*hold;}
 else if(mode==='polish'){center=[.095,h-.26,.37];offset=[0,0,0];roll=.08;}
 else if(mode==='mask'){center=[0,headY-.018,.32];span=.098;offset=[0,.04,.014];}
 else if(mode==='headset'){center=[0,headY+.095,.23];span=.13;offset=[0,.075,0];}
 else if(mode==='mic'||mode==='radio'){center=[.10,T.MathUtils.lerp(h-.20,mouthY-.035,hold),.30];offset=[0,.080,.012];rx=-.12;}
 else if(mode==='camera'||mode==='binoculars'){center=[0,headY-.065,.30];span=mode==='camera'?.105:.080;offset=[0,.045,.02];}
 else if(mode==='mirror'){center=[.13,headY-.09,.36];offset=[0,.085,.025];rx=-1.24;}
 else if(mode==='bracelet'){center=[.10,h-.26,.32];offset=[0,.026,.015];}
 else if(mode==='puzzle'){center=[anchor[0]-.02,anchor[1]+.09,anchor[2]+.03];offset=[0,.015,0];}
 let p=mix(anchor,center,lift),LGoal=null,RGoal=null;
 // Both palms actually grasp the selected model, rather than holding an
 // invisible generic item. Single-handed gestures keep the other arm low.
 if(two){LGoal=[p[0]-span,p[1],p[2]];RGoal=[p[0]+span,p[1],p[2]];}
 else RGoal=p.slice();
 if(mode==='sanitize'){
  const pump=smooth(.12,.22)*(1-smooth(.39,.50)),rub=smooth(.43,.58)*(1-smooth(.78,.93));
  LGoal=mix([-width-.05,h-.34,.15],[Math.min(-.045,anchor[0]-.045),anchor[1]+.047,anchor[2]-.02],pump);
  RGoal=mix([width+.045,h-.34,.15],[Math.max(.045,anchor[0]+.01),anchor[1]+.105-.026*Math.sin(Math.PI*pump),anchor[2]],pump);
  LGoal=mix(LGoal,[-.055,h-.27+.016*wave,.34+.024*wave],rub);
  RGoal=mix(RGoal,[.055,h-.25-.016*wave,.34-.024*wave],rub);
  roll=.10;
 }
 if(mode==='webcam'){
  const waveOn=smooth(.13,.29)*(1-smooth(.76,.92));
  RGoal=mix([width+.05,h-.33,.12],[width+.065+.032*wave,h+.035+.022*wave,.27],waveOn);roll=.12*wave;
 }
 if(mode==='puzzle'){
  const slide=smooth(.31,.67);let at=anchor.slice();
  if(state.puzzlePart&&state.source){const world0=state.source.localToWorld(state.puzzleStart.clone()),world1=state.source.localToWorld(new T.Vector3(.103,.016,.055));at=actor.worldToLocal(world0.lerp(world1,slide)).toArray();}
  at[1]+=.025+.045*Math.sin(Math.PI*slide);RGoal=at;LGoal=[anchor[0]-.13,anchor[1]+.035,anchor[2]+.035];
 }
 if(mode==='headset'&&t>.43&&t<.77){const dance=smooth(.44,.49)*(1-smooth(.70,.77));LGoal=mix(LGoal,[-width-.10,h-.05+.055*wave,.26],dance);RGoal=mix(RGoal,[width+.10,h-.05-.055*wave,.27],dance);}
 if(mode==='bracelet'){LGoal=mix([-width-.05,h-.31,.14],[-.045,h-.22,.38],hold);RGoal=mix(RGoal,[.049,h-.22,.37],hold);}
 if(mode==='polish')LGoal=mix([-width-.05,h-.34,.13],[-.075,h-.29,.36],hold);
 if(mode==='mic'||mode==='radio')LGoal=[-width-.10,h-.23+.045*Math.sin(t*17)*hold,.24];
 if(mode==='mirror')LGoal=mix([-width-.05,h-.33,.12],[-.075,mouthY-.06,.24],hold);
 if(mode==='agenda'&&t>.53&&t<.76){const despair=smooth(.52,.61)*(1-smooth(.69,.77));RGoal=mix(RGoal,[width+.025,headY+.04,.17],despair);}
 if(LGoal)reachArm(T,actor,left,LGoal,reach,roll);
 if(mode==='polish'&&left?.hand){
  // Keep the forearms low and bring the brush toward the real opposite hand.
  const nail=actor.worldToLocal(left.hand.getWorldPosition(new T.Vector3()));
  const stroke=Math.sin(t*82)*.018;
  RGoal=mix(RGoal,[Math.max(.055,nail.x+.15),nail.y+.055+.010*Math.cos(t*82),nail.z+.025+stroke],hold);
 }
 if(RGoal)reachArm(T,actor,right,RGoal,reach,-roll);
 const hand=(chain,fallback)=>chain?.hand?actor.worldToLocal(chain.hand.getWorldPosition(new T.Vector3())):new T.Vector3(...fallback);
 const L=hand(left,[-.14,h-.23,.31]),R=hand(right,[.14,h-.23,.31]);
 let show=t>.17&&t<.92&&!['sanitize','webcam'].includes(mode);
 const loose=mode==='puzzle';
 if(loose){show=t>.17&&t<.72;if(state.puzzlePart){state.puzzlePart.visible=!show;if(t>=.72&&!state.puzzlePlaced){state.puzzlePart.position.set(.103,.016,.055);state.puzzlePlaced=true;}}}
 // Hide only the item being handled. A jar or puzzle itself stays put
 // while one real candy / loose puzzle piece is taken from it.
 const take=state.source&&!['snack','puzzle','bonsai','sanitize','webcam'].includes(mode)&&show;
 if(take&&!state.sourceHeld){
  const source=state.source;state.sourceHeld=true;source.userData.heldCount=(source.userData.heldCount||0)+1;source.visible=false;
  if(mode==='polish'&&source.parent&&!source.userData.polishOpen){
   const open=personalModel(T,'polish','open');open.scale.copy(source.scale);open.rotation.copy(source.rotation);open.position.copy(source.position);
   open.position.y+=(open.userData.modelHeight-source.userData.modelHeight)*source.scale.y/2;
   source.parent.add(open);source.userData.polishOpen=open;
  }
 }
 if(!take&&state.sourceHeld){state.sourceHeld=false;const source=state.source;source.userData.heldCount=Math.max(0,(source.userData.heldCount||1)-1);if(!source.userData.heldCount){source.visible=true;source.userData.polishOpen?.removeFromParent();delete source.userData.polishOpen;}}
 const pos=(two?L.clone().add(R).multiplyScalar(.5):R.clone()).add(new T.Vector3(...offset));const from=new T.Vector3(...anchor);
 if(loose){pos.copy(R).add(new T.Vector3(0,.012,0));}
 else pos.lerpVectors(from,pos,Math.max(.05,lift));
 g.rotation.set(rx*lift,yaw*lift,rz*lift);const scale=mode==='snack'||mode==='bracelet'||loose?1:state.source?.scale.x??1;g.scale.setScalar(scale);
 if(mode==='headset'&&t>.36&&t<.83){
  const fit=new T.Vector3(face.x,face.y+.055,face.z-.105),handReach=L.clone().add(R).multiplyScalar(.5).distanceTo(fit);const wear=smooth(.36,.45)*(1-smooth(.75,.83))*(1-T.MathUtils.smoothstep(handReach,.23,.47));pos.lerp(fit,wear);g.scale.setScalar(T.MathUtils.lerp(scale,1.10,wear));g.rotation.set(0,0,.026*Math.sin(t*15)*wear);
 }
 if(mode==='bracelet'&&hold>.03){
  const wrist=L.clone();if(left?.fore){const elbow=actor.worldToLocal(left.fore.getWorldPosition(new T.Vector3()));const axis=wrist.clone().sub(elbow).normalize();wrist.addScaledVector(axis,-.026);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis);}pos.lerp(wrist,hold);g.scale.setScalar(1.02);
 }
 if(mode==='mask'&&hold>.04){const fit=new T.Vector3(face.x,face.y-.022,face.z+.068),handReach=L.clone().add(R).multiplyScalar(.5).distanceTo(fit),wear=hold*(1-T.MathUtils.smoothstep(handReach,.20,.43));pos.lerp(fit,wear*.82);g.scale.setScalar(T.MathUtils.lerp(scale,1.05,wear));g.rotation.y=0;}
 if(mode==='camera'||mode==='binoculars'){g.rotation.y=0;}
 if(mode==='polish'){
  const nail=L.clone().add(new T.Vector3(.012,.012,.035+Math.sin(t*82)*.018));
  const toward=nail.sub(R);if(toward.lengthSq()<1e-6)toward.set(-1,-.3,.1);toward.normalize();
  const tipDirection=new T.Vector3(0,-1,0).lerp(toward,hold).normalize();
  g.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),tipDirection);
  pos.copy(R).addScaledVector(tipDirection,.043*scale);
  pos.lerpVectors(from,pos,Math.max(.05,lift));
 }
 if(state.personalOpen){const opened=t>.39&&t<.75;state.personalOpen.visible=opened;state.personalClosed.visible=!opened;}
 if(state.personalFlash)state.personalFlash.visible=t>.51&&t<.55;
 if(state.waterDrops){const vertical=new T.Vector3(0,-1,0).applyQuaternion(g.quaternion.clone().invert());for(let i=0;i<state.waterDrops.length;i++){const drop=state.waterDrops[i],fall=((t*5+i/state.waterDrops.length)%1)*.18;drop.visible=hold>.7;drop.position.set(.112,.047,0).addScaledVector(vertical,fall);}}
 g.position.copy(pos);g.visible=show;shadowDirty=true;
}
function updateHeldProp(actor,action,moving,dt=0){
 const d=actor.userData,now=performance.now(),active=!moving&&GESTURES.includes(action);
 // Carla's seated rig already positions the arms on her lap. Generic standing
 // social IK used to pull her elbows and blouse apart during real dialogue.
 if(d.managerModel&&d.ambient?.seated&&(d.npc==='carla'?['talk','insult','defend','socialhug','shrug'].includes(action):action==='talk')){clearInteraction(actor);return;}

 if(!active){clearInteraction(actor);d.finishedInteraction=null;return;}
 let state=d.interaction;
 if(state&&(state.action!==action||state.zone!==zone)){clearInteraction(actor);state=null;}
 if(!state){
  if(d.finishedInteraction===action)return;
  state={action,target:remoteInteractionTarget(actor,action),zone,start:now,duration:INTERACTION_DURATION[action]||3200};d.interaction=state;
 }
 const t=T.MathUtils.clamp((now-state.start)/state.duration,0,1);
 if(t>=1){clearInteraction(actor);d.finishedInteraction=action;return;}
 const q=state.target;
 if(!state.initialized){
  state.initialized=true;state.source=q?.prop??null;
  if(state.source&&['mouse','printer'].includes(action))state.originalPose={position:new T.Vector3(...state.source.userData.home),quaternion:new T.Quaternion()};
  if(DESK_PROP_BY_ACTION[action])initPersonalInteraction(actor,state,DESK_PROP_BY_ACTION[action]);
  else if(CARRIED.has(action)||action==='wash')makeInteractionVisual(actor,state);
 }
 const arms=interactionArms(actor),left=arms.find(l=>l.side===-1),right=arms.find(l=>l.side===1);
 const shoulder=right?.upper?.getWorldPosition(new T.Vector3());const height=shoulder?actor.worldToLocal(shoulder.clone()).y:1.42;
 const home=state.source?.userData.home;
 const world=home?new T.Vector3(...home):q?.hit?new T.Vector3(q.hit.x,q.hit.y,q.hit.z):null;
 if(action==='type'&&state.source)world.y+=.024;
 if(action==='printer'&&world)world.y+=.19;
 const partner=state.partner??q?.actor??d.socialPartner;
 const anchor=partner?.parent&&action==='socialhug'?actor.worldToLocal(new T.Vector3(partner.position.x,partner.position.y+(partner.userData.aliceModel?.height??1.86)*.69,partner.position.z)).toArray():world?actor.worldToLocal(world.clone()).toArray():[0,height-.15,.42];
 const width=shoulder?Math.abs(actor.worldToLocal(shoulder.clone()).x):.22;
 if(DESK_PROP_BY_ACTION[action]){animatePersonalInteraction(actor,state,t,height,anchor,width,left,right);return;}
 // During a reply the player listens; the speaker makes only one small
 // open-hand beat. Keep the approved arm solver and all other actions intact.
 if(action==='talk'){
  const listener=speech?.actor&&speech.actor!==actor&&portraitView?.dialogue&&(actor===a||actor===portraitView.companion);
  if(listener||d.ambient?.seated||d.networkSeated)return;
  const beat=Math.pow(Math.sin(Math.PI*T.MathUtils.clamp((t-.18)/.60,0,1)),2);
  if(beat>.005)reachArm(T,actor,right,[width+.075,height-.28,.19],beat*.36,.08);
  return;
 }
 const pose=interactionPose(action,t,height,anchor,{width});
 if(pose.left)reachArm(T,actor,left,pose.left,pose.reachLeft??pose.reach,pose.rollLeft);
 if(pose.right)reachArm(T,actor,right,pose.right,pose.reachRight??pose.reach,pose.rollRight);
 const handLocal=(chain,out,fallback)=>{if(chain?.hand){chain.hand.getWorldPosition(out);actor.worldToLocal(out);}else out.set(...fallback);return out;};
 const L=handLocal(left,heldLeft,[-.17,height-.20,.35]),R=handLocal(right,heldRight,[.17,height-.20,.35]);
 const g=state.visual;
 if(pose.carry&&g){
  const show=action==='deliver'?t<.58:action==='pickup'?t>.16&&t<.88:t>.16&&t<.94;
  // Hide only the selected real piece; the rest of the magazines, cups,
  // furniture and the inventory remain untouched. Restore on any exit.
  const take=state.source&&['read','coffee','phone','umbrella','jacket'].includes(action)&&show;
  if(take&&!state.sourceHeld){state.sourceHeld=true;state.source.userData.heldCount=(state.source.userData.heldCount||0)+1;state.source.visible=false;}
  if(!take&&state.sourceHeld){state.sourceHeld=false;state.source.userData.heldCount=Math.max(0,(state.source.userData.heldCount||1)-1);if(!state.source.userData.heldCount)state.source.visible=true;}
  heldPosition.copy(pose.two?L.clone().add(R).multiplyScalar(.5):R);
  g.rotation.set(0,0,0);g.scale.setScalar(1);
  if(action==='read'||action==='search'){
   heldPosition.z+=.028;heldPosition.y+=.025;g.rotation.x=-.58*pose.lift;g.scale.setScalar(T.MathUtils.clamp(L.distanceTo(R)/.30,.72,1.15));if(state.closedBook){state.closedBook.visible=pose.lift<.69;state.openBook.visible=!state.closedBook.visible;}
  }else if(action==='coffee'){heldPosition.x-=.065;heldPosition.y+=.018;heldPosition.z+=.025;g.rotation.x=-.18*pose.lift;g.rotation.z=-.10*pose.lift;}
  else if(action==='phone'){heldPosition.x-=.025;g.rotation.z=Math.PI/2*pose.lift;}
  else if(action==='umbrella'){heldPosition.y-=.26;g.rotation.z=.13*Math.sin(t*18);}
  else if(action==='jacket'){heldPosition.y-=.19;g.scale.setScalar(.85);}
  else if(action==='paper'&&t>.46){const u=pose.toss,launch=state.throwFrom??(state.throwFrom=R.clone()),destination=new T.Vector3(...anchor);heldPosition.lerpVectors(launch,destination,u);heldPosition.y+=.55*Math.sin(u*Math.PI);g.rotation.set(t*9,t*8,t*10);}
  else if(action==='pickup'||action==='deliver'){heldPosition.y+=.045;heldPosition.z+=.03;}
  const transfer=action==='deliver'?1-pose.lift:pose.lift;
  if(state.source&&action!=='paper'){const real=new T.Vector3(...anchor);heldPosition.lerpVectors(real,heldPosition,Math.max(.03,transfer));}
  g.position.copy(heldPosition);g.visible=show&&!(action==='paper'&&t>.81);shadowDirty=true;
 }else if(action==='wash'&&g){
  g.visible=t>.12&&t<.92;g.position.set(anchor[0],anchor[1]+.20,anchor[2]);
  for(let i=0;i<g.children.length;i++){const p=(t*8+i/7)%1;g.children[i].position.set(Math.sin(i*2.7)*.035,-p*.23,Math.cos(i*2.7)*.024);}shadowDirty=true;
 }
 if(state.source&&state.originalPose){
  state.source.position.copy(state.originalPose.position);state.source.quaternion.copy(state.originalPose.quaternion);
  if(action==='mouse'){const v=new T.Vector3(.018*Math.sin(t*17)*pose.reach,0,.018*Math.cos(t*13)*pose.reach);v.applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y);state.source.position.add(v);}
  if(action==='printer')state.source.rotateZ(.018*Math.sin(t*28)*pose.reach);
  shadowDirty=true;
 }
}
function animateActor(actor,moving,dt,action=''){
 const d=actor.userData;
 if(d.lastRenderedModel!==d.aliceModel){d.lastRenderedModel=d.aliceModel;shadowDirty=true;}
 // Local walking and seat transitions retain full update frequency; distant
 // peers and idle poses do not need to resolve full IK every display refresh.
 let interval=actor===a?(moving||action==='sit'&&seatTransfer?0:1/30):(moving?1/30:1/16);
 if(performanceTier===0&&actor!==a)interval=Math.max(interval,1/20);
 if(d.cleaner)interval=0;else if(d.stage){const engaged=d.socialUntil>performance.now()||d.socialPartner||portraitView?.companion===actor;interval=engaged?1/30:actorInView(actor)?(crowdPressure?1/20:1/25):1/10;}
 const stagger=!cinematic&&actor!==a&&!d.stage&&!d.cleaner&&!d.socialPartner&&(!action||action==='sit');
 if(stagger){
  const visible=actorInView(actor),near=Math.hypot(actor.position.x-a.position.x,actor.position.z-a.position.z)<3.2;
  if(!visible&&!near)interval=Math.max(interval,crowdPressure?groupPolicy.peerDistant:.25);else if(crowdPressure)interval=Math.max(interval,moving?groupPolicy.peerMoving:groupPolicy.peerIdle);
  if(visible&&!d.poseWasVisible){d.poseDeadline=0;d.poseJustVisible=true;}d.poseWasVisible=visible;
 }
 const now=performance.now(),same=d.previousPoseAction===action&&d.previousMoving===moving;d.poseElapsed=(d.poseElapsed||0)+dt;
 if(stagger&&interval>0){
  const phase=.45+.55*(actor.id%7)/7;
  if(same&&d.poseDeadline!==undefined&&now<d.poseDeadline&&d.poseElapsed<interval*1.65)return false;
  // Spread simultaneous remote IK/mixer work across frames. Never delay a
  // new pose, a nearby dialogue or an actor that has just entered the view.
  if(crowdPressure&&d.networkMoving!==undefined&&!peerPoseBudget.take({urgent:!same||d.poseJustVisible||gazingActors.has(actor),elapsed:d.poseElapsed,moving}))return false;
  d.poseJustVisible=false;d.poseDeadline=now+interval*1000*(same?1:phase);
 }else{delete d.poseDeadline;if(same&&d.poseElapsed<interval)return false;}
 d.fallbackGaze?.reset();dt=Math.min(.18,d.poseElapsed);d.poseElapsed=0;d.previousPoseAction=action;d.previousMoving=moving;
 let seat=null;if(action==='sit'){if(actor===a&&seated?.seat)seat=seated.seat;else if(d.cachedSeatZone===zone&&d.cachedSeat)seat=d.cachedSeat;else{let best=Infinity;for(const q of targets)if(q.type==='seat'){const dist=Math.hypot(q.sx-actor.position.x,q.sz-actor.position.z);if(dist<best){best=dist;seat=q}}d.cachedSeat=seat;d.cachedSeatZone=zone;}}else d.cachedSeat=null;

 if(d.aliceModel){const profile=seat?seatProfile(seat):undefined;d.aliceModel.update(moving,dt,action,groundAt(actor.position.x,actor.position.z),profile?.height??.59,groundAt,profile);for(const l of d.limbs){const f=d.aliceModel.contacts.find(f=>f.side===l.side);if(f)footContact(actor,l,f.forward,f.ground??footGround(actor,l.side,f.forward+.06),f.lift,f.x);}actorGroundShadow(actor);updateHeldProp(actor,action,moving,dt);return true;}const k=1-Math.exp(-dt*12);d.stride=T.MathUtils.lerp(d.stride,moving&&action!=='sit'?1:0,k);
 if(moving)d.phase+=dt*11.5;else if(d.stride<.015)d.stride=0;
 for(const l of d.limbs){l.foot.scale.y=1;if(!moving&&GESTURES.includes(action)){l.arm.rotation.set(-.08,0,l.side*.095);l.elbow?.rotation.set(-.18,0,0);l.hand?.rotation.set(0,0,0);continue;}const swing=-l.side*Math.cos(d.phase)*.24*d.stride;l.arm.rotation.x=T.MathUtils.lerp(l.arm.rotation.x,-.025+swing,k);l.arm.rotation.z=T.MathUtils.lerp(l.arm.rotation.z,l.side*.055,k);l.arm.rotation.y=T.MathUtils.lerp(l.arm.rotation.y,0,k);if(l.elbow){l.elbow.rotation.x=T.MathUtils.lerp(l.elbow.rotation.x,-.12-.10*d.stride*(.5+.5*Math.cos(d.phase+l.side*.2)),k);l.elbow.rotation.y=T.MathUtils.lerp(l.elbow.rotation.y,0,k);l.elbow.rotation.z=T.MathUtils.lerp(l.elbow.rotation.z,0,k);}}
 if(action==='sit'){
  const seat=targets.find(q=>q.type==='seat'&&Math.hypot(q.sx-actor.position.x,q.sz-actor.position.z)<.22);
  poseSeated(actor,seatProfile(seat).height);
 }else if(d.manager){poseSeated(actor,d.ambient.seatHeight);}else if(!moving&&action==='dance'){d.phase+=dt*8;groundActor(actor,.3);}else groundActor(actor,d.stride);
 if(!moving&&action==='kicknpc'){const t=(performance.now()-(d.interaction?.start??performance.now()))/INTERACTION_DURATION.kicknpc;const l=d.limbs.find(q=>q.side===1);const wind=Math.sin(Math.PI*T.MathUtils.clamp(t/.34,0,1)),hit=Math.sin(Math.PI*T.MathUtils.clamp((t-.18)/.55,0,1));if(l){const mate=d.socialPartner;const limit=mate?Math.max(.05,Math.hypot(mate.position.x-actor.position.x,mate.position.z-actor.position.z)-(mate.userData.kickTarget?.depth??.23)-.19):.55;const safeAngle=Math.asin(T.MathUtils.clamp(limit/.70,0,.98));l.leg.rotation.x=-.28*wind-safeAngle*hit;l.shin.rotation.x=.70*wind+.12*hit;l.foot.rotation.x=.13*hit;}}
 updateHeldProp(actor,action,moving,dt);return true;
}

function valid(x,z,planning=false){const b=bounds(),inside=Math.abs(x)<b.x-.45&&Math.abs(z)<b.z-.50;return (inside||!!passAt(x,z))&&!obs.some(o=>!(planning&&o===conferenceBlock)&&Math.abs(x-o.x)<o.w/2+.24&&Math.abs(z-o.z)<o.d/2+.24)}
function enterZone(to,x=0,z=5.95,heading=Math.PI){hideSocialMenu();hideObjectChoices();socialState=null;clearInteraction(a);seatTransfer=null;pendingDoor=null;autoDoor=null;doorCrossedAt=-Infinity;action='';actionUntil=0;finishInteractionView();activateRoom(to);const b=bounds();a.position.set(T.MathUtils.clamp(x,-b.x+.55,b.x-.55),0,T.MathUtils.clamp(z,-b.z+.55,b.z-.55));a.rotation.y=heading;resetJoy();ready=false;seated=null;path=[];target=null;followCamera(0,true);renderUI()}
function recoverDoor(d,error){
 pendingDoor=null;autoDoor=null;path=[];target=null;doorCrossedAt=performance.now();
 const safe=doorwaySpawn(d,a.position.x,a.position.z,(x,z)=>valid(x,z));
 if(safe){a.position.x=safe.x;a.position.z=safe.z;}
 if(error)console.warn('Door passage recovered:',d.id,error);
 resetJoy();keys={};keyYaw=null;followCamera(0,true);toast('Passaggio non disponibile. Riprova.');
}
function crossDoor(d){
 hideObjectChoices();
 if(pendingDoor||cinematic||modal||performance.now()-doorCrossedAt<220)return false;
 const from=zone;
 if(!roomCache.has(d.to)){
  const pending={from,d};pendingDoor=pending;autoDoor=null;path=[];target=null;
  const safe=doorwaySpawn(d,a.position.x,a.position.z,(x,z)=>valid(x,z));
  if(safe){a.position.x=safe.x;a.position.z=safe.z;}
  toast('Caricamento stanza…');
  // Paint the loading feedback first, then build at most one room. Always
  // release the movement lock even if an asset or room fails to load.
  setTimeout(()=>{
   if(pendingDoor!==pending)return;
   try{if(zone!==from||modal||cinematic)return;ensureRoom(d.to);pendingDoor=null;crossDoor(d);}
   catch(e){recoverDoor(d,e);}
   finally{if(pendingDoor===pending)pendingDoor=null;}
  },55);
  return false;
 }
 const tr=doorTransform(from,d),pos=tr.map(a.position),heading=wrapAngle(a.rotation.y+tr.angle);
 const dst=roomCache.get(d.to),[w,depth]=ROOM_SIZES[d.to];
 const safe=doorwaySpawn(tr.back,pos.x,pos.z,(x,z)=>Math.abs(x)<w/2-.45&&Math.abs(z)<depth/2-.50&&!dst.obs.some(o=>Math.abs(x-o.x)<o.w/2+.24&&Math.abs(z-o.z)<o.d/2+.24));
 if(!safe){recoverDoor(d,new Error('No safe floor at destination'));return false;}
 clearInteraction(a);seatTransfer=null;action='';actionUntil=0;finishInteractionView();
 try{activateRoom(d.to);}catch(e){recoverDoor(d,e);return false;}
 a.position.set(safe.x,0,safe.z);a.rotation.y=heading;doorCrossedAt=performance.now();pendingDoor=null;autoDoor=null;
 cameraTransition=null;cameraEntry=null;chaseAssist=null;mobileChasePose=null;
 cameraAnchorX=safe.x;cameraAnchorZ=safe.z;cameraYaw=wrapAngle(cameraYaw+tr.angle);viewYaw=wrapAngle(viewYaw+tr.angle);
 if(mobileRender){mobileCameraYaw=wrapAngle(mobileCameraYaw+tr.angle);mobileYawTarget=wrapAngle(mobileYawTarget+tr.angle);}
 if(desktopHold)resetJoy();else if(joyYaw!==null)joyYaw=wrapAngle(joyYaw+tr.angle);if(keyYaw!==null)keyYaw=wrapAngle(keyYaw+tr.angle);
 ready=false;seated=null;path=[];target=null;followCamera(0,true);
 renderUI();sync();return true;
}
function assistDoorDirection(x,z){
 for(const d of OFFICE_DOORS[zone]){
  const n=doorOut(d),k=doorCoordinates(d,a.position.x,a.position.z);
  if(k.depth< -1.15||k.depth>.10||Math.abs(k.lateral)>.88||x*n.x+z*n.z<.45)continue;
  const shift=T.MathUtils.clamp(-k.lateral*.85,-.55,.55),nx=x+n.z*shift,nz=z-n.x*shift,l=Math.hypot(nx,nz);
  if(l>0)return {x:nx/l,z:nz/l};
 }
 return {x,z};
}
function distance(q){return Math.hypot(q.x-a.position.x,q.z-a.position.z)}
function go(q){
 if(!q||modal||pendingDoor||cinematic||!isActiveTarget(q))return;if(portraitView?.kind==='interaction'&&portraitView.target===q&&performance.now()<portraitView.expiresAt)return;if(seated){stand();if(seatTransfer)seatTransfer.after=q;return;}if(seatTransfer){seatTransfer.after=q;return;}
 ready=false;action='';actionUntil=0;finishInteractionView();path=[];target=null;autoDoor=null;stuckRoute=0;
 if(q.roaming){if(distance(q)<=RABBIT_CAPTURE_RADIUS)use(q);else toast('Avvicinati al coniglietto e toccalo!');return;}
 if(q.personal&&q.desk){
  const stance=deskStance(q.desk,q.prop?.position??q.hit,(x,z)=>valid(x,z,true),()=>true,a.position);
  if(!stance){toast('Avvicinati davanti alla scrivania.');return;}
  q.x=stance.x;q.z=stance.z;
 }
 if(distance(q)<(q.gesture==='kicknpc'?.10:q.type==='door'?.55:q.precise?.28:1.15)&&q.type!=='walk'&&(!q.personal||!q.desk||isDeskFront(q.desk,a.position))){use(q);return}
 const route=q.personal&&q.desk?deskApproachRoute(a.position,q,q.desk,(x,z)=>valid(x,z,true),planWalk):planWalk(q);if(!route||q.personal&&(!route.length||Math.hypot(route.at(-1).x-q.x,route.at(-1).z-q.z)>.30)){toast('Il passaggio è bloccato.');return;}path=route;
 target=path.length?q:null;if(!path.length&&q.type!=='walk'&&distance(q)<(q.precise?.38:1.5))use(q);
}
function planWalk(q,origin=a.position){ const direct=(u,v)=>{const n=Math.max(1,Math.ceil(Math.hypot(v.x-u.x,v.z-u.z)/.12));for(let i=1;i<=n;i++){const f=i/n;if(!valid(u.x+(v.x-u.x)*f,u.z+(v.z-u.z)*f,true))return false}return true};
 if(direct(origin,q))return [{x:q.x,z:q.z}];
 const step=.5,N=40,M=34,cell=(x,z)=>Math.max(0,Math.min(N-1,Math.floor((x+10)/step)))+N*Math.max(0,Math.min(M-1,Math.floor((z+8.5)/step))),p=i=>({x:(i%N+.5)*step-10,z:(Math.floor(i/N)+.5)*step-8.5});
 const checked=new Int8Array(N*M),clear=i=>{if(checked[i])return checked[i]===1;const v=p(i),ok=valid(v.x,v.z,true);checked[i]=ok?1:-1;return ok};
 const start=cell(origin.x,origin.z);let goal=cell(q.x,q.z);
 if(!clear(goal)){let best=Infinity;for(let i=0;i<N*M;i++)if(clear(i)){const v=p(i),d=Math.hypot(v.x-q.x,v.z-q.z);if(d<best){best=d;goal=i}}}
 if(!clear(goal))return null;
 const dest=p(goal),h=i=>{const v=p(i);return Math.hypot(v.x-dest.x,v.z-dest.z)},open=[start],came=new Map(),cost=new Map([[start,0]]),seen=new Set();let found=false;
 while(open.length){open.sort((a,b)=>cost.get(b)+h(b)-cost.get(a)-h(a));const i=open.pop();if(i===goal){found=true;break}if(seen.has(i))continue;seen.add(i);const ix=i%N,iz=Math.floor(i/N);
  for(const dx of [-1,0,1])for(const dz of [-1,0,1]){if(!dx&&!dz)continue;const nx=ix+dx,nz=iz+dz,j=nx+N*nz;if(nx<0||nx>=N||nz<0||nz>=M||!clear(j)||seen.has(j)||dx&&dz&&(!clear(i+dx)||!clear(i+dz*N)))continue;const n=cost.get(i)+Math.hypot(dx,dz);if(n<(cost.get(j)??Infinity)){cost.set(j,n);came.set(j,i);open.push(j)}}
 }
 if(!found)return null;
 let nodes=[];for(let i=goal;i!==start&&came.has(i);i=came.get(i))nodes.unshift(p(i));if(direct(nodes.at(-1)||origin,q))nodes.push(q);
 const route=[];let from=origin;while(nodes.length){let k=nodes.length-1;while(k>0&&!direct(from,nodes[k]))k--;if(!direct(from,nodes[k]))break;from=nodes[k];route.push(from);nodes.splice(0,k+1)}
 return route;
}
let seatTransfer=null;
function beginSeatTransfer(x,z,yaw,duration,kind){
 seatTransfer={x,z,yaw,duration,kind,u:0,fromX:a.position.x,fromZ:a.position.z,fromYaw:a.rotation.y,after:null};
}
function advanceSeatTransfer(dt){
 if(!seatTransfer)return;
 const m=seatTransfer;m.u=Math.min(1,m.u+dt/m.duration);const w=m.u*m.u*(3-2*m.u);
 a.position.x=T.MathUtils.lerp(m.fromX,m.x,w);a.position.z=T.MathUtils.lerp(m.fromZ,m.z,w);
 a.rotation.y=m.fromYaw+Math.atan2(Math.sin(m.yaw-m.fromYaw),Math.cos(m.yaw-m.fromYaw))*w;
 if(m.u===1){const next=m.after;seatTransfer=null;if(next)go(next);}
}
function stand(){if(!seated)return;const old=seated;seated=null;action='';actionUntil=0;beginSeatTransfer(old.x,old.z,a.rotation.y,.66,'stand');if(portraitView?.kind==='interaction')finishInteractionView();else endPortraitView()}
let action='',actionUntil=0;
function playGesture(name,message,duration=3200,q=null){
 if(seated||cinematic)return;if(socialState?.partner?.userData.npc)socialState.partner.userData.socialUntil=.1;socialState=null;hideSocialMenu();hideObjectChoices();path=[];target=null;ready=false;clearInteraction(a);a.userData.finishedInteraction=null;duration=INTERACTION_DURATION[name]||duration;action=name;actionUntil=performance.now()+duration;a.userData.interaction={action:name,target:q,zone,start:performance.now(),duration};
 beginInteractionView(q,false,actionUntil);
 const start=performance.now();actionUntil=start+duration;
 if(a.userData.interaction?.action===name)a.userData.interaction.start=start;
 if(portraitView?.kind==='interaction')portraitView.expiresAt=actionUntil;
 if(message)toast(message);shadowDirty=true;
}
function use(q){
 if(!q||modal||cinematic||pendingDoor||!isActiveTarget(q)||seatTransfer&&seatTransfer.kind==='stand')return;
 if(q.type==='door'){if(q.d){path=[];target=null;autoDoor={from:zone,d:q.d,started:performance.now()};}return;}
 if(q.type==='conference'||portraitView?.kind==='interaction'&&portraitView.target===q&&performance.now()<portraitView.expiresAt)return;
 if(q.precise&&distance(q)>.38||q.personal&&q.desk&&!isDeskFront(q.desk,a.position)){go(q);return;}
 if(q.type==='mission-notice'||q.type==='mission-clue'){readMissionNote(q);return;}
 if(q.type==='collect'){collectObject(q.item,q);return;}
 if(q.type==='salary'||q.type==='delivery'){carla(q);return;}
 if(q.type==='social'){performSocial(q);return;}
 if(q.type==='second'){pressSecond(q);return;}
 if(q.type==='seat'){if(seatTransfer)return;path=[];target=null;seated={x:q.x,z:q.z,seat:q};beginSeatTransfer(q.sx,q.sz,q.heading??Math.PI,.78,'sit');action='sit';actionUntil=0;beginInteractionView(q,true);toast('Ti sei seduta. Muoviti per alzarti.');return;}
 if(q.type==='coffee'){playGesture('coffee','Pausa caffè!',3500,q);return;}
 if(q.type==='gesture'){playGesture(q.gesture,q.message,3200,q);return;}
 action='';actionUntil=0;beginInteractionView(q);toast(q.message||q.name);
}

let speech=null;
function speak(actor,name,line){
 if(speech?.actor)delete speech.actor.userData.speechAngry;
 if(actor?.userData.npc==='pau'&&line.toLowerCase().includes('sofia'))actor.userData.speechAngry=true;
 const bubble=$('speechBubble');speech={actor,name,until:performance.now()+Math.min(8000,Math.max(3600,line.length*65)),next:0};
 if(cinematic&&name==='Carla')speech.until=performance.now()+(cinematic.tinyLine?5800:cinematic.phase==='small'?3800:5200);
 bubble.dataset.speaker=actor?.userData.npc||name.toLowerCase();
 const yelling=actor?.userData.npc==='pau'&&cinematic?.phase==='pau'&&cinematic.pauLine;
 bubble.dataset.tone=yelling?'shout':actor?.userData.speechAngry?'angry':'normal';
 $('speechName').textContent=name;$('speechText').textContent=yelling?line.toUpperCase():line;bubble.hidden=false;
 $('toast').classList.remove('show');updateSpeech(performance.now());
}
function clearSpeech(){
 if(speech?.actor)delete speech.actor.userData.speechAngry;
 speech=null;$('speechBubble').hidden=true;
}
function updateSpeech(now){
 if(!speech)return;
 // Ambient conference text vanishes immediately when you leave the group.
 if(now>=speech.until||modal||speech.ambientMeeting&&!nearMeeting()){clearSpeech();return;}
 if(now<speech.next)return;speech.next=now+120;
 const bubble=$('speechBubble');if(document.body.classList.contains('conversation-shot')){
  const controls=['conversationClose','quickMute'].map(id=>$(id)).filter(el=>el&&!el.hidden&&el.offsetWidth);
  const controlBottom=Math.max(50,...controls.map(el=>el.getBoundingClientRect().bottom));
  bubble.style.left='50%';bubble.style.top=(controlBottom+8)+'px';return;
 }
 const w=bubble.offsetWidth,h=bubble.offsetHeight,W=innerWidth,H=innerHeight;
 if(!w||!h)return;
 const controls=['hud','toolbar','replayScene'].map(id=>{const el=$(id);if(!el||el.hidden||!el.offsetWidth)return null;const p=el.getBoundingClientRect();return {x:p.left,y:p.top,w:p.width,h:p.height};}).filter(Boolean);
 const rect=dialogueDock({W,H,w,h,controls,margin:10});
 bubble.style.left=(rect.x+w/2)+'px';bubble.style.top=rect.y+'px';
}

function toast(t){
 const match=/^([^:]+): «([^»]+)»(?:.*)$/.exec(t);
 if(match){const [,name,line]=match,id=name==='Pau'?'pau':Object.keys(NPC_NAMES).find(k=>NPC_NAMES[k]===name);
  if(id){const active=cinematic?.phase==='pau'?cinematic.state.group:cinematic?.old??roomGroup;
   const actor=active?.userData.managerNpc?.userData.npc===id?active.userData.managerNpc:ambientPeople.find(n=>n.userData.npc===id);
   if(actor?.parent&&active?.visible&&id==='pau'&&line.toLowerCase().includes('sofia'))npcExpression(actor,true,true,performance.now()/1000);
   speak(actor,name==='Pau'?'Pau':name,line);return;}}
 $('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),Math.min(5200,Math.max(2800,t.length*46)))}
let lobbyPreview=null;
function stopLobbyPreview(){const previous=lobbyPreview;lobbyPreview=null;previous?.dispose();}
let modal=false;function show(html,wide=false){if(portraitView?.dialogue){updateActionLifecycle(performance.now(),true);finishInteractionView();}stopLobbyPreview();stopMartaMutter();hideSocialMenu();hideObjectChoices();clearSpeech();$('selfActions').hidden=true;modal=true;updateReplayControl();keys={};keyYaw=null;resetJoy();path=[];target=null;autoDoor=null;pendingDoor=null;if(seatTransfer)seatTransfer.after=null;worldPointers.clear();pinch=null;skipTap=true;$('dialog').className='dialog'+(wide?' wide':'');$('dialog').innerHTML=html;$('modal').hidden=false}function close(){stopLobbyPreview();modal=false;$('modal').hidden=true;$('dialog').innerHTML='';updateReplayControl()}function on(id,fn){$(id)?.addEventListener('click',fn)}
function readMissionNote(q){
 if(q.type==='mission-notice'){
  show('<section class="mission-paper board-letter"><div class="paper-kicker">Messaggio sulla lavagna</div><h2>'+htmlText(CARLA_NOTICE.title)+'</h2>'+CARLA_NOTICE.paragraphs.map(p=>'<p>'+htmlText(p)+'</p>').join('')+'<p class="paper-signature">'+htmlText(CARLA_NOTICE.signature)+'</p><div class="buttons"><button id="noteClose">Ho letto</button></div></section>');
  $('dialog').classList.add('note-dialog');on('noteClose',async()=>{
   if(mode==='online'&&!roomBoardRead){
    const button=$('noteClose');button.disabled=true;
    try{const data=await sync({readCarlaNotice:true},true);if(!data||!roomBoardRead)throw Error('Lettura non sincronizzata. Riprova.');}
    catch(e){if($('noteClose')===button){button.disabled=false;toast(e.message);}return;}
   }else if(mode!=='online')recordNoteRead();
   close();
  });return;
 }
 if(!missionNoteProgress().board)return;
 const owner=q.owner,r=roles[owner];if(!r)return;
 const allowed=noteCanRead(mode,role,owner);
 if(allowed&&(mode==='solo'||owner===role))recordNoteRead(owner);
 const body=DESK_CLUES[owner];
 show('<section class="mission-paper desk-letter" style="--note-accent:'+DIVE_DESK_THEMES[owner].accent+'"><div class="paper-kicker">Post-it</div><h2>Per '+htmlText(r.name)+'</h2><p>'+htmlText(body)+'</p>'+(allowed?'<p class="paper-signature">Carla</p>':'')+'<div class="buttons"><button id="noteClose">'+(allowed?'Ho letto':'Chiudi')+'</button></div></section>');
 $('dialog').classList.add('note-dialog');on('noteClose',close);
}

function persist(){if(mode==='solo'){soloDone={...done};soloPicked={...picked};soloPressed=pressed;soloSecond=second;soloSalaryAt=second?(salaryAt||Date.now()):0;localStorage.setItem('diva3d-objects-v1',JSON.stringify({done:soloDone,picked:soloPicked,pressed,second,salaryAt:soloSalaryAt,finaleRow:soloFinaleRow}));}}
function count(){return R.filter(q=>done[q.id]).length}
const voice=makeOfficeVoice({identity:()=>({room,player:playerId,token,role,joined,online:mode==='online'&&joined}),notify:toast});
// Output mute is entirely separate from microphone transmission.
let listen=true,audioMuted=false;
const quickMute=$('quickMute');
function applyAudioOutput(){
 setGameAudioMuted(audioMuted);cinematic?.officialIntro?.setMuted(audioMuted);if(cinematic?.sofiaFallbackAudio)cinematic.sofiaFallbackAudio.muted=audioMuted;if(audioMuted)stopStoryVoice();if($('finalFilmVideo'))$('finalFilmVideo').muted=audioMuted;
 voice.setListening(listen&&!audioMuted);
 quickMute.hidden=!joined;
 quickMute.setAttribute('aria-pressed',String(audioMuted));
 quickMute.title=audioMuted?'Riattiva audio':'Silenzia audio';
 quickMute.setAttribute('aria-label',quickMute.title);
}
$('listen').onclick=()=>{listen=!listen;$('listen').textContent=listen?'Disattiva ascolto':'Riattiva ascolto';applyAudioOutput();};
quickMute.onclick=()=>{audioMuted=!audioMuted;applyAudioOutput();};

let hudSignature='';
function renderUI(){
 const signature=JSON.stringify([mode,room,joined,connected,role,pressed,second,R.map(q=>[!!picked[q.id],!!done[q.id]]),others.map(o=>o.role).sort(),missionNoteProgress(),testState]);
 if(signature===hudSignature)return;hudSignature=signature;voice.refresh();applyAudioOutput();updateMissionVisuals();$('listen').hidden=!voice.active;
 document.body.classList.toggle('test-room',testRoomEnabled());document.body.classList.toggle('in-lobby',!joined);
 const status=$('roomConnection');status.dataset.connected=String(joined&&connected);status.title=connected?'Connessa alla stanza':'Connessione in corso';status.setAttribute('aria-label',status.title);
 updateReplayControl();
}
async function api(extra={}){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6000);
 try{const res=await fetch('/api/room',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({room,player:playerId,token,role,zone,x:(cinematic?.localPos.x??a.position.x)+10,y:(cinematic?.localPos.z??a.position.z)+8.55,heading:cinematic?.localYaw??a.rotation.y,action:cinematic?.kind==='finale'?'sit':cinematic?.preview?cinematic.previewNetworkAction:ready?'ready':socialState&&action===socialState.gesture?encodeSocial(action,socialState.partner?.userData.role):action,...extra})});let data;try{data=await res.json()}catch{throw Error('Servizio multiplayer non ancora disponibile.')}if(!res.ok)throw Error(data.error||'Errore di connessione.');return data}finally{clearTimeout(timeout)}
}
async function sync(extra={},force=false){
 if(mode!=='online'||!joined&&!force)return;
 const syncingRoom=room,syncingRole=role,syncingSession=sessionEpoch;
 const current=()=>syncingSession===sessionEpoch&&syncingRoom===room&&syncingRole===role&&mode==='online';
 if(busy){if(!force)return;while(busy){await new Promise(r=>setTimeout(r,60));if(!current())return;}}
 if(!current())return;busy=true;const start=performance.now();
 try{
  const data=await api(extra);if(!current())return;
  const received=performance.now();lastRoomLatency=received-start;lastRoomError='';connected=true;
  const prevTest=testState,prevSalary=salaryAt,prevFinale=finaleState?.startAt;
  testState=isTestRoom(room)?data.test??null:null;
  if(testState){let seen=null;try{seen=localStorage.getItem('diva-test-generation-v1');}catch{}
   if((prevTest&&testState.generation!==prevTest.generation)||(!prevTest&&seen!==null&&Number(seen)!==testState.generation)||(!prevTest&&seen===null&&testState.generation>0))applyRoomTestReset();
   try{localStorage.setItem('diva-test-generation-v1',String(testState.generation));}catch{}
  }
  if(Number.isFinite(data.serverNow))finaleClock={server:data.serverNow,received};
  salaryAt=data.salaryAt??null;finaleState=data.finale??null;
  if(testState&&(salaryAt!==prevSalary||finaleState?.startAt!==prevFinale)){
   if(cinematic?.kind==='finale'&&finaleState?.startAt!==prevFinale){finishRelaxFinale();}
   stopStoryVoice();storyVoiceKey='';finalePlayed=false;
  }
  others=data.players.filter(o=>o.player_id!==playerId).map(o=>{const old=others.find(p=>p.player_id===o.player_id);return {...o,received,travelMs:old&&old.zone===o.zone?Math.max(350,Math.min(1300,received-(old.received??received-800))):0}});
  roomBoardRead=boardReadInRoom(data.done);roomBoardAt=Number(data.done.find(q=>q.task==='notice:carla')?.created)||0;
   picked=Object.fromEntries(data.done.filter(q=>q.task.startsWith('obj:')).map(q=>[q.task.slice(4),true]));done=Object.fromEntries(data.done.filter(q=>q.task.startsWith('delivery:')).map(q=>[q.task.slice(9),true]));
  const was=pressed,wasSecond=second;pressed=data.done.some(q=>q.task==='salary:button');second=data.done.some(q=>q.task==='salary:second');
  renderUI();
  if(pressed&&!was&&joined&&!sceneSeen&&!(testState&&second))startPauScene();
  if(testState&&second)sceneSeen=true;
  if(second&&!wasSecond&&joined&&!cinematic){hudSignature='';renderUI();}
  if($('testDiagnostics'))renderTestDiagnostics();return data;
 }catch(e){if(current()){lastRoomError=e.message;connected=false;renderUI();if($('testDiagnostics'))renderTestDiagnostics();if(force)throw e;}}
 finally{busy=false;}
}
let sessionEpoch=0,roomJoinPending=false;
async function leave(){
 sessionEpoch++;resetFinaleRuntime();resetSalaryCelebration();voice.stop();const wasOnline=mode==='online'&&joined;joined=false;
 if(wasOnline){while(busy)await new Promise(r=>setTimeout(r,60));try{await api({leave:true})}catch{}}
 roomBoardRead=false;others=[];for(const b of parkedRemote.values())releaseActor(b);parkedRemote.clear();connected=false;testState=null;lastRoomLatency=null;lastRoomError='';resetPauDamage();
}
function lobby(){
 let selected=role;
 show(crewLobbyMarkup(R,selected,joined,room),true);
 $('dialog').classList.add('crew-dialog');
 lobbyPreview=mountCrewLobby(T,{renderer:r,root:$('dialog'),roles:R,initialRole:selected,onSelect:id=>{selected=id;},onRestore:()=>{
  r.setPixelRatio(renderRatio);r.setSize(innerWidth,innerHeight);r.setViewport(0,0,innerWidth,innerHeight);r.setScissorTest(false);
  shadowDirty=true;lastFrameDraw=-Infinity;
 }});
 on('cancel',()=>{if(!roomJoinPending)close();});on('leaveRoom',async()=>{if(roomJoinPending)return;roomJoinPending=true;try{await leave();room='';picked={};done={};pressed=second=sceneSeen=false;hudSignature='';renderUI();lobby();}finally{roomJoinPending=false;}});
 const join=async()=>{
  const input=$('roomInput'),button=$('join');if(!input||!button||button.disabled)return;
  const value=input.value.trim().toUpperCase();if(!validRoom(value)){$('lobbyFeedback').textContent='Inserisci un codice stanza valido.';input.focus();return;}
  const chosen=selected;button.disabled=true;lobbyPreview?.setDisabled(true);roomJoinPending=true;for(const id of ['cancel','leaveRoom'])if($(id))$(id).disabled=true;$('lobbyFeedback').textContent='Connessione alla stanza…';
  try{
   await leave();mode='online';room=value;done={};picked={};pressed=false;second=false;sceneSeen=false;
   setRole(chosen);enterZone('dive',0,5.05);setZoom(START_ZOOM);
   $('lobbyFeedback').textContent='Caricamento dell’avatar aggiornato…';
   try{await ensureActorRig(a);}catch(err){console.warn(err);throw Error('Avatar aggiornato non disponibile. Riprova tra poco.');}
   $('lobbyFeedback').textContent='Connessione alla stanza…';
   await sync({join:true},true);sceneSeen=pressed;joined=true;hudSignature='';close();renderUI();toast('Sei entrata in ufficio!');
  }catch(e){
   joined=false;connected=false;testState=null;roomBoardRead=false;done={};picked={};pressed=second=sceneSeen=false;others=[];hudSignature='';renderUI();
   if($('lobbyFeedback'))$('lobbyFeedback').textContent=e.message;if($('join'))$('join').disabled=false;lobbyPreview?.setDisabled(false);
  }finally{roomJoinPending=false;for(const id of ['cancel','leaveRoom'])if($(id))$(id).disabled=false;}
 };
 $('crewJoinForm').addEventListener('submit',e=>{e.preventDefault();join();});
}
function applyRoomTestReset(){
 // A reset generation belongs exclusively to PROVA and reaches every client
 // on its next heartbeat, including clients that are viewing a scene.
 pressed=second=sceneSeen=false;done={};picked={};roomBoardRead=false;
 if(cinematic?.kind==='finale')finishRelaxFinale();
 else if(cinematic){cinematic.preview=true;cinematic.previewPressed=true;finishPauScene();}
 resetFinaleRuntime();resetPauDamage();resetSalaryCelebration();
 for(const key of Object.keys(notesRead))if(key.startsWith('room:PROVA:'))delete notesRead[key];
 try{localStorage.setItem('diva3d-notes-v1',JSON.stringify(notesRead));}catch{}
 if(joined){enterZone('dive',X(TEST_STAGES.dive.spawn[0]),Z(TEST_STAGES.dive.spawn[1]));setZoom(START_ZOOM);}
 hudSignature='';
}

// The bigger cinematic blast changes only the visual room, never the player
// location, mission state, or original walkable collision map.
let pauDamage=null;
let salaryCelebration=null;
function resetSalaryCelebration(){salaryCelebration?.dispose();salaryCelebration=null;}
function makeSalaryCelebration(state){
 resetSalaryCelebration();
 const b=bounds('carla');
 salaryCelebration=createSalaryCelebration(T,state.group,{width:b.w,depth:b.d,height:b.h,obstacles:state.obs,rugs:state.group.userData.rugs||[],mobile:mobileRender||lowGraphics});
 return salaryCelebration;
}
function settleSalaryCelebration(state){
 try{makeSalaryCelebration(state).update(SALARY_CELEBRATION.duration);}catch(e){console.warn('Salary celebration:',e);resetSalaryCelebration();}
}
function prepareSalaryLineup(shot){
 // Use the real seven player models when present. For solo or replay, stage
 // the missing roles only in the cinematic; these are not network players.
 const present=new Map([a,...remote.values()].map(actor=>[actor.userData.role,actor]));
 shot.lineup=R.map((member,i)=>{
  let actor=present.get(member.id),temporary=!actor;
  if(temporary){actor=makeActor(member.id);actor.visible=false;}
  return {actor,temporary,position:actor.position.clone(),yaw:actor.rotation.y,visible:actor.visible,slot:SALARY_LINEUP[i]};
 });
}
function stageSalaryCrowd(shot,atButton){
 // Slot zero always belongs to the avatar operating the large button.
 const entries=[shot.lineup.find(e=>e.actor===shot.actor),...shot.lineup.filter(e=>e.actor!==shot.actor)].filter(Boolean);
 for(const [actor] of shot.active)actor.visible=false;
 for(const [i,entry] of entries.entries()){
  const [x,z]=atButton?SALARY_BUTTON_CROWD[i]:entry.slot;
  const actor=entry.actor;actor.visible=true;actor.position.set(x,0,z);
  actor.rotation.y=atButton?(i===0?Math.PI:Math.atan2(X(SALARY_BUTTON_POSITION.x)-x,Z(SALARY_BUTTON_POSITION.z)-z)):Math.atan2(-x,-1.55-z);
  clearInteraction(actor);animateActor(actor,false,1/30,'');
 }
}
function salaryCrowdShot(returnToCarla=false){
 const shot=salaryCrowdCamera(T,c.aspect,returnToCarla);
 c.position.copy(shot.position);c.zoom=shot.zoom;c.updateProjectionMatrix();c.lookAt(shot.aim);
}
const OFFICIAL_RAIN=new URL('./assets/microfilms/salary-celebration-cinema-4k.mp4',import.meta.url).href;
const OFFICIAL_RAIN_MOBILE=new URL('./assets/microfilms/salary-celebration-mobile-1080.mp4',import.meta.url).href;
const OFFICIAL_SOFIA=new URL('./assets/microfilms/sofia-relax-cinema-4k.mp4',import.meta.url).href;
const OFFICIAL_SOFIA_MOBILE=new URL('./assets/microfilms/sofia-relax-mobile-1080.mp4',import.meta.url).href;
const OFFICIAL_SOFIA_VOICE=new URL('./assets/microfilms/sofia-relax-voice.mp3',import.meta.url).href;
const OFFICIAL_CARLA_SMALL=new URL('./assets/microfilms/carla-small-button-cinema-4k.mp4',import.meta.url).href;
const OFFICIAL_CARLA_SMALL_MOBILE=new URL('./assets/microfilms/carla-small-button-mobile-1080.mp4',import.meta.url).href;
const OFFICIAL_PAU=new URL('./assets/microfilms/pau-explosion-cinema-4k.mp4',import.meta.url).href;
const OFFICIAL_PAU_MOBILE=new URL('./assets/microfilms/pau-explosion-mobile-1080.mp4',import.meta.url).href;
const OFFICIAL_CARLA_INTRO=new URL('./assets/microfilms/carla-intro-cinema-4k.mp4',import.meta.url).href;
const OFFICIAL_CARLA_INTRO_MOBILE=new URL('./assets/microfilms/carla-intro-mobile-1080.mp4',import.meta.url).href;
function playLiveSalaryIntro(shot){
 if(cinematic!==shot)return;shot.start=performance.now();playCarlaVoice('intro');toast('Carla: «Finalmente, ora per un mese il mio lavoro è finito.»');
}
function beginSalaryIntro(shot){
 if(shot.castLoading){
  $('startup').hidden=true;$('startup').querySelector('b').textContent=shot.castLoading.title;$('startup').querySelector('small').textContent=shot.castLoading.subtitle;shot.castLoading=null;
 }
 if(shot.previewRange?.[0]>0){shot.start=performance.now()-shot.previewRange[0]*1000;return;}
 stopPauVoice();clearSpeech();$('toast').classList.remove('show');
 try{
  // Preserve the actual room behind the landscape film, including on mobile.
  shotRender(performance.now());
  shot.officialIntro=mountOfficialFilm({url:OFFICIAL_CARLA_INTRO,mobileUrl:OFFICIAL_CARLA_INTRO_MOBILE,muted:audioMuted,onEnd:()=>{
   if(cinematic!==shot)return;shot.officialIntro=null;
   const lid=shot.old.userData.salaryLid,cap=shot.old.userData.salaryCap;
   if(lid)lid.rotation.x=-1.52;if(cap)cap.position.y=1.165;shot.clicked=true;
   // The video includes the entire button sequence. Resume at Pau's next scene.
   shot.start=performance.now()-PAU_BLAST.buttonEnd*1000;
  },onFallback:()=>{if(cinematic!==shot)return;shot.officialIntro=null;playLiveSalaryIntro(shot)}});
 }catch(err){console.warn('Official Carla film fallback',err);playLiveSalaryIntro(shot);}
}
function beginOfficialPau(shot){
 // A single attempt per story/replay. The existing live scene remains a fallback.
 if(shot.officialPauAttempted)return false;
 shot.officialPauAttempted=true;
 stopPauAudio();stopPauVoice();clearSpeech();$('toast').classList.remove('show');
 try{
  shotRender(performance.now());
  shot.officialIntro=mountOfficialFilm({url:OFFICIAL_PAU,mobileUrl:OFFICIAL_PAU_MOBILE,muted:audioMuted,onEnd:()=>{
   if(cinematic!==shot)return;shot.officialIntro=null;
   animatePauDamage(shot.damage,PAU_BLAST.settled);
   shot.boom=true;shot.pauLine=true;
   shot.start=performance.now()-PAU_BLAST.carlaReturn*1000;
  },onFallback:()=>{
   if(cinematic!==shot)return;shot.officialIntro=null;
   shot.start=performance.now()-PAU_BLAST.buttonEnd*1000;
  }});
  return true;
 }catch(err){console.warn('Official Pau film fallback',err);return false;}
}
function playLiveSmallButton(shot){
 if(cinematic!==shot)return;
 shot.start=performance.now()-PAU_BLAST.carlaReturn*1000;
 playCarlaVoice('apology');toast('Carla: «Ops… scusate ragazze, ho sbagliato tasto!»');
}
function beginOfficialSmallButton(shot){
 if(shot.officialSmallAttempted)return false;
 shot.officialSmallAttempted=true;
 stopPauAudio();stopPauVoice();clearSpeech();$('toast').classList.remove('show');
 try{
  // Preserve the existing stage and its normal fallback for older devices.
  shotRender(performance.now());
  shot.officialIntro=mountOfficialFilm({url:OFFICIAL_CARLA_SMALL,mobileUrl:OFFICIAL_CARLA_SMALL_MOBILE,muted:audioMuted,onEnd:()=>{
   if(cinematic!==shot)return;shot.officialIntro=null;
   const small=shot.old.userData.salarySmall;
   if(small){small.visible=true;small.position.set(X(10.24),.954,Z(6.43));if(small.children[1])small.children[1].position.y=.026;}
   shot.tinyLine=true;shot.tinyClick=true;
   shot.start=performance.now()-SALARY_CELEBRATION.start*1000;
  },onFallback:()=>{if(cinematic!==shot)return;shot.officialIntro=null;playLiveSmallButton(shot)}});
  return true;
 }catch(err){console.warn('Official Carla small-button film fallback',err);playLiveSmallButton(shot);return false;}
}
function beginSalaryCelebration(shot){
 clearSpeech();stopPauVoice();$('toast').classList.remove('show');shot.phase='celebration';
 shot.pullFrom={position:c.position.clone(),aim:new T.Vector3(0,0,-1).applyQuaternion(c.quaternion).multiplyScalar(2).add(c.position),zoom:c.zoom};
 const b=bounds('carla');shot.pullFrom.position.clamp(new T.Vector3(-b.x+.55,.65,-b.z+.55),new T.Vector3(b.x-.55,b.h-.55,b.z-.55));
 shot.celebration=makeSalaryCelebration(roomCache.get('carla'));
 // In the finale the camera is inside the real room: put back every
 // wall and ceiling previously cut away for the cinematic exterior shots.
 shot.old.traverse(o=>{if(o.userData.roof||o.userData.wall){if(!shot.cut.some(([obj])=>obj===o))shot.cut.push([o,o.visible]);o.visible=true;}});
 for(const [actor] of shot.active)actor.visible=false;
 for(const [i,entry] of shot.lineup.entries()){
  const [x,z,yaw]=SALARY_FESTIVE_LINEUP[i],actor=entry.actor;actor.visible=true;actor.position.set(x,0,z);actor.rotation.y=yaw;clearInteraction(actor);animateActor(actor,false,1/30,'');
 }
 // Carla stays at her desk as the seven Divas celebrate.
 if(shot.manager){if(shot.manager.userData.managerModel)shot.manager.userData.aliceModel.update(false,1/30,'',0,.59,()=>0);else poseSeated(shot.manager,.59);npcExpression(shot.manager,false,false);}
}
function beginOfficialRain(shot){
 if(shot.officialRainAttempted)return false;
 shot.officialRainAttempted=true;
 stopPauAudio();stopPauVoice();clearSpeech();$('toast').classList.remove('show');
 const fallback=()=>{if(cinematic!==shot)return;shot.officialIntro=null;shot.start=performance.now()-SALARY_CELEBRATION.start*1000;shot.lastCelebrationFrame=null;};
 try{
  const camera=celebrationCamera(T,c.aspect,bounds('carla').w,bounds('carla').d);
  c.position.copy(camera.position);c.lookAt(camera.aim);c.zoom=camera.zoom;c.updateProjectionMatrix();
  shotRender(performance.now());
  shot.officialIntro=mountOfficialFilm({url:OFFICIAL_RAIN,mobileUrl:OFFICIAL_RAIN_MOBILE,muted:audioMuted,onEnd:()=>{
   if(cinematic!==shot)return;shot.officialIntro=null;
   // Keep the settled original 3D money and confetti in the actual room.
   shot.celebration.update(SALARY_CELEBRATION.duration);finishPauScene();
  },onFallback:fallback});
  return true;
 }catch(err){console.warn('Official salary celebration film fallback',err);fallback();return false;}
}
function renderSalaryCelebration(shot,now,t){
 const elapsed=Math.max(0,t-SALARY_CELEBRATION.start);
 if(shot.phase!=='celebration')beginSalaryCelebration(shot);
 if(!shot.officialRainAttempted&&beginOfficialRain(shot))return;
 if(shot.festiveAspect!==c.aspect){shot.festiveAspect=c.aspect;shot.festiveCamera=celebrationCamera(T,c.aspect,bounds('carla').w,bounds('carla').d);}
 const dest=shot.festiveCamera,k=T.MathUtils.smoothstep(elapsed,0,SALARY_CELEBRATION.pullback);
 c.position.lerpVectors(shot.pullFrom.position,dest.position,k);
 c.lookAt(shot.pullFrom.aim.clone().lerp(dest.aim,k));c.zoom=T.MathUtils.lerp(shot.pullFrom.zoom,dest.zoom,k);c.updateProjectionMatrix();
 shot.celebration.update(elapsed);
 const dt=T.MathUtils.clamp((now-(shot.lastCelebrationFrame??now-33))/1000,0,.08);shot.lastCelebrationFrame=now;
 for(const [i,entry] of shot.lineup.entries()){
  const cheering=elapsed>1.55+i*.13&&elapsed<8.9+i*.13;
  animateActor(entry.actor,false,dt,cheering?'cheer':'');
 }
 shotRender(now);
 if(elapsed>=SALARY_CELEBRATION.duration)finishPauScene();
}

document.addEventListener('pointerdown',unlockPauAudio,{passive:true});
document.addEventListener('keydown',unlockPauAudio,{passive:true});
function resetPauDamage(){
 if(!pauDamage)return;
 for(const f of pauDamage.furniture){f.o.position.copy(f.pos);f.o.rotation.copy(f.rot);}
 pauDamage.effect.dispose();
 for(const o of pauDamage.sign.children.flatMap(n=>n.children)){if(o.userData.plaque){o.material?.map?.dispose();o.material?.dispose();o.geometry?.dispose();}}
 pauDamage.group.removeFromParent();pauDamage=null;shadowDirty=true;
}
function makePauDamage(state){
 if(pauDamage)return pauDamage;
 const group=new T.Group();group.userData.interactionOutline=true;state.group.add(group);
 const furniture=[],manager=state.group.userData.managerNpc;
 for(const o of state.group.children.filter(o=>['chair','coffee-table','sofa','plant'].includes(o.userData.furnitureKind)).slice(0,9)){
  // Pau stays safely seated; only the loose office furniture is affected.
  if(manager&&o.userData.furnitureKind==='chair'&&Math.hypot(o.position.x-manager.position.x,o.position.z-manager.position.z)<1.15)continue;
  furniture.push({o,pos:o.position.clone(),rot:o.rotation.clone()});
 }
 const effect=createPauBlast(T,group,mobileRender||lowGraphics);
 const sign=new T.Group();group.add(sign);sign.position.set(.9,.13,1.42);sign.rotation.x=-Math.PI*.48;plaque(sign,'PAU',0,0,0,.92,.28,1);
 group.visible=false;
 pauDamage={group,effect,sign,furniture};return pauDamage;
}
function animatePauDamage(d,t){
 d.group.visible=t>=0;
 d.effect.update(t);
 if(t<0){d.sign.visible=false;for(const f of d.furniture){f.o.position.copy(f.pos);f.o.rotation.copy(f.rot);}return;}
 const u=Math.min(1,t/2.5),kick=1-Math.pow(1-u,3),lift=Math.sin(u*Math.PI);
 d.sign.visible=t>.48;
 for(let i=0;i<d.furniture.length;i++){
  const f=d.furniture[i],kind=f.o.userData.furnitureKind,heavy=kind==='sofa';
  const dx=f.pos.x,dz=f.pos.z+1.15,dist=Math.hypot(dx,dz)||1,amount=heavy?.23:kind==='plant'?.65:.48;
  f.o.position.set(T.MathUtils.clamp(f.pos.x+dx/dist*kick*amount,-4.8,4.8),f.pos.y+lift*(heavy?.13:.75),T.MathUtils.clamp(f.pos.z+dz/dist*kick*amount,-4.08,4.08));
  f.o.rotation.set(f.rot.x+lift*(heavy?.18:.65),f.rot.y+kick*(i%2?.42:-.52),f.rot.z+(i%2?.86:-.77)*(heavy?.28:1)*kick);
 }
}
// The permanent mission and the temporary replay share the exact same shot
// sequence. Preview never writes progress or emits a button-press API call.
function updateReplayControl(){
 const button=$('replayScene'),stop=$('stopTestPreview'),hide=!testRoomEnabled()||!!(modal||cinematic),disable=!!(pendingDoor||seatTransfer||missionBusy),hideStop=!(testRoomEnabled()&&cinematic?.preview);if(button.hidden!==hide)button.hidden=hide;if(button.disabled!==disable)button.disabled=disable;if(stop.hidden!==hideStop)stop.hidden=hideStop;
}
function startPauScene(preview=false,part='all'){
 if(cinematic||!preview&&sceneSeen||preview&&(!testRoomEnabled()||modal||pendingDoor||seatTransfer||missionBusy))return;
 // Build before modifying gameplay. ensureRoom leaves the active collision
 // map and zone unchanged even if the room needs to be loaded on demand.
 const origin=roomGroup,old=ensureRoom('carla').group,state=ensureRoom('boss'),hadDamage=!!pauDamage,damage=makePauDamage(state);
 const stage=createSalaryStage(s,origin,old,state.group,cityGroup);
 const savedSeat=seated,savedReady=ready,previewNetworkAction=ready?'ready':seated?'sit':'';
 const oldCamera={pos:c.position.clone(),quat:c.quaternion.clone(),zoom:c.zoom};
 const active=[a,...remote.values()].map(actor=>[actor,actor.visible]),portalState=[];
 const actor=preview||origin!==old?a:[a,...remote.values()].filter(o=>o.visible).sort((u,v)=>Math.hypot(u.position.x-X(SALARY_BUTTON_POSITION.x),u.position.z-Z(SALARY_BUTTON_POSITION.z))-Math.hypot(v.position.x-X(SALARY_BUTTON_POSITION.x),v.position.z-Z(SALARY_BUTTON_POSITION.z)))[0]||a;
 const manager=old.userData.managerNpc,pau=state.group.userData.managerNpc;
 const pauChair=pau?state.group.children.filter(o=>o.userData.furnitureKind==='chair'&&Math.hypot(o.position.x-pau.position.x,o.position.z-pau.position.z)<1.15).sort((a,b)=>a.position.distanceToSquared(pau.position)-b.position.distanceToSquared(pau.position))[0]:null;
 if(preview)layoutSalaryWeights(old,true);
 const cut=[],props=[old.userData.salaryCap,old.userData.salaryLid,old.userData.salarySmall,old.userData.salarySmall?.children[1]].filter(Boolean).map(o=>({o,pos:o.position.clone(),rot:o.rotation.clone(),visible:o.visible}));
 cinematic={start:performance.now(),preview,previewNetworkAction,previewPressed:pressed,hadDamage,savedSeat,savedReady,old,state,damage,stage,oldCamera,active,portalState,cut,props,actor,actorPos:actor.position.clone(),actorYaw:actor.rotation.y,manager,managerPos:manager?.position.clone(),managerYaw:manager?.rotation.y,pauChair,pauChairPos:pauChair?.position.clone(),localPos:a.position.clone(),localYaw:a.rotation.y,phase:'button'};
 if(preview){const ranges={all:[0,Infinity],button:[0,PAU_BLAST.buttonEnd],pau:[PAU_BLAST.buttonEnd,PAU_BLAST.carlaReturn],small:[PAU_BLAST.carlaReturn,SALARY_CELEBRATION.start],rain:[SALARY_CELEBRATION.start,Infinity]};cinematic.previewRange=ranges[part]||ranges.all;}
 prepareSalaryLineup(cinematic);
 // The same opener lifts the cover on every client; all seven press the cap.
 const opener=cinematic.lineup.find(e=>e.actor.userData.role==='alice');if(opener){cinematic.actor=opener.actor;cinematic.actorPos=opener.position.clone();cinematic.actorYaw=opener.yaw;}
 if(!preview)sceneSeen=true;document.body.classList.add('story-shot');
 clearInteraction(a);if(!preview)for(const b of remote.values())clearInteraction(b);
 close();stopMartaMutter();resetJoy();keys={};keyYaw=null;path=[];target=null;autoDoor=null;pendingDoor=null;action='';actionUntil=0;ready=false;socialState=null;seated=null;worldPointers.clear();pinch=null;skipTap=true;finishInteractionView();
 hideSocialMenu();hideObjectChoices();$('near').hidden=true;$('selfActions').hidden=true;clearSpeech();$('toast').classList.remove('show');updateReplayControl();
 for(const p of visiblePortals){if(p.preview){portalState.push([p.preview,p.preview.visible]);p.preview.visible=false;}if(p.returns){portalState.push([p.returns,p.returns.visible]);p.returns.visible=false;}}
 for(const group of [old,state.group])group.traverse(o=>{if(o.userData.roof||o.userData.wall==='front'){cut.push([o,o.visible]);o.visible=false;}});
 stage.show(old);$('zone').textContent='UFFICIO CARLA';lightRoom('carla');
 stageSalaryCrowd(cinematic,true);
 avatarViewOpacity(1);salaryCrowdShot();
 animatePauDamage(damage,-1);
 if(salaryCelebration)salaryCelebration.group.visible=false;
 if(cinematic.lineup.some(e=>!approvedActorReady(e.actor))){
  const loading=$('startup'),title=loading.querySelector('b'),subtitle=loading.querySelector('small');
  cinematic.castLoading={until:performance.now()+30000,title:title.textContent,subtitle:subtitle.textContent};
  title.textContent='Preparazione delle Dive…';subtitle.textContent='Caricamento dei sette avatar per la scena';loading.hidden=false;
 }else beginSalaryIntro(cinematic);
}
$('replayScene').onclick=()=>{if(testRoomEnabled()&&!cinematic&&!modal&&!pendingDoor&&!seatTransfer&&!missionBusy)openTestPanel();};
$('stopTestPreview').onclick=()=>{if(testRoomEnabled()&&cinematic?.preview)finishPauScene();};
function cinematicReach(actor,world,weight=1){
 if(!actor)return;const local=actor.worldToLocal(world.clone()).toArray(),right=interactionArms(actor).find(l=>l.side===1);reachArm(T,actor,right,local,weight);
}
// Cinematic rendering budget is independent of normal gameplay. Wide shots
// protect close-up meshes and use the existing, reversible distance LOD for
// smaller characters. The original source meshes and textures stay intact.
function renderFinaleCrowd(now){
 const shot=cinematic,entries=shot.lineup||[],actors=[...new Set([...entries.map(e=>e.actor),roomGroup.userData.roby?.actor].filter(Boolean))];
 if(!shot.renderBudget){
  const max=Math.min(renderRatio,mobileRender?1.18:1.55),min=Math.min(max,mobileRender?.84:1.02);
  shot.renderBudget={max,min,ratio:max,last:now,windowStart:now,count:0,ms:0,lastQuality:now};
  if(Math.abs(r.getPixelRatio()-max)>.025)r.setPixelRatio(max);
 }else{
  const b=shot.renderBudget,step=Math.max(0,Math.min(250,now-b.last));b.last=now;b.count++;b.ms+=step;
  if(now-b.windowStart>=850&&b.count>=4){
   const avg=b.ms/b.count,old=b.ratio;
   if(avg>48)b.ratio=Math.max(b.min,b.ratio-.12);else if(avg<30&&now-b.lastQuality>1800)b.ratio=Math.min(b.max,b.ratio+.06);
   if(Math.abs(b.ratio-old)>.025){r.setPixelRatio(b.ratio);b.lastQuality=now;}
   b.count=0;b.ms=0;b.windowStart=now;
  }
 }
 if(!shot.detailAt||now-shot.detailAt>=220){
  shot.detailAt=now;refreshPoseFrustum();
  for(const actor of actors){
   const model=actor.userData.aliceModel;if(!model||!actor.visible)continue;
   lodPoint.set(actor.position.x,actor.position.y+(model.height??1.8)*.5,actor.position.z);
   lodCameraPoint.copy(lodPoint).applyMatrix4(c.matrixWorldInverse);
   const pixels=Math.abs(c.projectionMatrix.elements[5])*(model.height??1.8)*innerHeight*.5/Math.max(.3,-lodCameraPoint.z);
   const inView=actorInView(actor),near=inView&&pixels>(mobileRender?350:290);
   for(const mesh of model.meshes)if(mesh.isSkinnedMesh)setAvatarLOD(mesh,near?0:1);
   // Preserve the important real shadows and floor contacts. In wide shots,
   // the background cast uses the existing inexpensive silhouette shadow.
   setPeerShadowMode(actor,mobileRender&&actor!==a&&actor.userData.role!=='sofia'&&(!inView||pixels<290));
  }
 }
 if(cityGroup){skylinePlane.setComponents(0,1,0,1000);cityWindowPlane.setComponents(0,0,-1,-bounds('room4').z-.1);}
 updateSpeech(now);
 const moving=shot.poseMoving||false,interval=mobileRender?350:190;
 if((moving||!shot.lastBlastShadow||shadowDirty)&&now-(shot.lastBlastShadow??-Infinity)>=interval){r.shadowMap.needsUpdate=true;shot.lastBlastShadow=now;shadowDirty=false;}
 r.setRenderTarget(null);renderApprovedWorld();lastFrameDraw=now;
}
function restoreFinaleRender(shot){
 if(!shot.renderBudget)return;
 if(Math.abs(r.getPixelRatio()-renderRatio)>.025)r.setPixelRatio(renderRatio);
 for(const actor of [...(shot.lineup||[]).map(e=>e.actor),roomGroup.userData.roby?.actor].filter(Boolean)){
  if(actor.userData.shadowProxyActive)setPeerShadowMode(actor,false);
  for(const mesh of actor.userData.aliceModel?.meshes||[])if(mesh.isSkinnedMesh)setAvatarLOD(mesh,0);
 }
 shadowDirty=true;
}
function shotRender(now){c.updateMatrixWorld(true);if(cinematic?.kind==='finale'){renderFinaleCrowd(now);return;}for(const actor of [a,...remote.values(),...ambientPeople,...(cinematic?.lineup||[]).map(e=>e.actor),cinematic?.manager,cinematic?.state?.group.userData.managerNpc])for(const mesh of actor?.userData.aliceModel?.meshes||[])if(mesh.isSkinnedMesh)setAvatarLOD(mesh,0);if(cityGroup){const b=bounds(cinematic?.kind==='finale'?'room4':cinematic?.phase==='pau'?'boss':'carla');const forward=new T.Vector3(-c.position.x,0,-c.position.z);if((Math.abs(c.position.x)>b.x+.10||Math.abs(c.position.z)>b.z+.15||c.position.y>b.h+.20)&&forward.lengthSq()>.02)skylinePlane.setFromNormalAndCoplanarPoint(forward.normalize(),new T.Vector3());else skylinePlane.setComponents(0,1,0,1000);cityWindowPlane.setComponents(0,0,-1,-b.z-.1);}updateSpeech(now);if(!['button','pau','small','celebration','relax'].includes(cinematic?.phase)||now-(cinematic.lastBlastShadow??-Infinity)>(mobileRender?180:95)){r.shadowMap.needsUpdate=true;cinematic.lastBlastShadow=now;}r.setRenderTarget(null);renderApprovedWorld();lastFrameDraw=now;}
function animatePauReaction(pau,boom,dt){
 if(!pau)return;
 const pose=pauReaction(boom,PAU_BLAST.pauLine-PAU_BLAST.impact),rig=pau.userData.aliceModel;
 if(pau.userData.managerModel&&rig){
  rig.update(false,dt,'',0,.59,()=>0,1-pose.rise);rig.reaction?.(pose,boom);
 }else{
  // Legacy model is only used until the actual skinned avatar is loaded.
  if(pose.rise>=.999)groundActor(pau,0);else{poseSeated(pau,.59);pau.position.y=T.MathUtils.lerp(pau.position.y,0,pose.rise);
   for(const l of pau.userData.limbs){l.leg.rotation.x*=1-pose.rise;l.shin.rotation.x*=1-pose.rise;l.shin.scale.y=T.MathUtils.lerp(l.shin.scale.y,1,pose.rise);l.foot.scale.y=1/l.shin.scale.y;}}
  for(const l of pau.userData.limbs){l.arm.rotation.set(-.40*(1-pose.rise),0,l.side*.055);l.elbow.rotation.set(-.35*(1-pose.rise),0,0);l.hand?.rotation.set(0,0,0);}
  npcExpression(pau,pose.angry,pose.talking,boom);
  if(pau.userData.faceRig?.head)pau.userData.faceRig.head.rotation.set(pose.pitch,pose.yaw,pose.roll);
 }
 pau.userData.sceneStanding=pose.rise>.85;
 pau.updateMatrixWorld(true);
 reachPauReaction(T,pau,interactionArms(pau),pose,reachArm);return pose;
}
function restorePauReaction(pau,shot){
 if(shot?.pauChair&&shot.pauChairPos)shot.pauChair.position.copy(shot.pauChairPos);
 if(!pau)return;delete pau.userData.sceneStanding;
 if(pau.userData.managerModel)pau.userData.aliceModel.update(false,0,'',0,.59,()=>0);
 else updateAmbientPerson(pau,0);
 npcExpression(pau,false,false);
}
function renderPauScene(now){
 const shot=cinematic;if(!shot)return;
 if(shot.castLoading){if(now<shot.castLoading.until&&shot.lineup.some(e=>!approvedActorReady(e.actor)))return;shot.start=now;beginSalaryIntro(shot);}
 if(shot.officialIntro)return;
 const t=Math.max(shot.previewRange?.[0]??0,(now-shot.start)/1000),boom=t-PAU_BLAST.impact,stand=shot.old.userData.salaryStand,cap=shot.old.userData.salaryCap,lid=shot.old.userData.salaryLid;
 if(shot.previewRange&&t>=shot.previewRange[1]){finishPauScene();return;}
 if(t<PAU_BLAST.buttonEnd){
  const bt=Math.max(0,t-PAU_BLAST.buttonDelay);
  if(stand&&cap&&lid){
   const actor=shot.actor;salaryCrowdShot();
   for(const entry of shot.lineup)animateActor(entry.actor,false,1/30,bt>2.65?'cheer':'');
   lid.rotation.x=-1.52*T.MathUtils.smoothstep(bt,.48,1.44);
   const handle=lid.localToWorld(new T.Vector3(0,.38,.86)),button=cap.getWorldPosition(new T.Vector3());button.z+=.20;button.y+=.09;
   if(bt<1.5)cinematicReach(actor,handle,T.MathUtils.smoothstep(bt,.12,.55));else if(bt<2.70){
    const center=cap.getWorldPosition(new T.Vector3());center.y+=.16;
    for(const entry of shot.lineup){const hand=center.clone(),dir=entry.actor.position.clone().sub(center);dir.y=0;dir.normalize();hand.addScaledVector(dir,.248);cinematicReach(entry.actor,hand,T.MathUtils.smoothstep(bt,1.5,2.03));}
   }
   cap.position.y=1.26-.095*T.MathUtils.smoothstep(bt,2.05,2.40);
   if(bt>2.42&&!shot.clicked){shot.clicked=true;toast('CLIC!');}
  }
  shotRender(now);return;
 }
 if(shot.phase==='button'){
  stopPauVoice();shot.phase='pau';shot.actor.position.copy(shot.actorPos);shot.actor.rotation.y=shot.actorYaw;
  for(const [actor] of shot.active)actor.visible=false;for(const entry of shot.lineup)entry.actor.visible=false;shot.stage.show(shot.state.group);lightRoom('boss');
  $('zone').textContent='UFFICIO PAU';c.zoom=1;c.updateProjectionMatrix();c.position.set(0,4.0,5.25);c.lookAt(0,1.65,-1.4);
 }
 if(t<PAU_BLAST.carlaReturn){
  if(!shot.officialPauAttempted&&beginOfficialPau(shot))return;
  if(boom>=0){
   animatePauDamage(shot.damage,boom);
   if(!shot.boom){shot.boom=true;clearSpeech();playPauAudio();}
   // Pull back as the blast expands, then cut gently to Pau's reaction.
   // Reduced-motion users get the same fire/debris with a stable camera.
   const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
   const pull=T.MathUtils.smoothstep(boom,0,.55),reaction=T.MathUtils.smoothstep(boom,1.55,3.05),sh=(reduced?0:.64)*Math.exp(-boom*1.72)*Math.min(1,boom*22);
   const pauRig=shot.state.group.userData.managerNpc;
   const dt=T.MathUtils.clamp((now-(shot.lastPauFrame??now-33))/1000,0,.08);shot.lastPauFrame=now;
   const pose=animatePauReaction(pauRig,boom,dt),rise=pose?.rise??0;
   if(shot.pauChair&&shot.pauChairPos)shot.pauChair.position.z=shot.pauChairPos.z-.42*rise;
   const pz=T.MathUtils.lerp(5.25+pull*2.9,-.35+rise*.85,reaction),py=T.MathUtils.lerp(3.65+pull*.55,2.12+rise*.34,reaction),px=T.MathUtils.lerp(0,1.18,reaction);
   c.position.set(px+Math.sin(boom*29)*sh,py+Math.cos(boom*25)*sh*.47,pz+Math.sin(boom*19)*sh*.45);
   const face=pauRig?actorFaceWorld(T,pauRig):new T.Vector3(0,1.6,-2.77);
   c.lookAt(T.MathUtils.lerp(0,face.x,reaction),T.MathUtils.lerp(1.95,face.y-.06-.17*rise,reaction),T.MathUtils.lerp(-1.3,face.z,reaction));
   const zoom=T.MathUtils.lerp(T.MathUtils.lerp(1,mobileRender?.73:.90,pull),(mobileRender?1.12:1.08)-.17*rise,reaction);if(Math.abs(c.zoom-zoom)>.002){c.zoom=zoom;c.updateProjectionMatrix();}
   if(t>PAU_BLAST.pauLine&&!shot.pauLine){shot.pauLine=true;playPauVoice();toast('Pau: «'+npcLine('pau','explosion',role)+'»');}
  }
  shotRender(now);return;
 }
 if(shot.phase==='pau'){
  stopPauVoice();restorePauReaction(shot.state.group.userData.managerNpc,shot);
  shot.phase='small';shot.stage.show(shot.old);lightRoom('carla');stageSalaryCrowd(shot,false);
  $('zone').textContent='UFFICIO CARLA';
 }
 if(t>=SALARY_CELEBRATION.start||shot.phase==='celebration'){renderSalaryCelebration(shot,now,t);return;}
 if(!shot.officialSmallAttempted&&beginOfficialSmallButton(shot))return;
 const manager=shot.manager,small=shot.old.userData.salarySmall,u=t-PAU_BLAST.carlaReturn;
 if(manager&&small){
  // Carla retrieves the little switch, barely larger than her fingertip.
  manager.position.set(X(10),0,Z(5.78));manager.rotation.y=0;if(manager.userData.managerModel)manager.userData.aliceModel.update(false,1/30,'',0,.59,()=>0);else poseSeated(manager,.59);
  // Fixed chair, camera and baseline joint pose: no frame-to-frame shake.
  for(const l of manager.userData.limbs){l.arm.rotation.set(-.56,0,l.side*.11);l.elbow.rotation.set(-.44,0,0);l.hand?.rotation.set(0,0,0);}
  manager.userData.faceRig.head.rotation.set(0,0,0);npcExpression(manager,false,speech?.actor===manager,now/1000);
  small.visible=u>1.3;
  const pocket=new T.Vector3(X(10.24),.73,Z(6.14)),desk=new T.Vector3(X(10.24),.9487,Z(6.43));
  small.position.lerpVectors(pocket,desk,T.MathUtils.smoothstep(u,1.3,3.55));
  if(u<PAU_BLAST.carlaTinyAt)cinematicReach(manager,small.getWorldPosition(new T.Vector3()),T.MathUtils.smoothstep(u,.80,1.35));
  if(u>=PAU_BLAST.carlaTinyAt){if(!shot.tinyLine){shot.tinyLine=true;playCarlaVoice('tiny');toast('Carla: «Era questo. È talmente piccolo che riesco a premerlo anche da sola!»');}
   const button=small.getWorldPosition(new T.Vector3());button.y+=.04;button.y+=.075*(1-T.MathUtils.smoothstep(u,8.65,9.40));cinematicReach(manager,button,1);small.children[1].position.y=.026-.012*T.MathUtils.smoothstep(u,9.25,9.65);}
  if(u<1.85){salaryCrowdShot(true);for(const entry of shot.lineup)animateActor(entry.actor,false,1/30,'');}
  else{c.zoom=1;c.updateProjectionMatrix();c.position.set(desk.x+1.55,1.82,desk.z+.88);c.lookAt(desk.x-.14,1.42,desk.z-.28);}
  if(u>9.65&&!shot.tinyClick){shot.tinyClick=true;toast('clic.');}
 }
 shotRender(now);
}
function finishPauScene(){
 const shot=cinematic;if(!shot)return;shot.officialIntro?.dispose();shot.officialIntro=null;if(shot.castLoading){$('startup').hidden=true;$('startup').querySelector('b').textContent=shot.castLoading.title;$('startup').querySelector('small').textContent=shot.castLoading.subtitle;shot.castLoading=null;}stopPauAudio();stopPauVoice();clearSpeech();$('toast').classList.remove('show');
 const keepDamage=!shot.preview||shot.hadDamage||pressed;
 try{animatePauDamage(shot.damage,keepDamage?PAU_BLAST.settled:-1)}catch(e){console.warn('PAU effect cleanup:',e)}
 for(const [o,v] of shot.cut)o.visible=v;
 for(const [o,v] of shot.portalState)o.visible=v;
 shot.stage.restore();
 for(const entry of shot.lineup||[]){if(entry.temporary){releaseActor(entry.actor);continue;}entry.actor.position.copy(entry.position);entry.actor.rotation.y=entry.yaw;clearInteraction(entry.actor);}
 for(const [actor,visible] of shot.active)actor.visible=visible;
 if(shot.preview&&!second&&shot.celebration)resetSalaryCelebration();else if(shot.celebration){shot.celebration.update(SALARY_CELEBRATION.duration);shot.celebration.group.visible=true;}else if(salaryCelebration)salaryCelebration.group.visible=true;
 shot.actor?.position.copy(shot.actorPos);if(shot.actor)shot.actor.rotation.y=shot.actorYaw;
 if(shot.manager&&shot.managerPos){shot.manager.position.copy(shot.managerPos);shot.manager.rotation.y=shot.managerYaw;npcExpression(shot.manager,false,false);}
 const pau=shot.state.group.userData.managerNpc;restorePauReaction(pau,shot);
 for(const {o,pos,rot,visible} of shot.props){o.position.copy(pos);o.rotation.copy(rot);o.visible=visible;}
 seated=shot.savedSeat;action=seated?'sit':'';actionUntil=0;ready=shot.preview?shot.savedReady:false;
 c.position.copy(shot.oldCamera.pos);c.quaternion.copy(shot.oldCamera.quat);c.zoom=shot.oldCamera.zoom;c.updateProjectionMatrix();
 cinematic=null;layoutSalaryWeights(shot.old);document.body.classList.remove('story-shot');if(!keepDamage)resetPauDamage();shadowDirty=true;$('zone').textContent=OFFICE_ZONES[zone];lightRoom(zone);followCamera(0,true);updateReplayControl();
 if(shot.preview){
  // If the actual multiplayer event occurred while viewing the preview,
  // show it normally now. Merely watching never unlocks the mission.
  if(pressed&&!shot.previewPressed&&!sceneSeen&&mode==='online'&&joined){startPauScene();return;}
  hudSignature='';renderUI();return;
 }
 if(mode==='solo'){second=true;salaryAt=Date.now();persist();renderUI();}else sync();
 $('toast').classList.remove('show');
}

// Dialogue uses the device's Italian speech synthesizer; it never seizes the
// microphone and is separate from the live player voice chat.
function stopStoryVoice(){
 if(storyUtterance){try{window.speechSynthesis?.cancel();}catch{}storyUtterance=null;}
}
function storySpeak(key,speaker,line,actor=null){
 if(storyVoiceKey===key)return;storyVoiceKey=key;
 speak(actor,speaker==='sofia'?'Sofia':speaker==='cleaner1'?'Inserviente 1':'Inserviente 2',line);
 if(audioMuted||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
 stopStoryVoice();try{
  const u=new SpeechSynthesisUtterance(line),voices=window.speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('it'));
  u.lang='it-IT';u.rate=speaker==='cleaner2'?.91:speaker==='sofia'?1.02:1.04;u.pitch=speaker==='cleaner2'?.79:speaker==='sofia'?1.04:1.19;
  if(voices.length)u.voice=voices[speaker==='cleaner2'?1%voices.length:0];
  u.volume=1;storyUtterance=u;u.onend=u.onerror=()=>{if(storyUtterance===u)storyUtterance=null;};window.speechSynthesis.speak(u);
 }catch(e){console.warn('Story voice:',e);}
}
function resetFinaleRuntime(){
 stopStoryVoice();storyVoiceKey='';finalePlayed=false;finaleState=null;finaleClock=null;salaryAt=null;
 const layer=$('finalFilm');if(layer)layer.hidden=true;const video=$('finalFilmVideo');if(video){video.pause();video.removeAttribute('src');video.load();}
 document.body.classList.remove('story-shot','film-playing');
}
function updateFinaleFlow(){
 if(!joined||!second||!salaryAt||cinematic||$('roomInput'))return;
 const now=storyNow(),elapsed=now-salaryAt,cue=gossipCue(elapsed);
 if(cue){const entry=roamingCleaners.find(e=>e.id===cue.speaker);storySpeak(cue.key,cue.speaker,cue.line,entry?.actor?.visible?entry.actor:null);}
 else if(elapsed>=GOSSIP_END_MS&&storyVoiceKey.startsWith('gossip')){stopStoryVoice();storyVoiceKey='gossip-finished';}
 if(mode==='solo'){
  if(!soloFinaleRow&&finaleEligible(salaryAt,now,zone==='room4')){
   const start=now+1800;soloFinaleRow={start_at:start,position_ms:0,playing:1,updated_at:start+RELAX_INTRO_MS};persist();
  }
  finaleState=finaleSnapshot(soloFinaleRow,now);
 }
 if(!finalePlayed&&finaleState){
  if(finaleState.finished){finalePlayed=true;return;}
  if(now>=finaleState.startAt)startRelaxFinale();
 }
}
function startRelaxFinale(){
 if(cinematic||finalePlayed||!finaleState)return;
 close();stopStoryVoice();clearSpeech();hideRoamingCleaners();
 // Teleport only when the shared cinematic begins: navigation is free until
 // either all seven arrive voluntarily or the invisible 90-second deadline.
 if(zone!=='room4')enterZone('room4',X(BAR.frontX),Z(BAR.frontZ),Math.PI);
 else{stand();seatTransfer=null;clearInteraction(a);seated=null;action='';resetJoy();keys={};keyYaw=null;path=[];target=null;pendingDoor=null;autoDoor=null;ready=false;finishInteractionView();}
 const state=roomCache.get('room4');syncRobyBar(state);
 for(const o of roomGroup.children)if(o.userData.wall||o.userData.roof||o.userData.relaxNight)o.visible=true;
 const slots=relaxSlots(RELAX_LAYOUT.sofas),own=slots.find(q=>q.role===role),bar=roomGroup.userData.robyBar;
 const shot={kind:'finale',phase:'relax',old:roomGroup,startAt:finaleState.startAt,slots,actor:a,localPos:new T.Vector3(X(own.x),0,Z(own.z)),localYaw:own.heading,active:[a,...remote.values()].map(actor=>[actor,actor.visible]),last:performance.now()};
 cinematic=shot;finalePlayed=true;prepareSalaryLineup(shot);
 for(const entry of shot.lineup){entry.actor.visible=true;entry.actor.userData.cachedSeat=null;}
 if(roomGroup.userData.finalTray)roomGroup.userData.finalTray.removeFromParent();
 shot.tray=makeDrinkTray(roomGroup);shot.tray.visible=false;roomGroup.userData.finalTray=shot.tray;if(bar)bar.tray.visible=true;
 document.body.classList.add('story-shot');hideSocialMenu();hideObjectChoices();$('near').hidden=true;$('selfActions').hidden=true;updateReplayControl();shadowDirty=true;
}
function relaxCamera(t){
 const view=relaxCameraPose(t,Math.max(.25,c.aspect));
 c.position.set(X(view.pos[0]),view.pos[1],Z(view.pos[2]));c.lookAt(X(view.aim[0]),view.aim[1],Z(view.aim[2]));c.zoom=view.zoom;c.updateProjectionMatrix();
}
// The approved sofa invitation occupies the original six-second bar beat.
// The synchronized server clock, seating choreography and final film timing
// stay unchanged. A late-loading player seeks to the shared playhead.
function beginOfficialSofia(shot){
 if(shot.officialSofiaAttempted)return;
 shot.officialSofiaAttempted=true;stopStoryVoice();clearSpeech();
 const fallback=()=>{if(cinematic!==shot)return;shot.officialIntro=null;shot.officialSofiaFailed=true;};
 try{
  shot.officialIntro=mountOfficialFilm({url:OFFICIAL_SOFIA,mobileUrl:OFFICIAL_SOFIA_MOBILE,muted:audioMuted,
   startAtSeconds:()=>Math.max(0,(storyNow()-shot.startAt)/1000),
   onEnd:()=>{if(cinematic===shot)shot.officialIntro=null;},onFallback:fallback});
 }catch(err){console.warn('Official Sofia film fallback',err);fallback();}
}
function playSofiaFallback(shot,sofia,t){
 if(shot.sofiaFallbackStarted)return;shot.sofiaFallbackStarted=true;
 speak(sofia,'Sofia',SOFIA_LINE);
 const audio=new Audio(OFFICIAL_SOFIA_VOICE);shot.sofiaFallbackAudio=audio;audio.muted=audioMuted;
 audio.addEventListener('loadedmetadata',()=>{if(cinematic===shot){audio.currentTime=Math.min(Math.max(0,(storyNow()-shot.startAt)/1000),Math.max(0,audio.duration-.05));}},{once:true});
 if(t<4800)audio.play().catch(()=>{});
}
function disposeSofiaMedia(shot){
 shot.officialIntro?.dispose();shot.officialIntro=null;
 if(shot.sofiaFallbackAudio){shot.sofiaFallbackAudio.pause();shot.sofiaFallbackAudio.removeAttribute('src');shot.sofiaFallbackAudio=null;}
}
function renderRelaxFinale(now){
 const shot=cinematic,clockNow=storyNow(),elapsed=Math.max(0,clockNow-shot.startAt),t=Math.min(RELAX_INTRO_MS,elapsed);
 if(mode==='solo')finaleState=finaleSnapshot(soloFinaleRow,clockNow);
 // A full-screen MP4 does not need a live WebGL scene behind it.
 if(t<4800&&!shot.officialSofiaAttempted)beginOfficialSofia(shot);
 if(t<6400&&shot.officialIntro){shot.last=now;return;}
 if(t>=6400&&(shot.officialIntro||shot.sofiaFallbackAudio)){disposeSofiaMedia(shot);clearSpeech();}
 if(t<RELAX_INTRO_MS||!shot.finalPose){
  const dt=Math.max(.001,Math.min(.18,(now-shot.last)/1000));shot.last=now;let sofia=null,sofiaPose=null,sofiaUpdated=false,used=0;
  shot.poseMoving=false;
  const roby=roomGroup.userData.roby?.actor;if(roby&&t<6400)updateStageNpc(roby,dt);
  for(const entry of shot.lineup){
   const actor=entry.actor,id=actor.userData.role,p=relaxPose(id,t,shot.slots),moving=p.action==='walk',sit=p.action==='sit',model=actor.userData.aliceModel;
   actor.position.x=X(p.x);actor.position.z=Z(p.z);actor.rotation.y=p.heading;
   const changed=entry.poseAction!==p.action||entry.poseModel!==model;
   if(changed){entry.poseAction=p.action;entry.poseModel=model;entry.seatAge=0;}
   const stable=sit&&(entry.seatAge||0)>=1.05,age=now-(entry.poseAt??now-33);
   shot.poseMoving||=moving||sit&&!stable;
   // Only the active walking/seat transitions need frequent IK/foot sampling.
   // Settled seated actors hold their exact pose during the TV dolly.
   const interval=stable?(mobileRender?180:125):moving||sit?(mobileRender?50:34):100;
   const freeze=stable&&t>=19800, budget=mobileRender?3:4;
   if(changed||!freeze&&age>=interval&&(used<budget||age>=200)){
    entry.poseAt=now;const delta=Math.max(.001,Math.min(.18,age/1000));
    const updated=animateActor(actor,moving,delta,sit?'sit':'');if(updated){used++;if(sit)entry.seatAge=(entry.seatAge||0)+delta;}
    if(id==='sofia')sofiaUpdated=updated;
   }
   if(id==='sofia'){sofia=actor;sofiaPose=p;}
  }
  if(t>600&&t<4800&&shot.officialSofiaFailed)playSofiaFallback(shot,sofia,t);
  if(sofia){
   const bar=roomGroup.userData.robyBar,carry=sofiaPose.tray==='hand',onTable=sofiaPose.tray==='table';
   if(bar)bar.tray.visible=!carry&&!onTable;shot.tray.visible=carry||onTable;
   if(carry){if(sofiaUpdated)for(const arm of interactionArms(sofia))reachArm(T,sofia,arm,[arm.side*.235,1.10,.39],1);sofia.updateMatrixWorld(true);shot.tray.position.copy(roomGroup.worldToLocal(sofia.localToWorld(new T.Vector3(0,1.06,.40))));shot.tray.rotation.y=sofia.rotation.y;}
   else if(onTable){shot.tray.position.set(X(RELAX_LAYOUT.table.x+.48),.51,Z(RELAX_LAYOUT.table.z+.05));shot.tray.rotation.y=0;}
   else if(t>4800){const reach=new T.Vector3(X(BAR.x-.19),1.16,Z(BAR.z+.10));cinematicReach(sofia,reach,.85);}
  }
  relaxCamera(t/1000);shotRender(now);
  if(t>=RELAX_INTRO_MS)shot.finalPose=true;
 }
 if(elapsed>=RELAX_INTRO_MS){
  stopStoryVoice();clearSpeech();if(!FINAL_VIDEO.durationMs){finishRelaxFinale();return;}
  if(finaleState?.finished){finishRelaxFinale();return;}
  updateFinalFilm(clockNow);
 }
}
function finishRelaxFinale(){
 const shot=cinematic;if(shot?.kind!=='finale')return;
 restoreFinaleRender(shot);disposeSofiaMedia(shot);stopStoryVoice();clearSpeech();const video=$('finalFilmVideo');video.pause();$('finalFilm').hidden=true;
 for(const entry of shot.lineup||[]){
  const slot=shot.slots.find(q=>q.role===entry.actor.userData.role);
  if(entry.temporary){releaseActor(entry.actor);continue;}
  if(slot){entry.actor.position.x=X(slot.x);entry.actor.position.z=Z(slot.z);entry.actor.rotation.y=slot.heading;}
  entry.actor.visible=true;
 }
 const seat=targets.find(q=>q.id==='finale-seat-'+role),slot=shot.slots.find(q=>q.role===role);
 if(seat&&slot){a.position.x=seat.sx;a.position.z=seat.sz;a.rotation.y=slot.heading;seated={x:seat.x,z:seat.z,seat};action='sit';animateActor(a,false,1/30,'sit');}else action='';
 cinematic=null;document.body.classList.remove('story-shot','film-playing');shadowDirty=true;updateReplayControl();followCamera(0,true);hudSignature='';renderUI();
}
// HTML video is intentionally native and inline, but native transport
// controls are disabled. The server validates the chosen role for every
// shared pause/play operation; everyone receives the same playhead.
let filmPlayPending=false,filmBlocked=false;
function filmTryPlay(){
 const video=$('finalFilmVideo');if(filmPlayPending||!video.paused)return;
 filmPlayPending=true;video.play().then(()=>{filmBlocked=false;$('finalFilmUnlock').hidden=true;}).catch(()=>{filmBlocked=true;$('finalFilmUnlock').hidden=false;}).finally(()=>filmPlayPending=false);
}
function updateFinalFilm(now){
 const layer=$('finalFilm'),video=$('finalFilmVideo'),state=finaleState;if(!state||!state.hasVideo)return;
 if(layer.hidden){layer.hidden=false;document.body.classList.add('film-playing');video.src=FINAL_VIDEO.src;video.muted=audioMuted;filmBlocked=false;filmPlayPending=false;$('finalFilmUnlock').hidden=true;}
 $('finalFilmToggle').hidden=!FINAL_HOSTS.includes(role);$('finalFilmToggle').textContent=state.playing?'Pausa per tutte':'Riproduci per tutte';
 const elapsed=mode==='online'&&finaleClock&&state.playing?Math.max(0,now-Math.max(finaleClock.server,state.videoAt)):0;
 const desired=Math.max(0,Math.min(FINAL_VIDEO.durationMs,state.positionMs+elapsed))/1000;
 if(video.readyState>=1&&Math.abs(video.currentTime-desired)>.65)video.currentTime=desired;
 if(!state.playing){video.pause();$('finalFilmUnlock').hidden=true;}else if(!filmBlocked)filmTryPlay();
 if(video.error)$('finalFilmStatus').textContent='Il video non può essere riprodotto su questo dispositivo.';else $('finalFilmStatus').textContent='';
}
$('finalFilmUnlock').onclick=()=>{filmBlocked=false;filmTryPlay();};
$('finalFilmToggle').onclick=async()=>{
 if(!FINAL_HOSTS.includes(role)||!finaleState||cinematic?.kind!=='finale')return;
 const button=$('finalFilmToggle'),play=!finaleState.playing;button.disabled=true;
 try{if(mode==='online'){await sync({finaleControl:play?'play':'pause'},true);}
 else if(soloFinaleRow){const now=Date.now(),state=finaleSnapshot(soloFinaleRow,now);soloFinaleRow={...soloFinaleRow,position_ms:state.positionMs,playing:Number(play),updated_at:now};finaleState=finaleSnapshot(soloFinaleRow,now);persist();}}
 catch(e){$('finalFilmStatus').textContent=e.message;}finally{button.disabled=false;}
};
function missionGesture(q,epoch,gesture,message,duration){
 if(epoch!==sessionEpoch)return;
 if(targets.includes(q)&&distance(q)<1.65&&Math.hypot(joyX,joyY)<=JOY_DEADZONE&&!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].some(k=>keys[k])&&!path.length&&!modal&&!seated&&!cinematic)playGesture(gesture,message,duration,q);else if(!cinematic)toast(message);
 renderUI();
}
async function collectObject(o,q){
 if(missionBusy||picked[o.role]||done[o.role])return;
 if(o.roaming){const p=currentRabbit();if(p.zone!==zone||Math.hypot(a.position.x-X(p.x),a.position.z-Z(p.z))>RABBIT_CAPTURE_RADIUS){toast('Il coniglietto si è spostato. Riprova!');return;}}
 else if(zone!==o.zone||Math.hypot(a.position.x-X(o.ax),a.position.z-Z(o.az))>1.7)return;
 if(mode==='online'&&role!==o.role){toast('Mmm… questo oggetto non è tuo.');return;}
 const epoch=sessionEpoch;missionBusy=true;try{
  if(mode==='solo'){picked[o.role]=true;persist();}
  else{const d=await sync({collect:o.id},true);if(d?.result!=='collected')return;}
  missionGesture(q,epoch,'pickup',o.roaming?'Coniglietto preso! Portalo da Carla.':'Oggetto recuperato! Portalo da Carla.',1400);
 }catch(e){toast(e.message)}finally{missionBusy=false;}
}
async function carla(q){
 if(missionBusy)return;const deliveries=MISSION_OBJECTS.filter(o=>picked[o.role]&&!done[o.role]&&(mode==='solo'||role===o.role));
 if(deliveries.length&&(q.type==='delivery'||q.type==='salary')){
  const epoch=sessionEpoch;missionBusy=true;try{
   if(mode==='solo'){for(const o of deliveries)done[o.role]=true;persist();}
   else {const d=await sync({deliver:true},true);if(d?.result!=='delivered')return;}
   missionGesture(q,epoch,'deliver','Oggetto appoggiato sul pulsante! '+count()+'/7',1800);
  }catch(e){toast(e.message)}finally{missionBusy=false;}return;
 }
 if(q.type==='delivery')return;
 if(count()<7){
  toast('Carla: «Ragazze, servono tutti e sette gli oggetti per gli stipendi!»');return;
 }
 if(mode==='solo'){
  pressed=true;persist();renderUI();startPauScene();return;
 }
 const here=others.filter(o=>o.zone==='carla').length+1;
 if(here<7){toast('Carla: «Aspettiamo tutte le ragazze!» ('+here+'/7)');return;}
 missionBusy=true;try{const d=await sync({press:true},true);if(d?.result!=='pressed'&&!pressed)toast('Carla: «Ci dobbiamo essere tutte!»');}catch(e){toast(e.message)}finally{missionBusy=false;}
}
async function pressSecond(q){
 if(missionBusy||!pressed||second)return;
 const epoch=sessionEpoch;missionBusy=true;try{
  if(mode==='solo'){second=true;salaryAt=Date.now();persist();}
  else{const d=await sync({second:true},true);if(d?.result!=='second')return;}
  missionGesture(q,epoch,'press','Carla: «Eccolo! Venite ragazze, tutte di qua.»',2200);
 }catch(e){toast(e.message)}finally{missionBusy=false;}
}
$('lobby').onclick=()=>{if(!cinematic)lobby()};
$('tasks').onclick=()=>{
 if(cinematic)return;
 const progress=missionNoteProgress(),current=storyStage();
 const active=mode==='solo'?MISSION_OBJECTS:[OBJECT_BY_ROLE[role]];
 const list=active.map(o=>{
  const name=roles[o.role].name,read=!!progress.clues[o.role];
  const status=done[o.role]?'Consegnato':picked[o.role]?'Da portare a Carla':read?DESK_CLUES[o.role]:progress.board?'Post-it sulla scrivania':'Leggi prima il messaggio di Carla';
  return '<li class="mission-journal-row"><b>'+htmlText(name)+'</b><span>'+htmlText(status)+'</span></li>';
 }).join('');
 show('<div class="eyebrow">Missione</div><h2>Operazione stipendi</h2><p>'+htmlText(missionDirection(current))+'</p>'+(!progress.board&&!pressed&&!second?'<p class="mission-journal-hint">Trova la grande lavagna nera nell’Ufficio Dive. Leggi il foglio di Carla sul lato destro.</p>':'')+'<ul class="mission-journal">'+list+'</ul><div class="buttons"><button id="close">Torna in ufficio</button><button id="journalHelp">Come giocare</button></div>');
 on('close',close);on('journalHelp',()=>$('help').onclick());
};
$('help').onclick=()=>{if(cinematic)return;show('<div class="eyebrow">Come giocare</div><h2>Una missione per ogni DIVA</h2><p>Usa il cerchio analogico trascinando il pollice nella direzione desiderata, oppure tocca il pavimento. Su cellulare la visuale segue la posizione senza ruotare con il personaggio: trascina un dito sul pavimento per orientarla. Su computer la visuale rimane quella di inseguimento. Da ferma usa 📷 per vederti in faccia e ruotare l’inquadratura. Allarga o stringi due dita per zoomare, oppure usa + e −. Da vicino trascina un dito per guardarti intorno e due dita per spostare l’inquadratura. Il tasto ↺ ripristina la visuale; su cellulare lo zoom della visuale normale rimane impostato anche mentre cammini. Su computer puoi usare WASD e la rotellina. Le porte si aprono da sole quando ti avvicini e si richiudono quando ti allontani. Tocca direttamente gli oggetti o scegli il loro nome nel menu quando sei vicina. Tocca te stessa o un’altra persona per aprire il menu delle azioni. Durante le interazioni la telecamera si sposta di lato e torna automaticamente alla visuale normale quando termina il gesto, anche se resti ferma. Leggi il foglietto di Carla sulla bacheca dell’Ufficio Dive, poi quello sulla tua scrivania. Il menu Missioni riepiloga i post-it già letti.</p><p>Online ogni personaggio recupera il proprio oggetto e lo consegna a Carla. Per il pulsantone servono tutti e sette gli oggetti e tutte le DIVE nella sala di Carla. La chat vocale richiede il permesso del microfono.</p><div class="buttons"><button id="close">Ho capito</button></div>');on('close',close)};

// Test utilities never write local progress or call a bypass outside PROVA.
// Mission commands are checked again by the server, not just hidden in CSS.
function renderTestDiagnostics(){
 const el=$('testDiagnostics');if(!el||!testRoomEnabled())return;
 const real=others.filter(o=>!o.simulated).length+1,virtual=others.filter(o=>o.simulated).length;
 const rows=[
 ['Connessione',connected?'Online':'Non connessa'],['Risposta server',lastRoomLatency===null?'—':Math.round(lastRoomLatency)+' ms'],
 ['Dive',real+' reali · '+virtual+' simulate'],['Fotogrammi/s',frameAverage>0?Math.round(1/frameAverage)+' FPS (media recente)':'—'],['Scatti',perfP90?Math.round(perfP90*1000)+' ms (90° percentile) · '+Math.round(perfSlowShare*100)+'% oltre 50 ms':'—'],['Carico 3D',perfTriangles.toLocaleString('it-IT')+' triangoli · '+perfDrawCalls+' disegni'],
 ['Risoluzione 3D',r.domElement.width+' × '+r.domElement.height+' · '+Math.round(renderRatio*100)+'% · '+(lowGraphics?'Modalità leggera':'Qualità '+(performanceTier+1))],
  ['Budget gruppo',crowdPressure?perfPeerPoses+' pose peer / frame · '+perfShadowPeers+' ombre dettagliate':'Normale'],['Dettaglio personaggi',perfFull+' completi · '+perfLOD+' ottimizzati'],['Caricamenti',loadingRigs+' attivi · '+pendingRigs.size+' in attesa'],
 ['Audio gioco',audioMuted?'Muto':'Attivo'],['Chat vocale',voice.active?'Attiva':'Non attiva']
 ];
 el.innerHTML=rows.map(([key,value])=>'<div><dt>'+htmlText(key)+'</dt><dd>'+htmlText(value)+'</dd></div>').join('');
 const details=$('testVoiceDetails');if(details)details.textContent=lastRoomError||(voice.active&&$('voiceDiagnostics').textContent||'Apri la chat vocale per verificare microfono e collegamenti.');
 const rabbitStatus=$('testRabbitStatus');if(rabbitStatus){const p=currentRabbit();rabbitStatus.textContent=done.michela?'Coniglietto: consegnato a Carla':picked.michela?'Coniglietto: già raccolto da Michela':'Coniglietto: '+(p.zone==='hall'&&p.x>10?'SALA CONVEGNI':OFFICE_ZONES[p.zone]);}
 const plantStatus=$('testPlantStatus');if(plantStatus){const p=OBJECT_BY_ROLE.sofia;plantStatus.textContent=done.sofia?'Pianta col fiore lilla: consegnata a Carla':picked.sofia?'Pianta col fiore lilla: già raccolta da Sofia':'Pianta col fiore lilla: '+OFFICE_ZONES[p.zone]+' · parete sinistra, tra le due file di scrivanie';}
 const state=$('testCurrentState');if(state)state.textContent=count()+'/7 consegnati · '+(second?'Stipendi assegnati':pressed?'Pulsantone premuto':'Stipendi da sbloccare')+' · '+(testState.simulated?'Simulazione attiva':'Simulazione disattivata');
}
async function runTestCommand(cmd,zoneId=null){
 if(!testRoomEnabled()||cinematic||missionBusy)return;
 const status=$('testFeedback');if(status)status.textContent='Applicazione del comando…';
 document.querySelectorAll('#dialog [data-test-command]').forEach(b=>b.disabled=true);
 missionBusy=true;
 try{
  if(cmd==='gossip'){const [x,z]=TEST_STAGES.carla.spawn;enterZone('carla',X(x),Z(z));}
  const out=await sync({testAction:cmd,...(cmd==='stage'?{testZone:zoneId}:{})},true);
  if(out?.result!=='test:'+cmd)throw Error('Comando non completato.');
  if(cmd==='stage'){const [x,z]=TEST_STAGES[zoneId].spawn;enterZone(zoneId,X(x),Z(z));close();toast('Spostamento completato.');}
  else if(cmd==='finale'||cmd==='gossip'||cmd==='film'){close();}
  else if(cmd==='reset'){close();toast('Partita di prova azzerata.');}
  else if($('testPanel')){openTestPanel();$('testFeedback').textContent='Comando applicato.';}
 }catch(e){if($('testFeedback'))$('testFeedback').textContent=e.message;else toast(e.message);}
 finally{missionBusy=false;updateReplayControl();document.querySelectorAll('#dialog [data-test-command]').forEach(b=>b.disabled=false);}
}
async function testSpeaker(){
 if(!testRoomEnabled())return;
 if(audioMuted){toast('Riattiva l’audio con il tasto Muto.');return;}
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Audio non supportato.');
  const ac=new AC();await ac.resume();const osc=ac.createOscillator(),gain=ac.createGain();osc.type='sine';osc.frequency.value=523;gain.gain.setValueAtTime(.045,ac.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.25);osc.connect(gain);gain.connect(ac.destination);osc.start();osc.stop(ac.currentTime+.25);osc.onended=()=>ac.close();
  if($('testFeedback'))$('testFeedback').textContent='Hai sentito il breve suono di prova?';
 }catch(e){if($('testFeedback'))$('testFeedback').textContent=e.message;}
}
function openTestPanel(){
 if(!testRoomEnabled()||cinematic)return;
 const button=(cmd,label)=>'<button data-test-command="'+cmd+'">'+label+'</button>';
 const preview=(part,label)=>'<button data-test-preview="'+part+'">'+label+'</button>';
 show('<div id="testPanel"><div class="test-head"><div class="eyebrow">Stanza PROVA</div><h2>Pannello di test</h2><p id="testCurrentState" class="test-state"></p><p id="testRabbitStatus" class="test-hint"></p><p id="testPlantStatus" class="test-hint"></p></div>'+
 '<section class="test-section"><h3>Animazioni</h3><p class="test-hint">Anteprime locali: non cambiano la missione.</p><div class="test-grid">'+preview('all','Sequenza stipendi completa')+preview('button','Pulsantone')+preview('pau','Esplosione di Pau')+preview('small','Pulsantino di Carla')+preview('rain','Pioggia di soldi')+'</div><p class="test-hint">Scene condivise nella stanza di prova.</p><div class="test-grid">'+button('gossip','Dialogo delle inservienti')+button('finale','Sofia e tutte sul divano')+(FINAL_VIDEO.durationMs?button('film','Solo video finale'):'<button disabled title="Cortometraggio definitivo non ancora caricato">Video finale non ancora inserito</button>')+'</div></section>'+
 '<section class="test-section"><h3>Partita e spostamenti</h3><div class="test-grid">'+button('collect-self','Assegna il mio oggetto')+button('collect-all','Assegna tutti gli oggetti')+button('deliver-all','Consegna tutti a Carla')+button('pay','Assegna gli stipendi')+button(testState.simulated?'simulate-off':'simulate-on',testState.simulated?'Disattiva Dive simulate':'Simula le Dive mancanti')+'</div><div class="test-teleport"><label for="testZone">Teletrasporto</label><select id="testZone">'+Object.keys(TEST_STAGES).map(id=>'<option value="'+id+'" '+(id===zone?'selected':'')+'>'+OFFICE_ZONES[id]+'</option>').join('')+'</select><button data-test-command="stage">Vai</button></div><p class="test-hint">Le Dive simulate non occupano gli avatar delle giocatrici reali.</p></section>'+
 '<section class="test-section"><h3>Diagnostica</h3><dl id="testDiagnostics"></dl><p id="testVoiceDetails" class="test-hint"></p><div class="test-grid"><button id="testRefresh">Aggiorna dati</button><button id="testSpeaker">Verifica altoparlanti</button><button id="testVoice">Apri chat vocale</button></div></section>'+
 '<div id="testFeedback" class="feedback" role="status"></div><div class="buttons test-footer"><button id="testReset" class="test-danger">Azzera partita PROVA</button><button id="testClose" class="red">Torna al gioco</button></div></div>',true);
 $('dialog').classList.add('test-dialog');renderTestDiagnostics();
 document.querySelectorAll('[data-test-preview]').forEach(b=>b.onclick=()=>{
  if(!testRoomEnabled())return;close();try{startPauScene(true,b.dataset.testPreview);}catch(e){console.warn('Preview scene:',e);if(cinematic)finishPauScene();toast('Non riesco ad avviare la scena. Riprova.');}
 });
 document.querySelectorAll('[data-test-command]').forEach(b=>b.onclick=()=>runTestCommand(b.dataset.testCommand,$('testZone')?.value));
 on('testReset',()=>{if(testRoomEnabled()&&confirm('Azzerare oggetti, stipendi e finale SOLO nella stanza PROVA?'))runTestCommand('reset');});
 on('testClose',close);on('testRefresh',async()=>{await sync({},true).catch(()=>{});renderTestDiagnostics();});on('testSpeaker',testSpeaker);on('testVoice',()=>{close();if($('voicePanel').hidden)$('voiceBtn').click();});
}

let keys={},joyId=null,joyX=0,joyY=0,joyYaw=null,keyYaw=null,joySource=null;
const joy=$('joystick'),stick=$('stick'),JOY_DEADZONE=mobileRender?MOBILE_DEADZONE:.12;
const desktopMovement=!mobileRender&&matchMedia('(pointer:fine)').matches;
let desktopMode='joystick',desktopHold=null,desktopMarker=null,desktopHeldButton=null;
function resetJoy(){joyId=null;joySource=null;joyX=joyY=0;joyYaw=null;stick.style.transform='translate(-50%,-50%)';if(desktopHeldButton){desktopHeldButton.removeAttribute('data-held');desktopHeldButton=null}desktopHold=null;if(desktopMarker)desktopMarker.visible=false;}
function setDesktopMovement(next){
 if(!desktopMovement||!['arrows','joystick','point'].includes(next))return;
 resetJoy();worldPointers.clear();pinch=null;skipTap=true;desktopMode=next;
 document.body.dataset.desktopControls=next;$('desktopMode').hidden=false;
 for(const button of $('desktopMovementMode').querySelectorAll('[data-movement-mode]'))button.setAttribute('aria-pressed',String(button.dataset.movementMode===next));
 joy.hidden=next!=='joystick';$('desktopDpad').hidden=next!=='arrows';$('desktopMoveHint').hidden=next!=='point';
 try{localStorage.setItem('diva-desktop-movement-v1',next)}catch{}
}
function beginDpad(e){
 if(!desktopMovement||desktopMode!=='arrows'||modal||cinematic||e.button!==0||joyId!==null)return;
 e.preventDefault();const button=e.currentTarget,dir=button.dataset.dir;
 joyId=e.pointerId;joySource='dpad';joyYaw=portraitView?a.rotation.y:viewYaw;
 joyX=dir==='right'?1:dir==='left'?-1:0;joyY=dir==='up'?-1:dir==='down'?1:0;
 desktopHeldButton=button;button.dataset.held='true';try{button.setPointerCapture(e.pointerId)}catch{}
}
for(const button of $('desktopDpad').querySelectorAll('button')){button.addEventListener('pointerdown',beginDpad);button.addEventListener('lostpointercapture',e=>{if(joySource==='dpad'&&joyId===e.pointerId)resetJoy()})}
for(const button of $('desktopMovementMode').querySelectorAll('[data-movement-mode]'))button.addEventListener('click',()=>setDesktopMovement(button.dataset.movementMode));

function joyMove(e){
 const b=joy.getBoundingClientRect(),displayRadius=b.width/2*.57,inputRadius=b.width/2*(mobileRender?.47:.62);
 const dx=(e.clientX-b.left-b.width/2)/inputRadius,dy=(e.clientY-b.top-b.height/2)/inputRadius,mag=Math.max(1,Math.hypot(dx,dy));
 if(mobileRender&&Math.hypot(joyX,joyY)<=MOBILE_DEADZONE&&Math.hypot(dx,dy)>MOBILE_DEADZONE)joyYaw=portraitView?a.rotation.y:mobileCameraYaw;
 joyX=dx/mag;joyY=dy/mag;
 stick.style.transform='translate(calc(-50% + '+joyX*displayRadius+'px),calc(-50% + '+joyY*displayRadius+'px))';
}
function beginJoy(id,source,e){if(modal||cinematic||joyId!==null)return false;joyId=id;joySource=source;joyYaw=portraitView?a.rotation.y:mobileRender?mobileCameraYaw:viewYaw;if(mobileRender)mobileYawTarget=mobileCameraYaw;joyMove(e);return true;}
const nativeTouchJoy=mobileRender&&typeof globalThis.TouchEvent!=='undefined';
joy.onpointerdown=e=>{
 if(nativeTouchJoy&&e.pointerType==='touch')return;
 e.preventDefault();if(!beginJoy(e.pointerId,'pointer',e))return;
 try{joy.setPointerCapture(e.pointerId)}catch{}
};
function moveJoyPointer(e){if(joySource==='pointer'&&e.pointerId===joyId)joyMove(e)}
function endJoyPointer(e){if((joySource==='pointer'||joySource==='dpad')&&e.pointerId===joyId)resetJoy()}
joy.onpointermove=moveJoyPointer;joy.onpointerup=joy.onpointercancel=endJoyPointer;
// Window listeners maintain the command even if pointer capture is lost
// when the finger leaves the circle. An actual end/cancel always stops.
addEventListener('pointermove',moveJoyPointer);
addEventListener('pointerup',endJoyPointer);addEventListener('pointercancel',endJoyPointer);
joy.onlostpointercapture=e=>{
 if(joySource==='pointer'&&e.pointerId===joyId&&e.pointerType==='mouse'&&e.buttons===0)resetJoy();
};
if(nativeTouchJoy){
 const getJoyTouch=e=>Array.from(e.changedTouches||[]).find(t=>t.identifier===joyId);
 joy.addEventListener('touchstart',e=>{
  if(modal||joyId!==null)return;
  const t=e.changedTouches[0];if(t&&beginJoy(t.identifier,'touch',t))e.preventDefault();
 },{passive:false});
 addEventListener('touchmove',e=>{
  if(joySource!=='touch')return;const t=getJoyTouch(e);
  if(t){e.preventDefault();joyMove(t)}
 },{passive:false});
 const finish=e=>{if(joySource==='touch'&&getJoyTouch(e))resetJoy()};
 addEventListener('touchend',finish);addEventListener('touchcancel',finish);
}
addEventListener('keydown',e=>{if(cinematic)return;if(portraitView?.dialogue){if(e.key==='Escape')$('conversationClose').click();else if(e.key.toLowerCase()==='m'&&!e.repeat)voice.toggleMute();return;}if(modal){if(e.key==='Escape'&&joined&&!roomJoinPending)close();return}let key=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)){e.preventDefault();if(desktopMovement&&(joyId!==null||desktopHold))resetJoy();if(keyYaw===null)keyYaw=portraitView?a.rotation.y:viewYaw}else if(key===' '&&!e.target?.closest?.('button'))e.preventDefault();keys[key]=true;if(key==='e'&&!e.repeat){if(seated)stand();else if(!$('objectChoices').hidden){const list=nearbyObjects();if(list.length===1)go(list[0]);else $('objectChoices').querySelector('button')?.focus();}}if(key==='escape')hideSocialMenu();if(key==='m'&&!e.repeat)voice.toggleMute()});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].some(k=>keys[k]))keyYaw=null});
addEventListener('blur',()=>{keys={};keyYaw=null;resetJoy();worldPointers.clear();pinch=null;skipTap=true});
document.addEventListener('visibilitychange',()=>{keys={};keyYaw=null;resetJoy();worldPointers.clear();pinch=null;skipTap=true;if(!document.hidden){clock.getDelta();drawPacer.reset();lastFrameDraw=-Infinity;shadowDirty=true;}});
$('near').onclick=()=>{if(seated)stand();};
// A name-only chooser lists every reachable object rather than silently
// picking the nearest one. No hover or selection is needed before use.
let socialState=null,socialSelection=null,choiceSignature='',highlighted=new Set(),choiceTick=0,choiceStillAt=null;
const OBJECT_DWELL_MS=450;
const outlineMat=new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,uniforms:{color:{value:new T.Color(0xffdf8b)}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*0.012,1.0);}',fragmentShader:'uniform vec3 color; void main(){gl_FragColor=vec4(color,0.65);}'});
const hintRingGeo=new T.TorusGeometry(.23,.015,8,24);
const hintRingMat=new T.MeshBasicMaterial({color:0xffe6a3,transparent:true,opacity:.68,depthWrite:false});
function showTargetHighlight(q,on){
 if(!q.highlight&&on){
  const source=q.type==='salary'?roomGroup.userData.salaryCap:q.prop||q.visual;
  if(source){
   const outline=new T.Group();outline.userData.interactionOutline=true;
   const meshes=[];source.traverse(o=>{if(o.isMesh&&!o.userData.interactionOutline&&!o.material?.transparent)meshes.push(o)});
   for(const o of meshes){const m=new T.Mesh(o.geometry,outlineMat);m.userData.interactionOutline=true;m.castShadow=false;m.receiveShadow=false;o.add(m);outline.userData.parts??=[];outline.userData.parts.push(m);}
   q.highlight=outline;
  }else{
   const m=new T.Mesh(hintRingGeo,hintRingMat);m.rotation.x=-Math.PI/2;m.position.set(q.hit?.x??q.x,q.hit?.y??.09,q.hit?.z??q.z);
   m.userData.interactionOutline=true;roomGroup.add(m);q.highlight=m;
  }
 }
 if(q.highlight){q.highlight.visible=on;for(const m of q.highlight.userData.parts||[])m.visible=on;}
}
function nearbyObjectsRaw(){
 const eligible=targets.filter(q=>!q.interactionAlias&&!['door','conference','social','second'].includes(q.type)&&isActiveTarget(q));
 const ownerOf=q=>zone==='dive'?(q.personal?.owner??/^(chair|clue)-(.+)$/.exec(q.id)?.[2]):null;
 const location=q=>q.hit??(q.type==='seat'&&Number.isFinite(q.sx)?{x:q.sx,z:q.sz}:q);
 const forwardX=Math.sin(a.rotation.y),forwardZ=Math.cos(a.rotation.y);
 function proximity(q){
  const pos=location(q),dx=pos.x-a.position.x,dz=pos.z-a.position.z,d=Math.hypot(dx,dz),approach=distance(q);
  const alignment=d<.28?1:(dx*forwardX+dz*forwardZ)/d;
  return {q,d,approach,alignment,score:Math.min(d,approach+.28)+(1-alignment)*.28};
 }
 const ranked=eligible.map(proximity).filter(v=>(v.q.roaming?v.approach<=RABBIT_CAPTURE_RADIUS:v.alignment>=.22)&&(v.q.roaming?true:v.q.boardReach?v.approach<=1.35&&v.d<=3.35:v.d<=2.10&&(v.approach<=1.28||v.d<=1.45))).sort((v,w)=>v.score-w.score);
 if(!ranked.length)return [];
 const notice=ranked.find(v=>v.q.boardReach&&v.approach<=1.04);if(notice)return [notice.q];
 const rabbit=ranked.find(v=>v.q.roaming&&v.approach<=RABBIT_CAPTURE_RADIUS);if(rabbit)return [rabbit.q,...ranked.filter(v=>v!==rabbit&&v.d<1.4).slice(0,3).map(v=>v.q)];
 const first=ranked[0],owner=ownerOf(first.q),spot=location(first.q);
 // Focus just one nearby station, not the entire room. Small objects on
 // the same desktop remain selectable without moving the avatar sideways.
 if(owner){
  const items=eligible.filter(q=>ownerOf(q)===owner).map(proximity).filter(v=>v.approach<=2.90&&v.d<=2.85&&v.alignment>=-.30);
  return items.sort((v,w)=>v.score-w.score).map(v=>v.q).slice(0,6);
 }
 return ranked.filter(v=>{const p=location(v.q);return !ownerOf(v.q)&&Math.hypot(p.x-spot.x,p.z-spot.z)<=1.25;}).map(v=>v.q).slice(0,5);
}
// Seat IDs retain their cast assignments for the scripted finale, but the
// normal proximity menu offers one sofa action for the nearest eligible seat.
function nearbyObjects(){const seen=new Set();return nearbyObjectsRaw().filter(q=>{if(q.type!=='seat'||q.name!=='Divano relax')return true;if(seen.has(q.name))return false;seen.add(q.name);return true;});}
function hideSocialMenu(){socialSelection=null;const m=$('socialMenu');if(m&&!m.hidden){m.hidden=true;m.replaceChildren();}}
function hideObjectChoices(){choiceStillAt=null;for(const q of highlighted)showTargetHighlight(q,false);highlighted.clear();$('objectChoices').hidden=true;choiceSignature='';}
function updateInteractionChoices(now,moving){
 updateReplayControl();
 const blocked=modal||cinematic||pendingDoor||action&&action!=='sit'||portraitView?.kind==='interaction';
 const standBtn=$('near');standBtn.hidden=!seated||blocked;const selfBtn=$('selfActions');selfBtn.hidden=!!(cinematic||modal);selfBtn.disabled=!!(blocked||moving||path.length||autoDoor||seatTransfer);
 if(blocked||seated||socialSelection||moving||path.length||autoDoor){hideObjectChoices();if(blocked||moving||path.length||autoDoor)hideSocialMenu();return;}
 // A brief dwell prevents flickering on a passing stop. Movement is checked
 // every frame, before the throttled proximity scan.
 if(choiceStillAt===null){choiceStillAt=now;return;}
 if(now-choiceStillAt<OBJECT_DWELL_MS||now-choiceTick<100)return;choiceTick=now;
 const list=nearbyObjects(),set=new Set(list);for(const q of highlighted)if(!set.has(q))showTargetHighlight(q,false);
 for(const q of list)if(!highlighted.has(q))showTargetHighlight(q,true);highlighted=set;
 const people=nearbyPeople(),panel=$('objectChoices'),signature=zone+':'+list.map(q=>q.id).join('|')+':'+people.map(o=>o.uuid).join('|');
 if(choiceSignature!==signature){choiceSignature=signature;panel.replaceChildren();
  for(const q of list){const b=document.createElement('button');const duplicate=list.filter(v=>v.name===q.name).length>1,owner=R.find(r=>q.id.endsWith('-'+r.id));b.textContent=q.name+(q.type!=='seat'&&duplicate&&owner?' · '+owner.name:'');b.onclick=()=>{hideObjectChoices();go(q);};panel.append(b);}
  for(const person of people){const b=document.createElement('button');b.className='personChoice';b.textContent='👤 '+actorName(person);b.setAttribute('aria-label','Interagisci con '+actorName(person));b.onclick=e=>openSocialMenu(person,e);panel.append(b);}
 }
 panel.hidden=!list.length&&!people.length;
}
function actorName(actor){return actor===a?'Il tuo avatar':actor.userData.npc==='pau'?'Pau':NPC_NAMES[actor.userData.npc]||roles[actor.userData.role]?.name||'Personaggio';}
function nearbyPeople(){
 const fx=Math.sin(a.rotation.y),fz=Math.cos(a.rotation.y);
 return [...ambientPeople,...remote.values()].filter(o=>o.visible&&o.parent&&approvedActorReady(o)).map(o=>{
 const dx=o.position.x-a.position.x,dz=o.position.z-a.position.z,d=Math.hypot(dx,dz),f=d<.25?1:(dx*fx+dz*fz)/d;
 return {o,d,f};
 }).filter(v=>v.d<=(v.o.userData.manager?3.9:2.55)&&(v.f>=-.1||v.d<1.10)).sort((v,w)=>v.d-w.d).slice(0,3).map(v=>v.o);
}
$('selfActions').onclick=e=>{if(socialSelection===a){hideSocialMenu();return;}const b=e.currentTarget.getBoundingClientRect();openSocialMenu(a,{clientX:b.left+b.width/2,clientY:b.top-125});};
function openSocialMenu(actor,e){
 if(!actor||!approvedActorReady(actor)||cinematic||modal||action&&action!=='sit')return;
 if(actor!==a&&Math.hypot(actor.position.x-a.position.x,actor.position.z-a.position.z)>4.4){toast('Avvicinati al personaggio.');return;}
 hideObjectChoices();hideSocialMenu();holdCleaner(actor,8000);holdStage(actor,8000);socialSelection=actor;const menu=$('socialMenu'),label=document.createElement('strong');
 label.textContent=actorName(actor);menu.append(label);
 for(const [key,name] of actor===a?SELF_ACTIONS:actor.userData.cleaner?[...SOCIAL_ACTIONS,['kicknpc','Percuoti']]:SOCIAL_ACTIONS){const b=document.createElement('button');b.textContent=name;b.onclick=()=>{hideSocialMenu();startSocial(actor,key);};menu.append(b)}
 const dismiss=document.createElement('button');dismiss.className='dismiss';dismiss.textContent='×';dismiss.setAttribute('aria-label','Chiudi');dismiss.onclick=hideSocialMenu;menu.append(dismiss);
 menu.hidden=false;const w=menu.offsetWidth,h=menu.offsetHeight;menu.style.left=Math.max(w/2+8,Math.min(innerWidth-w/2-8,e.clientX))+'px';menu.style.top=Math.max(8,Math.min(innerHeight-h-12,e.clientY+16))+'px';
}
function socialReachable(q){const origin=seated?{x:seated.x,z:seated.z}:a.position;if(Math.hypot(origin.x-q.x,origin.z-q.z)<.28)return true;const route=planWalk(q,origin);return !!route?.length&&Math.hypot(route.at(-1).x-q.x,route.at(-1).z-q.z)<.28;}
function socialApproach(actor,gesture){
 const pos=actor.position;
 if(actor.userData.manager==='carla'||actor.userData.manager==='pau'){
  return managerVisitorStance(seated?{x:seated.x,z:seated.z}:a.position,(x,z)=>valid(x,z,true),socialReachable);
 }
 // Preserve every occupied chair and approach from a natural side, not
 // from behind the person. The same rule also covers a seated remote Diva.
 if(isDialogue(gesture)&&conversationSeat(actor)){
  const stance=seatedStance(seated?{x:seated.x,z:seated.z}:a.position,pos,conversationSeatHeading(actor),(x,z)=>valid(x,z,true),actor.userData.manager?3.9:3.65,socialReachable);
  return stance;
 }
 // Customers speak to Roby from the public side of the counter, never by
 // trying to path through the bar or the coffee station.
 if(actor.userData.npc==='roby'&&second&&gesture!=='socialhug'){
  const front={x:X(BAR.frontX),z:Z(BAR.frontZ),score:0};
  if(Math.hypot(pos.x-a.position.x,pos.z-a.position.z)<=2.05&&a.position.z>=Z(BAR.z)+.60)return {x:a.position.x,z:a.position.z,score:0};
  if(valid(front.x,front.z,true)&&socialReachable(front))return front;
  const alternatives=[-.60,.60,-.86,.86].map(dx=>({x:front.x+dx,z:front.z,score:Math.hypot(front.x+dx-a.position.x,front.z-a.position.z)}));
  return alternatives.sort((a,b)=>a.score-b.score).find(q=>valid(q.x,q.z,true)&&socialReachable(q))??null;
 }
 const currentDistance=Math.hypot(pos.x-a.position.x,pos.z-a.position.z),talkIdeal=actor.userData.npc==='cleaner1'?1.13:1.04;
 if(isDialogue(gesture)&&currentDistance>=talkIdeal-.10&&currentDistance<=talkIdeal+.16&&valid(a.position.x,a.position.z,true))return {x:a.position.x,z:a.position.z,score:0};
 const theta=gesture==='kicknpc'?actor.rotation.y+Math.PI:Math.atan2(a.position.x-pos.x,a.position.z-pos.z);
 const kick=a.userData.kickRig??{reach:.78,shoeReach:.15};const idealKick=T.MathUtils.clamp((actor.userData.kickTarget?.depth??.20)+kick.shoeReach+kick.reach*.86+.035,.88,1.32);
 const candidates=[];
 for(const radius of (actor.userData.manager?[.69,.77,.92,1.05,1.25,1.48,1.75,2.0]:gesture==='socialhug'?[.59,.67,.77,.92,1.05,1.25]:gesture==='kicknpc'?[idealKick,idealKick+.07,Math.max(.86,idealKick-.06)]:isDialogue(gesture)?[talkIdeal,talkIdeal+.14,talkIdeal+.30,1.48]:[.86,1.02,1.20,1.48]))for(const offset of [0,.45,-.45,.9,-.9,1.5,-1.5,Math.PI]){
  const x=pos.x+Math.sin(theta+offset)*radius,z=pos.z+Math.cos(theta+offset)*radius;
  if(!valid(x,z,true))continue;
  const score=Math.hypot(x-a.position.x,z-a.position.z)+ (gesture==='kicknpc'?Math.abs(radius-idealKick)*14:isDialogue(gesture)?Math.abs(radius-talkIdeal)*2.8+radius*.8:radius*(gesture==='socialhug'?3.4:.8))+Math.abs(offset)*(gesture==='kicknpc'?1.1:.12);candidates.push({x,z,score});
 }
 return candidates.sort((a,b)=>a.score-b.score).find(socialReachable)??null;
}
function parkCleanerCart(actor,stance){
 const entry=actor.userData.cleaner;if(!entry)return;
 const cart=entry.props.cart,p=actor.position;
 if(Math.hypot(cart.position.x-stance.x,cart.position.z-stance.z)>.78)return;
 const heading=Math.atan2(p.x-stance.x,p.z-stance.z),fx=Math.sin(heading),fz=Math.cos(heading),sx=fz,sz=-fx;
 const options=[];for(const side of [-1,1])for(const forward of [-.25,.25,.75,-1.7])for(const width of [.91,1.22]){
  const x=p.x+sx*side*width+fx*forward,z=p.z+sz*side*width+fz*forward;
  if(!valid(x,z,true)||Math.hypot(x-stance.x,z-stance.z)<.83||Math.hypot(x-p.x,z-p.z)<.82)continue;
  options.push({x,z,heading,score:Math.hypot(x-cart.position.x,z-cart.position.z)});
 }
 options.sort((a,b)=>a.score-b.score);entry.kickPark=options[0]??{hide:true};
}
// During a conversation the cleaner can leave the cart at their side,
// rather than between the talking actors and the camera.
function parkDialogueCart(actor,position,partner){
 const entry=actor.userData.cleaner;if(!entry)return;
 const cart=entry.props.cart,p=actor.position,dx=position.x-p.x,dz=position.z-p.z,heading=Math.atan2(dx,dz);
 const choices=[];
 for(const a of [0,.45,-.45,.9,-.9,1.35,-1.35,1.8,-1.8])for(const radius of [1.12,1.48,1.82]){
  const yaw=heading+Math.PI+a,x=p.x+Math.sin(yaw)*radius,z=p.z+Math.cos(yaw)*radius;
  if(!valid(x,z,true)||Math.hypot(x-partner.position.x,z-partner.position.z)<1.02)continue;
  choices.push({x,z,heading:entry.sample?.cartHeading??heading,score:Math.abs(a)*1.8+radius*.30+.12*Math.hypot(x-cart.position.x,z-cart.position.z)});
 }
 choices.sort((a,b)=>a.score-b.score);
 if(choices.length){
  entry.kickPark=choices[0];
  const q=choices[0];cart.position.set(q.x,groundAt(q.x,q.z),q.z);cart.rotation.y=q.heading;shadowDirty=true;
 }
}
function startSocial(actor,gesture){
 if(actor===a){if(seated){stand();if(seatTransfer)seatTransfer.after={type:'social',id:'self',x:seatTransfer.x,z:seatTransfer.z,actor:a,gesture};return;}playGesture(gesture,'');if(mode==='online')sync();return;}
 if(!actor.parent||!actor.visible)return;
 if(actor.userData.npc==='marta')stopMartaMutter();if(speech?.ambientMeeting)clearSpeech();holdCleaner(actor,12000);holdStage(actor,12000);
 const pos=socialApproach(actor,gesture);if(!pos){toast('Avvicinati dal lato libero.');return;}
 if(gesture==='kicknpc')parkCleanerCart(actor,pos);
 go({id:'social-'+actor.userData.role,name:NPC_NAMES[actor.userData.role]||roles[actor.userData.role]?.name,type:'social',actor,gesture,precise:true,x:pos.x,z:pos.z,hit:{x:actor.position.x,y:actor.position.y+1.24,z:actor.position.z,radius:.4}});
}
function reactNPC(npc,source,gesture,sourceRole){
 const d=npc.userData;if(!d.ambient)return;
 // A seated colleague stands in the aisle for the interaction, then returns
 // to the original seat. The original collision map stays fixed.
 const dx=source.position.x-npc.position.x,dz=source.position.z-npc.position.z,len=Math.hypot(dx,dz);
 if(d.ambient.seated&&!d.manager&&!isDialogue(gesture)&&!(d.npc==='roby'&&gesture!=='socialhug')&&len>.74){const k=Math.min(.30,(len-.72)/len);npc.position.x+=dx*k;npc.position.z+=dz*k;}
 if(gesture==='kicknpc'){npc.rotation.y=Math.atan2(-dx,-dz);d.kickReactionStart=performance.now();d.kickReactionHome=npc.position.clone();}
 else if(isDialogue(gesture)&&conversationSeat(npc)){npc.rotation.y=d.ambient.heading;d.managerLook=0;d.robyLook=0;}
 else if(d.manager){npc.rotation.y=d.ambient.heading;d.managerLook=T.MathUtils.clamp(wrapAngle(Math.atan2(dx,dz)-d.ambient.heading),d.npc==='pau'?-1.50:-.78,d.npc==='pau'?1.50:.78);if(!d.managerModel&&d.ambient.head)d.ambient.head.rotation.y=d.managerLook;}
 else npc.rotation.y=Math.atan2(dx,dz);
 for(const limb of d.limbs)if(limb.cup)limb.cup.visible=false;
 d.socialSource=source;d.socialUntil=performance.now()+INTERACTION_DURATION[gesture];holdCleaner(npc,INTERACTION_DURATION[gesture]+300,true);holdStage(npc,INTERACTION_DURATION[gesture]+300);d.socialGesture=gesture==='insult'?'defend':gesture==='kicknpc'?'kickreact':gesture;d.socialAngry=d.npc==='pau'&&sourceRole==='sofia'||gesture==='insult'||gesture==='kicknpc';d.finishedInteraction=null;
 clearInteraction(npc);d.interaction={action:d.socialGesture,target:null,partner:source,zone,start:performance.now(),duration:INTERACTION_DURATION[gesture]};
}
function performSocial(q){
 const partner=q.actor,gesture=q.gesture;if(partner===a){playGesture(gesture,'');if(mode==='online')sync();return;}
 if(!partner?.parent||!partner.visible||Math.hypot(partner.position.x-a.position.x,partner.position.z-a.position.z)>(partner.userData.manager||isDialogue(gesture)&&conversationSeat(partner)?4.05:partner.userData.npc==='roby'&&second&&isDialogue(gesture)?2.10:1.85)){toast('Il personaggio si è spostato. Avvicinati di nuovo.');return;}
 if(partner.userData.manager&&!isManagerVisitor(a.position)){toast('Rimani davanti alla scrivania.');return;}
 if(gesture==='kicknpc'){if(distance(q)>.17){go(q);return;}if(valid(q.x,q.z,true)){a.position.x=q.x;a.position.z=q.z;}parkCleanerCart(partner,a.position);}
 const face=actorFaceWorld(T,partner);q.hit={x:partner.position.x,y:face.y,z:partner.position.z,radius:.4};
 a.rotation.y=Math.atan2(partner.position.x-a.position.x,partner.position.z-a.position.z);
 playGesture(gesture,'',INTERACTION_DURATION[gesture],q);socialState={gesture,partner};
 if(partner.userData.npc){reactNPC(partner,a,gesture,role);const line=npcLine(partner.userData.npc,gesture,role,second);if(partner.userData.npc==='pau'&&line.toLowerCase().includes('sofia'))partner.userData.socialAngry=true;if(gesture==='kicknpc'){setTimeout(()=>{if(socialState?.partner===partner&&socialState.gesture===gesture&&partner.visible)speak(partner,actorName(partner),line);},1000);}else speak(partner,actorName(partner),line);}
 if(isDialogue(gesture)){movingNow=false;updateConversationGazes();}
 if(portraitView){portraitView.companion=partner;portraitView.distance=mobileRender?5.1:4.5;portraitView.dirty=true;
  if(portraitView.twoShot){
   // The NPC turns only after the interaction starts; rebuild the lateral
   // shot immediately and hold it for the complete spoken reply.
   portraitView.dialogueShot=null;portraitView.lateralFrame=null;portraitView.socialFrame=null;portraitView.socialAttempted=false;portraitView.position=null;
   if(speech?.actor===partner){const until=Math.max(actionUntil,speech.until);portraitView.expiresAt=until;actionUntil=until;partner.userData.socialUntil=until;holdStage(partner,Math.max(0,until-performance.now())+300);}
   followCamera(0);
  }
 }
 if(mode==='online')sync();
}
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3();
function tapWorld(e){
 if(modal||pendingDoor||cinematic||portraitView?.dialogue)return;
 hideSocialMenu();
 ray.setFromCamera(new T.Vector2(e.clientX/r.domElement.clientWidth*2-1,-e.clientY/r.domElement.clientHeight*2+1),c);
 const personalHit=personalTargetInRay(ray.ray);if(personalHit){
  const person=pickActor(T,ray.ray,[a,...ambientPeople,...remote.values()].filter(approvedActorReady),personalHit.depth);
  if(person)openSocialMenu(person.actor,e);else go(personalHit.q);
  return;
 }
 const hits=ray.intersectObjects(worldPickMeshes(roomGroup),false);
 const blocker=hits.find(h=>!h.object.material?.transparent||h.object.userData.target?.type==='door');
 const person=pickActor(T,ray.ray,[a,...ambientPeople,...remote.values()].filter(approvedActorReady),blocker?blocker.distance+.012:Infinity);
 if(person){openSocialMenu(person.actor,e);return;}
 for(const hit of hits){
  const o=hit.object;if(o.userData.interactionOutline||o.userData.footContact||o.isSprite||!o.visible||o.userData.city||o.parent?.userData.city)continue;
  let visible=true;for(let p=o.parent;p;p=p.parent)if(!p.visible)visible=false;if(!visible)continue;
  let actor=null,objectTarget=null;for(let p=o;p;p=p.parent){if(p===a||ambientPeople.includes(p)||Array.from(remote.values()).includes(p)){actor=p;break;}if(p.userData.target&&targets.includes(p.userData.target))objectTarget=p.userData.target;if(p.userData.objectId)objectTarget=targets.find(q=>q.id===p.userData.objectId);}
  if(actor){openSocialMenu(actor,e);return;}
  if(objectTarget&&isActiveTarget(objectTarget)){go(objectTarget);return;}
  if(o.material?.transparent&&o.userData.target?.type!=='door')continue;
  const q=targets.filter(t=>!t.interactionAlias&&t.hit&&isActiveTarget(t)).map(t=>({t,d:Math.hypot(hit.point.x-t.hit.x,hit.point.y-t.hit.y,hit.point.z-t.hit.z)/t.hit.radius})).filter(t=>t.d<=1).sort((a,b)=>a.d-b.d)[0]?.t;
  if(q){go(q);return;}
  if(o.userData.target&&(o.userData.plaque||o.userData.target.type==='door')&&isActiveTarget(o.userData.target)){go(o.userData.target);return;}
  break;
 }
 if(ray.ray.intersectPlane(plane,point)&&Math.abs(point.x)<bounds().x&&Math.abs(point.z)<bounds().z){
  let q=targets.filter(t=>!t.hit&&isActiveTarget(t)&&Math.hypot(t.x-point.x,t.z-point.z)<.8).sort((a,b)=>Math.hypot(a.x-point.x,a.z-point.z)-Math.hypot(b.x-point.x,b.z-point.z))[0];
  if(q)go(q);else if(valid(point.x,point.z))go({x:point.x,z:point.z,type:'walk'});
 }
}


function desktopFloorPoint(e,initial=false){
 const rect=r.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),c);
 if(initial){
  if(personalTargetInRay(ray.ray))return null;
  const hits=ray.intersectObjects(worldPickMeshes(roomGroup),false);
  const blocker=hits.find(h=>!h.object.material?.transparent||h.object.userData.target?.type==='door');
  if(pickActor(T,ray.ray,[a,...ambientPeople,...remote.values()].filter(approvedActorReady),blocker?blocker.distance+.012:Infinity))return null;
  if(!blocker||blocker.point.y>.16)return null;
  for(let o=blocker.object;o;o=o.parent){if(o.userData.target||o.userData.objectId)return null;}
  if(targets.some(t=>isActiveTarget(t)&&(t.hit?Math.hypot(blocker.point.x-t.hit.x,blocker.point.y-t.hit.y,blocker.point.z-t.hit.z)<=t.hit.radius:Math.hypot(blocker.point.x-t.x,blocker.point.z-t.z)<.8)))return null;
 }
 if(!ray.ray.intersectPlane(plane,point))return null;
 const b=bounds();if(initial&&!valid(point.x,point.z))return null;
 return {x:T.MathUtils.clamp(point.x,-b.x+.5,b.x-.5),z:T.MathUtils.clamp(point.z,-b.z+.55,b.z-.55)};
}
function beginDesktopHold(e){
 if(!desktopMovement||desktopMode!=='point'||e.button!==0||e.pointerType!=='mouse'||joyId!==null||pendingDoor||portraitView)return false;
 const q=desktopFloorPoint(e,true);if(!q)return false;
 desktopHold={id:e.pointerId,x:q.x,z:q.z,sx:e.clientX,sy:e.clientY,started:performance.now(),active:false};
 try{r.domElement.setPointerCapture(e.pointerId)}catch{}return true;
}
function activateDesktopHold(){
 if(!desktopHold||desktopHold.active)return;
 desktopHold.active=true;joyId=desktopHold.id;joySource='floor';joyYaw=0;path=[];target=null;autoDoor=null;
 if(!desktopMarker){desktopMarker=new T.Mesh(new T.RingGeometry(.19,.24,32),new T.MeshBasicMaterial({color:0x9fe5c4,transparent:true,opacity:.95,side:T.DoubleSide,depthWrite:false}));desktopMarker.rotation.x=-Math.PI/2;desktopMarker.renderOrder=2;s.add(desktopMarker);}
 desktopMarker.visible=true;
}
function moveDesktopHold(e){
 if(!desktopHold||desktopHold.id!==e.pointerId)return false;
 if(!(e.buttons&1)){resetJoy();return true;}
 if(Math.hypot(e.clientX-desktopHold.sx,e.clientY-desktopHold.sy)>8)activateDesktopHold();
 const q=desktopFloorPoint(e);if(q){desktopHold.x=q.x;desktopHold.z=q.z}return true;
}
function updateDesktopHold(now){
 if(!desktopHold)return;
 if(modal||cinematic||pendingDoor){resetJoy();return;}
 if(!desktopHold.active&&now-desktopHold.started>=150)activateDesktopHold();
 if(!desktopHold.active)return;
 const dx=desktopHold.x-a.position.x,dz=desktopHold.z-a.position.z,d=Math.hypot(dx,dz),power=d<.22?0:Math.min(1,d/.65);
 joyX=d>0?-dx/d*power:0;joyY=d>0?-dz/d*power:0;joyYaw=0;
 desktopMarker.position.set(desktopHold.x,.045,desktopHold.z);
}
function endDesktopHold(e,cancel=false){
 if(!desktopHold||desktopHold.id!==e.pointerId)return false;
 const tap=!cancel&&!desktopHold.active&&performance.now()-desktopHold.started<150;resetJoy();
 if(tap)tapWorld(e);return true;
}


// Pinch-to-zoom on touch screens and mouse-wheel zoom on desktop. A pinch
// never triggers tap-to-walk when either finger is lifted.
let cutawayRoom=null,cutawayState={},conferenceFade=1,rearCutaway=false,rearFloor=null;
const MIN_ZOOM=.12, MOBILE_WIDE_ZOOM=.30, DEFAULT_ZOOM=.44, OVERVIEW_START=DEFAULT_ZOOM, START_ZOOM=mobileRender?DEFAULT_ZOOM:.88;let cameraTransition=null,cameraEntry=null,chaseAssist=null,mobileChasePose=null;let cameraZoom=START_ZOOM,mobileCameraYaw=a.rotation.y,mobileYawTarget=a.rotation.y,mobileOrbit=false,cameraYaw=a.rotation.y,cameraAnchorX=a.position.x,cameraAnchorZ=a.position.z,edgeBlend=0,viewYaw=a.rotation.y,cameraDistance=8.6, pinch=null, worldPointers=new Map(), skipTap=false,previousZoom=cameraZoom,manualLook=false,lookYaw=0,lookPitch=0,panX=0,panZ=0,panY=0;
// Stationary portrait/orbit camera. Its zoom and yaw are local to this
// mode; movement always resumes with the normal rear-follow camera.
let portraitView=null,dismissedConversation=null;
const portraitRay=new T.Raycaster();
function endPortraitView(){lastDetailUpdate=-Infinity;closeDialogueQuality=false;document.body.classList.remove('conversation-shot');if(c.near!==.1){c.near=.1;c.updateProjectionMatrix();}
 if(!portraitView)return;
 portraitView=null;$('portraitView').setAttribute('aria-pressed','false');refreshZoomControls();
}
// End only the temporary interaction camera. Manual photo mode is independent.
function finishInteractionView(){
 if(portraitView?.kind!=='interaction')return false;
 if(portraitView.twoShot&&portraitView.companion&&!seated){const p=portraitView.companion;a.rotation.y=Math.atan2(p.position.x-a.position.x,p.position.z-a.position.z);}
 if(speech)clearSpeech();endPortraitView();cameraTransition=null;chaseAssist=null;mobileChasePose=null;
 manualLook=false;mobileOrbit=false;mobileCameraYaw=mobileYawTarget=a.rotation.y;
 lookYaw=lookPitch=panX=panZ=panY=0;$('cameraReset').hidden=true;
 // A finger held on the canvas when the gesture ends must not become a
 // tap-to-walk or continue an orbit in the normal chase camera.
 worldPointers.clear();pinch=null;skipTap=true;
 return true;
}
function updateActionLifecycle(now,moving=false,incoming=false){
 if(socialState&&(moving||action!==socialState.gesture||now>=actionUntil)){let partner=socialState.partner;if(partner?.userData.npc)partner.userData.socialUntil=0.1;socialState=null;}
 if(action!=='sit'&&(now>=actionUntil||moving)){if(action||a.userData.interaction&&!incoming)clearInteraction(a);action='';actionUntil=0;}
 if(portraitView?.kind==='interaction'&&(moving||now>=portraitView.expiresAt))finishInteractionView();
}
function nearbyCompanion(){
 let best=null,dist=2.65;
 for(const [id,b] of remote){const exists=others.some(o=>o.player_id===id&&o.zone===zone);if(!exists||!approvedActorReady(b))continue;const d=Math.hypot(b.position.x-a.position.x,b.position.z-a.position.z);if(d>.45&&d<dist){best=b;dist=d}}
 return best;
}
function beginPortraitView(kind='free'){
 if(modal||pendingDoor)return;endPortraitView();manualLook=false;lookYaw=lookPitch=panX=panZ=panY=0;$('cameraReset').hidden=true;
 const companion=kind==='free'?nearbyCompanion():null;
 let yaw=a.rotation.y+(kind==='seat'?.70:kind==='sofa'?.48:kind==='coffee'?.38:.12);
 if(companion){kind='social';const dx=companion.position.x-a.position.x,dz=companion.position.z-a.position.z,side=Math.atan2(dx,dz)+Math.PI/2;const other=side+Math.PI;const score=q=>Math.cos(q-a.rotation.y)+Math.cos(q-companion.rotation.y);yaw=score(side)>score(other)?side:other}
 portraitView={kind,yaw,pitch:kind==='seat'?.22:.14,distance:kind==='social'?4.4:kind==='sofa'?3.25:kind==='seat'?2.65:3.1,companion,dirty:true,lastCheck:0,position:null,look:null};
 $('portraitView').setAttribute('aria-pressed','true');followCamera(0);
}
function beginInteractionView(q=null,sitting=false,expiresAt=performance.now()+(sitting?1750:1900)){
 lastDetailUpdate=-Infinity;
 if(modal||pendingDoor||cinematic)return;
 const propPoint=q?.prop?.getWorldPosition(new T.Vector3()),hit=propPoint?{x:propPoint.x,y:propPoint.y,z:propPoint.z}:q?.hit||null,ax=a.position.x,az=a.position.z;
 let heading=sitting?(q?.heading??a.rotation.y):a.rotation.y;
 if(!sitting&&q?.personal){heading=Math.PI;a.rotation.y=heading;}
 else if(!sitting&&hit&&Math.hypot(hit.x-ax,hit.z-az)>.25){
  heading=Math.atan2(hit.x-ax,hit.z-az);a.rotation.y=heading;
 }
 const side=-1; // preferred opposite-side shot, avatar left and object right
 endPortraitView();manualLook=false;mobileOrbit=false;lookYaw=lookPitch=panX=panZ=panY=0;$('cameraReset').hidden=true;
 // An open side-on (or forward three-quarter) view of the gesture, with
 // framing independent from the persistent walking-camera zoom.
 const companion=q?.type==='social'&&q.actor!==a?q.actor:null,managerShot=!!companion?.userData.manager,robyShot=companion?.userData.npc==='roby'&&q?.gesture!=='socialhug',dialogue=!!companion&&isDialogue(q?.gesture),twoShot=!!companion&&(managerShot||dialogue);
 const managerHeading=managerShot?(companion.userData.ambient?.heading??companion.rotation.y):heading;
 const cameraSide=side;
 const distance=companion?(mobileRender?5.1:4.5):(mobileRender?4.55:4.30);
 portraitView={kind:'interaction',yaw:managerShot?managerHeading+cameraSide*.94:heading+side*(sitting?.92:.70),heading:managerShot?managerHeading:heading,side:cameraSide,preferredSide:cameraSide,pitch:managerShot?.10:.29,distance,companion,managerShot,robyShot,twoShot,dialogue,hit:sitting||managerShot||twoShot||robyShot?null:hit,sitting,expiresAt,target:q,manual:false,dirty:true,lastCheck:0,position:null,look:null,renderZoom:1};
 closeDialogueQuality=dialogue;
 if(dialogue){document.body.classList.add('conversation-shot');resetJoy();autoDoor=null;keyYaw=null;for(const key of Object.keys(keys))keys[key]=false;hideObjectChoices();hideSocialMenu();}
 if(dialogue&&!lowGraphics&&!mobileRelief&&!desktopRelief&&frameAverage<.042){const preferred=preferredPixelRatio();if(renderRatio<preferred-.05){renderRatio=preferred;r.setPixelRatio(renderRatio);shadowDirty=true;lastQualityChange=performance.now();}}
 $('portraitView').setAttribute('aria-pressed','true');if(!dialogue)followCamera(0);
}
function portraitZoom(factor){
 if(!portraitView)return;const p=portraitView;
 if(p.kind==='interaction'){if(p.manualOrbit)p.manualOrbit.radius=T.MathUtils.clamp(p.manualOrbit.radius*factor,.65,6.6);else p.userZoom=T.MathUtils.clamp((p.userZoom??1)/factor,.58,1.65);followCamera(0);return;}
 p.distance=T.MathUtils.clamp(p.distance*factor,1.05,5.8);p.dirty=true;followCamera(0);
}
function startInteractionOrbit(p){
 if(p.manualOrbit)return;
 const target=p.look?.clone()??actorFaceWorld(T,a).add(new T.Vector3(0,-.44,0)),delta=c.position.clone().sub(target),radius=Math.max(.35,delta.length());
 p.manualOrbit={target,yaw:Math.atan2(delta.x,delta.z),pitch:Math.asin(T.MathUtils.clamp(delta.y/radius,-1,1)),radius,zoom:Math.min(c.zoom,3.2)};
 p.poseCamera=p.poseCamera??p.position?.clone()??c.position.clone();p.manual=true;$('cameraReset').hidden=false;
}
// Gaze belongs to the participants and persists for the entire dialogue, not
// to the camera. It is also applied when observing another pair online.
const gazingActors=new Set();
function conversationSeat(actor){const d=actor.userData;return actor===a?!!seated:!!(d.ambient?.seated||d.networkSeated);}
function conversationSeatHeading(actor){const d=actor.userData;return actor===a?(seated?.seat?.heading??actor.rotation.y):d.ambient?.heading??d.networkHeading??actor.rotation.y;}
function gazeRig(actor){
 const d=actor.userData;if(d.aliceModel?.gaze)return d.aliceModel.gaze;
 if(d.aliceModel||!d.faceRig?.head?.parent)return null;
 return d.fallbackGaze??=createRigGaze(T,actor,d.faceRig.head,null,new T.Vector3(0,0,1),()=>actorFaceWorld(T,actor));
}
function updateConversationGazes(now=performance.now()){
 const links=new Map(),add=(p,q,allowSeatedDistance=false)=>{
  if(!p||!q||p===q||!p.parent||!q.parent||!p.visible||!q.visible||Math.hypot(p.position.x-q.position.x,p.position.z-q.position.z)>(allowSeatedDistance?4.1:2.20))return;
  if(p!==a&&!ambientPeople.includes(p)&&![...remote.values()].includes(p)||q!==a&&!ambientPeople.includes(q)&&![...remote.values()].includes(q))return;
  if(!links.has(p))links.set(p,q);if(!links.has(q))links.set(q,p);
 };
 if(socialState&&isDialogue(socialState.gesture)&&!movingNow)add(a,socialState.partner,conversationSeat(socialState.partner));
 for(const npc of ambientPeople){
  const d=npc.userData;if(d.socialUntil>now&&isDialogue(d.socialGesture))add(npc,d.socialSource,conversationSeat(npc));
 }
 for(const o of others){
  if(o.zone!==zone)continue;const social=decodeSocial(o.action);if(!isDialogue(social?.gesture))continue;
  const source=remote.get(o.player_id),partner=social.target===role?a:ambientPeople.find(n=>n.userData.npc===social.target)||[...remote.values()].find(n=>n.userData.role===social.target);
  if(!source||!partner||source.userData.networkMoving||partner===a&&movingNow||partner.userData.networkMoving)continue;
  add(source,partner,conversationSeat(partner));
 }
 for(const actor of gazingActors)if(!links.has(actor)){gazeRig(actor)?.reset();actor.userData.conversationHeading=null;gazingActors.delete(actor);}
 // Turn both roots first. Fixed seats keep their facing and only articulate
 // the upper body, avoiding intersections with tables and furniture.
 for(const [actor,partner] of links){
  const heading=Math.atan2(partner.position.x-actor.position.x,partner.position.z-actor.position.z),fixed=conversationSeat(actor),seatHeading=conversationSeatHeading(actor);
  const pv=portraitView,paired=pv?.dialogue&&pv.position&&((actor===a&&partner===pv.companion)||(partner===a&&actor===pv.companion));
  const blocking=paired&&pv.lateralFrame?.blocking;
  const pose=blocking?.[actor===a?0:1];
  actor.rotation.y=pose?pose.root:fixed?seatHeading:heading;
  actor.updateWorldMatrix(true,false);gazeRig(actor)?.reset();
 }
 for(const [actor,partner] of links){
  const rig=gazeRig(actor);
  if(rig){
   const partnerFace=actorFaceWorld(T,partner),goal=partner.position.clone().setY(partnerFace.y);
   const pv=portraitView,paired=pv?.dialogue&&pv.position&&((actor===a&&partner===pv.companion)||(partner===a&&actor===pv.companion));
   const pose=paired&&pv.lateralFrame?.blocking?.[actor===a?0:1];
   if(pose){
    const own=actorFaceWorld(T,actor),dist=Math.max(.15,Math.hypot(goal.x-own.x,goal.z-own.z));
    // Keep attention on the partner; use the blocked bearing, never the
    // literal camera position. A small natural nod keeps the listener alive.
    const nod=speech?.actor&&speech.actor!==actor ? .014*Math.sin(now*.004) : 0;
    const glance=pose.fixed?0:.05+.06*(.5+.5*Math.sin(now*.0018+(actor===a?0:1.5)));
    const heading=pose.face+wrapAngle(pose.heading-pose.face)*glance;
    goal.x=own.x+Math.sin(heading)*dist;goal.z=own.z+Math.cos(heading)*dist;goal.y+=nod;
   }
   rig.aim(goal,conversationSeat(actor));const dir=rig.direction();actor.userData.conversationHeading=Math.atan2(dir.x,dir.z);}
  else actor.userData.conversationHeading=actor.rotation.y;
  gazingActors.add(actor);
 }
 if(links.size)shadowDirty=true;
}
function conversationHeadings(partner){
 const player=a.userData.conversationHeading??a.rotation.y,peer=partner.userData.conversationHeading??partner.rotation.y;
 return {player,partner:peer,fixed:conversationSeat(partner),pau:partner.userData.npc==='pau'};
}
// The automatic object shot is solved once at the beginning of a gesture.
// Raycast real furniture, not skinned avatars or a guessed desk rectangle.
function interactionBystanders(partner=null){
 const people=[...new Set([...remote.values(),...ambientPeople])];
 return people.filter(o=>o!==a&&o!==partner&&o.parent&&o.visible).map(o=>{
  const y=o.position.y,h=o.userData.aliceModel?.height??1.86,seat=o.userData.networkSeated||o.userData.ambient?.seated;
  const top=seat?Math.min(y+h,actorFaceWorld(T,o).y+.20):y+h+.10;
  return {actor:o,min:[o.position.x-.37,y+.10,o.position.z-.37],max:[o.position.x+.37,top,o.position.z+.37]};
 });
}
function clearSocialShot(p,partner,b){
 const face=actorFaceWorld(T,a),other=actorFaceWorld(T,partner),blockers=interactionBystanders(partner);
 const boxCache=p.socialFurniture??=(cameraOccluders(T,roomGroup));
 const from=new T.Vector3(),dir=new T.Vector3();
 const furnitureClear=(point,pos)=>{from.fromArray(point);dir.fromArray(pos).sub(from);const d=dir.length();return d>.38&&!Number.isFinite(closestCameraObstacle(T,boxCache,from,dir.multiplyScalar(1/d),d-.12,.10));};
 const hallLimit=zone==='hall'?(center,u,d)=>{if(Math.abs(u[0])>.001&&center[0]*u[0]<0){const cross=-center[0]/u[0],z=center[2]+u[2]*cross;if(cross>0&&(!conferenceOpen||Math.abs(z)>1.05))return Math.min(d,Math.max(.35,cross-.24));}return d;}:null;
 const opts={faces:[face.toArray(),other.toArray()],origins:[a.position.toArray(),partner.position.toArray()],headings:[a.rotation.y,partner.rotation.y],room:b,aspect:c.aspect,fov:c.fov,distance:p.distance,blockers,furnitureClear,roomLimit:hallLimit,top:mobileRender?.41:.62,previous:p.socialFrame};
 return socialInteractionShot(opts)||socialInteractionShot({...opts,furnitureClear:()=>true});
}
function interactionGeometry(){
 // Every personal desk is known from the original layout. Other furniture
 // uses the walking footprints. Cache the static office instead of traversing
 // its entire textured geometry for each candidate camera ray.
 const build=()=>cameraObstacleBounds(zone==='dive'?R.map(r=>({x:X(r.desk[0]),z:Z(r.desk[1]),owner:r.id})):[],obs);
 return zone==='hall'?build():(roomGroup.userData.interactionGeometry??=build());
}
function personalTargetInRay(ray){
 if(zone!=='dive')return null;
 const origin=ray.origin.toArray(),direction=ray.direction.toArray(),boxes=interactionGeometry();
 let best=null,depth=Infinity;
 for(const q of targets){
  if(!q.personal||!q.hit||!isActiveTarget(q)||q.prop&&!q.prop.visible)continue;
  const center=[q.hit.x,q.hit.y,q.hit.z],d=targetRayDepth(origin,direction,center,Math.max(.15,q.hit.radius));
  if(d<depth&&clearDeskRay(center,origin,boxes)){best=q;depth=d;}
 }
 return best?{q:best,depth}:null;
}
function automaticObjectShot(p,b,holding=false){
 const face=actorFaceWorld(T,a),personal=DESK_PROP_BY_ACTION[action];
 const tableAction=['type','mouse','calculator','wash','printer','press'].includes(action)||['puzzle','sanitize','webcam','bonsai'].includes(personal?.mode);
 const object=new T.Vector3(p.hit.x,p.hit.y+.06,p.hit.z);
 const reach=Math.hypot(object.x-a.position.x,object.z-a.position.z);
 if(reach>2.2)return null; // distant decorative targets keep the existing view
 const raised=['mask','headset','camera','binoculars','mirror','sip','mic','radio'].includes(personal?.mode)||['phone','coffee','groom'].includes(action);
 const work=tableAction?object.clone().add(new T.Vector3(0,.085,0)):new T.Vector3(a.position.x+Math.sin(p.heading)*.37,Math.max(object.y+.09,face.y-(raised?.22:.47)),a.position.z+Math.cos(p.heading)*.37);
 const visual=a.userData.interaction?.visual;
 let handPoints=null;
 if(holding&&visual?.visible){
  visual.getWorldPosition(work);
  const two=['hug','read','agenda','crystal','mask','headset','camera','binoculars','jewels','bracelet','polish','family','sanitize'].includes(personal?.mode)||['read','jacket','search','pickup','deliver'].includes(action);
  handPoints=interactionArms(a).filter(chain=>chain.hand&&(two||chain.side===1)).map(chain=>chain.hand.getWorldPosition(new T.Vector3()).toArray());
 }

 const boxes=interactionGeometry(),blockers=interactionBystanders();
 const furnitureClear=(point,pos)=>clearDeskRay(point,pos,boxes);
 const canSee=(point,pos)=>!shotBlockers(pos,[point],blockers).length&&furnitureClear(point,pos);
 const roomLimit=zone==='hall'?(center,u,d)=>{if(Math.abs(u[0])>.001&&center[0]*u[0]<0){const cross=-center[0]/u[0],z=center[2]+u[2]*cross;if(cross>0&&(!conferenceOpen||Math.abs(z)>1.05))return Math.min(d,Math.max(.35,cross-.24));}return d;}:null;
 if(holding&&p.objectShot){
  const actual=[face.toArray(),work.toArray(),...(handPoints||[])];
  if(actual.every(point=>{const projected=new T.Vector3(...point).project(c);return Math.abs(projected.x)<.80&&projected.y<.60&&projected.y>-.78&&canSee(point,p.objectShot.position);}))return {...p.objectShot,points:actual};
 }
 const opts={face:face.toArray(),work:work.toArray(),object:object.toArray(),heading:p.heading,aspect:c.aspect,fov:c.fov,room:b,distance:p.distance,preferredSide:p.preferredSide,canSee,roomLimit,tableAction,holding,handPoints,desk:!!p.target?.personal};
 let shot=objectInteractionShot(opts);
 if(!shot?.visible?.work||!shot?.visible?.hands?.every(Boolean)){const alt=objectInteractionShot({...opts,canSee:furnitureClear});if(alt?.visible?.work&&alt?.visible?.hands?.every(Boolean)||!shot)shot=alt;}
 if(opts.desk&&!tableAction&&(!shot?.visible?.work||!shot?.visible?.hands?.every(Boolean))){const close=objectInteractionShot({...opts,holding:true,canSee:furnitureClear});if(close?.visible?.work&&close?.visible?.hands?.every(Boolean))shot=close;}
 if(shot)shot.points=[opts.face,opts.work,...(handPoints||[[work.x+.16*Math.cos(p.heading),work.y,work.z-.16*Math.sin(p.heading)],[work.x-.16*Math.cos(p.heading),work.y,work.z+.16*Math.sin(p.heading)]]),...(holding?[]:[opts.object])];
 return shot;
}
// Raycast actual triangles for the two executive offices rather than
// the bounding boxes of merged furniture materials (which span the room).
function executiveVisibility(){
 roomGroup.updateMatrixWorld(true);
 const list=worldPickMeshes(roomGroup,true).filter(mesh=>!mesh.isSkinnedMesh).map(mesh=>{
  let wall=null,skip=false;
  for(let o=mesh;o&&o!==roomGroup;o=o.parent){wall=o.userData.wall||wall;if(o.userData.roof||o.userData.city||o.userData.doorPortal||o.userData.corridor)skip=true;}
  if(skip)return null;
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
  return {mesh,wall};
 }).filter(Boolean),ray=new T.Raycaster(),dir=new T.Vector3(),hits=[];
 return (point,shot)=>{
  dir.copy(point).sub(shot.position);const distance=dir.length();dir.divideScalar(distance);
  const cos=Math.max(.1,dir.dot(shot.forward));ray.set(shot.position,dir);
  ray.near=shot.near/cos;ray.far=distance-.085;
  if(ray.near>=ray.far)return false;
  for(const {mesh,wall} of list){
   if(shot.cuts.includes(wall))continue;
   hits.length=0;ray.intersectObject(mesh,false,hits);if(hits.length)return false;
  }
  return true;
 };
}
function portraitCamera(dt){
 const p=portraitView,b=bounds();
 if(!p)return false;
 if(p.companion&&(!ambientPeople.includes(p.companion)&&!Array.from(remote.values()).includes(p.companion)||Math.hypot(p.companion.position.x-a.position.x,p.companion.position.z-a.position.z)>4.1)){if(p.dialogue){finishInteractionView();return false;}p.companion=null;p.kind='free';p.dirty=true;closeDialogueQuality=false}
 const partner=p.companion,interaction=p.kind==='interaction',focus=new T.Vector3(a.position.x,action==='sit'?a.position.y+(interaction?1.06:1.24):interaction?1.05:1.26,a.position.z);
 // Include the object in the shot without centering away from the avatar.
 // A small offset is particularly important on narrow mobile screens.
 if(interaction&&p.hit){const dx=p.hit.x-focus.x,dz=p.hit.z-focus.z,d=Math.hypot(dx,dz);if(d>.01){const k=Math.min(.22,.32/d);focus.x+=dx*k;focus.z+=dz*k;}}
 if(partner){
  if(interaction){const face=actorFaceWorld(T,partner),playerFace=actorFaceWorld(T,a);focus.copy(face).add(playerFace).multiplyScalar(.5);focus.y-=.40;}
  else{focus.x=(focus.x+partner.position.x)/2;focus.z=(focus.z+partner.position.z)/2;focus.y=(focus.y+partner.position.y+1.26)/2+(mobileRender?.14:.05)}
 }
 // Only recalculate collision rays on changes or at a modest rate in a
 // multiplayer two-shot. Static scenes do not add a per-frame ray cast.
 const now=performance.now(),interactionLens=interaction?.88*(p.userZoom??1):1;
 if(interaction&&p.manualOrbit){
  if(c.near!==.1){c.near=.1;c.updateProjectionMatrix();}
  const m=p.manualOrbit,hallLimit=zone==='hall'?(center,u,d)=>{if(Math.abs(u.x)>.001&&center.x*u.x<0){const cross=-center.x/u.x,z=center.z+u.z*cross;if(cross>0&&(!conferenceOpen||Math.abs(z)>1.05))return Math.min(d,Math.max(.35,cross-.24));}return d;}:null;
  const shot=interactionOrbitShot(T,{...m,room:b,obstacles:p.orbitFurniture??=cameraOccluders(T,roomGroup),roomLimit:hallLimit});
  p.position=shot.position;p.look=shot.look;c.position.copy(shot.position);c.lookAt(shot.look);
  if(c.zoom!==shot.zoom||c.aspect!==innerWidth/innerHeight){c.aspect=innerWidth/innerHeight;c.zoom=shot.zoom;c.updateProjectionMatrix();}c.updateMatrixWorld(true);
  const direction=c.getWorldDirection(new T.Vector3());viewYaw=Math.atan2(direction.x,direction.z);avatarViewOpacity(1);updateWallCutaway(dt,false);
  return true;
 }
 // Every dialogue, including seated managers, stage NPCs, cleaners,
 // Roby and multiplayer peers, uses the same eye-level cinematic two-shot.
 if(partner&&interaction&&p.dialogue){
  const source=[a,partner],key=[a.position.x,a.position.z,partner.position.x,partner.position.z,a.userData.aliceModel?.height??0,partner.userData.aliceModel?.height??0,c.aspect];
  const old=p.lateralKey;
  // Do not chase head motion or speech-bubble height. Reframe only if someone
  // actually changes position, the native rig loads, or the viewport resizes.
  const changed=old&&key.some((v,i)=>Math.abs(v-old[i])>(i<4?.34:.025));
  if(p.dirty||!p.lateralFrame&&!p.dialogueAttempted||changed&&now-p.lastCheck>700){
   const bubble=$('speechBubble'),narrow=c.aspect<.88;
   // The card is always at the top. Preserve the approved blocking and
   // lens of non-executive dialogues; only compensate vertically if a long
   // line actually overlaps a head.
   const topNdc=narrow?.69:.76,bottomNdc=T.MathUtils.clamp(1-2*(Math.max(62,bubble.offsetHeight)+24)/innerHeight,.48,.78);
   const bubbleBottom=!bubble.hidden?bubble.getBoundingClientRect().bottom:64;
   const textSafeTop=T.MathUtils.clamp(1-2*(bubbleBottom+10)/innerHeight,.17,.69);
   const seats=source.map(o=>conversationSeat(o)?conversationSeatHeading(o):null);
   const faces=source.map(o=>{const f=actorFaceWorld(T,o),d=o.position.clone().sub(f).setY(0),len=d.length();if(len>.03)f.addScaledVector(d,Math.min(.10,len*.60)/len);return f;});
   const heads=source.map(o=>{const id=o.userData.npc||o.userData.role;return ['annalisa','cleaner1'].includes(id)?.35:['carla','pau','mirko','cleaner2'].includes(id)?.30:.28;});
   const furniture=p.lensFurniture??=dialogueObstacles(T,roomGroup);
   const bystanders=interactionBystanders(partner).map(o=>new T.Box3(new T.Vector3(...o.min),new T.Vector3(...o.max)));
   const opts={faces,origins:source.map(o=>o.position.clone()),aspect:c.aspect,fov:48,room:b,obstacles:furniture,bystanders,distance:p.distance,topNdc,bottomNdc,seats,headWidths:heads,previous:p.lateralFrame,zone,conferenceOpen};
   const executive=['pau','carla'].includes(partner.userData.npc)&&p.managerShot;
   let shot=executive?executiveDialogueShot(T,{...opts,headings:source.map(o=>o.userData.conversationHeading??o.rotation.y),headWidths:heads,topNdc:textSafeTop,canSee:executiveVisibility()}):null;
   shot??=dialogueLens(T,opts);
   // Keep the accepted non-executive viewpoint, with only a tiny vertical
   // correction when a particularly long upper subtitle needs extra space.
   if(shot&&!shot.executive&&shot.envelopes?.length&&shot.headNdc?.length){
    const delta=Math.max(0,Math.max(...shot.envelopes.map(e=>e.maxY))-textSafeTop);
    if(delta>.015){
     const depth=Math.max(...shot.headNdc.map(h=>h.depth)),vertical=delta*Math.tan(Math.PI*24/180)*depth/shot.zoom;
     shot.look=shot.look.clone().add(new T.Vector3(0,vertical,0));
    }
   }
   // A conservative in-room fallback only if the actors are in an unusual
   // position for which no optical two-shot can be constructed.
   if(!shot){
    const hallLimit=zone==='hall'?(center,u,d)=>{if(Math.abs(u.x)>.001&&center.x*u.x<0){const cross=-center.x/u.x,z=center.z+u.z*cross;if(cross>0&&(!conferenceOpen||Math.abs(z)>1.05))return Math.min(d,Math.max(.35,cross-.24));}return d;}:null;
    shot=cinematicDialogueShot(T,{...opts,obstacles:cameraOccluders(T,roomGroup),roomLimit:hallLimit});
   }
   if(shot){shot.blocking??=dialogueBlocking(opts.origins,shot.position,seats);const first=!p.lateralFrame;p.lateralFrame=shot;p.position=shot.position;p.poseCamera=shot.position.clone();p.look=shot.look;p.renderZoom=shot.zoom;p.yaw=shot.yaw;p.pitch=shot.pitch;if(first){p.dialogueStart=now;if(partner.userData.cleaner)parkDialogueCart(partner,shot.position,a);updateConversationGazes(now);shadowDirty=true;}}
   p.lateralKey=key;p.dialogueAttempted=true;p.dirty=false;p.lastCheck=now;
  }
  if(p.lateralFrame&&p.position){
   // Use the fitted optical zoom directly, rather than reducing
   // every dialogue by the walking/gesture camera's zoom multiplier.
   // Stationary two-shot: no swing between speaking characters.
   const zoom=p.renderZoom*(p.userZoom??1);
   c.position.copy(p.position);c.lookAt(p.look);const near=p.lateralFrame.executive?p.lateralFrame.near:.1;if(Math.abs(c.zoom-zoom)>.0001||c.aspect!==innerWidth/innerHeight||c.near!==near){c.aspect=innerWidth/innerHeight;c.zoom=zoom;c.near=near;c.updateProjectionMatrix();}c.updateMatrixWorld(true);
   const direction=c.getWorldDirection(new T.Vector3());viewYaw=Math.atan2(direction.x,direction.z);avatarViewOpacity(1);updateWallCutaway(dt,false);
   return true;
  }
 }
 // Carla and Pau have a dedicated lateral visitor-side conversation shot.
 // Neither character nor the desk is relocated to get this framing.
 if(partner&&interaction&&p.managerShot){
  if(p.dirty||!p.managerFrame){
   const vp=managerViewport(innerWidth,innerHeight);
   roomGroup.updateMatrixWorld(true);const meshes=worldPickMeshes(roomGroup,true),ray=new T.Raycaster(),from=new T.Vector3(),dir=new T.Vector3(),hits=[];
   const canSee=(point,pos)=>{from.fromArray(pos);dir.fromArray(point).sub(from);const length=dir.length();if(length<.35)return false;ray.set(from,dir.multiplyScalar(1/length));ray.near=.08;ray.far=length-.05;for(const mesh of meshes){hits.length=0;ray.intersectObject(mesh,false,hits);if(hits.length)return false;}return true;};
   const opts={playerFace:actorFaceWorld(T,a).toArray(),managerFace:actorFaceWorld(T,partner).toArray(),playerOrigin:a.position.toArray(),managerOrigin:partner.position.toArray(),room:b,aspect:vp.aspect,fov:c.fov,distance:p.distance,canSee};
   // Always stay on the side axis even if props make a perfect angle impossible.
   const shot=managerSideShot(opts)||managerSideShot({...opts,canSee:()=>true});
   if(shot){p.managerFrame=shot;p.position=new T.Vector3(...shot.position);p.look=new T.Vector3(...shot.look);p.renderZoom=shot.zoom;p.yaw=shot.yaw;p.pitch=shot.pitch;p.dirty=false;p.lastCheck=now;}
  }
  if(p.managerFrame&&p.position){
   c.position.copy(p.position);c.lookAt(p.look);if(c.aspect!==innerWidth/innerHeight||c.zoom!==p.renderZoom*interactionLens){c.aspect=innerWidth/innerHeight;c.zoom=p.renderZoom*interactionLens;c.updateProjectionMatrix();}c.updateMatrixWorld(true);
   const direction=c.getWorldDirection(new T.Vector3());viewYaw=Math.atan2(direction.x,direction.z);avatarViewOpacity(1);updateWallCutaway(dt,false);
   return true;
  }
 }
 // The group camera never picks its angle through the body of a third Diva.
 // Reframe only for meaningful participant motion; moving bystanders are
 // handled by a temporary camera cutaway rather than an expensive new solve.
 if(partner&&interaction&&!p.manual&&!p.managerShot&&!p.robyShot){
  const key=[a.position.x,a.position.z,partner.position.x,partner.position.z,a.rotation.y,partner.rotation.y];
  if(p.dirty||!p.socialAttempted||now-p.lastCheck>700&&key.some((v,i)=>Math.abs(v-(p.socialKey?.[i]??v))>(i<4?.20:.50))){
   const shot=clearSocialShot(p,partner,b);p.socialAttempted=true;p.socialKey=key;if(shot){p.socialFrame=shot;p.position=new T.Vector3(...shot.position);p.look=new T.Vector3(...shot.look);p.renderZoom=shot.zoom;p.yaw=shot.yaw;p.pitch=shot.pitch;}
   p.dirty=false;p.lastCheck=now;
  }
  if(p.socialFrame&&p.position){
   c.position.copy(p.position);c.lookAt(p.look);if(c.zoom!==p.renderZoom*interactionLens){c.zoom=p.renderZoom*interactionLens;c.updateProjectionMatrix();}c.updateMatrixWorld(true);
   const direction=c.getWorldDirection(new T.Vector3());viewYaw=Math.atan2(direction.x,direction.z);avatarViewOpacity(1);updateWallCutaway(dt,false);
   return true;
  }
 }
 // Dedicated two-shot for dialogue gestures. Both participants' heads and
 // shoulders must fit the viewport; room obstacles are lightweight boxes.
 if(partner&&interaction&&!p.manual){
  if(p.twoShot){
   if(p.dirty||!p.position||now-p.lastCheck>450){
    if(!p.dialogueObstacles)p.dialogueObstacles=cameraOccluders(T,roomGroup);
    const base=conversationHeadings(partner);
    const heading=base.partner;
    const hallLimit=zone==='hall'?(center,u,d)=>{if(Math.abs(u.x)>.001&&center.x*u.x<0){const cross=-center.x/u.x,z=center.z+u.z*cross;if(cross>0&&(!conferenceOpen||Math.abs(z)>1.05))return Math.min(d,Math.max(.35,cross-.24));}return d;}:null;
    const bubble=$('speechBubble'),rect=!bubble.hidden?bubble.getBoundingClientRect():null;
    const narrow=c.aspect<.88,topNdc=Math.min(narrow?.34:.58,rect?.height?1-2*rect.bottom/innerHeight-.045:narrow?.31:.58);
    const opts={face:actorFaceWorld(T,partner),heading,robyOrigin:partner.position,playerFace:actorFaceWorld(T,a),playerOrigin:a.position,playerHeading:base.player,aspect:c.aspect,fov:c.fov,room:b,obstacles:p.dialogueObstacles,distance:p.distance,previous:p.dialogueShot,topNdc,bothFaces:true,turnLimits:[0,0],upperBody:true,roomLimit:hallLimit};
    let shot=robyDialogueShot(T,opts);
    if(!shot||!shot.visible)shot=robyDialogueShot(T,{...opts,obstacles:[]})||shot;
    if(shot){p.dialogueShot=shot;p.position=shot.position;p.look=shot.look;p.renderZoom=shot.zoom;p.yaw=shot.yaw;p.pitch=shot.pitch;p.dirty=false;p.lastCheck=now;}
   }
   if(p.dialogueShot&&p.position){
    c.position.copy(p.position);c.lookAt(p.look);if(c.zoom!==p.renderZoom*interactionLens){c.zoom=p.renderZoom*interactionLens;c.updateProjectionMatrix();}c.updateMatrixWorld(true);
    const direction=c.getWorldDirection(new T.Vector3());viewYaw=Math.atan2(direction.x,direction.z);avatarViewOpacity(1);updateWallCutaway(dt,false);
    return true;
   }
  }
  if(p.dirty||!p.position||now-p.lastCheck>450){
   if(!p.dialogueObstacles)p.dialogueObstacles=cameraOccluders(T,roomGroup);
   const hallLimit=zone==='hall'?(center,u,d)=>{if(Math.abs(u.x)>.001&&center.x*u.x<0){const cross=-center.x/u.x,z=center.z+u.z*cross;if(cross>0&&(!conferenceOpen||Math.abs(z)>1.05))return Math.min(d,Math.max(.35,cross-.24));}return d;}:null;
   let shot=dialogueShot(T,{faces:[actorFaceWorld(T,a),actorFaceWorld(T,partner)],headings:[a.rotation.y,partner.rotation.y+(partner.userData.managerLook??0)],aspect:c.aspect,fov:c.fov,room:b,obstacles:p.dialogueObstacles,distance:p.distance,previous:p.dialogueShot,roomLimit:hallLimit});
   if(!shot)shot=dialogueShot(T,{faces:[actorFaceWorld(T,a),actorFaceWorld(T,partner)],headings:[a.rotation.y,partner.rotation.y],aspect:c.aspect,fov:c.fov,room:b,obstacles:[],distance:p.distance,previous:p.dialogueShot,roomLimit:hallLimit});
   if(shot){p.dialogueShot=shot;p.position=shot.position;p.look=shot.look;p.renderZoom=shot.zoom;p.yaw=shot.yaw;p.pitch=shot.pitch;p.dirty=false;p.lastCheck=now;}
  }
  if(p.dialogueShot&&p.position){
   c.position.copy(p.position);c.lookAt(p.look);if(c.zoom!==p.renderZoom*interactionLens){c.zoom=p.renderZoom*interactionLens;c.updateProjectionMatrix();}c.updateMatrixWorld(true);
   const direction=c.getWorldDirection(new T.Vector3());viewYaw=Math.atan2(direction.x,direction.z);avatarViewOpacity(1);updateWallCutaway(dt,false);
   return true;
  }
 }
 // Dedicated framing for props: score face, both hands and the real object.
 // The camera is locked for the whole gesture; walking, seats, manual orbit
 // and the established two-person dialogue camera retain their own paths.
 if(interaction&&!partner&&!p.sitting&&!p.manual&&p.hit){
  const state=a.userData.interaction,personal=DESK_PROP_BY_ACTION[action];
  const carried=!['type','mouse','calculator','wash','printer','press'].includes(action)&&!['puzzle','sanitize','webcam'].includes(personal?.mode);
  // A second visibility check only after the actual item has been lifted.
  // Never run furniture raycasts every frame, nor change an already clear shot.
  const lifted=carried&&state?.visual?.visible&&now-state.start>state.duration*.33&&!p.holdChecked;
  if(lifted)p.holdChecked=true;
  const needsHeld=lifted;
  if(p.dirty||!p.objectShotAttempted||needsHeld){
   p.objectShotAttempted=true;const next=automaticObjectShot(p,b,!!needsHeld);if(next)p.objectShot=next;
   if(p.objectShot){p.position=new T.Vector3(...p.objectShot.position);p.look=new T.Vector3(...p.objectShot.look);p.renderZoom=p.objectShot.zoom;p.yaw=p.objectShot.yaw;p.pitch=p.objectShot.pitch;p.dirty=false;p.lastCheck=now;}
  }
  if(p.objectShot){
   c.position.copy(p.position);c.lookAt(p.look);if(c.zoom!==p.renderZoom*interactionLens){c.zoom=p.renderZoom*interactionLens;c.updateProjectionMatrix();}c.updateMatrixWorld(true);
   const direction=c.getWorldDirection(new T.Vector3());viewYaw=Math.atan2(direction.x,direction.z);avatarViewOpacity(1);updateWallCutaway(dt,false);
   return true;
  }
 }
 if(p.dirty||!p.position||action==='sit'&&p.look&&now-p.lastCheck>95&&focus.distanceTo(p.look)>.035||partner&&now-p.lastCheck>220){
  const obstacles=interaction?interactionGeometry().map(b=>new T.Box3(new T.Vector3(...b.min),new T.Vector3(...b.max))):null,meshes=interaction?null:worldPickMeshes(roomGroup,true);
  const firstObstacle=(from,dir,far)=>{if(obstacles)return closestCameraObstacle(T,obstacles,from,dir,far);portraitRay.set(from,dir);portraitRay.far=far;portraitRay.near=.20;return portraitRay.intersectObjects(meshes,false)[0]?.distance??Infinity;};
  const handFocus=interaction&&!p.sitting&&!p.managerShot?new T.Vector3(a.position.x+Math.sin(p.heading)*.35,a.position.y+(['type','mouse','calculator','wash','printer','press'].includes(action)?1.17:1.30),a.position.z+Math.cos(p.heading)*.35):null;
  const evaluate=(yaw,pitch=p.pitch)=>{
   const dx=Math.sin(yaw),dz=Math.cos(yaw),sy=Math.sin(pitch),cp=Math.cos(pitch);
   let dist=p.distance;
   if(dx>.0001)dist=Math.min(dist,(b.x-.24-focus.x)/(dx*cp));else if(dx<-.0001)dist=Math.min(dist,(-b.x+.24-focus.x)/(dx*cp));
   if(dz>.0001)dist=Math.min(dist,(b.z-.24-focus.z)/(dz*cp));else if(dz<-.0001)dist=Math.min(dist,(-b.z+.24-focus.z)/(dz*cp));
   if(zone==='hall'&&Math.abs(dx)>.001&&focus.x*dx<0){const cross=-focus.x/(dx*cp),z=focus.z+dz*cp*cross;if(cross>0&&(!conferenceOpen||Math.abs(z)>1.05))dist=Math.min(dist,Math.max(.35,cross-.24))}
   dist=Math.max(.35,dist);
   const v=new T.Vector3(dx*cp,sy,dz*cp).normalize();
   // Check the existing room geometry rather than hiding a wall or desk.
   const obstruction=firstObstacle(focus,v,dist);if(Number.isFinite(obstruction))dist=Math.min(dist,Math.max(.30,obstruction-.12));
   const pos=focus.clone().addScaledVector(v,dist);pos.y=T.MathUtils.clamp(pos.y,.45,b.h-.38);
   // A desk partition may not block the face ray, yet hide the hands.
   // Test the front-of-body work area as well, at interaction setup only.
   let handsClear=true;
   if(handFocus){const dir=pos.clone().sub(handFocus),length=dir.length();if(length>.28)handsClear=!Number.isFinite(firstObstacle(handFocus,dir.normalize(),length-.08));}
   return {pos,dist,yaw,pitch,handsClear}
  };
  let best=evaluate(p.yaw);
  if(interaction&&!p.manual){
   // Try both sides, then forward-quarter views if a cabinet or wall blocks
   // the profile. Never choose a rear angle for automatic interactions.
   const ideal=p.managerShot?.94:p.sitting?.92:.70;const score=v=>Math.min(v.dist,p.distance)-1.05*Math.abs(ideal-Math.abs(Math.atan2(Math.sin(v.yaw-p.heading),Math.cos(v.yaw-p.heading))))+(Math.sign(Math.sin(v.yaw-p.heading))===p.preferredSide?2.3:0)+(v.handsClear?2.2:0)-(v.dist<1.35?3:0);
   for(const delta of (p.managerShot?[-p.side*.94,p.side*.63,-p.side*.63,p.side*1.20,-p.side*1.20]:[-p.side*ideal,p.side*.42,-p.side*.42,p.side*1.03,-p.side*1.03])){
    const v=evaluate(p.heading+delta);if(score(v)>score(best))best=v;
   }
   if(best.dist<2.25||!best.handsClear){for(const delta of [p.side*ideal,-p.side*ideal,p.side*.42,-p.side*.42]){const v=evaluate(p.heading+delta,p.managerShot?.30:.50);if(score(v)>score(best))best=v;}}
   p.yaw=best.yaw;p.side=Math.sign(Math.sin(best.yaw-p.heading))||p.side;
  }
  // A monitor or a nearby wall can block the exact frontal angle. For
  // automatic shots prefer a clear three-quarter view on either side.
  if(!interaction&&p.kind!=='free'&&p.kind!=='social'&&best.dist<1.6&&!p.manual){
   for(const delta of [-.65,.65,-1.15,1.15]){const v=evaluate(p.yaw+delta);if(v.dist>best.dist+.1)best=v}
  }
  p.position=best.pos;p.look=focus.clone();p.dirty=false;p.lastCheck=now;
  // A retracting camera also widens the lens, rather than enlarging the
  // character to a face-filling close-up when furniture is nearby.
  p.renderZoom=interaction?T.MathUtils.clamp(best.dist/Math.min(p.distance,p.managerShot?2.70:(mobileRender?4.40:4.15)),p.managerShot?.38:.12,1):1;
 }
 c.position.copy(p.position);c.lookAt(p.look);const zoom=(p.renderZoom??1)*interactionLens;if(c.zoom!==zoom){c.zoom=zoom;c.updateProjectionMatrix();}c.updateMatrixWorld(true);
 // Leave world geometry solid; no new cutaway from this mode.
 const direction=c.getWorldDirection(new T.Vector3());viewYaw=Math.atan2(direction.x,direction.z);
 avatarViewOpacity(1);updateWallCutaway(dt,false);
 return true;
}
$('conversationClose').onclick=()=>{if(portraitView?.dialogue){dismissedConversation=portraitView.incomingKey??null;updateActionLifecycle(performance.now(),true);finishInteractionView();followCamera(0);}};
$('portraitView').onclick=()=>{if(cinematic||modal)return;if(portraitView){if(!finishInteractionView())endPortraitView();followCamera(0)}else if(Math.hypot(joyX,joyY)<=JOY_DEADZONE&&!path.length&&!Object.values(keys).some(Boolean))beginPortraitView()};
function resetView(){endPortraitView();manualLook=false;mobileOrbit=false;lookYaw=lookPitch=panX=panZ=panY=0;$('cameraReset').hidden=true}
function startLook(){if(!manualLook){cameraTransition=null;const dir=new T.Vector3();c.getWorldDirection(dir);lookYaw=Math.atan2(dir.x,dir.z);lookPitch=Math.asin(dir.y);manualLook=true;$('cameraReset').hidden=false}}
let walkZoomReturn=null;
function refreshZoomControls(){$('zoomIn').disabled=cameraZoom>=2.4;$('zoomOut').disabled=cameraZoom<=(mobileRender?MOBILE_WIDE_ZOOM:MIN_ZOOM);$('zoomFit').setAttribute('aria-pressed',String(cameraZoom<=MIN_ZOOM))}
function setZoom(value,roomOverview=false){walkZoomReturn=null;cameraTransition=null;cameraZoom=T.MathUtils.clamp(value,mobileRender&&!roomOverview?MOBILE_WIDE_ZOOM:MIN_ZOOM,2.4);if(cameraZoom<=DEFAULT_ZOOM)resetView();refreshZoomControls();followCamera(0,false)}
// A manual zoom is an inspection only. When walking resumes, restore the
// existing device-specific framing in a short smooth transition.
function restoreWalkingZoom(dt,walking){
 if(walking&&!walkZoomReturn&&Math.abs(cameraZoom-START_ZOOM)>.00001){
  walkZoomReturn={from:cameraZoom,elapsed:0};previousZoom=START_ZOOM;cameraTransition=null;
 }
 if(!walkZoomReturn)return;
 walkZoomReturn.elapsed+=dt;
 const t=T.MathUtils.clamp(walkZoomReturn.elapsed/(mobileRender?.30:.22),0,1),e=1-Math.pow(1-t,3);
 cameraZoom=T.MathUtils.lerp(walkZoomReturn.from,START_ZOOM,e);
 if(t>=1){cameraZoom=START_ZOOM;walkZoomReturn=null}
 refreshZoomControls();
}
function pinchDistance(){let [p,q]=worldPointers.values();return Math.hypot(p.x-q.x,p.y-q.y)}
r.domElement.onpointerdown=e=>{const orbit=e.button===2&&(portraitView?.kind==='interaction'||desktopMovement&&desktopMode==='point');if(modal||cinematic||portraitView?.dialogue||(e.button>0&&!orbit))return;if(beginDesktopHold(e))return;if(worldPointers.size===0)skipTap=orbit;worldPointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});r.domElement.setPointerCapture?.(e.pointerId);if(worldPointers.size===2){skipTap=true;pinch={distance:Math.max(1,pinchDistance()),zoom:cameraZoom,portraitDistance:portraitView?.distance,portraitUserZoom:portraitView?.userZoom??1,portraitOrbitRadius:portraitView?.manualOrbit?.radius,midX:(Array.from(worldPointers.values())[0].x+e.clientX)/2,midY:(Array.from(worldPointers.values())[0].y+e.clientY)/2,panX,panZ,panY}}};
r.domElement.onpointermove=e=>{
 if(modal||cinematic||portraitView?.dialogue)return;if(moveDesktopHold(e))return;const p=worldPointers.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(Math.hypot(p.x-p.sx,p.y-p.sy)>(mobileRender?12:8))skipTap=true;
 if(pinch&&worldPointers.size===2){
  const [a,b]=worldPointers.values(),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,dist=pinchDistance(),change=Math.abs(dist-pinch.distance);
  if(portraitView){const p=portraitView,k=pinch.distance/Math.max(1,pinchDistance());if(p.kind==='interaction'){if(p.manualOrbit)p.manualOrbit.radius=T.MathUtils.clamp((pinch.portraitOrbitRadius??p.manualOrbit.radius)*k,.65,6.6);else p.userZoom=T.MathUtils.clamp(pinch.portraitUserZoom/k,.58,1.65);}else{p.distance=T.MathUtils.clamp((pinch.portraitDistance??p.distance)*k,1.05,5.8);p.dirty=true;}followCamera(0);return;}
  setZoom(pinch.zoom*pinchDistance()/pinch.distance);
  const mxDelta=mx-pinch.midX,myDelta=my-pinch.midY,mag=Math.hypot(mxDelta,myDelta),threshold=Math.max(2,change*.56);
  if(!mobileRender&&cameraZoom>DEFAULT_ZOOM&&(mag>threshold||pinch.panning)){if(mag>threshold){startLook();pinch.panning=true}const k=.009*Math.max(0,1-threshold/Math.max(1,mag));panX=T.MathUtils.clamp(pinch.panX+Math.cos(lookYaw)*mxDelta*k,-4,4);panZ=T.MathUtils.clamp(pinch.panZ-Math.sin(lookYaw)*mxDelta*k,-4,4);panY=T.MathUtils.clamp(pinch.panY+myDelta*k,-1.7,1.7);followCamera(0)}
 }else if(skipTap&&portraitView&&worldPointers.size===1){if(portraitView.kind==='interaction'){startInteractionOrbit(portraitView);const orbit=portraitView.manualOrbit;orbit.yaw-=dx*.009;orbit.pitch=T.MathUtils.clamp(orbit.pitch+dy*.006,-.24,.67);followCamera(0);}else{portraitView.yaw-=dx*.009;portraitView.pitch=T.MathUtils.clamp(portraitView.pitch+dy*.006,-.22,.67);portraitView.manual=true;portraitView.dirty=true;followCamera(0);}
 }else if(skipTap&&mobileRender&&worldPointers.size===1&&cameraZoom>MIN_ZOOM){if(joyId===null&&!path.length){if(manualLook)resetView();if(!mobileOrbit){mobileOrbit=true;mobileYawTarget=mobileCameraYaw;}mobileYawTarget-=dx*.0045;$('cameraReset').hidden=false;}}else if(skipTap&&cameraZoom>DEFAULT_ZOOM&&worldPointers.size===1){startLook();lookYaw+=dx*.0045;lookPitch=T.MathUtils.clamp(lookPitch+dy*.0045,-1.08,.50);followCamera(0)}
};
$('cameraReset').onclick=()=>{if(cinematic||modal)return;if(portraitView?.kind==='interaction'&&portraitView.manualOrbit){const p=portraitView;p.manualOrbit=null;p.manual=false;p.userZoom=1;p.dirty=true;p.position=null;p.poseCamera=null;p.lateralFrame=null;$('cameraReset').hidden=true;followCamera(0);return;}if(mobileRender)mobileYawTarget=mobileCameraYaw=a.rotation.y;resetView();followCamera(0)};

function endPointer(e,cancel=false){if(endDesktopHold(e,cancel))return;if(!worldPointers.has(e.pointerId))return;const tap=!cancel&&!skipTap&&worldPointers.size===1;worldPointers.delete(e.pointerId);if(worldPointers.size<2)pinch=null;if(tap&&(!portraitView||portraitView.kind==='interaction'))tapWorld(e)}
r.domElement.onpointerup=e=>endPointer(e);
r.domElement.onpointercancel=r.domElement.onlostpointercapture=e=>endPointer(e,true);
r.domElement.addEventListener('contextmenu',e=>{if(portraitView?.kind==='interaction'||desktopMovement&&desktopMode==='point')e.preventDefault()});
addEventListener('pointerup',e=>endDesktopHold(e));addEventListener('pointercancel',e=>endDesktopHold(e,true));
if(desktopMovement){let saved='joystick';try{saved=localStorage.getItem('diva-desktop-movement-v1')||saved}catch{}setDesktopMovement(['arrows','joystick','point'].includes(saved)?saved:'joystick');}

r.domElement.addEventListener('wheel',e=>{if(modal||cinematic||portraitView?.dialogue)return;e.preventDefault();if(portraitView)portraitZoom(Math.exp(e.deltaY*.0015));else setZoom(cameraZoom*Math.exp(-e.deltaY*.0015))},{passive:false});
$('zoomIn').onclick=()=>{if(!cinematic&&!modal){if(portraitView)portraitZoom(1/1.3);else setZoom(cameraZoom*1.3);}};$('zoomOut').onclick=()=>{if(!cinematic&&!modal){if(portraitView)portraitZoom(1.3);else setZoom(cameraZoom/1.3);}};$('zoomFit').onclick=()=>{if(cinematic||modal)return;if(portraitView)endPortraitView();if(cameraZoom<=MIN_ZOOM)setZoom(previousZoom);else{previousZoom=cameraZoom;setZoom(MIN_ZOOM,true)}};setZoom(cameraZoom);

// Camera-relative movement uses a fixed reference per gesture, so a held
// direction never spins endlessly as the camera follows the avatar.
function updateWallCutaway(dt=0,immediate=false){
 const b=bounds(),fx=Math.sin(viewYaw),fz=Math.cos(viewYaw);
 if(cutawayRoom!==roomGroup||immediate){cutawayRoom=roomGroup;cutawayState={};conferenceFade=1;}
 const sides={left:[c.position.x+b.x,fx],right:[b.x-c.position.x,-fx],back:[c.position.z+b.z,fz],front:[b.z-c.position.z,-fz]};
 for(const [side,[distance,facing]] of Object.entries(sides)){
  // Ordinary third-person play always retains the actual walls, including
  // the shared doorway wall. Only an explicitly zoomed-out overview cuts
  // away the camera-side wall to expose the room.
  const hidden=cutawayState[side],overview=!portraitView&&(mobileRender?cameraZoom<=MIN_ZOOM:cameraZoom<DEFAULT_ZOOM)&&!walkZoomReturn;
  const mobileWalk=mobileRender&&!portraitView&&!manualLook&&cameraZoom>MIN_ZOOM;
  const dialogueCut=portraitView?.dialogue&&!portraitView.manualOrbit&&portraitView.lateralFrame?.telephoto&&portraitView.lateralFrame.cuts.includes(side);
  cutawayState[side]=dialogueCut||(!mobileWalk&&overview&&(distance<-.02||(distance<(hidden?.12:.04)&&facing>(hidden?-.22:-.10))));
 }
 // In ordinary play no synthetic outside floor or cutaway is needed.
 if(rearFloor)rearFloor.visible=false;
 if(mobileRender&&!portraitView&&cameraZoom>MIN_ZOOM)rearCutaway=Object.values(cutawayState).some(Boolean);
 const outside=cameraDoorway();
 if(cameraEntry){
  const k=doorCoordinates(cameraEntry,c.position.x,c.position.z),n=doorOut(cameraEntry);
  if(k.depth<-.28)cameraEntry=null;
 }
 for(const o of roomGroup.children){
  if(o.userData.wall)o.visible=!cutawayState[o.userData.wall];
  if(o.userData.corridor==='right')o.visible=!cutawayState.right;
  if(o.userData.corridor==='front')o.visible=!cutawayState.front;
  if(o.userData.city)updateCityView(o,b);
  if(o.userData.relaxNight)o.visible=!cutawayState.back&&c.position.z>-b.z-.3;
  if(o.userData.roof)o.visible=portraitView?.dialogue&&portraitView.lateralFrame?.telephoto&&!portraitView.manualOrbit?true:mobileRender&&!portraitView&&!manualLook&&cameraZoom>MIN_ZOOM?true:!(mobileRender&&rearCutaway)&&(portraitView||(mobileRender?cameraZoom>MIN_ZOOM:cameraZoom>=DEFAULT_ZOOM))&&c.position.y<b.h-.15&&(rearCutaway||!!outside||!!cameraEntry||(Math.abs(c.position.x)<b.x-.05&&Math.abs(c.position.z)<b.z-.05));
 }
 // Only fade the meeting-room divider when it lies directly between
 // the avatar and camera or the camera touches its frame. Never alter
 // the furnishings, partition shape, glass tint or normal view.
 if(zone==='hall'){
  // Glass remains translucent by design; walking across the divider
  // must not dissolve all its frames and fixed glass panels.
  const near=1-T.MathUtils.smoothstep(Math.abs(c.position.x),.04,.22);
  const inOpenDoor=conferenceOpen&&Math.abs(c.position.z)<1.08;
  const ax=a.position.x,az=a.position.z,cx=c.position.x,cz=c.position.z;
  const crosses=ax*cx<0&&Math.abs(ax-cx)>.12,intersectZ=crosses?az+(cz-az)*ax/(ax-cx):0;
  let desired=mobileRender&&!portraitView&&!manualLook&&cameraZoom>MIN_ZOOM?1:1-(inOpenDoor?0:near*.30);
  conferenceFade=immediate||dt===0?desired:T.MathUtils.lerp(conferenceFade,desired,1-Math.exp(-dt*12));
  if(!roomGroup.userData.partitionMeshes){roomGroup.userData.partitionMeshes=[];roomGroup.traverse(o=>{if(o.userData.partition&&o.isMesh)roomGroup.userData.partitionMeshes.push(o)})}
  for(const o of roomGroup.userData.partitionMeshes){
   const m=o.material,alpha=o.userData.baseOpacity*conferenceFade,transparent=o.userData.baseTransparent||conferenceFade<.985;
   if(m.transparent!==transparent){m.transparent=transparent;m.needsUpdate=true;}
   m.opacity=alpha;m.depthWrite=o.userData.baseDepthWrite&&!transparent;o.castShadow=!!o.userData.baseCastShadow&&!transparent;
  }
 }
}
function avatarViewOpacity(opacity){
 opacity=Math.round(opacity*32)/32;
 a.visible=opacity>.015;
 // Only the local avatar is affected; other characters share normal materials.
 if(!a.userData.cameraMaterials){a.userData.cameraMaterials=[];a.userData.cameraMeshes=[];a.traverse(o=>{if(o.isMesh&&!o.userData.footContact&&!o.userData.interactionMesh){if(!o.userData.aliceImported)o.material=o.material.clone();a.userData.cameraMaterials.push(o.material);a.userData.cameraMeshes.push([o,o.castShadow]);}})}
 if(a.userData.cameraOpacity===opacity)return;a.userData.cameraOpacity=opacity;
 for(const [mesh,casts] of a.userData.cameraMeshes)mesh.castShadow=casts&&opacity>.15;
 for(const m of a.userData.cameraMaterials){const transparent=opacity<.995;if(m.transparent!==transparent){m.transparent=transparent;m.needsUpdate=true}m.opacity=opacity;m.depthWrite=!transparent}
}
function followCamera(dt,immediate=false){
 // The avatar itself turns smoothly; the camera must follow that same
 // orientation without a second, independent angular or position delay.
 rearCutaway=false;
 if(immediate){cameraTransition=null;cameraEntry=null;chaseAssist=null;mobileChasePose=null;if(mobileRender)mobileYawTarget=mobileCameraYaw=a.rotation.y;resetView();}
 if(portraitView&&portraitCamera(dt)){mobileChasePose=null;$('zoomIn').disabled=portraitView.kind==='interaction'?(portraitView.manualOrbit?portraitView.manualOrbit.radius<=.65:(portraitView.userZoom??1)>=1.65):portraitView.distance<=1.05;$('zoomOut').disabled=portraitView.kind==='interaction'?(portraitView.manualOrbit?portraitView.manualOrbit.radius>=6.6:(portraitView.userZoom??1)<=.58):portraitView.distance>=5.8;return;}
 if(mobileRender&&!manualLook&&cameraZoom>MIN_ZOOM){
  const b=bounds(),aPos=a.position;
  // Match the avatar's already-smoothed rotation, with no second camera lag.
  mobileCameraYaw=mobileOrbit?smoothAngle(mobileCameraYaw,mobileYawTarget,Math.min(.10,dt)):a.rotation.y;
  if(!mobileOrbit)mobileYawTarget=mobileCameraYaw;
  cameraYaw=mobileCameraYaw;cameraAnchorX=aPos.x;cameraAnchorZ=aPos.z;chaseAssist=null;
  const previous=mobileChasePose?.zone===zone?mobileChasePose:null;
  const pose=mobileCameraPose({x:aPos.x,z:aPos.z,yaw:mobileCameraYaw,w:b.w,d:b.d,h:b.h,zoom:cameraZoom,aspect:c.aspect,zone,conferenceOpen,previousSlide:previous?.slide??0,previousSide:previous?.cameraSide??0,dt});
  mobileChasePose={zone,zoom:cameraZoom,slide:pose.slide,cameraSide:pose.cameraSide};
  c.up.set(0,1,0);c.position.set(pose.px,pose.py,pose.pz);c.lookAt(pose.targetX,pose.targetY,pose.targetZ);
  if(c.zoom!==pose.lens){c.zoom=pose.lens;c.updateProjectionMatrix();}
  c.updateMatrixWorld(true);viewYaw=mobileCameraYaw;cameraDistance=pose.boom;edgeBlend=0;
  avatarViewOpacity(1);updateWallCutaway(dt,immediate);return;
 }
 if(mobileRender)mobileChasePose=null;
 if(!manualLook){if(mobileRender&&!mobileOrbit)mobileYawTarget=mobileCameraYaw=a.rotation.y;cameraYaw=mobileRender?mobileCameraYaw:a.rotation.y;cameraAnchorX=a.position.x;cameraAnchorZ=a.position.z;}
 const b=bounds(),bxLim=b.x-.38,bzLim=b.z-.38,roomScale=Math.min(1,b.w/20);
 const bx=-Math.sin(cameraYaw),bz=-Math.cos(cameraYaw),rx=bz,rz=-bx;
 const u=T.MathUtils.clamp(Math.log(cameraZoom/DEFAULT_ZOOM)/Math.log(2.4/DEFAULT_ZOOM),0,1),smooth=u*u*(3-2*u);
 const desired=T.MathUtils.lerp(8.6*roomScale,.62,smooth);
 let shoulder=T.MathUtils.lerp(0,.70,T.MathUtils.smoothstep(u,.12,.87));
 // Limit the shoulder shift along its lateral axis, rather than moving
 // the camera ahead or sideways in world coordinates near an edge.
 if(rx>.0001)shoulder=Math.min(shoulder,(bxLim-cameraAnchorX)/rx);
 else if(rx<-.0001)shoulder=Math.min(shoulder,(-bxLim-cameraAnchorX)/rx);
 if(rz>.0001)shoulder=Math.min(shoulder,(bzLim-cameraAnchorZ)/rz);
 else if(rz<-.0001)shoulder=Math.min(shoulder,(-bzLim-cameraAnchorZ)/rz);
 shoulder=Math.max(0,shoulder);
 const baseX=cameraAnchorX+rx*shoulder,baseZ=cameraAnchorZ+rz*shoulder;
 // The chase camera stays INSIDE the current room, including during crossings.
 // If the normal rear angle touches a wall, pick a nearby diagonal angle
 // rather than hiding structural walls or placing the player behind a frame.
 const margin=.56;
 // In the entrance the glass meeting-room partition is a second physical
 // boundary, unless the player is actually traversing its open doorway.
 const partitionSide=zone==='hall'&&Math.abs(a.position.x)>.28&&(!conferenceOpen||Math.abs(a.position.z)>1.05)?Math.sign(a.position.x):0;
 const minX=partitionSide>0?.30:-b.x+margin,maxX=partitionSide<0?-.30:b.x-margin,minZ=-b.z+margin,maxZ=b.z-margin;
 const clipped=(x,z)=>({x:T.MathUtils.clamp(x,minX,maxX),z:T.MathUtils.clamp(z,minZ,maxZ)});
 const anchorX=cameraAnchorX,anchorZ=cameraAnchorZ;
 let normal=clipped(baseX+bx*desired,baseZ+bz*desired);
 const minComfort=Math.min(desired,Math.max(1.95,desired*.66));
 const distTo=p=>Math.hypot(p.x-anchorX,p.z-anchorZ);
 let aim=normal,assistAngle=0;
 const normalDist=distTo(normal);
 if(!manualLook&&normalDist<minComfort-.015){
  const sidePref=chaseAssist?.zone===zone?chaseAssist.side:0;
  let score=-Infinity;
  // Search both flanks, with a persistent side preference to prevent
  // a left/right flip when the two candidates are equally good.
  for(const angle of [0,.26,.52,.79,1.05,1.31,1.57,1.83,2.09,2.36,2.62,Math.PI]){
   for(const side of angle===0?[0]:[-1,1]){
    const q=angle*side,cs=Math.cos(q),sn=Math.sin(q);
    const vx=bx*cs-bz*sn,vz=bx*sn+bz*cs;
    const candidate=clipped(anchorX+vx*desired,anchorZ+vz*desired),distance=distTo(candidate);
    const value=4.8*Math.min(1,distance/minComfort)+.34*Math.min(1,distance/desired)-angle*.82+(side&&side===sidePref?.28:0);
    if(value>score){score=value;aim=candidate;assistAngle=q;}
   }
  }
 }
 // Ease back into the usual rear camera as space becomes available.
 // Always re-clamp after smoothing, even on the first frame in a new room.
 if(chaseAssist?.zone===zone&&!immediate&&dt>0&&!manualLook){
  const p=clipped(anchorX+chaseAssist.dx,anchorZ+chaseAssist.dz);
  const k=1-Math.exp(-dt*(assistAngle?14:10));
  const eased=clipped(T.MathUtils.lerp(p.x,aim.x,k),T.MathUtils.lerp(p.z,aim.z,k));
  // Do not interpolate through the avatar when a door or corner forces a
  // new flank; instantly use the safe solution rather than an obstructed view.
  if(distTo(eased)>=Math.min(distTo(aim)*.70,1.65))aim=eased;
 }
 const assisted=Math.abs(assistAngle)>.01||normalDist<desired-.10||Math.hypot(aim.x-normal.x,aim.z-normal.z)>.12;
 if(assisted&&!manualLook)chaseAssist={zone,side:Math.sign(assistAngle)||chaseAssist?.side||0,dx:aim.x-anchorX,dz:aim.z-anchorZ};
 else chaseAssist=null;
 let closeX=aim.x,closeZ=aim.z,d=Math.max(.08,distTo(aim));
 cameraDistance=d;rearCutaway=false;
 // When squeezed against a wall, aim closer to the avatar and allow a
 // diagonal view of the destination instead of a view through the doorway.
 const alignment=((aim.x-anchorX)*bx+(aim.z-anchorZ)*bz)/Math.max(.08,d);
 const obstruction=assisted?T.MathUtils.smoothstep(Math.max(Math.abs(assistAngle)/1.30,1-normalDist/Math.max(.1,desired),(1-alignment)*1.25),0,1):0;
 const ahead=T.MathUtils.lerp(T.MathUtils.lerp(1.6,3.8,smooth),.32,obstruction);
 const targetH=T.MathUtils.lerp(1.18,1.58,smooth);
 let targetX=anchorX-bx*ahead,targetZ=anchorZ-bz*ahead;
 // The pitch is always oblique, never a bird's-eye angle. Retracting
 // the boom lowers the camera, with closer zooms near eye height.
 // Lift the normal framing just a few degrees. If the ceiling already
 // caps camera height, adjust the vertical aim so the lift still applies.
 const previousPitch=T.MathUtils.degToRad(T.MathUtils.lerp(26,3.5,smooth));
 const aimDistance=Math.max(.3,Math.hypot(targetX-closeX,targetZ-closeZ));
 const previousHeight=Math.min(b.h-.36,targetH+Math.tan(previousPitch)*aimDistance);
 // The four compact rooms use a slightly lower, more horizontal view.
 // Keep the exact existing angle in the Dive office and main entrance.
 const compactPitch=['room3','room4','carla','boss'].includes(zone)?T.MathUtils.lerp(4.5,1,smooth):0;
 const pitch=Math.atan2(previousHeight-targetH,aimDistance)+T.MathUtils.degToRad(T.MathUtils.lerp(5.5,2,smooth)-compactPitch);
 let closeY=Math.min(b.h-.36,targetH+Math.tan(pitch)*aimDistance);
 const lookHeight=closeY-Math.tan(pitch)*aimDistance;
 let lens=T.MathUtils.lerp(.62,1.02,smooth);
 // A collision dolly must not magnify the player. Preserve apparent size
 // while the rear boom is shorter than its normal position.
 if(assisted&&d<desired){
  const normalAim=desired+T.MathUtils.lerp(1.6,3.8,smooth);
  const normalHeight=Math.min(b.h-.36,targetH+Math.tan(previousPitch)*normalAim);
  const reference=Math.hypot(desired,normalHeight-.94);
  const actual=Math.hypot(d,closeY-.94);
  lens*=Math.max(.46,Math.min(1,actual/reference));
 }else lens=Math.max(.51,lens*Math.sqrt(Math.min(1,Math.max(.2,d)/desired)));
 // A compact room has a shorter boom; compensate with equivalent wider
 // optics rather than magnifying the character as soon as the room loads.
 // Restore original high-detail optics progressively when zooming in.
 const compactOptics=Math.pow(roomScale,.82);
 lens*=T.MathUtils.lerp(compactOptics,1,smooth);
 const t=walkZoomReturn?0:T.MathUtils.clamp((OVERVIEW_START-cameraZoom)/(OVERVIEW_START-MIN_ZOOM),0,1);
 c.up.set(0,1,0);
 if(t>0){
  // The optional wide-room button now also uses an oblique, roughly 29°
  // angle. Compute a fit for the entire room without going overhead.
  const farX=bx*31*roomScale,farY=18*roomScale,farZ=bz*31*roomScale;
  c.position.set(farX,farY,farZ);c.lookAt(0,1,0);c.zoom=1;c.updateProjectionMatrix();c.updateMatrixWorld(true);
  let bound=0;const v=new T.Vector3();
  for(const x of [-b.x-.2,b.x+.2])for(const y of [0,b.h+.05])for(const z of [-b.z-.2,b.z+.2]){v.set(x,y,z).project(c);bound=Math.max(bound,Math.abs(v.x)/.88,Math.abs(v.y)/.80)}
  lens=T.MathUtils.lerp(lens,1/bound,t);
  c.position.set(T.MathUtils.lerp(closeX,farX,t),T.MathUtils.lerp(closeY,farY,t),T.MathUtils.lerp(closeZ,farZ,t));
  targetX*=1-t;targetZ*=1-t;c.lookAt(targetX,T.MathUtils.lerp(lookHeight,1,t),targetZ);
 }else{c.position.set(closeX,closeY,closeZ);c.lookAt(targetX,lookHeight,targetZ)}
 if(manualLook&&t===0){
  let xx=T.MathUtils.clamp(closeX+panX,minX,maxX),zz=T.MathUtils.clamp(closeZ+panZ,minZ,maxZ);
  if(zone==='hall'&&xx*closeX<0&&(!conferenceOpen||Math.abs(zz)>1.18))xx=Math.sign(closeX)*.12;
  c.position.set(xx,T.MathUtils.clamp(closeY+panY,.48,b.h-.40),zz);
  const cp=Math.cos(lookPitch);targetX=xx+Math.sin(lookYaw)*cp*3;targetZ=zz+Math.cos(lookYaw)*cp*3;
  c.lookAt(targetX,c.position.y+Math.sin(lookPitch)*3,targetZ);
 }
 if(c.zoom!==lens){c.zoom=lens;c.updateProjectionMatrix()}c.updateMatrixWorld(true);
 const facing=new T.Vector3();c.getWorldDirection(facing);if(Math.hypot(facing.x,facing.z)>.02)viewYaw=Math.atan2(facing.x,facing.z);

 // The closer the collision camera gets to the avatar, the less the
 // avatar blocks the frame. Never alter another player's model.
 const opacity=1-Math.max(T.MathUtils.smoothstep(u,.57,.97),1-T.MathUtils.smoothstep(d,.38,1.45));
 avatarViewOpacity(T.MathUtils.lerp(opacity,1,t));
 edgeBlend=0;updateWallCutaway(dt,immediate);
}
const clock=new T.Clock();let lastPoll=0,stuckRoute=0,lastWarm=-Infinity,ambientElapsed=0;
function applyShadowQuality(){
 const target=Math.min(r.capabilities.maxTextureSize,lowGraphics?512:performanceTier===0?(mobileRender?768:1536):mobileRender?1536:3072);
 if(sun.shadow.mapSize.x===target)return;
 sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(target,target);sun.shadow.needsUpdate=true;shadowDirty=true;
}
function adaptRenderQuality(raw,now){
 if(!Number.isFinite(raw)||raw<=.001||modal)return;
 // Isolated loading spikes must not permanently blur the office. Judge several sustained windows instead.
 const paced=frameInterval({mobile:mobileRender,low:lowGraphics,pressure:crowdPressure,relief:mobileRender?mobileRelief:desktopRelief,tier:performanceTier,cinematic:!!cinematic})/1000;
 const slowLimit=Math.max(.038,paced*1.25),fastLimit=Math.max(.026,paced*1.17);
 perfSamples.push(Math.min(raw,2));if(perfSamples.length>240)perfSamples.shift();raw=Math.min(raw,.25);qualityTime+=raw;qualityCount++;if(raw>slowLimit)slowFrames++;
 if(qualityTime<(crowdPressure?1.0:1.8)||qualityCount<(crowdPressure?5:8))return;
 frameAverage=perfSamples.length?perfSamples.reduce((sum,v)=>sum+v,0)/perfSamples.length:qualityTime/qualityCount;const slowShare=slowFrames/qualityCount;const sorted=[...perfSamples].sort((a,b)=>a-b);perfP90=sorted[Math.min(sorted.length-1,Math.floor(sorted.length*.9))]||0;perfSlowShare=sorted.filter(v=>v>.05).length/Math.max(1,sorted.length);perfSamples=[];
 const windowAverage=qualityTime/qualityCount;
 if(!mobileRender&&!lowGraphics&&windowAverage>.047&&slowShare>.6&&(slowWindows>=1||windowAverage>.065))desktopRelief=true;
 if(crowdPressure&&performanceTier>1)performanceTier=1;
 if(mobileRender&&windowAverage>.043&&slowShare>.50)mobileRelief=true;
 const max=pixelCap(),min=pixelFloor(),preferred=preferredPixelRatio();let next=renderRatio,oldTier=performanceTier;
 if(windowAverage>slowLimit&&slowShare>.45){
  slowWindows++;fastWindows=0;
  if(slowWindows>=(windowAverage>.075?1:2)&&now-lastQualityChange>(crowdPressure?1000:2200)){
   // Reclaim expensive effects before reducing the visual resolution.
   if(performanceTier>0)performanceTier--;else next=Math.max(min,renderRatio-(crowdPressure?.12:.10));
   slowWindows=0;
  }
 }else if(windowAverage<fastLimit&&!lowGraphics){
  fastWindows++;slowWindows=0;
  if(fastWindows>=3&&now-lastQualityChange>5000){
   if(mobileRelief)mobileRelief=false;if(desktopRelief)desktopRelief=false;
   if(renderRatio<preferred-.025)next=Math.min(preferred,renderRatio+.10);
   else if(performanceTier<1)performanceTier++;
   else next=Math.min(max,renderRatio+.08);
   fastWindows=0;
  }
 }else{fastWindows=slowWindows=0;}
 next=Math.max(min,Math.min(max,next));
 const ratioChanged=Math.abs(next-renderRatio)>.025;
 if(ratioChanged){renderRatio=next;r.setPixelRatio(renderRatio);shadowDirty=true;}
 if(performanceTier!==oldTier)applyShadowQuality();
 if(performanceTier!==oldTier||ratioChanged)lastQualityChange=now;
 qualityTime=qualityCount=slowFrames=0;
}
function renderWorldFrame(){
 r.setRenderTarget(null);
 const p=portraitView;
 if(p?.kind!=='interaction'){renderApprovedWorld();return;}
 const hidden=[];
 const points=p.lateralFrame?(p.companion?[actorFaceWorld(T,a).toArray(),actorFaceWorld(T,p.companion).toArray()]:p.lateralFrame.points):p.socialFrame?.points||p.objectShot?.points;
 if(points&&p.position){
  for(const actor of shotBlockers(c.position.toArray(),points,interactionBystanders(p.companion)))if(actor.visible){actor.visible=false;hidden.push(actor);}
 }
 try{renderApprovedWorld();}finally{for(const node of hidden)node.visible=true;}
}
function loop(){
 requestAnimationFrame(loop);const elapsed=clock.getDelta(),now=performance.now();
 if(graphicsLost||document.hidden){drawPacer.reset();keys={};keyYaw=null;resetJoy();worldPointers.clear();pinch=null;return;}
 // The selector borrows the same WebGL renderer; the office never renders underneath it.
 if(lobbyPreview){drawPacer.reset();if(mode==='online'&&joined&&now-lastPoll>850){lastPoll=now;sync();}return;}
 const rawDt=drawPacer.step(now,elapsed,frameInterval({mobile:mobileRender,low:lowGraphics,pressure:crowdPressure,relief:mobileRender?mobileRelief:desktopRelief,tier:performanceTier,modal:modal&&!seatTransfer,cinematic:!!cinematic,interacting:!!portraitView}));
 if(rawDt===null)return;
 if(testRoomEnabled())updateReplayControl();try{if(!cinematic?.officialIntro||cinematic.kind==='finale'&&cinematic.lineup?.some(e=>!approvedActorReady(e.actor)))pumpActorRigs(now);}catch(err){console.warn('Avatar load scheduling:',err);}
 try{updateFinaleFlow();}catch(e){console.warn('Relax finale flow:',e);if(cinematic?.kind==='finale')finishRelaxFinale();}
 // Rendering the unchanged scene under a lobby or mission dialog at 60 Hz
 // drains GPU and gets in the way of the UI; keep the network heartbeat alive.
 if(modal&&!seatTransfer&&now-lastFrameDraw<100){if(mode==='online'&&joined&&now-lastPoll>850){lastPoll=now;sync()}return}
 if(cinematic){if(cinematic.kind!=='finale')for(const b of remote.values())if(b.userData.shadowProxyActive)setPeerShadowMode(b,false);hideRoamingCleaners();try{if(cinematic.kind==='finale')renderRelaxFinale(now);else renderPauScene(now)}catch(e){console.warn('Cinematic recovery:',e);if(cinematic?.kind==='finale')finishRelaxFinale();else finishPauScene();}if(mode==='online'&&joined&&now-lastPoll>750){lastPoll=now;sync();}return;}
 const dt=movementFrameTime(rawDt),renderDt=modal?.016:rawDt;let x=0,z=0,power=0,mobileSpeed=null;
 try{groupPolicy=crowdPolicy(others.filter(o=>o.zone===zone&&roles[o.role]).length+ambientPeople.filter(o=>o.visible).length,mobileRender,movingNow,mobileRelief);crowdPressure=groupPolicy.active;peerPoseBudget.reset(groupPolicy.poseLimit);peerSpawns=0;refreshPoseFrustum();adaptRenderQuality(rawDt,now);
 updateDesktopHold(now);
 let kx=Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft)),ky=Number(!!(keys.w||keys.arrowup))-Number(!!(keys.s||keys.arrowdown));
 let j=desktopMovement&&(kx||ky)?0:Math.hypot(joyX,joyY),yaw=joyYaw??keyYaw??a.rotation.y,dx=j>JOY_DEADZONE?joyX:kx,dy=j>JOY_DEADZONE?-joyY:ky;if(j<=JOY_DEADZONE)yaw=keyYaw??a.rotation.y;
 if(!modal&&!pendingDoor&&seated&&Math.hypot(dx,dy)>JOY_DEADZONE)stand();advanceSeatTransfer(dt);
 if(!seatTransfer&&!modal&&!pendingDoor&&Math.hypot(dx,dy)>JOY_DEADZONE){path=[];target=null;autoDoor=null;ready=false;action='';power=Math.min(1,Math.hypot(dx,dy));if(mobileRender&&j>JOY_DEADZONE){const command=mobileMotion(joyX,joyY,yaw);x=command.x;z=command.z;mobileSpeed=command.speed;}else{x=Math.sin(yaw)*dy-Math.cos(yaw)*dx;z=Math.cos(yaw)*dy+Math.sin(yaw)*dx;}}
 else if(!seatTransfer&&!modal&&!pendingDoor&&path.length){let q=path[0];x=q.x-a.position.x;z=q.z-a.position.z;power=1;if(Math.hypot(x,z)<(path.length===1&&target?.personal?.owner?.length ? .06 : .12)){path.shift();if(!path.length){let dest=target;target=null;if(dest&&dest.type!=='walk'&&distance(dest)<(dest.precise?.38:1.5))use(dest);x=z=0}else{x=path[0].x-a.position.x;z=path[0].z-a.position.z}}}
 else if(!seatTransfer&&!modal&&!pendingDoor&&autoDoor){
  autoDoor.elapsed=(autoDoor.elapsed||0)+dt;
  if(autoDoor.from!==zone||autoDoor.elapsed>5.5||now-autoDoor.started>30000){autoDoor=null;toast('Passaggio bloccato. Riprova.');}
  else{const d=autoDoor.d,n=doorOut(d);x=X(d.x)+n.x*.35-a.position.x;z=Z(d.z)+n.z*.35-a.position.z;power=1;}
 }
 try{updateCleaners(now,dt);}catch(err){console.warn('Cleaner animation recovery:',err);}updateRabbit();updateAutomaticDoors(dt);if(zone==='hall'){let text=a.position.x>0.15?'SALA CONVEGNI':'INGRESSO';if($('zone').textContent!==text)$('zone').textContent=text;}

 $('portraitView').disabled=!!(x||z)||modal;
 if(mobileSpeed===null)touchWalkSync.reset();
 let moving=false;
 if(x||z){hideSocialMenu();finishInteractionView();if(portraitView||manualLook||(mobileRender&&mobileOrbit))resetView();let len=Math.hypot(x,z);x/=len;z/=len;if(!path.length)({x,z}=assistDoorDirection(x,z));let angle=Math.atan2(x,z);const turnError=Math.atan2(Math.sin(angle-a.rotation.y),Math.cos(angle-a.rotation.y));a.rotation.y+=Math.sign(turnError)*Math.min(Math.abs(turnError)*(1-Math.exp(-dt*(mobileRender?12:8))),(mobileRender?8.5:4.8)*dt);
  let speed=mobileSpeed??(keys.shift?4.0:mobileRender?MOBILE_TOP_SPEED:2.75)*Math.max(.15,(power-(j>JOY_DEADZONE?JOY_DEADZONE:.12))/(1-(j>JOY_DEADZONE?JOY_DEADZONE:.12)));
  if(mobileSpeed!==null){const step=touchWalkSync.step(speed,angle,a.rotation.y,dt);x=step.x;z=step.z;speed=step.speed;}
  const steps=movementSubsteps(dt),step=dt/steps;
  for(let i=0;i<steps;i++){
   const travel=path.length?Math.min(step*speed,Math.hypot(path[0].x-a.position.x,path[0].z-a.position.z)):step*speed;const nx=a.position.x+x*travel,nz=a.position.z+z*travel;
   if(valid(nx,a.position.z)){moving ||= Math.abs(nx-a.position.x)>.0001;a.position.x=nx}
   if(valid(a.position.x,nz)){moving ||= Math.abs(nz-a.position.z)>.0001;a.position.z=nz}
   const passage=passAt(a.position.x,a.position.z);
   if(passage&&doorCoordinates(passage,a.position.x,a.position.z).depth>=0){crossDoor(passage);break;}
  }
 }
 movingNow=moving||!!seatTransfer||!!(x||z);
 if(path.length&&!moving&&!modal){stuckRoute+=dt;if(stuckRoute>1.3){path=[];target=null;stuckRoute=0;toast('Passaggio bloccato. Scegli un altro punto.')}}else stuckRoute=0;
 restoreWalkingZoom(dt,!!(x||z));
 const incoming=(!action||action==='sit')&&!moving&&!seatTransfer&&others.find(p=>p.zone===zone&&decodeSocial(p.action)?.target===role&&Math.hypot(X(p.x)-a.position.x,Z(p.y)-a.position.z)<(seated?4.05:2.10));
 updateActionLifecycle(now,moving,!!incoming);a.userData.socialPartner=incoming?remote.get(incoming.player_id):socialState?.partner??null;if(incoming&&!seated)a.rotation.y=Math.atan2(X(incoming.x)-a.position.x,Z(incoming.y)-a.position.z);
 animateActor(a,moving,dt,incoming&&!seated?(decodeSocial(incoming.action).gesture==='insult'?'defend':decodeSocial(incoming.action).gesture):action);
 updateInteractionChoices(now,movingNow);
 let ids=new Set();
 for(const o of others){
  if(o.zone!==zone||!roles[o.role])continue;ids.add(o.player_id);
  let b=remote.get(o.player_id),nx=X(o.x),nz=Z(o.y);
  if(!b||b.userData.role!==o.role){if(crowdPressure&&peerSpawns>=1)continue;if(b)releaseActor(b);b=restoreRemoteActor(o.player_id,o.role,nx,nz,o.heading||0);if(!b){peerSpawns++;b=makeActor(o.role);b.position.set(nx,0,nz);b.rotation.y=o.heading||0;}remote.set(o.player_id,b);shadowDirty=true}
  const movedPacket=b.userData.packet!==o.received;
  if(movedPacket){const d=b.userData;d.packet=o.received;
   // Repeated stationary packets must not restart an unfinished interpolation.
   if(d.remoteGoalX===undefined||Math.hypot(nx-d.remoteGoalX,nz-d.remoteGoalZ)>.002){d.remoteGoalX=nx;d.remoteGoalZ=nz;d.remotePacketAt=o.received;d.remoteTravelMs=o.travelMs;d.remoteFromX=b.position.x;d.remoteFromZ=b.position.z;if(Math.hypot(nx-b.position.x,nz-b.position.z)>5){d.remoteFromX=nx;d.remoteFromZ=nz;}}
  }
  const alpha=b.userData.remoteTravelMs?T.MathUtils.clamp((now-b.userData.remotePacketAt)/b.userData.remoteTravelMs,0,1):1,prevX=b.position.x,prevZ=b.position.z;
  b.position.x=T.MathUtils.lerp(b.userData.remoteFromX??nx,nx,alpha);b.position.z=T.MathUtils.lerp(b.userData.remoteFromZ??nz,nz,alpha);
  const m=Math.hypot(b.position.x-prevX,b.position.z-prevZ)>.0005;b.userData.networkMoving=m;b.userData.networkSeated=o.action==='sit';b.userData.networkHeading=o.heading||0;
  b.rotation.y+=Math.atan2(Math.sin((o.heading||0)-b.rotation.y),Math.cos((o.heading||0)-b.rotation.y))*Math.min(1,dt*10);
  const remoteSocial=decodeSocial(o.action);let poseAction=remoteSocial?.gesture||o.action;
  b.userData.socialPartner=remoteSocial?(remoteSocial.target===role?a:ambientPeople.find(n=>n.userData.npc===remoteSocial.target)||[...remote.values()].find(n=>n.userData.role===remoteSocial.target)):null;
  if(!m&&remoteSocial&&b.userData.lastSocialPacket!==o.action){const partner=ambientPeople.find(n=>n.userData.npc===remoteSocial.target);if(partner&&Math.hypot(partner.position.x-b.position.x,partner.position.z-b.position.z)<(conversationSeat(partner)?4.05:2.2)&&!partner.userData.socialUntil)reactNPC(partner,b,remoteSocial.gesture,o.role);b.userData.lastSocialPacket=o.action;}else if(!remoteSocial)b.userData.lastSocialPacket=null;
  if(!m&&socialState?.partner===b&&['socialhug','talk','insult'].includes(socialState.gesture)){
   poseAction=b.userData.networkSeated?'sit':socialState.gesture==='insult'?'defend':socialState.gesture;
   b.userData.socialPartner=a;if(!b.userData.networkSeated)b.rotation.y=Math.atan2(a.position.x-b.position.x,a.position.z-b.position.z);
  }
  const incoming=others.find(p=>p.player_id!==o.player_id&&decodeSocial(p.action)?.target===o.role&&p.zone===zone&&Math.hypot(X(p.x)-b.position.x,Z(p.y)-b.position.z)<(b.userData.networkSeated?4.05:2.2));
  if(!m&&incoming&&(!poseAction||poseAction==='sit')){const g=decodeSocial(incoming.action).gesture;poseAction=b.userData.networkSeated?'sit':g==='insult'?'defend':g;b.userData.socialPartner=remote.get(incoming.player_id)??null;if(!b.userData.networkSeated)b.rotation.y=Math.atan2(X(incoming.x)-b.position.x,Z(incoming.y)-b.position.z);}
  animateActor(b,m,dt,poseAction);if(m||poseAction&&poseAction!=='sit')shadowDirty=true;
 }
 const connectedPeers=new Map(others.map(o=>[o.player_id,o]));
 for(const [id,b] of remote)if(!ids.has(id)){const peer=connectedPeers.get(id);if(peer&&peer.role===b.userData.role&&OFFICE_ZONES[peer.zone])parkRemoteActor(id,b);else{releaseActor(b);remote.delete(id);shadowDirty=true;}}
 for(const [id,b] of parkedRemote){const peer=connectedPeers.get(id);if(!peer||peer.role!==b.userData.role){releaseActor(b);parkedRemote.delete(id);}}

 // The recipient gets the same two-shot, even when the initiator is remote.
 const incomingPeer=incoming&&remote.get(incoming.player_id),incomingGesture=incoming&&decodeSocial(incoming.action)?.gesture;
 if(!incomingPeer)dismissedConversation=null;
 if(incomingPeer&&dismissedConversation!==incoming.player_id&&['talk','insult'].includes(incomingGesture)&&!movingNow&&!modal&&!pendingDoor&&!cinematic){
  if(portraitView?.incomingKey===incoming.player_id)portraitView.expiresAt=now+1200;
  else if(!portraitView){updateConversationGazes(now);beginInteractionView({type:'social',actor:incomingPeer,gesture:incomingGesture},!!seated,now+1200);if(portraitView)portraitView.incomingKey=incoming.player_id;}
 }else if(portraitView?.incomingKey)finishInteractionView();
 ambientElapsed+=dt;if(ambientElapsed>=(crowdPressure&&mobileRender?1/18:1/25)){try{updateAmbient(ambientElapsed);}catch(err){console.warn('NPC animation recovery:',err);}ambientElapsed=0;}
 try{updateConversationGazes(now);}catch(err){console.warn('Conversation gaze recovery:',err);}try{followCamera(dt);}catch(err){console.warn('Camera recovery:',err);finishInteractionView();followCamera(0,true);}updateSpeech(now);a.userData.aliceModel?.view(c);for(const b of remote.values())b.userData.aliceModel?.view(c);resizeSigns();renderPortals(dt);refreshPoseFrustum();updateAvatarDetail(now);updatePeerShadowBudget();
 // Static contact shadows remain in every frame, while the expensive sun
 // map is refreshed at a bounded interval rather than a full second render.
 if(movingNow||action&&action!=='sit'||ambientPeople.length||[...doorMotions.values()].some(m=>m.progress>0&&m.progress<1)||conferenceMotion.progress>0&&conferenceMotion.progress<1)shadowDirty=true;
 perfPeerPoses=peerPoseBudget.used;
 const shadowInterval=crowdPressure?(mobileRender?(movingNow?500:700):(movingNow?350:520)):performanceTier===0?450:mobileRender?330:180;
 const playerShadowNow=playerShadowSync.step(now,{actor:a.id,zone,x:a.position.x,z:a.position.z,yaw:a.rotation.y,moving:moving||!!seatTransfer});
 if(playerShadowNow||shadowDirty&&now-lastShadow>=shadowInterval){r.shadowMap.needsUpdate=true;lastShadow=now;shadowDirty=false}
 // Restore the detailed desktop lighting whenever a fast PC is stationary.
 // Movement uses the existing physically lit materials, sky and contacts.
 renderWorldFrame(); // one render per frame; avoid desktop full-screen extra depth pass
 perfTriangles=r.info.render.triangles;perfDrawCalls=r.info.render.calls;lastFrameDraw=now;renderFailures=0;
 if((!crowdPressure||frameAverage<=.045)&&now-lastWarm>1600){lastWarm=now;warmAdjacent()}
 if(mode==='online'&&joined&&now-lastPoll>750){lastPoll=now;sync()}
 if($('listen').hidden===voice.active)$('listen').hidden=!voice.active;
 }catch(err){
  console.warn('3D frame recovery:',err);performanceTier=0;shadowDirty=true;
  if(++renderFailures===2&&portraitView){finishInteractionView();resetJoy();keys={};keyYaw=null;path=[];target=null;}
  if(renderFailures>=6){graphicsLost=true;graphicsMessage('La grafica si è interrotta. Premi Riprova in modalità leggera per riprendere il gioco.');}
 }
}

// Start the selected current GLB in parallel with room construction.
loadCrewPreview(role).catch(e=>console.warn('Avatar preload:',e));
if(!lowGraphics)availableFurniture=await loadFurniture(mobileRender?8000:6000);$('startup').querySelector('small').textContent='Preparazione delle stanze e dei passaggi';buildRoom();
 // Preload the busiest entrance while the startup screen is still visible.
 // All other rooms are loaded lazily, never as part of a doorway render.
 try{const hall=ensureRoom('hall');if(r.compileAsync)await Promise.race([r.compileAsync(hall.group,c,s),new Promise(resolve=>setTimeout(resolve,2400))]);}catch(e){console.warn('Entrance preload:',e);}
 renderUI();$('startup').hidden=true;loop();addEventListener('resize',()=>{c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();if(portraitView)portraitView.dirty=true;renderRatio=Math.max(pixelFloor(),Math.min(pixelCap(),renderRatio));if(!lobbyPreview){r.setPixelRatio(renderRatio);r.setSize(innerWidth,innerHeight);shadowDirty=true;lastFrameDraw=-Infinity;if(!cinematic)followCamera(0)}});addEventListener('pagehide',event=>{if(!event.persisted){try{stopLobbyPreview();depthLighting.dispose();r.dispose();r.forceContextLoss();}catch{}}if(mode==='online'&&joined)fetch('/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room,player:playerId,token,role,leave:true}),keepalive:true}).catch(()=>{})});lobby();


