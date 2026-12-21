import {PEOPLE_PAGE_SIZES} from '../pages/owner/usePeopleList.js'
import './people-pagination.css'

export function PeopleListControls({list,disabled=false,onChange=()=>{}}){
 const change=(fn,value)=>{onChange();fn(value)}
 return <>
  <label className="bnr-page-field">Tampilkan<select aria-label="Jumlah data per halaman" disabled={disabled} value={list.size} onChange={e=>change(list.setSize,Number(e.target.value))}>{PEOPLE_PAGE_SIZES.map(n=><option key={n} value={n}>{n} data</option>)}</select></label>
  <label className="bnr-page-field">Urutan<select aria-label="Urutan data" disabled={disabled} value={list.sort} onChange={e=>change(list.setSort,e.target.value)}><option value="newest">Terbaru</option><option value="oldest">Terlama</option><option value="name_asc">Nama A–Z</option><option value="name_desc">Nama Z–A</option></select></label>
 </>
}
export default function PeoplePagination({list,disabled=false,onChange=()=>{}}){
 const {page,size,total,maxPage,rows,loading,legacy,canNext}=list
 const blocked=disabled||loading||Boolean(list.error)
 const change=n=>{onChange();list.setPage(n)}
 const start=rows.length?(page-1)*size+1:0,end=rows.length?(page-1)*size+rows.length:0
 const first=maxPage?Math.max(1,Math.min(page-1,maxPage-2)):1
 const pages=maxPage?Array.from({length:Math.min(3,maxPage)},(_,i)=>first+i):[]
 return <nav className="bnr-people-pagination bnr-page-nav" aria-label="Navigasi halaman data">
  <span className="mut small" role="status" aria-live="polite">{loading?'Memuat data…':list.error?'Daftar gagal dimuat':total!==null?start+'–'+end+' dari '+total+' data':'Halaman '+page+' · '+rows.length+' data ditampilkan'}</span>
  <div className="bnr-page-buttons"><button type="button" className="abtn ghost bnr-page-prev" disabled={blocked||page===1} onClick={()=>change(page-1)} aria-label="Sebelumnya">Sebelumnya</button>
   {pages.length>0&&<div className="bnr-page-numbers">{pages.map(n=><button key={n} type="button" className={'abtn bnr-page-number'+(page===n?' is-current':' ghost')} aria-current={page===n?'page':undefined} aria-label={'Halaman '+n} disabled={blocked} onClick={()=>{if(page!==n)change(n)}}>{n}</button>)}
   {maxPage&&pages.at(-1)<maxPage&&<><span aria-hidden="true">…</span><button type="button" className="abtn ghost bnr-page-number" aria-label={'Halaman '+maxPage} disabled={blocked} onClick={()=>change(maxPage)}>{maxPage}</button></>}</div>}
   <button type="button" className="abtn ghost bnr-page-next" disabled={blocked||!canNext} onClick={()=>change(page+1)}>Berikutnya</button></div>
  {total!==null&&total>100000+size&&<p className="mut small bnr-page-legacy">Persempit pencarian untuk melihat hasil di luar batas halaman.</p>}
  {legacy&&<p className="mut small bnr-page-legacy">Pencarian dan urutan hanya berlaku pada halaman ini sampai backend diperbarui.</p>}
 </nav>
}
