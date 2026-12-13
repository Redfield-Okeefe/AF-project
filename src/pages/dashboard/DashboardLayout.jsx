import {academyApiEnabled} from '../../services/academy.js'
import PortalLayout from '../../components/PortalLayout.jsx'
import { useDb } from '../../services/db.js'

const menu = [
  { to:'ringkasan', ownerIcon:'overview', label:'Dashboard', title:'Dashboard Pemain', sub:'Aktivitas dan informasi akademi' },
  { to: 'biodata', ownerIcon:'user', icon: '👤', label: 'Biodata', title: 'Biodata', sub: 'Data pemain yang terdaftar' },
  { to: 'jadwal', ownerIcon:'calendar', icon: '📅', label: 'Jadwal', title: 'Jadwal', sub: 'Jadwal latihan dan pertandingan' },
  { to: 'pengumuman', ownerIcon:'megaphone', icon: '📢', label: 'Pengumuman', title: 'Pengumuman', sub: 'Informasi terbaru dari akademi' },
  { to: 'bayar', ownerIcon:'wallet', icon: '💳', label: 'Bayar Latihan', title: 'Bayar Latihan', sub: 'Tagihan dan riwayat pembayaran' },
]

export default function DashboardLayout() {
  useDb()
  return <PortalLayout roleLabel="Pemain" menu={(academyApiEnabled?[...menu.slice(0,3),{to:'kehadiran',ownerIcon:'attendance',label:'Kehadiran',title:'Kehadiran',sub:'Riwayat absensi pribadi'},{to:'penilaian',ownerIcon:'trend',label:'Perkembangan',title:'Perkembangan Pemain',sub:'Riwayat penilaian pribadi'},...menu.slice(3)]:menu)} />
}
