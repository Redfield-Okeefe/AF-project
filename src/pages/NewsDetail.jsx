import LoadingState from '../components/LoadingState.jsx'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Reveal from '../components/Reveal.jsx'
import { getNews, listNews, paragraf } from '../services/news.js'
import {isPublicArticle,publicArticles} from '../utils/public-content.js'
import { fmtTanggal } from '../utils/format.js'

export default function NewsDetail() {
  const { slug } = useParams()
  const [berita, setBerita] = useState(undefined) // undefined = memuat, null = tidak ada
  const [lain, setLain] = useState([])
  const [error,setError]=useState('')

  useEffect(() => {
    let batal = false
    setBerita(undefined);setError('')
    getNews(slug).then((b) => { if (!batal) setBerita(isPublicArticle(b)?b:null) }).catch(e=>{if(!batal)setError(e.message)})
    listNews().then((l) => { if (!batal) setLain(publicArticles(l)) }).catch(() => {})
    return () => { batal = true }
  }, [slug])

  useEffect(() => {
    if (berita) document.title = `${berita.judul} — B.N.R Futsal Academy`

  }, [berita])

  if(error)return <div className="w" role="alert">{error}</div>
  if (berita === undefined) return <div className="w"><LoadingState label="Menyiapkan artikel…"/></div>

  if (berita === null) {
    return (
      <div className="w article">
        <h2>Berita tidak ditemukan</h2>
        <p className="sub">Artikel yang kamu cari mungkin sudah dihapus atau alamatnya salah.</p>
        <Link className="btn lg" to="/berita">← Kembali ke Berita</Link>
      </div>
    )
  }

  const wa = `https://wa.me/?text=${encodeURIComponent(`${berita.judul}\n${window.location.href}`)}`
  const terkait = lain
    .filter((b) => b.id !== berita.id)
    .sort((a, b) => Number(b.kategori === berita.kategori) - Number(a.kategori === berita.kategori))
    .slice(0, 3)

  return (
    <div className="w">
      <article className="article">
        <Link className="back" to="/berita">← Semua berita</Link>
        <Reveal anim="up">
          <span className="ntag">{berita.kategori}</span>
          <h1>{berita.judul}</h1>
          <small className="mut">{fmtTanggal(berita.tanggal)}</small>
          <div className="ncover big article-cover" >{berita.gambar?<img src={berita.gambar} alt={berita.judul} decoding="async"/>:<span aria-hidden="true">BNR</span>}</div>
        </Reveal>

        <div className="article-body">
          {paragraf(berita.isi).map((p, i) => <p key={i}>{p}</p>)}
        </div>

        <div className="share">
          <span>Bagikan:</span>
          <a className="btn wa" href={wa} target="_blank" rel="noopener noreferrer">Bagikan ke WhatsApp</a>
        </div>
      </article>

      {terkait.length > 0 && (
        <section className="related">
          <h2>Berita Lainnya</h2>
          <div className="news-grid">
            {terkait.map((b) => (
              <Link key={b.id} to={`/berita/${b.slug}`} className="card ncard in">
                <div className="ncover" >{b.gambar?<img src={b.gambar} alt="" loading="lazy" decoding="async"/>:<span aria-hidden="true">BNR</span>}</div>
                <div className="nbody">
                  <span className="ntag">{b.kategori}</span>
                  <h3>{b.judul}</h3>
                  <small>{fmtTanggal(b.tanggal)}</small>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
