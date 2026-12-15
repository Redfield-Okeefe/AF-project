import {useConfirm,ConfirmButton} from '../../components/ActionConfirmation.jsx'
import PortalSearchInput from '../../components/PortalSearchInput.jsx'
import PortalDateInput from '../../components/PortalDateInput.jsx'
import LoadingState from '../../components/LoadingState.jsx'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { KATEGORI_BERITA, WARNA_BERITA } from '../../data/config.js'
import { deleteNews, listNews, saveNews, newsApiEnabled } from '../../services/news.js'
import { coverStyle, fmtTanggal } from '../../utils/format.js'
import { iso } from '../../services/db.js'
import OwnerIcon from '../../components/OwnerIcon.jsx'
import OwnerPageHeading from '../../components/OwnerPageHeading.jsx'
import PublicationFields from '../../components/PublicationFields.jsx'
import {scheduleError,wibLocal} from '../../utils/content-schedule.js'

const kosong = () => ({
  status:'belum_terbit', publish_at:'', judul: '', kategori: KATEGORI_BERITA[0], tanggal: iso(),
  ringkas: '', isi: '', emoji: '📰', warna: WARNA_BERITA[0].value, gambar: '',
})

// Perkecil foto (lebar maks 900px) supaya muat di penyimpanan browser
function kompres(file, lebarMaks = 900) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png|webp|gif)$/i.test(file.type)) return reject(new Error('Format gambar harus JPG, PNG, WEBP, atau GIF.'))
    if (file.size > 8 * 1024 * 1024) return reject(new Error('Gambar terlalu besar. Maksimal 8 MB.'))
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const skala = Math.min(1, lebarMaks / img.width)
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * skala)
      c.height = Math.round(img.height * skala)
      const ctx = c.getContext('2d')
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error('Tidak dapat memproses gambar.')); return }
      ctx.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.72))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Gambar tidak bisa dibaca.')) }
    img.src = url
  })
}

