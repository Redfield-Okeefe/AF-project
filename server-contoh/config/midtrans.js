export function midtransConfig(env=process.env){
 const enabled=env.QRIS_ENABLED==='true';
 if(env.QRIS_ENABLED!=null&&!['true','false'].includes(env.QRIS_ENABLED))throw Error('QRIS_ENABLED harus true atau false.');
 if(!enabled)return {enabled:false};
 if(env.MIDTRANS_ENVIRONMENT!=='sandbox')throw Error('Fase 12 hanya mendukung Midtrans Sandbox.');
 const serverKey=env.MIDTRANS_SERVER_KEY?.trim(),signatureSecret=env.MIDTRANS_SIGNATURE_SECRET_KEY?.trim();
 if(!serverKey||!signatureSecret)throw Error('Kredensial Midtrans Sandbox belum lengkap.');
 return {enabled:true,serverKey,signatureSecret,baseUrl:'https://api.sandbox.midtrans.com'};
}
