# B.N.R Academy — Frontend

Sistem informasi akademi futsal berbasis web untuk website publik dan tiga portal: Owner, Pelatih, dan Pemain.

**Status: internal beta / pengembangan.** Branch `main` menggunakan autentikasi backend nyata. QRIS Midtrans masih tahap integrasi Sandbox; belum siap menerima pembayaran riil.

- **Panduan frontend:** dokumen ini.
- **[Panduan backend](server-contoh/README.md):** API, database, keamanan, migrasi, QRIS dan deployment Hostless.

## 1. Teknologi dan arsitektur

| Komponen | Teknologi |
| --- | --- |
| Frontend | React 18, Vite 5, React Router 6, CSS |
| Data API & formulir | TanStack Query (daftar pemain/pendaftaran), React Hook Form + Zod (formulir inti FM-05D) |
| Ikon dan animasi | Hugeicons, Motion |
| Hosting frontend | Cloudflare Workers Static Assets |
| Backend | Node.js 22+, Express, Hostless |
| Database | PostgreSQL (Neon) |
| Media | Cloudinary |
| Email | Gmail SMTP untuk staging |
| Pembayaran | Manual; Midtrans Core API Sandbox dalam integrasi |

```text
Browser / React (lokal atau Cloudflare)
              |
          HTTPS API
              |
       Express / Hostless
              |
        PostgreSQL / Neon
```

## 2. Fitur dan portal

| Area | Halaman dan fungsi |
| --- | --- |
| Publik | Beranda, pendaftaran, galeri, berita, detail berita, kontak, pemilihan portal |
| Owner | Dashboard, pelatih, pemain, akademi/program/kelas, pengaturan, keuangan, berita, media, penilaian, pengumuman |
| Pelatih | Beranda, jadwal, absensi, penilaian, pengumuman, profil |
| Pemain | Ringkasan, biodata, jadwal, pengumuman, bayar latihan, penilaian, kehadiran |

Rute utama: `/`, `/pendaftaran`, `/gallery`, `/berita`, `/contact`, `/login`, `/owner/dashboard`, `/pelatih/beranda`, dan `/dashboard/ringkasan`. Pemilihan portal mengarahkan ke form login per peran. Hak akses tetap diperiksa server.

Pendaftaran publik dapat ditutup oleh konfigurasi backend selama beta. Daftar fitur menunjukkan cakupan kode, bukan sertifikasi bahwa seluruh fitur telah lulus UAT.

## 3. Instalasi dan pengembangan lokal

Prasyarat: Git, Node.js 22 atau lebih baru, npm, dan alamat backend Hostless yang valid.

```powershell
git clone https://github.com/Redfield-Okeefe/AF-project.git
cd AF-project
npm ci
```

Jika repo sudah ada, simpan perubahan lokal terlebih dahulu, lalu gunakan `git pull --ff-only origin main`.

Buat file `.env.local` di root (sejajar dengan `package.json`):

```dotenv
VITE_API_URL=https://HOSTNAME-BACKEND-ANDA
```

Ganti hostname contoh dengan origin HTTPS Hostless yang sebenarnya. Jangan menambahkan path `/api/v1`, query string, kredensial, atau alamat frontend Cloudflare. Untuk menggunakan backend lokal, isi `http://127.0.0.1:3001` atau jalankan `npm run dev:api` ketika backend lokal sudah hidup.

```powershell
npm run dev -- --host localhost --port 5173 --strictPort
```

Buka http://localhost:5173. Login memakai akun staging yang benar-benar terdaftar di database. Minta akses pengujian kepada pengelola backend secara privat; tidak ada password demo bebas di main.

### Backend belum dikonfigurasi

Jika aplikasi hanya menampilkan pesan tersebut:
1. Pastikan `.env.local` berada di root AF-project, bukan di `server-contoh`.
2. Pastikan `VITE_API_URL` adalah origin yang valid. Uji origin tersebut dengan menambahkan `/api/v1/health` pada browser.
3. Hentikan Vite (Ctrl+C). Bila ada variabel terminal lama yang menimpa file, jalankan `Remove-Item Env:VITE_API_URL -ErrorAction SilentlyContinue`, lalu start ulang Vite.
4. Jika API tidak terjangkau, periksa status Hostless, URL API, serta `FRONTEND_URL` (CORS) di backend.

