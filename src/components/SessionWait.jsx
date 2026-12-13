import {Link} from 'react-router-dom'
import OwnerIcon from './OwnerIcon.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import BrandLogo from './BrandLogo.jsx'
const copy={
 checking:['shield','Memeriksa sesi','Kami sedang memastikan akun Anda dapat mengakses portal.','Pemeriksaan akun berlangsung.'],
 pending:['clock','Menunggu persetujuan','Pendaftaran Anda telah diterima. Owner akan meninjau akun sebelum akses portal dibuka.','Status diperiksa secara otomatis.'],
 rejected:['warning','Pendaftaran belum disetujui','Hubungi pengelola akademi untuk informasi selanjutnya.','Akses belum tersedia.'],
 disabled:['shield','Akun dinonaktifkan','Hubungi pengelola akademi untuk mengaktifkan kembali akun Anda.','Akses ditangguhkan.'],
 error:['warning','Belum dapat memeriksa akun','Periksa koneksi atau masuk kembali untuk mencoba lagi.','Pemeriksaan belum berhasil.'],
 missing:['user','Akun tidak ditemukan','Silakan masuk kembali atau hubungi pengelola akademi.','Akses belum tersedia.']
}
export default function SessionWait({status='checking',account,error,onExit,preview=false}){
 const [icon,title,body,hint]=copy[status]||copy.checking
 const busy=status==='checking',pending=status==='pending'
 return <main className={'bnr-session-wait bnr-session-'+status} aria-busy={busy}>
 <header className="bnr-wait-header"><Link to="/" className="bnr-wait-brand"><BrandLogo className="bnr-wait-logo"/><span>B.N.R <strong>ACADEMY</strong></span></Link><ThemeToggle/></header>
 <section className="bnr-wait-card" aria-labelledby="bnr-wait-title">
 <div className="bnr-wait-symbol" aria-hidden="true">{busy&&<span className="bnr-wait-ring"/>}<OwnerIcon name={icon} size={30}/></div>
 <p className="bnr-wait-label">AKSES PORTAL</p><h1 id="bnr-wait-title">{title}</h1><p className="bnr-wait-description">{body}</p>
 {account&&(account.nama||account.email)&&<div className="bnr-wait-account"><OwnerIcon name="user" size={20}/><div><strong>{account.nama||'Akun pelatih'}</strong><small>{account.email}</small></div></div>}
 {pending&&<ol className="bnr-wait-steps"><li className="done"><OwnerIcon name="check-circle" size={20}/><span>Pendaftaran diterima</span></li><li className="current" aria-current="step"><OwnerIcon name="clock" size={20}/><span>Peninjauan oleh owner</span></li><li><OwnerIcon name="lock" size={20}/><span>Akses portal dibuka</span></li></ol>}
 <div className="bnr-wait-status" role="status"><span className={busy||pending?'bnr-wait-dot pulsing':'bnr-wait-dot'}/>{hint}</div>
 {error&&<p className="bnr-wait-error" role="alert">{error}</p>}
 {status==='rejected'&&account?.alasan&&<p className="bnr-wait-error">Alasan: {account.alasan}</p>}
 <button type="button" className="bnr-wait-exit" onClick={onExit}><OwnerIcon name="arrow-left" size={18}/> {preview?'Kembali ke pratinjau':'Keluar / masuk kembali'}</button>
 </section><footer className="bnr-wait-footer">B.N.R Academy{preview?' · Pratinjau desain':''}</footer></main>
}
