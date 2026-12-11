import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sandboxPlayer,qrisPending,qrisPaid,qrisRetryable,safeQrUrl,qrisResponse,createQrisApi,expirySeconds,qrisAutoDelay} from '../src/services/qris.js'
const invoice={id:'test-invoice',total_amount:'15000'},tid='73fbfdb8-fab6-4dc9-b136-213324702f12'
const q={invoice_id:invoice.id,environment:'sandbox',amount:'15000',order_id:'BNR-SBX-'+'a'.repeat(32),transaction_id:tid,status:'pending',payment_status:'menunggu',review_required:false,qr_code_url:'https://api.sandbox.midtrans.com/v2/qris/'+tid+'/qr-code'}
test('QRIS only for sandbox player account',()=>{assert.ok(sandboxPlayer({role:'player',email:'BUDI@BNR.TEST'}));assert.ok(!sandboxPlayer({role:'owner',email:'budi@bnr.test'}));assert.ok(!sandboxPlayer({role:'player',email:'budi@gmail.com'}))})
test('exact amount, invoice, environment and trusted QR URL',()=>{assert.equal(qrisResponse({qris:q},invoice.id,invoice.total_amount).qr_code_url,q.qr_code_url);for(const patch of [{amount:'1'},{invoice_id:'other'},{environment:'production'},{order_id:'untrusted'}])assert.throws(()=>qrisResponse({qris:{...q,...patch}},invoice.id,invoice.total_amount));for(const url of ['https://evil.example/qr','https://api.sandbox.midtrans.com/v2/qris/other/qr-code',q.qr_code_url+'?x=1'])assert.equal(safeQrUrl({...q,qr_code_url:url}),null)})
test('pending and review cannot retry; only server-confirmed terminal rejection permits new QR',()=>{assert.ok(qrisPending(q));assert.ok(!qrisRetryable(q));assert.ok(!qrisRetryable({...q,review_required:true}));assert.ok(qrisRetryable(null));assert.ok(qrisRetryable({...q,status:'expire',payment_status:'ditolak'}));assert.ok(qrisPaid({...q,status:'settlement',payment_status:'terverifikasi'}));assert.ok(!qrisPaid({...q,status:'settlement',payment_status:'menunggu'}))})
test('GET and POST call authenticated backend, no merchant credentials or client amount',async()=>{const calls=[];const api=createQrisApi('https://api.example.test',()=> 'test-token',async(url,options)=>{calls.push({url,options});return {ok:true,json:async()=>({ok:true,qris:q})}});await api.status(invoice);await api.create(invoice);assert.equal(calls[0].options.method,'GET');assert.equal(calls[0].options.body,undefined);assert.equal(calls[1].options.method,'POST');assert.equal(calls[1].options.body,'{}');assert.equal(calls[1].options.headers.Authorization,'Bearer test-token');assert.equal(calls[0].url,'https://api.example.test/api/v1/me/finance/invoices/test-invoice/qris')})
test('HTTP failures propagate without fabricating settlement or triggering a new charge',async()=>{let count=0;const api=createQrisApi('https://api.example.test',()=> 'test-token',async()=>{count++;return {ok:false,status:502,json:async()=>null}});await assert.rejects(api.status(invoice),{status:502});assert.equal(count,1)})

test('countdown uses server expiry without permitting another charge when time reaches zero',()=>{
 const t=Date.parse('2026-12-11T07:15:00Z'),r={...q,expires_at:'2026-12-11T07:30:00Z'};
 assert.equal(expirySeconds(r,t),900);assert.equal(expirySeconds(r,t+900000),0);assert.equal(expirySeconds(q,t),null);assert.equal(expirySeconds({...q,expires_at:'bad'},t),null);
 assert.ok(!qrisRetryable(r));assert.ok(qrisRetryable({...r,status:'expire',payment_status:'ditolak'}));
});

test('automatic status polling stops for settled, rejected, review and no transaction',()=>{
 assert.equal(qrisAutoDelay(q),10000)
 assert.equal(qrisAutoDelay({...q,status:'creating'}),10000)
 assert.equal(qrisAutoDelay(null),null)
 for(const state of [{status:'settlement',payment_status:'terverifikasi'},{status:'expire',payment_status:'ditolak'},{status:'review',review_required:true},{review_required:true}])
  assert.equal(qrisAutoDelay({...q,...state}),null)
});
test('temporary read failures recover automatically, rate limit backs off, permanent errors stop',()=>{
 for(const status of [408,500,502,503,504])assert.equal(qrisAutoDelay(q,{status}),15000)
 assert.equal(qrisAutoDelay(null,{status:502}),15000)
 assert.equal(qrisAutoDelay(q,Error('Backend tidak dapat dijangkau.')),15000)
 assert.equal(qrisAutoDelay(q,{status:429}),60000)
 for(const status of [400,401,403,404])assert.equal(qrisAutoDelay(q,{status}),null)
 assert.equal(qrisAutoDelay(q,{status:503,message:'QRIS Sandbox belum aktif.'}),null)
 assert.equal(qrisAutoDelay(q,Error('Respons QRIS tidak sesuai tagihan.')),null)
 assert.equal(qrisAutoDelay({...q,status:'settlement',payment_status:'terverifikasi'},{status:503}),null)
});
