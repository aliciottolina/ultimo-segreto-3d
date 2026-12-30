// Original, stylized cinematic effect for the fictional office gag.
// Bounded instanced debris and camera-facing cloud quads; no physics simulation,
// no per-particle mesh or shadow, and no change to the room's collision map.
const TAU=Math.PI*2;
const saturate=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-Math.pow(1-saturate(x),3);
const fade=(x,a,b)=>1-saturate((x-a)/(b-a));
const rngFrom=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};
export const PAU_BLAST={buttonEnd:5.60,buttonDelay:2.25,impact:6.35,pauLine:9.80,carlaReturn:14.60,carlaTinyAt:3.85,duration:24800,settled:5.4};

function clouds(T,group,count,fire){
 const base=new T.PlaneGeometry(1,1);
 const g=new T.InstancedBufferGeometry();g.index=base.index;g.setAttribute('position',base.attributes.position);g.setAttribute('uv',base.attributes.uv);
 // The attributes are updated once per frame; all puffs in a layer share a draw call.
 const centers=new Float32Array(count*3),sizes=new Float32Array(count*2),detail=new Float32Array(count*4);
 for(const [name,data,size] of [['iCenter',centers,3],['iSize',sizes,2],['iDetail',detail,4]])g.setAttribute(name,new T.InstancedBufferAttribute(data,size).setUsage(T.DynamicDrawUsage));
 g.instanceCount=count;
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uTime:{value:0},uFire:{value:fire?1:0}},
 vertexShader:`
 attribute vec3 iCenter;attribute vec2 iSize;attribute vec4 iDetail;
 varying vec2 vUV;varying vec4 vDetail;
 void main(){vUV=uv;vDetail=iDetail;vec2 p=position.xy;float ca=cos(iDetail.y),sa=sin(iDetail.y);
 p=mat2(ca,-sa,sa,ca)*p;vec4 v=modelViewMatrix*vec4(iCenter,1.0);v.xy+=p*iSize;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`
 varying vec2 vUV;varying vec4 vDetail;uniform float uTime;uniform float uFire;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
 void main(){vec2 p=(vUV-.5)*2.;float r=length(p);float phase=vDetail.z;
 float noise=n(p*3.1+vec2(phase,uTime*.46));noise=.72*noise+.28*n(p*8.6+phase*1.3);
 float edge=1.-smoothstep(.50,.99,r+(noise-.51)*.34);
 float alpha=edge*vDetail.x;
 vec3 col;if(uFire>.5){
 float core=clamp(1.-r*.86+(noise-.5)*.54-vDetail.w*.46,0.,1.);
 col=mix(vec3(.82,.055,.006),vec3(1.,.34,.018),smoothstep(.05,.46,core));
 col=mix(col,vec3(1.,.85,.25),smoothstep(.40,.81,core));
 col=mix(col,vec3(1.,.98,.83),smoothstep(.79,1.,core));
 alpha*=.74+.26*noise;
 }else{
 float shade=clamp(.19+noise*.62+(p.y+.8)*.10,0.,1.);col=mix(vec3(.12,.115,.11),vec3(.58,.54,.49),shade);
 alpha*=.57+.43*noise;
 }
 if(alpha<.005)discard;gl_FragColor=vec4(col,alpha);
 #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=fire?22:21;mesh.visible=false;group.add(mesh);
 return {mesh,g,m,centers,sizes,detail,count};
}
function writeCloud(layer,i,x,y,z,w,h,opacity,spin,seed,age){
 const a=i*3,b=i*2,d=i*4;
 layer.centers.set([x,y,z],a);layer.sizes.set([w,h],b);
 layer.detail.set([opacity,spin,seed,age],d);
}
function commitCloud(layer,t,visible){layer.mesh.visible=visible;layer.m.uniforms.uTime.value=t;for(const k of ['iCenter','iSize','iDetail'])layer.g.attributes[k].needsUpdate=true;}
function clamp(v,min,max){return Math.max(min,Math.min(max,v));}

