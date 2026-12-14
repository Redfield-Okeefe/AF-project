import {useEffect} from 'react'
import {Link} from 'react-router-dom'
import {useLoad,Notice,Empty} from '../academy/shared.jsx'
import {content} from '../../services/content.js'
import {listNews} from '../../services/news.js'
export default function ContentSchedule(){
 const state=useLoad(async()=>{const [a,n]=await Promise.all([content.announcements(),listNews(true)]);return [...a.items.filter(x=>x.is_scheduled).map(x=>({id:x.id,title:x.title,kind:'Pengumuman',time:x.publish_at,path:'/owner/pengumuman'})),...n.filter(x=>x.status==='terjadwal').map(x=>({id:x.id,title:x.judul,kind:'Berita',time:x.publish_at+':00+07:00',path:'/owner/berita'}))].sort((a,b)=>Date.parse(a.time)-Date.parse(b.time))});
 useEffect(()=>{const refresh=()=>{if(document.visibilityState==='visible')state.reload()};const timer=setInterval(refresh,30000);window.addEventListener('focus',refresh);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh)}},[])
 return <div className="view active adm owner-admin-page"><div className="owner-content-summary"><div><span>Menunggu publikasi</span><strong>{state.data?.length??'—'}</strong></div><Link className="abtn ghost" to="/owner/pengumuman">Buat pengumuman</Link><Link className="abtn" to="/owner/berita">Tulis berita</Link></div><div className="academy-toolbar"><h3>Publikasi mendatang · WIB</h3><button type="button" className="abtn ghost bnr-reload" disabled={state.loading} onClick={state.reload}>Muat ulang</button></div><Notice state={state}/><Empty when={state.data&&!state.data.length}>Belum ada konten terjadwal.</Empty>{state.data?.map(x=><article key={x.kind+x.id} className="card academy-row"><div><span className="pill warn">{x.kind}</span><h3>{x.title}</h3><p className="mut">{new Date(x.time).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})} WIB</p></div><Link className="abtn academy-edit" to={x.path}>Kelola</Link></article>)}</div>
}
