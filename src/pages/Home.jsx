import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { getHomeMedia, subscribeMedia } from '../services/media.js'
import { programs } from '../services/registrations.js'
import './HomeMedia.css'
import BrandLogo from '../components/BrandLogo.jsx'
import OwnerIcon from '../components/OwnerIcon.jsx'
import { thumbnailUrl, thumbnailSrcSet } from '../utils/responsive-image.js'

const features=[
  ['ball','Teknik dasar','Latihan penguasaan bola, passing, dan koordinasi.'],
  ['target','Perkembangan pemain','Materi latihan sesuai program dan perkembangan peserta.'],
  ['players','Kerja sama tim','Belajar disiplin, komunikasi, dan sportivitas di lapangan.'],
]
const steps=[
  ['file-check','Daftar online','Lengkapi formulir pendaftaran calon pemain.'],
  ['check-circle','Konfirmasi','Ikuti petunjuk konfirmasi dan pembayaran akademi.'],
  ['calendar','Mulai berlatih','Lihat jadwal dan pengumuman melalui portal pemain.'],
]
export default function Home(){
  const [homePhoto,setHomePhoto]=useState(null)
  const [catalog,setCatalog]=useState({items:[],loading:true,error:false})
  const [revision,setRevision]=useState(0)
  useEffect(()=>{
    let active=true
    const refresh=()=>getHomeMedia().then(item=>{if(active)setHomePhoto(item)}).catch(()=>{})
    refresh()
    const unsubscribe=subscribeMedia(refresh)
    return()=>{active=false;unsubscribe()}
  },[])
  useEffect(()=>{
    let active=true
    setCatalog({items:[],loading:true,error:false})
    programs().then(r=>{if(active)setCatalog({items:r.items,loading:false,error:false})})
      .catch(()=>{if(active)setCatalog({items:[],loading:false,error:true})})
    return()=>{active=false}
  },[revision])
  return <div className="bnr-home-refined">
    <section className="bnr-home-intro">
      <div className="bnr-home-container bnr-home-hero">
        <div className="bnr-home-copy">
          <h1>Wujudkan bakat futsal anak Anda.</h1>
          <p>Kenali program latihan B.N.R Academy dan kembangkan kemampuan, disiplin, serta kerja sama tim melalui futsal.</p>
          <div className="bnr-home-actions"><Link className="btn lg" to="/pendaftaran">Daftar sekarang <OwnerIcon name="arrow" size={18}/></Link><Link className="btn lg o" to="/contact">Hubungi kami</Link></div>
          <a className="bnr-home-anchor" href="#program-latihan">Lihat program latihan <OwnerIcon name="chevron" size={16}/></a>
        </div>
        <div className="bnr-home-brand" aria-hidden="true"><BrandLogo className="bnr-home-logo" alt="" fetchPriority="high"/></div>
      </div>
    </section>

    <section className="bnr-home-container bnr-home-section" id="program-latihan">
      <div className="bnr-home-heading"><h2>Program latihan</h2><p>Pilih program aktif yang tersedia saat pendaftaran.</p></div>
      {catalog.loading?<p role="status" className="bnr-home-notice">Memuat program aktif…</p>:catalog.error?<div className="bnr-home-notice" role="alert">Program belum dapat dimuat. <button type="button" className="btn o" onClick={()=>setRevision(r=>r+1)}>Muat ulang</button></div>:catalog.items.length===0?<p className="bnr-home-notice">Belum ada program aktif.</p>:<div className="bnr-home-grid">
        {catalog.items.map(p=><article key={p.id} className="bnr-home-program">
          <h3>{p.name}</h3>
          {p.description&&<p>{p.description}</p>}
          <ul className="bnr-home-program-details">
            {p.min_age_years!=null&&p.max_age_years!=null&&<li><OwnerIcon name="players" size={17}/> Usia {p.min_age_years}–{p.max_age_years} tahun</li>}
            {p.weekly_sessions!=null&&<li><OwnerIcon name="calendar" size={17}/> {p.weekly_sessions} sesi per minggu</li>}
          </ul>
        </article>)}
      </div>}
    </section>

    {homePhoto?.img&&<section className="bnr-home-container home-media-feature" aria-label="Sorotan foto Akademi">
      <div className="home-media-feature-grid">
        <img src={thumbnailUrl(homePhoto.img,960)} srcSet={thumbnailSrcSet(homePhoto.img,[480,960,1440])} sizes="(max-width: 760px) 100vw, 660px" alt={homePhoto.title||'Kegiatan B.N.R Academy'} width={homePhoto.width||800} height={homePhoto.height||500} loading="lazy" decoding="async"/>
        <div className="home-media-feature-copy"><h2>{homePhoto.title||'Sorotan akademi'}</h2>{homePhoto.description&&<p>{homePhoto.description}</p>}</div>
      </div>
    </section>}

    <section className="bnr-home-section bnr-home-band">
      <div className="bnr-home-container">
        <div className="bnr-home-heading"><h2>Fokus latihan</h2></div>
        <div className="bnr-home-grid">{features.map(([icon,title,text])=><article className="bnr-home-feature" key={title}><OwnerIcon name={icon} size={25}/><h3>{title}</h3><p>{text}</p></article>)}</div>
      </div>
    </section>
    <section className="bnr-home-container bnr-home-section">
      <div className="bnr-home-heading"><h2>Cara bergabung</h2></div>
      <div className="bnr-home-grid">{steps.map(([icon,title,text])=><article className="bnr-home-feature" key={title}><OwnerIcon name={icon} size={25}/><h3>{title}</h3><p>{text}</p></article>)}</div>
      <div className="bnr-home-bottom"><h2>Siap bergabung?</h2><Link className="btn lg" to="/pendaftaran">Mulai pendaftaran <OwnerIcon name="arrow" size={18}/></Link></div>
    </section>
  </div>
}
