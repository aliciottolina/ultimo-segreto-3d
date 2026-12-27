/* Encrypted in-room audio fallback, for networks that block direct WebRTC.
 * Short, companded voice frames are encrypted per recipient using ephemeral ECDH.
 * The server sees only ciphertext; playback is through the existing AudioContext. */
const RATE=8000, FRAME=800, MAX_FRAMES=10;
const to64=bytes=>btoa(String.fromCharCode(...bytes));
const from64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
const encode=x=>Math.round(127.5+127.5*Math.sign(x)*Math.log1p(255*Math.min(1,Math.abs(x)))/Math.log(256));
const decode=x=>{let v=(x-127.5)/127.5;return Math.sign(v)*Math.expm1(Math.abs(v)*Math.log(256))/255};
export async function makeVoiceRelay(ctx,stream,localId,{isMuted,isListening,onPlaybackBlocked}){
 const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']);
 const publicKey=to64(new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey)));
 const source=ctx.createMediaStreamSource(stream),silence=ctx.createGain();
 // A shared output compressor prevents excessive peaks when several people speak.
 const output=ctx.createGain();output.gain.value=1;let compressor=null;
 if(typeof ctx.createDynamicsCompressor==='function'){compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-14;compressor.knee.value=18;compressor.ratio.value=5;compressor.attack.value=.005;compressor.release.value=.16;output.connect(compressor);compressor.connect(ctx.destination)}else output.connect(ctx.destination);
 silence.gain.value=0;silence.connect(ctx.destination);
 let stopped=false,frames=[],frame=new Float32Array(FRAME),offset=0,seq=0,phase=0,sum=0,n=0,hang=0,processor=null,received=0,captured=0,sent=0,micLevel=0,lastSent=0,lastReceived=0;
 let peers=new Map(),outputs=new Set();
 function capture(data){
  if(stopped)return;captured++;if(isMuted()){frames=[];hang=0;micLevel=0;return}
  let energy=0,peak=0;const bytes=new Uint8Array(FRAME);
  for(let i=0;i<FRAME;i++){const x=data[i]||0;energy+=x*x;peak=Math.max(peak,Math.abs(x));bytes[i]=encode(x)}
  micLevel=Math.sqrt(energy/FRAME);seq++;const speaking=micLevel>.0015||peak>.012;
  if(speaking)hang=4;else if(hang)hang--;
  if(speaking||hang)frames.push({seq,bytes,at:Date.now()});
  if(frames.length>MAX_FRAMES)frames.shift();
 }
 if(ctx.audioWorklet&&typeof AudioWorkletNode==='function')try{
  await ctx.audioWorklet.addModule('./voice-capture.js?v=42');
  processor=new AudioWorkletNode(ctx,'diva-voice-capture',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});processor.port.onmessage=e=>capture(e.data);
 }catch{}
 if(!processor){
  processor=ctx.createScriptProcessor(2048,1,1);const ratio=RATE/ctx.sampleRate;
  processor.onaudioprocess=e=>{if(stopped)return;const data=e.inputBuffer.getChannelData(0);for(let i=0;i<data.length;i++){
   sum+=data[i];n++;phase+=ratio;if(phase<1)continue;phase-=1;frame[offset++]=sum/n;sum=0;n=0;
   if(offset===FRAME){capture(frame);frame=new Float32Array(FRAME);offset=0}
  }};
 }
 source.connect(processor);processor.connect(silence);
 function reconcile(members){
  const current=new Set();
  for(const m of members){if(m.player_id===localId||!m.public_key)continue;current.add(m.player_id);let p=peers.get(m.player_id);
   if(p&&p.session===m.session_id&&p.pub===m.public_key)continue;
   if(p)for(const node of p.pending)try{node.stop()}catch{}
   p={session:m.session_id,pub:m.public_key,key:null,last:0,next:0,gain:3.5,chain:Promise.resolve(),pending:new Set(),lastIv:null};peers.set(m.player_id,p);
   p.ready=crypto.subtle.importKey('raw',from64(m.public_key),{name:'ECDH',namedCurve:'P-256'},false,[]).then(k=>crypto.subtle.deriveKey({name:'ECDH',public:k},pair.privateKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])).then(k=>{p.key=k}).catch(()=>{});
  }
  for(const [id,p] of peers)if(!current.has(id)){for(const node of p.pending)try{node.stop()}catch{}peers.delete(id);}
 }
 async function outgoing(ids){
  if(stopped||isMuted()||!ids.length)return undefined;
  const now=Date.now(),fresh=frames.filter(f=>now-f.at<1100);if(!fresh.length)return undefined;
  const raw=new Uint8Array(fresh.length*(4+FRAME)),view=new DataView(raw.buffer);fresh.forEach((f,i)=>{const a=i*(4+FRAME);view.setUint32(a,f.seq);raw.set(f.bytes,a+4)});
  const out={};await Promise.all(ids.map(async id=>{const p=peers.get(id);if(!p?.key||p.sent===fresh[fresh.length-1].seq)return;const iv=crypto.getRandomValues(new Uint8Array(12));try{const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},p.key,raw));if(stopped)return;out[id]={session:p.session,iv:to64(iv),data:to64(encrypted)};p.sent=fresh[fresh.length-1].seq;sent++;lastSent=Date.now()}catch{}}));
  return Object.keys(out).length?out:undefined;
 }
 function receive(items,allow){
  for(const m of items||[]){const p=peers.get(m.sender);if(!p||p.session!==m.session||!p.key||!allow(m.sender)||p.lastIv===m.iv)continue;p.lastIv=m.iv;
   p.chain=p.chain.then(async()=>{if(stopped||peers.get(m.sender)!==p||!allow(m.sender)||!isListening())return;try{
    const raw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(m.iv)},p.key,from64(m.data)));
    if(stopped||peers.get(m.sender)!==p||!allow(m.sender)||!isListening()||!raw.length)return;if(ctx.state!=='running'){onPlaybackBlocked();return}
    const size=raw.length%(FRAME+4)===0?FRAME:raw.length%2804===0?2800:0;if(!size)return;
    const stride=size+4,duration=size/RATE,v=new DataView(raw.buffer),now=ctx.currentTime;
    let fresh=[];for(let i=0;i<raw.length;i+=stride){const seq=v.getUint32(i);if(seq>p.last)fresh.push({offset:i,seq});}
    if(!fresh.length)return;
    // Never queue an entire backlog after an interrupted mobile connection.
    // A small initial jitter buffer absorbs ordinary request timing variations.
    if(p.next<now+.012||p.next>now+.72){
      if(p.next>now+.72){for(const node of p.pending)try{node.stop()}catch{}p.pending.clear();}
      p.next=now+.19;fresh=fresh.slice(-Math.max(1,Math.floor(.34/duration)));
    }
    const capacity=Math.max(0,Math.floor((now+.82-p.next)/duration+1e-5));
    if(!capacity){p.last=v.getUint32(raw.length-stride);return;}
    if(fresh.length>capacity)fresh=fresh.slice(-capacity);
    for(const {offset,seq} of fresh){
     if(seq<=p.last)continue;p.last=seq;received++;lastReceived=Date.now();
     const buffer=ctx.createBuffer(1,size,RATE),samples=buffer.getChannelData(0);let power=0;
     for(let i=0;i<size;i++){const x=decode(raw[offset+4+i]);samples[i]=x;power+=x*x}
     const rms=Math.sqrt(power/size);let target=rms>.0015?Math.min(14,Math.max(1.6,.18/rms)):p.gain;
     const old=p.gain; p.gain=old+(target-old)*(target<old?.48:.29);
     for(let i=0;i<size;i++){const gain=old+(p.gain-old)*Math.min(1,i/140);samples[i]=.86*Math.tanh(samples[i]*gain/.86)}
     const player=ctx.createBufferSource();player.buffer=buffer;player.connect(output);outputs.add(player);p.pending.add(player);player.onended=()=>{outputs.delete(player);p.pending.delete(player);try{player.disconnect()}catch{}};player.start(p.next);p.next+=duration;
    }
    if(ctx.state!=='running')onPlaybackBlocked();
   }catch{}});
  }
 }
 function flush(){for(const o of outputs)try{o.stop()}catch{}outputs.clear();for(const p of peers.values()){p.next=0;p.pending.clear()}}
 function stop(){stopped=true;flush();if(processor.port){processor.port.onmessage=null;processor.port.close()}else processor.onaudioprocess=null;try{source.disconnect();processor.disconnect();silence.disconnect();output.disconnect();compressor?.disconnect()}catch{}frames=[];peers.clear()}
 return {publicKey,reconcile,outgoing,receive,flush,stop,retry:()=>{for(const p of peers.values())p.sent=0},stats:()=>({captured,sent,received,lastSent,lastReceived,micLevel,state:ctx.state}),ready:id=>!!peers.get(id)?.key};
}
