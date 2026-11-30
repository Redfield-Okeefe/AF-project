# AF-project — Full Stack Internal Beta

- Backup database Neon existing secara privat (schema dan data); jangan reseed/migrasi ulang. Tidak boleh menggunakan data pribadi pemain sungguhan atau pembayaran nyata selama beta.
- Periksa public_media untuk file lokal; jangan hapus sembarangan. Folder Cloudinary harus tetap sama setelah upload pertama.
- Render Web Service: AF-project, main, Root Directory server-contoh, Node runtime, Free plan. Pilih region dekat Neon jika tersedia.
- Build Command: `npm ci --include=optional && npm install --no-save --package-lock=false @img/sharp-linux-x64@0.34.5 @img/sharp-libvips-linux-x64@1.2.4 && npm test` (Linux x64; lockfile Windows belum memuat binary Linux).
- Start Command: `npm start`. Health Check Path: `/api/v1/health`. Render sets PORT and RENDER automatically.
- Environment: NODE_VERSION=22, NODE_ENV=production, DATABASE_URL=existing Neon direct bnr_app URI with sslmode=require, JWT_SECRET=new random secret >=32 bytes, FRONTEND_URL=https://redfield-okeefe.github.io, PUBLIC_REGISTRATION=false, MAIL_MODE=resend, RESEND_API_KEY=private full token, RESEND_TEST_RECIPIENT=actual Resend account email, MEDIA_MODE=cloudinary, CLOUDINARY_URL=private URI, CLOUDINARY_FOLDER=bnr-academy/staging (or existing stable folder). Cloudinary dynamic folder mode required.
- Keep secrets out of GitHub and Vite. No Mailpit on Render.
- Verify Render HTTPS health and public programs. Public registration POST returns 503 while closed.
- GitHub Settings > Secrets and variables > Actions > Variables > New repository variable VITE_API_URL = actual Render HTTPS origin, no trailing slash or /api path. Actions > Deploy React preview to GitHub Pages > Run workflow on main. Design preview stays isolated.
- Verify online Owner login/dashboard, Network calls use Render. Upload one non-personal gallery test image, verify Cloudinary URL and remove via Owner.
- Free hosting may sleep. Do not share Owner password with designers. Beta is not a private site: public reads remain visible and registration is closed. Reopen only after appropriate email and access strategy.
- If deployment fails, inspect logs. Remove VITE_API_URL to revert to demo and rerun Pages workflow. Do not restore/delete DB without reviewed plan.
