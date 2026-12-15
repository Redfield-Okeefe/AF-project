import {useEffect,useRef} from 'react'
import OwnerIcon from '../../components/OwnerIcon.jsx'
// Native modal keeps the list in place, traps keyboard focus and makes the background inert.
export default function AcademyDialog({title,description,onDismiss,busy=false,eyebrow='Manajemen kelas',children}){
 const ref=useRef(null),close=useRef(null)
 useEffect(()=>{
  const node=ref.current,previous=document.activeElement
  const overflow=document.body.style.overflow
  node.showModal();document.body.style.overflow='hidden';close.current?.focus()
  return()=>{node.close();document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus({preventScroll:true})}
 },[])
 return <dialog ref={ref} className="academy-detail-dialog" aria-labelledby="academy-detail-title" onCancel={e=>{e.preventDefault();if(!busy)onDismiss()}}>
  <header className="academy-dialog-header"><div><span className="academy-eyebrow" >{eyebrow}</span><h2 id="academy-detail-title">{title}</h2><p>{description}</p></div><button ref={close} type="button" className="academy-dialog-close" aria-label="Tutup dialog" disabled={busy} onClick={onDismiss}><OwnerIcon name="close" size={22}/></button></header>
  <div className="academy-dialog-body">{children}</div>
 </dialog>
}
