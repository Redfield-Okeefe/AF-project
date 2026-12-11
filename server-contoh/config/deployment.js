// Pure deployment settings: no external connections or credentials in tests.
export function deploymentConfig(env) {
  const render = env.RENDER === 'true';
  const cloud = render || env.DEPLOYMENT_MODE === 'cloud';
  const origins = (env.FRONTEND_URL || (cloud ? '' : 'http://localhost:5173')).split(',').map(v => v.trim()).filter(Boolean);
  if (!origins.length || origins.some(origin => {
    try { const u = new URL(origin); return u.origin !== origin || !['http:', 'https:'].includes(u.protocol); }
    catch { return true; }
  })) throw new Error('FRONTEND_URL harus berupa origin HTTP(S), tanpa path atau wildcard.');
  const localOrigin = origin => ['http://localhost:5173','http://127.0.0.1:5173'].includes(origin);
  if (cloud && origins.some(origin => !origin.startsWith('https://') && !(env.DEPLOYMENT_MODE === 'cloud' && localOrigin(origin))))
    throw new Error('Cloud memerlukan origin HTTPS atau localhost development yang diizinkan.');
  const registration = env.PUBLIC_REGISTRATION;
  if (registration != null && !['true','false'].includes(registration)) throw new Error('PUBLIC_REGISTRATION harus true atau false.');
  if (cloud) {
    let db;
    try { db = new URL(env.DATABASE_URL); } catch { throw new Error('DATABASE_URL cloud belum valid.'); }
    if (!['postgres:','postgresql:'].includes(db.protocol) || !db.hostname.endsWith('.neon.tech') ||
      db.username !== 'bnr_app' || db.pathname !== '/bnr_academy' || !db.password ||
      !['require','verify-full'].includes(db.searchParams.get('sslmode')))
      throw new Error('Cloud memerlukan Neon bnr_academy, role bnr_app, dan SSL.');
    if (env.MEDIA_MODE !== 'cloudinary') throw new Error('Cloud memerlukan MEDIA_MODE=cloudinary.');
    if (env.MAIL_MODE === 'mailpit') throw new Error('Mailpit tidak boleh digunakan di cloud.');
  }
  // Only opt in when the hosting ingress topology is verified. Never use true
  // or trust arbitrary client-supplied forwarding headers by default.
  const hops = env.TRUST_PROXY_HOPS;
  if (hops != null && (!/^[0-5]$/.test(hops) || (!cloud && hops !== '0')))
    throw new Error('TRUST_PROXY_HOPS harus 0–5; proxy nonzero hanya untuk cloud.');
  const trustProxy = hops == null ? (render ? 1 : false) : (Number(hops) || false);
  return {host:cloud?'0.0.0.0':'127.0.0.1', origins, trustProxy,
    publicRegistration:registration==null?!cloud:registration==='true', render, cloud};
}
export const registrationPaths = Object.freeze([
  '/api/v1/registrations','/api/v1/auth/coach/otp/request','/api/v1/auth/coach/register',
  '/api/v1/auth/otp/request','/api/v1/auth/otp/verify','/api/v1/auth/player/activate'
]);
export function protectRegistration(app, enabled) {
  if (!enabled) app.post([...registrationPaths], (_req,res) =>
    res.status(503).set('Cache-Control','no-store').json({
      ok:false,message:'Registrasi dan aktivasi publik sementara ditutup selama beta internal.'
    }));
}
