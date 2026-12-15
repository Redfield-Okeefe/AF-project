import PortalDateInput from '../../components/PortalDateInput.jsx'
import {useState} from 'react'
import {Link,useOutletContext} from 'react-router-dom'
import OwnerIcon from '../../components/OwnerIcon.jsx'
import {readDashboard} from '../academy/OperationalDashboard.jsx'
import {useLoad,Notice} from '../academy/shared.jsx'
import {localDay} from '../../services/academy.js'
import {playerDate,playerTime,playerMonth} from './player-format.js'

export default function PlayerOverview(){
 const {profil}=useOutletContext()
 const [month,setMonth]=useState(()=>localDay().slice(0,7))
 const state=useLoad(()=>readDashboard(month),[month],true),d=state.data,a=d?.attendance
 const upcoming=d?.upcoming||[]
 const stats=d?[['calendar','Sesi latihan',d.sessions.total,'jadwal'],['check','Hadir',a.hadir,'kehadiran'],['trend','Nilai rata-rata',d.assessments?.average==null?'—':d.assessments.average+'/10','penilaian']]:[]
 return <div className="view active player-screen player-home">
  <header className="player-home-welcome"><div><h2>Halo, {profil?.nama||'Pemain'}</h2><p>Siap untuk latihan berikutnya?</p></div><time dateTime={localDay()}>{playerDate(localDay(),{weekday:'long',day:'numeric',month:'long'})}</time></header>
  <Notice state={state}/>
  {state.error&&<button type="button" className="abtn ghost player-retry bnr-reload" onClick={state.reload}>Muat ulang</button>}
  {d&&<>
   <div className="player-home-grid">
    <section className="player-home-panel player-next">
     <div className="player-home-heading"><h3>Jadwal mendatang</h3><Link to="/dashboard/jadwal">Lihat semua <OwnerIcon name="chevron" size={15}/></Link></div>
     {upcoming.length?<div className="player-next-list">{upcoming.slice(0,3).map(s=><article className="player-next-row" key={s.id}><time className="player-date-tile" dateTime={s.session_date}><b>{playerDate(s.session_date,{day:'numeric'})}</b><small>{playerDate(s.session_date,{month:'short'})}</small></time><div className="player-row-copy"><h4>{s.title}</h4><p>{s.class_name}</p><div className="player-row-meta"><span><OwnerIcon name="clock" size={15}/>{playerTime(s.start_time)}–{playerTime(s.end_time)} WIB</span>{s.venue&&<span>{s.venue}</span>}</div></div></article>)}</div>:<div className="player-home-empty"><OwnerIcon name="calendar" size={24}/><div><b>Belum ada jadwal mendatang</b><p>Jadwal baru akan muncul di sini.</p></div></div>}
    </section>
    <section className="player-home-panel player-home-class"><div className="player-home-heading"><h3>Kelas saya</h3><OwnerIcon name="layers" size={20}/></div>{d.classes.length?d.classes.map(c=><div className="player-home-class-row" key={c.id}><OwnerIcon name="jersey" size={21}/><b>{c.name}</b></div>):<p>Belum ditempatkan di kelas.</p>}<Link to="/dashboard/jadwal">Lihat jadwal kelas <OwnerIcon name="chevron" size={15}/></Link></section>
   </div>
   <section className="player-home-panel player-period-panel">
    <header className="player-home-heading player-period-heading"><div><h3>Ringkasan latihan</h3><p>{playerMonth(month)}</p></div><div className="player-period-controls"><label><span>Bulan</span><PortalDateInput type="month" aria-label="Bulan ringkasan" value={month} max={localDay().slice(0,7)} onChange={e=>{if(e.target.value)setMonth(e.target.value)}}/></label><button type="button" className="abtn ghost bnr-reload" disabled={state.loading} onClick={state.reload}>Muat ulang</button></div></header>
    <div className="player-home-stats">{stats.map(([icon,label,value,to])=><Link to={'/dashboard/'+to} key={label} className="player-home-stat"><OwnerIcon name={icon} size={20}/><div><span>{label}</span><strong>{value}</strong></div><OwnerIcon name="chevron" size={15}/></Link>)}</div>
    <div className="player-home-attendance"><div><h4>Kehadiran</h4><p>{a.hadir} dari {a.recorded} sesi tercatat</p></div><strong>{a.percentage==null?'—':a.percentage+'%'}</strong><progress className="player-progress" aria-label="Persentase kehadiran" max="100" value={a.percentage??0}/><Link to="/dashboard/kehadiran">Riwayat kehadiran <OwnerIcon name="chevron" size={15}/></Link></div>
   </section>
   <section className="player-home-panel player-home-links"><Link to="/dashboard/penilaian"><OwnerIcon name="trend" size={21}/><div><b>Perkembangan</b><small>Lihat hasil evaluasi pelatih</small></div><OwnerIcon name="chevron" size={17}/></Link><Link to="/dashboard/bayar"><OwnerIcon name="wallet" size={21}/><div><b>Bayar latihan</b><small>Tagihan dan riwayat pembayaran</small></div><OwnerIcon name="chevron" size={17}/></Link></section>
  </>}
 </div>
}
