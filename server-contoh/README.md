# B.N.R Academy — Backend

REST API Node.js + Express untuk pengelolaan akademi, autentikasi, data pemain, operasional, konten, media dan keuangan. Database PostgreSQL `bnr_academy` (Neon pada cloud).

**Status: internal beta.** Versi package saat ini 1.11.0-dev.2; Fase 12B QRIS adalah kandidat Sandbox, bukan production. [Kembali ke README Frontend](../README.md).

## 1. Teknologi dan modul

| Area | Implementasi |
| --- | --- |
| Runtime | Node.js >=22, Express 4 |
| Database | pg / @neondatabase/serverless, PostgreSQL Neon |
| Autentikasi | JWT, bcryptjs, sesi dan role server-side |
| Email | Nodemailer (SMTP), Mailpit lokal, Resend alternatif staging |
| Media | Cloudinary pada cloud, Sharp untuk pemrosesan gambar |
| Pembayaran | Tagihan dan transfer/e-wallet/tunai manual; Midtrans Sandbox kandidat |
| Hosting | Hostless (Docker) |

Modul tersedia dalam `routes/`, `services/`, `repositories/`, `middleware/`, `config/`, `validators/`, `migrations/`, `scripts/`, dan `tests/`. Entrypoint adalah `server.js`.

## 2. Menjalankan backend lokal

Prasyarat: Node.js 22+, npm, database PostgreSQL development `bnr_academy` dengan skema yang sesuai, dan akses database privat. Jangan arahkan script development ke database production.

```powershell
cd server-contoh
npm ci
```

Salin `.env.example` menjadi `.env` hanya jika belum ada; jangan menimpa konfigurasi yang bekerja. Isi DATABASE_URL dan JWT_SECRET privat. Untuk membuat secret acak lokal: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

```dotenv
PORT=3001
FRONTEND_URL=http://localhost:5173
DATABASE_URL=postgresql://USER:PASSWORD@127.0.0.1:5432/bnr_academy
JWT_SECRET=ISI_SECRET_ACAK
MAIL_MODE=disabled
QRIS_ENABLED=false
MIDTRANS_ENVIRONMENT=sandbox
```

Placeholder bukan kredensial yang dapat digunakan. Password URI harus di-encode jika perlu. Gunakan MAIL_MODE=mailpit untuk pengujian OTP lokal dengan Mailpit terisolasi; jangan meneruskan email uji ke penerima riil tanpa izin.

```powershell
npm test
npm start
```

Health check: http://127.0.0.1:3001/api/v1/health.

```json
{"ok":true,"database":"bnr_academy","status":"ready"}
```

Jalankan frontend dari root repo sesuai README Frontend. Akun uji harus aktif, terverifikasi dan memenuhi persyaratan profil/aktivasi role. Owner tidak mendaftar melalui form publik.

## 3. Database dan migrasi

Database utama yang sudah ada menggunakan 23 tabel sebelum migrasi QRIS. Backend tidak otomatis membuat ulang database; migrasi dijalankan secara sadar setelah backup dan pengujian pada database/branch terisolasi. Gunakan role aplikasi bnr_app pada Hostless, role administrasi untuk DDL.

| Migrasi | Fungsi |
| --- | --- |
| [003c-coach.sql](migrations/003c-coach.sql) | Registrasi dan review pelatih |
| [003d-account-security.sql](migrations/003d-account-security.sql) | Keamanan akun dan sesi |
| [003d-profile-photo.sql](migrations/003d-profile-photo.sql) | Foto profil privat |
| [008-announcement-duration.sql](migrations/008-announcement-duration.sql) | Masa berlaku pengumuman |
| [010-private-payment-proof.sql](migrations/010-private-payment-proof.sql) | Bukti pembayaran privat |
| [011-recurring-invoice-periods.sql](migrations/011-recurring-invoice-periods.sql) | Periode tagihan bulanan/mingguan |
| [012-qris-sandbox.sql](migrations/012-qris-sandbox.sql) | Tabel transaksi gateway (kandidat, belum dikonfirmasi terpasang) |

