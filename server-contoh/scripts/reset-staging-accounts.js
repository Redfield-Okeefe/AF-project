import pg from 'pg';
import bcrypt from 'bcryptjs';
import {randomInt} from 'node:crypto';
import {createInterface} from 'node:readline/promises';
import {stdin,stdout} from 'node:process';
import {verifyDatabase} from '../config/database.js';
import {checkAccount} from '../services/auth.service.js';

// Only this explicitly requested staging dataset. No credentials in source or Git.
const definitions=[
 {role:'owner',email:'naufal123@gmail.com',name:'Naufal'},
 {role:'pelatih',email:'husen123@gmail.com',name:'Husen'},
 {role:'pemain',email:'budi123@gmail.com',name:'Budi'}
];
const expectedHost='ep-flat-thunder-bi0cuj42.c-5.ap-southeast-1.aws.neon.tech';
const remove=['announcement_reads','attendance','assessments','coach_assignments','class_enrollments','payments','invoice_items','invoices','account_activation_tokens','auth_challenges','registrations','training_sessions','announcements','news','audit_logs','classes','coach_profiles','players','users'];
const keep=['programs','fee_types','payment_accounts','public_media'];
const q=t=>'public."'+t+'"';
const words=['bola','gawang','lapangan','sepatu','merah','biru','hijau','emas','perak','elang','singa','tiger','awan','bintang','bulan','surya','hutan','laut','ombak','pasir','karang','gunung','pohon','bambu','angin','hujan','kopi','teh','pagi','senja','tim','juara'];
function password(name){
 return name+'-'+Array.from({length:4},()=>words[randomInt(words.length)]).join('-')+'-'+String(randomInt(1000000)).padStart(6,'0')+'!';
}
let client,started=false,committed=false;
try{
 const raw=process.env.BNR_RESET_DATABASE_URL;
 let url;try{url=new URL(raw)}catch{throw new Error('BNR_RESET_DATABASE_URL belum valid. Gunakan URL direct admin Neon.') }
 if(!['postgres:','postgresql:'].includes(url.protocol)||url.hostname!==expectedHost||url.username!=='neondb_owner'||url.pathname!=='/bnr_academy'||!url.password||!['require','verify-full'].includes(url.searchParams.get('sslmode')))
  throw new Error('Target bukan database admin Neon staging yang diizinkan.');
 url.searchParams.set('sslmode','verify-full');
 client=new pg.Client({connectionString:url.toString(),connectionTimeoutMillis:20000});
 await client.connect();
 const who=(await client.query('SELECT current_database() AS db,current_user AS role')).rows[0];
 if(who.db!=='bnr_academy'||who.role!=='neondb_owner')throw new Error('Target database/role salah.');
 await verifyDatabase(client);
 const tables=(await client.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows.map(r=>r.tablename);
 const expected=[...remove,...keep];
 if(tables.length!==expected.length||!expected.every(t=>tables.includes(t)))throw new Error('Daftar tabel berbeda dari 23 tabel yang diaudit; hentikan dan periksa skema.');
 const preview=[];
 for(const t of expected){const r=await client.query('SELECT count(*)::int AS count FROM '+q(t));preview.push({table:t,rows:r.rows[0].count,action:remove.includes(t)?'CLEAR':'KEEP'});}
 console.table(preview);
 console.table(definitions.map(({role,email,name})=>({role,email,name})));
 if(!process.argv.includes('--apply')){console.log('PREVIEW ONLY. Tidak ada data diubah.');}
 else{
  if(!stdin.isTTY)throw new Error('Reset harus dijalankan secara interaktif.');
  const rl=createInterface({input:stdin,output:stdout});
  let answer;try{answer=await rl.question('Pastikan backup database telah dibuat, Hostless dipause, ketiga inbox Gmail dimiliki/dikuasai oleh penguji, dan seluruh data CLEAR memang data testing. Ketik RESET BNR STAGING untuk melanjutkan: ')}finally{rl.close()}
  if(answer!=='RESET BNR STAGING')throw new Error('Konfirmasi tidak cocok. Reset dibatalkan.');
  const credentials=await Promise.all(definitions.map(async d=>{const pw=password(d.name);return {...d,password:pw,hash:await bcrypt.hash(pw,12)}}));
  await client.query('BEGIN');started=true;
  await client.query("SET LOCAL lock_timeout='5s'");
  await client.query("SET LOCAL statement_timeout='60s'");
  // No CASCADE. Unexpected external FK dependencies abort and roll back everything.
  await client.query('TRUNCATE TABLE '+remove.map(q).join(',')+' RESTRICT');
  const ids={};
  for(const d of credentials){
   const r=await client.query("INSERT INTO public.users(full_name,email,password_hash,role,status,email_verified_at,password_changed_at) VALUES($1,$2,$3,$4,'aktif',now(),now()) RETURNING id",[d.name,d.email,d.hash,d.role]);
   ids[d.role]=r.rows[0].id;
  }
  await client.query("INSERT INTO public.coach_profiles(user_id,license_name,years_experience,biography,registration_review_status) VALUES($1,'Lisensi uji',1,'Data pengujian staging','aktif')",[ids.pelatih]);
  const player=(await client.query("INSERT INTO public.players(user_id,student_code,full_name,gender,birth_date,guardian_name,contact_email,jersey_size,status,notes) VALUES($1,'STG-AUTH-001','Budi','Laki-laki',DATE '2015-01-01','Wali Uji',$2,'M','aktif','Data fiktif staging') RETURNING id",[ids.pemain,definitions[2].email])).rows[0];
  // Reuse the archived seed program if present; preserve existing master data.
  let program=(await client.query("SELECT id FROM public.programs WHERE lower(btrim(name))=lower('STAGING - Program Uji Autentikasi') AND status='arsip'")).rows[0];
  if(!program)program=(await client.query("INSERT INTO public.programs(name,description,status) VALUES('STAGING - Program Uji Autentikasi','Data fiktif staging, tidak ditawarkan ke publik','arsip') RETURNING id")).rows[0];
  await client.query("INSERT INTO public.registrations(registration_number,player_id,program_id,status,reviewed_by,reviewed_at,review_note) VALUES('STG-AUTH-REG-001',$1,$2,'diterima',$3,now(),'Provisioning akun uji oleh administrator')",[player.id,program.id,ids.owner]);
  // Validate actual backend login prerequisites and bcrypt before commit; no credentials sent by mail.
  const {rows}=await client.query("SELECT u.id,u.email,u.role,u.status,u.email_verified_at,u.password_hash,EXISTS(SELECT 1 FROM public.players p JOIN public.registrations r ON r.player_id=p.id WHERE p.user_id=u.id AND p.status='aktif' AND r.status='diterima') AS player_ready,EXISTS(SELECT 1 FROM public.coach_profiles c WHERE c.user_id=u.id AND c.registration_review_status='aktif') AS coach_ready FROM public.users u");
  if(rows.length!==3)throw new Error('Jumlah akun bukan tiga.');
  for(const d of credentials){const row=rows.find(r=>r.email===d.email&&r.role===d.role&&r.id===ids[d.role]);checkAccount(row);if(!await bcrypt.compare(d.password,row.password_hash))throw new Error('Validasi bcrypt gagal.');}
  await client.query("INSERT INTO public.audit_logs(actor_user_id,action,entity_type,entity_id,metadata) VALUES($1,'staging.accounts.reseed','users',$1,jsonb_build_object('account_count',3))",[ids.owner]);
  await client.query('COMMIT');committed=true;
  console.log('RESET BERHASIL: 3 akun aktif. Password sementara unik ditampilkan sekali. Simpan privat dan ganti setelah pengujian.');
  console.table(credentials.map(({role,email,password})=>({role,email,password})));
 }
}catch(error){
 if(started&&!committed)await client.query('ROLLBACK').catch(()=>{});
 // Never print connection strings or provider details.
 console.error('Reset tidak selesai:',error.code||error.message);process.exitCode=1;
}finally{if(client)await client.end().catch(()=>{});}
