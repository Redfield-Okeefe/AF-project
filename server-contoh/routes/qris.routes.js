import express from 'express';
import rateLimit from 'express-rate-limit';
import {authorize} from '../middleware/authorize.js';
import {id,object} from '../services/academy.validation.js';
import {ApiError} from '../services/auth.service.js';
import {createMidtransClient} from '../services/midtrans.service.js';
import {createQrisService} from '../services/qris.service.js';

export function mountQris(app,authenticate,pool,config){
 const root='/api/v1',base=root+'/me/finance/invoices/:id/qris';
 const player=[authenticate,authorize('pemain')];
 const json=express.json({limit:'32kb'});
 const ready=(q,r,n)=>config.enabled?n():n(new ApiError(503,'QRIS Sandbox belum aktif.'));
 const h=(fn)=>(q,r,n)=>Promise.resolve().then(async()=>{r.set('Cache-Control','no-store');r.json({ok:true,...await fn(q)});}).catch(n);
 const limit=rateLimit({windowMs:60000,limit:12,keyGenerator:q=>q.user.id,standardHeaders:true,legacyHeaders:false,message:{ok:false,message:'Terlalu banyak permintaan QRIS.'}});
 const s=config.enabled?createQrisService(pool,createMidtransClient(config),config):null;
 app.post(base,...player,ready,limit,json,h(async q=>{object(q.body??{},[]);return {qris:await s.create(q.user,id(q.params.id))};}));
 app.get(base,...player,ready,limit,h(async q=>({qris:await s.status(q.user,id(q.params.id))})));
 app.post(root+'/webhooks/midtrans',ready,json,h(q=>s.webhook(q.body)));
}