Migrasi tersebut bukan pengganti skema awal lengkap. Jangan menjalankan ulang seluruh migrasi atau reseed database staging yang sudah berisi data. Periksa metadata dan backup sebelum DDL. Migrasi 012 bersifat tambahan, tidak menghapus tabel lama; membuat public.payment_gateway_transactions dan memberi akses SELECT/INSERT/UPDATE kepada bnr_app jika role ada.

Inspeksi metadata read-only: `npm run inspect:phase-456`, `npm run inspect:phase-789`, `npm run inspect:phase-10`.

Script `seed:dummy` dan `seed:programs` hanya untuk development lokal. **Jangan menjalankan seed:staging -- --apply untuk membuat akun biasa.** Script reset staging menghapus data operasional terkait pengguna dan hanya boleh dipakai dengan otorisasi, backup, review cakupan, dan konfirmasi eksplisit. Skema guard reset lama mengharapkan 23 tabel; jangan memakai script tersebut setelah migrasi QRIS tanpa review.

## 4. Autentikasi dan operasional

- Owner mengelola persetujuan pendaftaran, pelatih/pemain, program/kelas, penempatan, keuangan dan konten.
- Pelatih mengelola jadwal, absensi dan penilaian kelas yang ditugaskan; pemain melihat data miliknya.
- Pendaftaran pemain: form → persetujuan Owner → undangan aktivasi → OTP → pembuatan akun → login.
- Pelatih: registrasi dengan password dan OTP → review Owner → akses sesuai status.
- JWT dan role diverifikasi server; status akun dan versi sesi membatasi token lama. Password memakai bcrypt. Jangan mengaktifkan akses dummy di main.
- Profil dan bukti pembayaran dilindungi otorisasi. Media publik terpisah dari bukti privat. Audit log mencatat aksi penting.

### API ringkas

Semua path berikut diawali /api/v1. Kontrak payload dan respons final mengikuti source routes/services, bukan rancangan arsip.

| Method dan path | Akses / fungsi |
| --- | --- |
| GET /health | Publik; health database |
| GET /programs | Publik; program aktif |
| POST /registrations | Publik jika dibuka |
| POST /auth/login | Login email, password, role |
| GET /auth/me | Bearer token |
| GET /owner/registrations | Owner |
| POST /owner/registrations/:id/invite | Owner |
| POST /auth/otp/request, /auth/otp/verify | Aktivasi sesuai aturan |
| POST /auth/player/activate | Aktivasi pemain |
| POST /auth/coach/register | Registrasi pelatih |
| PATCH /owner/coaches/:id/status | Review pelatih |
| GET /me/classes, /me/sessions, /me/attendance | Role sesuai cakupan |
| GET /me/profile, PATCH /me/profile | Profil sendiri |
| GET /me/finance | Owner/Pemain |
| POST /owner/finance/invoices | Owner; penerbitan tagihan |
| POST /me/finance/invoices/:id/transfer | Pemain; bukti manual |
| POST /owner/finance/invoices/:id/cash | Owner; tunai |
| PATCH /owner/finance/payments/:id | Owner; keputusan manual |

Sumber: [routes/](routes/). Pendaftaran publik ditutup dengan PUBLIC_REGISTRATION=false pada beta; endpoint login tetap tersedia.

## 5. Keuangan manual

Tagihan bulanan, mingguan dan tambahan menggunakan nominal rupiah bulat dari server dan snapshot biaya. Pembayaran bank (misalnya BTN), GoPay/DANA manual, dan tunai tetap tersedia. Pemain hanya mengirim bukti untuk tagihan sendiri; Owner memverifikasi pembayaran manual. Bukti JPG/PNG diproses ulang server dan disimpan privat, bukan aset publik. Penerimaan dihitung dari pembayaran terverifikasi, bukan pembayaran menunggu.

