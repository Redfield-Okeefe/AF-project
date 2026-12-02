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

## Hostless alternative — local frontend + cloud API
- Hostless App from AF-project main; Docker build, working directory and build context /server-contoh, Dockerfile path Dockerfile (relative to build context), npm start, TCP health check. If using repository-root build context, choose backend context instead; do not build the root frontend package. Keep exactly one instance and confirm cost estimate is zero before creating.
- Runtime variables: DEPLOYMENT_MODE=cloud, NODE_ENV=production, FRONTEND_URL=http://localhost:5173,http://127.0.0.1:5173, PUBLIC_REGISTRATION=false; use the existing private Neon bnr_app, JWT, Resend and Cloudinary variables described above. Do not set RENDER or PORT manually. No disk needed. Backup Neon and check public_media for local references before deploy.
- Reverse proxy trust remains disabled on Hostless pending verification; rate limits may be shared across clients. Do not enable arbitrary forwarded-IP trust.
- Test /api/v1/health over HTTPS, then CORS from localhost and Owner login. Main frontend: set VITE_API_URL to the actual HTTPS origin in the local shell and run npm run dev -- --host localhost --port 5173 --strictPort. Do not use dev:api (local API override). frontend-design remains isolated demo until explicitly adapted. GitHub Pages integration is optional and deferred.

### Database startup troubleshooting
Cloud PostgreSQL pool: maximum 5 connections, 20-second connection timeout; startup schema verification retries transient connection errors up to three attempts. First transient failure emits credential-free [db-network] DNS and TCP diagnostics. DNS OK and TCP failure suggest a network path issue; TCP success does not prove PostgreSQL TLS or authentication. Non-transient authentication/schema errors fail immediately. Prefer sslmode=verify-full in the Neon URL; preserve channel_binding=require if provided by Neon. No migration or credential rotation is performed by the code. Health endpoint still verifies the real database. If all retries time out, investigate Hostless outbound network access and Neon status before considering an alternative transport. Local development keeps the previous settings.
