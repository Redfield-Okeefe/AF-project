import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMailer} from '../services/mail.service.js';
const options={mode:'resend',environment:'production',apiKey:'re_mock_test',testRecipient:'tester@gmail.com'};
test('Resend sends four existing flows via HTTPS only to actual allowlisted email',async()=>{
 const calls=[];const mail=createMailer({...options,fetcher:async(url,req)=>{calls.push({url,req});return {ok:true,json:async()=>({id:'test'})}}});
 const data={email:'tester@gmail.com',code:'123456',number:'TEST',token:'test-token'};
 for(const method of ['resetOtp','coachOtp','invite','otp'])await mail[method](data);
 assert.equal(calls.length,4);
 for(const {url,req} of calls){assert.equal(url,'https://api.resend.com/emails');const b=JSON.parse(req.body);assert.deepEqual(b.to,['tester@gmail.com']);assert.match(b.from,/onboarding@resend.dev/);assert.equal(req.headers.Authorization,'Bearer re_mock_test');}
 await assert.rejects(mail.coachOtp({...data,email:'other@gmail.com'}),{status:503});assert.equal(calls.length,4);
});
test('Resend rejects missing secrets and hides provider error details',async()=>{
 assert.throws(()=>createMailer({...options,apiKey:''}));
 assert.throws(()=>createMailer({...options,testRecipient:''}));
 const mail=createMailer({...options,fetcher:async()=>{throw Error('provider secret detail')}});
 await assert.rejects(mail.resetOtp({email:'tester@gmail.com',code:'123456'}),{status:503,message:'Email staging gagal dikirim. Periksa konfigurasi Resend.'});
 assert.throws(()=>createMailer({mode:'mailpit',environment:'production'}));
 assert.throws(()=>createMailer({mode:'disabled'}).ready(),{status:503});
});

const smtpOptions={mode:'smtp',environment:'production',smtpUser:'sender@gmail.com',smtpAppPassword:'abcd efgh ijkl mnop',smtpPort:'465',smtpAllowedRecipients:'player@gmail.com,owner@gmail.com,coach@gmail.com',log:()=>{}};
test('SMTP uses verified TLS and delivers all three role resets and activation flows only to allowlist',async()=>{
 const sent=[];let options;
 const m=createMailer({...smtpOptions,transportFactory:o=>{options=o;return {verify:async()=>true,sendMail:async message=>{sent.push(message);return {accepted:[message.to]}}}}});
 assert.equal(await m.verifyTransport(),true);
 for(const email of ['player@gmail.com','owner@gmail.com','coach@gmail.com'])await m.resetOtp({email,code:'123456'});
 await m.coachOtp({email:'coach@gmail.com',code:'123456'});
 await m.invite({email:'player@gmail.com',number:'TEST',token:'test-token'});
 await m.otp({email:'player@gmail.com',code:'123456',number:'TEST'});
 assert.equal(sent.length,6);assert.equal(options.host,'smtp.gmail.com');assert.equal(options.port,465);assert.equal(options.secure,true);assert.equal(options.tls.rejectUnauthorized,true);
 assert.equal(sent[0].from.address,'sender@gmail.com');assert.match(sent[0].text,/123456/);
 await assert.rejects(m.resetOtp({email:'other@gmail.com',code:'123456'}),{status:503});assert.equal(sent.length,6);
});
test('SMTP 587 requires STARTTLS; invalid config rejected',()=>{
 let options;createMailer({...smtpOptions,smtpPort:'587',transportFactory:o=>{options=o;return {}}});
 assert.equal(options.secure,false);assert.equal(options.requireTLS,true);
 for(const change of [{smtpPort:'25'},{smtpAppPassword:'wrong'},{smtpUser:'user@example.test'},{smtpAllowedRecipients:''}])assert.throws(()=>createMailer({...smtpOptions,...change}));
});
test('SMTP auth errors logged without secrets and never treated as sent',async()=>{
 const logs=[];const error=Object.assign(new Error('SECRET_DETAIL'),{code:'EAUTH',responseCode:535});
 const m=createMailer({...smtpOptions,log:s=>logs.push(s),transportFactory:()=>({verify:async()=>{throw error},sendMail:async()=>{throw error}})});
 await assert.rejects(m.verifyTransport(),{status:503});await assert.rejects(m.resetOtp({email:'owner@gmail.com',code:'123456'}),{status:503});
 assert.ok(logs.every(s=>s.includes('EAUTH')&&!s.includes('SECRET_DETAIL')&&!s.includes('123456')&&!s.includes('@')));
});
