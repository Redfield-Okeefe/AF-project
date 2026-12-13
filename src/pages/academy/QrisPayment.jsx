import {useEffect,useRef,useState} from 'react'
import OwnerIcon from '../../components/OwnerIcon.jsx'
import {getToken} from '../../utils/auth.js'
import {rupiahExact as rp} from '../../services/finance.js'
import {createQrisApi,qrisPaid,qrisPending,qrisRetryable,safeQrUrl,expirySeconds,qrisAutoDelay} from '../../services/qris.js'
import './qris.css'

const api=createQrisApi(import.meta.env.VITE_API_URL,getToken)
const statusText={creating:'Menyiapkan transaksi',pending:'Menunggu pembayaran',settlement:'Pembayaran diterima',expire:'QRIS kedaluwarsa',cancel:'Pembayaran dibatalkan',deny:'Pembayaran ditolak',failure:'Pembayaran gagal',review:'Perlu pemeriksaan'}
function QrIcon(){return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h4v4h-7v-3M6.5 6.5h.01m11 0h.01m-11 11h.01M21 14v1"/></svg>}
function explain(e){if(e.status===503)return e.message?.includes('belum aktif')?'QRIS Sandbox belum aktif. Pembayaran manual tetap tersedia jika belum ada transaksi aktif.':'Status QRIS sementara belum dapat disinkronkan. Periksa kembali beberapa saat lagi.';if([502,504].includes(e.status)||!e.status&&e.message?.includes('Backend tidak dapat dijangkau'))return 'Koneksi pemeriksaan QRIS terputus. Pembayaran sebelumnya belum dapat dikonfirmasi; jangan membayar ulang.';if(e.status===401)return 'Sesi login telah berakhir. Masuk kembali untuk memeriksa pembayaran.';if(e.status===429)return 'Terlalu banyak pemeriksaan. Tunggu sekitar satu menit sebelum mencoba lagi.';return e.message||'Status belum dapat dikonfirmasi.'}
function Checkout({invoice,payable,refresh,disabled}){
 const [q,setQ]=useState(null),[checked,setChecked]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[imageError,setImageError]=useState(false),[copied,setCopied]=useState(false),[now,setNow]=useState(Date.now)
 const lock=useRef(false),live=useRef(false),last=useRef(null),lastFailure=useRef(null),lastCheck=useRef(0),latest=useRef({invoice,refresh})
 latest.current={invoice,refresh}
 async function request(method='GET',automatic=false){
  if(lock.current)return;lock.current=true;setBusy(true);if(!automatic)setError('');if(method==='POST'){last.current=null;setChecked(false);setCopied(false)}
  try{
   const next=await (method==='POST'?api.create(latest.current.invoice):api.status(latest.current.invoice))
   if(!live.current)return
   const old=last.current;last.current=next;lastFailure.current=null;setError('');setQ(next);setChecked(true)
   if(old?.order_id!==next?.order_id){setImageError(false);setCopied(false)}
   if(method==='POST'||(next&&(!old||old.payment_status!==next.payment_status)))latest.current.refresh?.()
  }catch(e){if(live.current){lastFailure.current=e;setChecked(false);setError(explain(e));if(method==='POST')latest.current.refresh?.()}}
  finally{lastCheck.current=Date.now();lock.current=false;if(live.current)setBusy(false)}
 }
 useEffect(()=>{
  live.current=true;request()
  function autoCheck(returned=false){
   if(!live.current||lock.current||document.visibilityState!=='visible'||latest.current.invoice.status==='lunas')return
   const delay=qrisAutoDelay(last.current,lastFailure.current)
   if(delay===null)return
   // Focus/visibility can fire together. Keep a shared minimum spacing and
   // never bypass the cooldown after transient errors or HTTP 429.
   const minimum=returned&&!lastFailure.current?5000:delay
   if(Date.now()-lastCheck.current>=minimum)request('GET',true)
  }
  const onReturn=()=>autoCheck(true)
  const timer=setInterval(()=>autoCheck(),5000)
  window.addEventListener('focus',onReturn)
  document.addEventListener('visibilitychange',onReturn)
  return()=>{live.current=false;clearInterval(timer);window.removeEventListener('focus',onReturn);document.removeEventListener('visibilitychange',onReturn)}
 },[])
 useEffect(()=>{if(!q?.expires_at||!qrisPending(q))return;setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[q?.expires_at,q?.status,q?.payment_status])
 const remaining=expirySeconds(q,now)
 const paid=qrisPaid(q)||invoice.status==='lunas',review=q?.review_required||q?.status==='review',url=remaining===0?null:safeQrUrl(q)
 const mayCreate=checked&&!error&&!paid&&!review&&payable&&qrisRetryable(q)
 async function copy(){try{await navigator.clipboard.writeText(url);setCopied(true)}catch{setCopied(false)}}
 return <div className="bnr-qris-checkout">
  <div className="bnr-qris-heading"><div className="bnr-qris-title"><QrIcon/><div><h4>QRIS</h4><span>Midtrans · pembayaran otomatis</span></div></div><span className="bnr-qris-sandbox">Sandbox</span></div>
  <div className="bnr-qris-total"><span>Total pembayaran</span><strong>{rp(invoice.total_amount)}</strong><small>{invoice.invoice_number}</small></div>
  <div className="bnr-qris-body">
   {paid?<div className="bnr-qris-state" role="status"><OwnerIcon name="check-circle" size={36}/><h4>Tagihan sudah lunas</h4><p>Pembayaran telah dicatat oleh sistem.</p>{q?.settlement_at&&<small>{new Date(q.settlement_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})} WIB</small>}</div>:
    review?<div className="bnr-qris-state" role="status"><OwnerIcon name="warning" size={30}/><h4>Perlu pemeriksaan</h4><p>Hubungi Owner. Jangan membuat pembayaran baru sebelum status dikonfirmasi.</p></div>:
    url&&checked&&!error?<div className="bnr-qris-active"><div className="bnr-qris-code"><img src={url} alt="Kode QRIS Sandbox untuk tagihan ini" referrerPolicy="no-referrer" onError={()=>setImageError(true)} hidden={imageError}/>{imageError&&<p>Gambar tidak dapat dimuat. Gunakan tautan QRIS.</p>}</div><div className="bnr-qris-instructions"><span className="pill warn">Menunggu pembayaran</span><h4>Selesaikan pembayaran</h4><ol><li>Salin URL kode QRIS.</li><li>Buka simulator Midtrans dan tempel URL.</li><li>Simulasikan pembayaran, lalu kembali ke halaman ini. Status diperiksa otomatis.</li></ol><p className="mut small">{remaining!==null?<>Berlaku selama <strong className="bnr-qris-timer">{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</strong></>:'QRIS biasanya berlaku 15 menit sejak dibuat.'} Status akhir tetap ditentukan server.</p><div className="bnr-qris-links"><a href={url} target="_blank" rel="noopener noreferrer">Buka gambar QRIS</a><button type="button" className="abtn ghost" onClick={copy}>{copied?'URL disalin':'Salin URL'}</button><a href="https://simulator.sandbox.midtrans.com/v2/qris/index" target="_blank" rel="noopener noreferrer">Buka simulator</a></div></div></div>:
    <div className="bnr-qris-state"><OwnerIcon name={q?.status==='creating'?'clock':q?.payment_status==='ditolak'?'warning':'wallet'} size={30}/><h4>{error?'Status belum terkonfirmasi':remaining===0&&qrisPending(q)?'Masa berlaku QRIS telah lewat':q?statusText[q.status]||'Status pembayaran':busy?'Memeriksa tagihan…':'Bayar dengan QRIS'}</h4><p>{error?'Periksa status terlebih dahulu. Transaksi lama tidak dihapus atau dianggap gagal secara otomatis.':remaining===0&&qrisPending(q)?'Tunggu konfirmasi kedaluwarsa dari Midtrans sebelum membuat QRIS baru.':q?.status==='creating'?'Transaksi sedang disiapkan. Periksa status, jangan membuat pembayaran baru.':q?.payment_status==='ditolak'?'Buat QRIS baru setelah server mengonfirmasi transaksi sebelumnya berakhir.':'Nominal mengikuti tagihan. Tidak perlu mengunggah bukti pembayaran.'}</p></div>}
   {error&&!paid&&<div className="bnr-qris-error" role="alert">{error}<br/>{qrisAutoDelay(last.current,lastFailure.current)!==null?'Sistem akan memeriksa kembali secara otomatis. Jangan membayar ulang.':'Periksa status sebelum membayar atau mencoba kembali.'}</div>}
   {!paid&&<div className="bnr-qris-actions">{mayCreate&&<button type="button" className="abtn" disabled={busy||disabled} onClick={()=>request('POST')}>{q?'Buat QRIS baru':'Buat kode QRIS'}</button>}<button type="button" className="abtn ghost" disabled={busy} onClick={()=>request()}>{busy?<><span className="bnr-spinner" aria-hidden="true"/> Memeriksa…</>:'Periksa status'}</button></div>}
   {q&&<small className="bnr-qris-reference">Order ID: {q.order_id}</small>}
  </div>
  <div className="bnr-qris-foot"><OwnerIcon name="shield" size={16}/><span>Simulasi Sandbox · jangan gunakan uang atau aplikasi pembayaran sungguhan.</span></div>
 </div>
}
export default function QrisPayment({invoice,payable,refresh,disabled}){
 const [open,setOpen]=useState(false)
 return <section className="bnr-qris-method"><button type="button" className="bnr-qris-toggle" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><span className="bnr-qris-method-icon"><QrIcon/></span><span className="bnr-qris-method-copy"><strong>QRIS otomatis</strong><small>{invoice.status==='lunas'?'Lihat status pembayaran':'Kode unik per tagihan · Midtrans Sandbox'}</small></span><OwnerIcon name={open?'close':'chevron'} size={18}/></button>{open&&<Checkout invoice={invoice} payable={payable} refresh={refresh} disabled={disabled}/>}</section>
}
