import {lookup} from 'node:dns/promises';
import {createConnection} from 'node:net';
import {setTimeout as delay} from 'node:timers/promises';

const transientCodes = new Set(['ETIMEDOUT','ECONNREFUSED','ECONNRESET','ECONNABORTED','EPIPE','EHOSTUNREACH','ENETUNREACH','EAI_AGAIN','08000','08001','08003','08006','57P01','57P02','57P03','53300']);
export function isTransientDatabaseError(error) {
  if (!error) return false;
  if (error.code) return transientCodes.has(error.code);
  if (Array.isArray(error.errors) && error.errors.length) return error.errors.every(isTransientDatabaseError);
  // node-postgres pool connection timeout can be emitted without a code.
  if (error.cause) return isTransientDatabaseError(error.cause);
  return /^(timeout exceeded when trying to connect|connection terminated due to connection timeout|connection terminated unexpectedly)$/i.test(error.message || '');
}
function safeCode(error) {
  if (typeof error?.code === 'string' && /^[A-Z0-9_]{1,40}$/.test(error.code)) return error.code;
  if (Array.isArray(error?.errors)) return 'AGGREGATE_ERROR';
  return isTransientDatabaseError(error) ? 'CONNECTION_TIMEOUT_OR_INTERRUPTED' : 'UNKNOWN';
}
function bounded(promise, ms) {
  let timer;
  return Promise.race([promise, new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(Object.assign(new Error('Diagnostic timeout'),{code:'ETIMEDOUT'})),ms);
  })]).finally(()=>clearTimeout(timer));
}
function tcpProbe(host, port, timeoutMs) {
  return new Promise(resolve=>{
    let socket, timer;
    const finish=result=>{clearTimeout(timer);socket?.destroy();resolve(result);};
    try {
      socket=createConnection({host,port});
      socket.once('connect',()=>finish({ok:true}));
      socket.once('error',error=>finish({ok:false,code:safeCode(error)}));
      timer=setTimeout(()=>finish({ok:false,code:'ETIMEDOUT'}),timeoutMs);
    } catch(error) { finish({ok:false,code:safeCode(error)}); }
  });
}
// No credentials, hostnames, IP addresses or raw exception messages are logged.
export async function diagnoseDatabaseNetwork(url,{transport='tcp',resolve=lookup,probe=tcpProbe,timeoutMs=4000,log=console.warn}={}) {
  const host=url.hostname;
  const port=transport==='websocket'?443:Number(url.port || 5432);
  let dns;
  try {
    const addresses=await bounded(resolve(host,{all:true}),timeoutMs);
    dns={ok:addresses.length>0,ipv4:addresses.some(a=>a.family===4),ipv6:addresses.some(a=>a.family===6)};
  } catch(error) {dns={ok:false,code:safeCode(error)};}
  let tcp;
  if (!dns.ok) tcp={ok:false,skipped:true};
  else {
    try {tcp=await bounded(probe(host,port,timeoutMs),timeoutMs+100);}
    catch(error){tcp={ok:false,code:safeCode(error)};}
  }
  const result={dns,tcp,port,...(transport==='websocket'?{transport}: {})};
  log('[db-network] '+JSON.stringify(result));
  return result;
}
export async function verifyDatabaseStartup(verify,{attempts=3,wait=delay,diagnose,diagnoseOnFailure=false,log=console.warn}={}) {
  for(let attempt=1;attempt<=attempts;attempt++){
    log('[db-startup] attempt='+attempt+'/'+attempts);
    try {
      const result=await verify();
      log('[db-startup] ready');
      return result;
    } catch(error) {
      const transient=isTransientDatabaseError(error);
      log('[db-startup] failed code='+safeCode(error)+' retryable='+transient);
      if(attempt===1 && diagnose && (transient || diagnoseOnFailure)) {
        try {await diagnose();} catch {log('[db-network] diagnostic unavailable');}
      }
      if(!transient || attempt===attempts) throw error;
      await wait(1000*attempt);
    }
  }
}
