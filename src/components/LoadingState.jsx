import BrandLogo from './BrandLogo.jsx'

// Only rendered while a real request or lazy route is pending. No artificial delay.
export default function LoadingState({label='Menyiapkan data…',variant='panel'}){
 if(variant==='inline')return <div className="bnr-loading-inline" role="status"><span className="bnr-spinner" aria-hidden="true"/><span>{label}</span></div>
 return <div className="bnr-loading-panel" role="status"><div className="bnr-loading-head"><span className="bnr-loading-mark" aria-hidden="true"><BrandLogo/><span className="bnr-loading-orbit"/></span><div><strong>{label}</strong><small>Mohon tunggu sebentar.</small></div></div><div className="bnr-skeleton-grid" aria-hidden="true">{[0,1,2].map(i=><div className="bnr-skeleton-card" key={i}><i/><span/><span/></div>)}</div></div>
}
