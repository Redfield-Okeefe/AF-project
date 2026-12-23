import '../styles/portal.css'
import PortalEntryLoading from './PortalEntryLoading.jsx'
import {useEffect,useState} from 'react'
import {Navigate} from 'react-router-dom'
import {getRole,homeFor,isLoggedIn,getToken,clearSession} from '../utils/auth.js'
import {accountApiEnabled,checkAccount} from '../services/accountSecurity.js'
import PortalSessionState from './PortalSessionState.jsx'
import {sessionCheckMessage,sessionMustSignOut} from '../utils/session-check.js'
// Coach restricted sessions are validated in PelatihLayout; other roles must pass server checks.
export default function RoleRoute({role,children}){
 const token=getToken(),mine=getRole()||'player',remote=accountApiEnabled&&role!=='pelatih'
 const [verified,setVerified]=useState(''),[error,setError]=useState(''),[revision,setRevision]=useState(0),[expired,setExpired]=useState(false)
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
    if(r.user.role!==expected){setExpired(true);clearSession();setVerified('');return}
    setVerified(token);setError('')
   }catch(e){
    if(!live||getToken()!==token)return
    setVerified('');setError(sessionCheckMessage(e,controller.signal.aborted))
    if(sessionMustSignOut(e)){setExpired(true);clearSession()}
   }finally{clearTimeout(deadline);busy=false;controller=null}
  }
  check();const t=setInterval(check,15000)
  return()=>{live=false;clearInterval(t);controller?.abort()}
 },[remote,token,mine,role,revision])
 const login=role==='owner'?'/login/owner':'/login'
 if(expired)return <PortalSessionState role={role} expired/>
 if(!isLoggedIn())return <Navigate to={login} replace/>
 if(mine!==role)return <Navigate to={homeFor(mine)} replace/>
 if(remote&&verified!==token&&!error)return <PortalEntryLoading roleLabel={role==='player'?'Pemain':'Owner'}/>
 if(remote&&verified!==token)return <PortalSessionState role={role} message={error} onRetry={()=>{setError('');setRevision(v=>v+1)}}/>
 return children
}
