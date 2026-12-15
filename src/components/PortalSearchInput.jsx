import {useRef} from 'react'
import OwnerIcon from './OwnerIcon.jsx'
export default function PortalSearchInput({value='',onChange,placeholder='Cari…',type='search',...props}){
 const input=useRef(null)
 return <span className="bnr-search-field"><span className="bnr-search-icon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg></span><input {...props} type="search" ref={input} value={value} placeholder={placeholder} onChange={onChange}/>{value&& !props.disabled&&!props.readOnly&&<button type="button" className="bnr-search-clear" aria-label="Hapus pencarian" onClick={e=>{e.preventDefault();onChange?.({target:{value:''},currentTarget:{value:''}});input.current?.focus()}}><OwnerIcon name="close" size={17}/></button>}</span>
}
