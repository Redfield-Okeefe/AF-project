import BrandLogo from './BrandLogo.jsx'
export default function PortalEntryLoading({roleLabel}){
 return <main className="wait-page bnr-coach-entry"><section className="bnr-coach-entry-card" role="status" aria-live="polite"><span className="bnr-coach-entry-mark" aria-hidden="true"><BrandLogo/><i/></span><h1>Memeriksa akun Anda</h1><p>Menyiapkan akses portal {roleLabel.toLowerCase()}…</p></section></main>
}
