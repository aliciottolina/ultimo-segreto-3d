import * as T from 'three';
import {makeMissionModel,animateWhiteRabbit} from './mission-models.js';
import {OBJECT_BY_ROLE} from './mission-objects.js';
import {RABBIT_CYCLE,RABBIT_VISITS,sampleRabbit,rabbitCatchable} from './rabbit-route.js';
import {officeLayout} from './office-layout.js';
import {R,OFFICE_DOORS,ROOM_SIZES} from './data.js';
import assert from 'node:assert/strict';
const obs=Object.fromEntries(Object.keys(ROOM_SIZES).map(z=>[z,officeLayout(z,R,new Set()).obstacles]));
const zones=new Set();let rests=0,conference=false;
for(let t=0;t<RABBIT_CYCLE;t+=50){const p=sampleRabbit(t,'');zones.add(p.zone);assert(Number.isFinite(p.x+p.z+p.heading+p.hop));assert(p.hop>=0&&p.hop<=.16);if(p.rest)rests++;if(p.zone==='hall'&&p.x>10)conference=true;
 assert(!obs[p.zone].some(o=>Math.abs(p.x-o.x)<o.w/2+.18&&Math.abs(p.z-o.z)<o.d/2+.18),JSON.stringify(p));
 assert(rabbitCatchable('',p.zone,p.x,p.z,t));}
assert.equal(zones.size,6);assert(rests>0&&conference);
for(let i=0;i<RABBIT_VISITS.length;i++){const a=RABBIT_VISITS[i],b=RABBIT_VISITS[(i+1)%RABBIT_VISITS.length];const door=OFFICE_DOORS[a.zone].find(d=>d.to===b.zone),back=OFFICE_DOORS[b.zone].find(d=>d.to===a.zone);assert.deepEqual(a.points.at(-1),[door.x,door.z]);assert.deepEqual(b.points[0],[back.x,back.z]);}
const model=makeMissionModel(T,'rabbit'),box=new T.Box3().setFromObject(model),pile=box.getSize(new T.Vector3()).multiplyScalar(OBJECT_BY_ROLE.michela.pileScale);
assert(pile.x<=.17&&pile.z<=.156);for(let i=0;i<20;i++)animateWhiteRabbit(model,sampleRabbit(i*70,''));
console.log('Route visits all six zones / seven spaces; no layout collisions; cycle',Math.round(RABBIT_CYCLE/1000),'seconds.');

import {DatabaseSync} from 'node:sqlite';
import {onRequest} from './functions/api/[[path]].js';
// Small in-memory D1 adapter: execute the real room endpoint and SQL.
const sqlite=new DatabaseSync(':memory:');
const db={prepare(sql){const stmt=()=>sqlite.prepare(sql);return {bind(...args){const result=()=>{if(/^\s*SELECT/i.test(sql))return {results:stmt().all(...args)};return {meta:{changes:Number(stmt().run(...args).changes)}};};return {first:()=>stmt().get(...args),all:()=>({results:stmt().all(...args)}),run:result,_result:result};},_result:()=>({meta:{changes:Number(stmt().run().changes)}})};},async batch(stmts){return stmts.map(stmt=>stmt._result());}};
const player=(role,room='PROVA')=>({room,player:'player-'+role.padEnd(30,'-'),token:'token-'+role.padEnd(30,'-'),role,zone:'dive',x:10,y:13,heading:0,action:''});
async function call(p,extra={}){const request=new Request('https://game.example/api/room',{method:'POST',body:JSON.stringify({...p,...extra})});const res=await onRequest({request,env:{DIVA_DB:db}});return {status:res.status,data:await res.json()};}

const miki=player('michela'),alice=player('alice');
assert.equal((await call(miki,{join:true})).status,200);assert.equal((await call(alice,{join:true})).status,200);
const id=OBJECT_BY_ROLE.michela.id,p=sampleRabbit(Date.now(),'PROVA'),where={zone:p.zone,x:p.x,y:p.z,collect:id};
assert.equal((await call(alice,where)).status,403);
const farZone=Object.keys(ROOM_SIZES).find(z=>z!==p.zone);
assert.equal((await call(miki,{zone:farZone,x:10,y:8,collect:id})).status,403);
const next=sampleRabbit(Date.now(),'PROVA');
const caught=await call(miki,{zone:next.zone,x:next.x,y:next.z,collect:id});assert.equal(caught.status,200);assert.equal(caught.data.result,'collected');
assert((await call(alice)).data.done.some(q=>q.task==='obj:michela'));
assert(!(await call(miki,{testAction:'reset'})).data.done.some(q=>q.task==='obj:michela'));
console.log('Server authorizes only Michela, validates moving position, synchronizes capture and reset.');
