import {Link} from 'react-router-dom'
import ThemeToggle from './ThemeToggle.jsx'
import OwnerIcon from './OwnerIcon.jsx'
export default function LoginNavigation({to,label}){
 return <nav className="bnr-login-navigation" aria-label="Navigasi masuk"><Link className="bnr-login-back" to={to}><OwnerIcon name="arrow-left" size={18}/><span>{label}</span></Link><div className="bnr-login-theme"><ThemeToggle/></div></nav>
}
