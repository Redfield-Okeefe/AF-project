import {useEffect,useRef,useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {normalizeApiBase} from '../services/otp-contract.js'
import {getRole,getToken} from '../utils/auth.js'
import {nextBroadcast} from '../utils/announcement-popup.js'
import OwnerIcon from './OwnerIcon.jsx'
export default function AnnouncementPopup({userId,paused}){
 const key='bnr:announcement-dismissed:'+userId,nav=useNavigate(),ref=useRef(null),close=useRef(null),previous=useRef(null)
 const [seen]=useState(()=>{try{const v=JSON.parse(localStorage.getItem(key)||'[]');return new Set(Array.isArray(v)?v.filter(x=>typeof x==='string'):[])}catch{return new Set()}})
 const [items,setItems]=useState([]),[current,setCurrent]=useState(null),[tick,setTick]=useState(0)
 useEffect(()=>{
  let live=true,busy=false,token=getToken(),controller=null
  async function refresh(){if(busy||!token||document.visibilityState!=='visible')return;busy=true;controller=new AbortController();const timeout=setTimeout(()=>controller?.abort(),12000);try{const response=await fetch(normalizeApiBase(import.meta.env.VITE_API_URL)+'/api/v1/me/announcements',{headers:{Authorization:'Bearer '+token},signal:controller.signal,cache:'no-store'});if(!response.ok)throw Error('Unavailable');const r=await response.json();if(live&&getToken()===token)setItems(r.ok&&Array.isArray(r.items)?r.items:[])}catch{if(live)setItems([])}finally{clearTimeout(timeout);busy=false;controller=null}}
  refresh();const timer=setInterval(refresh,15000);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh)
  return()=>{live=false;controller?.abort();clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}
 },[])
 useEffect(()=>{const t=setInterval(()=>setTick(v=>v+1),1500);return()=>clearInterval(t)},[])
 useEffect(()=>{
  if(current){if(!nextBroadcast(items.filter(a=>a.id===current.id),seen)){setCurrent(null)}return}
  if(paused||document.visibilityState!=='visible'||document.querySelector('dialog[open]'))return
  const next=nextBroadcast(items,seen);if(next)setCurrent(next)
 },[items,current,paused,tick,seen])
 useEffect(()=>{if(!current)return;const node=ref.current;if(!node)return;previous.current=document.activeElement;node.showModal();close.current?.focus();return()=>{node.close();if(previous.current?.isConnected)previous.current.focus({preventScroll:true})}},[current?.id])
 function dismiss(openPage=false){if(!current)return;seen.add(current.id);try{localStorage.setItem(key,JSON.stringify([...seen]))}catch{}setCurrent(null);if(openPage)nav(getRole()==='pelatih'?'/pelatih/pengumuman':'/dashboard/pengumuman')}
 if(!current)return null
 return <dialog ref={ref} className="bnr-broadcast" aria-labelledby="bnr-broadcast-title" onCancel={e=>{e.preventDefault();dismiss()}}><div className="bnr-broadcast-head"><span className="bnr-broadcast-icon"><OwnerIcon name="megaphone" size={25}/></span><div><b>Pengumuman akademi</b><small>{current.category} · {current.author_name||'Owner'}</small></div><button ref={close} type="button" onClick={()=>dismiss()} aria-label="Tutup pengumuman"><OwnerIcon name="close" size={20}/></button></div><div className="bnr-broadcast-content"><h2 id="bnr-broadcast-title">{current.title}</h2><p>{current.body}</p></div><div className="bnr-broadcast-actions"><button type="button" className="abtn ghost" onClick={()=>dismiss()}>Tutup</button><button type="button" className="abtn" onClick={()=>dismiss(true)}>Lihat pengumuman</button></div></dialog>
}
