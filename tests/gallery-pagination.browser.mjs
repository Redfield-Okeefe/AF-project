import assert from 'node:assert/strict'

const api='https://api.example.test'
const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9fcAAAAASUVORK5CYII=','base64')
const fixture=Array.from({length:80},(_,i)=>({
 id:'gallery-fixture-'+(i+1),title:'Foto uji '+(i+1),alt:'Foto uji '+(i+1),
 img:api+'/gallery-fixture/'+(i+1)+'.png',width:1000,height:i%2?900:720
}))

export async function runGalleryPaginationChecks(browser,origin){
 for(const [width,theme] of [[320,'dark'],[390,'light'],[1440,'light'],[1440,'dark']]){
  const context=await browser.newContext({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'})
  try{
   let photos=fixture,requests=0
   const requestedPhotos=new Set(),errors=[]
   await context.addInitScript(value=>localStorage.setItem('bnr_academy_theme',value),theme)
   await context.route('https://images.pexels.com/**',route=>route.fulfill({status:200,contentType:'image/png',body:pixel}))
   await context.route(api+'/**',async route=>{
    const pathname=new URL(route.request().url()).pathname
    const headers={'access-control-allow-origin':'*'}
    if(pathname==='/media/gallery'){
     requests++
     return route.fulfill({status:200,headers,json:{items:photos}})
    }
    if(pathname.startsWith('/gallery-fixture/')){
     requestedPhotos.add(Number(pathname.split('/').at(-1).split('.')[0]))
     return route.fulfill({status:200,headers,contentType:'image/png',body:pixel})
    }
    return route.fulfill({status:200,headers,json:{items:[]}})
   })
   const page=await context.newPage()
   page.on('pageerror',err=>errors.push(err.message))
   await page.goto(origin+'/gallery')
   const results=page.getByRole('region',{name:'Daftar foto galeri'})
   const nav=page.getByRole('navigation',{name:'Navigasi halaman galeri'})
   const cards=results.locator('.masonry__item')
   const size=page.getByRole('combobox',{name:'Jumlah foto per halaman'})
   const range=nav.getByRole('status')
   const prev=nav.getByRole('button',{name:'Sebelumnya',exact:true})
   const next=nav.getByRole('button',{name:'Berikutnya',exact:true})
   const assertView=async(first,last,count,expectedPage,total=80)=>{
    await range.getByText(first+'–'+last+' dari '+total+' foto',{exact:true}).waitFor()
    await results.getByRole('button',{name:'Foto uji '+first,exact:true}).waitFor()
    await page.waitForFunction(count=>document.querySelectorAll('.bnr-gallery-masonry .masonry__item').length===count,count)
    assert.equal(await cards.count(),count)
    assert.equal(await nav.getByRole('button',{name:'Halaman '+expectedPage,exact:true}).getAttribute('aria-current'),'page')
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1),false)
   }
   await assertView(1,12,12,1)
   assert.equal(await size.count(),0,'gallery must not show a page size selector')
   if(width<=900){
    const toggle=page.locator('.nav-theme-toggle')
    assert.equal(await toggle.evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'50%')
    const b=await toggle.boundingBox(); assert.ok(Math.abs(b.width-b.height)<1)
   }
   assert.equal(await prev.isDisabled(),true)
   assert.equal(await next.isDisabled(),false)
   // The browser must not start fetching images from other pages.
   assert.ok([...requestedPhotos].every(n=>n>=1&&n<=12))
   const initialRequests=requests

   await page.getByRole('button',{name:'Warna Asli',exact:true}).click()
   await next.click()
   await assertView(13,24,12,2)
   assert.equal(await results.evaluate(el=>el===document.activeElement),true)
   assert.equal(await results.locator('.bnr-gallery-masonry').getAttribute('data-color-mode'),'color')
   assert.ok([...requestedPhotos].every(n=>n>=1&&n<=24))
   await results.getByRole('button',{name:'Foto uji 13',exact:true}).click()
   const dialog=page.getByRole('dialog',{name:'Foto uji 13',exact:true})
   await dialog.waitFor()
   await dialog.getByRole('button',{name:'Foto berikutnya',exact:true}).click()
   await page.getByRole('dialog',{name:'Foto uji 14',exact:true}).waitFor()
   await page.keyboard.press('Escape')
   await page.getByRole('dialog',{name:'Foto uji 14',exact:true}).waitFor({state:'hidden'})
   assert.equal(await page.evaluate(()=>document.documentElement.style.overflow),'')
   await prev.click()
   await assertView(1,12,12,1)

   await nav.getByRole('button',{name:'Halaman 3',exact:true}).click()
   await next.click()
   await assertView(37,48,12,4)
   assert.ok((await nav.boundingBox()).width<=width)
   await nav.getByRole('button',{name:'Halaman 7',exact:true}).click()
   await assertView(73,80,8,7)
   assert.equal(await next.isDisabled(),true)
   assert.equal(requests,initialRequests,'pagination must not refetch the bounded gallery API')

   // A removal in another tab can shorten the collection; keep a valid page.
   photos=fixture.slice(0,10)
   await page.evaluate(()=>window.dispatchEvent(new Event('bnr-media-updated')))
   await assertView(1,10,10,1,10)
   assert.equal(await prev.isDisabled(),true)
   assert.equal(await next.isDisabled(),true)
   // No uploaded images: preserve the existing labelled fallback.
   photos=[]
   await page.evaluate(()=>window.dispatchEvent(new Event('bnr-media-updated')))
   await range.getByText('1–12 dari 18 foto',{exact:true}).waitFor()
   await page.getByText(/Foto olahraga sementara berasal dari Pexels/).waitFor()
   await next.click()
   await range.getByText('13–18 dari 18 foto',{exact:true}).waitFor()
   assert.equal(await next.isDisabled(),true)
   await page.waitForFunction(()=>document.querySelectorAll('.bnr-gallery-masonry .masonry__item').length===6)
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1),false)
   assert.deepEqual(errors,[])
   console.log('PASS gallery pagination',width,theme)
  }finally{await context.close()}
 }
}