export default function KelolaBerita() {
 const confirm=useConfirm()
  const [daftar, setDaftar] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(null) // null = tampil daftar
  const [saving, setSaving] = useState(false)
  const [uploading,setUploading]=useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [query,setQuery]=useState(''),[filter,setFilter]=useState('')
  const visible=daftar.filter(b=>(!filter||b.status===filter)&&[b.judul,b.kategori].some(v=>String(v||'').toLowerCase().includes(query.toLowerCase())))
  const timer = useRef(null)

  const muat = () =>
    listNews(true).then(setDaftar).catch((e) => setError(e.message)).finally(() => setLoading(false))

  useEffect(() => { muat(); return () => clearTimeout(timer.current) }, [])
  useEffect(()=>{if(form||saving)return;const refresh=()=>{if(document.visibilityState==='visible')muat()};const id=setInterval(refresh,30000);window.addEventListener('focus',refresh);return()=>{clearInterval(id);window.removeEventListener('focus',refresh)}},[Boolean(form),saving])

  const info = (t) => {
    setToast(t)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 2500)
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const bukaForm = (b) => { setError(''); setForm(b ? { ...b } : kosong()) }

  const pilihFoto = async (e) => {
    const file = e.target.files?.[0]
    if (!file||uploading||saving) return
    setError('');setUploading(true)
    try {
      const gambar = await kompres(file)
      setForm((f) => ({ ...f, gambar }))
    } catch (err) {
      setError(err.message)
    }
    finally {setUploading(false);e.target.value = ''}
  }

  const simpan = async (e) => {
    e.preventDefault()
    if(saving||uploading)return
    if (!form.judul.trim() || !form.ringkas.trim() || !form.isi.trim()) {
      setError('Judul, ringkasan, dan isi berita wajib diisi.')
      return
    }
    if (!form.tanggal || !/^\d{4}-\d{2}-\d{2}$/.test(form.tanggal) || Number.isNaN(new Date(`${form.tanggal}T00:00:00`).getTime())) {
      setError('Tanggal berita tidak valid.')
      return
    }
    if (form.gambar && !form.gambar.startsWith('data:image/') && !/^https:\/\/[^\s]+$/i.test(form.gambar)) {
      setError('Tautan gambar harus menggunakan HTTPS atau unggah gambar dari perangkat.')
      return
    }
    if(form.status==='terjadwal'){const err=scheduleError(form.publish_at);if(err){setError(err);return}}
    setSaving(true)
    setError('')
    try {
      await saveNews({ ...form, tanggal:form.status==='terjadwal'?form.publish_at.slice(0,10):form.tanggal, judul: form.judul.trim(), ringkas: form.ringkas.trim(), isi: form.isi.trim() })
      await muat()
      info(form.status==='terjadwal'?'Berita dijadwalkan ✓':form.id ? 'Berita diperbarui ✓' : form.status!=='terbit'?'Berita disimpan ✓':'Berita diterbitkan ✓')
      setForm(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const hapus = async (b) => {
    if (!await confirm(b.status==='terjadwal'?`Batalkan jadwal berita "${b.judul}"?`:`Tarik berita "${b.judul}" dari publikasi?`)) return
    try {
      await deleteNews(b.id)
      await muat()
      info('Berita menjadi belum terbit')
    } catch (err) {
      setError(err.message)
    }
  }

  /* ---------- Form tambah / ubah ---------- */
  if (form) {
    return (
      <div className="view active adm owner-admin-page owner-news-refined">
        <div className="bnr-editor-heading"><div><h2>{form.id?'Ubah berita':'Tulis berita'}</h2><p className="mut">Lengkapi isi dan tentukan waktu publikasi.</p></div><button type="button" className="abtn ghost" onClick={()=>setForm(null)} disabled={saving||uploading}><OwnerIcon name="arrow-left" size={16}/> Kembali</button></div>
        <form className="bnr-news-editor" onSubmit={simpan} noValidate aria-busy={saving}>
          {error&&<div className="alert err bnr-editor-error" role="alert">{error}</div>}
          <section className="card bnr-editor-content">
            <h3>Isi berita</h3>
            <label>Judul<input required value={form.judul} onChange={set('judul')} maxLength={140} placeholder="Judul berita"/></label>
            <label>Kategori<select value={form.kategori} onChange={set('kategori')}>{KATEGORI_BERITA.map(k=><option key={k}>{k}</option>)}</select></label>
            <label>Ringkasan <small className="mut">{form.ringkas.length}/220</small><textarea required rows={3} value={form.ringkas} onChange={set('ringkas')} maxLength={220} placeholder="Ringkasan singkat berita"/></label>
            <label>Isi berita<textarea required rows={9} value={form.isi} onChange={set('isi')} maxLength={30000} placeholder="Tulis isi berita di sini…"/></label>
          </section>
          <aside className="bnr-editor-side">
            <section className="card bnr-editor-cover"><h3>Gambar sampul</h3><div className="ncover bnr-cover-preview" style={coverStyle(form)}>{!form.gambar&&<OwnerIcon name="camera" size={28}/>}</div><label>Unggah gambar<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={pilihFoto} disabled={saving||uploading}/></label><small className="mut">{uploading?'Menyiapkan gambar…':'JPG, PNG, WEBP atau GIF · Maks. 8 MB'}</small><label>Tautan gambar (opsional)<input value={form.gambar.startsWith('data:')?'':form.gambar} onChange={set('gambar')} placeholder="https://..."/></label>{form.gambar&&<ConfirmButton question="Hapus gambar ini?" confirmTitle="Hapus gambar?" type="button" className="abtn ghost" onClick={()=>setForm(f=>({...f,gambar:''}))} disabled={saving||uploading}>Hapus gambar</ConfirmButton>}</section>
            <section className="card bnr-editor-publish"><PublicationFields mode={form.status} onMode={status=>setForm(f=>({...f,status,...(status!=='terjadwal'?{publish_at:'',tanggal:f.tanggal>wibLocal().slice(0,10)?wibLocal().slice(0,10):f.tanggal}:{})}))} at={form.publish_at} onAt={publish_at=>setForm(f=>({...f,publish_at}))} allowDraft allowSchedule={newsApiEnabled} disabled={saving||uploading}/>{form.status!=='terjadwal'&&<label>Tanggal berita<PortalDateInput type="date" value={form.tanggal} max={wibLocal().slice(0,10)} onChange={set('tanggal')}/></label>}</section>
          </aside>
          <div className="bnr-editor-footer"><ConfirmButton question="Batalkan perubahan yang belum disimpan?" confirmTitle="Batalkan perubahan?" type="button" className="abtn danger bnr-cancel" onClick={()=>setForm(null)} disabled={saving||uploading}>Batal</ConfirmButton><button type="submit" className="abtn" disabled={saving||uploading}>{uploading?'Menyiapkan gambar…':saving?'Menyimpan…':form.status==='terjadwal'?'Jadwalkan berita':form.status==='belum_terbit'?'Simpan draf':'Terbitkan berita'}</button></div>
        </form>
      </div>
    )
  }

  /* ---------- Daftar berita ---------- */
  return (
    <div className="view active adm owner-admin-page owner-news-refined">
      <OwnerPageHeading icon="news" title="Kelola berita" description="Publikasikan informasi dan kabar terbaru akademi." meta={`${daftar.length} berita`} actions={<button type="button" className="abtn" onClick={() => bukaForm()}><OwnerIcon name="news" size={16}/> Tulis Berita</button>}/>
      <div className="owner-page-section-title"><div><h3>Daftar berita</h3><p>Kelola publikasi yang sudah dibuat</p></div></div>

      {error && <div className="alert err" role="alert">{error}</div>}
      {loading && <LoadingState label="Menyiapkan daftar berita…"/>}
      {!loading && daftar.length === 0 && <div className="card"><p className="mut">Belum ada berita. Klik "Tulis Berita" untuk membuat yang pertama.</p></div>}

      <div className="owner-content-summary"><div><span>Seluruh berita</span><strong>{loading?'—':daftar.length}</strong></div><div><span>Terbit</span><strong>{loading?'—':daftar.filter(b=>b.status==='terbit').length}</strong></div><div><span>Belum terbit</span><strong>{loading?'—':daftar.filter(b=>b.status==='belum_terbit').length}</strong></div><div><span>Terjadwal</span><strong>{loading?'—':daftar.filter(b=>b.status==='terjadwal').length}</strong></div></div>
      <div className="owner-content-filters"><PortalSearchInput type="search" aria-label="Cari berita" placeholder="Cari judul atau kategori..." value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Filter berita" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Semua status</option><option value="terbit">Terbit</option><option value="belum_terbit">Belum terbit</option><option value="terjadwal">Terjadwal</option></select></div>
      {!loading&&daftar.length>0&&!visible.length&&<p className="mut">Tidak ada berita yang cocok.</p>}
      <div className="owner-news-grid bnr-news-list">{visible.map((b) => (
        <div key={b.id} className="card adm-row owner-news-row">
          <div className="ncover adm-thumb" style={coverStyle(b)}>{!b.gambar && b.emoji}</div>
          <div className="adm-info">
            <div className="bnr-person-title"><b>{b.judul}</b><span className={'bnr-status '+(b.status==='terbit'?'is-active':b.status==='terjadwal'?'is-pending':'is-neutral')}>{b.status==='terbit'?'Terbit':b.status==='terjadwal'?'Terjadwal':'Draf'}</span></div><small className="mut">{b.kategori} · {b.status==='terjadwal'?(b.publish_at||'').replace('T',' ')+' WIB':fmtTanggal(b.tanggal)}</small>
          </div>
          <div className="adm-btns">
            {b.status==='terbit'&&<Link className="abtn ghost" to={`/berita/${b.slug}`} target="_blank">Lihat</Link>}
            <button type="button" className="abtn academy-edit" onClick={() => bukaForm(b)}>Ubah</button>
            {['terbit','terjadwal'].includes(b.status)&&<button type="button" className="abtn danger academy-danger" onClick={() => hapus(b)}>{b.status==='terjadwal'?'Batalkan jadwal':'Tarik publikasi'}</button>}
          </div>
        </div>
      ))}</div>

      {toast&&<div className="toast show" role="status">{toast}</div>}
    </div>
  )
}
