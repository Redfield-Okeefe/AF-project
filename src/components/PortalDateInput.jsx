import {useEffect,useId,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import OwnerIcon from './OwnerIcon.jsx'
import {months,daysInMonth,firstWeekday,localWibDate,isoDay,validChoice,monthAllowed,yearBounds,initialDate} from './portal-date-model.js'

// Keep the real input for typing, native constraints, names and existing form handlers.
// The calendar is a progressive enhancement, with its own native modal focus boundary.
export default function PortalDateInput(props){
 const {type='text',value='',onChange,disabled,readOnly,min,max}=props
 const [open,setOpen]=useState(false),input=useRef(null),trigger=useRef(null)
 if(!['date','month','datetime-local'].includes(type))return <input {...props}/>
 const label=type==='month'?'Pilih bulan dan tahun':type==='datetime-local'?'Pilih tanggal dan jam':'Pilih tanggal'
 const host=open?(trigger.current?.closest('.dash')||document.body):null
 return <span className="bnr-date-field"><input {...props} ref={input}/><button ref={trigger} className="bnr-date-trigger" type="button" aria-label={label} aria-haspopup="dialog" aria-expanded={open} disabled={disabled||readOnly} onClick={e=>{e.preventDefault();e.stopPropagation();if(!input.current?.matches(':disabled'))setOpen(true)}}><OwnerIcon name="calendar" size={19}/></button>{open&&host&&createPortal(<CalendarDialog type={type} value={value} min={min} max={max} label={label} onDismiss={()=>setOpen(false)} onApply={next=>{if(input.current&&!input.current.matches(':disabled')&&validChoice(next,min,max,type)){onChange?.({target:{value:next},currentTarget:{value:next}});setOpen(false)}}}/>,host)}</span>
}
function CalendarDialog({type,value,min,max,label,onDismiss,onApply}){
 const today=localWibDate(),start=initialDate(value,min,max,type,today),isMonth=type==='month',hasTime=type==='datetime-local'
 const [year,setYear]=useState(Number(start.slice(0,4))),[month,setMonth]=useState(Number(start.slice(5,7))-1),[day,setDay]=useState(Number(start.slice(8,10))||1),[time,setTime]=useState(start.slice(11,16)||'08:00')
 const ref=useRef(null),title=useId(),close=useRef(null)
 const [lo,hi]=yearBounds(min,max,year,today)
 const date=isoDay(year,month,Math.min(day,daysInMonth(year,month))),choice=isMonth?date.slice(0,7):hasTime?date+'T'+time:date
 const valid=validChoice(choice,min,max,type)
 const move=(y,m)=>{setYear(y);setMonth(m);setDay(d=>Math.min(d,daysInMonth(y,m)))}
 const shift=n=>{const next=new Date(Date.UTC(year,month+n,1));move(next.getUTCFullYear(),next.getUTCMonth())}
 const adjacent=n=>{const next=new Date(Date.UTC(year,month+n,1));return next.getUTCFullYear()>=lo&&next.getUTCFullYear()<=hi&&monthAllowed(next.getUTCFullYear(),next.getUTCMonth(),min,max)}
 const selectYear=y=>{const allowed=months.map((_,m)=>m).filter(m=>monthAllowed(y,m,min,max));move(y,allowed.includes(month)?month:(allowed[0]??month))}
 useEffect(()=>{const node=ref.current,previous=document.activeElement;node.showModal();close.current?.focus();return()=>{if(node.open)node.close();if(previous?.isConnected)previous.focus({preventScroll:true})}},[])
 const dateLabel=new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
 const first=firstWeekday(year,month),count=daysInMonth(year,month)
 function moveFocus(e,columns){const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.key];if(step==null)return;const buttons=[...e.currentTarget.querySelectorAll('button:not(:disabled)')],index=buttons.indexOf(document.activeElement);if(index<0)return;e.preventDefault();buttons[Math.max(0,Math.min(buttons.length-1,index+step))]?.focus()}
 const todayAllowed=validChoice(isMonth?today.slice(0,7):hasTime?today+'T'+time:today,min,max,type)
 return <dialog ref={ref} className="bnr-date-dialog" aria-labelledby={title} onClick={e=>e.stopPropagation()} onCancel={e=>{e.preventDefault();onDismiss()}} onSubmit={e=>{e.preventDefault();e.stopPropagation()}}>
  <header className="bnr-date-head"><div><h2 id={title}>{label}</h2><p>{isMonth?'Tentukan periode laporan.':hasTime?'Waktu Indonesia Barat (WIB).':'Tentukan tanggal yang sesuai.'}</p></div><button ref={close} type="button" className="bnr-date-nav" aria-label="Tutup kalender" onClick={onDismiss}><OwnerIcon name="close" size={20}/></button></header>
  <div className="bnr-date-body">
   <div className={"bnr-date-navigation"+(isMonth?" is-month-only":"")}>
    <button type="button" className="bnr-date-nav" aria-label={isMonth?'Tahun sebelumnya':'Bulan sebelumnya'} disabled={isMonth?year<=lo:!adjacent(-1)} onClick={()=>isMonth?selectYear(year-1):shift(-1)}><OwnerIcon name="chevron" className="bnr-date-chevron-prev" size={20}/></button>
    {!isMonth&&<select className="bnr-date-select" aria-label="Bulan kalender" value={month} onChange={e=>move(year,Number(e.target.value))}>{months.map((m,i)=><option key={m} value={i} disabled={!monthAllowed(year,i,min,max)}>{m}</option>)}</select>}
    <select className="bnr-date-select" aria-label="Tahun kalender" value={year} onChange={e=>selectYear(Number(e.target.value))}>{Array.from({length:hi-lo+1},(_,i)=><option key={lo+i} value={lo+i}>{lo+i}</option>)}</select>
    <button type="button" className="bnr-date-nav" aria-label={isMonth?'Tahun berikutnya':'Bulan berikutnya'} disabled={isMonth?year>=hi:!adjacent(1)} onClick={()=>isMonth?selectYear(year+1):shift(1)}><OwnerIcon name="chevron" size={20}/></button>
   </div>
   {isMonth?<div className="bnr-month-grid" aria-label="Daftar bulan" onKeyDown={e=>moveFocus(e,3)}>{months.map((name,m)=><button key={name} type="button" aria-pressed={m===month} disabled={!monthAllowed(year,m,min,max)} className={m===month?'chosen':''} onClick={()=>move(year,m)}>{name.slice(0,3)}</button>)}</div>:<><div className="bnr-date-grid" aria-label="Kalender tanggal" onKeyDown={e=>moveFocus(e,7)}>{['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(d=><span className="bnr-date-weekday" key={d}>{d}</span>)}{Array.from({length:first},(_,i)=><span key={'blank'+i} aria-hidden="true"/>)}{Array.from({length:count},(_,i)=>{const d=i+1,v=isoDay(year,month,d),allowed=(!min||v>=min.slice(0,10))&&(!max||v<=max.slice(0,10));return <button key={d} type="button" aria-label={dateLabel.format(new Date(v+'T00:00:00Z'))} aria-current={v===today?'date':undefined} aria-pressed={v===date} disabled={!allowed} className={v===date?'chosen':v===today?'today':''} onClick={()=>setDay(d)}>{d}</button>})}</div>{hasTime&&<label className="bnr-date-time">Jam (WIB)<input type="time" value={time} onChange={e=>setTime(e.target.value)}/></label>}</>}
   <p className="bnr-date-selection" aria-live="polite">{isMonth?months[month]+' '+year:dateLabel.format(new Date(date+'T00:00:00Z'))+(hasTime&&time?' · '+time+' WIB':'')}{!valid&&<small>Pilihan berada di luar batas yang diizinkan.</small>}</p>
  </div>
  <footer className="bnr-date-footer"><button type="button" className="bnr-date-today" disabled={!todayAllowed} onClick={()=>{move(Number(today.slice(0,4)),Number(today.slice(5,7))-1);setDay(Number(today.slice(8,10)))}}>{isMonth?'Bulan ini':'Hari ini'}</button><div><button type="button" className="bnr-date-cancel" onClick={onDismiss}>Batal</button><button type="button" className="bnr-date-apply" disabled={!valid} onClick={()=>onApply(choice)}>{isMonth?'Terapkan':'Pilih'}</button></div></footer>
 </dialog>
}
