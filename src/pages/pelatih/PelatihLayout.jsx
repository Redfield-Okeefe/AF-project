import PortalSessionState from '../../components/PortalSessionState.jsx'
import {sessionCheckMessage,sessionMustSignOut} from '../../utils/session-check.js'
import PortalEntryLoading from '../../components/PortalEntryLoading.jsx'
import { useEffect, useState } from 'react'
import PortalLayout from '../../components/PortalLayout.jsx'
import OwnerIcon from '../../components/OwnerIcon.jsx'
import { ambilAkun, useDb } from '../../services/db.js'
import { getUser, getToken, setSession, clearSession } from '../../utils/auth.js'
import LogoutConfirmation from '../../components/LogoutConfirmation.jsx'
import { coachApiEnabled, coachStatus } from '../../services/coach.js'

const menu = [
  { to: 'beranda', ownerIcon:'overview', icon: '🏠', label: 'Dashboard', title: 'Dashboard Pelatih', sub: 'Ringkasan kelas dan jadwal terdekat' },
  { to: 'jadwal', ownerIcon:'calendar', icon: '📅', label: 'Jadwal', title: 'Jadwal', sub: 'Atur jadwal latihan dan pertandingan' },
  { to: 'absensi', ownerIcon:'attendance', icon: '✅', label: 'Absensi', title: 'Absensi', sub: 'Catat kehadiran pemain tiap sesi' },
  { to: 'penilaian', ownerIcon:'trend', icon: '📈', label: 'Penilaian', title: 'Penilaian', sub: 'Nilai dan perkembangan pemain' },
  { to: 'pengumuman', ownerIcon:'megaphone', icon: '📢', label: 'Pengumuman', title: 'Pengumuman', sub: 'Kirim informasi kepada pemain' },
  { to: 'profil', ownerIcon:'user', icon: '👤', label: 'Profil', title: 'Profil Pelatih', sub: 'Data diri, foto, dan lisensi' },
]

const PESAN = {
  menunggu: ['clock', 'Menunggu persetujuan owner', 'Pendaftaranmu sudah kami terima. Portal pelatih akan terbuka otomatis setelah owner menyetujui akunmu. Halaman ini diperbarui sendiri.'],
  ditolak: ['warning', 'Pendaftaran ditolak', 'Owner belum dapat menyetujui pendaftaranmu.'],
  nonaktif: ['shield', 'Akun dinonaktifkan', 'Akunmu sedang dinonaktifkan oleh owner. Hubungi owner untuk mengaktifkannya kembali.'],
}

export default function PelatihLayout() {
  useDb() // status berubah otomatis saat owner menyetujui
  const [logoutOpen,setLogoutOpen]=useState(false)
  const [remote, setRemote] = useState(null)
  const [remoteError, setRemoteError] = useState(''),[expired,setExpired]=useState(false),[revision,setRevision]=useState(0)
  useEffect(() => {
    if (!coachApiEnabled) return
    let live = true, busy = false, terminal=false, controller=null
    const refresh = async () => {
      if (busy||terminal) return
      busy = true
      const token=getToken();controller=new AbortController()
      const deadline=setTimeout(()=>controller.abort(),12000)
      try {
        const r = await coachStatus(controller.signal)
        if (!live||getToken()!==token) return
        if(r.user?.role!=='pelatih'||!r.user?.status)throw new Error('Invalid coach session response')
        if (r.token) setSession(r.token, 'pelatih', r.user)
        setRemote(r.user); setRemoteError('')
      } catch (e) { if (live&&getToken()===token) { setRemote(null);setRemoteError(sessionCheckMessage(e,controller.signal.aborted));if(sessionMustSignOut(e)){terminal=true;setExpired(true);clearSession()} } }
      finally { clearTimeout(deadline);busy = false;controller=null }
    }
    refresh()
    const timer = setInterval(refresh, 5000)
    return () => { live = false; clearInterval(timer);controller?.abort() }
  }, [revision])
  const akun = coachApiEnabled ? remote : ambilAkun(getUser()?.email || '')

  if(expired)return <PortalSessionState role="pelatih" expired/>
  if(coachApiEnabled&&remoteError)return <PortalSessionState role="pelatih" message={remoteError} onRetry={()=>{setRemoteError('');setRevision(v=>v+1)}}/>
  if (akun?.status === 'aktif') return <PortalLayout roleLabel="Pelatih" menu={menu} />

  if(coachApiEnabled&&!akun&&!remoteError)return <PortalEntryLoading roleLabel="Pelatih"/>

  const [ikon, judul, isi] = akun ? PESAN[akun.status] || PESAN.menunggu : ['user', 'Akun tidak ditemukan', 'Silakan login ulang atau daftar sebagai pelatih.']
  return (
    <div className="wait-page">
      <div className="card">
        <div className="wait-ikon"><OwnerIcon name={ikon} size={34}/></div>
        <h2>{judul}</h2>
        <p className="mut">{isi}</p>
        {akun?.status === 'ditolak' && akun.alasan && <div className="alert err">Alasan: {akun.alasan}</div>}
        {coachApiEnabled && !akun && <p className="mut">{remoteError || 'Memeriksa status akun...'}</p>}
        {akun && <p className="mut small">Terdaftar sebagai <b>{akun.nama}</b> ({akun.email})</p>}
        <button type="button" className="abtn ghost" aria-haspopup="dialog" onClick={()=>setLogoutOpen(true)}>Keluar</button>
        {logoutOpen&&<LogoutConfirmation roleLabel="Pelatih" apiEnabled={coachApiEnabled} onDismiss={()=>setLogoutOpen(false)}/>}
      </div>
    </div>
  )
}
