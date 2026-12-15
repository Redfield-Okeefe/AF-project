import LoadingState from '../components/LoadingState.jsx'
import { Suspense, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import AnnouncementPopup from './AnnouncementPopup.jsx'
import { clearSession, getUser } from '../utils/auth.js'
import { accountApiEnabled } from '../services/accountSecurity.js'
import LogoutConfirmation from './LogoutConfirmation.jsx'
import ChangePassword from './ChangePassword.jsx'
import { SITE } from '../data/config.js'
import Avatar from './Avatar.jsx'
import BrandLogo from './BrandLogo.jsx'
import { muatProfil, profilCepat, simpanProfil } from '../services/profile.js'
import OwnerIcon from './OwnerIcon.jsx'
import { useTheme } from '../hooks/useTheme.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import OwnerHeaderActions from './OwnerHeaderActions.jsx'
import { groupPortalMenu } from '../utils/portal-menu.js'

// Kerangka dashboard (sidebar + topbar) yang dipakai portal pemain, pelatih, dan owner.
// menu: [{ to, icon, label, title, sub, badge? }]
export default function PortalLayout({ menu, roleLabel, ownerMode = false }) {
  const [open, setOpen] = useState(false)
  const [mobile,setMobile]=useState(()=>window.matchMedia('(max-width: 900px)').matches)
  const sidebar=useRef(null), main=useRef(null), trigger=useRef(null), closeButton=useRef(null)
  const drawer=mobile&&open
  const [security,setSecurity]=useState(false)
  const [logoutOpen,setLogoutOpen]=useState(false)
  const logoutButton=useRef(null)
  const { pathname } = useLocation()
  const nav = useNavigate()
  const { setTheme, theme } = useTheme()

  // profil akun yang sedang login (nama, foto, kontak). Dibagikan ke halaman anak lewat Outlet.
  const [profil, setProfil] = useState(profilCepat)
  const [profileReady,setProfileReady]=useState(!accountApiEnabled),[profileError,setProfileError]=useState(''),[profileRevision,setProfileRevision]=useState(0)
  useEffect(() => {let live=true;setProfileError('');muatProfil().then(p=>{if(live){setProfil(p);setProfileReady(true)}}).catch(e=>{if(live)setProfileError(e.message)});return()=>{live=false}},[profileRevision])
  const simpan = async (data) => {
    if(!profileReady)throw new Error('Profil belum berhasil dimuat. Muat ulang profil dahulu.')
    const baru = await simpanProfil(data)
    setProfil(baru)
    return baru
  }

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(()=>{
    const media=window.matchMedia('(max-width: 900px)')
    const sync=()=>{setMobile(media.matches);if(!media.matches)setOpen(false)}
    sync();media.addEventListener('change',sync)
    return()=>media.removeEventListener('change',sync)
  },[])
  useEffect(()=>{
    if(sidebar.current)sidebar.current.inert=mobile&&!drawer
    if(main.current)main.current.inert=drawer
  },[mobile,drawer])
  useEffect(()=>{
    if(!drawer)return
    const oldOverflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    closeButton.current?.focus()
    const onKey=(event)=>{
      if(event.key==='Escape'){event.preventDefault();setOpen(false);return}
      if(event.key!=='Tab')return
      const items=[...(sidebar.current?.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]')||[])].filter(el=>el.getClientRects().length)
      const first=items[0],last=items.at(-1)
      if(!first)return
      if(event.shiftKey&&(document.activeElement===first||!sidebar.current.contains(document.activeElement))){event.preventDefault();last.focus()}
      else if(!event.shiftKey&&(document.activeElement===last||!sidebar.current.contains(document.activeElement))){event.preventDefault();first.focus()}
    }
    document.addEventListener('keydown',onKey)
    return()=>{
      document.removeEventListener('keydown',onKey)
      document.body.style.overflow=oldOverflow
      if(main.current)main.current.inert=false
      if(window.matchMedia('(max-width: 900px)').matches)trigger.current?.focus({preventScroll:true})
    }
  },[drawer])

  const current = menu.find((m) => pathname.endsWith(m.to)) || menu[0]
  const quickMenu=ownerMode?[]:menu.filter(m=>(roleLabel.toLowerCase()==='pelatih'?['beranda','jadwal','absensi']:['ringkasan','jadwal','bayar']).includes(m.to))

  const finishLogout=()=>{clearSession();nav('/login')}
  const askLogout=()=>{setOpen(false);setLogoutOpen(true)}
  const cancelLogout=()=>{setLogoutOpen(false);requestAnimationFrame(()=>{(window.matchMedia('(max-width: 900px)').matches?trigger.current:logoutButton.current)?.focus({preventScroll:true})})}

  return (
    <div className={`dash owner-portal bnr-hybrid${ownerMode ? '' : ' workspace-portal'}`} data-theme={theme} data-portal-role={roleLabel.toLowerCase()}>
      <a className="bnr-skip-link" href="#portal-content">Lewati ke konten</a>
      <aside ref={sidebar} id="portal-sidebar" className={`sidebar${drawer ? ' open' : ''}`} role={drawer?'dialog':undefined} aria-modal={drawer?true:undefined} aria-label={drawer?'Navigasi '+roleLabel:undefined}>
        <div className="logo"><BrandLogo /><span className="portal-brand-text">B.N.R <b>ACADEMY</b></span></div>
        <button ref={closeButton} type="button" className="owner-close-sidebar" onClick={() => setOpen(false)} aria-label="Tutup menu portal"><OwnerIcon name="close" size={19}/></button>
        <div className="sidebar-role"><span className="bnr-role-dot" aria-hidden="true"/>{roleLabel} Workspace</div>
        <nav className="side-menu" aria-label={`Menu ${roleLabel}`}>
          {groupPortalMenu(menu,roleLabel).map(group=><section className="bnr-nav-group" key={group.label} aria-label={group.label}>
          <p className="bnr-nav-label" aria-hidden="true">{group.label}</p>
          {group.items.map((m) => (
            <NavLink key={m.to} to={m.to} onClick={() => setOpen(false)} className={({ isActive }) => `item${isActive ? ' active' : ''}`}>
              <span className="menu-icon"><OwnerIcon name={m.ownerIcon || 'overview'} size={19} /></span><span className="menu-label">{m.label}</span>
              {m.badge > 0 && <em className="badge">{m.badge}</em>}
            </NavLink>
          ))}
          </section>)}
        </nav>
        <div className="sidebar-bottom"><span className="sidebar-version">{SITE.name} Academy · Portal</span>
        {accountApiEnabled && <button type="button" className="item" onClick={()=>{setSecurity(x=>!x);setOpen(false)}}><span className="menu-icon"><OwnerIcon name="lock" size={19}/></span><span className="menu-label">Ubah Password</span></button>}
        <button ref={logoutButton} type="button" className="item logout" aria-haspopup="dialog" onClick={askLogout}><span className="menu-icon"><OwnerIcon name="logout" size={19} /></span><span className="menu-label">Keluar</span></button></div>
      </aside>
      <div className={`overlay${drawer ? ' show' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />

      <main ref={main} id="portal-content" tabIndex={-1} className="main">
        <header className="topbar">
          <button ref={trigger} type="button" className="burger" aria-label="Buka menu portal" aria-controls="portal-sidebar" aria-expanded={drawer} onClick={() => setOpen(true)}><OwnerIcon name="menu" /></button>
          <div className="portal-topbar-heading">
            <h1>{current.title}</h1>
            <p className="mut">{current.sub}</p>
          </div>
          {ownerMode
            ? <OwnerHeaderActions setMode={setTheme} theme={theme} profil={profil} simpan={simpan} />
            : <div className="portal-header-actions"><ThemeToggle />{roleLabel==='Pemain'?<NavLink to="biodata" className="bnr-player-profile" aria-label={'Biodata '+profil.nama}><Avatar foto={profil.foto} nama={profil.nama}/><span className="bnr-player-profile-copy"><b>{profil.nama}</b><small>Pemain</small></span></NavLink>:<NavLink to="profil" className="bnr-coach-profile" aria-label={'Profil '+profil.nama}><Avatar foto={profil.foto} nama={profil.nama}/><span><b>{profil.nama}</b><small>{roleLabel}</small></span></NavLink>}</div>}
        </header>

        {/* Bar atas selebar konten; halaman portal tetap punya padding tersendiri. */}
        <div className="portal-main-content">
          {/* key = pathname supaya animasi masuk ulang tiap pindah menu */}
          {security&&<ChangePassword onComplete={finishLogout} onClose={()=>setSecurity(false)}/>}
          {profileError&&<div className="alert err" role="alert">{profileError} <button className="abtn ghost bnr-reload" onClick={()=>setProfileRevision(v=>v+1)}>Muat ulang profil</button></div>}
          {!profileReady&&!profileError?<LoadingState label="Menyiapkan profil Anda…" variant="panel"/>:<div className="bnr-enter" key={pathname}><Suspense fallback={<LoadingState label="Menyiapkan halaman…" variant="panel"/>}><Outlet context={{ profil, simpan, profileReady }} /></Suspense></div>}
        </div>
      </main>
      {!ownerMode&&roleLabel!=='Pemain'&&mobile&&!drawer&&<nav className="bnr-mobile-quick" aria-label="Navigasi cepat">{quickMenu.map(m=><NavLink key={m.to} to={m.to} className={({isActive})=>isActive?'is-active':''}><OwnerIcon name={m.ownerIcon||'overview'} size={20}/><span>{m.to==='ringkasan'||m.to==='beranda'?'Beranda':m.to==='bayar'?'Tagihan':m.label}</span></NavLink>)}<button type="button" onClick={()=>setOpen(true)} aria-controls="portal-sidebar" aria-expanded={drawer}><OwnerIcon name="menu" size={20}/><span>Menu</span></button></nav>}
      {!ownerMode&&accountApiEnabled&&getUser()?.id&&<AnnouncementPopup key={getUser().id} userId={getUser().id} paused={drawer||security||logoutOpen}/>}
      {logoutOpen&&<LogoutConfirmation roleLabel={roleLabel} apiEnabled={accountApiEnabled} onDismiss={cancelLogout}/>}
    </div>
  )
}
