import ValidatedForm from '../components/ValidatedForm.jsx'
import {registrationSchema} from '../utils/form-validation.js'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Reveal from '../components/Reveal.jsx'
import { PROGRAMS } from '../data/config.js'
import { registerPlayer } from '../services/api.js'
import { registrationsApiEnabled, submitRegistration } from '../services/registrations.js'
import { localOtpApi } from '../services/otp.js'
import {usePublicPrograms} from '../hooks/usePublicContent.js'
import {programDetails} from '../utils/public-content.js'

const initial = {
  nama: '', jk: '', tglLahir: '', tempatLahir: '', sekolah: '',
  email: '', wa: '', ortu: '', alamat: '',
  program: PROGRAMS[0].title, jersey: '', catatan: '',
}

export default function Register() {
  const nav = useNavigate()
  const [form, setForm] = useState(initial)
  const [status, setStatus] = useState({ type: '', msg: '' })
  const [loading, setLoading] = useState(false)
  const [params]=useSearchParams()
  const programQuery=usePublicPrograms()
  const remotePrograms=programQuery.data||[]
  const [programId,setProgramId]=useState('')
  useEffect(()=>{
    const requested=params.get('program')
    if(requested&&remotePrograms.some(p=>String(p.id)===requested))setProgramId(requested)
  },[params,programQuery.data])
  const selectedProgram=remotePrograms.find(p=>String(p.id)===String(programId))


  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const umur = useMemo(() => {
    const d = new Date(form.tglLahir+'T00:00:00')
    if (!form.tglLahir || isNaN(d)) return ''
    const n = new Date()
    let a = n.getFullYear() - d.getFullYear()
    if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--
    return a >= 0 ? `${a} tahun` : ''
  }, [form.tglLahir])

  const submit = async () => {
    setLoading(true)
    setStatus({ type: '', msg: '' })
    try {
      if (registrationsApiEnabled) {
        const r=await submitRegistration(form,programId)
        const selected=selectedProgram
        nav('/pembayaran',{state:{nama:form.nama,program:selected?.name,email:form.email,registration:r.registration,display_fee:selected?.display_fee}})
        return
      }
      await registerPlayer({ ...form, umur })
      // langsung pindah ke halaman pembayaran membawa data pendaftar
      nav('/pembayaran', { state: { nama: form.nama, program: form.program, email: form.email } })
    } catch (err) {
      setStatus({ type: 'err', msg: err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w">
      <div className="form">
        <Reveal as="h2" anim="down">Pendaftaran Pemain</Reveal>
        <Reveal as="p" anim="down" delay={100} className="sub">Lengkapi data calon pemain. Pendaftaran akan ditinjau oleh pengelola akademi.</Reveal>
        <Reveal anim="up" className="steps"><div className="on" aria-current="step">1 Pendaftaran</div><div>2 Peninjauan</div><div>3 Aktivasi</div></Reveal>
        <p className="bnr-muted-note">Semua isian wajib diisi, kecuali catatan. Umur dihitung otomatis.</p>

        <ValidatedForm schema={registrationSchema(registrationsApiEnabled,localOtpApi)} values={{...form,programId}} onValid={submit}>
          <Reveal anim="left" className="sec">
            <h3><i>1</i>Data Pemain</h3>
            <label>Nama<input name="nama" value={form.nama} onChange={set} required placeholder="Nama lengkap pemain" /></label>
            <div className="row">
              <label>Jenis Kelamin
                <select name="jk" value={form.jk} onChange={set} required><option value="">Pilih jenis kelamin</option><option>Laki-laki</option><option>Perempuan</option></select>
              </label>
              <label>Tanggal Lahir<input type="date" name="tglLahir" max={new Date().toISOString().slice(0,10)} value={form.tglLahir} onChange={set} required /></label>
              <label>Umur<input value={umur} readOnly placeholder="Terisi otomatis" /></label>
              <label>Tempat Lahir<input name="tempatLahir" value={form.tempatLahir} onChange={set} required placeholder="Kota kelahiran" /></label>
            </div>
            <label>Asal Sekolah<input name="sekolah" value={form.sekolah} onChange={set} required placeholder="Nama sekolah" /></label>
          </Reveal>

          <Reveal anim="right" className="sec">
            <h3><i>2</i>Kontak dan Alamat</h3>
            <div className="row">
              <label>Alamat Email (Gmail)<input type="email" name="email" value={form.email} onChange={set} required placeholder="nama@email.com" /></label>
              <label>No WhatsApp<input type="tel" name="wa" value={form.wa} onChange={set} required placeholder="08xxxxxxxxxx" /></label>
            </div>
            <label>Nama Orang Tua/Wali<input name="ortu" value={form.ortu} onChange={set} required placeholder="Nama orang tua/wali" /></label>
            <label>Alamat Lengkap<textarea name="alamat" rows="3" value={form.alamat} onChange={set} required placeholder="Jalan, kelurahan, kecamatan, kota" /></label>
          </Reveal>

          <Reveal anim="left" className="sec">
            <h3><i>3</i>Program &amp; Perlengkapan</h3>
            <div className="row">
              <label>Program
                {registrationsApiEnabled ? <select value={programId} onChange={e=>setProgramId(e.target.value)} required><option value="">Pilih program aktif</option>{remotePrograms.map(p=><option key={p.id} value={p.id}>{p.name}{programDetails(p)[0]?' · '+programDetails(p)[0]:''}</option>)}</select> : <select name="program" value={form.program} onChange={set}>{PROGRAMS.map((p) => <option key={p.title}>{p.title}</option>)}</select>}
              </label>
              <label>Ukuran Jersey
                <select name="jersey" value={form.jersey} onChange={set} required><option value="">Pilih ukuran</option>
                  {['XS', 'S', 'M', 'L', 'XL'].map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
            </div>
            <label>Catatan (Opsional)<textarea name="catatan" rows="2" value={form.catatan} onChange={set} placeholder="Alergi, cedera, atau info lain" /></label>
          </Reveal>

          {programQuery.isPending&&<p role="status">Memuat program…</p>}
          {programQuery.isError&&<p role="alert">Program belum dapat dimuat. <button type="button" className="linkbtn" onClick={()=>programQuery.refetch()}>Coba lagi</button></p>}
          {!programQuery.isPending&&!programQuery.isError&&!remotePrograms.length&&<p role="status">Belum ada program aktif.</p>}
          <p className="bnr-muted-note">Data pemain dan orang tua/wali dikirim untuk proses pendaftaran dan peninjauan akademi. Jangan memasukkan informasi sensitif yang tidak diperlukan.</p>
          {status.msg && <div className={`alert ${status.type}`} role="alert">{status.msg}</div>}
          <Reveal as="button" anim="zoom" className="btn big" type="submit" disabled={loading||(registrationsApiEnabled&&!selectedProgram)}>
            {loading ? 'Mengirim...' : 'Kirim Pendaftaran'}
          </Reveal>
        </ValidatedForm>
      </div>
    </div>
  )
}