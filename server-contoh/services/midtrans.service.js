import {createHash,timingSafeEqual} from 'node:crypto';
import {ApiError} from './auth.service.js';

export const orderPattern=/^BNR-SBX-[0-9a-f]{32}$/;
const invalid=()=>{throw new ApiError(502,'Respons Midtrans tidak sesuai transaksi. Perlu rekonsiliasi.');};
export function signatureValid(body,secret){
 if(!body||!secret||typeof body.signature_key!=='string'||!/^[0-9a-f]{128}$/i.test(body.signature_key))return false;
 if(!['order_id','status_code','gross_amount'].every(k=>typeof body[k]==='string'&&body[k].length>0&&body[k].length<=128))return false;
 const expected=createHash('sha512').update(body.order_id+body.status_code+body.gross_amount+secret).digest();
 return timingSafeEqual(expected,Buffer.from(body.signature_key,'hex'));
}
export function rupiah(v){
 if(typeof v!=='string'||!/^\d+(?:\.00)?$/.test(v)||v.length>20)invalid();
 return BigInt(v.split('.')[0]);
}
export function validateGateway(r,expected){
 if(!r||r.order_id!==expected.order_id||r.payment_type!=='qris'||r.currency!=='IDR'||
 typeof r.transaction_id!=='string'||!/^[A-Za-z0-9-]{1,100}$/.test(r.transaction_id)||
 (expected.gateway_transaction_id&&r.transaction_id!==expected.gateway_transaction_id)||
 rupiah(r.gross_amount)!==BigInt(expected.amount))invalid();
 return r;
}
export function qrImage(r){
 const a=r.actions?.find(x=>x.name==='generate-qr-code'&&x.method==='GET');
 if(typeof a?.url!=='string')invalid();
 let u;try{u=new URL(a.url);}catch{invalid();}
 if(u.origin!=='https://api.sandbox.midtrans.com'||u.username||u.password||u.search||u.hash||
 u.pathname!=='/v2/qris/'+r.transaction_id+'/qr-code')invalid();
 return u.href;
}
export function gatewayState(r){
 if(String(r.status_code)==='407'&&r.transaction_status!=='expire')invalid();
 if(r.transaction_status==='settlement'){
   if(String(r.status_code)!=='200'||r.fraud_status!=='accept'||
   typeof r.settlement_time!=='string'||!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(r.settlement_time))invalid();
   const iso=r.settlement_time.replace(' ','T')+'+07:00';
   if(!Number.isFinite(Date.parse(iso)))invalid();
   return {status:'settlement',paidAt:new Date(iso).toISOString()};
 }
 if(['pending','expire','cancel','deny','failure'].includes(r.transaction_status))return {status:r.transaction_status};
 return {status:'review'};
}
// Only gateway-provided expiry is shown. Never infer a terminal payment from time.
export function gatewayExpiry(r){
 const v=r?.expiry_time;
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(v))return null;
 const t=Date.parse(v.replace(' ','T')+'+07:00');
 if(!Number.isFinite(t))return null;
 if(new Date(t+7*3600000).toISOString().slice(0,19).replace('T',' ')!==v)return null;
 return new Date(t).toISOString();
}
// Never retry a charge automatically: network errors can hide an accepted order.
export function createMidtransClient(config,fetcher=fetch,log=console.warn){
 const safeCode=v=>typeof v==='string'&&/^[A-Za-z0-9_]{1,50}$/.test(v)?v:undefined;
 function failure(method,meta,retryable=false){
  // Never log credentials, headers, URLs, raw response or exception messages.
  log('[midtrans] '+JSON.stringify({method,...meta,retryable}));
  return Object.assign(new ApiError(502,'Midtrans belum dapat dikonfirmasi. Jangan membuat pembayaran baru.'),{gatewayRetryable:retryable});
 }
 async function request(path,method='GET',body){
  const started=Date.now();let response,data;
  try{
   response=await fetcher(config.baseUrl+path,{method,redirect:'error',signal:AbortSignal.timeout(method==='GET'?4000:10000),
    headers:{Authorization:'Basic '+Buffer.from(config.serverKey+':').toString('base64'),Accept:'application/json','Content-Type':'application/json'},
    ...(body?{body:JSON.stringify(body)}:{})});
   data=await response.json();
  }catch(e){throw failure(method,{reason:'transport_or_json',code:safeCode(e?.cause?.code)||safeCode(e?.name),http_status:response?.status,duration_ms:Date.now()-started},!response||response.status===429||response.status>=500||response.ok);}
  const code=String(data?.status_code??'');
  // Midtrans may return HTTP 200 + application code 407 for an expired QRIS.
  // Only an authenticated GET with explicit expire is eligible; apply() still
  // validates the order, transaction ID, payment type, currency and amount.
  const expiredStatus=method==='GET'&&code==='407'&&data?.transaction_status==='expire';
  if(!response.ok||!data||typeof data!=='object'||Array.isArray(data)||(!['200','201','202'].includes(code)&&!expiredStatus)){
   const retryable=[404,408,429].includes(response.status)||response.status>=500||['404','408','429','500','502','503','504'].includes(code);
   throw failure(method,{reason:'gateway_response',http_status:response.status,status_code:/^\d{3}$/.test(code)?code:undefined,duration_ms:Date.now()-started},retryable);
  }
  log('[midtrans] '+JSON.stringify({method,reason:'response_ok',http_status:response.status,status_code:code,duration_ms:Date.now()-started}));
  return data;
 }
 return {
  charge(orderId,amount){if(!orderPattern.test(orderId)||!Number.isSafeInteger(amount)||amount<=0||amount>1000000000)throw new ApiError(400,'Transaksi tidak valid.');return request('/v2/charge','POST',{payment_type:'qris',transaction_details:{order_id:orderId,gross_amount:amount},qris:{acquirer:'gopay'}});},
  async status(orderId,transactionId){
   if(!orderPattern.test(orderId))throw new ApiError(400,'Order ID tidak valid.');
   const path=id=>'/v2/'+encodeURIComponent(id)+'/status';
   try{return await request(path(orderId));}
   catch(e){
    if(!e.gatewayRetryable)throw e;
    // One bounded read-only retry; use the alternate gateway ID when known.
    const alternative=typeof transactionId==='string'&&/^[A-Za-z0-9-]{1,100}$/.test(transactionId)?transactionId:orderId;
    return request(path(alternative));
   }
  }
 };
}