export function createPauBlast(T,group,mobile=false){
 const random=rngFrom(6137),origin=new T.Vector3(0,1.05,-1.15),dim={x:5.05,z:4.32};
 const owned=[],own=o=>{owned.push(o);group.add(o);return o;};
 // Hundreds of paper sheets, splinter-like pieces of furniture and binders,
 // including chunks large enough to read well on a narrow phone screen.
 const count=mobile?164:272;
 const geometry=new T.BoxGeometry(1,1,1),material=new T.MeshLambertMaterial({color:0xffffff});
 const debris=own(new T.InstancedMesh(geometry,material,count));debris.instanceMatrix.setUsage(T.DynamicDrawUsage);debris.frustumCulled=false;debris.castShadow=false;debris.receiveShadow=false;
 const pieces=[],dummy=new T.Object3D(),color=new T.Color(),palette=[0xefe9d4,0xf6f1e7,0xdedbc8,0x849b98,0x746e64,0x51616a,0x9b7758,0x293d43,0xb47c55];
 for(let i=0;i<count;i++){
  const a=i*2.399963+random()*.55,dist=2.4+random()*5.35,paper=i<Math.floor(count*.60),large=!paper&&i%7===0;
  let x=clamp(origin.x+Math.sin(a)*dist,-dim.x,dim.x),z=clamp(origin.z+Math.cos(a)*dist,-dim.z,dim.z);
  const sx=paper?.19+random()*.26:large?.48+random()*.53:.10+random()*.30,sy=paper?.012:large?.20+random()*.23:.045+random()*.20,sz=paper?.28+random()*.29:large?.32+random()*.52:.11+random()*.32;
  const delay=random()*.14,land=1.0+random()*1.75,peak=paper?1.8+random()*3.2:1.55+random()*2.9;
  pieces.push({x,z,sx,sy,sz,a,delay,land,peak,spin:(random()-.5)*15,finalYaw:random()*TAU,finalTilt:paper?.04:random()*.35});
  color.setHex(palette[paper?i%3:3+i%6]);debris.setColorAt(i,color);
 }
 const fire=clouds(T,group,mobile?20:36,true),smoke=clouds(T,group,mobile?16:28,false);
 const seeds=Array.from({length:Math.max(fire.count,smoke.count)},(_,i)=>({a:i*2.399963+random()*.4,r:.30+random()*.70,seed:random()*77,delay:random()*.34,h:random(),spin:(random()-.5)*1.5}));
 // Three expanding pressure fronts: one on the floor, another lifted,
 // and a wider dust front. Thin rings read as a shockwave rather than a solid disc.
 const waveGeometry=new T.RingGeometry(.89,1,72),waves=[];
 for(let i=0;i<3;i++){const m=new T.MeshBasicMaterial({color:i===2?0xc2a896:0xffe6a3,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:i===2?T.NormalBlending:T.AdditiveBlending});const o=own(new T.Mesh(waveGeometry,m));o.rotation.x=-Math.PI/2;o.position.copy(origin);o.renderOrder=18+i;waves.push(o);}
 // Long bright streaks, not additional meshes.
 const sparksCount=mobile?110:190,sparkPositions=new Float32Array(sparksCount*6),sparkColors=new Float32Array(sparksCount*6);
 const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sparkPositions,3).setUsage(T.DynamicDrawUsage));sg.setAttribute('color',new T.BufferAttribute(sparkColors,3).setUsage(T.DynamicDrawUsage));
 const spark=own(new T.LineSegments(sg,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending})));spark.frustumCulled=false;spark.renderOrder=25;
 const sparkSeeds=Array.from({length:sparksCount},(_,i)=>({a:i*2.39996+random()*.85,speed:5.0+random()*6.0,vy:1.9+random()*7.0,life:.65+random()*1.5,delay:random()*.17}));
 const light=own(new T.PointLight(0xff9b32,0,20,1.45));light.position.copy(origin);light.position.y=2.0;
 const core=own(new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshBasicMaterial({color:0xffd875,transparent:true,depthWrite:false,opacity:0,blending:T.AdditiveBlending})));core.position.copy(origin);core.renderOrder=20;
 // Do not allow this transient visual effect to become a clickable obstacle.
 for(const o of [...owned,fire.mesh,smoke.mesh]){o.userData.interactionOutline=true;o.visible=false;}
 let lastT=NaN;
 const update=t=>{
  if(t===lastT||t>=PAU_BLAST.settled&&lastT>=PAU_BLAST.settled)return;lastT=t;
  if(t<0){for(const o of [...owned,fire.mesh,smoke.mesh])o.visible=false;light.intensity=0;return;}
  const settled=t>=PAU_BLAST.settled;
  debris.visible=true;
  for(let i=0;i<count;i++){
   const p=pieces[i],u=saturate((t-p.delay)/p.land),travel=ease(u),rise=Math.sin(Math.PI*u)*p.peak;
   const rebound=u===1?Math.max(0,1-(t-p.delay-p.land)/.33)*Math.abs(Math.sin((t-p.delay-p.land)*19))*.24:0;
   dummy.position.set(origin.x+(p.x-origin.x)*travel,Math.max(p.sy*.52+.035,origin.y*(1-u)+p.sy*.52*u+rise+rebound),origin.z+(p.z-origin.z)*travel);
   dummy.rotation.set(u===1?p.finalTilt:p.a+t*p.spin*.7,p.a+p.finalYaw*travel,u===1?0:p.a+t*p.spin);
   dummy.scale.set(p.sx,p.sy,p.sz);dummy.updateMatrix();debris.setMatrixAt(i,dummy.matrix);
  }
  debris.instanceMatrix.needsUpdate=true;
  if(settled){for(const o of [...waves,spark,core,fire.mesh,smoke.mesh])o.visible=false;light.intensity=0;light.visible=false;return;}
  for(let i=0;i<fire.count;i++){
   const p=seeds[i],delay=i<5?0:p.delay*.64,age=Math.max(0,t-delay),u=ease(age/1.48),spread=(i<5?.45:1)*p.r*(.25+u*5.25);
   const v=fade(age,.51,2.03)*saturate(age/.105+.04),size=(.8+u*4.0)*(i<5?1.12:.52+p.r*.49);
   writeCloud(fire,i,origin.x+Math.sin(p.a)*spread,origin.y+.18+u*(1.3+p.h*2.6),origin.z+Math.cos(p.a)*spread,size,size*(.85+p.h*.38),t<delay?0:v,p.a+p.spin*t,p.seed,saturate(age/2));
  }
  commitCloud(fire,t,t<2.1);
  for(let i=0;i<smoke.count;i++){
   const p=seeds[i],delay=.22+p.delay,age=Math.max(0,t-delay),u=ease(age/2.35),rad=(.6+u*4.7)*p.r;
   const size=(1+u*3.45)*(.64+p.r*.56),alpha=saturate(age/.46)*fade(t,2.15,3.38)*(.47+p.h*.15);
   writeCloud(smoke,i,origin.x+Math.sin(p.a)*rad,origin.y+.3+u*(1.7+p.h*2.5),origin.z+Math.cos(p.a)*rad,size,size*.89,t<delay?0:alpha,p.a+p.spin*t*.40,p.seed,0);
  }
  commitCloud(smoke,t,t<3.42);
  core.visible=t<.50;core.material.opacity=.58*fade(t,.05,.50);core.scale.setScalar(.52+ease(t/.58)*4.3);
  light.visible=t<1.6;light.intensity=280*fade(t,.03,1.25)*fade(t,0,.65);
  for(let i=0;i<waves.length;i++){
   const o=waves[i],age=t-[0,.18,.35][i],u=saturate(age/(i===2?1.7:1.04));o.visible=age>=0&&u<1;
   o.position.y=i===0?.12:i===1?1.04:.17;o.scale.setScalar(.22+ease(u)*(i===2?8.6:7.55));o.material.opacity=(i===2?.55:.90)*fade(u,.12,1);
  }
  spark.visible=t<2.4;for(let i=0;i<sparksCount;i++){
   const p=sparkSeeds[i],age=t-p.delay,j=i*6,u=Math.max(0,age),travel=Math.min(8.7,p.speed*u*(1-.18*Math.min(u,1.5))),prev=Math.max(0,u-.045);
   const previous=Math.min(8.7,p.speed*prev*(1-.18*Math.min(prev,1.5)));
   sparkPositions.set([origin.x+Math.sin(p.a)*previous,Math.max(.06,origin.y+p.vy*prev-3.85*prev*prev),origin.z+Math.cos(p.a)*previous,origin.x+Math.sin(p.a)*travel,Math.max(.06,origin.y+p.vy*u-3.85*u*u),origin.z+Math.cos(p.a)*travel],j);
   const v=age<0?0:fade(age,.15,p.life),w=v*.40;sparkColors.set([w,w*.32,w*.05,v,v*.74,v*.27],j);
  }
  sg.attributes.position.needsUpdate=true;sg.attributes.color.needsUpdate=true;
 };
 const dispose=()=>{for(const o of owned){o.removeFromParent();if(o.material)o.material.dispose();}debris.dispose();geometry.dispose();waveGeometry.dispose();sg.dispose();core.geometry.dispose();for(const layer of [fire,smoke]){layer.mesh.removeFromParent();layer.g.dispose();layer.m.dispose();}};
 update(-1);return {update,dispose,debris,fire,smoke,waves,spark,light,pieces,origin};
}