Main tidak jatuh kembali ke data/login dummy ketika backend tidak tersedia. Sesi browser dipisah berdasarkan origin backend. Perubahan alamat dapat memerlukan login ulang.

## 4. Struktur frontend

```text
AF-project/
├── public/              Aset publik, logo dan gambar
├── src/
│   ├── components/      Komponen UI
│   ├── pages/           Halaman publik dan portal
│   ├── services/        Integrasi API dan sesi
│   ├── data/            Konfigurasi dan data referensi
│   └── styles/          Tema dan layout responsif
├── tests/               Pengujian frontend
├── server-contoh/       Backend (lihat README di foldernya)
├── docs/archive/        Dokumentasi historis
├── vite.config.js
├── wrangler.jsonc
└── package.json
```

Gunakan API sebagai sumber data aplikasi. Komponen tampilan tidak boleh menandai transaksi lunas atau memberi hak akses hanya berdasarkan state browser.

### FM-05 — penguatan fondasi frontend

- Daftar pemain dan pendaftaran Owner: 10, 20, 30, 40, 50, atau 100 data per halaman, pencarian seluruh database, filter status, urutan nama/tanggal, jumlah hasil dan navigasi halaman.
- TanStack Query hanya dipasang pada workspace manajemen pemain; cache berada di memori, permintaan pencarian diberi debounce 300 ms, mutasi menginvalidasi daftar. Backend tetap menjadi sumber kebenaran. Perubahan pembayaran/QRIS tidak termasuk migrasi ini.
- API Owner lama tidak memiliki metadata total. UI mempertahankan navigasi sebelumnya/berikutnya dan menandai pencarian/urutan halaman lokal sampai backend Hostless diperbarui. Setelah backend baru aktif, pencarian/urutan berlaku untuk keseluruhan hasil.
- Galeri publik: pagination tetap 12 foto per halaman, rentang hasil, navigasi halaman dan lightbox untuk foto pada halaman aktif. Data tetap berasal dari koleksi media API yang dibatasi 80 foto; perpindahan halaman tidak melakukan request ulang.
- FM-05D: dialog penolakan, program, kelas, pengumuman, berita, jadwal, penilaian, biodata pemain, pendaftaran pemain/pelatih, login dan reset password memakai React Hook Form + Zod. Formulir dengan kontrol khusus mempertahankan draf React; resolver memvalidasi saat submit tanpa mengubah kontrak API. OTP, batas waktu, otorisasi dan aturan bisnis tetap diverifikasi server. Halaman autentikasi dimuat sesuai kebutuhan.
- Validasi form mencakup rentang usia, angka bulat, urutan waktu latihan, skor, publikasi WIB, kontak, password dan konfirmasi; input tidak valid ditahan sebelum request. Absensi, keanggotaan, keuangan, profil pelatih dan perubahan password dalam portal di luar paket migrasi ini.
- Impor CSS global dikonsolidasikan dalam `src/styles/app.css` dengan urutan cascade yang sama; bukan penggantian desain. Motion, Hugeicons dan Playwright dikunci pada versi yang diuji. TanStack Table tidak dibutuhkan untuk layout kartu saat ini.

## 5. Pengujian

```powershell
npm run test:auth
npm run test:otp
npm run test:owner
npm run test:design
node --test tests/fm05d-validation.test.js
npm run build
npx playwright install chromium
# Dengan build fixture VITE_API_URL=https://api.example.test:
npm run test:mobile
```

Uji ketiga role, login/logout, akses lintas role, refresh halaman portal, form, data program, jadwal, absensi, keuangan, tema gelap/terang, dan perangkat HP/tablet/desktop. Gunakan akun dan data fiktif untuk beta. Periksa tampilan pada lebar 320, 375, 390, 430 CSS px serta desktop; tidak boleh ada scroll horizontal yang tidak diperlukan. Foto siswa, klaim prestasi dan data contoh perlu diverifikasi sebelum publikasi resmi.

