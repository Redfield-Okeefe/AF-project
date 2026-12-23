import assert from 'node:assert/strict'
const api='https://api.example.test',key='af_session_v2:'+encodeURIComponent(api)
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,OPTIONS','access-control-allow-headers':'authorization,content-type'}
const roles=[['owner','/owner/dashboard','owner'],['player','/dashboard/ringkasan','pemain'],['pelatih','/pelatih/beranda','pelatih']]
async function fixture(browser,role,width,theme,mode){
 const context=await browser.newContext({viewport:{width,height:740},isMobile:width<=430,hasTouch:width<=430,reducedMotion:'reduce'})
 const user={id:'shell-fixture',nama:'Nama akun dengan nama panjang',email:'shell@example.test',role,status:'aktif'}
 await context.addInitScript(({key,user,theme})=>{if(!sessionStorage.getItem('shell-fixture')){localStorage.setItem(key,JSON.stringify({token:'fixture.test.token',role:user.role,user}));sessionStorage.setItem('shell-fixture','1')}localStorage.setItem('bnr_academy_theme',theme)},{key,user,theme})
 let state=mode
 await context.route(api+'/**',async route=>{
  const req=route.request(),p=new URL(req.url()).pathname
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
  if(p.endsWith('/auth/me')||p.endsWith('/auth/coach/status')){
   if(state==='expired')return route.fulfill({status:401,headers,json:{ok:false,message:'Sesi berakhir. Silakan login ulang.'}})
   if(state==='offline')return route.fulfill({status:503,headers,json:{ok:false,message:'Unavailable'}})
   return route.fulfill({status:200,headers,json:{ok:true,user:{...user,role:role==='player'?'pemain':role}}})
  }
  if(p.endsWith('/me/profile'))return route.fulfill({status:200,headers,json:{ok:true,profile:{...user,foto:''}}})
  return route.fulfill({status:200,headers,json:{ok:true,items:[]}})
 })
 return {context,online:()=>{state='active'}}
}
export async function runMobileShellChecks(browser,origin){
 for(const [role,path,login] of roles)for(const theme of ['light','dark'])for(const width of [320,390,768]){
  const {context}=await fixture(browser,role,width,theme,'active')
  try{
   const page=await context.newPage()
   await page.goto(origin+path)
   const trigger=page.getByRole('button',{name:'Buka menu portal'})
   await trigger.waitFor()
   const bounds=await trigger.boundingBox()
   assert.ok(bounds.width>=44&&bounds.height>=44,role+' menu touch size')
   const menuStyle=await trigger.evaluate(el=>{const s=getComputedStyle(el);return {border:s.borderTopWidth,background:s.backgroundColor,shadow:s.boxShadow}})
   assert.deepEqual(menuStyle,{border:'0px',background:'rgba(0, 0, 0, 0)',shadow:'none'},role+' plain hamburger')
   const themeToggle=page.locator('.topbar :is(.theme-toggle,.owner-theme-icon-btn)').first()
   await themeToggle.waitFor(); const themeBounds=await themeToggle.boundingBox()
   assert.ok(Math.abs(themeBounds.width-themeBounds.height)<1,role+' theme button is square before rounding')
   assert.equal(await themeToggle.evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'50%',role+' theme button is circular')
   assert.equal(await page.locator('.bnr-mobile-quick').count(),0,role+' no bottom navigation')
   const heading=await page.locator('.portal-topbar-heading').boundingBox(),actions=await page.locator('.topbar > :is(.portal-header-actions,.owner-header-actions)').boundingBox()
   assert.ok(heading.x+heading.width<=actions.x+1,role+' header overlap')
   assert.ok(parseFloat(await page.locator('.portal-main-content').evaluate(el=>getComputedStyle(el).paddingBottom))<50,role+' no bottom spacer')
   await trigger.click()
   const drawer=page.getByRole('dialog',{name:/Navigasi/})
   await drawer.waitFor()
   assert.equal(await page.locator('#portal-content').evaluate(el=>el.inert),true)
   await drawer.locator('.bnr-drawer-identity').waitFor({state:'visible'})
   await page.keyboard.press('Escape')
   await drawer.waitFor({state:'hidden'})
   assert.equal(await trigger.evaluate(el=>el===document.activeElement),true)
   assert.equal(await page.locator('#portal-content').evaluate(el=>el.inert),false)
   if(width===390)await page.screenshot({path:'artifacts/login-mobile/mobile-shell-'+role+'-'+theme+'.png'})
  }finally{await context.close()}
 }
 for(const [role,path,login] of roles)for(const theme of ['light','dark'])for(const mode of ['expired','offline']){
  const {context,online}=await fixture(browser,role,390,theme,mode)
  try{
   const page=await context.newPage()
   await page.goto(origin+path)
   await page.getByRole('heading',{name:mode==='expired'?'Sesi Anda berakhir':'Koneksi belum terverifikasi'}).waitFor()
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1),false)
   assert.equal(await page.locator('.dash').count(),0)
   if(mode==='expired'){
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null)
    await page.getByRole('button',{name:'Masuk kembali',exact:true}).click()
    await page.waitForURL(origin+'/login/'+login)
   }else{
    assert.ok(await page.evaluate(k=>localStorage.getItem(k),key))
    online()
    await page.getByRole('button',{name:'Coba lagi',exact:true}).click()
    await page.getByRole('button',{name:'Buka menu portal'}).waitFor()
   }
  }finally{await context.close()}
 }
 console.log('PASS mobile shell and session recovery')
}
