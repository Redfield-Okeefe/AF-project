import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deploymentConfig,protectRegistration,registrationPaths} from '../config/deployment.js';
const env={RENDER:'true',FRONTEND_URL:'https://example.github.io',DATABASE_URL:'postgresql://bnr_app:fake@ep-test.neon.tech/bnr_academy?sslmode=require',MEDIA_MODE:'cloudinary',MAIL_MODE:'resend'};
test('local stays loopback, registration enabled by default',()=>{
 const c=deploymentConfig({});assert.equal(c.host,'127.0.0.1');assert.equal(c.trustProxy,false);assert.equal(c.publicRegistration,true);assert.deepEqual(c.origins,['http://localhost:5173']);
});
test('Render uses public bind, proxy and closed registration',()=>{
 const c=deploymentConfig(env);assert.equal(c.host,'0.0.0.0');assert.equal(c.trustProxy,1);assert.equal(c.publicRegistration,false);assert.equal(deploymentConfig({...env,PUBLIC_REGISTRATION:'true'}).publicRegistration,true);
});
test('Render rejects insecure or incomplete settings',()=>{
 for(const changes of [{FRONTEND_URL:'https://example.github.io/AF-project/'},{FRONTEND_URL:'*'},{FRONTEND_URL:'http://localhost:5173'},{DATABASE_URL:'postgresql://neondb_owner:fake@ep-test.neon.tech/bnr_academy?sslmode=require'},{DATABASE_URL:'postgresql://bnr_app:fake@localhost/bnr_academy?sslmode=require'},{DATABASE_URL:'postgresql://bnr_app:fake@ep-test.neon.tech/bnr_academy'},{MEDIA_MODE:'local'},{MAIL_MODE:'mailpit'},{PUBLIC_REGISTRATION:'yes'}])assert.throws(()=>deploymentConfig({...env,...changes}));
});
test('closed beta installs POST blockers, not login or public reads',()=>{
 const routes=[];const app={post:(paths,handler)=>routes.push({paths,handler})};
 protectRegistration(app,true);assert.equal(routes.length,0);protectRegistration(app,false);assert.equal(routes.length,1);assert.deepEqual(routes[0].paths,[...registrationPaths]);
 assert.ok(!routes[0].paths.includes('/api/v1/auth/login'));
 const res={status(n){this.code=n;return this},set(){return this},json(body){this.body=body;return this}};
 routes[0].handler({},res);assert.equal(res.code,503);assert.equal(res.body.ok,false);
});
test('Hostless cloud permits local frontend, keeps beta closed and does not trust unverified proxies',()=>{
 const hostless={...env,RENDER:undefined,DEPLOYMENT_MODE:'cloud',FRONTEND_URL:'http://localhost:5173,http://127.0.0.1:5173'};
 const c=deploymentConfig(hostless);
 assert.equal(c.host,'0.0.0.0');assert.equal(c.cloud,true);assert.equal(c.render,false);
 assert.equal(c.trustProxy,false);assert.equal(c.publicRegistration,false);
 assert.deepEqual(c.origins,['http://localhost:5173','http://127.0.0.1:5173']);
 for(const changes of [{FRONTEND_URL:'http://example.org'},{FRONTEND_URL:'http://localhost:5174'},{MEDIA_MODE:'local'},{DATABASE_URL:'postgresql://bnr_app:fake@localhost/bnr_academy?sslmode=require'},{MAIL_MODE:'mailpit'}])assert.throws(()=>deploymentConfig({...hostless,...changes}));
});

test('cloud proxy trust is explicit, bounded, and never globally enabled',()=>{
 const hostless={...env,RENDER:undefined,DEPLOYMENT_MODE:'cloud'};
 assert.equal(deploymentConfig(hostless).trustProxy,false);
 assert.equal(deploymentConfig({...hostless,TRUST_PROXY_HOPS:'1'}).trustProxy,1);
 assert.equal(deploymentConfig({...hostless,TRUST_PROXY_HOPS:'2'}).trustProxy,2);
 assert.equal(deploymentConfig({...env,TRUST_PROXY_HOPS:'0'}).trustProxy,false);
 assert.equal(deploymentConfig({TRUST_PROXY_HOPS:'0'}).trustProxy,false);
 for(const value of ['true','false','-1','6','1.5',' 1','', '01'])
  assert.throws(()=>deploymentConfig({...hostless,TRUST_PROXY_HOPS:value}),/TRUST_PROXY_HOPS/);
 assert.throws(()=>deploymentConfig({TRUST_PROXY_HOPS:'1'}),/TRUST_PROXY_HOPS/);
});