Workflow regression terakhir pada commit `e70f280` lulus untuk tes backend, integrasi PostgreSQL Academy, OTP, tes design dan local API, tetapi gagal pada pemeriksaan isolated design preview; build produksi di workflow regression dilewati. Deployment GitHub Pages pada commit itu berhasil. Hasil ini bukan UAT end-to-end.

## 6. Deployment Cloudflare

Frontend statis di-deploy dari root repo. `wrangler.jsonc` menunjuk ke `dist/` dan memakai fallback single-page application agar refresh rute React tidak menghasilkan 404.

```powershell
npm ci
npx wrangler login
npm run build
npx wrangler deploy
```

Pastikan `.env.local` benar sebelum build. URL API dimasukkan pada waktu build, sehingga perubahan URL memerlukan build dan deployment ulang. Jika memakai integrasi GitHub Cloudflare, set build variable `VITE_API_URL` pada pengaturan Build, gunakan `npm run build` dan `npx wrangler deploy`, serta root repo dan branch main. Tambahkan origin Cloudflare aktual ke whitelist CORS Hostless. Custom domain tidak diperlukan untuk beta.

### GitHub Pages (preview alternatif)

Source deployment harus GitHub Actions. Workflow `.github/workflows/pages-preview.yml` memakai repository variable `VITE_API_URL` (origin HTTPS tanpa trailing slash) untuk main; jika kosong, main menampilkan pesan konfigurasi. Workflow juga membangun snapshot branch `frontend-design` secara terpisah.

- Main: https://redfield-okeefe.github.io/AF-project/
- Design preview: https://redfield-okeefe.github.io/AF-project/frontend-design/#/design/akademi

Branch frontend-design adalah preview UI terisolasi, bukan autentikasi/database cloud nyata. Jangan merge seluruh snapshot tersebut ke main karena backend tidak disertakan di sana. Ambil perubahan frontend yang relevan secara selektif.

## 7. Integrasi pembayaran QRIS (Sandbox)

Backend kandidat Fase 12B menyediakan POST/GET `/api/v1/me/finance/invoices/:id/qris` untuk akun Pemain uji. UI QRIS belum diintegrasikan dan fitur harus tetap dinonaktifkan sampai migrasi dan pengujian lolos.

- POST dengan body `{}`; nominal berasal dari database, bukan input browser.
- GET membaca status dan merekonsiliasi pembayaran; gunakan Bearer token.
- Tampilkan QR dari `qr_code_url` jika tersedia, dengan label Sandbox. Jangan gunakan dompet digital nyata.
- Poll minimal 10 detik sekali; hentikan polling saat status final atau halaman ditutup.
- Jangan tampilkan upload bukti atau verifikasi manual untuk pembayaran QRIS. Refresh data keuangan setelah status final.
- Jika gateway belum pasti (502), cek status transaksi yang sama, jangan membuat order baru.

