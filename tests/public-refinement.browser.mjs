import assert from 'node:assert/strict'
const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9fcAAAAASUVORK5CYII=','base64')
export async function runPublicRefinementChecks(browser,origin,api='https://api.example.test'){
 for(const width of [320,390,768,1440]){
  for(const theme of ['light','dark']){
   const ctx=await browser.newContext({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'})
   try{
    let requests=0,photos=Array.from({length:15},(_,i)=>({id:String(i),title:'Foto fixture '+i,img:api+'/fixture/'+i+'.png',width:800,height:600}))
    const errors=[]
    await ctx.addInitScript(theme=>localStorage.setItem('bnr_academy_theme',theme),theme)
    await ctx.route('https://images.pexels.com/**',route=>route.fulfill({body:pixel,contentType:'image/png'}))
    await ctx.route(api+'/**',async route=>{
     assert.equal(route.request().method(),'GET','No production writes in public tests')
     const path=new URL(route.request().url()).pathname
     const headers={'access-control-allow-origin':'*'}
     if(path.startsWith('/fixture/'))return route.fulfill({body:pixel,contentType:'image/png',headers})
     if(path==='/media/gallery'){requests++;return route.fulfill({headers,json:{items:photos}})}
     if(path==='/api/v1/public/news'||path.startsWith('/api/v1/public/news/')){
      const articles=[{id:'1',slug:'internal-notice',category:'Pengumuman',title:'Pengumuman fixture',date:'2026-12-29',summary:'Internal',content:'Internal'},{id:'2',slug:'match',category:'Prestasi',title:'Prestasi fixture',date:'2026-12-29',summary:'Prestasi',content:'Kegiatan'}]
      return route.fulfill({headers,json:path.endsWith('/news')?{items:articles}:{item:articles.find(x=>path.endsWith('/'+x.slug))}})
     }
     if(path==='/api/v1/programs')return route.fulfill({headers,json:{items:[{id:'program-fixture',name:'Junior',min_age_years:6,max_age_years:9,weekly_sessions:2}]}})
     return route.fulfill({headers,json:{items:[],item:null}})
    })
    const page=await ctx.newPage()
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(origin+'/')
    await page.getByRole('heading',{name:'Wujudkan Bakat Futsal Anak Anda'}).waitFor()
    await page.waitForFunction(()=>new Set([...document.querySelectorAll('.bnr-photo-tile img')].map(img=>img.src)).size===12)
    await page.getByRole('heading',{name:'Junior',exact:true}).waitFor({state:'attached'})
    assert.equal(await page.getByRole('heading',{name:'Mengapa Memilih Kami?'}).count(),1)
    assert.equal(await page.locator('.bnr-public-journey .journey-card').count(),3)
    assert.equal(await page.getByRole('button',{name:/Jeda animasi|Putar animasi/}).count(),0)
    assert.equal(await page.locator('.hero-visual .float').count(),2)
    if(width<=960){const toggle=await page.locator('.nav-theme-toggle').boundingBox();assert.ok(toggle.width>=43.5&&Math.abs(toggle.width-toggle.height)<1)}
    assert.equal(await page.locator('.hero-visual .ball-logo').count(),1)
    assert.equal(await page.locator('.bnr-photo-track').first().evaluate(e=>getComputedStyle(e).animationName),'none')
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
    await page.locator('.hero .cta a[href="/gallery"]').click()
    await page.getByRole('heading',{name:'Gallery',exact:true}).waitFor()
    await page.getByText('1–12 dari 15 foto',{exact:true}).waitFor()
    assert.equal(requests,1,'shared cache should not fetch again on route change')
    await page.getByRole('button',{name:'Berikutnya',exact:true}).click()
    await page.getByText('13–15 dari 15 foto',{exact:true}).waitFor()
    photos=photos.slice(0,2)
    await page.evaluate(()=>window.dispatchEvent(new Event('bnr-media-updated')))
    await page.getByText('1–2 dari 2 foto',{exact:true}).waitFor()
    await page.goto(origin+'/pendaftaran')
    await page.getByRole('heading',{name:'Pendaftaran Pemain',exact:true}).waitFor()
    await page.getByRole('option',{name:/Junior/}).waitFor({state:'attached'})
    assert.equal(await page.getByRole('button',{name:'Kirim Pendaftaran'}).isDisabled(),true)
    await page.goto(origin+'/contact')
    await page.getByRole('heading',{name:'Kontak',exact:true}).waitFor()
    assert.equal(await page.locator('a[href*="username_anda"],a[href*="6281234567890"]').count(),0)
    assert.equal(await page.locator('.ct .card').count(),2)
    assert.equal(await page.locator('.ct a').count(),0)
    await page.getByRole('heading',{name:'WhatsApp',exact:true}).waitFor()
    await page.getByRole('heading',{name:'Instagram',exact:true}).waitFor()
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
    await page.goto(origin+'/berita')
    await page.getByRole('heading',{name:'Berita & Artikel',exact:true}).waitFor()
    await page.getByRole('heading',{name:'Prestasi fixture'}).waitFor()
    assert.equal(await page.getByRole('button',{name:'Pengumuman',exact:true}).count(),1)
    await page.getByRole('button',{name:'Pengumuman',exact:true}).click()
    await page.getByRole('heading',{name:'Pengumuman fixture'}).waitFor()
    assert.equal(await page.getByRole('heading',{name:'Prestasi fixture'}).count(),0)
    await page.getByRole('link',{name:/Pengumuman fixture/}).click()
    await page.getByRole('heading',{name:'Pengumuman fixture',exact:true}).waitFor()
    assert.match(await page.title(),/B\.N\.R Futsal Academy/)
    assert.deepEqual(errors,[])
    console.log('PASS public refinement',width,theme)
   }finally{await ctx.close()}
  }
 }
}
