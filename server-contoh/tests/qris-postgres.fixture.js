// Invoked only by the existing guarded PostgreSQL CI fixture.
// No external network, credentials, real players or real payments.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createQrisService} from '../services/qris.service.js';

export async function checkQrisPostgres({db,player,outsider,playerId,call,day,transfer}){
 const guard=(await db.query('SELECT current_database() AS name')).rows[0];
 assert.equal(process.env.GITHUB_ACTIONS,'true');
 assert.equal(guard.name,'bnr_academy_ci');
 // Execute the same migration as staging, changing only the database-name guard.
 const sql=await readFile(new URL('../migrations/012-qris-sandbox.sql',import.meta.url),'utf8');
 assert.ok(sql.includes("current_database()<>'bnr_academy'"));
 await db.query(sql.replace("current_database()<>'bnr_academy'","current_database()<>'bnr_academy_ci'"));
 const secret='fixture-secret';
 const responses=new Map();let charges=0,uncertain=false,statusUnavailable=false;
 const client={
  async charge(order_id,amount){
   charges++;
   if(uncertain)throw Object.assign(Error('Mock network timeout'),{status:502});
   const transaction_id=randomUUID();
   const r={order_id,transaction_id,gross_amount:amount+'.00',currency:'IDR',payment_type:'qris',status_code:'201',transaction_status:'pending',fraud_status:'accept',actions:[{name:'generate-qr-code',method:'GET',url:'https://api.sandbox.midtrans.com/v2/qris/'+transaction_id+'/qr-code'}]};
   responses.set(order_id,r);return r;
  },
  async status(order){if(statusUnavailable)throw Object.assign(Error('Mock status outage'),{status:502});assert.ok(responses.has(order),'Unexpected status request');return {...responses.get(order)};}
 };
 const s=createQrisService(db,client,{signatureSecret:secret});
 async function invoice(){
  return (await db.query("INSERT INTO invoices(invoice_number,player_id,invoice_type,total_amount,status) VALUES($1,$2,'lainnya',15000,'diterbitkan') RETURNING id",['CI-QR-'+randomUUID().replaceAll('-',''),playerId])).rows[0].id;
 }
 const state=async i=>(await db.query("SELECT status FROM invoices WHERE id=$1",[i])).rows[0].status;
 const paymentCount=async (i,status)=>(await db.query("SELECT count(*)::int AS n FROM payments WHERE invoice_id=$1 AND status=$2",[i,status])).rows[0].n;
 function signed(order,changes={}){
  const r={...responses.get(order),...changes};
  return {...r,signature_key:createHash('sha512').update(r.order_id+r.status_code+r.gross_amount+secret).digest('hex')};
 }
 const iid=await invoice();
 assert.equal(await s.status(player,iid),null);
 await assert.rejects(s.create(outsider,iid),{status:404});
 assert.equal(charges,0);
 const pair=await Promise.all([s.create(player,iid),s.create(player,iid)]);
 assert.equal(charges,1);assert.equal(pair[0].order_id,pair[1].order_id);
 const q=await s.status(player,iid);
 assert.equal(q.status,'pending');assert.equal(q.amount,'15000');assert.ok(q.qr_code_url);
 assert.equal(await paymentCount(iid,'menunggu'),1);
 await call('player','POST','/me/finance/invoices/'+iid+'/transfer',409,transfer);
 await call('owner','POST','/owner/finance/invoices/'+iid+'/cash',409,{paid_on:day});
 await call('owner','POST','/owner/finance/invoices/'+iid+'/cancel',409);
 await call('owner','PATCH','/owner/finance/payments/'+q.payment_id,409,{status:'terverifikasi',paid_on:day});
 await assert.rejects(s.webhook({...signed(q.order_id),signature_key:'0'.repeat(128)}),{status:401});
 // A correctly signed notification claiming success cannot replace GET Status.
 await s.webhook(signed(q.order_id,{status_code:'200',transaction_status:'settlement'}));
 assert.equal(await state(iid),'diterbitkan');
 const pending=responses.get(q.order_id);
 responses.set(q.order_id,{...pending,status_code:'200',transaction_status:'settlement',settlement_time:day+' 12:00:00',gross_amount:'1.00'});
 await assert.rejects(s.webhook(signed(q.order_id)),{status:502});
 assert.equal(await state(iid),'diterbitkan');
 responses.set(q.order_id,{...pending,status_code:'200',transaction_status:'settlement',settlement_time:day+' 12:00:00'});
 await Promise.all([s.webhook(signed(q.order_id)),s.webhook(signed(q.order_id))]);
 assert.equal(await state(iid),'lunas');assert.equal(await paymentCount(iid,'terverifikasi'),1);
 assert.equal((await s.status(player,iid)).status,'settlement');
 assert.equal((await db.query("SELECT count(*)::int AS n FROM audit_logs WHERE entity_id=$1 AND action='qris.sandbox.settlement'",[q.payment_id])).rows[0].n,1);
 assert.equal((await s.create(player,iid)).order_id,q.order_id);assert.equal(charges,1);
 // Late pending notification cannot downgrade a final payment.
 responses.set(q.order_id,pending);await s.webhook(signed(q.order_id));assert.equal(await state(iid),'lunas');
 const iid2=await invoice();const e=await s.create(player,iid2);
 statusUnavailable=true;
 await assert.rejects(s.status(player,iid2),{status:503});
 assert.equal(await state(iid2),'diterbitkan');assert.equal(await paymentCount(iid2,'menunggu'),1);
 const countBefore=charges;assert.equal((await s.create(player,iid2)).order_id,e.order_id);assert.equal(charges,countBefore);
 statusUnavailable=false;
 responses.set(e.order_id,{...responses.get(e.order_id),status_code:'202',transaction_status:'expire'});
 assert.equal((await s.status(player,iid2)).status,'expire');assert.equal(await paymentCount(iid2,'ditolak'),1);
 assert.equal(await state(iid2),'diterbitkan');
 const replacement=await s.create(player,iid2);assert.notEqual(replacement.order_id,e.order_id);
 assert.equal(await paymentCount(iid2,'menunggu'),1);
 // Ambiguous charge reserves the order and cannot trigger a second charge.
 const iid3=await invoice();uncertain=true;
 await assert.rejects(s.create(player,iid3),{status:502});
 const before=charges;const reserved=await s.create(player,iid3);
 assert.equal(reserved.status,'creating');assert.equal(reserved.qr_code_url,null);assert.equal(charges,before);
 assert.equal(await paymentCount(iid3,'menunggu'),1);
 console.log('QRIS PostgreSQL integration: PASS');
}
