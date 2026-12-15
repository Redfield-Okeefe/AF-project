import {ConfirmButton} from '../../components/ActionConfirmation.jsx'
import OwnerIcon from '../../components/OwnerIcon.jsx'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Avatar from '../../components/Avatar.jsx'
import { kompresFoto } from '../../utils/image.js'
import { useToast } from '../../utils/useToast.jsx'
import { academy,academyApiEnabled } from '../../services/academy.js'
import { useSaya } from './useSaya.js'

export default function Profil() {
  const { profil, simpan } = useOutletContext()
  const { kelas } = useSaya()
  const [form, setForm] = useState(profil),[edit,setEdit]=useState(false)
  const [remoteClasses,setRemoteClasses]=useState(null),[classError,setClassError]=useState('')
  useEffect(()=>{if(!academyApiEnabled)return;let live=true;academy.classes().then(r=>{if(live)setRemoteClasses(r.items)}).catch(e=>{if(live)setClassError(e.message)});return()=>{live=false}},[])
  useEffect(()=>{if(!edit)setForm(profil)},[profil,edit])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [toast, info] = useToast()
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const foto = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try { const d = await kompresFoto(file); if(edit)setForm(f=>({...f,foto:d}));else {await simpan({...profil,foto:d});info('Foto profil diperbarui')} } catch (err) { setError(err.message);info(err.message) }
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const wa = (form.wa||'').replace(/[\s-]/g, '')
    if (form.nama.trim().length < 3) return setError('Nama minimal 3 huruf.')
    if (wa && !/^(\+62|62|0)8[0-9]{7,12}$/.test(wa)) return setError('Nomor WhatsApp tidak valid.')
    setSaving(true)
    try { await simpan({ ...form, nama: form.nama.trim(), wa, lisensi: (form.lisensi||'').trim() }); setEdit(false); info('Profil disimpan ✓') } catch (err) { setError(err.message) } finally { setSaving(false) }
  }

  const names=academyApiEnabled?(remoteClasses?.map(k=>k.name)||[]):kelas.map(k=>k.nama)
  const begin=()=>{setForm(profil);setError('');setEdit(true)}
  const removePhoto=async()=>{try{if(edit)setForm(f=>({...f,foto:''}));else{await simpan({...profil,foto:''});info('Foto dihapus')}}catch(e){info(e.message)}}
  const shown=edit?form:profil
  return <div className="view active bio coach-profile-page bnr-coach-bio">
    <section className="profile card">
      <div className="bnr-bio-identity"><div className="avatar-wrap"><Avatar big foto={shown.foto} nama={shown.nama}/><label className="avatar-edit" title="Ganti foto" aria-label="Ganti foto profil"><OwnerIcon name="camera" size={18}/><input type="file" accept="image/*" hidden onChange={foto}/></label></div><div className="bnr-bio-name"><h2>{shown.nama}</h2><p className="mut">{shown.email}</p><span className="pill ok">● Pelatih aktif</span>{shown.foto&&<ConfirmButton question="Hapus gambar ini?" confirmTitle="Hapus gambar?" type="button" className="linkbtn small" onClick={removePhoto}>Hapus foto</ConfirmButton>}</div></div>
      <div className="coach-profile-count"><b>{academyApiEnabled&&!remoteClasses?'—':names.length}</b><small>Kelas diampu</small></div>
      {!edit&&<button type="button" className="abtn full-btn" onClick={begin}><OwnerIcon name="user" size={17}/> Ubah data pribadi</button>}
    </section>
    <div className="detail">
      {edit?<form className="card" onSubmit={submit} noValidate><header><h3>Ubah data pribadi</h3><p className="mut small">Perbarui kontak dan lisensi kepelatihan.</p></header>{error&&<div className="alert err" role="alert">{error}</div>}<label>Nama lengkap<input value={form.nama} onChange={set('nama')} maxLength={80} autoComplete="name"/></label><label>Email (tidak dapat diubah)<input value={form.email} disabled readOnly/></label><div className="f2"><label>No WhatsApp<input type="tel" value={form.wa||''} onChange={set('wa')} placeholder="08xxxxxxxxxx" autoComplete="tel"/></label><label>Lisensi kepelatihan<input value={form.lisensi||''} onChange={set('lisensi')} maxLength={60}/></label></div><div className="adm-actions"><ConfirmButton question="Batalkan perubahan yang belum disimpan?" confirmTitle="Batalkan perubahan?" type="button" className="abtn danger bnr-cancel" disabled={saving} onClick={()=>{setEdit(false);setError('')}}>Batal</ConfirmButton><button type="submit" className="abtn academy-success success" disabled={saving}>{saving?'Menyimpan...':'Simpan perubahan'}</button></div></form>:<><section className="card"><h3>Data pelatih</h3><dl className="dl"><div><dt>Nama lengkap</dt><dd>{profil.nama}</dd></div><div><dt>Lisensi kepelatihan</dt><dd>{profil.lisensi||'Belum diisi'}</dd></div><div><dt>Email</dt><dd>{profil.email}</dd></div><div><dt>No WhatsApp</dt><dd>{profil.wa||'Belum diisi'}</dd></div></dl></section><section className="card"><h3>Kelas diampu</h3>{classError?<p className="mut" role="alert">{classError}</p>:academyApiEnabled&&!remoteClasses?<p className="mut">Memuat kelas…</p>:names.length?<div className="coach-class-list">{names.map((name,i)=><span key={i}><OwnerIcon name="jersey" size={16}/>{name}</span>)}</div>:<p className="mut">Belum ada kelas yang ditugaskan.</p>}</section></>}
    </div>{toast}
  </div>
}
