// datetime-local values are always interpreted as WIB, regardless of device timezone.
export function wibLocal(now=Date.now()){
 return new Date(now+7*3600000).toISOString().slice(0,16)
}
export function scheduleError(value,now=Date.now()){
 if(!value)return 'Pilih tanggal dan jam publikasi (WIB).'
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))return 'Tanggal atau jam publikasi tidak valid.'
 const ms=Date.parse(value+':00+07:00')
 if(!Number.isFinite(ms)||wibLocal(ms)!==value)return 'Tanggal atau jam publikasi tidak valid.'
 if(ms<=now)return 'Jadwal harus lebih lambat dari waktu sekarang.'
 if(ms>now+366*86400000)return 'Jadwal maksimal satu tahun ke depan.'
 return ''
}
