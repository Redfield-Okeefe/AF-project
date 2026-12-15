import {useConfirm} from '../../components/ActionConfirmation.jsx'
import PortalSearchInput from '../../components/PortalSearchInput.jsx'
import LoadingState from '../../components/LoadingState.jsx'
import {Link} from 'react-router-dom'
import { useEffect, useState } from 'react'
import { coachApiEnabled, ownerCoaches, ownerReviewCoach } from '../../services/coach.js'
import Reveal from '../../components/Reveal.jsx'
import OwnerPageHeading from '../../components/OwnerPageHeading.jsx'
import OwnerIcon from '../../components/OwnerIcon.jsx'
import { daftarPelatih, kelasPelatih, setStatusAkun, useDb } from '../../services/db.js'
import { fmtTanggal } from '../../utils/format.js'
import { useToast } from '../../utils/useToast.jsx'

const PILL = { aktif: 'ok', menunggu: 'warn', ditolak: 'err', nonaktif: 'mut' }

export default function Pelatih() {
 const confirm=useConfirm()
  useDb()
  const [toast, info] = useToast()
  const [remote, setRemote] = useState([])
  const [remoteError, setRemoteError] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading,setLoading]=useState(coachApiEnabled),[query,setQuery]=useState(''),[filter,setFilter]=useState('')
  useEffect(() => {
    if (!coachApiEnabled) return
    let live = true
    ownerCoaches().then(r => { if (live) setRemote(r.coaches) }).catch(e => { if (live) setRemoteError(e.message) }).finally(()=>{if(live)setLoading(false)})
    return () => { live = false }
  }, [])
  const semua = coachApiEnabled ? remote : daftarPelatih()
  const change = async (p, status, alasan = '') => {
    if (!coachApiEnabled) { setStatusAkun(p.email, status, alasan); return true }
    if (busy) return false
    setBusy(true)
    try {
      const r = await ownerReviewCoach(p.id, status, alasan)
      setRemote(prev => prev.map(x => x.id === p.id ? r.user : x)); setRemoteError(''); return true
    } catch (e) { setRemoteError(e.message); return false }
    finally { setBusy(false) }
  }
  const visible=semua.filter(p=>(!filter||p.status===filter)&&[p.nama,p.email].some(v=>String(v||'').toLowerCase().includes(query.toLowerCase())))
  const menunggu = visible.filter((p) => p.status === 'menunggu')
  const lain = visible.filter((p) => p.status !== 'menunggu')

  const setuju = async (p) => { if (busy||!await confirm(`Setujui pendaftaran ${p.nama}?`,{title:'Setujui pendaftaran pelatih?',positive:true}))return; if (await change(p, 'aktif')) info(`${p.nama} disetujui ✓`) }
  const tolak = async (p) => {
    const alasan = window.prompt(`Alasan menolak ${p.nama}? (akan terlihat oleh pelatih)`)
    if (alasan === null) return
    if (!alasan.trim()) return info('Alasan penolakan wajib diisi')
    if (!await confirm('Tolak pendaftaran '+p.nama+'?')) return
    if (await change(p, 'ditolak', alasan.trim())) info('Pendaftaran ditolak')
  }
  const ubah = async (p, status) => {
    if (!await confirm(status==='nonaktif'?`Nonaktifkan ${p.nama}? Ia tidak bisa membuka portal pelatih.`:`Aktifkan kembali ${p.nama}?`)) return
    if (await change(p, status)) info(status === 'aktif' ? `${p.nama} diaktifkan` : `${p.nama} dinonaktifkan`)
  }

  return (
    <div className="view active adm owner-admin-page owner-people-refined">
      <OwnerPageHeading icon="coaches" title="Manajemen pelatih" description="Tinjau pendaftaran pelatih dan kelola status mengajar." meta={`${semua.length} total pelatih`}/>
      <div className="owner-content-summary">{[['Total',semua.length],['Aktif',semua.filter(p=>p.status==='aktif').length],['Menunggu',semua.filter(p=>p.status==='menunggu').length]].map(([label,value])=><div key={label}><span>{label}</span><strong>{loading?'—':value}</strong></div>)}</div><div className="owner-content-filters"><PortalSearchInput type="search" placeholder="Cari pelatih..." aria-label="Cari pelatih" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Status pelatih" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Semua status</option>{['aktif','menunggu','ditolak','nonaktif'].map(s=><option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select></div>
      {loading&&<LoadingState label="Menyiapkan daftar pelatih…"/>}
      {remoteError && <div className="alert err">{remoteError}</div>}
      <div className="owner-page-section-title"><div><h3>Menunggu persetujuan</h3><p>Pendaftar yang membutuhkan keputusan Owner</p></div><span className="owner-counter">{menunggu.length} menunggu</span></div>
      {!loading && menunggu.length === 0 && <div className="card"><p className="mut">Tidak ada pendaftar baru.</p></div>}
      {menunggu.map((p) => (
        <Reveal key={p.email} anim="left" className="card adm-row">
          <div className="adm-info">
            <span className="owner-list-kicker"><OwnerIcon name="clock" size={14}/> Menunggu ditinjau</span><b>{p.nama}</b>
            <small className="mut">{p.email} · {p.wa || 'WA belum diisi'}</small>
            <small className="mut">Lisensi: {p.lisensi || '–'} · Mendaftar {fmtTanggal(p.dibuat.slice(0, 10))}</small>
          </div>
          <div className="adm-btns">
            <button type="button" disabled={busy} className="abtn success academy-success" onClick={() => setuju(p)}>Setujui</button>
            <button type="button" disabled={busy} className="abtn danger" onClick={() => tolak(p)}>Tolak</button>
          </div>
        </Reveal>
      ))}

      <div className="owner-page-section-title"><div><h3>Daftar pelatih</h3><p>Status akun dan penempatan kelas</p></div><span className="owner-counter">{lain.length} pelatih</span></div>
      {!loading && lain.length === 0 && <div className="card"><p className="mut">Belum ada pelatih.</p></div>}
      {lain.map((p) => {
        const kls = coachApiEnabled ? [] : kelasPelatih(p.email)
        return (
          <div key={p.email} className="card adm-row">
            <div className="adm-info">
              <div className="bnr-person-title"><b>{p.nama}</b><span className={'bnr-status '+(p.status==='aktif'?'is-active':p.status==='ditolak'?'is-negative':p.status==='menunggu'?'is-pending':'is-neutral')}>{p.status==='aktif'?'Aktif':p.status==='ditolak'?'Ditolak':p.status==='nonaktif'?'Nonaktif':p.status}</span></div>
              <small className="mut">{p.email} · {p.wa || '–'} · Lisensi: {p.lisensi || '–'}</small>
              <small className="mut">Kelas: {kls.length ? kls.map((k) => k.nama).join(', ') : coachApiEnabled ? 'Lihat penugasan di Akademi & Kelas' : 'Belum ditugaskan'}</small>
              {p.status === 'ditolak' && p.alasan && <small className="mut">Alasan: {p.alasan}</small>}
            </div>
            <div className="adm-btns">
              {coachApiEnabled&&p.status==='aktif'&&<Link className="abtn academy-edit" to="/owner/akademi">Atur penugasan</Link>}
              {p.status === 'aktif'
                ? <button type="button" disabled={busy} className="abtn danger" onClick={() => ubah(p, 'nonaktif')}>Nonaktifkan</button>
                : <button type="button" disabled={busy} className="abtn success academy-success" onClick={() => ubah(p, 'aktif')}>{p.status === 'ditolak' ? 'Setujui' : 'Aktifkan'}</button>}
            </div>
          </div>
        )
      })}
      {toast}
    </div>
  )
}
