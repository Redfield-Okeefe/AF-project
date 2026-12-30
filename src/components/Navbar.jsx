import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import BrandLogo from './BrandLogo.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import OwnerIcon from './OwnerIcon.jsx'

const links = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/pendaftaran', label: 'Pendaftaran' },
  { to: '/gallery', label: 'Galeri' },
  { to: '/berita', label: 'Berita' },
  { to: '/contact', label: 'Kontak' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const close = () => setOpen(false)
  // Tutup menu seluler saat navigasi berubah.
  useEffect(() => { setOpen(false) }, [location.pathname])
  // Keep the viewport at 1x on mobile public routes. Restore the original
  // viewport when leaving the public shell or switching to desktop.
  useEffect(() => {
    const viewport=document.querySelector('meta[name="viewport"]')
    if(!viewport)return
    const original=viewport.getAttribute('content')
    const mobile=window.matchMedia('(max-width: 960px)')
    const sync=()=>viewport.setAttribute('content',mobile.matches?original+', minimum-scale=1, maximum-scale=1':original)
    sync()
    mobile.addEventListener?.('change', sync)
    return ()=>{mobile.removeEventListener?.('change',sync);viewport.setAttribute('content',original)}
  },[])
  // Lock the document scrolling element, not body: body overflow creates
  // a new sticky scroll container and sends the header above the viewport.
  useEffect(() => {
    if (!open) return
    const root=document.documentElement
    const prevOverflow=root.style.overflowY
    const media=window.matchMedia('(max-width: 960px)')
    const onKeyDown=event=>{if(event.key==='Escape')setOpen(false)}
    const sync=()=>{
      if(media.matches)root.style.overflowY='hidden'
      else {root.style.overflowY=prevOverflow;setOpen(false)}
    }
    sync()
    document.addEventListener('keydown',onKeyDown)
    media.addEventListener?.('change',sync)
    return ()=>{
      document.removeEventListener('keydown',onKeyDown)
      media.removeEventListener?.('change',sync)
      root.style.overflowY=prevOverflow
    }
  },[open])

  return (
    <nav className="nav bnr-public-nav" aria-label="Navigasi utama">
      <Link className="logo" to="/" onClick={close}><BrandLogo /><span className="nama-bnr">B.N.R</span> <b>ACADEMY</b></Link>

      <div id="menu-publik" className={`menu${open ? ' open' : ''}`}>
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end} onClick={close} className={({ isActive }) => (isActive ? 'on' : '')}>
            {l.label}
          </NavLink>
        ))}
        <Link className="mobile-login-link" to="/login" onClick={close}><span>Masuk</span><OwnerIcon name="arrow" size={19} /></Link>
      </div>

      <div className="nav-right">
        <ThemeToggle className="nav-theme-toggle" />
        <Link className="btn" to="/login" onClick={close}>Masuk</Link>
        <button className="burger" aria-label={open ? "Tutup menu" : "Buka menu"} aria-expanded={open} aria-controls="menu-publik" onClick={() => setOpen(!open)}><OwnerIcon name={open ? 'close' : 'menu'} size={22}/></button>
      </div>
    </nav>
  )
}
