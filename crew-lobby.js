import {fitHandProportions} from './hand-proportions.js?v=231';
import {applyDivaProportions} from './diva-proportions.js?v=172';
// Character selector: the original, in-game GLBs with their native Idle clips.
// One renderer is borrowed from the paused office, with a viewport per card.
import {clone} from './vendor/utils/SkeletonUtils.js';
import {loadCrewPreview} from './crew-avatar.js?v=231';
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export function crewLobbyMarkup(roles,selected,joined,room){
 return '<section class="crew-select" aria-label="Selezione personaggio"><header class="crew-header"><div class="crew-brand">DIVA<span>CREW</span></div><h2>Scegli il tuo personaggio</h2></header>'+
 '<div class="crew-viewport"><div class="crew-track" role="group" aria-label="Le Dive">'+roles.map(q=>
 '<button type="button" class="crew-card'+(q.id===selected?' selected':'')+'" data-role="'+esc(q.id)+'" aria-pressed="'+(q.id===selected)+'" style="--crew-accent:'+esc(q.color)+'"><div class="crew-stage"><span class="crew-floor" aria-hidden="true"></span><img src="./assets/lobby-v221/'+esc(q.id)+'.webp" alt="" width="432" height="720" decoding="async" draggable="false"><span class="crew-loading" role="status">Caricamento avatar…</span></div><span class="crew-name">'+esc(q.name)+'</span><span class="crew-tag">'+esc(q.tag)+'</span><span class="crew-check" aria-hidden="true">✓</span></button>').join('')+
 '</div></div><nav class="crew-pagination" aria-label="Scorri personaggi"><button type="button" class="crew-prev" aria-label="Personaggio precedente">‹</button><div class="crew-dots">'+roles.map(q=>'<button type="button" class="crew-dot'+(q.id===selected?' current':'')+'" data-dot="'+esc(q.id)+'" aria-label="'+esc(q.name)+'" aria-pressed="'+(q.id===selected)+'"></button>').join('')+'</div><button type="button" class="crew-next" aria-label="Personaggio successivo">›</button></nav>'+
 '<footer class="crew-footer"><form id="crewJoinForm" class="crew-join"><div class="crew-code"><label for="roomInput">Codice stanza</label><input id="roomInput" maxlength="12" placeholder="Inserisci il codice" autocomplete="off" autocapitalize="off" spellcheck="false" value="'+esc(joined?room.toLowerCase():'')+'"></div><button type="submit" id="join">Entra nella stanza <span aria-hidden="true">→</span></button></form><div class="feedback" id="lobbyFeedback" role="status"></div>'+
 (joined?'<div class="crew-room-actions"><button type="button" id="cancel">Torna al gioco</button><button type="button" id="leaveRoom">Esci dalla stanza</button></div>':'')+'</footer></section>';
}
export function frameForAvatar(width,height,aspect){
 const halfH=Math.max(height/1.84,width/(Math.max(.05,aspect)*1.84));
 return {left:-halfH*aspect,right:halfH*aspect,top:halfH,bottom:-halfH};
}
export function clippedViewport(stage,viewport){
 const x=stage.left-viewport.left,y=viewport.bottom-stage.bottom,w=stage.width,h=stage.height;
 const sx=Math.max(0,x),sy=Math.max(0,y),ex=Math.min(viewport.width,x+w),ey=Math.min(viewport.height,y+h);
 return ex>sx&&ey>sy?{x,y,w,h,sx,sy,sw:ex-sx,sh:ey-sy}:null;
}
export function mountCrewLobby(T,{renderer,root,roles,initialRole,onSelect,onRestore}){
 const viewport=root.querySelector('.crew-viewport'),track=root.querySelector('.crew-track');
 const cards=Array.from(track.querySelectorAll('.crew-card')),dots=Array.from(root.querySelectorAll('.crew-dot'));
 const byId=new Map(cards.map(c=>[c.dataset.role,c]));
 const entries=new Map(),loading=new Set(),failed=new Set(),listeners=[];
 let selected=initialRole,disposed=false,disabled=false,scrollTimer=0,frame=0,lastPaint=0,lastTime=0,rendererAttached=false,slow=0;
 let ignoreScrollUntil=0,renderInterval=55;
 const mobile=()=>getComputedStyle(track).display==='flex';
 function listen(el,name,fn,opts){el.addEventListener(name,fn,opts);listeners.push(()=>el.removeEventListener(name,fn,opts));}
 function select(id,scroll=false,smooth=true){
  if(disposed||disabled||!byId.has(id))return;
  if(failed.has(id)){failed.delete(id);byId.get(id).querySelector('.crew-loading').textContent='Caricamento avatar…';}
  selected=id;for(const c of cards){const is=c.dataset.role===id;c.classList.toggle('selected',is);c.setAttribute('aria-pressed',String(is));}
  for(const d of dots){const is=d.dataset.dot===id;d.classList.toggle('current',is);d.setAttribute('aria-pressed',String(is));}
  const index=roles.findIndex(q=>q.id===id);
  root.querySelector('.crew-prev').disabled=index===0;root.querySelector('.crew-next').disabled=index===roles.length-1;
  if(scroll&&mobile()){
   const card=byId.get(id),left=card.offsetLeft+(card.offsetWidth-track.clientWidth)/2;
   ignoreScrollUntil=performance.now()+(smooth?400:90);track.scrollTo({left,behavior:smooth?'smooth':'instant'});
  }
  onSelect(id);scheduleLoads();
 }
 function step(delta){const idx=roles.findIndex(q=>q.id===selected);select(roles[Math.max(0,Math.min(roles.length-1,idx+delta))].id,true);}
 for(const c of cards)listen(c,'click',()=>select(c.dataset.role,true));
 for(const d of dots)listen(d,'click',()=>select(d.dataset.dot,true,false));
 listen(root.querySelector('.crew-prev'),'click',()=>step(-1));
 listen(root.querySelector('.crew-next'),'click',()=>step(1));
 listen(track,'keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1);byId.get(selected).focus({preventScroll:true});}});
 listen(track,'pointerdown',()=>{ignoreScrollUntil=0;},{passive:true});
 listen(track,'scroll',()=>{
  if(!mobile()||disabled||disposed)return;clearTimeout(scrollTimer);
  scrollTimer=setTimeout(()=>{
   if(disposed||disabled||performance.now()<ignoreScrollUntil)return;
   const tr=track.getBoundingClientRect(),center=tr.left+tr.width/2;
   const nearest=cards.reduce((best,c)=>Math.abs(c.getBoundingClientRect().left+c.offsetWidth/2-center)<Math.abs(best.getBoundingClientRect().left+best.offsetWidth/2-center)?c:best,cards[0]);
   if(nearest.dataset.role!==selected)select(nearest.dataset.role,false);
  },130);
 },{passive:true});
 for(const card of cards){
  const stage=card.querySelector('.crew-stage'),img=stage.querySelector('img');
  const ready=()=>stage.classList.toggle('is-ready',!!img.naturalWidth);
  listen(img,'load',ready);ready();
 }
 const restoreStyle=renderer.domElement.style.cssText,restoreClass=renderer.domElement.className;
 const prev={shadow:renderer.shadowMap.enabled,autoClear:renderer.autoClear,clearColor:renderer.getClearColor(new T.Color()),alpha:renderer.getClearAlpha(),scissor:renderer.getScissorTest()};
 function releaseEntry(e){
  e.mixer.stopAllAction();e.mixer.uncacheRoot(e.model);
  const skeletons=new Set();e.model.traverse(o=>{if(o.isMesh){if(o.isSkinnedMesh)skeletons.add(o.skeleton);for(const mat of Array.isArray(o.material)?o.material:[o.material]){if(mat.userData.crewPreviewTexture)mat.userData.crewPreviewTexture.dispose();mat.dispose();}}});
  for(const sk of skeletons)sk.dispose();
 }
 function restore(){
  if(!rendererAttached)return;
  rendererAttached=false;
  renderer.setScissorTest(false);renderer.setRenderTarget(null);
  renderer.autoClear=prev.autoClear;renderer.shadowMap.enabled=prev.shadow;renderer.setClearColor(prev.clearColor,prev.alpha);
  renderer.domElement.className=restoreClass;renderer.domElement.style.cssText=restoreStyle;document.body.prepend(renderer.domElement);
  onRestore?.();
 }
 function makeEntry(id,gltf){
  const scene=new T.Scene(),model=clone(gltf.scene);scene.add(model);applyDivaProportions(T,model,id);
  model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=false;o.frustumCulled=!o.isSkinnedMesh;
   const prepare=m=>{const mat=m.clone();mat.toneMapped=false;mat.side=T.DoubleSide;
    // The high-resolution baked atlas has tight UV islands. At card size,
    // mip levels can sample adjacent unpainted texels, producing dark seams.
    // Use the original texture at full resolution for the selector only.
    // Reuse the original atlas; duplicating it creates a second large GPU texture.
    return mat;};o.material=Array.isArray(o.material)?o.material.map(prepare):prepare(o.material);
   if(o.isSkinnedMesh){fitHandProportions(T,o,id);if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();o.boundingSphere=o.geometry.boundingSphere.clone();o.boundingSphere.radius*=1.35;}
  }});
  const mixer=new T.AnimationMixer(model),idle=gltf.animations.find(c=>c.name==='Idle');if(!idle)throw Error('Original idle unavailable: '+id);
  const action=mixer.clipAction(idle);action.play();action.time=roles.findIndex(q=>q.id===id)*.21;
  mixer.update(0);scene.updateMatrixWorld(true);
  // Rest bounds are exact source bounds; avoid CPU skinning 300k vertices just to frame a card.
  const box=new T.Box3();model.traverse(o=>{if(o.isMesh){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));}});box.max.y+=Math.max(0,(box.max.y-box.min.y)*.035);
  const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
  if(!Number.isFinite(size.y)||size.y<.1)throw Error('Empty original avatar '+id);
  // Corrected native proportions retain the original atlas. The orthographic framing
  // is computed per actual model, so head, fingers and shoes all fit.
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,20);camera.position.set(center.x,center.y,center.z+5);camera.lookAt(center);camera.updateProjectionMatrix();
  const light=new T.HemisphereLight(0xfff6f1,0x899aa3,1.15);scene.add(light);
  return {scene,model,camera,mixer,center,size,stage:byId.get(id).querySelector('.crew-stage')};
 }
 function scheduleLoads(){
  if(!rendererAttached||disposed||disabled)return;
  // Every card already shows a fresh portrait rendered from its exact GLB.
  // Load only the selected rig, so opening the lobby never downloads 70 MB at once.
  const order=[selected];
  for(const id of order){
   if(loading.size>=1)break;if(entries.has(id)||loading.has(id)||failed.has(id))continue;
   loading.add(id);loadCrewPreview(id).then(gltf=>{
    if(disposed||id!==selected)return;for(const [key,e] of entries)if(key!==id){e.stage.classList.remove('is-live');releaseEntry(e);entries.delete(key);}entries.set(id,makeEntry(id,gltf));
   }).catch(e=>{if(!disposed){failed.add(id);byId.get(id).querySelector('.crew-loading').textContent='Animazione non disponibile. Tocca per riprovare.';console.warn('Preview '+id+': loading failed',e);}})
   .finally(()=>{loading.delete(id);if(!disposed)scheduleLoads();});
  }
 }
 function paint(now){
  if(disposed||!rendererAttached)return;frame=requestAnimationFrame(paint);
  if(disabled||document.hidden||now-lastPaint<renderInterval)return;const dt=Math.min(.10,(now-(lastTime||now))/1000);lastTime=now;lastPaint=now;
  const start=performance.now(),vr=viewport.getBoundingClientRect(),w=Math.max(1,Math.round(vr.width)),h=Math.max(1,Math.round(vr.height));
  if(!vr.width||!vr.height)return;
  try{
   const size=renderer.getSize(new T.Vector2());if(size.x!==w||size.y!==h)renderer.setSize(w,h,false);
   renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);renderer.clear(true,true,true);renderer.setScissorTest(true);
   for(const [id,e] of entries){
    const sr=e.stage.getBoundingClientRect(),clip=clippedViewport(sr,vr);
    const visible=!!clip&&id===selected;
    e.stage.classList.toggle('is-live',visible);if(!visible)continue;
    e.mixer.update(dt);
    const fit=frameForAvatar(e.size.x,e.size.y,sr.width/sr.height);Object.assign(e.camera,fit);e.camera.updateProjectionMatrix();
    renderer.setViewport(Math.round(clip.x),Math.round(clip.y),Math.round(clip.w),Math.round(clip.h));
    renderer.setScissor(Math.round(clip.sx),Math.round(clip.sy),Math.ceil(clip.sw),Math.ceil(clip.sh));renderer.render(e.scene,e.camera);

   }
   renderer.setScissorTest(false);
   // Smooth enough for a breathing idle, bounded GPU work on weak PCs.
   if(performance.now()-start>40&&++slow>5){renderInterval=Math.min(105,renderInterval+12);slow=0;}else if(performance.now()-start<18)slow=Math.max(0,slow-1);
  }catch(error){console.warn('Avatar preview renderer:',error);cancelAnimationFrame(frame);for(const e of entries.values())e.stage.classList.remove('is-live');restore();}
 }
 function resize(){if(disposed)return;select(selected,true,false);}
 try{
  rendererAttached=true;renderer.setRenderTarget(null);renderer.setScissorTest(false);renderer.shadowMap.enabled=false;renderer.autoClear=false;renderer.setClearColor(0x000000,0);
  renderer.setPixelRatio(Math.min(2,Math.max(1.45,devicePixelRatio||1)));
  renderer.domElement.className='crew-renderer';renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;';viewport.append(renderer.domElement);rendererAttached=true;
  const observer=new ResizeObserver(resize);observer.observe(viewport);listeners.push(()=>observer.disconnect());
  frame=requestAnimationFrame(paint);
 }catch(e){console.warn('3D preview unavailable; no legacy avatar will be displayed.',e);restore();}
 select(initialRole,true,false);
 return {
  setDisabled(value){disabled=!!value;for(const b of [...cards,...dots])b.disabled=disabled;root.querySelector('.crew-prev').disabled=disabled||roles[0].id===selected;root.querySelector('.crew-next').disabled=disabled||roles.at(-1).id===selected;if(!disabled)scheduleLoads();},
  dispose(){if(disposed)return;disposed=true;clearTimeout(scrollTimer);cancelAnimationFrame(frame);for(const fn of listeners)fn();for(const e of entries.values()){e.stage.classList.remove('is-live');releaseEntry(e);}entries.clear();restore();}
 };
}