Kontrak respons, status, batasan dan konfigurasi webhook ada di [README Backend — QRIS Sandbox](server-contoh/README.md#7-qris-sandbox-fase-12).

## 8. Pembagian tanggung jawab

Gopas menangani UI/UX dan frontend lokal, termasuk integrasi API yang telah disepakati. Pengelola backend menangani API, database, kredensial, keamanan, serta deployment frontend dan backend. Review perubahan sebelum push main karena deployment otomatis dapat terpicu.

Jangan menyimpan `.env.local`, DATABASE_URL, JWT_SECRET, SMTP password, Midtrans key, password akun, atau data pribadi di repository. Variabel VITE_ dapat dibaca oleh browser.

## 9. Referensi historis

Catatan revisi UI, checklist mobile, panduan galeri, dan dokumen fase lama dipertahankan di [docs/archive](docs/archive/). Dokumen tersebut adalah arsip historis; instruksi login demo, konfigurasi lama, dan klaim status di dalamnya tidak menggantikan kedua README utama.

## QRIS Sandbox — portal keuangan

Portal Pemain → Tagihan latihan → Rincian & pembayaran → QRIS otomatis. Hanya akun pemain `@bnr.test`; backend tetap menjadi sumber status dan nominal. UI membuat QR melalui POST, membaca GET Status saat checkout dibuka dan setiap 15 detik saat transaksi pending, berhenti saat error/terminal/ditutup, serta tidak membuat transaksi baru tanpa status server yang mengizinkan. Simulasi memakai URL QRIS resmi Midtrans. Portal Owner menampilkan QRIS Sandbox di laporan dan riwayat; tidak ada tombol verifikasi manual untuk QRIS. Pembayaran bank, e-wallet dan tunai tidak diubah. `npm run test:qris` menjalankan pengujian kontrak frontend. Expiry aktual ditentukan gateway; tidak ada countdown palsu. Transaksi lama yang masih pending di Neon perlu direkonsiliasi sebelum penggunaan resmi. Data Sandbox tidak merupakan penerimaan riil.

QRIS expiry: countdown hanya ditampilkan bila backend menerima `expiry_time` resmi. Saat waktu habis, QR disembunyikan tetapi pembayaran tetap terkunci sampai status terminal terverifikasi. Error sinkronisasi tidak mengizinkan charge ulang.

### UI/UX Refinement & Performance Optimization — 23 Desember 2026

- Titik pemulihan source: branch `backup/pre-uiux-performance-2026-12-23` pada commit `1534a37230a3018add4cf73e4f43aaea433aab27`. Backup ini bukan backup database/media.
- Beranda menggunakan konten langsung tanpa animasi hero terus-menerus atau statistik marketing yang belum diverifikasi. Program aktif diambil dari endpoint yang sama dengan pendaftaran. Sorotan media Owner tetap tampil apabila foto resmi telah dipublikasikan.
- Galeri tetap 12 foto/halaman, dengan thumbnail adaptif untuk URL Pexels dan Cloudinary yang dikenali; lightbox mempertahankan foto asli. Foto contoh tetap diberi label ilustrasi. Logo WebP adalah turunan dari PNG asli; jangan menghapus PNG sumber.
- URL kontak resmi bersifat opsional melalui `VITE_PUBLIC_WHATSAPP` (nomor internasional Indonesia, tanpa tanda +) dan `VITE_PUBLIC_INSTAGRAM` (username). Isi nilai resmi pada environment build Cloudflare sebelum menampilkan tautan; jangan menggunakan placeholder. Informasi pembayaran tidak diubah.
- Judul tab browser dan navigasi publik memakai nama akademi sendiri. Owner mendapati tindakan pendaftaran/pelatih yang menunggu di atas ringkasan. Pelatih melihat agenda sebelum metrik; Pemain dapat membuka perkembangan dan pembayaran langsung sebelum ringkasan periode. Seluruh perubahan mempertahankan otorisasi server, metode pembayaran, dan alur bisnis.
- Layout dan CSS portal dimuat sesuai rute; request dashboard periode berjalan menggunakan endpoint yang sama agar GET konkuren dikoalesensi per sesi oleh `apiRequest`, tanpa cache data pribadi yang persisten. Tidak ada migrasi framework.
- `node --test tests/*.test.js tests/*.test.mjs` untuk unit test. Build dengan `VITE_API_URL=https://api.example.test`, lalu `npm run test:mobile` untuk regresi browser menggunakan API fixture. Axe-core memeriksa WCAG pada beranda dan dashboard Owner (hasil JSON di artifact, serious/critical menjadi kegagalan); bukan sertifikasi aksesibilitas seluruh aplikasi.
- Lighthouse CI: build dengan `VITE_API_URL=http://127.0.0.1:4177` lalu `npm run test:perf`. Server fixture loopback hanya untuk pengujian; skor lab beranda dan login tidak mewakili latensi layanan produksi atau metrik pengguna nyata. Artefak laporan disimpan lokal/Actions, tidak diunggah ke layanan publik.
- Kontak nyata, foto resmi, berita uji yang dipublikasikan via Owner, serta aktivasi RUM produksi memerlukan peninjauan konten/konfigurasi secara terpisah. Tidak ada perubahan pada data backend atau akun.
