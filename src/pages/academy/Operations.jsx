import {useSearchParams} from 'react-router-dom'
import OwnerIcon from '../../components/OwnerIcon.jsx'
import OwnerPageHeading from '../../components/OwnerPageHeading.jsx'
import {academyApiEnabled} from '../../services/academy.js'
import {Programs,Classes} from './Classes.jsx'
import {Sessions,AttendanceReport} from './Sessions.jsx'
const tabs=[['kelas','players','Kelas','Kelompok & anggota'],['program','target','Program','Kurikulum & usia'],['jadwal','calendar','Jadwal','Latihan & pertandingan'],['absensi','activity','Rekap absensi','Riwayat kehadiran']]
export function OwnerOperations(){
 const [search,setSearch]=useSearchParams(),requested=search.get('tab'),tab=tabs.some(t=>t[0]===requested)?requested:'kelas'
 const setTab=k=>setSearch(prev=>{const next=new URLSearchParams(prev);next.set('tab',k);return next},{replace:true})
 return <div className="view active adm owner-admin-page academy-ops academy-workspace"><OwnerPageHeading icon="stadium" title="Akademi &amp; Kelas" description="Atur program, kelas, jadwal, dan kehadiran."/>
 {!academyApiEnabled&&<div className="academy-preview-note"><OwnerIcon name="monitor" size={18}/> Pratinjau dengan data contoh. Perubahan tidak disimpan ke akademi.</div>}
 <nav className="academy-nav" aria-label="Manajemen akademi">{tabs.map(([k,icon,t,sub])=><button key={k} type="button" className={'academy-nav-item '+(tab===k?'is-active':'')} aria-pressed={tab===k} onClick={()=>setTab(k)}><span className="academy-nav-icon"><OwnerIcon name={icon} size={20}/></span><span><b>{t}</b><small>{sub}</small></span></button>)}</nav>
 <section aria-label={tabs.find(t=>t[0]===tab)[2]} className="academy-panel">{tab==='kelas'?<Classes preselect={search.get('player')||''}/>:tab==='program'?<Programs/>:tab==='jadwal'?<Sessions mode="owner"/>:<AttendanceReport/>}</section></div>
}
