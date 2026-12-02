import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isTransientDatabaseError,verifyDatabaseStartup,diagnoseDatabaseNetwork} from '../config/database-startup.js';
const err=code=>Object.assign(new Error('example secret must not be logged'),{code});
test('retries temporary timeouts and succeeds without retrying writes',async()=>{
 let count=0,diagnostics=0;const waits=[],logs=[];
 const result=await verifyDatabaseStartup(async()=>{if(++count<3)throw err('ETIMEDOUT');return 'ready';},{wait:async n=>waits.push(n),diagnose:async()=>diagnostics++,log:s=>logs.push(s)});
 assert.equal(result,'ready');assert.equal(count,3);assert.equal(diagnostics,1);assert.deepEqual(waits,[1000,2000]);assert.ok(logs.every(s=>!s.includes('example secret')));
});
test('authentication and schema errors fail immediately',async()=>{
 for(const error of [err('28P01'),err('42501'),new Error('Database/skema belum sesuai')]){
  let count=0;await assert.rejects(verifyDatabaseStartup(async()=>{count++;throw error;},{wait:async()=>assert.fail('must not retry'),log:()=>{}}),e=>e===error);assert.equal(count,1);
 }
});
test('persistent network failures stop after three attempts',async()=>{
 let count=0;await assert.rejects(verifyDatabaseStartup(async()=>{count++;throw err('ETIMEDOUT');},{wait:async()=>{},log:()=>{}}),{code:'ETIMEDOUT'});assert.equal(count,3);
 assert.equal(isTransientDatabaseError(new Error('timeout exceeded when trying to connect')),true);
 assert.equal(isTransientDatabaseError(new AggregateError([err('ETIMEDOUT'),err('ENETUNREACH')])),true);
 assert.equal(isTransientDatabaseError(new AggregateError([err('ETIMEDOUT'),err('28P01')])),false);
});
test('DNS and TCP diagnostic reports connectivity without sensitive fields',async()=>{
 const url=new URL('postgresql://bnr_app:fake-secret@example.invalid/bnr_academy?sslmode=verify-full'),logs=[];
 const result=await diagnoseDatabaseNetwork(url,{resolve:async()=>[{address:'192.0.2.1',family:4}],probe:async(host,port)=>{assert.equal(host,'example.invalid');assert.equal(port,5432);return {ok:false,code:'ETIMEDOUT'};},log:s=>logs.push(s)});
 assert.deepEqual(result,{dns:{ok:true,ipv4:true,ipv6:false},tcp:{ok:false,code:'ETIMEDOUT'},port:5432});
 assert.ok(logs.every(s=>!['fake-secret','example.invalid','192.0.2.1','bnr_app'].some(x=>s.includes(x))));
});
test('DNS failure skips TCP',async()=>{
 const result=await diagnoseDatabaseNetwork(new URL('postgresql://example.invalid/db'),{resolve:async()=>{throw err('ENOTFOUND');},probe:async()=>assert.fail('TCP should be skipped'),log:()=>{}});
 assert.deepEqual(result,{dns:{ok:false,code:'ENOTFOUND'},tcp:{ok:false,skipped:true},port:5432});
});
