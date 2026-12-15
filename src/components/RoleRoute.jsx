import PortalEntryLoading from './PortalEntryLoading.jsx'
import {useEffect,useState} from 'react'
import {Navigate} from 'react-router-dom'
import {getRole,homeFor,isLoggedIn,getToken,clearSession} from '../utils/auth.js'
import {accountApiEnabled,checkAccount} from '../services/accountSecurity.js'
import BrandLogo from './BrandLogo.jsx'
import OwnerIcon from './OwnerIcon.jsx'
import {sessionCheckMessage,sessionMustSignOut} from '../utils/session-check.js'
// Coach restricted sessions are validated in PelatihLayout; other roles must pass server checks.
export default function RoleRoute({role,children}){
 const token=getToken(),mine=getRole()||'player',remote=accountApiEnabled&&role!=='pelatih'
 const [verified,setVerified]=useState(''),[error,setError]=useState(''),[revision,setRevision]=useState(0)
 useEffect(()=>{
  if(!remote||!token||mine!==role)return
  let live=true,busy=false,controller=null
  const check=async()=>{
   if(busy)return;busy=true
   controller=new AbortController()
   const deadline=setTimeout(()=>controller.abort(),12000)
   try{
    const r=await checkAccount(controller.signal),expected=role==='player'?'pemain':role
    if(!live||getToken()!==token)return
    if(typeof r.user?.role!=='string')throw new Error('Invalid session response')
    if(r.user.role!==expected){clearSession();setVerified('');setError('Sesi tidak sesuai.');return}
    setVerified(token);setError('')
   }catch(e){
    if(!live||getToken()!==token)return
    setVerified('');setError(sessionCheckMessage(e,controller.signal.aborted))
    if(sessionMustSignOut(e))clearSession()
   }finally{clearTimeout(deadline);busy=false;controller=null}
  }
  check();const t=setInterval(check,15000)
  return()=>{live=false;clearInterval(t);controller?.abort()}
 },[remote,token,mine,role,revision])
 const login=role==='owner'?'/login/owner':'/login'
 if(!isLoggedIn())return <Navigate to={login} replace/>
 if(mine!==role)return <Navigate to={homeFor(mine)} replace/>
 if(remote&&verified!==token&&!error)return <PortalEntryLoading roleLabel={role==='player'?'Pemain':'Owner'}/>
 if(remote&&verified!==token)return <div className="bnr-session-page"><section className="bnr-session-card" aria-labelledby="bnr-session-title">
  <div className="bnr-session-brand"><BrandLogo/><span>B.N.R <b>ACADEMY</b></span></div>
  {error?<><div className="bnr-session-warning"><OwnerIcon name="warning" size={30}/></div><h1 id="bnr-session-title">Akses belum terverifikasi</h1><p role="alert">{error}</p><div className="bnr-session-actions"><button type="button" className="bnr-session-primary" onClick={()=>{setError('');setRevision(v=>v+1)}}>Coba lagi</button><button type="button" className="bnr-session-secondary" onClick={()=>{clearSession();setVerified('');setError('Sesi diakhiri.')}}>Kembali ke login</button></div></>:<div role="status" aria-live="polite"><div className="bnr-session-loader" aria-hidden="true"><OwnerIcon name="shield" size={28}/><span/></div><h1 id="bnr-session-title">Memeriksa sesi</h1><p>Sedang menyiapkan akses akun Anda.</p><div className="bnr-session-dots" aria-hidden="true"><i/><i/><i/></div></div>}
 </section></div>
 return children
}
