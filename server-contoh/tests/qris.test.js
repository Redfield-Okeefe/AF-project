import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {midtransConfig} from '../config/midtrans.js';
import {signatureValid,validateGateway,gatewayState,qrImage,createMidtransClient,gatewayExpiry} from '../services/midtrans.service.js';
const order='BNR-SBX-'+'a'.repeat(32);
const tid='5b5110be-99f9-4bec-ac8a-470d61420f27';
const row={order_id:order,amount:'15000',gateway_transaction_id:tid};
const response={order_id:order,transaction_id:tid,payment_type:'qris',currency:'IDR',gross_amount:'15000.00',status_code:'201',transaction_status:'pending',fraud_status:'accept'};
test('disabled by default; production rejected',()=>{
 assert.deepEqual(midtransConfig({}),{enabled:false});
 assert.throws(()=>midtransConfig({QRIS_ENABLED:'true',MIDTRANS_ENVIRONMENT:'production'}));
 assert.throws(()=>midtransConfig({QRIS_ENABLED:'true',MIDTRANS_ENVIRONMENT:'sandbox'}));
 assert.equal(midtransConfig({QRIS_ENABLED:'true',MIDTRANS_ENVIRONMENT:'sandbox',MIDTRANS_SERVER_KEY:'test',MIDTRANS_SIGNATURE_SECRET_KEY:'test2'}).baseUrl,'https://api.sandbox.midtrans.com');
});
test('notification uses separate signature secret and rejects tampering',()=>{
 const secret='mock-signature-secret',b={...response};
 b.signature_key=createHash('sha512').update(order+'201'+'15000.00'+secret).digest('hex');
 assert.equal(signatureValid(b,secret),true);
 assert.equal(signatureValid({...b,gross_amount:'1.00'},secret),false);
 assert.equal(signatureValid(b,'mock-server-key'),false);
 assert.equal(signatureValid({...b,signature_key:'xyz'},secret),false);
});
test('matches order, transaction, type, currency and exact amount',()=>{
 assert.equal(validateGateway(response,row),response);
 for(const x of [{order_id:'other'},{transaction_id:'other'},{payment_type:'gopay'},{currency:'USD'},{gross_amount:'15000.01'},{gross_amount:'1.00'}])assert.throws(()=>validateGateway({...response,...x},row),{status:502});
});
test('only settlement with successful code, fraud accept and timestamp is success',()=>{
 assert.deepEqual(gatewayState(response),{status:'pending'});
 assert.deepEqual(gatewayState({...response,transaction_status:'expire'}),{status:'expire'});
 assert.deepEqual(gatewayState({...response,transaction_status:'refund'}),{status:'review'});
 const success={...response,transaction_status:'settlement',status_code:'200',settlement_time:'2026-12-08 12:01:00'};
 assert.deepEqual(gatewayState(success),{status:'settlement',paidAt:'2026-12-08T05:01:00.000Z'});
 assert.throws(()=>gatewayState({...success,fraud_status:'challenge'}),{status:502});
 assert.throws(()=>gatewayState({...success,status_code:'201'}),{status:502});
});
test('QR URL from charge response is restricted to sandbox and transaction',()=>{
 const url='https://api.sandbox.midtrans.com/v2/qris/'+tid+'/qr-code';
 const r={...response,actions:[{name:'generate-qr-code',method:'GET',url}]};
 assert.equal(qrImage(r),url);
 assert.throws(()=>qrImage({...r,actions:[{name:'generate-qr-code',method:'GET',url:'https://example.org/a'}]}),{status:502});
});
test('mock gateway sends server-side Basic auth and server amount, no retry',async()=>{
 const calls=[];const c=createMidtransClient({baseUrl:'https://api.sandbox.midtrans.com',serverKey:'mock'},async(url,opts)=>{calls.push({url,opts});return {ok:true,json:async()=>response};});
 await c.charge(order,15000);await c.status(order);
 assert.equal(calls.length,2);
 assert.equal(calls[0].opts.headers.Authorization,'Basic '+Buffer.from('mock:').toString('base64'));
 assert.equal(JSON.parse(calls[0].opts.body).transaction_details.gross_amount,15000);
 assert.equal(calls[1].opts.method,'GET');
 let attempts=0;const broken=createMidtransClient({baseUrl:'https://api.sandbox.midtrans.com',serverKey:'mock'},async()=>{attempts++;throw Error('network');});
 await assert.rejects(broken.charge(order,15000),{status:502});assert.equal(attempts,1);
});

