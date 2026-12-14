// Display-only categories: do not change server status or payment eligibility.
export const playerInvoiceFilters=[['lunas','Lunas'],['diterbitkan','Belum lunas'],['dibatalkan','Dibatalkan'],['menunggu','Menunggu verifikasi']]
export function playerInvoiceStatus(invoice){
 if(invoice.status==='lunas'||invoice.status==='dibatalkan')return invoice.status
 if(!['diterbitkan','sebagian'].includes(invoice.status))return null
 if(invoice.payments.some(p=>p.status==='menunggu'))return 'menunggu'
 return 'diterbitkan'
}
