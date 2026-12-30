import {Link} from 'react-router-dom'
import {heroPhotos,publicCoachProfiles} from '../utils/public-content.js'
import {PUBLIC_COACHES} from '../data/config.js'

export function GalleryPreview({gallery}) {
  const photos=heroPhotos(gallery.items,4)
  if(gallery.isPending||!photos.length)return null
  return <section className="alt bnr-home-gallery" aria-labelledby="home-gallery-title">
    <div className="w">
      <div className="bnr-extra-heading">
        <div><h2 id="home-gallery-title">Galeri kegiatan</h2><p className="sub">Momen di lapangan, latihan, dan kebersamaan tim.</p></div>
        <Link to="/gallery" className="btn o bnr-extra-link">Lihat semua foto <span aria-hidden="true">→</span></Link>
      </div>
      <div className="bnr-gallery-preview-grid">
        {photos.map(photo=><figure key={photo.id} className="bnr-preview-photo">
          <div className="bnr-preview-image"><img src={photo.img} alt={photo.alt||photo.title} loading="lazy" decoding="async"/></div>
          <figcaption>{photo.title}</figcaption>
        </figure>)}
      </div>
      {gallery.illustrative&&<p className="bnr-muted-note bnr-preview-note">Foto ilustrasi dari Pexels, bukan dokumentasi resmi B.N.R Academy.</p>}
    </div>
  </section>
}

export function CoachPreview({profiles=PUBLIC_COACHES}) {
  const coaches=publicCoachProfiles(profiles)
  if(!coaches.length)return null
  return <section className="w bnr-home-coaches" aria-labelledby="home-coaches-title">
    <h2 id="home-coaches-title">Kenali pelatih kami</h2>
    <div className="bnr-coach-preview-grid">
      {coaches.map(coach=><article key={coach.id} className="bnr-coach-preview">
        {coach.photo&&<img src={coach.photo} alt={'Pelatih '+coach.name} loading="lazy" decoding="async"/>}
        <div><h3>{coach.name}</h3>{coach.role&&<p>{coach.role}</p>}{coach.license&&<p>{coach.license}</p>}{coach.bio&&<p>{coach.bio}</p>}</div>
      </article>)}
    </div>
  </section>
}

const faq=[
  {question:'Bagaimana cara mendaftar sebagai pemain?',answer:<>Buka halaman <Link to="/pendaftaran">Pendaftaran</Link>, pilih program aktif, lalu lengkapi data calon pemain dan orang tua atau wali.</>},
  {question:'Program apa yang sesuai dengan usia anak saya?',answer:<>Rentang usia dan frekuensi latihan tersedia pada <a href="#program-latihan">program latihan</a> di beranda jika informasi tersebut sudah diisi oleh akademi.</>},
  {question:'Bagaimana proses pembayaran pendaftaran?',answer:<>Pendaftaran ditinjau terlebih dahulu oleh pengelola. Ikuti instruksi pembayaran manual resmi dari akademi dan jangan melakukan transfer sebelum menerima instruksi tersebut.</>},
  {question:'Bagaimana cara mengaktifkan akun pemain?',answer:<>Aktivasi dilakukan setelah menerima undangan resmi dari akademi. Gunakan halaman <Link to="/daftar-akun">Aktivasi Akun</Link> sesuai instruksi yang diterima.</>},
  {question:'Di mana saya dapat melihat jadwal latihan?',answer:<>Pemain yang telah memiliki akun aktif dapat membuka <Link to="/login">Portal Akademi</Link> untuk melihat jadwal latihan.</>}
]
export function HomeFAQ(){
  return <section className="w bnr-home-faq" aria-labelledby="home-faq-title">
    <div className="bnr-faq-intro">
      <h2 id="home-faq-title">Pertanyaan umum</h2>
      <p className="sub">Informasi pendaftaran dan kegiatan untuk calon pemain serta orang tua.</p>
      <Link className="bnr-extra-text-link" to="/contact">Informasi kontak akademi <span aria-hidden="true">→</span></Link>
    </div>
    <div className="bnr-faq-list">
      {faq.map(({question,answer})=><details key={question} name="bnr-home-faq">
        <summary>{question}<span className="bnr-faq-indicator" aria-hidden="true"/></summary>
        <div className="bnr-faq-answer">{answer}</div>
      </details>)}
    </div>
  </section>
}
