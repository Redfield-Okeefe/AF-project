import {ConfirmButton} from '../../components/ActionConfirmation.jsx'
import PortalDateInput from '../../components/PortalDateInput.jsx'
import LoadingState from '../../components/LoadingState.jsx'
import {useEffect,useState,useRef} from 'react'
import './operations.css'
export const STATUS=['hadir','izin','sakit','alpa']
export const label=s=>s?s[0].toUpperCase()+s.slice(1):'–'
export const number=v=>v===''||v==null?null:Number(v)
export const pick=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]??'']))
export function useLoad(loader,deps=[],keepData=false){
 const [state,setState]=useState({data:null,loading:true,error:''}),[rev,setRev]=useState(0),previous=useRef(null)
 useEffect(()=>{let live=true;const same=previous.current!==null&&previous.current.length===deps.length&&deps.every((v,i)=>Object.is(v,previous.current[i]));previous.current=[...deps];setState(prev=>({data:same?prev.data:null,loading:true,error:''}));Promise.resolve().then(loader).then(data=>{if(live)setState({data,loading:false,error:''})}).catch(e=>{if(live)setState(prev=>({data:same&&keepData?prev.data:null,loading:false,error:e.message}))});return()=>{live=false}},[...deps,rev])
 return {...state,reload:()=>setRev(r=>r+1)}
}
export function useAction(done){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[info,setInfo]=useState(''),lock=useRef(false)
 async function run(fn,msg){if(lock.current)return false;lock.current=true;setBusy(true);setError('');setInfo('');try{await fn();setInfo(msg);done?.();return true}catch(e){setError(e.message);return false}finally{lock.current=false;setBusy(false)}}
 return {busy,error,info,run}
}
export function Notice({state}){return <>{state.loading&&<LoadingState variant={state.data?'inline':'panel'} label={state.data?'Memperbarui data…':'Menyiapkan data…'}/>}{state.error&&<div className="alert err" role="alert">{state.error}</div>}{state.info&&<div className="alert ok" role="status">{state.info}</div>}</>}
export function Input({title,k,data,set,type='text',required=false,min,max,maxLength}){return <label>{title}<PortalDateInput type={type} value={data[k]??''} onChange={e=>set(d=>({...d,[k]:e.target.value}))} required={required} min={min} max={max} maxLength={maxLength}/></label>}
export function Select({title,k,data,set,children}){return <label>{title}<select required value={data[k]??''} onChange={e=>set(d=>({...d,[k]:e.target.value}))}>{children}</select></label>}
export function Buttons({busy,close}){return <div className="adm-actions"><button type="submit" className="abtn" disabled={busy}>{busy?'Menyimpan...':'Simpan'}</button><ConfirmButton question="Batalkan perubahan yang belum disimpan?" confirmTitle="Batalkan perubahan?" type="button" className="abtn danger bnr-cancel" onClick={close} disabled={busy}>Batal</ConfirmButton></div>}
export function State({value}){return <span className={'pill '+(['aktif','selesai','hadir'].includes(value)?'ok':value==='terjadwal'?'warn':'mut')}>{label(value)}</span>}
export function Empty({when,children}){return when?<div className="card"><p className="mut">{children}</p></div>:null}

// Shared heading and action group, not three independently spaced flex items.
export function AcademyToolbar({title,description,loading,onReload,children}){
 return <div className="academy-toolbar academy-list-heading academy-toolbar-grouped"><div className="academy-toolbar-copy"><h3>{title}</h3>{description&&<p className="mut small">{description}</p>}</div><div className="academy-toolbar-actions">{onReload&&<button type="button" className="abtn ghost bnr-reload" disabled={loading} onClick={onReload}>{loading?'Memuat…':'Muat ulang'}</button>}{children}</div></div>
}
