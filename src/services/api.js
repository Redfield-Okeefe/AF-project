import {coachLogin} from './coach.js'
import {apiRequest} from './otp-contract.js'
import {normalizeBackendOrigin,serverRole,validateLoginResponse} from './auth-contract.js'
const API_URL=normalizeBackendOrigin(import.meta.env.VITE_API_URL)
function requireBackend(){if(!API_URL)throw new Error('Backend belum dikonfigurasi. Isi VITE_API_URL dan jalankan ulang frontend.');return API_URL}
export async function loginUser(data){
 const base=requireBackend(),role=serverRole(data?.peran??data?.role);
 const email=String(data?.email??'').trim().toLowerCase();
 const password=data?.password;
 if(!role||!email||typeof password!=='string'||!password)throw new Error('Email, password, atau portal tidak valid.');
 const body={email,password,role};
 const result=role==='pelatih'?await coachLogin(body):await apiRequest(base,'/api/v1/auth/login',{body});
 return validateLoginResponse(result,role,email);
}
// Legacy endpoints remain server-only; no fake success.
export const registerPlayer=data=>apiRequest(requireBackend(),'/pendaftaran',{body:data})
export const confirmPayment=data=>apiRequest(requireBackend(),'/pembayaran',{body:data})
