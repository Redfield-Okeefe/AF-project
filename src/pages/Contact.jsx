import {Link} from 'react-router-dom'
import {SITE} from '../data/config.js'
import {officialContacts} from '../utils/public-content.js'
import OwnerIcon from '../components/OwnerIcon.jsx'
export default function Contact(){
 const contacts=officialContacts(SITE)
 return <section className="w bnr-contact-page"><h1>Kontak</h1><p className="sub">Informasi dan saluran resmi BNR Futsal Academy.</p>
 {contacts.length?<div className="ct">{contacts.map(c=><a key={c.label} className="card" target="_blank" rel="noopener noreferrer" href={c.href}><OwnerIcon name="mail" size={28}/><div><h3>{c.label}</h3><p>{c.detail}</p></div></a>)}</div>:<div className="bnr-contact-empty"><h2>Informasi kontak belum dipublikasikan</h2><p>Untuk saat ini, Anda dapat melihat informasi program dan mendaftar melalui website.</p><Link className="btn" to="/pendaftaran">Pendaftaran</Link></div>}
 </section>
}
