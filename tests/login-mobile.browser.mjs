import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import {runLogoutChecks} from './logout-confirmation.browser.mjs'
import {runMobileShellChecks} from './mobile-shell.browser.mjs'
import {runPlayerPortalChecks} from './player-portal.browser.mjs'
import {runCoachPortalChecks,runOwnerAnnouncementChecks} from './coach-portal.browser.mjs'
import {runPeoplePaginationChecks} from './people-pagination.browser.mjs'
import {runFormValidationChecks} from './fm05d-forms.browser.mjs'
import {runPublicMotionChecks} from './public-motion.browser.mjs'
import {runPublicRefinementChecks} from './public-refinement.browser.mjs'
import {runPublicDesktopScaleChecks} from './public-desktop-scale.browser.mjs'
import {runGalleryPaginationChecks} from './gallery-pagination.browser.mjs'

const origin='http://127.0.0.1:4175'
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4175','--strictPort'],{stdio:'inherit'})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let browser
try {
 let ready=false
 for(let i=0;i<60;i++){try{if((await fetch(origin+'/login')).ok){ready=true;break}}catch{}await sleep(250)}
 assert.ok(ready,'Vite preview did not start')
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{})})
 await mkdir('artifacts/login-mobile',{recursive:true})
 await runPublicMotionChecks(browser,origin)
 await runPublicRefinementChecks(browser,origin)
 await runPublicDesktopScaleChecks(browser,origin)
 await runGalleryPaginationChecks(browser,origin)
 await runFormValidationChecks(browser,origin)
 await runLogoutChecks(browser,origin)
 await runMobileShellChecks(browser,origin)
 await runPlayerPortalChecks(browser,origin)
 await runCoachPortalChecks(browser,origin)
 await runOwnerAnnouncementChecks(browser,origin)
 await runPeoplePaginationChecks(browser,origin)
 for(const width of [320,360,390,430,768,1440]){
  for(const theme of ['light','dark']){
   const context=await browser.newContext({viewport:{width,height:width<=430?740:900},deviceScaleFactor:1,isMobile:width<=430,hasTouch:width<=430,reducedMotion:'reduce'})
   try {
    await context.addInitScript(value=>localStorage.setItem('bnr_academy_theme',value),theme)
    await context.route('https://api.example.test/**',route=>route.abort())
    const page=await context.newPage()
    for(const [role,heading] of [['','Selamat datang kembali'],['pemain','Masuk sebagai Pemain'],['owner','Masuk sebagai Owner'],['pelatih','Masuk sebagai Pelatih']]){
     await page.goto(origin+'/login'+(role?'/'+role:''))
     await page.getByRole('heading',{name:heading,exact:true}).waitFor()
     await page.locator('html[data-theme="'+theme+'"]').waitFor()
     await page.evaluate(()=>document.fonts.ready)
     const nav=await page.locator('.bnr-login-navigation').boundingBox()
     const content=await page.locator(role?'.bnr-auth-shell':'.portal-in').boundingBox()
     assert.ok(nav&&content,'Missing layout bounds')
     const name=width+'/'+theme+'/'+(role||'chooser')
     assert.ok(nav.y+nav.height<=content.y+1,name+' navigation overlaps content')
     const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1)
     assert.equal(overflow,false,name+' horizontal overflow')
     if(width<=430){
      const back=await page.locator('.bnr-login-back').boundingBox()
      const toggle=await page.locator('.bnr-login-theme button').boundingBox()
      assert.ok(back.height>=44&&toggle.height>=44&&toggle.width>=44,name+' small navigation targets')
      assert.ok(Math.abs(toggle.width-toggle.height)<1,name+' theme toggle dimensions')
      assert.equal(await page.locator('.bnr-login-theme button').evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'50%',name+' round theme button')
      assert.ok(back.x+back.width<=toggle.x+1,name+' navigation controls overlap')
      assert.equal(await page.locator('.bnr-login-navigation').evaluate(el=>getComputedStyle(el).position),'static')
      if(role){
       assert.equal(await page.locator('.bnr-auth-aside').isVisible(),false)
       for(const selector of ['.auth-input-wrap','.auth-login-submit','.auth-password-toggle']){
        for(const el of await page.locator(selector).all()){const b=await el.boundingBox();assert.ok(b&&b.height>=44,name+' small '+selector)}
       }
       assert.ok(await page.locator('#auth-email').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))>=16)
      }else{
       assert.equal(await page.locator('.portal-card').count(),3)
       for(const el of await page.locator('.portal-card .portal-arr').all())assert.ok(await el.isVisible())
      }
     }else if(width===1440&&role)assert.ok(await page.locator('.bnr-auth-aside').isVisible(),name+' missing desktop split panel')
     if(width===390||width===1440)await page.screenshot({path:'artifacts/login-mobile/'+width+'-'+theme+'-'+(role||'chooser')+'.png',fullPage:true})
     if(role){const pass=page.locator('#auth-password');await pass.fill('fixture-only');await page.getByRole('button',{name:'Tampilkan password'}).click();assert.equal(await pass.getAttribute('type'),'text');await page.getByRole('button',{name:'Sembunyikan password'}).click();assert.equal(await pass.getAttribute('type'),'password');await pass.clear()}
     const themeButton=page.locator('.bnr-login-theme button')
     await themeButton.click()
     await page.locator('html[data-theme="'+(theme==='light'?'dark':'light')+'"]').waitFor()
     await themeButton.click()
     await page.locator('html[data-theme="'+theme+'"]').waitFor()
     console.log('PASS',name)
    }
   }finally{await context.close()}
  }
 }
}finally{await browser?.close();server.kill()}
