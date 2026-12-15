import {ConfirmButton} from '../../components/ActionConfirmation.jsx'
import { useState } from 'react'
import RegistrasiApi from './RegistrasiApi.jsx'
import { registrationsApiEnabled } from '../../services/registrations.js'
import OwnerPageHeading from '../../components/OwnerPageHeading.jsx'
import OwnerIcon from '../../components/OwnerIcon.jsx'
import { daftarPemain, listKelas, namaDari, setKelasPemain, setStatusAkun, statPemain, ambilKelas, useDb } from '../../services/db.js'
import { profilDari } from '../../services/profile.js'
import { unduhCsv } from '../../utils/csv.js'
import { fmtTanggal } from '../../utils/format.js'
import { useToast } from '../../utils/useToast.jsx'

const PILL = { aktif: 'ok', baru: 'warn', nonaktif: 'mut' }

export default function Pemain(){return registrationsApiEnabled?<RegistrasiApi/>:<PemainDemo/>}

function PemainDemo() {
  useDb()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [kelas, setKelas] = useState('')
  const [buka, setBuka] = useState('')
  const [toast, info] = useToast()
  const kelasList = listKelas()

  const semua = daftarPemain()
  const hasil = semua.filter((p) =>
    (!status || p.status === status) &&
    (!kelas || (kelas === '-' ? !p.kelasId : p.kelasId === kelas)) &&
    (!q.trim() || `${p.nama} ${p.email}`.toLowerCase().includes(q.trim().toLowerCase())))

  const ubah = (p, st, pesan) => { setStatusAkun(p.email, st); info(pesan) }

  const ekspor = () => {
    unduhCsv('data-pemain.csv', [
      ['Nama', 'Email', 'WhatsApp', 'Kelas', 'Status', 'Kehadiran (%)', 'Orang tua/wali', 'Alamat', 'Tanggal lahir', 'Sekolah', 'Jersey'],
      ...hasil.map((p) => {
        const pr = profilDari(p.email) || {}
        const st = statPemain(p.email)
        return [p.nama, p.email, pr.wa || p.wa, ambilKelas(p.kelasId)?.nama || '', p.status, st.persen ?? '', pr.ortu || '', pr.alamat || '', pr.tglLahir || '', pr.sekolah || '', pr.jersey || '']
      }),
    ])
  }

  return (
    <div className="view active adm owner-admin-page">
      <OwnerPageHeading icon="players" title="Manajemen pemain" description="Cari, verifikasi, dan tempatkan pemain dalam kelas." meta={`${semua.length} pemain terdaftar`}/>
      <div className="card owner-filter-card">
        <div className="owner-filter-intro"><OwnerIcon name="players" size={18}/><strong>Filter data pemain</strong></div>
        <div className="filter-bar">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama atau email..." aria-label="Cari pemain" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
            <option value="">Semua status</option><option value="baru">Pendaftar baru</option><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option>
          </select>
          <select value={kelas} onChange={(e) => setKelas(e.target.value)} aria-label="Filter kelas">
            <option value="">Semua kelas</option>
            {kelasList.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
            <option value="-">Belum ada kelas</option>
          </select>
          <button type="button" className="abtn ghost" onClick={ekspor} disabled={!hasil.length}>⬇ Ekspor CSV</button>
        </div>
        <p className="mut small">{hasil.length} dari {semua.length} pemain</p>
      </div>

      <div className="owner-page-section-title"><div><h3>Daftar pemain</h3><p>Hasil pencarian dan pemfilteran terkini</p></div><span className="owner-counter">{hasil.length} ditemukan</span></div>
      {hasil.length === 0 && <div className="card"><p className="mut">Tidak ada pemain yang cocok.</p></div>}
      {hasil.map((p) => {
        const pr = profilDari(p.email) || {}
        const st = statPemain(p.email)
        return (
          <div key={p.email} className="card pemain-row owner-player-card">
            <div className="adm-row nobox">
              <div className="adm-info">
                <b>{p.nama} <span className={`pill ${PILL[p.status]}`}>{p.status === 'baru' ? 'pendaftar baru' : p.status}</span></b>
                <small className="mut">{p.email} · Dibuat {fmtTanggal(p.dibuat.slice(0, 10))}</small>
              </div>
              <select className="mini-select" value={p.kelasId} onChange={(e) => { setKelasPemain(p.email, e.target.value); info('Kelas diperbarui') }} aria-label={`Kelas ${p.nama}`}>
                <option value="">Belum ada kelas</option>
                {kelasList.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
              </select>
              <div className="adm-btns">
                {p.status === 'baru' && <ConfirmButton question={`Terima pendaftaran ${p.nama}?`} confirmTitle="Setujui pendaftaran?" positive type="button" className="abtn success academy-success" onClick={() => ubah(p, 'aktif', `${p.nama} diterima ✓`)}>Terima</ConfirmButton>}
                {p.status === 'aktif' && <ConfirmButton question="Nonaktifkan akun pemain ini?" confirmTitle="Nonaktifkan akun?" type="button" className="abtn danger academy-danger" onClick={() => ubah(p, 'nonaktif', `${p.nama} dinonaktifkan`)}>Nonaktifkan</ConfirmButton>}
                {p.status === 'nonaktif' && <ConfirmButton question={`Aktifkan kembali ${p.nama}?`} confirmTitle="Aktifkan akun?" positive type="button" className="abtn success academy-success" onClick={() => ubah(p, 'aktif', `${p.nama} diaktifkan`)}>Aktifkan</ConfirmButton>}
                <button type="button" className="abtn ghost" onClick={() => setBuka(buka === p.email ? '' : p.email)}>{buka === p.email ? 'Tutup' : 'Detail'}</button>
              </div>
            </div>
            {buka === p.email && (
              <dl className="dl detail-box">
                <div><dt>No WhatsApp</dt><dd>{pr.wa || p.wa || <span className="belum">Belum diisi</span>}</dd></div>
                <div><dt>Orang tua/wali</dt><dd>{pr.ortu || <span className="belum">Belum diisi</span>}</dd></div>
                <div><dt>Tanggal lahir</dt><dd>{pr.tglLahir ? fmtTanggal(pr.tglLahir) : <span className="belum">Belum diisi</span>}</dd></div>
                <div><dt>Asal sekolah</dt><dd>{pr.sekolah || <span className="belum">Belum diisi</span>}</dd></div>
                <div><dt>Ukuran jersey</dt><dd>{pr.jersey || <span className="belum">Belum diisi</span>}</dd></div>
                <div><dt>Kehadiran</dt><dd>{st.persen === null ? '–' : `${st.persen}% (${st.hadir}/${st.pertemuan} sesi)`}</dd></div>
                <div className="full"><dt>Alamat</dt><dd>{pr.alamat || <span className="belum">Belum diisi</span>}</dd></div>
                <div className="full"><dt>Pelatih kelas</dt><dd>{ambilKelas(p.kelasId)?.pelatih ? namaDari(ambilKelas(p.kelasId).pelatih) : '–'}</dd></div>
              </dl>
            )}
          </div>
        )
      })}
      {toast}
    </div>
  )
}
