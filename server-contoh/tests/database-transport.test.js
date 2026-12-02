import {test} from 'node:test';
import assert from 'node:assert/strict';
import {databaseTransport,validateWebSocketDatabase,databasePoolOptions,verifyWebSocketTransaction} from '../config/database-transport.js';
import {diagnoseDatabaseNetwork} from '../config/database-startup.js';
const url=new URL('postgresql://bnr_app:fake-secret@ep-example.neon.tech:5432/bnr_academy?sslmode=verify-full');
test('local and Render retain TCP; generic cloud defaults to secure WebSocket',()=>{
 assert.deepEqual(databaseTransport({}),{cloud:false,transport:'tcp'});
 assert.deepEqual(databaseTransport({RENDER:'true'}),{cloud:true,transport:'tcp'});
 assert.deepEqual(databaseTransport({DEPLOYMENT_MODE:'cloud'}),{cloud:true,transport:'websocket'});
 assert.equal(databaseTransport({DEPLOYMENT_MODE:'cloud',DATABASE_TRANSPORT:'tcp'}).transport,'tcp');
 assert.throws(()=>databaseTransport({DATABASE_TRANSPORT:'http'}));
});
test('WebSocket restricts destination, database, role and SSL',()=>{
 assert.doesNotThrow(()=>validateWebSocketDatabase(url));
 for(const change of [
   u=>u.hostname='example.org',u=>u.username='neondb_owner',
   u=>u.password='',u=>u.pathname='/other',u=>u.port='443',
   u=>u.searchParams.set('sslmode','disable')
 ]) {const u=new URL(url);change(u);assert.throws(()=>validateWebSocketDatabase(u));}
});
test('pool retains bounded connection timeouts and existing type parsers',()=>{
 const types={getTypeParser(){}};
 assert.deepEqual(databasePoolOptions('fake',true,types),{connectionString:'fake',max:5,connectionTimeoutMillis:20000,idleTimeoutMillis:30000,types});
 assert.equal(databasePoolOptions('fake',false,types).max,10);
 assert.equal(databasePoolOptions('fake',false,types).connectionTimeoutMillis,5000);
});
test('read-only probe checks parameters, bytea, rollback and release',async()=>{
 const calls=[];
 const client={async query(sql,params){calls.push(sql);if(params){assert.equal(params[0],42);return {rows:[{probe:42,payload:params[1]}]};}},release(discard){calls.push(discard);}};
 await verifyWebSocketTransaction({connect:async()=>client});
 assert.deepEqual(calls,['BEGIN READ ONLY','SELECT $1::integer AS probe, $2::bytea AS payload','ROLLBACK',false]);
});
test('failed probe discards client without committing any writes',async()=>{
 let discarded=false;
 await assert.rejects(verifyWebSocketTransaction({connect:async()=>({query:async(sql)=>{if(sql!=='BEGIN READ ONLY')throw new Error('test failure');},release(d){discarded=d;}})}),/test failure/);
 assert.equal(discarded,true);
});
test('WebSocket diagnostics use outbound 443, never print credentials',async()=>{
 const logs=[];
 const result=await diagnoseDatabaseNetwork(url,{transport:'websocket',resolve:async()=>[{address:'192.0.2.1',family:4}],probe:async(host,port)=>{assert.equal(host,url.hostname);assert.equal(port,443);return {ok:true};},log:s=>logs.push(s)});
 assert.equal(result.port,443);assert.equal(result.transport,'websocket');assert.equal(result.tcp.ok,true);assert.ok(!logs.join('').includes('fake-secret'));
});
