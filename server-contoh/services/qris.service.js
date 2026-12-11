import {randomUUID} from 'node:crypto';
import {ApiError} from './auth.service.js';
import {tx,audit} from '../repositories/activation.repository.js';
import {validateGateway,qrImage,gatewayState,orderPattern,signatureValid,gatewayExpiry} from './midtrans.service.js';

const fail=(s,m)=>{throw new ApiError(s,m);};
const one=async(db,q,p=[]) => (await db.query(q,p)).rows[0];
const lock=db=>db.query("SELECT pg_advisory_xact_lock(hashtext('bnr-academy-phase-456'))");
const fields='g.id,g.payment_id,g.order_id,g.gateway_transaction_id,g.gateway_status,g.qr_code_url,g.last_checked_at,g.review_required,g.settlement_at,p.invoice_id,p.amount::text,p.status AS payment_status';
const join=' FROM public.payment_gateway_transactions g JOIN public.payments p ON p.id=g.payment_id ';
const view=r=>r?{payment_id:r.payment_id,invoice_id:r.invoice_id,order_id:r.order_id,transaction_id:r.gateway_transaction_id,environment:'sandbox',status:r.gateway_status,payment_status:r.payment_status,amount:r.amount,qr_code_url:r.gateway_status==='pending'&&!r.review_required?r.qr_code_url:null,review_required:r.review_required,settlement_at:r.settlement_at,expires_at:r.expires_at??null,last_checked_at:r.last_checked_at??null}:null;
export function createQrisService(pool,client,config){
 async function playerInvoice(db,u,iid,write=false){
  if(u.role!=='pemain')fail(403,'Hanya Pemain.');
  const actor=await one(db,"SELECT id,email FROM public.users WHERE id=$1 AND role='pemain' AND status='aktif' AND email_verified_at IS NOT NULL AND session_version=$2"+(write?' FOR SHARE':''),[u.id,u.session_version]);
  if(!actor)fail(401,'Sesi tidak berlaku.');
  // Sandbox only: never credit a real player's invoice in this phase.
  if(!String(actor.email).trim().toLowerCase().endsWith('@bnr.test'))fail(403,'QRIS Sandbox hanya untuk akun @bnr.test.');
  const i=await one(db,"SELECT i.*,p.status AS player_status,EXISTS(SELECT 1 FROM public.registrations r WHERE r.player_id=p.id AND r.status='diterima') AS accepted FROM public.invoices i JOIN public.players p ON p.id=i.player_id WHERE i.id=$1 AND p.user_id=$2"+(write?' FOR UPDATE OF i,p':''),[iid,u.id]);
  if(!i)fail(404,'Tagihan tidak tersedia.');
  if(i.player_status!=='aktif'||!i.accepted)fail(403,'Pemain belum aktif.');
  return i;
 }
 async function latest(db,iid){
  return one(db,'SELECT '+fields+join+'WHERE p.invoice_id=$1 ORDER BY g.created_at DESC,g.id DESC LIMIT 1',[iid]);
 }
 async function byOrder(db,order){return one(db,'SELECT '+fields+join+'WHERE g.order_id=$1',[order]);}
 async function reserve(u,iid){
  return tx(pool,async db=>{
   await lock(db);const i=await playerInvoice(db,u,iid,true);
   const old=await latest(db,iid);
   if(old&&['menunggu','terverifikasi'].includes(old.payment_status))return {row:old,created:false};
   if(i.status!=='diterbitkan'||BigInt(i.total_amount)<=0n||BigInt(i.total_amount)>1000000000n)fail(409,'Tagihan tidak dapat dibayar.');
   if(await one(db,"SELECT id FROM public.payments WHERE invoice_id=$1 AND status IN ('menunggu','terverifikasi')",[iid]))fail(409,'Sudah ada pembayaran aktif.');
   const p=await one(db,"INSERT INTO public.payments(invoice_id,amount,payment_method,status) VALUES($1,$2,'qris','menunggu') RETURNING id",[iid,i.total_amount]);
   const order='BNR-SBX-'+randomUUID().replaceAll('-','');
   await db.query("INSERT INTO public.payment_gateway_transactions(payment_id,order_id) VALUES($1,$2)",[p.id,order]);
   await audit(db,u.id,'qris.sandbox.reserve','payments',p.id,{order_id:order});
   return {row:await byOrder(db,order),created:true};
  });
 }
 async function apply(order,response,image=null){
  return tx(pool,async db=>{
   await lock(db);let r=await byOrder(db,order);if(!r)return null;
   const i=await one(db,'SELECT id,status,total_amount::text FROM public.invoices WHERE id=$1 FOR UPDATE',[r.invoice_id]);
   await db.query('SELECT id FROM public.payments WHERE id=$1 FOR UPDATE',[r.payment_id]);
   await db.query('SELECT id FROM public.payment_gateway_transactions WHERE id=$1 FOR UPDATE',[r.id]);
   r=await byOrder(db,order);
   validateGateway(response,r);const next=gatewayState(response);
   if(BigInt(i.total_amount)!==BigInt(r.amount))fail(409,'Nominal tagihan berubah; perlu rekonsiliasi.');
   await db.query('UPDATE public.payment_gateway_transactions SET gateway_transaction_id=$2,qr_code_url=COALESCE($3,qr_code_url),last_checked_at=now(),updated_at=now() WHERE id=$1',[r.id,response.transaction_id,image]);
   // Never downgrade a settled or rejected payment; late contradictory states require manual review.
   if(r.payment_status==='terverifikasi'||r.payment_status==='ditolak'){
    const conflict=r.payment_status==='terverifikasi'?!['settlement','pending'].includes(next.status):next.status==='settlement'||next.status==='review';
    if(conflict)await db.query('UPDATE public.payment_gateway_transactions SET review_required=true WHERE id=$1',[r.id]);
    return byOrder(db,order);
   }
   if(next.status==='settlement'){
    const other=await one(db,"SELECT id FROM public.payments WHERE invoice_id=$1 AND id<>$2 AND status IN ('menunggu','terverifikasi')",[i.id,r.payment_id]);
    if(i.status!=='diterbitkan'||other){
     await db.query("UPDATE public.payment_gateway_transactions SET gateway_status='review',review_required=true WHERE id=$1",[r.id]);
     return byOrder(db,order);
    }
    await db.query("UPDATE public.payments SET status='terverifikasi',payment_reference=$2,paid_at=$3,verified_at=now(),updated_at=now() WHERE id=$1",[r.payment_id,'MIDTRANS-SBX-'+response.transaction_id,next.paidAt]);
    const total=await one(db,"SELECT COALESCE(sum(amount),0)::text AS total FROM public.payments WHERE invoice_id=$1 AND status='terverifikasi'",[i.id]);
    if(BigInt(total.total)!==BigInt(i.total_amount))fail(409,'Nominal verifikasi tidak sesuai.');
    await db.query("UPDATE public.invoices SET status='lunas',updated_at=now() WHERE id=$1",[i.id]);
    await db.query("UPDATE public.payment_gateway_transactions SET gateway_status='settlement',settlement_at=$2,review_required=false WHERE id=$1",[r.id,next.paidAt]);
    await audit(db,null,'qris.sandbox.settlement','payments',r.payment_id,{order_id:order,environment:'sandbox'});
   }else if(['expire','cancel','deny','failure'].includes(next.status)){
    // Only an authenticated GET Status result may release a reserved payment.
    await db.query("UPDATE public.payments SET status='ditolak',rejection_reason=$2,verified_at=now(),updated_at=now() WHERE id=$1",[r.payment_id,'Midtrans Sandbox: '+next.status]);
    await db.query("UPDATE public.payment_gateway_transactions SET gateway_status=$2 WHERE id=$1",[r.id,next.status]);
    await audit(db,null,'qris.sandbox.terminal','payments',r.payment_id,{order_id:order,status:next.status});
   }else if(next.status==='pending'){
    if(r.gateway_status!=='review')await db.query("UPDATE public.payment_gateway_transactions SET gateway_status='pending' WHERE id=$1",[r.id]);
   }else{
    await db.query("UPDATE public.payment_gateway_transactions SET gateway_status='review',review_required=true WHERE id=$1",[r.id]);
   }
   return byOrder(db,order);
  });
 }
 async function sync(row){
  try{
   const response=await client.status(row.order_id,row.gateway_transaction_id);
   const result=await apply(row.order_id,response);
   return result?{...result,expires_at:gatewayExpiry(response)}:null;
  }catch(e){
   console.warn('[qris-sync] '+JSON.stringify({order_id:row.order_id,status:Number.isInteger(e?.status)?e.status:undefined,code:typeof e?.code==='string'&&/^[A-Z0-9_]{1,40}$/.test(e.code)?e.code:undefined}));
   throw e;
  }
 }
 return {
  async create(u,iid){
   const {row,created}=await reserve(u,iid);
   if(!created)return view(row);
   // Reservation is committed before contacting gateway. On timeout the order remains
   // reserved and no second charge is sent. Reconcile using GET status, not a new order.
   const result=validateGateway(await client.charge(row.order_id,Number(row.amount)),row);
   if(result.transaction_status==='pending'&&String(result.status_code)==='201'){
    // Charge response can supply the QR but never release/settle the payment.
    const image=qrImage(result);
    return view({...await apply(row.order_id,result,image),expires_at:gatewayExpiry(result)});
   }
   return view(await sync(row));
  },
  async status(u,iid){
   const row=await tx(pool,async db=>{await playerInvoice(db,u,iid);return latest(db,iid);});
   if(!row)return null;
   // A player refresh is a fallback to missed notifications. Terminal states
   // are retained; the webhook can still flag contradictions for review.
   try{return view(row.payment_status==='menunggu'?await sync(row):row);}
   catch(e){
    // Return an explicit temporary-unavailable response instead of an upstream
    // 502 that may be replaced by the hosting proxy. Keep the payment reserved.
    if(e?.status===502)fail(503,'Status QRIS belum dapat disinkronkan dengan Midtrans. Periksa kembali; jangan membayar ulang.');
    throw e;
   }
  },
  async webhook(body){
   if(!signatureValid(body,config.signatureSecret))fail(401,'Signature Midtrans tidak valid.');
   if(!orderPattern.test(body.order_id))return {ignored:true};
   const row=await byOrder(pool,body.order_id);
   if(!row)return {ignored:true};
   // Never trust a status or amount sent in a notification; use authenticated GET.
   await sync(row);
   return {received:true};
  }
 };
}
