import {Link} from 'react-router-dom'
import {useEffect,useState} from 'react'
import {getHomeMedia,subscribeMedia} from '../services/media.js'
import {usePublicGallery,usePublicPrograms,usePublicNews} from '../hooks/usePublicContent.js'
import {programDetails,heroPhotos} from '../utils/public-content.js'
import {fmtTanggal} from '../utils/format.js'
import './HomeMedia.css'
import HeroWall from '../components/HeroWall.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import OwnerIcon from '../components/OwnerIcon.jsx'

export default function Home(){
  const [homePhoto,setHomePhoto]=useState(null)
  const [heroMotion,setHeroMotion]=useState(false)
  const gallery=usePublicGallery()
  const program=usePublicPrograms()
  const news=usePublicNews()
  useEffect(()=>{
    let active=true
    const refresh=()=>getHomeMedia().then(item=>{if(active)setHomePhoto(item)}).catch(()=>{})
    refresh()
    const unsubscribe=subscribeMedia(refresh)
    return ()=>{active=false;unsubscribe()}
  },[])
  return <>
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
    <section className="w bnr-public-programs bnr-editorial-section" aria-labelledby="program-title">
      <div className="bnr-section-heading"><div><h2 id="program-title">Program Latihan</h2><p className="sub">Pilih program sesuai usia dan tujuan.</p></div><Link className="bnr-text-link" to="/pendaftaran">Pendaftaran →</Link></div>
      {program.isPending?<p role="status" className="mut">Memuat program latihan…</p>:program.isError?<p role="status" className="mut">Program belum bisa dimuat. <button className="linkbtn" onClick={()=>program.refetch()}>Coba lagi</button></p>:!program.data?.length?<p className="mut">Belum ada program aktif.</p>:
        <div className="bnr-program-list">{program.data.map(p=><article className="bnr-program-item" key={p.id}>
          <div className="bnr-program-info"><h3>{p.name}</h3>{p.description&&<p>{p.description}</p>}<div className="bnr-program-meta">{programDetails(p).map(d=><span key={d}>{d}</span>)}</div></div>
          <Link className="bnr-text-link" to={'/pendaftaran?program='+encodeURIComponent(p.id)} aria-label={'Daftar program '+p.name}>Pilih program →</Link>
        </article>)}</div>}
    </section>
    <section className="bnr-about-section">
      <div className="w bnr-editorial-section bnr-about-grid">
        <div className="bnr-about-image">
          {homePhoto?.img?<img src={homePhoto.img} alt={homePhoto.title||'Sorotan BNR Academy'} loading="lazy" decoding="async"/>:<BrandLogo className="bnr-about-logo"/>}
        </div>
        <div><h2>Tentang BNR Academy</h2><p className="sub">Tempat pemain muda berlatih, membangun karakter, dan berkembang melalui futsal.</p>
          {homePhoto?.title&&<h3>{homePhoto.title}</h3>}{homePhoto?.description&&<p>{homePhoto.description}</p>}
          <ul className="bnr-about-list"><li><OwnerIcon name="target" size={21}/> Latihan teknik dan taktik</li><li><OwnerIcon name="trend" size={21}/> Perkembangan bertahap</li><li><OwnerIcon name="stadium" size={21}/> Kerja sama dan disiplin</li></ul>
        </div>
      </div>
    </section>
    <section className="w bnr-editorial-section">
      <div className="bnr-section-heading"><div><h2>Galeri Kegiatan</h2><p className="sub">Momen latihan, pertandingan, dan kebersamaan.</p></div><Link to="/gallery" className="bnr-text-link">Lihat semua →</Link></div>
      <div className="bnr-home-gallery">{heroPhotos(gallery.items,4).map(photo=><Link to="/gallery" key={photo.id} className="bnr-home-photo"><img src={photo.img} alt={photo.alt} loading="lazy" decoding="async"/><span>{photo.title}</span></Link>)}</div>
      {gallery.illustrative&&!gallery.isPending&&<p className="bnr-muted-note">Foto ilustrasi dari Pexels, bukan dokumentasi resmi akademi.</p>}
    </section>
    <section className="bnr-join-section"><div className="w bnr-editorial-section">
      <h2>Cara Bergabung</h2>
      <ol className="bnr-join-steps">{[
        ['file-check','Daftar','Lengkapi data dan pilih program latihan.'],
        ['check-circle','Peninjauan','Pengelola meninjau pendaftaran dan memberi informasi berikutnya.'],
        ['ball','Aktivasi akun','Gunakan undangan aktivasi untuk mengakses portal pemain.']
      ].map(([icon,title,desc])=><li key={title}><OwnerIcon name={icon} size={24}/><div><h3>{title}</h3><p>{desc}</p></div></li>)}</ol>
    </div></section>
    {news.data?.length>0&&<section className="w bnr-editorial-section bnr-home-news">
      <div className="bnr-section-heading"><div><h2>Berita Terbaru</h2><p className="sub">Kegiatan dan prestasi akademi.</p></div><Link className="bnr-text-link" to="/berita">Semua berita →</Link></div>
      {news.isPending?<p role="status" className="mut">Memuat berita…</p>:news.isError?<p className="mut">Berita belum dapat dimuat.</p>:news.data?.length?<div className="bnr-home-news-list">{news.data.slice(0,3).map(b=><Link key={b.id} to={'/berita/'+b.slug}><small>{fmtTanggal(b.tanggal)} · {b.kategori}</small><h3>{b.judul}</h3><p>{b.ringkas}</p></Link>)}</div>:<p className="mut">Belum ada berita yang dipublikasikan.</p>}
    </section>}
    <section className="w academy-cta bnr-public-cta"><div className="academy-cta-inner"><div><h2>Siap bergabung bersama BNR?</h2><p>Temukan program latihan yang sesuai dan mulai perjalanan futsalmu.</p></div><div className="academy-cta-actions"><Link className="btn lg" to="/pendaftaran">Mulai Pendaftaran →</Link><Link className="btn lg o" to="/login">Masuk Portal</Link></div></div></section>
  </>
}
