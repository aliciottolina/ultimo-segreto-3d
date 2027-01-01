import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {onRequest} from './functions/api/[[path]].js';
import {BOARD_LOCATION,boardReadInRoom,DESK_CLUES,nearCarlaNotice} from './mission-notes.js';
// Small in-memory D1 adapter: execute the real room endpoint and SQL.
const sqlite=new DatabaseSync(':memory:');
const db={prepare(sql){const stmt=()=>sqlite.prepare(sql);return {bind(...args){const result=()=>{if(/^\s*SELECT/i.test(sql))return {results:stmt().all(...args)};return {meta:{changes:Number(stmt().run(...args).changes)}};};return {first:()=>stmt().get(...args),all:()=>({results:stmt().all(...args)}),run:result,_result:result};},_result:()=>({meta:{changes:Number(stmt().run().changes)}})};},async batch(stmts){return stmts.map(stmt=>stmt._result());}};
const player=(role,room='PROVA')=>({room,player:'player-'+role.padEnd(30,'-'),token:'token-'+role.padEnd(30,'-'),role,zone:'dive',x:10,y:13,heading:0,action:''});
async function call(p,extra={}){const request=new Request('https://game.example/api/room',{method:'POST',body:JSON.stringify({...p,...extra})});const res=await onRequest({request,env:{DIVA_DB:db}});return {status:res.status,data:await res.json()};}
const alice=player('alice'),sofia=player('sofia'),eli=player('elisabetta'),other=player('michela','OTHER1');
assert(!boardReadInRoom((await call(alice,{join:true})).data.done));
assert(!boardReadInRoom((await call(sofia,{join:true})).data.done));
assert.equal((await call(alice,{readCarlaNotice:true})).status,403);
assert(!nearCarlaNotice('hall',BOARD_LOCATION.ax,BOARD_LOCATION.az));
const read=await call(alice,{x:BOARD_LOCATION.ax,y:BOARD_LOCATION.az,readCarlaNotice:true});
assert.equal(read.status,200);assert(boardReadInRoom(read.data.done));
assert(boardReadInRoom((await call(sofia)).data.done));
assert(boardReadInRoom((await call(eli,{join:true})).data.done));
assert(!boardReadInRoom((await call(other,{join:true})).data.done));
assert(!boardReadInRoom((await call(alice,{testAction:'reset'})).data.done));
assert(!boardReadInRoom((await call(sofia)).data.done));
assert.equal(DESK_CLUES.alice,'Il confine tra i buoni propositi e altri cinque minuti.');
assert.equal(DESK_CLUES.sofia,'Non ha mai fatto un contratto, ma continua a crescere.');
assert.equal(DESK_CLUES.michela,'La soluzione non resterà ad aspettarti.');
assert.equal(DESK_CLUES.elisabetta,'Il falegname avrebbe qualcosa da ridire.');
console.log('Shared post-its: hidden initially, unlocked for all, late joiners included, rooms isolated, reset hides them.');
