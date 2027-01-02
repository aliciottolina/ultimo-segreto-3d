import {MISSION_OBJECTS,OBJECT_BY_ROLE,GESTURES,CARLA_POSITION,SALARY_BUTTON_POSITION,SALARY_SCENE_MS} from '../../mission-objects.js';
import {FINAL_VIDEO,FINAL_ROLES,FINAL_HOSTS,RELAX_INTRO_MS,GOSSIP_END_MS,finaleEligible,finaleSnapshot} from '../../finale.js';
import {isTestRoom,validRoom,TEST_ACTIONS,TEST_STAGES,simulatedPlayers} from '../../room-modes.js';
import {decodeSocial} from '../../npc-dialogues.js';
import {BOARD_READ_TASK,nearCarlaNotice} from '../../mission-notes.js';
import {rabbitCatchable} from '../../rabbit-route.js';
const ANSWERS={alice:'24',sofia:'caffe',annalisa:'bottone',michela:'3',elisabetta:'amicizia',federica:'seleziona',lou:'123'},DESKS={alice:[3,10],sofia:[8,10],annalisa:[13,10],michela:[17,10],elisabetta:[3,5.6],federica:[17,5.6],lou:[8,5.6]},ZONES=['dive','hall','carla','boss','room3','room4'];
const norm=s=>String(s??'').toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(s,status=400)=>json({error:s},status);
const validToken=s=>typeof s==='string'&&/^[a-zA-Z0-9-]{20,70}$/.test(s);
let initialized=false;
async function setup(db){if(initialized)return;await db.batch([
db.prepare('CREATE TABLE IF NOT EXISTS diva_players (room TEXT NOT NULL, player_id TEXT NOT NULL, token TEXT NOT NULL, role TEXT NOT NULL, zone TEXT NOT NULL, x REAL NOT NULL, y REAL NOT NULL, heading REAL NOT NULL, action TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY(room,player_id), UNIQUE(room,role))'),
db.prepare('CREATE TABLE IF NOT EXISTS diva_done (room TEXT NOT NULL, task TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(room,task))'),
db.prepare('CREATE TABLE IF NOT EXISTS diva_voice (room TEXT NOT NULL, player_id TEXT NOT NULL, session_id TEXT NOT NULL, secret TEXT NOT NULL, muted INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL, PRIMARY KEY(room,player_id))'),
db.prepare('CREATE TABLE IF NOT EXISTS diva_signals (id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL, sender TEXT NOT NULL, sender_session TEXT NOT NULL, receiver TEXT NOT NULL, receiver_session TEXT NOT NULL, mid TEXT NOT NULL, kind TEXT NOT NULL, payload TEXT NOT NULL, created INTEGER NOT NULL, UNIQUE(room,sender,mid))'),
db.prepare('CREATE TABLE IF NOT EXISTS diva_voice_relay (room TEXT NOT NULL, player_id TEXT NOT NULL, session_id TEXT NOT NULL, public_key TEXT NOT NULL, payload TEXT NOT NULL DEFAULT \'{}\', created INTEGER NOT NULL, PRIMARY KEY(room,player_id))'),
db.prepare('CREATE TABLE IF NOT EXISTS diva_test_state (room TEXT PRIMARY KEY, simulated INTEGER NOT NULL DEFAULT 0, zone TEXT NOT NULL DEFAULT \'dive\', generation INTEGER NOT NULL DEFAULT 0)'),
db.prepare('CREATE TABLE IF NOT EXISTS diva_finale (room TEXT PRIMARY KEY, start_at INTEGER NOT NULL, position_ms INTEGER NOT NULL DEFAULT 0, playing INTEGER NOT NULL DEFAULT 1, updated_at INTEGER NOT NULL)'),
db.prepare('CREATE INDEX IF NOT EXISTS diva_signal_read ON diva_signals(room,receiver,receiver_session,id)'),
db.prepare('CREATE INDEX IF NOT EXISTS diva_players_seen ON diva_players(room,seen)'),
db.prepare('CREATE INDEX IF NOT EXISTS diva_voice_seen ON diva_voice(room,seen)')
]);initialized=true}
async function roomApi(db,b,now){
const st=(q,...v)=>db.prepare(q).bind(...v),room=b.room,player=b.player,token=b.token;
const existing=await st('SELECT token, role FROM diva_players WHERE room=? AND player_id=?',room,player).first();
if(existing&&existing.token!==token)return fail('Sessione non valida.',403);
const test=isTestRoom(room);
if(b.testAction!==undefined&&(!test||!existing||existing.role!==b.role||b.join||!TEST_ACTIONS.includes(b.testAction)))return fail('Comando di test non autorizzato.',403);
if(b.testAction==='stage'&&!Object.hasOwn(TEST_STAGES,b.testZone))return fail('Stanza non valida.');
if(b.testAction==='film'&&!FINAL_VIDEO.durationMs)return fail('Video definitivo non ancora inserito.',409);
if(b.leave){if(existing)await db.batch([st('DELETE FROM diva_players WHERE room=? AND player_id=? AND token=?',room,player,token),st('DELETE FROM diva_voice WHERE room=? AND player_id=?',room,player),st('DELETE FROM diva_voice_relay WHERE room=? AND player_id=?',room,player)]);return json({ok:true})}
if(!Object.hasOwn(ANSWERS,b.role)||!ZONES.includes(b.zone)||!Number.isFinite(b.x)||!Number.isFinite(b.y)||b.x<0||b.x>20||b.y<0||b.y>17.1||!Number.isFinite(b.heading))return fail('Dati del personaggio non validi.');
if(!existing&&!b.join)return fail('Sessione scaduta. Rientra nella stanza.',403);
if(existing&&existing.role!==b.role&&!b.join)return fail('Personaggio non autorizzato.',403);
let action=(['sit','ready',...GESTURES].includes(b.action)||decodeSocial(b.action))?b.action:'';
if(action==='ready'&&b.zone!=='carla')action='';
try{await db.batch([st('DELETE FROM diva_players WHERE room=? AND seen<?',room,now-45000),st('INSERT INTO diva_players(room,player_id,token,role,zone,x,y,heading,action,seen) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(room,player_id) DO UPDATE SET role=excluded.role,zone=excluded.zone,x=excluded.x,y=excluded.y,heading=excluded.heading,action=excluded.action,seen=excluded.seen WHERE token=excluded.token AND (role<>excluded.role OR zone<>excluded.zone OR abs(x-excluded.x)>.005 OR abs(y-excluded.y)>.005 OR abs(heading-excluded.heading)>.005 OR action<>excluded.action OR seen<excluded.seen-4000)',room,player,token,b.role,b.zone,b.x,b.y,b.heading,action,now)])}catch(e){if(String(e).includes('UNIQUE'))return fail('Questo personaggio è già occupato. Scegline un altro.',409);throw e}
let result='';
let testState=null;
if(test){
 await st("INSERT OR IGNORE INTO diva_test_state(room) VALUES(?)",room).run();
 if(b.testAction){
  const cmd=b.testAction,batch=[],add=(task,time=now)=>batch.push(st('INSERT OR IGNORE INTO diva_done(room,task,created) VALUES(?,?,?)',room,task,time));
  const allObjects=()=>FINAL_ROLES.forEach(r=>add('obj:'+r));
  const allDeliveries=()=>{allObjects();FINAL_ROLES.forEach(r=>add('delivery:'+r));};
  if(cmd==='collect-self')add('obj:'+b.role);
  else if(cmd==='collect-all')allObjects();
  else if(cmd==='deliver-all')allDeliveries();
  else if(cmd==='pay'||cmd==='gossip'||cmd==='finale'||cmd==='film'){
   allDeliveries();
   const paidAt=(cmd==='finale'||cmd==='film')?now-GOSSIP_END_MS-500:now;
   // Replaying the dialogue or finale resets only that test-room phase.
   if(cmd==='pay'){
    add('salary:button',paidAt-SALARY_SCENE_MS);add('salary:second',paidAt);
   }else{
    batch.push(st("DELETE FROM diva_done WHERE room=? AND task IN ('salary:button','salary:second')",room));
    add('salary:button',paidAt-SALARY_SCENE_MS);add('salary:second',paidAt);
    batch.push(st('DELETE FROM diva_finale WHERE room=?',room));
    if(cmd==='finale'||cmd==='film'){const start=now+1800-(cmd==='film'?RELAX_INTRO_MS:0);batch.push(st('INSERT INTO diva_finale(room,start_at,position_ms,playing,updated_at) VALUES(?,?,0,1,?)',room,start,start+RELAX_INTRO_MS));}
   }
  }else if(cmd==='simulate-on'||cmd==='simulate-off'){
   batch.push(st('UPDATE diva_test_state SET simulated=?,zone=? WHERE room=?',Number(cmd==='simulate-on'),b.zone,room));
  }else if(cmd==='stage'){
   batch.push(st('UPDATE diva_test_state SET zone=? WHERE room=?',b.testZone,room));
  }else if(cmd==='reset'){
   batch.push(st('DELETE FROM diva_done WHERE room=?',room),st('DELETE FROM diva_finale WHERE room=?',room),st("UPDATE diva_test_state SET generation=generation+1,zone='dive' WHERE room=?",room));
  }
  if(batch.length)await db.batch(batch);result='test:'+cmd;
 }
 testState=await st('SELECT simulated,zone,generation FROM diva_test_state WHERE room=?',room).first();
}
// The board is a room-wide milestone. All joined players get the same marker
// from the existing diva_done polling, including late joiners and room resets.
if(b.readCarlaNotice===true){
 if(!existing||b.join||!nearCarlaNotice(b.zone,b.x,b.y))return fail('Avvicinati al messaggio di Carla.',403);
 await st('INSERT OR IGNORE INTO diva_done(room,task,created) VALUES(?,?,?)',room,BOARD_READ_TASK,now).run();
 result='notice:read';
}
// The room controls ownership and proximity; no client-supplied answer or
// object owner can bypass the shared delivery state.
if(b.collect){
 const o=OBJECT_BY_ROLE[b.role];if(!o||o.id!==b.collect)return fail('Avvicinati al tuo oggetto.',403);
 if(o.roaming){const notice=await st('SELECT created FROM diva_done WHERE room=? AND task=?',room,BOARD_READ_TASK).first();if(!rabbitCatchable(room,b.zone,b.x,b.y,now,undefined,undefined,notice?.created??0))return fail('Il coniglietto si è spostato. Riprova!',403);}
 else if(o.zone!==b.zone||Math.hypot(b.x-o.ax,b.y-o.az)>1.7)return fail('Avvicinati al tuo oggetto.',403);
 await st('INSERT OR IGNORE INTO diva_done VALUES(?,?,?)',room,'obj:'+b.role,now).run();result='collected';
}
const atCarla=b.zone==='carla'&&Math.hypot(b.x-CARLA_POSITION.x,b.y-CARLA_POSITION.z)<1.9;
if(b.deliver){
 if(!atCarla)return fail('Avvicinati alla scrivania di Carla.',403);
 const out=await st("INSERT OR IGNORE INTO diva_done(room,task,created) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM diva_done WHERE room=? AND task=?)",room,'delivery:'+b.role,now,room,'obj:'+b.role).run();
 result=out.meta.changes?'delivered':'waiting';
}
if(b.press){
 if(!(b.zone==='carla'&&Math.hypot(b.x-SALARY_BUTTON_POSITION.x,b.y-SALARY_BUTTON_POSITION.z)<1.9))return fail('Avvicinati al pulsantone.',403);
 const simulatedReady=testState?.simulated&&testState.zone==='carla';
 const out=await st("INSERT OR IGNORE INTO diva_done(room,task,created) SELECT ?, 'salary:button', ? WHERE (SELECT COUNT(*) FROM diva_done WHERE room=? AND task LIKE 'delivery:%')=7 AND (SELECT COUNT(*) FROM diva_players WHERE room=? AND zone='carla' AND seen>?) + CASE WHEN ? THEN 7-(SELECT COUNT(*) FROM diva_players WHERE room=? AND seen>?) ELSE 0 END=7",room,now,room,room,now-12000,Number(!!simulatedReady),room,now-12000).run();
 result=out.meta.changes?'pressed':'waiting';
}
// Carla presses the little button herself at the end of the scene.
// Only write after the shared timer expires. The normal polling cost and
// original mission ownership rules are unchanged.
let [p,d]=await db.batch([st('SELECT player_id,role,zone,x,y,heading,action FROM diva_players WHERE room=? AND seen>?',room,now-45000),st('SELECT task,created FROM diva_done WHERE room=?',room)]);
const virtual=simulatedPlayers(p.results,FINAL_ROLES,testState);
const big=d.results.find(q=>q.task==='salary:button');
if(big&&big.created<=now-SALARY_SCENE_MS&&!d.results.some(q=>q.task==='salary:second')){
 const created=big.created+SALARY_SCENE_MS;
 await st("INSERT OR IGNORE INTO diva_done(room,task,created) VALUES(?,'salary:second',?)",room,created).run();
 d.results.push({task:'salary:second',created});
}
if(b.second&&d.results.some(q=>q.task==='salary:second'))result='second';
const paid=d.results.find(q=>q.task==='salary:second');
let finale=null;
if(paid){
 const everybody=[...p.results,...virtual].filter(o=>o.zone==='room4').length===7;
 const readFinale=()=>st('SELECT start_at,position_ms,playing,updated_at FROM diva_finale WHERE room=? AND start_at>=?',room,paid.created).first();
 let row=await readFinale();
 if(!row&&finaleEligible(paid.created,now,everybody)){
  const start=now+1800;
  await st('INSERT INTO diva_finale(room,start_at,position_ms,playing,updated_at) VALUES(?,?,0,1,?) ON CONFLICT(room) DO UPDATE SET start_at=excluded.start_at,position_ms=0,playing=1,updated_at=excluded.updated_at WHERE diva_finale.start_at<?',room,start,start+RELAX_INTRO_MS,paid.created).run();
  row=await readFinale();
 }
 if(b.finaleControl){
  if(!FINAL_HOSTS.includes(b.role))return fail('Controlli riservati ad Alice e Sofia.',403);
  if(!row||now<row.start_at+RELAX_INTRO_MS||!FINAL_VIDEO.durationMs)return fail('Video non disponibile.',409);
  if(!['pause','play'].includes(b.finaleControl))return fail('Comando non valido.');
  const play=Number(b.finaleControl==='play'),duration=FINAL_VIDEO.durationMs;
  // Atomic pause/play on the authoritative clock. No client chooses a timestamp.
  await st('UPDATE diva_finale SET position_ms=min(?,position_ms+CASE WHEN playing=1 THEN max(0,?-updated_at) ELSE 0 END),playing=?,updated_at=? WHERE room=? AND playing<>? AND position_ms+CASE WHEN playing=1 THEN max(0,?-updated_at) ELSE 0 END<?',duration,now,play,now,room,play,now,duration).run();
  row=await st('SELECT start_at,position_ms,playing,updated_at FROM diva_finale WHERE room=? AND start_at>=?',room,paid.created).first();result=b.finaleControl;
 }
 finale=finaleSnapshot(row,now);
}
return json({players:[...p.results,...virtual],done:d.results,result,serverNow:now,salaryAt:paid?.created??null,finale,...(test?{test:testState}:{})})

}
// Low-latency relay-only poll: one database round trip, with every update
// and read scoped to the currently authenticated player and voice session.
async function voiceStream(db,b,now){
 const {room,player,token,session,secret}=b,st=(q,...v)=>db.prepare(q).bind(...v);
 const auth="EXISTS(SELECT 1 FROM diva_voice v JOIN diva_players p ON p.room=v.room AND p.player_id=v.player_id WHERE v.room=? AND v.player_id=? AND p.token=? AND v.session_id=? AND v.secret=? AND p.seen>?)",av=[room,player,token,session,secret,now-45000];
 const queries=[st('SELECT '+auth+' AS allowed',...av),
 st('UPDATE diva_voice SET seen=?,muted=? WHERE room=? AND player_id=? AND session_id=? AND (seen<? OR muted<>?) AND '+auth,now,Number(!!b.muted),room,player,session,now-4000,Number(!!b.muted),...av)];
 if(b.relay&&typeof b.relay==='object'&&!Array.isArray(b.relay)&&!b.muted){
  const packet={};for(const [id,q] of Object.entries(b.relay).slice(0,7)){
   if(id===player||!validToken(id)||!q||!validToken(q.session)||typeof q.iv!=='string'||!/^[A-Za-z0-9+/]{16}$/.test(q.iv)||typeof q.data!=='string'||q.data.length>19000||!/^[A-Za-z0-9+/]+={0,2}$/.test(q.data))continue;
   packet[id]={session:q.session,iv:q.iv,data:q.data};
  }
  if(Object.keys(packet).length)queries.push(st('UPDATE diva_voice_relay SET payload=?,created=? WHERE room=? AND player_id=? AND session_id=? AND '+auth,JSON.stringify(packet),now,room,player,session,...av));
 }
 queries.push(st('SELECT v.player_id,v.session_id,v.muted,p.role,r.public_key,r.payload,r.created FROM diva_voice v JOIN diva_players p ON p.room=v.room AND p.player_id=v.player_id LEFT JOIN diva_voice_relay r ON r.room=v.room AND r.player_id=v.player_id AND r.session_id=v.session_id WHERE v.room=? AND v.seen>? AND p.seen>? AND '+auth,room,now-20000,now-45000,...av));
 const res=await db.batch(queries);if(!res[0].results[0]?.allowed)return fail('Sessione vocale scaduta.',403);
 const all=res[res.length-1].results,members=all.map(({payload,created,...m})=>m),relay=[];
 for(const m of all){if(m.player_id===player||m.muted||!m.payload||m.created<now-1450)continue;try{const q=JSON.parse(m.payload)[player];if(q?.session===session)relay.push({sender:m.player_id,session:m.session_id,iv:q.iv,data:q.data})}catch{}}
 return json({members,relay,signals:[]});
}
async function voiceApi(db,b,now){const st=(q,...v)=>db.prepare(q).bind(...v),{room,player,token,session,secret}=b;if(!validToken(session)||!validToken(secret))return fail('Sessione vocale non valida.');if(b.action==='stream')return voiceStream(db,b,now);let member=await st('SELECT player_id FROM diva_players WHERE room=? AND player_id=? AND token=? AND seen>?',room,player,token,now-45000).first();if(!member)return fail('Entra nella stanza per usare la voce.',403);
const current=await st('SELECT session_id,secret FROM diva_voice WHERE room=? AND player_id=?',room,player).first();if(b.action==='join'){await st('INSERT INTO diva_voice(room,player_id,session_id,secret,muted,seen) VALUES(?,?,?,?,?,?) ON CONFLICT(room,player_id) DO UPDATE SET session_id=excluded.session_id,secret=excluded.secret,muted=excluded.muted,seen=excluded.seen',room,player,session,secret,Number(!!b.muted),now).run();if(typeof b.publicKey==='string'&&/^[A-Za-z0-9+/]{87}=$/.test(b.publicKey))await st('INSERT INTO diva_voice_relay(room,player_id,session_id,public_key,payload,created) VALUES(?,?,?,?,?,?) ON CONFLICT(room,player_id) DO UPDATE SET session_id=excluded.session_id,public_key=excluded.public_key,payload=excluded.payload,created=excluded.created',room,player,session,b.publicKey,'{}',now).run();else await st('DELETE FROM diva_voice_relay WHERE room=? AND player_id=?',room,player).run()}else{if(!current||current.session_id!==session||current.secret!==secret)return fail('Sessione vocale scaduta.',403);if(b.action==='leave'){await db.batch([st('DELETE FROM diva_voice WHERE room=? AND player_id=? AND session_id=? AND secret=?',room,player,session,secret),st('DELETE FROM diva_voice_relay WHERE room=? AND player_id=? AND session_id=?',room,player,session)]);return json({ok:true})}if(b.action!=='poll')return fail('Azione non valida.');await st('UPDATE diva_voice SET seen=?,muted=? WHERE room=? AND player_id=? AND session_id=? AND secret=? AND (seen<? OR muted<>?)',now,Number(!!b.muted),room,player,session,secret,now-4000,Number(!!b.muted)).run()}
let audience=await st('SELECT v.player_id,v.session_id,v.muted,p.role,r.public_key,r.payload,r.created FROM diva_voice v JOIN diva_players p ON p.room=v.room AND p.player_id=v.player_id LEFT JOIN diva_voice_relay r ON r.room=v.room AND r.player_id=v.player_id AND r.session_id=v.session_id WHERE v.room=? AND v.seen>? AND p.seen>?',room,now-20000,now-45000).all();let all=audience.results;let members=all.map(({payload,created,...m})=>m);let batch=[];
// One encrypted rolling audio packet per sender; only the intended recipient receives its ciphertext.
if(b.relay&&typeof b.relay==='object'&&!Array.isArray(b.relay)&&!b.muted){const packet={};for(const m of members){if(m.player_id===player||!m.public_key)continue;const q=b.relay[m.player_id];if(!q||q.session!==m.session_id||typeof q.iv!=='string'||!/^[A-Za-z0-9+/]{16}$/.test(q.iv)||typeof q.data!=='string'||q.data.length>19000||!/^[A-Za-z0-9+/]+={0,2}$/.test(q.data))continue;packet[m.player_id]={session:q.session,iv:q.iv,data:q.data}}if(Object.keys(packet).length)batch.push(st('UPDATE diva_voice_relay SET payload=?,created=? WHERE room=? AND player_id=? AND session_id=?',JSON.stringify(packet),now,room,player,session))}
const relay=[];for(const m of all){if(m.player_id===player||m.muted||!m.payload||m.created<now-6500)continue;try{const q=JSON.parse(m.payload)[player];if(q?.session===session)relay.push({sender:m.player_id,session:m.session_id,iv:q.iv,data:q.data})}catch{}}
for(let m of (Array.isArray(b.messages)?b.messages.slice(0,40):[])){if(!validToken(m.mid)||!['offer','answer','ice'].includes(m.kind)||!members.some(v=>v.player_id===m.to&&v.session_id===m.toSession&&v.player_id!==player))continue;let payload=JSON.stringify(m.payload);if(!payload||payload.length>24000)continue;batch.push(st('INSERT OR IGNORE INTO diva_signals(room,sender,sender_session,receiver,receiver_session,mid,kind,payload,created) VALUES(?,?,?,?,?,?,?,?,?)',room,player,session,m.to,m.toSession,m.mid,m.kind,payload,now))}if(batch.length)await db.batch(batch);
let after=Number.isSafeInteger(b.after)&&b.after>=0?b.after:0;let rows=await st('SELECT id,sender,sender_session,kind,payload FROM diva_signals WHERE room=? AND receiver=? AND receiver_session=? AND id>? AND created>? ORDER BY id LIMIT 100',room,player,session,after,now-120000).all();if(Math.random()<.02)await db.batch([st('DELETE FROM diva_signals WHERE room=? AND created<?',room,now-120000),st('DELETE FROM diva_voice WHERE room=? AND seen<?',room,now-120000),st('DELETE FROM diva_voice_relay WHERE room=? AND NOT EXISTS (SELECT 1 FROM diva_voice v WHERE v.room=diva_voice_relay.room AND v.player_id=diva_voice_relay.player_id AND v.session_id=diva_voice_relay.session_id)',room),st('UPDATE diva_voice_relay SET payload=\'{}\' WHERE room=? AND created<? AND payload<>\'{}\'',room,now-10000),st('DELETE FROM diva_done WHERE created<?',now-7*86400000)]);
return json({members,relay,signals:rows.results.map(m=>({...m,payload:JSON.parse(m.payload)}))})
}
export async function onRequest({request,env,params}){if(request.method!=='POST')return fail('Metodo non consentito.',405);if(request.headers.get('origin')&&request.headers.get('origin')!==new URL(request.url).origin)return fail('Origine non consentita.',403);if(!env.DIVA_DB)return fail('Multiplayer in attesa di collegare il database del gioco.',503);let b;try{let raw=await request.text();if(raw.length>150000)return fail('Richiesta troppo grande.',413);b=JSON.parse(raw)}catch{return fail('Richiesta non valida.')}if(!b||!validToken(b.player)||!validToken(b.token)||!validRoom(b.room))return fail('Codice stanza o sessione non validi.');try{let db=env.DIVA_DB;await setup(db);let path=new URL(request.url).pathname;return path.endsWith('/room')?await roomApi(db,b,Date.now()):path.endsWith('/voice')?await voiceApi(db,b,Date.now()):fail('Non trovato.',404)}catch(e){console.error('DIVA API:',e.message);return fail('Servizio temporaneamente non disponibile.',503)}}


