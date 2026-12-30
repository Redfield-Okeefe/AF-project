const validPhoto = p => p && p.id != null && typeof p.img === 'string' && /^(https?:\/\/|data:image\/|blob:|\/)/i.test(p.img)
export function resolveGallery(uploaded=[],examples=[]) {
  const real=Array.isArray(uploaded)?uploaded.filter(validPhoto):[]
  const fallback=Array.isArray(examples)?examples.filter(validPhoto):[]
  const items=(real.length?real:fallback).map(p=>({...p, title:p.title||'Kegiatan akademi', alt:p.alt||p.title||'Foto kegiatan', description:p.description||(real.length?'Dokumentasi B.N.R Academy':'Foto ilustrasi')}))
  return {items,illustrative:!real.length}
}
export function heroPhotos(items=[],limit=12) {
  const seen=new Set()
  return items.filter(p=>validPhoto(p)&&!seen.has(p.img)&&seen.add(p.img)).slice(0,limit).map(p=>({...p,img:p.pexelsId?p.img.replace(/([?&]w=)\d+/,(match,prefix)=>prefix+'480'):p.img}))
}
export function programDetails(p) {
  const result=[]
  const has=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))
  if(has(p.min_age_years)&&has(p.max_age_years))result.push(p.min_age_years===p.max_age_years?p.min_age_years+' tahun':p.min_age_years+'–'+p.max_age_years+' tahun')
  if(has(p.weekly_sessions)&&Number(p.weekly_sessions)>0)result.push(p.weekly_sessions+'x / minggu')
  return result
}
export function officialContacts(site) {
  const out=[]
  if(/^62\d{8,13}$/.test(site.waNumber||'')&&site.waNumber!=='6281234567890')out.push({label:'WhatsApp',href:'https://wa.me/'+site.waNumber+'?text='+encodeURIComponent(site.waMessage||'Halo BNR Academy'),detail:'Hubungi admin akademi'})
  try {
    const url=new URL(site.instagramUrl)
    if(url.protocol==='https:'&&['instagram.com','www.instagram.com'].includes(url.hostname)&&/^\/[\w.]+\/?$/.test(url.pathname)&&!['/username_anda','/arenafutsal.academy'].includes(url.pathname.replace(/\/$/,'')))out.push({label:'Instagram',href:url.href,detail:'@'+url.pathname.replace(/^\/|\/$/g,'')})
  } catch {}
  return out
}
export function publicTitle(path) {
  const titles={'/':'Beranda','/pendaftaran':'Pendaftaran Pemain','/pembayaran':'Status Pendaftaran','/gallery':'Galeri','/berita':'Berita & Artikel','/contact':'Kontak','/daftar-akun':'Aktivasi Akun','/login':'Portal Masuk'}
  const title=titles[path]||(path.startsWith('/berita/')?'Artikel':path.startsWith('/login/')?'Masuk':path.startsWith('/lupa-password/')?'Lupa Password':'Portal Akademi')
  return title+' — B.N.R Futsal Academy'
}

// A full identical copy of each column makes the CSS loop seamless.
export function heroColumns(items=[],count=4,rows=8) {
  const photos=heroPhotos(items,12)
  if(!photos.length)return []
  return Array.from({length:count},(_,col)=>{
    const source=photos.filter((_,i)=>i%count===col)
    const pool=source.length?source:photos
    return Array.from({length:rows},(_,i)=>pool[(i+col)%pool.length])
  })
}

// Only explicitly approved editorial profiles, never private user/account data.
export function publicCoachProfiles(profiles=[]) {
  if(!Array.isArray(profiles))return []
  const clean=v=>typeof v==='string'?v.trim():''
  const seen=new Set()
  return profiles.filter(p=>p?.published===true&&p.id!=null&&clean(p.name)&&!seen.has(String(p.id))&&seen.add(String(p.id))).map(p=>({id:String(p.id),name:clean(p.name),role:clean(p.role),license:clean(p.license),bio:clean(p.bio),photo:/^(https:\/\/|\/(?!\/))/i.test(clean(p.photo))?clean(p.photo):''}))
}
