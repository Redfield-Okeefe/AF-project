import BrandLogo from '../../components/BrandLogo.jsx'
import { useEffect, useState } from 'react'
import PortalLayout from '../../components/PortalLayout.jsx'
import OwnerIcon from '../../components/OwnerIcon.jsx'
import { ambilAkun, useDb } from '../../services/db.js'
import { getUser, setSession } from '../../utils/auth.js'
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
  const [remoteError, setRemoteError] = useState('')
  useEffect(() => {
    if (!coachApiEnabled) return
    let live = true, busy = false
    const refresh = async () => {
      if (busy) return
      busy = true
      try {
        const r = await coachStatus()
        if (!live) return
        if (r.token) setSession(r.token, 'pelatih', r.user)
        setRemote(r.user); setRemoteError('')
      } catch (e) { if (live) { setRemote(null); setRemoteError(e.message) } }
      finally { busy = false }
    }
    refresh()
    const timer = setInterval(refresh, 5000)
    return () => { live = false; clearInterval(timer) }
  }, [])
  const akun = coachApiEnabled ? remote : ambilAkun(getUser()?.email || '')

  if (akun?.status === 'aktif') return <PortalLayout roleLabel="Pelatih" menu={menu} />

  if(coachApiEnabled&&!akun&&!remoteError)return <main className="wait-page bnr-coach-entry"><section className="bnr-coach-entry-card" role="status" aria-live="polite"><span className="bnr-coach-entry-mark" aria-hidden="true"><BrandLogo/><i/></span><h1>Memeriksa akun Anda</h1><p>Menyiapkan akses portal pelatih…</p></section></main>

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
