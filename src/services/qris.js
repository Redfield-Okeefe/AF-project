import {apiRequest} from './otp-contract.js'
const terminal=['expire','cancel','deny','failure']
export const sandboxPlayer=user=>user?.role==='player'&&String(user.email||'').trim().toLowerCase().endsWith('@bnr.test')
export const qrisPending=q=>!!q&&q.payment_status==='menunggu'&&!q.review_required&&['creating','pending'].includes(q.status)
export const qrisPaid=q=>!!q&&q.status==='settlement'&&q.payment_status==='terverifikasi'&&!q.review_required
export const qrisRetryable=q=>q===null||(!q.review_required&&q.payment_status==='ditolak'&&terminal.includes(q.status))
export function safeQrUrl(q){
 if(!q||q.status!=='pending'||q.review_required||!q.transaction_id||!q.qr_code_url)return null
 try{const u=new URL(q.qr_code_url);return u.origin==='https://api.sandbox.midtrans.com'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/v2/qris/'+q.transaction_id+'/qr-code'?u.href:null}catch{return null}
}
export function expirySeconds(q,now=Date.now()){
 const t=typeof q?.expires_at==='string'?Date.parse(q.expires_at):NaN;
 return Number.isFinite(t)?Math.max(0,Math.ceil((t-now)/1000)):null;
}
export function qrisResponse(data,invoiceId,amount){
 const q=data?.qris
 if(q===null)return null
 if(!q||q.invoice_id!==invoiceId||q.environment!=='sandbox'||String(q.amount)!==String(amount)||!/^BNR-SBX-[0-9a-f]{32}$/.test(q.order_id||'')||typeof q.review_required!=='boolean'||!['creating','pending','settlement','expire','cancel','deny','failure','review'].includes(q.status)||!['menunggu','terverifikasi','ditolak'].includes(q.payment_status))throw Error('Respons QRIS tidak sesuai tagihan. Periksa status sebelum mencoba lagi.')
 return {...q,qr_code_url:safeQrUrl(q)}
}
export function createQrisApi(base,getToken,fetcher=fetch){
 const request=(invoice,method)=>apiRequest(base,'/api/v1/me/finance/invoices/'+encodeURIComponent(invoice.id)+'/qris',{method,token:getToken(),fetcher,...(method==='POST'?{body:{}}:{})}).then(d=>qrisResponse(d,invoice.id,invoice.total_amount))
 return {status:invoice=>request(invoice,'GET'),create:invoice=>request(invoice,'POST')}
}
