const zone='Asia/Jakarta'
export function playerDate(day,opts={day:'numeric',month:'long',year:'numeric'}){
 if(!day)return '—'
 const date=new Date(String(day).slice(0,10)+'T12:00:00+07:00')
 return Number.isNaN(date.getTime())?'—':new Intl.DateTimeFormat('id-ID',{timeZone:zone,...opts}).format(date)
}
export const playerMonth=month=>playerDate(month+'-01',{month:'long',year:'numeric'})
export const playerTime=v=>String(v||'').slice(0,5)
export const scoreFields=[['technique','Teknik'],['physical','Fisik'],['tactical','Taktik'],['discipline','Disiplin']]
export const scoreAverage=a=>scoreFields.reduce((n,[key])=>n+Number(a[key]),0)/scoreFields.length
export function attendanceTotals(items){const totals={hadir:0,izin:0,sakit:0,alpa:0,unrecorded:0};for(const {status} of items){if(['hadir','izin','sakit','alpa'].includes(status))totals[status]++;else totals.unrecorded++}const recorded=totals.hadir+totals.izin+totals.sakit+totals.alpa;return {...totals,recorded,percentage:recorded?Math.round(totals.hadir/recorded*100):null}}
