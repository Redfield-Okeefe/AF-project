import test from 'node:test'
import assert from 'node:assert/strict'
import {programSchema,classSchema,sessionSchema,assessmentSchema,announcementSchema,newsSchema,biodataSchema,registrationSchema,accountSchema,loginSchema,resetSchema,otpSchema,formResolver} from '../src/utils/form-validation.js'

const day='2025-01-10', id='12345678-1234-1234-1234-123456789abc'
const program={name:'Junior',description:'',min_age_years:'7',max_age_years:'12',weekly_sessions:'3',display_fee:0}
const klass={name:'Kelas A',program_id:id,min_age_years:7,max_age_years:12,gender_category:'campuran',capacity:''}
const session={class_id:id,session_type:'latihan',title:'Latihan',session_date:day,start_time:'16:00',end_time:'18:00',venue:'Lapangan',notes:''}
const assessment={class_id:id,player_id:id,month:'2025-01',technique:1,physical:10,tactical:7,discipline:7,notes:''}
const announcement={target_class_id:'',title:'Info latihan',body:'Jadwal baru',category:'Info',audience:'semua',duration_days:'7',publish_at:''}
const news={judul:'Berita',ringkas:'Ringkasan',isi:'Isi berita',kategori:'Info',tanggal:day,status:'terbit',publish_at:'',gambar:''}
const bio={nama:'Nama Pemain',wa:'081234567890',tglLahir:'2012-01-01',alamat:'Alamat',ortu:'Nama Wali',sekolah:'SD',tempatLahir:'Jakarta'}
const registration={...bio,jk:'Laki-laki',email:'player@gmail.com',jersey:'M',catatan:'',programId:id}
const account={nama:'Nama Pemain',email:'player@gmail.com',password:'Password123',ulang:'Password123',invitation:'a'.repeat(43),wa:'081234567890',lisensi:''}
function rejection(schema,values,field){const r=schema.safeParse(values);assert.equal(r.success,false);assert.ok(r.error.issues.some(i=>i.path[0]===field),JSON.stringify(r.error.issues))}
test('program dan kelas menerima angka kosong opsional, menolak usia terbalik, negatif, dan kapasitas pecahan',()=>{
 assert.ok(programSchema.safeParse(program).success);assert.ok(classSchema.safeParse(klass).success)
 rejection(programSchema,{...program,min_age_years:15},'max_age_years')
 rejection(programSchema,{...program,weekly_sessions:15},'weekly_sessions')
 rejection(programSchema,{...program,display_fee:-1},'display_fee')
 rejection(classSchema,{...klass,capacity:'2.2'},'capacity')
 rejection(classSchema,{...klass,program_id:''},'program_id')
})
test('jadwal dan penilaian menolak tanggal palsu, akhir sebelum mulai, nilai pecahan dan bulan mendatang',()=>{
 assert.ok(sessionSchema.safeParse(session).success)
 rejection(sessionSchema,{...session,session_date:'2025-02-30'},'session_date')
 rejection(sessionSchema,{...session,end_time:'15:00'},'end_time')
 assert.ok(assessmentSchema.safeParse(assessment).success)
 rejection(assessmentSchema,{...assessment,technique:11},'technique')
 rejection(assessmentSchema,{...assessment,discipline:1.5},'discipline')
 rejection(assessmentSchema,{...assessment,month:'9999-12'},'month')
})
test('publikasi: spasi kosong, jadwal kedaluwarsa dan kelas wajib bagi pelatih ditolak',()=>{
 assert.ok(announcementSchema('owner','terbit').safeParse(announcement).success)
 rejection(announcementSchema('pelatih','terbit'),announcement,'target_class_id')
 rejection(announcementSchema('owner','terbit'),{...announcement,title:'  '},'title')
 rejection(announcementSchema('owner','terjadwal'),{...announcement,publish_at:'2020-01-01T12:00'},'publish_at')
 assert.ok(newsSchema.safeParse(news).success)
 rejection(newsSchema,{...news,gambar:'http://example.com/image.png'},'gambar')
 rejection(newsSchema,{...news,status:'terjadwal',publish_at:''},'publish_at')
})
test('biodata dan registrasi: nomor WA, tanggal lahir, program dan email mengikuti kontrak',()=>{
 assert.ok(biodataSchema.safeParse(bio).success)
 rejection(biodataSchema,{...bio,wa:'123'},'wa')
 rejection(biodataSchema,{...bio,tglLahir:'9999-01-01'},'tglLahir')
 assert.ok(registrationSchema(true).safeParse(registration).success)
 rejection(registrationSchema(true),{...registration,programId:''},'programId')
 rejection(registrationSchema(true),{...registration,wa:'12345678'},'wa')
})
test('akun: email, undangan, syarat password, byte UTF-8, nomor WhatsApp dan OTP',()=>{
 assert.ok(accountSchema({invitationRequired:true}).safeParse(account).success)
 rejection(accountSchema({invitationRequired:true}),{...account,invitation:'abc'},'invitation')
 rejection(accountSchema({coach:true}),{...account,wa:'123'},'wa')
 rejection(accountSchema({}),{...account,ulang:'Different1'},'ulang')
 rejection(accountSchema({}),{...account,password:'a1'+ 'é'.repeat(36)},'password')
 assert.ok(loginSchema.safeParse({email:'person@example.com',password:'old'}).success)
 rejection(loginSchema,{email:'not-email',password:'old'},'email')
 assert.ok(resetSchema.safeParse({password:'Password123',confirmation:'Password123',code:'123456'}).success)
 rejection(resetSchema,{password:'Password123',confirmation:'Different1',code:'123456'},'confirmation')
 assert.equal(otpSchema.safeParse('12345x').success,false)
})
test('RHF resolver memetakan pesan per field dan mempertahankan nilai asli untuk API lama', async()=>{
 const good=await formResolver(programSchema)(program);assert.deepEqual(good,{values:program,errors:{}})
 const bad=await formResolver(programSchema)({...program,name:' ',weekly_sessions:'99'});assert.deepEqual(bad.values,{});assert.ok(bad.errors.name.message);assert.ok(bad.errors.weekly_sessions.message)
})
