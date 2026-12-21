// Shared client-side rules. Server-side authorization, DB constraints and
// validation remain authoritative; the resolver does not transform API payloads.
import {z} from 'zod'
import {scheduleError,wibLocal} from './content-schedule.js'
import {validOtpEmail,validInvitation} from '../services/otp-contract.js'

const required=(label,min,max)=>z.string().refine(v=>v.trim().length>=min&&v.trim().length<=max&&!v.includes('\0'),{message:label+' harus '+min+'–'+max+' karakter.'})
const optional=(label,max)=>z.string().nullish().refine(v=>v==null||(v.trim().length<=max&&!v.includes('\0')),{message:label+' maksimal '+max+' karakter.'})
const choice=(label,items)=>z.any().refine(v=>items.includes(v),{message:label+' tidak valid.'})
const id=label=>required(label,1,128)
const int=(label,min,max,empty=true)=>z.any().refine(v=>(empty&&(v===''||v==null))||((typeof v==='number'||typeof v==='string'&&v.trim()!=='')&&Number.isSafeInteger(Number(v))&&Number(v)>=min&&Number(v)<=max),{message:label+' harus bilangan bulat '+min+'–'+max+'.'})
const has=v=>v!==''&&v!=null
const issue=(ctx,key,message)=>ctx.addIssue({code:'custom',path:[key],message})
const range=(v,ctx)=>{if(has(v.min_age_years)&&has(v.max_age_years)&&Number(v.min_age_years)>Number(v.max_age_years))issue(ctx,'max_age_years','Usia maksimum tidak boleh lebih kecil dari usia minimum.')}
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!v.startsWith('0000')&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v
const date=label=>z.string().refine(validDate,{message:label+' tidak valid.'})
const today=()=>wibLocal().slice(0,10)
const birthDate=z.string().refine(v=>validDate(v)&&v<=today()&&(Number(today().slice(0,4))-Number(v.slice(0,4))-(today().slice(5)<v.slice(5)?1:0))<=120,{message:'Tanggal lahir tidak valid atau di luar rentang yang wajar.'})
const time=label=>z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/,{message:label+' harus HH:mm.'})
const email=z.string().refine(v=>v.trim().length<=255&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),{message:'Format email tidak valid.'})
const wa=v=>/^(\+62|62|0)8[0-9]{7,12}$/.test(v.replace(/[\s-]/g,''))
const registrationWa=v=>{let p=v.trim().replace(/[\s()-]/g,'').replace(/^\+/,'');if(p.startsWith('0'))p='62'+p.slice(1);return v.trim().length>=8&&v.trim().length<=25&&/^62[1-9]\d{7,12}$/.test(p)}
const waMessage='Nomor WhatsApp tidak valid (contoh: 081234567890).'
const ageFields={min_age_years:int('Usia minimum',0,99),max_age_years:int('Usia maksimum',0,99)}
export const programSchema=z.object({name:required('Nama program',2,100),description:optional('Deskripsi',2000),...ageFields,weekly_sessions:int('Sesi per minggu',0,14),display_fee:int('Biaya',0,Number.MAX_SAFE_INTEGER)}).superRefine(range)
export const classSchema=z.object({name:required('Nama kelas',2,80),program_id:id('Program'),...ageFields,gender_category:choice('Kategori',['campuran','putra','putri']),capacity:int('Kapasitas',1,10000)}).superRefine(range)
export const sessionSchema=z.object({class_id:id('Kelas'),session_type:choice('Jenis sesi',['latihan','pertandingan']),title:required('Judul',1,150),session_date:date('Tanggal'),start_time:time('Jam mulai'),end_time:time('Jam selesai'),venue:required('Lokasi',1,150),notes:optional('Catatan',2000)}).superRefine((v,ctx)=>{if(v.end_time<=v.start_time)issue(ctx,'end_time','Jam selesai harus setelah jam mulai.')})
const score=label=>z.number().int({message:label+' harus bilangan bulat.'}).min(1,{message:label+' minimal 1.'}).max(10,{message:label+' maksimal 10.'})
export const assessmentSchema=z.object({class_id:id('Kelas'),player_id:id('Pemain'),month:z.string().refine(v=>validDate(v+'-01')&&v<=today().slice(0,7),{message:'Bulan penilaian tidak valid atau mendatang.'}),technique:score('Teknik'),physical:score('Fisik'),tactical:score('Taktik'),discipline:score('Disiplin'),notes:optional('Catatan',500)})
export const announcementSchema=(role,mode)=>z.object({target_class_id:role==='pelatih'?id('Kelas tujuan'):optional('Kelas tujuan',128),title:required('Judul',1,150),body:required('Isi pengumuman',1,6000),category:required('Kategori',1,30),audience:choice('Audiens',['semua','pemain','pelatih']),duration_days:choice('Durasi',['',1,3,7,14,30,'1','3','7','14','30']),publish_at:optional('Jadwal',16)}).superRefine((v,ctx)=>{if(role==='owner'&&mode==='terjadwal'){const e=scheduleError(v.publish_at);if(e)issue(ctx,'publish_at',e)}})
export const newsSchema=z.object({judul:required('Judul',1,140),ringkas:required('Ringkasan',1,220),isi:required('Isi berita',1,30000),kategori:required('Kategori',1,40),tanggal:z.string(),status:choice('Status',['belum_terbit','terbit','terjadwal']),publish_at:optional('Jadwal',16),gambar:z.string().refine(v=>!v||v.startsWith('data:image/')||/^https:\/\/[^\s]+$/i.test(v),{message:'Tautan gambar harus menggunakan HTTPS atau unggah gambar dari perangkat.'})}).superRefine((v,ctx)=>{if(v.status==='terjadwal'){const e=scheduleError(v.publish_at);if(e)issue(ctx,'publish_at',e)}else if(!validDate(v.tanggal)||v.tanggal>today())issue(ctx,'tanggal','Tanggal berita tidak valid atau mendatang.')})
export const biodataSchema=z.object({nama:required('Nama',3,80),wa:z.string().refine(v=>!v.trim()||wa(v),{message:waMessage}),tglLahir:z.string().refine(v=>!v||birthDate.safeParse(v).success,{message:'Tanggal lahir tidak valid atau di masa depan.'}),alamat:optional('Alamat',250),ortu:optional('Nama wali',80),sekolah:optional('Asal sekolah',80),tempatLahir:optional('Tempat lahir',60)})
export const registrationSchema=(remote,local=false)=>z.object({nama:required('Nama pemain',2,100),jk:choice('Jenis kelamin',['Laki-laki','Perempuan']),tglLahir:birthDate,tempatLahir:required('Tempat lahir',1,100),sekolah:required('Asal sekolah',1,150),email:remote?email.refine(v=>validOtpEmail(v,local),{message:'Untuk aktivasi akun gunakan Gmail atau dummy .test pada development.'}):email,wa:z.string().refine(registrationWa,{message:waMessage}),ortu:required('Nama wali',2,100),alamat:required('Alamat',5,1000),jersey:choice('Ukuran jersey',['XS','S','M','L','XL']),catatan:optional('Catatan',1000),...(remote?{programId:id('Program')}:{})})
const password=z.string().refine(v=>v.length>=8&&/[A-Za-z]/.test(v)&&/\d/.test(v)&&new TextEncoder().encode(v).length<=72&&!v.includes('\0'),{message:'Password minimal 8 karakter, huruf dan angka, maksimal 72 byte UTF-8.'})
export const loginSchema=z.object({email,password:z.string().min(1,{message:'Password wajib diisi.'})})
export const resetEmailSchema=z.object({email})
export const otpSchema=z.string().regex(/^\d{6}$/,{message:'Masukkan 6 angka kode OTP.'})
export const resetSchema=z.object({password,confirmation:z.string(),code:otpSchema}).superRefine((v,ctx)=>{if(v.password!==v.confirmation)issue(ctx,'confirmation','Konfirmasi password tidak sama.')})
export const accountSchema=({coach=false,invitationRequired=false,local=false}={})=>z.object({nama:required('Nama lengkap',3,120),email:email.refine(v=>validOtpEmail(v,local),{message:local?'Gunakan Gmail atau email dummy .test.':'Gunakan alamat Gmail pribadi.'}),password,ulang:z.string(),...(coach?{wa:z.string().refine(wa,{message:waMessage}),lisensi:optional('Lisensi',60)}:{}),...(invitationRequired?{invitation:z.string().refine(validInvitation,{message:'Masukkan kode undangan aktivasi dari Owner (43 karakter).'})}:{})}).superRefine((v,ctx)=>{if(v.password!==v.ulang)issue(ctx,'ulang','Konfirmasi password tidak sama.')})
export function formResolver(schema){
 return values=>{
  const result=schema.safeParse(values)
  if(result.success)return {values,errors:{}}
  const errors={}
  for(const i of result.error.issues){const field=i.path[0]||'root';if(!Object.hasOwn(errors,field))errors[field]={type:i.code,message:i.message}}
  return {values:{},errors}
 }
}
