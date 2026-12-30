import assert from 'node:assert/strict'
const rgb=(h)=>'rgb('+h.match(/../g).map(x=>parseInt(x,16)).join(', ')+')'
const computed=(page,selector,prop)=>page.locator(selector).first().evaluate((e,p)=>getComputedStyle(e)[p],prop)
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
    const palette=theme==='light'?{action:'ff873b',accent:'a54110',control:'7a879b',text:'253044',muted:'536176'}:{action:'ff9b60',accent:'ff985c',control:'71839a',text:'f2f6fd',muted:'b0bfd3'}
    assert.equal(await computed(page,'.site-footer','backgroundColor'),rgb(theme==='light'?'19283b':'101b2a'))
    assert.equal(await computed(page,'.site-footer','borderTopColor'),rgb('ff873b'))
    assert.equal(await computed(page,'.footer-brand .nama-bnr','color'),rgb('f2f6fd'))
    assert.equal(await computed(page,'.footer-brand .logo b','color'),rgb('ff9b60'))
    assert.equal(await computed(page,'.footer-links a','color'),rgb('c6d1e0'))
    assert.equal(await computed(page,'.footer-bottom','color'),rgb('c6d1e0'))
    for(const path of ['/','/berita','/gallery','/pendaftaran','/contact','/login']){
     assert.equal(await page.locator('.footer-links a[href="'+path+'"]').count(),1)
    }
    if(width>=768){
     await page.locator('.footer-links a').first().hover()
     // Hover colors transition; wait for the intended style, not an intermediate frame.
     await page.waitForFunction(expected=>getComputedStyle(document.querySelector('.footer-links a')).color===expected,rgb('ff9b60'))
     assert.equal(await computed(page,'.footer-links a','color'),rgb('ff9b60'))
     await page.mouse.move(0,0)
    }
    assert.equal(await computed(page,'.hero .cta .btn:not(.o)','backgroundColor'),rgb(palette.action))
    assert.equal(await computed(page,'.section-eyebrow','color'),rgb(palette.accent))
    assert.equal(await computed(page,'.hero .cta .btn:not(.o)','color'),rgb('18212c'))
    assert.equal(await page.getByRole('heading',{name:'Mengapa Memilih Kami?'}).count(),1)
    assert.equal(await page.locator('.bnr-public-journey .journey-card').count(),3)
    assert.equal(await page.getByRole('button',{name:/Jeda animasi|Putar animasi/}).count(),0)
    assert.equal(await page.locator('.hero-visual .float').count(),2)
    if(width<=960){const toggle=await page.locator('.nav-theme-toggle').boundingBox();assert.ok(toggle.width>=43.5&&Math.abs(toggle.width-toggle.height)<1)}
    assert.equal(await page.locator('.hero-visual .ball-logo').count(),1)
    assert.equal(await page.locator('.bnr-preview-photo').count(),4)
    assert.equal(await page.locator('.bnr-home-gallery .bnr-preview-note').count(),0)
    assert.equal(await page.locator('.bnr-home-coaches').count(),0)
    const faq=page.locator('.bnr-faq-list details')
    assert.equal(await faq.count(),5)
    await faq.nth(0).locator('summary').click()
    assert.equal(await faq.nth(0).getAttribute('open'),'')
    await faq.nth(1).locator('summary').click()
    assert.equal(await faq.nth(0).getAttribute('open'),null)
    assert.equal(await faq.nth(1).getAttribute('open'),'')
    await faq.nth(1).locator('summary').click()
    assert.equal(await page.locator('.bnr-program-link').count(),0)
    if(width<=960){
     const viewport=await page.locator('meta[name="viewport"]').getAttribute('content')
     assert.match(viewport,/maximum-scale=1(?:,|$)/)
     assert.match(viewport,/minimum-scale=1(?:,|$)/)
     await page.evaluate(()=>window.scrollTo(0,380))
     const scrollBefore=await page.evaluate(()=>scrollY)
     const header=page.locator('.bnr-public-nav')
     const menu=page.locator('#menu-publik')
     const burger=header.locator('.burger')
     const before=await header.boundingBox()
     assert.ok(Math.abs(before.y)<1,'sticky navbar before opening')
     await burger.click()
     assert.equal(await burger.getAttribute('aria-expanded'),'true')
     await page.waitForFunction(()=>{const h=document.querySelector('.bnr-public-nav').getBoundingClientRect(),m=document.querySelector('#menu-publik').getBoundingClientRect();return m.top>=h.bottom-2})
     const after=await header.boundingBox()
     const panel=await menu.boundingBox()
     assert.ok(Math.abs(after.y-before.y)<1,'header must not move when menu opens')
     assert.ok(panel.y>=after.y+after.height-2,'menu must begin below sticky header')
     assert.ok(panel.y+panel.height<=850+1,'menu must fit in viewport')
     assert.equal(await page.evaluate(()=>scrollY),scrollBefore)
     assert.equal(await page.evaluate(()=>document.documentElement.style.overflowY),'hidden')
     await burger.click()
     assert.equal(await burger.getAttribute('aria-expanded'),'false')
     assert.equal(await page.evaluate(()=>scrollY),scrollBefore)
     assert.equal(await page.evaluate(()=>document.documentElement.style.overflowY),'')
     await burger.click()
     await page.keyboard.press('Escape')
     assert.equal(await burger.getAttribute('aria-expanded'),'false')
     if(width===390){
      await page.setViewportSize({width,height:350})
      await page.evaluate(()=>window.scrollTo(0,380))
      await burger.click()
      await page.waitForFunction(()=>{const h=document.querySelector('.bnr-public-nav').getBoundingClientRect(),m=document.querySelector('#menu-publik').getBoundingClientRect();return m.top>=h.bottom-2})
      const short=await menu.boundingBox()
      assert.ok(short.y+short.height<=351,'menu fits a short viewport')
      await menu.locator('.mobile-login-link').scrollIntoViewIfNeeded()
      const login=await menu.locator('.mobile-login-link').boundingBox()
      assert.ok(login.y+login.height<=351,'login remains reachable when menu scrolls')
      await burger.click()
      await page.setViewportSize({width,height:850})
     }
    }else{
     assert.doesNotMatch(await page.locator('meta[name="viewport"]').getAttribute('content'),/maximum-scale/)
    }
    assert.equal(await page.locator('.bnr-photo-track').first().evaluate(e=>getComputedStyle(e).animationName),'none')
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
    await page.locator('.hero .cta a[href="/gallery"]').click()
    await page.getByRole('heading',{name:'Gallery',exact:true}).waitFor()
    await page.getByText('1–12 dari 15 foto',{exact:true}).waitFor()
    assert.equal(await page.getByRole('button',{name:'Warna Asli',exact:true}).getAttribute('aria-pressed'),'true')
    await page.getByRole('button',{name:'Hitam Putih',exact:true}).click()
    assert.equal(await page.locator('.bnr-gallery-masonry').getAttribute('data-color-mode'),'mono')
    await page.getByRole('button',{name:'Warna Asli',exact:true}).click()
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
    assert.equal(await computed(page,'main input[placeholder="Nama lengkap pemain"]','borderTopColor'),rgb(palette.control))
    assert.equal(await computed(page,'.steps .on','backgroundColor'),rgb(palette.action))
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
    assert.equal(await computed(page,'.ntag','color'),rgb(palette.accent))
    assert.equal(await computed(page,'.more','color'),rgb(palette.accent))
    assert.equal(await page.getByRole('button',{name:'Pengumuman',exact:true}).count(),1)
    await page.getByRole('button',{name:'Pengumuman',exact:true}).click()
    await page.getByRole('heading',{name:'Pengumuman fixture'}).waitFor()
    assert.equal(await page.getByRole('heading',{name:'Prestasi fixture'}).count(),0)
    await page.getByRole('link',{name:/Pengumuman fixture/}).click()
    await page.getByRole('heading',{name:'Pengumuman fixture',exact:true}).waitFor()
    assert.match(await page.title(),/B\.N\.R Futsal Academy/)
    for(const [path,heading] of [['/login','Selamat datang kembali'],['/login/pemain','Masuk sebagai Pemain'],['/login/owner','Masuk sebagai Owner'],['/login/pelatih','Masuk sebagai Pelatih']]){
     await page.goto(origin+path)
     await page.getByRole('heading',{name:heading,exact:true}).waitFor()
     assert.doesNotMatch(await page.locator('meta[name="viewport"]').getAttribute('content'),/maximum-scale/)
     if(path!=='/login'){
      assert.equal(await computed(page,'.auth-login-submit','backgroundColor'),rgb(palette.action))
      assert.equal(await computed(page,'.auth-input-wrap','borderTopColor'),rgb(palette.control))
      assert.equal(await computed(page,'.auth-login-card .foot a','color'),rgb(palette.accent))
     }
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
    }
    assert.deepEqual(errors,[])
    console.log('PASS public refinement',width,theme)
   }finally{await ctx.close()}
  }
 }
}
