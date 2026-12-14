import assert from 'node:assert/strict'
export async function runLogoutChecks(browser,origin){
 const sessionKey='af_session_v2:'+encodeURIComponent('https://api.example.test')
 for(const [role,path,width,theme,status] of [
  ['owner','/owner/dashboard',1440,'light','aktif'],
  ['player','/dashboard/ringkasan',390,'dark','aktif'],
  ['pelatih','/pelatih/beranda',390,'light','aktif'],
  ['pelatih','/pelatih/beranda',390,'dark','menunggu']
 ]){
  const context=await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce'})
  try{
   const user={id:'fixture-account',nama:'Akun uji',email:'fixture@example.test',role,status}
   await context.addInitScript(({sessionKey,user,theme})=>{if(!sessionStorage.getItem('fixture-init')){localStorage.setItem(sessionKey,JSON.stringify({token:'fixture.test.token',role:user.role,user}));sessionStorage.setItem('fixture-init','1')}localStorage.setItem('bnr_academy_theme',theme)},{sessionKey,user,theme})
   let requests=0,finishLogout
   const logoutGate=new Promise(resolve=>{finishLogout=resolve})
   await context.route('https://api.example.test/**',async route=>{
    const req=route.request(),path=new URL(req.url()).pathname
    const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'authorization,content-type'}
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
    if(path.endsWith('/auth/logout')){requests++;await logoutGate;return route.fulfill({status:200,headers,json:{ok:true}})}
    if(path.endsWith('/auth/me'))return route.fulfill({status:200,headers,json:{ok:true,user:{...user,role:role==='player'?'pemain':role}}})
    if(path.endsWith('/auth/coach/status'))return route.fulfill({status:200,headers,json:{ok:true,user}})
    if(path.endsWith('/me/profile'))return new Promise(()=>{}) // keep dashboard body in loading state; isolate shell
    return route.fulfill({status:200,headers,json:{ok:true,items:[]}})
   })
   const page=await context.newPage()
   await page.goto(origin+path)
   const open=async()=>{
    if(width<=900&&status==='aktif')await page.getByRole('button',{name:'Buka menu portal'}).click()
    await page.getByRole('button',{name:'Keluar',exact:true}).click()
    await page.getByRole('alertdialog',{name:'Keluar dari portal?'}).waitFor()
   }
   await open()
   const dialog=page.getByRole('alertdialog',{name:'Keluar dari portal?'})
   assert.equal(requests,0)
   assert.equal(await dialog.locator('#bnr-logout-description').textContent(),'Yakin ingin keluar dari portal ini?')
   assert.equal(await dialog.locator('svg').count(),0)
   assert.equal(await dialog.getByRole('button',{name:'Kembali',exact:true}).evaluate(el=>el===document.activeElement),true)
   await page.screenshot({path:'artifacts/login-mobile/logout-'+role+'-'+status+'-'+theme+'.png'})
   await dialog.getByRole('button',{name:'Kembali',exact:true}).click()
   await dialog.waitFor({state:'hidden'})
   assert.equal(requests,0);assert.ok(await page.evaluate(key=>localStorage.getItem(key),sessionKey))
   assert.equal(new URL(page.url()).pathname,path)
   await open();await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'})
   assert.equal(requests,0)
   await open();const yes=dialog.getByRole('button',{name:'Iya',exact:true})
   try{
    await yes.click()
    await dialog.locator('button:disabled').nth(1).waitFor()
    assert.equal(await yes.textContent(),'Iya')
    assert.equal(await dialog.getByRole('status').count(),0)
    assert.equal(await dialog.getByRole('button',{name:'Kembali',exact:true}).isDisabled(),true)
   }finally{finishLogout()}
   await page.waitForURL(origin+'/')
   assert.equal(requests,1);assert.equal(await page.evaluate(key=>localStorage.getItem(key),sessionKey),null)
   console.log('PASS logout',role,status,width,theme)
  }finally{await context.close()}
 }
}
