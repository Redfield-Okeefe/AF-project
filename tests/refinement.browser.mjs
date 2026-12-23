import assert from 'node:assert/strict'
import axe from 'axe-core'
import {writeFile} from 'node:fs/promises'
const api='https://api.example.test'
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,OPTIONS','access-control-allow-headers':'authorization,content-type'}
const programs=[{id:'test-program-1',name:'Kelas aktif uji',description:'Program dari API',min_age_years:8,max_age_years:12,weekly_sessions:3}]
async function checkAxe(page,name){
 await page.addScriptTag({content:axe.source})
 const results=await page.evaluate(async()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}))
 const violations=results.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))
 await writeFile('artifacts/login-mobile/axe-'+name+'.json',JSON.stringify(violations,null,2))
 const structural=violations.filter(v=>['critical','serious'].includes(v.impact))
 assert.deepEqual(structural,[],name+' serious or critical accessibility issues')
}
export async function runRefinementChecks(browser,origin){
 for(const [width,theme] of [[320,'light'],[390,'dark'],[1440,'light'],[1440,'dark']]){
  const context=await browser.newContext({viewport:{width,height:820},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'})
  try{
   await context.addInitScript(theme=>localStorage.setItem('bnr_academy_theme',theme),theme)
   let fail=false
   await context.route(api+'/**',route=>{
    const p=new URL(route.request().url()).pathname
    if(p==='/api/v1/programs')return route.fulfill({status:fail?503:200,headers,json:fail?{ok:false,message:'Tidak tersedia'}:{ok:true,items:programs}})
    return route.fulfill({status:200,headers,json:p==='/media/home'?{item:null}:{ok:true,items:[]}})
   })
   const page=await context.newPage(),errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(origin+'/')
   await page.getByRole('heading',{name:'Kelas aktif uji'}).waitFor()
   assert.equal(await page.locator('.hero-bg,.float,.drift-wall').count(),0)
   assert.equal(await page.locator('img[src$="logo.png"]').count(),0)
   assert.ok(await page.locator('img[src$="logo.webp"]').count())
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1),false)
   assert.match(await page.title(),/Beranda — B.N.R/)
   await checkAxe(page,'home-'+width+'-'+theme)
   await page.screenshot({path:'artifacts/login-mobile/refine-home-'+width+'-'+theme+'.png'})
   if(width===390){
    const link=page.getByRole('link',{name:'Daftar sekarang',exact:true})
    assert.ok((await link.boundingBox()).y<650)
    await link.click()
    await page.locator('select option',{hasText:'Kelas aktif uji'}).waitFor({state:'attached'})
    assert.match(await page.title(),/Pendaftaran — B.N.R/)
    await page.goto(origin+'/contact')
    await page.getByRole('heading',{name:'Kontak',exact:true}).waitFor()
    assert.equal(await page.locator('a[href*="username_anda"],a[href*="6281234567890"]').count(),0)
    fail=true
    await page.goto(origin+'/')
    await page.getByRole('button',{name:'Muat ulang'}).waitFor()
    fail=false
    await page.getByRole('button',{name:'Muat ulang'}).click()
    await page.getByRole('heading',{name:'Kelas aktif uji'}).waitFor()
   }
   assert.deepEqual(errors,[])
   console.log('PASS refinement public',width,theme)
  }finally{await context.close()}
 }
 for(const [width,theme] of [[390,'light'],[1440,'dark']]){
  const context=await browser.newContext({viewport:{width,height:820},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'})
  try{
   const user={id:'owner-refine',role:'owner',nama:'Owner Uji',email:'owner@example.test',status:'aktif'}
   await context.addInitScript(({user,theme})=>{localStorage.setItem('bnr_academy_theme',theme);localStorage.setItem('af_session_v2:'+encodeURIComponent('https://api.example.test'),JSON.stringify({token:'fixture.test.token',role:'owner',user}))},{user,theme})
   const dashboard={period:'2026-12',classes:[],accounts:{active_players:2,active_coaches:1,pending_registrations:3,pending_coaches:1},sessions:{total:0,completed:0,canceled:0,scheduled:0},attendance:{hadir:0,izin:0,sakit:0,alpa:0,recorded:0,unrecorded:0,percentage:null},weeks:[],upcoming_count:0,upcoming:[],assessments:{count:0},announcements:{active:0,latest:[]}}
   await context.route(api+'/**',route=>{
    const req=route.request(),p=new URL(req.url()).pathname
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
    assert.equal(req.method(),'GET')
    return route.fulfill({status:200,headers,json:{ok:true,...({'/api/v1/auth/me':{user},'/api/v1/me/profile':{profile:user},'/api/v1/me/dashboard':{dashboard}}[p]||{items:[],total:0})}})
   })
   const page=await context.newPage(),errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(origin+'/owner/dashboard')
   const attention=page.getByRole('region',{name:'Perlu ditinjau'})
   await attention.waitFor()
   assert.ok((await attention.boundingBox()).y<(await page.locator('.op-toolbar').boundingBox()).y)
   assert.equal(await page.getByRole('button',{name:'Ekspor CSV'}).evaluate(el=>el.classList.contains('primary')),false)
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1),false)
   await checkAxe(page,'owner-'+width+'-'+theme)
   await page.screenshot({path:'artifacts/login-mobile/refine-owner-'+width+'-'+theme+'.png'})
   await attention.getByRole('link',{name:/3 pendaftaran menunggu/}).click()
   await page.getByRole('button',{name:'Pendaftaran & undangan'}).waitFor()
   assert.equal(await page.getByRole('button',{name:'Pendaftaran & undangan'}).getAttribute('aria-pressed'),'true')
   assert.deepEqual(errors,[])
   console.log('PASS refinement owner',width,theme)
  }finally{await context.close()}
 }
}
