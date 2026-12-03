import nodemailer from 'nodemailer';
import {coachEmail} from './coach-registration.validation.js';
import {ActivationError,activationEmail} from './activation.crypto.js';

const emailRE=/^[a-z0-9._%+!-]+@[a-z0-9.-]+\.[a-z0-9]+$/;
export function createMailer({mode=process.env.MAIL_MODE||'disabled',environment=process.env.NODE_ENV,
  apiKey=process.env.RESEND_API_KEY,testRecipient=process.env.RESEND_TEST_RECIPIENT,fetcher=globalThis.fetch,
  smtpUser=process.env.SMTP_USER,smtpAppPassword=process.env.SMTP_APP_PASSWORD,smtpPort=process.env.SMTP_PORT||'465',
  smtpAllowedRecipients=process.env.SMTP_ALLOWED_RECIPIENTS,transportFactory=options=>nodemailer.createTransport(options),log=console.warn}={}){
  const local=mode==='mailpit'&&environment!=='production';
  const resend=mode==='resend';
  const smtp=mode==='smtp';
  if(!['disabled','mailpit','resend','smtp'].includes(mode))throw new Error('MAIL_MODE harus disabled, mailpit, resend atau smtp.');
  if(mode==='mailpit'&&!local)throw new Error('Mailpit tidak boleh dipakai pada production.');
  const allowed=String(testRecipient||'').trim().toLowerCase();
  if(resend&&(!/^re_\S+$/.test(apiKey||'')||!emailRE.test(allowed)||allowed.endsWith('.test')||allowed.length>255))
    throw new Error('Mode Resend testing memerlukan RESEND_API_KEY dan RESEND_TEST_RECIPIENT yang valid.');
  const sender=String(smtpUser||'').trim().toLowerCase();
  const appPassword=String(smtpAppPassword||'').replace(/\s+/g,'');
  const port=Number(smtpPort);
  const smtpAllowed=new Set(String(smtpAllowedRecipients||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean));
  if(smtp&&(!/^[a-z0-9._%+-]+@gmail\.com$/.test(sender)||!/^([a-zA-Z0-9]{16})$/.test(appPassword)||![465,587].includes(port)||!smtpAllowed.size||[...smtpAllowed].some(e=>!emailRE.test(e)||e.endsWith('.test')||e.length>255)))
    throw new Error('SMTP memerlukan Gmail pengirim, App Password 16 karakter, port 465/587, dan daftar penerima staging yang valid.');
  const enabled=local||resend||smtp;
  const transport=local?transportFactory({host:'127.0.0.1',port:1025,secure:false,ignoreTLS:true,connectionTimeout:3000,greetingTimeout:3000,socketTimeout:5000,logger:false,debug:false}):smtp?transportFactory({
    host:'smtp.gmail.com',port,secure:port===465,requireTLS:port===587,auth:{user:sender,pass:appPassword},
    tls:{rejectUnauthorized:true,servername:'smtp.gmail.com',minVersion:'TLSv1.2'},
    connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000,logger:false,debug:false
  }):null;
  // Only allow known diagnostic codes; never log email addresses, OTPs, credentials or provider messages.
  function logFailure(error,phase){
    const codes=['EAUTH','ECONNECTION','ETIMEDOUT','ESOCKET','ETLS','EDNS','EENVELOPE','EMESSAGE','EPROTOCOL','ECONNREFUSED','ENETUNREACH','EHOSTUNREACH','EAI_AGAIN','ENOTFOUND'];
    const code=codes.includes(error?.code)?error.code:'UNKNOWN';
    const status=Number.isInteger(error?.responseCode)?error.responseCode:undefined;
    log('[mail-'+phase+'] mode='+mode+' code='+code+(status?' smtp_status='+status:''));
  }
  async function verifyTransport(){
    if(!smtp)throw new Error('Pemeriksaan SMTP memerlukan MAIL_MODE=smtp.');
    try{await transport.verify();return true;}
    catch(error){logFailure(error,'verify');throw new ActivationError(503,'Autentikasi atau koneksi SMTP gagal.');}
  }
  function ready(){if(!enabled)throw new ActivationError(503,'Layanan email belum aktif.');}
  async function send(to,subject,text,coach=false){
    ready();
    to=coach==='reset'?String(to).trim().toLowerCase():coach?coachEmail(to,{allowTest:local}):activationEmail(to);
    if(!emailRE.test(to)||to.length>255)throw new ActivationError(400,'Email tidak valid.');
    // Never redirect OTPs to the operator: only the actual, explicitly allowed recipient.
    if((resend&&to!==allowed)||(smtp&&!smtpAllowed.has(to))){log('[mail-send] mode='+mode+' code=RECIPIENT_NOT_ALLOWED');throw new ActivationError(503,'Email staging hanya tersedia untuk akun pengujian yang diizinkan.');}
    try {
      if(resend){
        const result=await fetcher('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},body:JSON.stringify({from:'BNR Futsal Academy <onboarding@resend.dev>',to:[to],subject,text}),signal:AbortSignal.timeout(8000)});
        if(!result.ok||!(await result.json()).id)throw Error('Email rejected');
      }else{
        const result=await transport.sendMail({from:smtp?{name:'BNR Futsal Academy',address:sender}:'BNR Development <no-reply@bnr.test>',to,subject,text,disableFileAccess:true,disableUrlAccess:true});
        if(!result.accepted?.length)throw Error('SMTP rejected');
      }
    } catch(error) {logFailure(error,'send');throw new ActivationError(503,resend?'Email staging gagal dikirim. Periksa konfigurasi Resend.':smtp?'Email staging gagal dikirim. Periksa SMTP Gmail.':'Email lokal gagal dikirim. Periksa Mailpit port 1025.');}
  }
  const prefix=(resend||smtp)?'[BNR STAGING] ':'[BNR DEV] ';
  const notice=(resend||smtp)?'PENGUJIAN STAGING - bukan akun resmi.':'PENGUJIAN LOKAL - bukan akun resmi.';
  return {ready,enabled,verifyTransport,resetOtp:({email,code})=>send(email,prefix+'OTP reset password',notice+'\nKode OTP: '+code+'\nBerlaku 5 menit. Jangan bagikan.','reset'),coachOtp:({email,code})=>send(email,prefix+'OTP registrasi pelatih',notice+'\nKode OTP: '+code+'\nBerlaku 5 menit. Jangan bagikan.',true),invite:({email,number,token})=>send(email,prefix+'Undangan aktivasi '+number,
    notice+'\nNomor pendaftaran: '+number+'\nKode undangan: '+token+'\nBerlaku 24 jam dan terikat pada pendaftaran ini. Jangan bagikan.'),
    otp:({email,code,number})=>send(email,prefix+'OTP aktivasi '+number,
    notice+'\nNomor pendaftaran: '+number+'\nKode OTP: '+code+'\nBerlaku 5 menit. Jangan bagikan.')};
}
