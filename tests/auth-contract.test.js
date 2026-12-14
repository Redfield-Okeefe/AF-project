import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeBackendOrigin,uiRole,serverRole,validateLoginResponse,createSessionStore} from '../src/services/auth-contract.js';
const origin='https://api.example.test',token='fake.header.signature';
const user={id:'owner-1',email:'owner@example.test',role:'owner',nama:'Owner'};
const valid={ok:true,role:'owner',user,token};
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}};
test('backend origin required; accepts HTTPS or explicit loopback HTTP only',()=>{
 for(const bad of ['',undefined,'https://api.example.test/api/v1','https://user:pw@api.example.test','http://api.example.test','https://api.example.test?q=1'])assert.equal(normalizeBackendOrigin(bad),'');
 assert.equal(normalizeBackendOrigin(origin+'/'),origin);
 assert.equal(normalizeBackendOrigin('http://localhost:3001'),'http://localhost:3001');
});
test('canonical role mapping does not accept admin or unknown role',()=>{
 assert.equal(uiRole('pemain'),'player');assert.equal(serverRole('player'),'pemain');assert.equal(uiRole('admin'),null);assert.equal(serverRole('other'),null);
});
test('response requires server identity matching requested role and email',()=>{
 assert.equal(validateLoginResponse(valid,'owner',user.email).role,'owner');
 for(const bad of [{...valid,role:'pemain'},{...valid,user:{...user,role:'pemain'}},{...valid,user:{...user,email:'wrong@example.test'}},{...valid,token:'demo'},{...valid,demo:true},{...valid,restricted:true}])assert.throws(()=>validateLoginResponse(bad,'owner',user.email));
 const player={...valid,role:'pemain',user:{...user,role:'pemain'}};
 assert.equal(validateLoginResponse(player,'player',user.email).role,'player');
});
test('legacy demo sessions ignored, separate sessions per backend, no dummy tokens',()=>{
 const s=storage();s.setItem('af_token','demo');s.setItem('af_role','owner');
 const cloud=createSessionStore(s,origin),local=createSessionStore(s,'http://localhost:3001'),unconfigured=createSessionStore(s,'');
 assert.equal(cloud.read(),null);assert.equal(unconfigured.read(),null);
 assert.throws(()=>cloud.set('demo','owner',user));assert.throws(()=>unconfigured.set(token,'owner',user));
 cloud.set(token,'owner',user);assert.equal(cloud.read().role,'owner');assert.equal(local.read(),null);
 assert.throws(()=>cloud.set(token,'player',user));cloud.update({role:'player',id:'other',email:'other@example.test',nama:'Updated'});
 assert.equal(cloud.read().role,'owner');assert.equal(cloud.read().user.id,user.id);assert.equal(cloud.read().user.email,user.email);assert.equal(cloud.read().user.nama,'Updated');
 cloud.clear();assert.equal(cloud.read(),null);assert.equal(s.getItem('af_token'),'demo');
});

import {sessionCheckMessage,sessionMustSignOut} from '../src/utils/session-check.js';
test('session verification distinguishes invalid credentials from temporary failures',()=>{
 for(const status of [401,403])assert.equal(sessionMustSignOut({status}),true);
 for(const status of [undefined,429,500,502,503,504])assert.equal(sessionMustSignOut({status}),false);
 assert.match(sessionCheckMessage(new Error('network'),true),/belum selesai/);
 assert.match(sessionCheckMessage({status:429}),/Terlalu banyak/);
 assert.match(sessionCheckMessage({status:401}),/tidak lagi berlaku/);
 assert.doesNotMatch(sessionCheckMessage(new Error('internal backend hostname')),/backend|hostname/);
});

import {nextBroadcast} from '../src/utils/announcement-popup.js';
test('popup only accepts active academy-wide Owner broadcasts; dismissal is per user',()=>{const a={id:'a',author_role:'owner',target_class_id:null,audience:'semua',is_active:true,created_at:'2026-12-14T01:00:00Z',expires_at:'2026-12-15T00:00:00Z'},now=Date.parse('2026-12-14T03:00:00Z');assert.equal(nextBroadcast([a],new Set(),now),a);assert.equal(nextBroadcast([a],new Set(['a']),now),null);for(const patch of [{author_role:'pelatih'},{audience:'pemain'},{target_class_id:'class'},{is_active:false},{expires_at:'2026-12-13T00:00:00Z'}])assert.equal(nextBroadcast([{...a,...patch}],new Set(),now),null);});
