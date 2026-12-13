import { useEffect } from 'react'
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import { ThemeProvider } from './hooks/useTheme.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Register from './pages/Register.jsx'
import Payment from './pages/Payment.jsx'
import News from './pages/News.jsx'
import NewsDetail from './pages/NewsDetail.jsx'
import RoleRoute from './components/RoleRoute.jsx'
import SessionWait from './components/SessionWait.jsx'
import {Link,useSearchParams} from 'react-router-dom'
import Gallery from './pages/Gallery.jsx'
import Contact from './pages/Contact.jsx'
import Login from './pages/Login.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'
import LoginPortal from './pages/LoginPortal.jsx'
import RegisterAkun from './pages/RegisterAkun.jsx'
import DashboardLayout from './pages/dashboard/DashboardLayout.jsx'
import Biodata from './pages/dashboard/Biodata.jsx'
import PemainRingkasan from './pages/dashboard/Ringkasan.jsx'
import Jadwal from './pages/dashboard/Jadwal.jsx'
import Pengumuman from './pages/dashboard/Pengumuman.jsx'
import Bayar from './pages/dashboard/Bayar.jsx'
import PelatihLayout from './pages/pelatih/PelatihLayout.jsx'
import PelatihBeranda from './pages/pelatih/Beranda.jsx'
import PelatihJadwal from './pages/pelatih/Jadwal.jsx'
import PelatihAbsensi from './pages/pelatih/Absensi.jsx'
import PelatihPenilaian from './pages/pelatih/Penilaian.jsx'
import PelatihPengumuman from './pages/pelatih/Pengumuman.jsx'
import PelatihProfil from './pages/pelatih/Profil.jsx'
import OwnerLayout from './pages/owner/OwnerLayout.jsx'
import OwnerRingkasan from './pages/owner/Ringkasan.jsx'
import OwnerPelatih from './pages/owner/Pelatih.jsx'
import OwnerPemain from './pages/owner/Pemain.jsx'
import OwnerKeuangan from './pages/owner/Keuangan.jsx'
import OwnerBerita from './pages/owner/Berita.jsx'
import OwnerPengaturan from './pages/owner/Pengaturan.jsx'
import OwnerMedia from './pages/owner/Media.jsx'
import {OwnerOperations} from './pages/academy/Operations.jsx'
import {AttendancePage} from './pages/academy/Sessions.jsx'
import {academyApiEnabled,academyDesignEnabled,academyWorkspaceEnabled} from './services/academy.js'
import {setSession} from './utils/auth.js'
import {useNavigate} from 'react-router-dom'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function PublicLayout() {
  return (
    <>
      <Navbar />
      <main className="page"><Outlet /></main>
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="pendaftaran" element={<Register />} />
          <Route path="pembayaran" element={<Payment />} />
          <Route path="berita" element={<News />} />
          <Route path="berita/:slug" element={<NewsDetail />} />
          <Route path="gallery" element={<Gallery />} />
          <Route path="contact" element={<Contact />} />
          <Route path="login/:peran" element={<Login />} />
          <Route path="lupa-password/:peran" element={<ForgotPassword />} />
          <Route path="daftar-akun" element={<RegisterAkun />} />
        </Route>

        <Route path="login" element={<LoginPortal />} />
        {academyDesignEnabled&&<><Route path="design/akademi" element={<DesignEntry/>}/><Route path="design/menunggu" element={<WaitPreview/>}/></>}

        <Route path="dashboard" element={<RoleRoute role="player"><DashboardLayout /></RoleRoute>}>
          <Route index element={<Navigate to="ringkasan" replace />} />
          <Route path="ringkasan" element={<PemainRingkasan />} />
          <Route path="biodata" element={<Biodata />} />
          <Route path="jadwal" element={<Jadwal />} />
          <Route path="pengumuman" element={<Pengumuman />} />
          <Route path="bayar" element={<Bayar />} />
          {academyApiEnabled&&<Route path="kehadiran" element={<AttendancePage/>}/>}
        </Route>

        <Route path="pelatih" element={<RoleRoute role="pelatih"><PelatihLayout /></RoleRoute>}>
          <Route index element={<Navigate to="beranda" replace />} />
          <Route path="beranda" element={<PelatihBeranda />} />
          <Route path="jadwal" element={<PelatihJadwal />} />
          <Route path="absensi" element={<PelatihAbsensi />} />
          <Route path="penilaian" element={<PelatihPenilaian />} />
          <Route path="pengumuman" element={<PelatihPengumuman />} />
          <Route path="profil" element={<PelatihProfil />} />
        </Route>

        <Route path="owner" element={<RoleRoute role="owner"><OwnerLayout /></RoleRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<OwnerRingkasan />} />
          <Route path="ringkasan" element={<Navigate to="/owner/dashboard" replace />} />
          <Route path="pelatih" element={<OwnerPelatih />} />
          <Route path="pemain" element={<OwnerPemain />} />
          <Route path="keuangan" element={<OwnerKeuangan />} />
          <Route path="berita" element={<OwnerBerita />} />
          <Route path="media" element={<OwnerMedia />} />
          <Route path="pengaturan" element={<OwnerPengaturan />} />
          {academyWorkspaceEnabled&&<Route path="akademi" element={<OwnerOperations/>}/>}
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </>
    </ThemeProvider>
  )
}
function DesignEntry(){const nav=useNavigate();return <main className="bnr-design-entry"><div className="card"><h2>Pratinjau portal B.N.R</h2><p>Gunakan data contoh untuk mencoba tampilan sebelum diterapkan ke portal utama.</p><button className="btn" onClick={()=>{setSession('design-preview','owner',{email:'design.owner@bnr.demo',nama:'Owner Preview'});nav('/owner/akademi')}}>Buka Akademi &amp; Kelas</button><Link className="bnr-preview-link" to="/design/menunggu?status=pending">Lihat halaman menunggu persetujuan</Link><Link className="bnr-preview-link" to="/design/menunggu?status=checking">Lihat animasi pemeriksaan sesi</Link><Link className="bnr-preview-link" to="/login">Lihat pilihan portal login</Link></div></main>}
function WaitPreview(){const nav=useNavigate(),[params]=useSearchParams(),requested=params.get('status'),status=['checking','pending','rejected','disabled','error'].includes(requested)?requested:'pending';return <SessionWait preview status={status} account={status==='pending'?{nama:'Pelatih Contoh',email:'pelatih@example.com'}:null} onExit={()=>nav('/design/akademi')}/>}
