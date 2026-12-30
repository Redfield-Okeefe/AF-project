import assert from 'node:assert/strict'

// Emulate the CSS viewport a desktop browser exposes when display scaling
// or page zoom changes. DPR models the physical-to-CSS pixel ratio; it is
// not a mechanism to override a visitor's browser zoom.
const scenarios=[
 ['1366 at 125% scaling',1093,614,1.25],
 ['1920 at 150% scaling',1280,720,1.5],
 ['1366 at 100%',1366,768,1],
 ['1920 at 125% scaling',1536,864,1.25],
 ['1920 at 100%',1920,1080,1],
 ['1920 zoom 75% equivalent',2560,1440,.75],
 ['1920 zoom 50% equivalent',3840,2160,.5],
 ['desktop breakpoint',961,640,1],
]
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9fcAAAAASUVORK5CYII=','base64')
export async function runPublicDesktopScaleChecks(browser,origin,api='https://api.example.test'){
 for(const theme of ['light','dark']){
  const widths=[]
  for(const [label,width,height,deviceScaleFactor] of scenarios){
   const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor,reducedMotion:'reduce'})
   try{
    await ctx.addInitScript(theme=>localStorage.setItem('bnr_academy_theme',theme),theme)
    const headers={'access-control-allow-origin':'*'}
    const programs=['Advanced','Intermediate','Junior'].map((name,i)=>({id:'p'+i,name,description:'Program latihan '+name,min_age_years:6+i,max_age_years:9+i,weekly_sessions:2}))
    const photos=Array.from({length:12},(_,i)=>({id:String(i),title:'Foto '+i,img:api+'/fixture/'+i+'.png',width:800,height:600}))
    await ctx.route('https://images.pexels.com/**',r=>r.fulfill({body:png,contentType:'image/png'}))
    await ctx.route(api+'/**',r=>{
     assert.equal(r.request().method(),'GET')
     const path=new URL(r.request().url()).pathname
     if(path.startsWith('/fixture/'))return r.fulfill({body:png,contentType:'image/png',headers})
     return r.fulfill({headers,json:{items:path.includes('/programs')?programs:path==='/media/gallery'?photos:path==='/api/v1/public/news'?[{id:'1',slug:'fixture',title:'Berita fixture',category:'Berita',summary:'Kegiatan'}]:[],item:null}})
    })
    const page=await ctx.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(origin+'/')
    await page.getByRole('heading',{name:'Junior',exact:true}).waitFor({state:'attached'})
    await page.waitForFunction(()=>document.querySelectorAll('.bnr-preview-photo').length===4)
    const data=await page.evaluate(()=>{
     const bounds=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,right:r.right,width:r.width}}
     return {actual:innerWidth,scroll:document.documentElement.scrollWidth,brand:bounds('.nav .logo'),menu:bounds('.nav .menu'),actions:bounds('.nav-right'),hero:bounds('.hero-in'),copy:bounds('.hero-text'),visual:bounds('.hero-visual'),program:bounds('.bnr-public-programs .grid'),features:bounds('.bnr-public-section .grid'),footer:bounds('.footer-content'),faq:bounds('.bnr-home-faq')}
    })
    assert.equal(data.actual,width)
    assert.ok(data.scroll<=width+1,label+' horizontal overflow')
    assert.ok(data.brand.right<=data.menu.x+1&&data.menu.right<=data.actions.x+1,label+' navbar overlap')
    assert.ok(data.copy.right<=data.visual.x+1,label+' overlapping hero columns')
    assert.ok(data.hero.width>=Math.min(width*.8,1920)-2,label+' hero not fluid')
    assert.ok(data.program.width>=Math.min(width*.73,1800)-2,label+' content shrinks')
    for(const x of [data.features,data.program,data.footer,data.faq]){
     assert.ok(Math.abs(x.x+x.right-width)<=2,label+' section alignment')
     assert.ok(x.x>=0&&x.right<=width+1,label+' offscreen content')
    }
    assert.ok(Math.abs(data.program.width-data.footer.width)<=2,label+' footer width mismatch')
    assert.equal(await page.locator('.bnr-public-programs .card').count(),3)
    assert.equal(await page.locator('.bnr-program-link').count(),0)
    assert.equal(await page.locator('.bnr-faq-list details').count(),5)
    assert.doesNotMatch(await page.locator('meta[name=viewport]').getAttribute('content'),/maximum-scale/)
    widths.push([width,data.program.width])
    for(const [path,heading] of [['/pendaftaran','Pendaftaran Pemain'],['/gallery','Gallery'],['/berita','Berita & Artikel'],['/contact','Kontak']]){
     await page.goto(origin+path)
     await page.getByRole('heading',{name:heading,exact:true}).waitFor({state:'attached'})
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+path+' overflow')
    }
    assert.deepEqual(errors,[])
    console.log('PASS desktop scale',label,theme,'content='+Math.round(data.program.width))
   }finally{await ctx.close()}
  }
  widths.sort((a,b)=>a[0]-b[0])
  for(let i=1;i<widths.length;i++)assert.ok(widths[i][1]>=widths[i-1][1]-1,'content shrinks as viewport grows')
 }
}
