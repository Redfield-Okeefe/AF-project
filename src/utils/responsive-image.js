export function thumbnailUrl(source,width){
 if(typeof source!=='string'||!Number.isInteger(width)||width<100||width>1600)return source
 try{
  const url=new URL(source)
  if(url.protocol!=='https:'||url.username||url.password)return source
  if(url.hostname==='images.pexels.com'&&url.pathname.startsWith('/photos/')){
   url.searchParams.set('w',String(width))
   return url.href
  }
  // API emits this unsigned upload URL for BNR's Cloudinary assets. Do not
  // rewrite signed or pre-transformed URLs or arbitrary third-party images.
  if(url.hostname==='res.cloudinary.com'&&!url.search&&!url.hash&&/^\/[a-z0-9_-]+\/image\/upload\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)+\.jpg$/.test(url.pathname)&&!url.pathname.includes('/s--')){
   url.pathname=url.pathname.replace('/image/upload/','/image/upload/f_auto,q_auto,c_limit,w_'+width+'/')
   return url.href
  }
 }catch{}
 return source
}
export function thumbnailSrcSet(source,widths=[360,640]){
 const candidates=widths.map(w=>[thumbnailUrl(source,w),w])
 return candidates.every(([url])=>url!==source)?candidates.map(([url,w])=>url+' '+w+'w').join(', '):undefined
}