// A short original non-musical bass impact and decaying rumble. Playback is
// unlocked only from a real game input and limited to normal game-audio levels.
let ctx=null,soundOutput=null,gameAudioMuted=false,noise=null,active=null,voiceActive=null,voiceTicket=0,martaActive=null,martaTicket=0;
const voicePaths={
 pau:'./assets/managers/pau-urlo-v120.mp3',
 intro:'./assets/managers/carla-intro-v122.mp3',
 apology:'./assets/managers/carla-scusa-v122.mp3',
 tiny:'./assets/managers/carla-pulsantino-v122.mp3',
 yuppi:'./assets/npcs/cleaner-iuppi-v129.mp3',
 marta0:'./assets/npcs/marta-mutter-0-v137.mp3',
 marta1:'./assets/npcs/marta-mutter-1-v137.mp3',
 marta2:'./assets/npcs/marta-mutter-2-v137.mp3',
 marta3:'./assets/npcs/marta-mutter-3-v137.mp3',
 marta4:'./assets/npcs/marta-mutter-4-v137.mp3',
 marta5:'./assets/npcs/marta-mutter-5-v137.mp3'
};
const voiceBuffers=new Map(),voiceLoads=new Map();
function loadSceneVoice(key){
 if(!ctx||!voicePaths[key]||voiceBuffers.has(key)||voiceLoads.has(key))return voiceLoads.get(key);
 const task=fetch(new URL(voicePaths[key],import.meta.url)).then(r=>{if(!r.ok)throw Error('Missing voice '+key);return r.arrayBuffer();}).then(b=>ctx.decodeAudioData(b)).then(b=>{voiceBuffers.set(key,b);}).catch(e=>{console.warn('Scene voice:',e);voiceLoads.delete(key);});
 voiceLoads.set(key,task);return task;
}
export function stopPauVoice(){
 voiceTicket++;if(voiceActive){try{voiceActive.stop();}catch{}voiceActive=null;}
}
function playSceneVoice(key){
 if(!ctx||!voicePaths[key])return;
 stopPauVoice();const ticket=voiceTicket,at=ctx.currentTime;
 const start=()=>{try{const buffer=voiceBuffers.get(key);if(ticket!==voiceTicket||!buffer||ctx.state!=='running')return;
  const offset=Math.max(0,ctx.currentTime-at);if(offset>=buffer.duration)return;
  const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=key==='pau'?.93:.83;source.connect(gain).connect(soundOutput);voiceActive=source;
  source.onended=()=>{source.disconnect();gain.disconnect();if(voiceActive===source)voiceActive=null;};source.start(0,offset);
 }catch(e){console.warn('Scene voice playback:',e);}};
 if(voiceBuffers.has(key))start();else loadSceneVoice(key)?.then(start);
}
export function playPauVoice(){playSceneVoice('pau');}
export function playCarlaVoice(key){if(key!=='pau')playSceneVoice(key);}
// Independent office-wide one-shot. It does not interrupt Carla or Pau.
export function playCleanerYuppi(distant=false){
 if(!ctx||ctx.state!=='running')return;
 const at=ctx.currentTime;
 const start=()=>{try{const buffer=voiceBuffers.get('yuppi');if(!buffer||ctx.state!=='running')return;const offset=Math.max(0,ctx.currentTime-at);if(offset>=buffer.duration)return;
  const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=distant?.44:.68;source.connect(gain);gain.connect(soundOutput);
  source.onended=()=>{source.disconnect();gain.disconnect();};source.start(0,offset);
 }catch(e){console.warn('Cleaner voice:',e);}};
 if(voiceBuffers.has('yuppi'))start();else loadSceneVoice('yuppi')?.then(start);
}

