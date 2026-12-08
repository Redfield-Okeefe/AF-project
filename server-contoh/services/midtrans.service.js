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
// Never retry a charge automatically: network errors can hide an accepted order.
export function createMidtransClient(config,fetcher=fetch){
 async function request(path,method='GET',body){
  let response,data;
  try{
   response=await fetcher(config.baseUrl+path,{method,redirect:'error',signal:AbortSignal.timeout(10000),
    headers:{Authorization:'Basic '+Buffer.from(config.serverKey+':').toString('base64'),Accept:'application/json','Content-Type':'application/json'},
    ...(body?{body:JSON.stringify(body)}:{})});
   data=await response.json();
  }catch{throw new ApiError(502,'Midtrans belum dapat dikonfirmasi. Jangan membuat pembayaran baru.');}
  if(!response.ok||!data||typeof data!=='object'||!['200','201','202'].includes(String(data.status_code)))
   throw new ApiError(502,'Midtrans belum dapat dikonfirmasi. Periksa status transaksi di dashboard.');
  return data;
 }
 return {
  charge(orderId,amount){if(!orderPattern.test(orderId)||!Number.isSafeInteger(amount)||amount<=0||amount>1000000000)throw new ApiError(400,'Transaksi tidak valid.');return request('/v2/charge','POST',{payment_type:'qris',transaction_details:{order_id:orderId,gross_amount:amount},qris:{acquirer:'gopay'}});},
  status(orderId){if(!orderPattern.test(orderId))throw new ApiError(400,'Order ID tidak valid.');return request('/v2/'+encodeURIComponent(orderId)+'/status');}
 };
}
