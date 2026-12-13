import OwnerPageHeading from '../../components/OwnerPageHeading.jsx'
export default function FinancePending({owner=false}){
 return <div className="view active adm owner-admin-page"><OwnerPageHeading icon="wallet" title={owner?'Keuangan akademi':'Tagihan latihan'} description="Informasi tagihan dan pembayaran."/><section className="card academy-form" role="status"><h3>Fitur pembayaran belum tersedia</h3><p className="mut">{owner?'Pembuatan tagihan, pengaturan rekening, dan verifikasi pembayaran sementara belum tersedia.':'Tagihan dan riwayat pembayaran aktual belum dapat diakses. Pengiriman bukti belum diaktifkan.'}</p><p>Jangan melakukan transfer berdasarkan data contoh atau menganggap tagihan sudah lunas.</p></section></div>
}
