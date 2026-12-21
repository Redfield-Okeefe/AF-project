import {useForm} from 'react-hook-form'
import {z} from 'zod'
import AcademyDialog from '../academy/AcademyDialog.jsx'
import {useConfirm} from '../../components/ActionConfirmation.jsx'
import '../academy/operations.css'

const noteSchema=z.string().trim().min(3,'Alasan minimal 3 karakter.').max(1000,'Alasan maksimal 1000 karakter.')
export default function RejectRegistrationDialog({player,onDismiss,onReject,error}){
 const confirm=useConfirm()
 const {register,handleSubmit,formState:{errors,isSubmitting,isDirty}}=useForm({defaultValues:{note:''}})
 async function dismiss(){if(!isDirty||await confirm('Batalkan perubahan yang belum disimpan?',{title:'Batalkan perubahan?'}))onDismiss()}
 async function submit({note}){if(await confirm('Tolak pendaftaran '+player.full_name+'?',{title:'Konfirmasi penolakan'}))await onReject(noteSchema.parse(note))}
 return <div className="academy-refined bnr-rejection-dialog"><AcademyDialog title="Tolak pendaftaran" eyebrow="Manajemen pemain" description={'Masukkan alasan penolakan untuk '+player.full_name+'.'} busy={isSubmitting} onDismiss={dismiss}>
  <form className="academy-form" noValidate onSubmit={handleSubmit(submit)}>
   {error&&<div className="alert err" role="alert">{error}</div>}
   <label>Alasan penolakan<textarea rows={4} maxLength={1000} placeholder="Jelaskan alasan penolakan" aria-invalid={Boolean(errors.note)} aria-describedby={errors.note?'reject-note-error':undefined} {...register('note',{validate:value=>{const result=noteSchema.safeParse(value);return result.success||result.error.issues[0].message}})}/></label>
   {errors.note&&<p id="reject-note-error" className="alert err" role="alert">{errors.note.message}</p>}
   <div className="adm-actions">
    <button type="button" className="abtn danger bnr-cancel" disabled={isSubmitting} onClick={dismiss}>Batal</button>
    <button type="submit" className="abtn" disabled={isSubmitting}>{isSubmitting?'Memproses…':'Tolak pendaftaran'}</button>
   </div>
  </form>
 </AcademyDialog></div>
}
