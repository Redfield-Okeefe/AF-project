import {useQuery} from '@tanstack/react-query'
import {listGalleryMedia} from '../services/media.js'
import {GALLERY} from '../data/config.js'
import {GALLERY_PHOTOS} from '../data/galleryPhotos.js'
import {programs} from '../services/registrations.js'
import {listNews} from '../services/news.js'
import {resolveGallery,publicArticles} from '../utils/public-content.js'

export const galleryKey=['public','gallery']
const examples=GALLERY_PHOTOS.map((p,i)=>{
  const path=p.image||GALLERY[i]?.image
  if(!path)return p
  const img=/^(https?:|data:|blob:)/i.test(path)?path:import.meta.env.BASE_URL+path.replace(/^\/+/, '')
  return {...p,img,title:GALLERY[i]?.title||p.title,description:'Dokumentasi akademi',alt:GALLERY[i]?.title||p.title,url:undefined,pexelsId:undefined}
})
export function usePublicGallery(){
  const q=useQuery({queryKey:galleryKey,queryFn:listGalleryMedia})
  // Illustrations are not the official gallery. Keep the fallback consistent
  // across both routes while loading, when empty, and on a network error.
  return {...q,...resolveGallery(q.data,q.isPending?[]:examples)}
}
export function usePublicPrograms(){
  return useQuery({queryKey:['public','programs'],queryFn:async()=>{const result=await programs();return Array.isArray(result.items)?result.items:[]}})
}
export function usePublicNews(){
  return useQuery({queryKey:['public','news'],queryFn:()=>listNews().then(publicArticles)})
}
