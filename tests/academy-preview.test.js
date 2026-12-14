import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAcademyPreview} from '../src/services/academy-preview.js';
import {webcrypto} from 'node:crypto';
if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto});
const day=()=> '2026-11-25';
test('preview metrics and isolated data',async()=>{const a=createAcademyPreview(day),b=createAcademyPreview(day);assert.equal((await a.classes()).items[0].enrolled_count,4);assert.equal((await a.classes()).items[0].coach_name,'Pelatih Demo A');await a.saveClass({name:'Test',program_id:'p1',capacity:6});assert.equal((await a.classes()).items.length,4);assert.equal((await b.classes()).items.length,3);});
test('preview rejects assistant and second main coach',async()=>{const a=createAcademyPreview(day);await assert.rejects(a.addMember('c3','coaches',{coach_user_id:'co1',assignment_type:'asisten',start_date:day()}),/utama/);await assert.rejects(a.addMember('c1','coaches',{coach_user_id:'co2',assignment_type:'utama',start_date:day()}),/satu/);await a.addMember('c3','coaches',{coach_user_id:'co2',assignment_type:'utama',start_date:day()});assert.equal((await a.classes()).items.find(x=>x.id==='c3').coach_name,'Pelatih Demo B');});

import {groupPortalMenu} from '../src/utils/portal-menu.js';
test('hybrid navigation retains every existing route and badge exactly once',()=>{for(const [role,keys] of [['Owner',['dashboard','pelatih','pemain','akademi','penilaian','pengumuman','keuangan','berita','media']],['Pelatih',['beranda','jadwal','absensi','penilaian','pengumuman','profil']],['Pemain',['ringkasan','biodata','jadwal','kehadiran','penilaian','pengumuman','bayar']]]){const menu=keys.map((to,i)=>({to,badge:i}));const result=groupPortalMenu(menu,role).flatMap(g=>g.items);assert.equal(result.length,menu.length);assert.deepEqual(new Set(result),new Set(menu));}const future={to:'future',badge:3};assert.deepEqual(groupPortalMenu([future],'Owner'),[{label:'Lainnya',items:[future]}]);});

import {scheduleError,wibLocal} from '../src/utils/content-schedule.js';
test('publication validation matches WIB without device timezone dependency',()=>{const now=Date.parse('2026-12-14T05:00:00Z');assert.equal(wibLocal(now),'2026-12-14T12:00');assert.equal(scheduleError('2026-12-14T12:01',now),'');for(const v of ['', '2026-12-14T12:00','2026-12-14T11:59','2026-02-30T12:00','2026-12-14T24:00','2028-01-01T12:00','2026-12-15T09:00Z'])assert.notEqual(scheduleError(v,now),'');});

import {readFileSync as readPaletteFile} from 'node:fs';
test('solid action palette keeps normal text contrast >= 4.5 in both themes',()=>{
 const source=readPaletteFile(new URL('../src/styles/bnr-workspace-polish.css',import.meta.url),'utf8');
 const tokens=selector=>Object.fromEntries([...source.split(selector+'{').at(-1).split('}')[0].matchAll(/(--bnr-[\w-]+):#([0-9a-f]{6})/gi)].map(m=>[m[1],m[2]]));
 const light=tokens(':root[data-theme]'),dark={...light,...tokens(":root[data-theme='dark']")};
 const luminance=hex=>{const v=hex.match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
 for(const palette of [light,dark])for(const action of ['orange','orange-hover','blue','green','red','purple','secondary']){const bg=luminance(palette['--bnr-solid-'+action]),fg=luminance(palette[action.startsWith('orange')?'--bnr-solid-ink':'--bnr-action-white']);assert.ok((Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05)>=4.5,action);}
});

import {playerDate,playerMonth,attendanceTotals,scoreAverage} from '../src/pages/dashboard/player-format.js';
test('player date and score formatting preserves the WIB day and source scores',()=>{assert.equal(playerDate('2026-12-08'),'8 Desember 2026');assert.equal(playerMonth('2026-12'),'Desember 2026');assert.equal(scoreAverage({technique:7,physical:8,tactical:6,discipline:9}),7.5);assert.equal(playerDate(null),'—')});
test('player attendance denominator excludes unrecorded and zero attendance is distinct from no records',()=>{assert.equal(attendanceTotals([]).percentage,null);assert.equal(attendanceTotals([{status:null}]).percentage,null);assert.equal(attendanceTotals([{status:'alpa'}]).percentage,0);assert.deepEqual(attendanceTotals([{status:'hadir'},{status:'izin'},{status:null}]),{hadir:1,izin:1,sakit:0,alpa:0,unrecorded:1,recorded:2,percentage:50})});
