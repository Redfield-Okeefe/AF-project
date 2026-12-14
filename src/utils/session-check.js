// A network failure never proves that a session is invalid.
export const sessionMustSignOut=e=>e?.status===401||e?.status===403
export function sessionCheckMessage(e,timedOut=false){
 if(sessionMustSignOut(e))return 'Sesi Anda tidak lagi berlaku. Silakan masuk kembali.'
 if(timedOut||e?.name==='AbortError')return 'Pemeriksaan sesi belum selesai. Silakan coba lagi.'
 if(e?.status===429)return 'Terlalu banyak percobaan. Tunggu sebentar sebelum mencoba lagi.'
 return 'Akses akun belum dapat diperiksa. Pastikan koneksi Anda stabil, lalu coba lagi.'
}
