import {createMailer} from '../services/mail.service.js';
import '../config/env.js';
try{
 const mail=createMailer();
 await mail.verifyTransport();
 console.log('SMTP Gmail: PASS (connection, TLS, authentication; no email sent)');
}catch(error){console.error('SMTP Gmail: FAIL. Check [mail-verify] and SMTP settings.');process.exitCode=1;}
