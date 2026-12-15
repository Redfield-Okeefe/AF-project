import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import {normalizeBackendOrigin} from './services/auth-contract.js'
const backendReady=Boolean(normalizeBackendOrigin(import.meta.env.VITE_API_URL))
import ErrorBoundary from './components/ErrorBoundary.jsx'
import './styles/global.css'
import './styles/dashboard.css'
import './styles/tema-putih.css'
import './styles/owner-portal.css'
import './styles/owner-v7.css'
import './styles/owner-v8.css'
import './styles/theme-system.css'
import './styles/ui-refinement-2026.css'
import './styles/ui-hotfix-2026.css'
import './styles/mobile-responsive-2026.css'
import './styles/portal-mobile-header-2026.css'
import './styles/portal-topbar-2026.css'
import './styles/bnr-hybrid.css'
import './styles/bnr-workspace-polish.css'
import './styles/player-portal.css'
import './styles/portal-controls.css'
import './styles/portal-date-picker.css'
import './styles/portal-select.css'
import './styles/coach-workspace.css'
import './styles/mobile-workspace.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      {backendReady ? <BrowserRouter basename={import.meta.env.BASE_URL}><App /></BrowserRouter> :
        <main className="login auth-login-page"><div className="card auth-login-card" role="alert"><h2>Backend belum dikonfigurasi</h2><p className="sub">Branch main memerlukan VITE_API_URL yang valid. Isi alamat HTTPS Hostless pada .env.local, lalu jalankan ulang Vite. Tidak ada login demo di branch ini.</p></div></main>}
    </ErrorBoundary>
  </React.StrictMode>
)