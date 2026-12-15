import PortalDateInput from './PortalDateInput.jsx'
import {useId} from 'react'
import {wibLocal,scheduleError} from '../utils/content-schedule.js'
export default function PublicationFields({mode,onMode,at,onAt,allowDraft=false,allowSchedule=true,disabled=false}){
 const id=useId(),err=mode==='terjadwal'&&at?scheduleError(at):''
 const choices=[['terbit','Terbit sekarang','Langsung tersedia setelah disimpan.'],...(allowSchedule?[['terjadwal','Jadwalkan','Terbit otomatis pada waktu yang dipilih.']]:[]),...(allowDraft?[['belum_terbit','Simpan draf','Belum terlihat oleh pembaca.']]:[])]
 return <fieldset className="bnr-publication-fields" disabled={disabled}><legend>Publikasi</legend><div className="bnr-publish-options">{choices.map(([key,label,desc])=><label key={key} className={'bnr-publish-option '+(mode===key?'is-selected':'')}><input type="radio" name={id} value={key} checked={mode===key} onChange={()=>onMode(key)}/><span><b>{label}</b><small>{desc}</small></span></label>)}</div>{mode==='terjadwal'&&<div className="bnr-publish-time"><label htmlFor={id+'-at'}>Tanggal &amp; jam terbit (WIB)</label><PortalDateInput id={id+'-at'} type="datetime-local" required min={wibLocal(Date.now()+60000)} value={at||''} onChange={e=>onAt(e.target.value)} aria-invalid={!!err} aria-describedby={id+'-hint'}/><small id={id+'-hint'} className={err?'bnr-field-error':'mut'}>{err||'Gunakan waktu Indonesia Barat. Jadwal maksimal satu tahun.'}</small></div>}</fieldset>
}