test('GET status retries transient failure by transaction ID without retrying charge',async()=>{
 const calls=[],logs=[];
 const c=createMidtransClient({baseUrl:'https://api.sandbox.midtrans.com',serverKey:'secret-not-logged'},async(url,opts)=>{
  calls.push({url,method:opts.method});
  if(calls.length===1)throw Object.assign(Error('private raw message'),{cause:{code:'ETIMEDOUT'}});
  return {ok:true,status:200,json:async()=>({...response,status_code:'202',transaction_status:'expire'})};
 },m=>logs.push(m));
 assert.equal((await c.status(order,tid)).transaction_status,'expire');
 assert.deepEqual(calls.map(x=>x.url),['https://api.sandbox.midtrans.com/v2/'+order+'/status','https://api.sandbox.midtrans.com/v2/'+tid+'/status']);
 assert.ok(logs.some(x=>x.includes('ETIMEDOUT')));assert.ok(!logs.join('').includes('secret-not-logged'));assert.ok(!logs.join('').includes('private raw message'));
});
test('GET authentication failure does not retry; two transient failures stop',async()=>{
 let attempts=0;const c=createMidtransClient({baseUrl:'https://api.sandbox.midtrans.com',serverKey:'mock'},async()=>{attempts++;return {ok:false,status:401,json:async()=>({status_code:'401'})}},()=>{});
 await assert.rejects(c.status(order,tid),{status:502});assert.equal(attempts,1);
 attempts=0;const d=createMidtransClient({baseUrl:'https://api.sandbox.midtrans.com',serverKey:'mock'},async()=>{attempts++;throw Error('network')},()=>{});
 await assert.rejects(d.status(order,tid),{status:502});assert.equal(attempts,2);
});
test('expiry comes from gateway WIB timestamp, never from browser assumptions',()=>{
 assert.equal(gatewayExpiry({expiry_time:'2026-12-11 14:30:00'}),'2026-12-11T07:30:00.000Z');
 for(const expiry_time of [undefined,'bad','2026-02-30 10:00:00','2026-12-11 14:99:00'])assert.equal(gatewayExpiry({expiry_time}),null);
});

test('GET retry accepts HTTP 200 / Midtrans 407 expire only with matching transaction details',async()=>{
 const expired={...response,status_code:'407',transaction_status:'expire'};
 const calls=[];
 const c=createMidtransClient({baseUrl:'https://api.sandbox.midtrans.com',serverKey:'mock'},async(url)=>{
  calls.push(url);
  if(calls.length===1)throw Object.assign(Error('timeout'),{name:'TimeoutError'});
  return {ok:true,status:200,json:async()=>expired};
 },()=>{});
 const r=await c.status(order,tid);
 assert.deepEqual(gatewayState(validateGateway(r,row)),{status:'expire'});
 assert.deepEqual(calls,['https://api.sandbox.midtrans.com/v2/'+order+'/status','https://api.sandbox.midtrans.com/v2/'+tid+'/status']);
 for(const changed of [{order_id:'other'},{transaction_id:'other'},{transaction_id:undefined},{gross_amount:'1.00'},{gross_amount:undefined},{currency:'USD'},{currency:undefined},{payment_type:'gopay'}])
  assert.throws(()=>validateGateway({...r,...changed},row),{status:502});
});
test('407 never confirms a charge, contradictory state or code-only error',async()=>{
 const expired={...response,status_code:'407',transaction_status:'expire'};
 const mock=(body,ok=true,status=200)=>createMidtransClient({baseUrl:'https://api.sandbox.midtrans.com',serverKey:'mock'},async()=>({ok,status,json:async()=>body}),()=>{});
 await assert.rejects(mock(expired).charge(order,15000),{status:502});
 await assert.rejects(mock(expired,false,407).status(order,tid),{status:502});
 for(const body of [{status_code:'407'},{...expired,transaction_status:'pending'},{...expired,transaction_status:'settlement'},{...expired,transaction_status:'cancel'}]){
  await assert.rejects(mock(body).status(order,tid),{status:502});
  assert.throws(()=>gatewayState(body),{status:502});
 }
 const incomplete=await mock({status_code:'407',transaction_status:'expire'}).status(order,tid);
 assert.throws(()=>validateGateway(incomplete,row),{status:502});
});
