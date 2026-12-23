import LoadingState from './components/LoadingState.jsx'
import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import { ThemeProvider } from './hooks/useTheme.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import {academyApiEnabled,academyWorkspaceEnabled} from './services/academy.js'

const RoleRoute=lazy(()=>import('./components/RoleRoute.jsx'))
const LoginPortal=lazy(()=>import('./pages/LoginPortal.jsx'))
const DashboardLayout=lazy(()=>import('./pages/dashboard/DashboardLayout.jsx'))
const PelatihLayout=lazy(()=>import('./pages/pelatih/PelatihLayout.jsx'))
const OwnerLayout=lazy(()=>import('./pages/owner/OwnerLayout.jsx'))
const Login=lazy(()=>import('./pages/Login.jsx'))
const ForgotPassword=lazy(()=>import('./pages/ForgotPassword.jsx'))
const RegisterAkun=lazy(()=>import('./pages/RegisterAkun.jsx'))
const Register=lazy(()=>import('./pages/Register.jsx'))
const Payment=lazy(()=>import('./pages/Payment.jsx'))
const News=lazy(()=>import('./pages/News.jsx'))
const NewsDetail=lazy(()=>import('./pages/NewsDetail.jsx'))
const Gallery=lazy(()=>import('./pages/Gallery.jsx'))
const Contact=lazy(()=>import('./pages/Contact.jsx'))
const Biodata=lazy(()=>import('./pages/dashboard/Biodata.jsx'))
const PemainRingkasan=lazy(()=>import('./pages/dashboard/Ringkasan.jsx'))
const Jadwal=lazy(()=>import('./pages/dashboard/Jadwal.jsx'))
const Bayar=lazy(()=>import('./pages/dashboard/Bayar.jsx'))
const PelatihBeranda=lazy(()=>import('./pages/pelatih/Beranda.jsx'))
const PelatihJadwal=lazy(()=>import('./pages/pelatih/Jadwal.jsx'))
const PelatihAbsensi=lazy(()=>import('./pages/pelatih/Absensi.jsx'))
const PelatihPenilaian=lazy(()=>import('./pages/pelatih/Penilaian.jsx'))
const PelatihPengumuman=lazy(()=>import('./pages/pelatih/Pengumuman.jsx'))
const PelatihProfil=lazy(()=>import('./pages/pelatih/Profil.jsx'))
const OwnerRingkasan=lazy(()=>import('./pages/owner/Ringkasan.jsx'))
const OwnerPelatih=lazy(()=>import('./pages/owner/Pelatih.jsx'))
const OwnerPemain=lazy(()=>import('./pages/owner/Pemain.jsx'))
const OwnerKeuangan=lazy(()=>import('./pages/owner/Keuangan.jsx'))
const OwnerBerita=lazy(()=>import('./pages/owner/Berita.jsx'))
const OwnerMedia=lazy(()=>import('./pages/owner/Media.jsx'))
const OwnerOperations=lazy(()=>import('./pages/academy/Operations.jsx').then(m=>({default:m.OwnerOperations})))
const Assessments=lazy(()=>import('./pages/academy/Content.jsx').then(m=>({default:m.Assessments})))
const Announcements=lazy(()=>import('./pages/academy/Content.jsx').then(m=>({default:m.Announcements})))
const PlayerAttendance=lazy(()=>import('./pages/dashboard/PlayerTraining.jsx').then(m=>({default:m.PlayerAttendance})))
const PlayerProgress=lazy(()=>import('./pages/dashboard/PlayerTraining.jsx').then(m=>({default:m.PlayerProgress})))

const pageTitles = { '/':'Beranda', '/pendaftaran':'Pendaftaran', '/pembayaran':'Pembayaran', '/berita':'Berita & Artikel', '/gallery':'Galeri', '/contact':'Kontak', '/login':'Portal Login', '/daftar-akun':'Daftar Akun' }
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    const title=pageTitles[pathname] || (pathname.startsWith('/owner')?'Portal Owner':pathname.startsWith('/pelatih')?'Portal Pelatih':pathname.startsWith('/dashboard')?'Portal Pemain':pathname.startsWith('/login/')?'Masuk':pathname.startsWith('/lupa-password/')?'Lupa Password':pathname.startsWith('/berita/')?'Berita & Artikel':'BNR Academy')
    document.title=title+' — B.N.R Futsal Academy'
  }, [pathname])
  return null
}

function PublicLayout() {
  return (
    <>
      <Navbar />
      <main className="page"><Suspense fallback={<LoadingState label="Menyiapkan halaman…" variant="panel"/>}><Outlet /></Suspense></main>
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <>
      <ScrollToTop />
      <Suspense fallback={<LoadingState label="Menyiapkan halaman…" variant="panel"/>}><Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="pendaftaran" element={<Register />} />
          <Route path="pembayaran" element={<Payment />} />
          <Route path="berita" element={<News />} />
          <Route path="berita/:slug" element={<NewsDetail />} />
          <Route path="gallery" element={<Gallery />} />
          <Route path="contact" element={<Contact />} />
          <Route path="lupa-password/:peran" element={<ForgotPassword />} />
          <Route path="daftar-akun" element={<RegisterAkun />} />
        </Route>

        <Route path="login" element={<LoginPortal />} />
        <Route path="login/:peran" element={<Suspense fallback={<LoadingState label="Menyiapkan halaman masuk…" variant="panel"/>}><Login /></Suspense>} />

        <Route path="dashboard" element={<RoleRoute role="player"><DashboardLayout /></RoleRoute>}>
          <Route index element={<Navigate to="ringkasan" replace />} />
          <Route path="ringkasan" element={<PemainRingkasan />} />
          <Route path="biodata" element={<Biodata />} />
          <Route path="jadwal" element={<Jadwal />} />
          <Route path="pengumuman" element={<Navigate to="/dashboard/ringkasan" replace />} />
          <Route path="bayar" element={<Bayar />} />
          {academyApiEnabled&&<Route path="penilaian" element={<PlayerProgress/>}/>}
          {academyApiEnabled&&<Route path="kehadiran" element={<PlayerAttendance/>}/>}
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
          {academyApiEnabled&&<><Route path="penilaian" element={<Assessments role="owner"/>}/><Route path="pengumuman" element={<Announcements role="owner"/>}/></>}
          <Route path="media" element={<OwnerMedia />} />
          <Route path="schedule" element={<Navigate to="/owner/pengumuman" replace/>}/>
          <Route path="pengaturan" element={<Navigate to="/owner/dashboard" replace/>} />
          {academyWorkspaceEnabled&&<Route path="akademi" element={<OwnerOperations/>}/>}
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes></Suspense>
      </>
    </ThemeProvider>
  )
}
