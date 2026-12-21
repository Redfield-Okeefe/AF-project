import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import {normalizeBackendOrigin} from './services/auth-contract.js'
const backendReady=Boolean(normalizeBackendOrigin(import.meta.env.VITE_API_URL))
import ErrorBoundary from './components/ErrorBoundary.jsx'
import './styles/app.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      {backendReady ? <BrowserRouter basename={import.meta.env.BASE_URL}><App /></BrowserRouter> :
        <main className="login auth-login-page"><div className="card auth-login-card" role="alert"><h2>Backend belum dikonfigurasi</h2><p className="sub">Branch main memerlukan VITE_API_URL yang valid. Isi alamat HTTPS Hostless pada .env.local, lalu jalankan ulang Vite. Tidak ada login demo di branch ini.</p></div></main>}
    </ErrorBoundary>
  </React.StrictMode>
)