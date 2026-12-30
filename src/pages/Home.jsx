import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { getHomeMedia, subscribeMedia } from '../services/media.js'
import './HomeMedia.css'
import './HomeExtras.css'
import {GalleryPreview,CoachPreview,HomeFAQ} from '../components/HomePublicExtras.jsx'
import Reveal from '../components/Reveal.jsx'
import HeroWall from '../components/HeroWall.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import OwnerIcon from '../components/OwnerIcon.jsx'
import { FEATURES } from '../data/config.js'
import {usePublicGallery,usePublicPrograms} from '../hooks/usePublicContent.js'
import {programDetails} from '../utils/public-content.js'

const dirs = ['left', 'up', 'right']
const featureIcons = ['award', 'trend', 'stadium']
const programIcons = ['sprout', 'target', 'zap']

export default function Home() {
  const [homePhoto,setHomePhoto] = useState(null)
  const [heroMotion,setHeroMotion]=useState(false)
  const gallery=usePublicGallery()
  const program=usePublicPrograms()
  useEffect(() => {
    let active=true
    const refresh=()=>getHomeMedia().then(item=>{if(active)setHomePhoto(item)}).catch(()=>{})
    refresh()
    const unsubscribe=subscribeMedia(refresh)
    return ()=>{active=false;unsubscribe()}
  },[])
  return (
    <>
    <section className="hero bnr-public-hero" data-hero-running={heroMotion}>
      <HeroWall items={gallery.items} onMotionChange={setHeroMotion}/>
      <div className="hero-in">
        <div className="hero-text">
          <span className="tag"><i className="dot"/> Pendaftaran Pemain</span>
          <h1>Wujudkan Bakat <span>Futsal</span> Anak Anda</h1>
          <p className="lead">Program latihan terstruktur untuk mengembangkan potensi pemain muda, keterampilan, dan kerja sama tim.</p>
          <div className="cta"><Link className="btn lg" to="/pendaftaran">Daftar Sekarang <span aria-hidden="true">→</span></Link><Link className="btn lg o" to="/gallery">Lihat Galeri</Link></div>
          {gallery.illustrative&&!gallery.isPending&&<small className="bnr-hero-credit">Foto latar ilustrasi · <Link to="/gallery">Lihat galeri</Link></small>}
        </div>
        <div className="hero-visual">
          <div className="ball-card"><BrandLogo className="ball-logo" fetchPriority="high"/></div>
          <div className="float f1"><em><OwnerIcon name="award" size={21}/></em><div><b>Program Latihan</b><small>Teknik &amp; kerja sama</small></div></div>
          <div className="float f2"><em><OwnerIcon name="sparkles" size={21}/></em><div><b>Pembinaan Pemain</b><small>Pengembangan potensi</small></div></div>
        </div>
      </div>
    </section>

      {homePhoto?.img && <section className="w home-media-feature" aria-label="Sorotan foto Akademi">
        <div className="home-media-feature-grid">
          <img src={homePhoto.img} alt={homePhoto.title || 'Kegiatan B.N.R Academy'} decoding="async"/>
          <div className="home-media-feature-copy">
            <span className="section-eyebrow">SOROTAN AKADEMI</span>
            <h2>{homePhoto.title || 'Sorotan Akademi'}</h2>
            {homePhoto.description && <p>{homePhoto.description}</p>}
          </div>
        </div>
      </section>}

      <div className="w bnr-public-section">
        <span className="section-eyebrow">KEUNGGULAN KAMI</span>
        <Reveal as="h2" anim="down">Mengapa Memilih Kami?</Reveal>
        <Reveal as="p" anim="down" delay={100} className="sub">Tiga alasan orang tua mempercayakan putranya kepada kami.</Reveal>
        <div className="grid">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} anim={dirs[i % 3]} delay={i * 120} className="card">
              <div className="ic"><OwnerIcon name={featureIcons[i]} size={27}/></div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </Reveal>
          ))}
        </div>
      </div>

      <div id="program-latihan" className="alt bnr-public-programs">
        <div className="w">
          <span className="section-eyebrow">PILIH KELASMU</span>
          <Reveal as="h2" anim="down">Program Latihan</Reveal>
          <Reveal as="p" anim="down" delay={100} className="sub">Pilih program sesuai usia dan tujuan.</Reveal>
          <div className="grid">
            {program.isPending?<p role="status" className="mut">Memuat program latihan…</p>:program.isError?<p role="status" className="mut">Program belum bisa dimuat. <button className="linkbtn" onClick={()=>program.refetch()}>Coba lagi</button></p>:!program.data?.length?<p className="mut">Belum ada program aktif.</p>:program.data.map((p, i) => (
              <Reveal key={p.id} anim="zoom" delay={i * 120} className="card">
                <div className="ic"><OwnerIcon name={programIcons[i % programIcons.length]} size={27}/></div>
                <h3>{p.name}</h3>
                <p>{p.description}</p>
                {programDetails(p).length>0&&<span className="price">{programDetails(p).join(' · ')}</span>}
                <Link className="bnr-program-link" to={'/pendaftaran?program='+encodeURIComponent(p.id)}>Pilih program <span aria-hidden="true">→</span></Link>
              </Reveal>
            ))}
          </div>
        </div>
      </div>

      <section className="journey-section bnr-public-journey">
        <div className="w">
          <Reveal as="div" anim="up" className="section-heading">
            <span className="section-eyebrow">PERJALANAN DI AKADEMI</span>
            <h2>Mulai perjalanan futsalmu di sini</h2>
            <p className="sub">Proses yang jelas dari pendaftaran hingga mengikuti latihan bersama tim.</p>
          </Reveal>
          <div className="journey-grid">
            {[
              { n: '01', icon: 'file-check', title: 'Daftar Online', text: 'Isi formulir pendaftaran dan lengkapi informasi calon pemain.' },
              { n: '02', icon: 'check-circle', title: 'Konfirmasi', text: 'Ikuti tahapan konfirmasi dan pembayaran sesuai informasi akademi.' },
              { n: '03', icon: 'ball', title: 'Mulai Berlatih', text: 'Akses portal pemain untuk melihat jadwal latihan.' },
            ].map((step, i) => (
              <Reveal key={step.n} anim="up" delay={i * 100} className="journey-card">
                <span className="journey-number">{step.n}</span>
                <span className="journey-icon" aria-hidden="true"><OwnerIcon name={step.icon} size={30}/></span>
                <h3>{step.title}</h3><p>{step.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <GalleryPreview gallery={gallery}/>
      <CoachPreview/>
      <HomeFAQ/>
      <section className="w academy-cta bnr-public-cta">
        <div className="academy-cta-inner">
          <div><span className="section-eyebrow">BERGABUNG BERSAMA KAMI</span><h2>Siap menjadi bagian dari tim?</h2><p>Temukan program latihan yang sesuai dan mulai mengembangkan potensimu di lapangan.</p></div>
          <div className="academy-cta-actions"><Link className="btn lg" to="/pendaftaran">Mulai Pendaftaran →</Link><Link className="btn lg o" to="/login">Masuk Portal</Link></div>
        </div>
      </section>
    </>
  )
}