Sistem memakai transaksi PostgreSQL dan penguncian untuk membatasi duplikasi pembayaran. Jangan mengubah status lunas langsung dari frontend atau database tanpa rekonsiliasi yang sah. Pembatalan/reversal transaksi final memerlukan kebijakan terpisah.

## 6. Deployment Hostless, Neon dan layanan pendukung

Gunakan repository AF-project branch main, build context /server-contoh, Dockerfile relatif pada folder tersebut, npm start dan satu instance pada tahap beta. Dockerfile memakai Node 22, memasang dependency Sharp Linux dan menjalankan npm test saat build. Jangan menggunakan root frontend sebagai build context backend. PORT berasal dari platform.

| Environment variable | Konfigurasi |
| --- | --- |
| DEPLOYMENT_MODE | cloud |
| NODE_ENV | production |
| DATABASE_URL | URI Neon privat, role bnr_app, database bnr_academy, SSL require/verify-full |
| DATABASE_TRANSPORT | websocket (Hostless, Neon WSS port 443) |
| JWT_SECRET | Secret acak privat, minimum 32 byte |
| FRONTEND_URL | Daftar origin frontend yang diizinkan, dipisah koma |
| PUBLIC_REGISTRATION | false untuk beta |
| MEDIA_MODE | cloudinary |
| CLOUDINARY_URL | URI privat Cloudinary |
| CLOUDINARY_FOLDER | Folder media staging yang konsisten |
| MAIL_MODE | smtp untuk Gmail staging |
| SMTP_USER | Email pengirim yang dikendalikan pengelola |
| SMTP_APP_PASSWORD | App Password privat, bukan password Gmail biasa |
| SMTP_PORT | 465 atau 587 sesuai konfigurasi TLS |
| SMTP_ALLOWED_RECIPIENTS | Daftar inbox uji yang dikendalikan |

Contoh CORS (ganti hostname contoh dengan origin aktual):
```dotenv
FRONTEND_URL=http://localhost:5173,http://127.0.0.1:5173,https://HOSTNAME-FRONTEND.workers.dev
```

Jangan gunakan wildcard atau path. Tambahkan origin GitHub Pages bila masih dipakai. HTTPS frontend tidak otomatis melindungi API Hostless dari request langsung. Trust proxy Hostless tetap dinonaktifkan sampai topologi proxy dapat diverifikasi.

Backup Neon secara privat dan periksa public_media agar tidak ada referensi file lokal sebelum deployment cloud. Gunakan `npm run smtp:check` untuk uji koneksi SMTP tanpa pengiriman email. Setelah deployment, uji HTTPS /api/v1/health, /api/v1/programs, CORS dan login ketiga role.

Jika database TCP 5432 timeout di Hostless, gunakan transport WebSocket Neon melalui 443; jangan mengganti skema URI database menjadi https, menonaktifkan TLS, atau membocorkan password. Periksa log db-startup/db-network. Health ready tidak berarti seluruh fungsi QRIS sudah siap.

## 7. QRIS Sandbox (Fase 12)

Midtrans Core API konvensional, GoPay acquirer. Akun Sandbox telah berhasil menghasilkan QRIS dan terdapat bukti settlement pada dashboard. Integrasi kode backend ditambahkan pada commit e70f280. Production dan BI-SNAP belum diimplementasikan. QRIS tetap nonaktif sampai migrasi, verifikasi cloud dan tes integrasi selesai.

### Konfigurasi

```dotenv
QRIS_ENABLED=false
MIDTRANS_ENVIRONMENT=sandbox
MIDTRANS_SERVER_KEY=
MIDTRANS_SIGNATURE_SECRET_KEY=
```

Isi key hanya pada runtime backend (Hostless). Server Key untuk autentikasi API; Signature Secret Key untuk verifikasi SHA-512 notifikasi. Jangan gunakan variabel VITE_ atau simpan key ke GitHub. Backend hanya mendukung Sandbox, bukan transaksi riil.

