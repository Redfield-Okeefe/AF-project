import {useEffect,useRef,useState} from 'react'
import {heroPhotos} from '../utils/public-content.js'
import './HeroWall.css'

export default function HeroWall({items=[]}){
  const ref=useRef(null)
  const [active,setActive]=useState(false)
  const [motion,setMotion]=useState(true)
  const photos=heroPhotos(items,12)
  useEffect(()=>{
    const el=ref.current
    if(!el||!('IntersectionObserver' in window))return
    let intersecting=false
    const update=()=>setActive(intersecting&&!document.hidden)
    const io=new IntersectionObserver(([entry])=>{intersecting=entry.isIntersecting;update()})
    io.observe(el)
    document.addEventListener('visibilitychange',update)
    return ()=>{io.disconnect();document.removeEventListener('visibilitychange',update)}
  },[])
  return <>
    <div ref={ref} className="hero-bg bnr-photo-wall" aria-hidden="true" data-running={active&&motion?'true':'false'}>
      <div className="bnr-photo-plane">
        {photos.map((photo,i)=><div className="bnr-photo-tile" key={photo.id+photo.img} style={{'--tile-order':i}}>
          <img src={photo.img} alt="" decoding="async" loading={i<6?'eager':'lazy'} onError={e=>{e.currentTarget.style.visibility='hidden'}}/>
        </div>)}
      </div>
    </div>
    {photos.length>0&&<button type="button" className="bnr-wall-motion" aria-pressed={!motion} onClick={()=>setMotion(x=>!x)}>{motion?'Jeda animasi':'Putar animasi'}</button>}
  </>
}
