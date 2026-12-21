import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateList} from '../validators/registration.validator.js';
import {createRegistrationRepository} from '../repositories/registration.repository.js';

test('list parameters validate literal search and fixed sort options',()=>{
 assert.deepEqual(validateList({limit:'100',offset:'20',status:'aktif',q:'  A%_  ',sort:'name_asc'},['aktif']),{limit:100,offset:20,status:'aktif',q:'A%_',sort:'name_asc'});
 for(const query of [{q:['x']},{q:'x'.repeat(101)},{sort:'DROP TABLE players'},{sort:['newest']}])assert.throws(()=>validateList(query,[]),{status:400});
});
for(const [method,searchColumn] of [['listPlayers','p.contact_email'],['listRegistrations','pr.name']])test(method+' returns total even when requested page is empty',async()=>{
 const calls=[];const pool={query:async(sql,params)=>{calls.push({sql,params});return {rows:[{total:41,items:[]}]}}};
 const result=await createRegistrationRepository(pool)[method]({status:null,q:'%_',sort:'name_asc',limit:10,offset:50});
 assert.deepEqual(result,{items:[],total:41,limit:10,offset:50});
 assert.equal(calls.length,1);assert.deepEqual(calls[0].params,[null,'%_',10,50]);
 assert.ok(calls[0].sql.includes(searchColumn));assert.match(calls[0].sql,/strpos\(lower/i);assert.match(calls[0].sql,/count\(\*\)/i);assert.match(calls[0].sql,/LIMIT \$3 OFFSET \$4/);assert.match(calls[0].sql,/lower\(full_name\) ASC, ?id ASC/);assert.ok(!calls[0].sql.includes('%_'));
});
