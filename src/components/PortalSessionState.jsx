import BrandLogo from './BrandLogo.jsx'
import OwnerIcon from './OwnerIcon.jsx'
import {useNavigate} from 'react-router-dom'
import {clearSession} from '../utils/auth.js'

export default function PortalSessionState({role,expired=false,message,onRetry}){
 const nav=useNavigate()
 const login=()=>{clearSession();nav('/login/'+(role==='player'?'pemain':role),{replace:true})}
 return <main className="bnr-session-page bnr-session-recovery"><section className="bnr-session-card" aria-labelledby="bnr-session-title">
  <div className="bnr-session-brand"><BrandLogo/><span>B.N.R <b>ACADEMY</b></span></div>
  <div className="bnr-session-warning" aria-hidden="true"><OwnerIcon name={expired?'clock':'warning'} size={27}/></div>
  <div className="bnr-session-copy" role="alert"><h1 id="bnr-session-title">{expired?'Sesi Anda berakhir':'Koneksi belum terverifikasi'}</h1><p>{expired?'Silakan masuk kembali untuk melanjutkan.':message||'Akses akun belum dapat diperiksa. Coba lagi.'}</p></div>
  <div className="bnr-session-actions">{!expired&&<button type="button" className="bnr-session-primary" onClick={onRetry}>Coba lagi</button>}<button type="button" className={expired?'bnr-session-primary':'bnr-session-secondary'} onClick={login}>Masuk kembali</button></div>
 </section></main>
}
