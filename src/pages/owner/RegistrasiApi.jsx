import {useConfirm} from '../../components/ActionConfirmation.jsx'
import PortalSearchInput from '../../components/PortalSearchInput.jsx'
import LoadingState from '../../components/LoadingState.jsx'
import {useState,lazy,Suspense} from 'react'
import {useSearchParams} from 'react-router-dom'
import {QueryClient,QueryClientProvider} from '@tanstack/react-query'
import {usePeopleList} from './usePeopleList.js'
import PeoplePagination,{PeopleListControls} from '../../components/PeoplePagination.jsx'
import OwnerPageHeading from '../../components/OwnerPageHeading.jsx'
import AkunPemainApi from './AkunPemainApi.jsx'
import {registrations,registrationDetail,reviewRegistration,invitePlayer} from '../../services/registrations.js'
const RejectRegistrationDialog=lazy(()=>import('./RejectRegistrationDialog.jsx'))
export default function RegistrasiApi(){
 const [params,setParams]=useSearchParams()
 const tab=params.get('tab')==='registrasi'?'registrasi':'pemain'
 const setTab=value=>setParams(prev=>{const next=new URLSearchParams(prev);if(value==='registrasi')next.set('tab','registrasi');else next.delete('tab');return next})
 const [client]=useState(()=>new QueryClient({defaultOptions:{queries:{staleTime:15000,gcTime:60000,retry:false,refetchOnWindowFocus:false}}}))
 return <QueryClientProvider client={client}><div className="view active adm owner-admin-page owner-people-refined"><OwnerPageHeading icon="players" title="Manajemen pemain" description="Kelola status pemain, pendaftaran dan undangan aktivasi."/><div className="tabs bnr-segment-tabs" role="group" aria-label="Jenis data pemain"><button type="button" className={tab==='pemain'?'on':''} aria-pressed={tab==='pemain'} onClick={()=>setTab('pemain')}>Daftar pemain</button><button type="button" className={tab==='registrasi'?'on':''} aria-pressed={tab==='registrasi'} onClick={()=>setTab('registrasi')}>Pendaftaran &amp; undangan</button></div>{tab==='pemain'?<AkunPemainApi/>:<PendaftaranApi/>}</div></QueryClientProvider>
}
function PendaftaranApi(){
 const confirm=useConfirm()
 const list=usePeopleList('registrations',registrations)
 const [actionBusy,setBusy]=useState(false),[actionError,setError]=useState(''),[info,setInfo]=useState(''),[detail,setDetail]=useState(null),[rejection,setRejection]=useState(null)
 const rows=list.rows,items=rows,busy=actionBusy||list.loading,error=actionError||list.error
 const clearDetail=()=>{setDetail(null);setError('');setInfo('')}
 async function action(fn,message){if(busy)return false;setBusy(true);setError('');setInfo('');try{await fn();setInfo(message);setDetail(null);await list.reload();return true}catch(e){setError(e.message);return false}finally{setBusy(false)}}
 async function show(id){if(busy)return;setBusy(true);setError('');try{const r=await registrationDetail(id);setDetail(r.registration)}catch(e){setError(e.message)}finally{setBusy(false)}}


 return <>
  <div className="card owner-filter-card"><p className="mut">Tinjau pendaftaran, terima atau tolak, lalu kirim undangan ke email kontak. Setelah aktivasi, tempatkan pemain melalui Akademi & Kelas.</p><div className="filter-bar"><PortalSearchInput type="search" value={list.q} maxLength={100} disabled={actionBusy} onChange={e=>{clearDetail();list.setQ(e.target.value)}} placeholder="Cari nama atau nomor pendaftaran" aria-label="Cari pendaftaran"/><select value={list.status} disabled={actionBusy} onChange={e=>{clearDetail();list.setStatus(e.target.value)}} aria-label="Status pendaftaran"><option value="">Semua status</option><option value="menunggu">Menunggu</option><option value="diterima">Diterima</option><option value="ditolak">Ditolak</option><option value="dibatalkan">Dibatalkan</option></select><PeopleListControls list={list} disabled={actionBusy} onChange={clearDetail}/><button className="abtn ghost bnr-reload" disabled={busy} onClick={()=>{clearDetail();list.reload()}}>Muat ulang</button></div></div>
  {error&&<div className="alert err" role="alert">{error}</div>}{info&&<div className="alert ok" role="status">{info}</div>}
  {busy&&!rows.length&&<LoadingState label="Menyiapkan daftar pendaftaran…" variant="panel"/>}{!busy&&!items.length&&!error&&<p className="mut">Tidak ada pendaftaran yang cocok.</p>}
  {items.map(p=><div key={p.id} className="card pemain-row owner-player-card"><div className="adm-row nobox"><div className="adm-info"><div className="bnr-person-title"><b>{p.full_name}</b><span className={'bnr-status '+(p.status==='diterima'?'is-active':p.status==='menunggu'?'is-pending':p.status==='ditolak'?'is-negative':'is-neutral')}>{p.status.charAt(0).toUpperCase()+p.status.slice(1)}</span></div><small className="mut">{p.registration_number} · {p.program_name}</small></div><div className="adm-btns">
   {p.status==='menunggu'&&<><button className="abtn success academy-success" disabled={busy} onClick={async()=>{if(!busy&&await confirm(`Terima pendaftaran ${p.full_name||'pemain ini'}?`,{title:'Setujui pendaftaran?',positive:true}))await action(()=>reviewRegistration(p.id,'approve',''),'Pendaftaran diterima. Kirim undangan berikutnya.')}}>Terima</button><button className="abtn danger academy-danger" disabled={busy} onClick={()=>{setError('');setRejection(p)}}>Tolak</button></>}
   {p.status==='diterima'&&p.player_status==='aktif'&&!p.account_created&&<button className="abtn" disabled={busy} onClick={()=>action(()=>invitePlayer(p.id),'Undangan aktivasi dikirim.')}>Kirim undangan</button>}
   <button className="abtn ghost" disabled={busy} onClick={()=>detail?.id===p.id?setDetail(null):show(p.id)}>Detail</button>
  </div></div>{detail?.id===p.id&&<dl className="dl detail-box"><div><dt>Email kontak</dt><dd>{detail.contact_email}</dd></div><div><dt>WhatsApp</dt><dd>{detail.contact_phone}</dd></div><div><dt>Wali</dt><dd>{detail.guardian_name}</dd></div><div><dt>Tanggal lahir</dt><dd>{detail.birth_date}</dd></div><div><dt>Sekolah</dt><dd>{detail.school_name}</dd></div><div><dt>Jersey</dt><dd>{detail.jersey_size}</dd></div><div className="full"><dt>Alamat</dt><dd>{detail.address}</dd></div><div className="full"><dt>Catatan keputusan</dt><dd>{detail.review_note||'–'}</dd></div></dl>}</div>)}
  {rejection&&<Suspense fallback={<LoadingState label="Menyiapkan formulir…" variant="inline"/>}><RejectRegistrationDialog player={rejection} error={actionError} onDismiss={()=>{setRejection(null);setError('')}} onReject={async note=>{if(await action(()=>reviewRegistration(rejection.id,'reject',note),'Pendaftaran ditolak.'))setRejection(null)}}/></Suspense>}
  <PeoplePagination list={list} disabled={actionBusy} onChange={clearDetail}/>
 </>
}
