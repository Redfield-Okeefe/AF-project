import {useRef} from 'react'
import {useForm} from 'react-hook-form'
import {formResolver} from '../utils/form-validation.js'

// Bridge for existing controlled drafts and custom inputs. RHF owns the
// submission lifecycle and Zod resolver; existing UI state stays intact so
// OTP transitions, pending uploads, date pickers and dialog drafts keep working.
export default function ValidatedForm({as:Tag='form',schema,values,readValues,onValid,children,...props}){
 const {reset,handleSubmit,clearErrors,formState:{errors}}=useForm({resolver:formResolver(schema),defaultValues:{},shouldFocusError:false})
 const locked=useRef(false)
 async function submit(event){
  event.preventDefault()
  if(locked.current)return
  locked.current=true
  try{
   // Capture DOM-backed values synchronously (especially browser autofill).
   reset(readValues?readValues(event.currentTarget):values)
   await handleSubmit(onValid)()
  }finally{locked.current=false}
 }
 const messages=Object.values(errors).map(e=>e?.message).filter(Boolean)
 return <Tag {...(Tag==='form'?{}:{as:'form'})} {...props} onSubmit={submit} onChangeCapture={()=>{if(messages.length)clearErrors()}}>
  {messages.length>0&&<div className="alert err bnr-form-validation" role="alert">{messages.length===1?messages[0]:<ul>{messages.map((m,i)=><li key={i}>{m}</li>)}</ul>}</div>}
  {children}
 </Tag>
}
