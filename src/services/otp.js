import {createOtpApi,validOtpEmail,validInvitation,normalizeEmail} from './otp-contract.js'
import {normalizeBackendOrigin} from './auth-contract.js'
export {normalizeEmail,GMAIL_RE,validInvitation} from './otp-contract.js'
const API_URL=normalizeBackendOrigin(import.meta.env.VITE_API_URL)
export const otpApiEnabled=Boolean(API_URL)
export const localOtpApi=otpApiEnabled&&/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(API_URL)&&import.meta.env.DEV
export const isOtpEmail=email=>validOtpEmail(email,localOtpApi)
export const OTP_LENGTH=6
function api(){if(!API_URL)throw new Error('Backend belum dikonfigurasi.');return createOtpApi(API_URL)}
export async function requestOtp({email,nama,peran,invitation_token}){
 email=normalizeEmail(email);
 if(!isOtpEmail(email))throw new Error(localOtpApi?'Gunakan Gmail atau email dummy .test.':'Gunakan alamat Gmail pribadi.');
 if(peran!=='pelatih'&&!validInvitation(invitation_token))throw new Error('Kode undangan wajib diisi (43 karakter).');
 return api().request({email,nama,peran,invitation_token});
}
export async function verifyOtp(data){
 if(!/^\d{6}$/.test(data.code))throw new Error('Masukkan 6 angka kode OTP.');
 return api().verify({...data,email:normalizeEmail(data.email)});
}