Setelah migration 012 diuji pada database terisolasi dan backup tersedia, jalankan migrasi staging, deploy backend, lalu aktifkan QRIS untuk pengujian terkontrol. Atur Midtrans Sandbox Settings > Payment > Payment Notification URL:

```text
https://HOSTNAME-BACKEND-HOSTLESS/api/v1/webhooks/midtrans
```

Ganti hostname dengan origin API yang sebenarnya. Jangan memasukkan URL Cloudflare frontend atau konfigurasi BI SNAP Notification. Endpoint baru harus tersedia sebelum konfigurasi webhook.

### Kontrak API frontend

| Method | Endpoint | Akses |
| --- | --- | --- |
| POST | /api/v1/me/finance/invoices/:id/qris | Pemain aktif terverifikasi @bnr.test |
| GET | /api/v1/me/finance/invoices/:id/qris | Pemain pemilik tagihan |
| POST | /api/v1/webhooks/midtrans | Notifikasi dengan signature valid |

POST menggunakan body {} tanpa nominal. GET mengembalikan {ok:true,qris:null} jika belum ada percobaan. Respons objek qris memiliki field payment_id, invoice_id, order_id, transaction_id, environment, status, payment_status, amount, qr_code_url, review_required, settlement_at. amount berupa string rupiah bulat, environment sandbox; qr_code_url dapat null. Rate limit 12 request/menit per pemain untuk kedua endpoint; polling paling cepat setiap 10 detik.

Status/error: 503 nonaktif, 403 bukan akun uji, 404 tagihan bukan milik pemain/tidak ada, 409 tagihan tidak dapat dibayar, 429 rate limit, 502 gateway belum terkonfirmasi. Pada 502, cek status order yang sama; jangan membuat order ulang otomatis. GET /api/v1/me/finance tetap menjadi sumber ringkasan Owner/Pemain. UI QRIS belum selesai; jangan tampilkan aksi upload/approve/reject manual untuk QRIS.

### Keamanan dan batasan

- Nominal dan kepemilikan tagihan divalidasi di backend, dengan reservasi pembayaran sebelum charge gateway.
- Webhook diverifikasi signature, kemudian backend meminta status resmi Midtrans; nominal, order, transaction ID dan currency harus cocok sebelum settlement.
- Settlement dan perubahan tagihan dilakukan atomik; notifikasi berulang tidak boleh menggandakan penerimaan. Status kontradiktif dapat memerlukan review.
- Transaksi pending tidak dilepas hanya karena timeout atau respons tidak pasti. Rekonsiliasi dengan gateway; jangan auto-retry charge.
- Sandbox dibatasi pada akun pemain @bnr.test dan tagihan fiktif pada staging. Laporan staging bukan penerimaan riil; jangan menyalin transaksi Sandbox ke production.
- Belum ada refund/cancel QRIS, job rekonsiliasi terjadwal, pemulihan otomatis gambar QR hilang, pembayaran pendaftaran publik, maupun integrasi production.
- Perlu pengujian QRIS PostgreSQL khusus, uji konflik pembayaran manual, webhook duplikat/palsu, expiry, settlement, serta end-to-end sebelum aktivasi.

## 8. Pengujian dan status rilis

```powershell
npm ci
npm run test:qris
npm test
```

`npm run test:academy-db` hanya pada fixture PostgreSQL terisolasi yang disiapkan untuk tes (CI bnr_academy_ci), bukan database pengguna/staging. Unit test QRIS memakai gateway mock; tidak membuktikan keberhasilan integrasi live.

