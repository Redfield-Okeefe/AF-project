import {useConfirm} from '../../components/ActionConfirmation.jsx'
import PortalSearchInput from '../../components/PortalSearchInput.jsx'
import LoadingState from '../../components/LoadingState.jsx'
import {Link} from 'react-router-dom'
import {useState} from 'react'
import {usePeopleList} from './usePeopleList.js'
import PeoplePagination,{PeopleListControls} from '../../components/PeoplePagination.jsx'
import {ownerPlayers,ownerPlayerDetail,changePlayerStatus} from '../../services/registrations.js'
export default function AkunPemainApi(){
 const confirm=useConfirm()
 const list=usePeopleList('players',ownerPlayers)
 const [actionBusy,setBusy]=useState(false),[actionError,setError]=useState(''),[info,setInfo]=useState(''),[detail,setDetail]=useState(null)
 const rows=list.rows,items=rows,busy=actionBusy||list.loading,error=actionError||list.error
 const clearDetail=()=>{setDetail(null);setError('');setInfo('')}
 async function show(p){if(busy)return;if(detail?.id===p.id){setDetail(null);return}setBusy(true);setError('');try{setDetail((await ownerPlayerDetail(p.id)).player)}catch(e){setError(e.message)}finally{setBusy(false)}}
 async function change(p){if(busy)return;const next=p.status==='aktif'?'nonaktif':'aktif';if(!await confirm((next==='nonaktif'?'Nonaktifkan ':'Aktifkan kembali ')+p.full_name+'? '+(next==='nonaktif'?'Akses akun dan sesi lama akan dicabut.':'Pemain harus login kembali.')))return;setBusy(true);setError('');setInfo('');try{await changePlayerStatus(p.id,next);setInfo('Status pemain diperbarui menjadi '+next+'.');setDetail(null);await list.reload()}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <>
 <div className="card owner-filter-card"><p className="mut">Kelola status akun dan penempatan kelas. Menonaktifkan pemain tidak menghapus biodata atau riwayatnya.</p><div className="filter-bar"><PortalSearchInput type="search" value={list.q} maxLength={100} disabled={actionBusy} onChange={e=>{clearDetail();list.setQ(e.target.value)}} placeholder="Cari pemain" aria-label="Cari pemain"/><select aria-label="Filter status pemain" value={list.status} disabled={actionBusy} onChange={e=>{clearDetail();list.setStatus(e.target.value)}}><option value="">Semua status</option><option value="calon">Calon</option><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option></select><PeopleListControls list={list} disabled={actionBusy} onChange={clearDetail}/><button type="button" className="abtn ghost bnr-reload" disabled={busy} onClick={()=>{clearDetail();list.reload()}}>Muat ulang</button></div></div>
 {error&&<div className="alert err" role="alert">{error}</div>}{info&&<div className="alert ok" role="status">{info}</div>}
 {busy&&!rows.length&&<LoadingState label="Menyiapkan daftar pemain…" variant="panel"/>}{!busy&&!items.length&&!error&&<p className="mut">Tidak ada pemain yang cocok.</p>}
 {items.map(p=><div key={p.id} className="card pemain-row owner-player-card"><div className="adm-row nobox"><div className="adm-info"><div className="bnr-person-title"><b>{p.full_name}</b><span className={'bnr-status '+(p.status==='aktif'?'is-active':p.status==='calon'?'is-pending':'is-neutral')}>{p.status==='aktif'?'Aktif':p.status==='calon'?'Calon':p.status==='nonaktif'?'Nonaktif':p.status}</span></div><small className="mut">{p.contact_email||'–'} · {p.student_code||'Belum memiliki kode pemain'} · {p.user_id?'Akun terhubung':'Belum aktivasi akun'}</small></div><div className="adm-btns">{p.status==='aktif'&&<Link className="abtn academy-edit" to={'/owner/akademi?player='+encodeURIComponent(p.id)}>Tempatkan ke kelas</Link>}{['aktif','nonaktif'].includes(p.status)&&<button type="button" className={'abtn '+(p.status==='aktif'?'danger academy-danger':'success academy-success')} disabled={busy} onClick={()=>change(p)}>{p.status==='aktif'?'Nonaktifkan':'Aktifkan kembali'}</button>}<button type="button" className="abtn ghost" disabled={busy} onClick={()=>show(p)}>{detail?.id===p.id?'Tutup':'Detail'}</button></div></div>{detail?.id===p.id&&<dl className="dl detail-box"><div><dt>Email kontak</dt><dd>{detail.contact_email||'–'}</dd></div><div><dt>WhatsApp</dt><dd>{detail.contact_phone||'–'}</dd></div><div><dt>Orang tua/wali</dt><dd>{detail.guardian_name||'–'}</dd></div><div><dt>Tanggal lahir</dt><dd>{detail.birth_date||'–'}</dd></div><div><dt>Sekolah</dt><dd>{detail.school_name||'–'}</dd></div><div><dt>Jersey</dt><dd>{detail.jersey_size||'–'}</dd></div><div className="full"><dt>Alamat</dt><dd>{detail.address||'–'}</dd></div></dl>}</div>)}
 <PeoplePagination list={list} disabled={actionBusy} onChange={clearDetail}/>
 </>
}
