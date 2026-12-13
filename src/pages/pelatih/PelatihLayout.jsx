import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PortalLayout from '../../components/PortalLayout.jsx'
import SessionWait from '../../components/SessionWait.jsx'
import { ambilAkun, useDb } from '../../services/db.js'
import { clearSession, getUser, setSession } from '../../utils/auth.js'
import { logoutAccount } from '../../services/accountSecurity.js'
import { coachApiEnabled, coachStatus } from '../../services/coach.js'

const menu = [
  { to: 'beranda', ownerIcon:'overview', icon: '🏠', label: 'Dashboard', title: 'Dashboard Pelatih', sub: 'Ringkasan kelas dan jadwal terdekat' },
  { to: 'jadwal', ownerIcon:'calendar', icon: '📅', label: 'Jadwal', title: 'Jadwal', sub: 'Atur jadwal latihan dan pertandingan' },
  { to: 'absensi', ownerIcon:'check', icon: '✅', label: 'Absensi', title: 'Absensi', sub: 'Catat kehadiran pemain tiap sesi' },
  { to: 'penilaian', ownerIcon:'trend', icon: '📈', label: 'Penilaian', title: 'Penilaian', sub: 'Nilai dan perkembangan pemain' },
  { to: 'pengumuman', ownerIcon:'news', icon: '📢', label: 'Pengumuman', title: 'Pengumuman', sub: 'Kirim kabar ke pemain dan orang tua' },
  { to: 'profil', ownerIcon:'user', icon: '👤', label: 'Profil', title: 'Profil Pelatih', sub: 'Data diri, foto, dan lisensi' },
]

export default function PelatihLayout() {
  useDb() // status berubah otomatis saat owner menyetujui
  const nav = useNavigate()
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

  const keluar = async () => { if(coachApiEnabled) {try{await logoutAccount()}catch(e){if(e.status!==401)window.alert('Server tidak dapat mencabut seluruh sesi. Sesi browser ini akan diakhiri.')}} clearSession(); nav('/') }
  const status = akun ? ({menunggu:'pending',ditolak:'rejected',nonaktif:'disabled'}[akun.status]||'pending') : coachApiEnabled ? (remoteError?'error':'checking') : 'missing'
  return <SessionWait status={status} account={akun} error={remoteError} onExit={keluar}/>
}