Pemeriksaan GitHub Actions pada commit e70f280: backend regression termasuk unit QRIS lulus; integrasi PostgreSQL Academy lulus; verifikasi isolated design preview gagal (workflow regression keseluruhan gagal); Pages deployment lulus. Pemeriksaan katalog Neon Fase 12C: tabel migration 012 sudah tersedia (24 tabel total), role bnr_app memiliki SELECT/INSERT/UPDATE, dan belum ada transaksi gateway pada saat pemeriksaan. Tidak perlu menjalankan ulang migrasi. Tes QRIS PostgreSQL khusus ditambahkan ke fixture CI; hasil CI terbaru, deployment Hostless, webhook dan UI end-to-end masih perlu dikonfirmasi. Tetap gunakan QRIS_ENABLED=false sampai gate tersebut terpenuhi.

## 9. Keamanan dan referensi

Simpan credential di environment backend privat, gunakan akun fiktif pada beta, jangan commit token, OTP, password, database dump, atau data pribadi. Rotasi kredensial yang pernah terekspos. Backup dan uji recovery sebelum release. Jangan menjadikan dokumentasi ini sebagai sertifikasi keamanan production.

Riwayat spesifikasi fase, panduan lama, roadmap, dan catatan deployment tersedia di [docs/archive](../docs/archive/). Arsip dipertahankan untuk referensi dan dapat berisi prosedur versi lama; gunakan README ini sebagai panduan aktif.


**Gate Fase 12C:** fixture PostgreSQL CI menjalankan migration 012 dengan guard nama database CI, lalu menguji reservasi bersamaan, konflik pembayaran manual, signature palsu, verifikasi status/nominal, webhook duplikat, settlement atomik, expiry dan charge timeout. Tes tidak menghubungi Midtrans. Siapkan tagihan fiktif untuk pemain @bnr.test setelah CI lulus; jangan mengaktifkan QRIS jika kredensial database yang pernah terekspos belum dirotasi. QRIS statis Owner masih usulan terpisah (verifikasi manual), bukan bagian implementasi ini.

### Verifikasi Fase 12C — 10 Desember 2026

GitHub Actions run 48494735784: 150 backend tests lulus, termasuk unit QRIS; fixture PostgreSQL mencatat `QRIS PostgreSQL integration: PASS`. Gateway masih mock. Pemeriksaan preview lama gagal karena main tidak lagi mengizinkan mode demo; workflow diperbarui untuk memeriksa penolakan mode demo dan build dengan HTTPS origin fiktif. Hasil workflow pengganti harus diverifikasi sebelum aktivasi. Tidak ada perubahan pada autentikasi frontend atau data Neon.

### QRIS — hardening sinkronisasi

GET Status memiliki timeout 4 detik per upaya dan maksimal satu retry read-only untuk gangguan sementara/not found; menggunakan Transaction ID bila tersedia. Charge tidak di-retry. Log `[midtrans]` dan `[qris-sync]` berisi kode/timing yang aman, bukan kredensial atau payload. GET pemain mengembalikan 503 jika gateway belum terkonfirmasi, pembayaran tetap menunggu. `expires_at` berasal dari expiry_time resmi (opsional; tidak memerlukan migrasi). Webhook tetap memverifikasi signature dan GET Status sebelum update database. Rekonsiliasi transaksi lama dan hasil deployment perlu diverifikasi di Hostless; jangan mengubah status manual.


## FM-05 — daftar pemain dan pendaftaran Owner

GET `/api/v1/owner/players` dan `/api/v1/owner/registrations` tetap memerlukan autentikasi Owner. Query: `limit` (1–100, default 25), `offset` (0–100000), `status` (sesuai tipe daftar), `q` (maksimum 100 karakter, pencarian literal case-insensitive), `sort` (`newest`, `oldest`, `name_asc`, `name_desc`). Respons kompatibel dengan klien lama: `{ok:true,items,total,limit,offset}`. Count dan halaman memakai snapshot SQL yang sama; tidak diperlukan migrasi database. Filter dan sorting dilakukan sebelum limit/offset serta memakai parameter SQL dan daftar urutan yang diizinkan.
