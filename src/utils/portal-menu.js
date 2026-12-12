// Navigation only: group existing routes without changing authorization or URLs.
const groups={
 owner:[['Ringkasan',['dashboard']],['Akademi',['pelatih','pemain','akademi','penilaian']],['Keuangan',['keuangan']],['Konten',['pengumuman','berita','media']],['Sistem',['pengaturan']]],
 pelatih:[['Ringkasan',['beranda']],['Latihan',['jadwal','absensi','penilaian']],['Komunikasi',['pengumuman']],['Akun',['profil']]],
 pemain:[['Ringkasan',['ringkasan']],['Latihan',['jadwal','kehadiran','penilaian']],['Informasi',['pengumuman','bayar']],['Akun',['biodata']]]
}
export function groupPortalMenu(menu,role){
 const seen=new Set(),result=[]
 for(const [label,keys] of groups[String(role).toLowerCase()]||[]){
  const items=keys.map(key=>menu.find(item=>item.to===key)).filter(Boolean)
  if(items.length){result.push({label,items});items.forEach(item=>seen.add(item.to))}
 }
 const other=menu.filter(item=>!seen.has(item.to))
 if(other.length)result.push({label:'Lainnya',items:other})
 return result
}
