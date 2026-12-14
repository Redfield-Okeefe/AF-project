import {useEffect,useRef,useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {clearSession} from '../utils/auth.js'
import {logoutAccount} from '../services/accountSecurity.js'
import OwnerIcon from './OwnerIcon.jsx'

export default function LogoutConfirmation({roleLabel,apiEnabled,onDismiss}){
 const dialog=useRef(null),back=useRef(null),pending=useRef(false)
 const [busy,setBusy]=useState(false)
 const nav=useNavigate()
 useEffect(()=>{
  const node=dialog.current
  if(!node)return
  node.showModal()
  back.current?.focus({preventScroll:true})
  return()=>{if(node.open)node.close()}
 },[])
 function dismiss(){if(!pending.current)onDismiss()}
 async function confirm(){
  if(pending.current)return
  pending.current=true;setBusy(true)
  if(apiEnabled){try{await logoutAccount()}catch(e){if(e.status!==401)window.alert('Server tidak dapat mencabut seluruh sesi. Sesi browser ini akan diakhiri.')}}
  clearSession()
  nav('/',{replace:true})
 }
 return <dialog ref={dialog} className="bnr-logout-dialog" role="alertdialog" aria-labelledby="bnr-logout-title" aria-describedby="bnr-logout-description" aria-busy={busy} onCancel={e=>{e.preventDefault();dismiss()}}>
  <div className="bnr-logout-symbol"><OwnerIcon name="logout" size={25}/></div>
  <h2 id="bnr-logout-title">Keluar dari portal?</h2>
  <p id="bnr-logout-description">Apakah Anda yakin ingin keluar dari portal {roleLabel}? Anda perlu masuk kembali untuk mengakses akun.{apiEnabled?' Semua sesi akun akan diakhiri.':''}</p>
  <div className="bnr-logout-actions">
   <button ref={back} type="button" className="bnr-logout-back" disabled={busy} onClick={dismiss}>Kembali</button>
   <button type="button" className="bnr-logout-confirm" disabled={busy} onClick={confirm}>{busy?<><span className="bnr-logout-spinner" aria-hidden="true"/> Memproses…</>:<>Iya, keluar</>}</button>
  </div>
  {busy&&<span className="bnr-logout-live" role="status">Sedang mengakhiri sesi akun.</span>}
 </dialog>
}
