// Official pre-rendered intro. No autoplay audio overlap; live scene is the fallback.
export function mountOfficialFilm({url,mobileUrl,muted=false,startAtSeconds=0,onEnd,onFallback}){
 const overlay=document.createElement('div');overlay.id='officialMicrofilm';overlay.setAttribute('aria-label','Filmato ufficiale');
 const video=document.createElement('video');video.id='officialMicrofilmVideo';video.playsInline=true;video.preload='auto';video.muted=muted;video.disablePictureInPicture=true;video.setAttribute('playsinline','');
 const prompt=document.createElement('div');prompt.className='official-film-prompt';prompt.setAttribute('role','status');prompt.textContent='Caricamento filmato…';
 const play=document.createElement('button');play.type='button';play.textContent='Avvia filmato';play.hidden=true;prompt.append(play);
 overlay.append(video,prompt);document.body.append(overlay);document.body.classList.add('official-film-playing');
 const useMobile=!!mobileUrl&&((typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches)||Math.min(innerWidth,innerHeight)<=760);let usingMobile=useMobile;
 let done=false,waitingForTap=false,lastTime=-1,lastProgress=performance.now(),timer=0;
 function dispose(){if(done)return;done=true;clearInterval(timer);video.onplaying=video.onended=video.onerror=video.onwaiting=video.ontimeupdate=video.onloadedmetadata=null;video.pause();video.removeAttribute('src');video.load();overlay.remove();document.body.classList.remove('official-film-playing')}
 function finish(ok){if(done)return;dispose();(ok?onEnd:onFallback)?.()}
 function begin(){if(done)return;waitingForTap=false;play.hidden=true;prompt.hidden=false;prompt.firstChild.textContent='Caricamento filmato…';lastProgress=performance.now();
  video.play().catch(()=>{if(done)return;waitingForTap=true;prompt.hidden=false;prompt.firstChild.textContent='Tocca per vedere il filmato';play.hidden=false;lastProgress=performance.now()})}
 play.onclick=begin;
 video.onplaying=()=>{prompt.hidden=true;waitingForTap=false;lastProgress=performance.now()};
 video.ontimeupdate=()=>{if(Math.abs(video.currentTime-lastTime)>.025){lastTime=video.currentTime;lastProgress=performance.now()}};
 video.onwaiting=()=>{if(!waitingForTap){prompt.hidden=false;prompt.firstChild.textContent='Caricamento filmato…';play.hidden=true}};
 video.onended=()=>finish(true);video.onerror=()=>{if(usingMobile&&!done){usingMobile=false;video.src=url;begin();}else finish(false);};
 timer=setInterval(()=>{if(done||document.hidden){lastProgress=performance.now();return}if(performance.now()-lastProgress>(waitingForTap?18000:12000))finish(false)},1000);
 if(startAtSeconds){
  video.onloadedmetadata=()=>{if(done)return;const offset=typeof startAtSeconds==='function'?startAtSeconds():startAtSeconds;if(Number.isFinite(offset)&&Number.isFinite(video.duration)){video.currentTime=Math.min(Math.max(0,offset),Math.max(0,video.duration-.05));}};
 }
 video.src=useMobile?mobileUrl:url;begin();return {dispose,setMuted(value){video.muted=!!value}};
}
