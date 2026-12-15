import {createContext,useContext,useEffect,useLayoutEffect,useRef,useState,useId} from 'react'
import OwnerIcon from './OwnerIcon.jsx'
import {confirmationPresentation} from './confirmation-model.js'
const Context=createContext(null)
export function useConfirm(){const confirm=useContext(Context);if(!confirm)throw new Error('ConfirmationProvider missing');return confirm}

export function ConfirmationProvider({children}){
 const [request,setRequest]=useState(null),pending=useRef(null),dialog=useRef(null),no=useRef(null)
 const titleId=useId(),descriptionId=useId()
 function ask(message,options={}){
  if(pending.current)return Promise.resolve(false)
  return new Promise(resolve=>{
   const r={...confirmationPresentation(message,options),resolve,trigger:document.activeElement}
   pending.current=r;setRequest(r)
  })
 }
 function finish(yes){
  const r=pending.current;if(!r)return
  pending.current=null
  if(dialog.current?.open)dialog.current.close()
  setRequest(null)
  if(r.trigger?.isConnected)r.trigger.focus({preventScroll:true})
  r.resolve(yes)
 }
 useLayoutEffect(()=>{if(request&&dialog.current){dialog.current.showModal();no.current?.focus({preventScroll:true})}},[request])
 useEffect(()=>()=>{if(pending.current){pending.current.resolve(false);pending.current=null}},[])
 return <Context.Provider value={ask}>{children}{request&&<dialog ref={dialog} className="bnr-action-confirm" role="alertdialog" aria-labelledby={titleId} aria-describedby={descriptionId} onCancel={e=>{e.preventDefault();finish(false)}}>
  <span className={'bnr-confirm-icon'+(request.positive?' is-positive':'')} aria-hidden="true">{request.positive?<OwnerIcon name="check-circle" size={24}/>:<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 4.5 2.9 17.4a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 4.5a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3h.01"/></svg>}</span><h2 id={titleId}>{request.title}</h2><p id={descriptionId}>{request.message}</p>
  <div className="bnr-action-confirm-buttons"><button ref={no} type="button" className="bnr-confirm-no" onClick={()=>finish(false)}>Tidak</button><button type="button" className={'bnr-confirm-yes'+(request.positive?' is-positive':'')} onClick={()=>finish(true)}>Ya</button></div>
 </dialog>}</Context.Provider>
}
export function ConfirmButton({question='Batalkan perubahan?',confirmTitle='Batalkan tindakan?',positive,onClick,children,type='button',...props}){
 const confirm=useConfirm()
 return <button {...props} type={type} onClick={async()=>{if(await confirm(question,{title:confirmTitle,positive}))await onClick?.()}}>{children}</button>
}
