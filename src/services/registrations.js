import {apiRequest} from './otp-contract.js'
import {getToken} from '../utils/auth.js'
const base=import.meta.env.VITE_API_URL
export const registrationsApiEnabled=Boolean(base)
const get=(path,auth=false)=>apiRequest(base,path,{method:'GET',token:auth?getToken():undefined})
const post=(path,body,auth=false)=>apiRequest(base,path,{body,token:auth?getToken():undefined})
export const programs=()=>get('/api/v1/programs').then(data=>{if(!Array.isArray(data.items))throw new Error('Respons program tidak valid.');return data})
export const submitRegistration=(f,programId)=>post('/api/v1/registrations',{full_name:f.nama,gender:f.jk,birth_date:f.tglLahir,birth_place:f.tempatLahir,school_name:f.sekolah,contact_email:f.email,contact_phone:f.wa,guardian_name:f.ortu,address:f.alamat,jersey_size:f.jersey,notes:f.catatan,program_id:programId})
const list=(kind,{limit=25,offset=0,status='',q='',sort='newest'}={},signal)=>{
 const params=new URLSearchParams({limit:String(limit),offset:String(offset),q,sort})
 if(status)params.set('status',status)
 return apiRequest(base,'/api/v1/owner/'+kind+'?'+params,{method:'GET',token:getToken(),signal}).then(data=>{if(!Array.isArray(data.items))throw new Error('Respons daftar tidak valid.');return data})
}
export const registrations=(options,signal)=>list('registrations',options,signal)
export const registrationDetail=id=>get('/api/v1/owner/registrations/'+encodeURIComponent(id),true)
export const reviewRegistration=(id,decision,note)=>post('/api/v1/owner/registrations/'+encodeURIComponent(id)+'/'+decision,{review_note:note},true)
export const invitePlayer=id=>post('/api/v1/owner/registrations/'+encodeURIComponent(id)+'/invite',{},true)

export const ownerPlayers=(options,signal)=>list('players',options,signal)
export const ownerPlayerDetail=id=>get('/api/v1/owner/players/'+encodeURIComponent(id),true)
export const changePlayerStatus=(id,status)=>apiRequest(base,'/api/v1/owner/players/'+encodeURIComponent(id)+'/status',{method:'PATCH',body:{status},token:getToken()})