// Marta has her own room-local audio channel. Changing rooms or starting
// a direct conversation cancels both active playback and pending downloads.
export function stopMartaMutter(){
 martaTicket++;if(martaActive){try{martaActive.stop();}catch{}martaActive=null;}
}
export function playMartaMutter(index,canSpeak=()=>true){
 const key='marta'+index;if(!ctx||ctx.state!=='running'||!voicePaths[key]||!canSpeak())return;
 stopMartaMutter();const ticket=martaTicket,at=ctx.currentTime;
 const start=()=>{try{const buffer=voiceBuffers.get(key);if(!buffer||ctx.state!=='running'||ticket!==martaTicket||!canSpeak())return;const offset=Math.max(0,ctx.currentTime-at);if(offset>=buffer.duration)return;
 const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=.62;source.connect(gain).connect(soundOutput);martaActive=source;source.onended=()=>{source.disconnect();gain.disconnect();if(martaActive===source)martaActive=null;};source.start(0,offset);
 }catch(e){console.warn('Marta voice:',e);}};
 if(voiceBuffers.has(key))start();else loadSceneVoice(key)?.then(start);
}
// Master game-sound gain; muting affects live and future sounds without pausing scenes.
export function setGameAudioMuted(value){gameAudioMuted=!!value;if(soundOutput)soundOutput.gain.setValueAtTime(gameAudioMuted?0:1,ctx.currentTime);}
export function unlockPauAudio(){
 try{
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return;
  ctx??=new AC();if(!soundOutput){soundOutput=ctx.createGain();soundOutput.gain.value=gameAudioMuted?0:1;soundOutput.connect(ctx.destination);}if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  for(const key of Object.keys(voicePaths))loadSceneVoice(key);
 }catch{}
}
export function playPauAudio(){
 try{
  if(!ctx||ctx.state!=='running')return;
  stopPauAudio();
  const t=ctx.currentTime,rate=ctx.sampleRate,duration=2.85,master=ctx.createGain(),compress=ctx.createDynamicsCompressor();
  master.gain.setValueAtTime(.42,t);compress.threshold.value=-16;compress.ratio.value=5;master.connect(compress).connect(soundOutput);active={master,until:t+duration};
  if(!noise){noise=ctx.createBuffer(1,Math.floor(rate*duration),rate);const data=noise.getChannelData(0),rand=rngFrom(921);let low=0;
   for(let i=0;i<data.length;i++){const q=i/rate,n=rand()*2-1;low=low*.90+n*.10;data[i]=(n*.47+low*1.4)*Math.exp(-q*1.58)*(q<.014?q/.014:1);}
  }
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();source.buffer=noise;filter.type='lowpass';filter.frequency.setValueAtTime(1900,t);filter.frequency.exponentialRampToValueAtTime(100,t+1.9);filter.Q.value=.7;
  source.connect(filter).connect(master);source.start(t);source.onended=()=>{source.disconnect();filter.disconnect();master.disconnect();compress.disconnect();if(active?.master===master)active=null;};
  const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.setValueAtTime(77,t);osc.frequency.exponentialRampToValueAtTime(31,t+.75);gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.54,t+.035);gain.gain.exponentialRampToValueAtTime(.001,t+1.85);osc.connect(gain).connect(master);osc.start(t);osc.stop(t+1.92);
 }catch{}
}
export function stopPauAudio(){try{if(active){active.master.gain.cancelScheduledValues(ctx.currentTime);active.master.gain.setTargetAtTime(0,ctx.currentTime,.025);active=null;}}catch{}}
