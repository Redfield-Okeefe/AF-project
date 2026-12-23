import { Link } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo.jsx'
import LoginNavigation from '../components/LoginNavigation.jsx'
import OwnerIcon from '../components/OwnerIcon.jsx'
import { SITE } from '../data/config.js'

// Urutan kartu: kiri pemain, tengah owner, kanan pelatih
const KARTU = [
  { to: '/login/pemain', ikon: 'jersey', judul: 'Pemain', deskripsi: 'Jadwal dan aktivitas latihan' },
  { to: '/login/owner', ikon: 'shield', judul: 'Owner', deskripsi: 'Kelola akademi dan laporan' },
  { to: '/login/pelatih', ikon: 'whistle', judul: 'Pelatih', deskripsi: 'Kelas, absensi, dan penilaian' },
]

export default function LoginPortal() {

  return (
    <div className="portal bnr-portal-v2">
      <LoginNavigation to="/" label="Beranda"/>
      <div className="portal-in">
        <div className="portal-logo">
          <BrandLogo className="logo-img big" />B.N.R <b>ACADEMY</b>
        </div>

        <div className="portal-heading"><h1>Selamat datang kembali</h1><p>Pilih peran untuk masuk ke akun Anda.</p></div>
        <div className="portal-cards">
          {KARTU.map(k => (
            <Link key={k.to} to={k.to} className="portal-card" data-role={k.judul.toLowerCase()}>
              <span className="portal-ico" aria-hidden="true"><OwnerIcon name={k.ikon} size={28} strokeWidth={1.7}/></span>
              <span className="portal-txt">
                <b>{k.judul}</b>
                <small>{k.deskripsi}</small>
              </span>
              <span className="portal-arr" aria-hidden="true"><OwnerIcon name="arrow" size={19}/></span>
            </Link>
          ))}
        </div>

        <p className="portal-foot">{SITE.name} Academy · Portal Login</p>
      </div>
    </div>
  )
}
