import assert from 'node:assert/strict'
const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9fcAAAAASUVORK5CYII=','base64')
export async function runPublicMotionChecks(browser,origin,api='https://api.example.test'){
 for(const width of [320,390,430,1440]){
  const context=await browser.newContext({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500,reducedMotion:'no-preference'})
  try{
   await context.route(api+'/**',r=>{
    const path=new URL(r.request().url()).pathname
    const headers={'access-control-allow-origin':'*'}
    if(path.endsWith('.png'))return r.fulfill({headers,body:pixel,contentType:'image/png'})
    if(path==='/media/gallery')return r.fulfill({headers,json:{items:Array.from({length:12},(_,i)=>({id:i,img:api+'/fixture/'+i+'.png',title:'Photo '+i}))}})
    return r.fulfill({headers,json:{items:[],item:null}})
   })
   const page=await context.newPage()
   await page.goto(origin+'/')
   const track=page.locator('.bnr-photo-track').first()
   const logo=page.locator('.hero-visual .ball-logo')
   await page.locator('.hero[data-hero-running="true"]').waitFor()
   await track.waitFor()
   const transform=loc=>loc.evaluate(e=>getComputedStyle(e).transform)
   const before=await transform(track),logoBefore=await transform(logo)
   await page.waitForTimeout(650)
   assert.notEqual(await transform(track),before,'wall must visibly move')
   assert.notEqual(await transform(logo),logoBefore,'logo must visibly move')
   assert.equal(await track.evaluate(e=>getComputedStyle(e).animationTimingFunction),'linear')
   assert.equal(await page.locator('.bnr-photo-track').nth(1).evaluate(e=>getComputedStyle(e).animationDirection),'reverse')
   assert.equal(await page.getByRole('heading',{name:'Berita Terbaru'}).count(),0)
   assert.equal(await page.getByRole('button',{name:/Jeda animasi|Putar animasi/}).count(),0)
   const heading=await page.locator('.hero h1').boundingBox()
   const emblem=await logo.boundingBox()
   assert.ok(heading&&emblem)
   if(width<500){assert.ok(emblem.y>heading.y+heading.height,'mobile logo should be below heading');assert.ok(emblem.x>=0&&emblem.x+emblem.width<=width+1)}
   await page.locator('.bnr-public-journey').scrollIntoViewIfNeeded()
   await page.locator('.hero[data-hero-running="false"]').waitFor()
   assert.equal(await track.evaluate(e=>getComputedStyle(e).animationPlayState),'paused')
   assert.equal(await logo.evaluate(e=>getComputedStyle(e).animationPlayState),'paused')
   const paused=await transform(track)
   await page.waitForTimeout(250)
   assert.equal(await transform(track),paused)
   await page.locator('.hero h1').scrollIntoViewIfNeeded()
   await page.locator('.hero[data-hero-running="true"]').waitFor()
   assert.equal(await track.evaluate(e=>getComputedStyle(e).animationPlayState),'running')
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
   console.log('PASS motion without visible pause button',width)
  }finally{await context.close()}
 }
}
