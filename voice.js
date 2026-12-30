import {makeVoiceRelay} from './voice-relay.js?v=42';
/* Group voice: direct WebRTC where possible; ephemeral encrypted audio relay otherwise. */
export function makeOfficeVoice({identity,notify}){
 const $=id=>document.getElementById(id);
 const btn=$('voiceBtn'),panel=$('voicePanel'),status=$('voiceStatus'),joinBtn=$('voiceJoin'),muteBtn=$('voiceMute'),leaveBtn=$('voiceLeave'),playBtn=$('voicePlayback'),quickMute=$('quickMute');
 let session=null,secret=null,identityAtJoin=null,stream=null,muted=false,starting=false,active=false,timer=null,polling=false,cursor=0,outbox=[],peers=new Map(),members=[],audioCtx=null,meters=new Map(),meterTimer=null,playBlocked=false,failures=0,generation=0,relay=null,listening=true,lastVoiceRefresh=0;
 const direct=p=>p&& (p.pc.connectionState==='connected'||['connected','completed'].includes(p.pc.iceConnectionState));
 const useRelay=id=>!!relay?.ready(id);
 const relayIds=()=>members.filter(m=>m.player_id!==identityAtJoin?.player&&useRelay(m.player_id)).map(m=>m.player_id);
 const connectedCount=()=>members.filter(m=>m.player_id!==identityAtJoin?.player&&(direct(peers.get(m.player_id))||useRelay(m.player_id))).length;
 function refresh(){
  const id=identity();btn.hidden=!id.joined;
  btn.dataset.state=active?(muted?'muted':'on'):starting?'joining':'off';
  btn.textContent=active?(muted?'🎙×':'🎙'):'🎙';btn.setAttribute('aria-label',active?(muted?'Chat vocale: microfono spento':'Chat vocale: microfono acceso'):'Apri chat vocale');
  joinBtn.hidden=active||starting;joinBtn.disabled=!id.online;
  muteBtn.hidden=leaveBtn.hidden=!active;muteBtn.textContent=muted?'Riattiva microfono':'Silenzia microfono';
  muteBtn.setAttribute('aria-pressed',String(muted));
   quickMute.hidden=!id.joined;quickMute.setAttribute('aria-pressed',String(muted));quickMute.title=muted?'Riattiva microfono':'Silenzia microfono';quickMute.setAttribute('aria-label',quickMute.title);
  playBtn.hidden=!active||(!relay&&!playBlocked);playBtn.textContent=audioCtx?.state==='running'&&!playBlocked?'Verifica audio':'Attiva audio';
  if(!id.joined)panel.hidden=true;
  if(starting)status.textContent='Richiesta di accesso al microfono…';
  else if(active){let n=members.length||1,linked=connectedCount();status.textContent=n===1?'Sei in chat. In attesa delle colleghe…':linked===n-1?'Connesse in voce: '+n+(relayIds().length?' · tramite server':'')+' · '+(muted?'microfono spento':'microfono acceso'):'Connesse '+(linked+1)+' su '+n+' · '+(failures?'riconnessione in corso':[...peers.values()].some(p=>Date.now()-p.created>18000)?'alcune reti potrebbero bloccare la voce':'collegamento delle altre…');}
  else if(!id.online)status.textContent='Entra online nella stessa stanza delle colleghe per usare la voce.';
  else status.textContent='Attiva la voce per parlare con chi è nella tua stanza.';
  const diag=$('voiceDiagnostics');if(diag){diag.hidden=!active||!relay;const q=relay?.stats();if(q)diag.textContent=q.state!=='running'?'Audio in pausa: premi Attiva audio.':!q.captured?'Microfono in inizializzazione…':(muted?'Microfono silenziato':q.micLevel>.0015?'Microfono: voce rilevata':'Microfono: in ascolto')+' · Inviati '+q.sent+' · Ricevuti '+q.received;}
 }
 function open(){if(active&&audioCtx?.state!=='running')audioCtx?.resume().catch(()=>{});panel.hidden=!panel.hidden;btn.setAttribute('aria-expanded',String(!panel.hidden));refresh()}
 btn.onclick=open;$('voiceClose').onclick=()=>{panel.hidden=true;btn.setAttribute('aria-expanded','false')};
 function newSession(){return crypto.randomUUID()}
 async function api(action,extra={},id=identityAtJoin,s=session,k=secret){
  const streaming=action==='stream'||action==='poll',controller=streaming?new AbortController():null,timeout=controller?setTimeout(()=>controller.abort(),2200):null;
  try{
   const res=await fetch('/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room:id.room,player:id.player,token:id.token,session:s,secret:k,action,muted,...extra}),keepalive:action==='leave',signal:controller?.signal});
   let result;try{result=await res.json()}catch{result={error:'Server vocale non disponibile.'}}
   if(!res.ok){const e=new Error(result.error||'Errore chat vocale.');e.code=res.status;throw e}return result;
  }finally{if(timeout)clearTimeout(timeout)}
 }
 function queue(peer,kind,payload){if(!active||!peers.has(peer.id)||peers.get(peer.id)!==peer)return;outbox.push({to:peer.id,toSession:peer.session,mid:newSession(),kind,payload})}
 function startMeter(id,media){
  if(!audioCtx||!media)return;
  try{stopMeter(id);const source=audioCtx.createMediaStreamSource(media),analyser=audioCtx.createAnalyser(),silence=audioCtx.createGain();analyser.fftSize=512;silence.gain.value=0;source.connect(analyser);analyser.connect(silence);silence.connect(audioCtx.destination);meters.set(id,{source,analyser,silence,buffer:new Float32Array(analyser.fftSize),speaking:false})}catch{}
 }
 function stopMeter(id){const m=meters.get(id);if(m){try{m.source.disconnect();m.analyser.disconnect();m.silence.disconnect()}catch{}meters.delete(id)}}
 function tickMeters(){for(const [id,m] of meters){try{m.analyser.getFloatTimeDomainData(m.buffer);let sum=0;for(let i=0;i<m.buffer.length;i++)sum+=m.buffer[i]*m.buffer[i];m.speaking=Math.sqrt(sum/m.buffer.length)>.028&&!(id===identityAtJoin?.player&&muted)}catch{m.speaking=false}}}
 async function playAudio(audio){try{await audio.play();return true}catch{playBlocked=true;refresh();return false}}
 function closePeer(peer){try{peer.pc.onicecandidate=null;peer.pc.ontrack=null;peer.pc.close()}catch{}if(peer.audio){peer.audio.srcObject=null;peer.audio.remove()}stopMeter(peer.id);peers.delete(peer.id)}
 function createPeer(member){
  const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]});
  const peer={id:member.player_id,session:member.session_id,pc,initiator:identityAtJoin.player<member.player_id,pending:[],chain:Promise.resolve(),audio:null,restarts:0,lastAttempt:0,created:Date.now(),offering:false};
  peers.set(peer.id,peer);for(const track of stream.getAudioTracks())pc.addTrack(track,stream);
  pc.onicecandidate=e=>{if(e.candidate)queue(peer,'ice',e.candidate.toJSON())};
  pc.ontrack=e=>{let remote=e.streams[0]||new MediaStream([e.track]);if(!peer.audio){const audio=document.createElement('audio');audio.autoplay=true;audio.playsInline=true;audio.hidden=true;audio.muted=!listening;document.body.appendChild(audio);peer.audio=audio}peer.audio.srcObject=remote;startMeter(peer.id,remote);playAudio(peer.audio)};
  const changed=()=>{refresh();if(['failed','disconnected'].includes(pc.connectionState)||pc.iceConnectionState==='failed')peer.lastAttempt=Date.now()};
  pc.onconnectionstatechange=pc.oniceconnectionstatechange=changed;
  if(peer.initiator)offer(peer,false);
  return peer;
 }
 async function offer(peer,restart){
  if(peer.offering||peer.pc.signalingState!=='stable'||peers.get(peer.id)!==peer)return;
  peer.offering=true;peer.lastAttempt=Date.now();
  try{const desc=await peer.pc.createOffer(restart?{iceRestart:true}:undefined);await peer.pc.setLocalDescription(desc);queue(peer,'offer',{type:peer.pc.localDescription.type,sdp:peer.pc.localDescription.sdp})}catch{peer.lastAttempt=Date.now()}finally{peer.offering=false}
 }
 function reconcile(list){
  members=Array.isArray(list)?list:[];
  let existing=new Map(members.filter(m=>m.player_id!==identityAtJoin.player).map(m=>[m.player_id,m]));
  for(const peer of [...peers.values()])if(!existing.has(peer.id)||existing.get(peer.id).session_id!==peer.session)closePeer(peer);
  for(const m of existing.values()){if(relay&&m.public_key){if(peers.has(m.player_id))closePeer(peers.get(m.player_id));continue}if(!peers.has(m.player_id))try{createPeer(m)}catch{notify('Alcune connessioni vocali non sono disponibili.')}}
 }
 async function handle(peer,message){
  if(!active||peers.get(peer.id)!==peer)return;
  const pc=peer.pc,m=message;
  if(m.kind==='ice'){
   if(!pc.remoteDescription)peer.pending.push(m.payload);
   else try{await pc.addIceCandidate(m.payload)}catch{}
   return;
  }
  if(m.kind==='offer'){
   if(peer.initiator&&pc.signalingState!=='stable')return;
   await pc.setRemoteDescription(m.payload);
   for(const candidate of peer.pending.splice(0))try{await pc.addIceCandidate(candidate)}catch{}
   const answer=await pc.createAnswer();await pc.setLocalDescription(answer);queue(peer,'answer',{type:pc.localDescription.type,sdp:pc.localDescription.sdp});
  }else if(m.kind==='answer'&&pc.signalingState==='have-local-offer'){
   await pc.setRemoteDescription(m.payload);
   for(const candidate of peer.pending.splice(0))try{await pc.addIceCandidate(candidate)}catch{}
  }
 }
 function accept(data){
  reconcile(data.members);relay?.reconcile(members);relay?.receive(data.relay,useRelay);
  for(const m of data.signals||[]){cursor=Math.max(cursor,m.id);const peer=peers.get(m.sender);if(!peer||peer.session!==m.sender_session)continue;peer.chain=peer.chain.then(()=>handle(peer,m)).catch(()=>{})}
  for(const peer of peers.values()){
   const bad=['failed','disconnected'].includes(peer.pc.connectionState)||peer.pc.iceConnectionState==='failed';
   if(peer.initiator&&bad&&peer.restarts<3&&Date.now()-peer.lastAttempt>7000){peer.restarts++;offer(peer,true)}
  }
  if(performance.now()-lastVoiceRefresh>500){lastVoiceRefresh=performance.now();refresh()}
 }
 async function poll(){
  if(!active||polling)return;if(timer){clearTimeout(timer);timer=null}const gen=generation,id=identity(),started=performance.now();if(!id.online||id.room!==identityAtJoin?.room||id.player!==identityAtJoin?.player){stop();return}
  polling=true;const sending=outbox.splice(0,40);
  try{const packet=await relay?.outgoing(relayIds());if(gen!==generation)return;const fast=!!relay&&!sending.length&&members.every(m=>m.player_id===id.player||m.public_key);const data=await api(fast?'stream':'poll',{after:cursor,messages:sending,relay:packet});if(!active||gen!==generation)return;failures=0;accept(data)}
  catch(e){if(gen!==generation)return;outbox.unshift(...sending);relay?.retry();failures++;if(e.code===403){stop();notify(e.message)}else if(failures===3)notify('Connessione vocale interrotta. Sto riprovando.')}
  finally{if(gen===generation){polling=false;if(active){const interval=members.length>1?250:850;timer=setTimeout(poll,Math.max(25,interval-(performance.now()-started),failures?Math.min(1250,failures*180):0));}}}
 }
 async function start(){
  const id=identity();if(!id.online||active||starting)return;
  if(!navigator.mediaDevices?.getUserMedia){notify('Il browser non consente il microfono. Apri il link del gioco direttamente in Chrome, Edge o Safari.');return}
  starting=true;refresh();const gen=++generation;
  try{
   try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audioCtx=new AC();audioCtx.resume().catch(()=>{})}}catch{}
   const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
   if(gen!==generation||!identity().online||id.room!==identity().room){mic.getTracks().forEach(t=>t.stop());if(gen===generation)stop();return}
   stream=mic;for(const track of stream.getAudioTracks())track.enabled=!muted;if(audioCtx?.state!=='running')audioCtx?.resume().catch(()=>{});identityAtJoin=id;session=newSession();secret=newSession();cursor=0;outbox=[];failures=0;playBlocked=false;
   if(audioCtx)try{relay=await makeVoiceRelay(audioCtx,stream,id.player,{isMuted:()=>muted,isListening:()=>listening,onPlaybackBlocked:()=>{playBlocked=true;refresh()}})}catch{}
   if(audioCtx?.state!=='running'){playBlocked=true;audioCtx?.resume().catch(()=>{})}
   if(gen!==generation){relay?.stop();return}
   const data=await api('join',{publicKey:relay?.publicKey});if(gen!==generation){mic.getTracks().forEach(t=>t.stop());return}
   active=true;starting=false;startMeter(id.player,stream);meterTimer=setInterval(tickMeters,120);
   accept(data);refresh();poll();notify('Chat vocale attiva.');
  }catch(e){if(gen!==generation)return;const permission=['NotAllowedError','PermissionDeniedError','SecurityError'].includes(e.name);stop();notify(permission?'Microfono non autorizzato. Apri il gioco nel browser e consenti il microfono.':e.name==='NotFoundError'?'Nessun microfono disponibile.':e.message||'Impossibile attivare la chat vocale.')}
  finally{if(gen===generation){starting=false;refresh()}}
 }
 function toggleMute(){if(!identity().joined)return;muted=!muted;for(const track of stream?.getAudioTracks()||[])track.enabled=!muted;refresh();if(active)poll();else notify(muted?'Microfono silenziato. Resterà muto quando attivi la voce.':'Microfono riattivato per quando entri in voce.');}
 function stop(){
  generation++;let id=identityAtJoin,s=session,k=secret;if(id&&s&&k)api('leave',{},id,s,k).catch(()=>{});
  if(timer)clearTimeout(timer);if(meterTimer)clearInterval(meterTimer);timer=meterTimer=null;
  relay?.stop();relay=null;for(const peer of [...peers.values()])closePeer(peer);for(const id of [...meters.keys()])stopMeter(id);
  if(stream)stream.getTracks().forEach(t=>t.stop());try{audioCtx?.close().catch(()=>{})}catch{}
  stream=null;audioCtx=null;session=secret=identityAtJoin=null;members=[];outbox=[];cursor=0;active=starting=polling=playBlocked=false;failures=0;refresh();
 }
 joinBtn.onclick=start;muteBtn.onclick=toggleMute;quickMute.onclick=toggleMute;leaveBtn.onclick=()=>{stop();notify('Hai lasciato la chat vocale.')};
 playBtn.onclick=async()=>{playBlocked=false;try{await audioCtx?.resume();if(audioCtx?.state==='running'){const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.frequency.value=523;gain.gain.setValueAtTime(.055,audioCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.18);osc.connect(gain);gain.connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+.2);notify('Audio riattivato.');}else playBlocked=true}catch{playBlocked=true}for(const p of peers.values())if(p.audio)await playAudio(p.audio);refresh()};
 addEventListener('pagehide',stop);
 return {refresh,stop,toggleMute,setListening:value=>{if(listening===value)return;listening=value;if(!value)relay?.flush();for(const p of peers.values())if(p.audio)p.audio.muted=!value},isSpeaking:id=>active&&!!meters.get(id)?.speaking,get active(){return active}};
}
