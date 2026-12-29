import {useEffect,useMemo,useRef,useState} from 'react'
import {heroColumns} from '../utils/public-content.js'
import './HeroWall.css'

export default function HeroWall({items=[],onMotionChange}){
  const ref=useRef(null)
  const [active,setActive]=useState(false)
  const [motion,setMotion]=useState(true)
  const columns=useMemo(()=>heroColumns(items),[items])
  useEffect(()=>{
    const el=ref.current
    if(!el)return
    let intersecting=true
    const update=()=>setActive(intersecting&&!document.hidden)
    const io='IntersectionObserver' in window?new IntersectionObserver(([entry])=>{intersecting=entry.isIntersecting;update()}):null
    io?.observe(el)
    update()
    document.addEventListener('visibilitychange',update)
    return ()=>{io?.disconnect();document.removeEventListener('visibilitychange',update)}
  },[])
  const running=active&&motion
  useEffect(()=>{onMotionChange?.(running)},[running,onMotionChange])
  return <>
    <div ref={ref} className="hero-bg bnr-photo-wall" aria-hidden="true" data-running={running}>
      <div className="bnr-photo-plane">
        {columns.map((photos,col)=><div className="bnr-photo-column" key={col} style={{'--column':col,'--duration':(36+col*5)+'s','--phase':(-col*8-4)+'s'}}>
          <div className="bnr-photo-track">
            {[0,1].map(copy=><div className="bnr-photo-cycle" key={copy}>
              {photos.map((photo,i)=><div className="bnr-photo-tile" key={photo.id+'-'+i}>
                <img src={photo.img} alt="" decoding="async" draggable={false} onError={e=>{e.currentTarget.style.visibility='hidden'}}/>
              </div>)}
            </div>)}
          </div>
        </div>)}
      </div>
    </div>
    {columns.length>0&&<button type="button" className="bnr-wall-motion" aria-pressed={!motion} onClick={()=>setMotion(x=>!x)}>{motion?'Jeda animasi':'Putar animasi'}</button>}
  </>
}
