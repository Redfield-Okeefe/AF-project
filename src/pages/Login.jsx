import ValidatedForm from '../components/ValidatedForm.jsx'
import {loginSchema} from '../utils/form-validation.js'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo.jsx'
import LoginNavigation from '../components/LoginNavigation.jsx'
import OwnerIcon from '../components/OwnerIcon.jsx'
import { loginUser } from '../services/api.js'
import { homeFor, setSession } from '../utils/auth.js'
import { normalizeBackendOrigin } from '../services/auth-contract.js'

// Form login per peran. Alamat: /login/pemain, /login/owner, /login/pelatih
const PERAN = {
  pemain: {
    role: 'player', judul: 'Masuk sebagai Pemain', sub: 'Masuk untuk mengakses kegiatan latihan.',
    daftar: { to: '/daftar-akun', teks: 'Belum punya akun?', aksi: 'Buat akun' },
  },
  pelatih: {
    role: 'pelatih', judul: 'Masuk sebagai Pelatih', sub: 'Masuk ke portal pelatih.',
    daftar: { to: '/daftar-akun?peran=pelatih', teks: 'Pelatih baru?', aksi: 'Daftar sebagai pelatih' },
  },
  owner: {
    role: 'owner', judul: 'Masuk sebagai Owner', sub: 'Gunakan akun pemilik akademi.',
    daftar: null,
  },
}
const BACKEND = normalizeBackendOrigin(import.meta.env.VITE_API_URL)

export default function Login() {
  const { peran } = useParams()
  const cfg = PERAN[peran]
  const nav = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => { setError('') }, [peran])
  if (!cfg) return <Navigate to="/login" replace />

  const submit = async (data) => {
    if(loading)return
    setLoading(true)
    setError('')
    try {
      // Ambil nilai nyata dari input, bukan hanya state: browser autofill bisa
      // memperbarui DOM tanpa memicu onChange React.
      const email = String(data.email || '').trim().toLowerCase()
      const password = String(data.password || '')
      const res = await loginUser({ email, password, peran: cfg.role })
      const role = res.role
      if (role !== cfg.role) throw new Error('Role akun tidak sesuai dengan portal.')
      setSession(res.token, role, res.user)
      nav(homeFor(role))
    } catch (err) {
      setError(err.status===401?'Email atau password tidak sesuai.':err.status===429?'Terlalu banyak percobaan. Coba kembali sebentar lagi.':err.status===403?'Akun belum memiliki akses ke portal ini.':'Tidak dapat masuk. Periksa koneksi atau informasi akun, lalu coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login auth-login-page bnr-auth-v2" data-role={peran}>
      <LoginNavigation to="/login" label="Semua portal"/>
      <div className="bnr-auth-shell"><aside className="bnr-auth-aside"><div className="bnr-auth-brand"><BrandLogo/><strong>B.N.R ACADEMY</strong></div><div><span>PORTAL {peran.toUpperCase()}</span><h1>{peran==='owner'?'Kelola akademi dalam satu tempat.':peran==='pelatih'?'Fokus pada perkembangan pemain.':'Siap untuk latihan berikutnya?'}</h1><p>{peran==='owner'?'Pantau kegiatan, anggota dan keuangan akademi.':peran==='pelatih'?'Atur jadwal, kehadiran dan penilaian.':'Lihat jadwal, perkembangan dan tagihan latihan.'}</p></div><small>B.N.R Futsal Academy</small></aside><ValidatedForm key={peran} className="card auth-login-card bnr-enter" schema={loginSchema} readValues={el=>Object.fromEntries(new FormData(el))} onValid={submit} aria-busy={loading} aria-labelledby="bnr-login-title">
        <div className="bnr-auth-mobile-brand"><BrandLogo/><strong>B.N.R ACADEMY</strong></div>
        <div className="bnr-auth-intro">
          <div className="auth-login-mark" aria-hidden="true"><OwnerIcon name={peran === 'owner' ? 'shield' : peran === 'pelatih' ? 'whistle' : 'jersey'} size={25} strokeWidth={1.7}/></div>
          <h2 id="bnr-login-title">{cfg.judul}</h2>
          <p className="sub">{cfg.sub}</p>
        </div>
        {!BACKEND&&<p className="mut small" role="status">Layanan masuk belum tersedia. Silakan coba kembali nanti.</p>}
        <label className="auth-input-label" htmlFor="auth-email">Email</label>
        <div className="auth-input-wrap"><OwnerIcon name="mail" size={20}/><input id="auth-email" name="email" type="email" inputMode="email" autoCapitalize="none" spellCheck={false} required value={form.email} placeholder="nama@email.com" autoComplete="username"
          onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <label className="auth-input-label" htmlFor="auth-password">Password</label>
        <div className="auth-input-wrap"><OwnerIcon name="lock" size={20}/><input id="auth-password" name="password" type={showPassword ? 'text' : 'password'} required value={form.password} placeholder="Masukkan password" autoComplete="current-password"
          onChange={(e) => setForm({ ...form, password: e.target.value })} /><button type="button" className="auth-password-toggle" onClick={() => setShowPassword(s => !s)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'} aria-pressed={showPassword}><OwnerIcon name={showPassword ? 'eye-off' : 'eye'} size={19}/></button></div>
        {error && <div className="alert err" role="alert">{error}</div>}
        <button className="btn big auth-login-submit" type="submit" disabled={loading || !BACKEND}>{loading?<span className="bnr-spinner" aria-hidden="true"/>:<OwnerIcon name="log-in" size={19}/>} {loading ? 'Memproses…' : 'Masuk ke Portal'}</button>
        {BACKEND && <p className="foot"><Link to={'/lupa-password/'+peran}>Lupa password?</Link></p>}
        {cfg.daftar && <p className="foot">{cfg.daftar.teks} <Link to={cfg.daftar.to}>{cfg.daftar.aksi}</Link></p>}
      </ValidatedForm></div>
    </div>
  )
}
