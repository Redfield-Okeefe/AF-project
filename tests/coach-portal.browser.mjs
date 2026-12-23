import assert from 'node:assert/strict'
const api='https://api.example.test'
const sessionKey='af_session_v2:'+encodeURIComponent(api)
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),month=day.slice(0,7)
const user={id:'coach-fixture',role:'pelatih',nama:'Pelatih Uji',email:'coach@example.test',status:'aktif'}
const klass={id:'class-1',name:'Junior 1',status:'aktif'}
const session={id:'session-1',class_id:klass.id,class_name:klass.name,session_type:'latihan',title:'Latihan teknik',session_date:day,start_time:'10:00',end_time:'11:00',venue:'Lapangan',status:'selesai'}
const profile={...user,foto:'',wa:'081234567890',lisensi:'Lisensi uji'}
const dashboard={period:month,classes:[klass],active_players:1,sessions:{total:1,scheduled:0,completed:1,canceled:0},attendance:{hadir:1,izin:0,sakit:0,alpa:0,recorded:1,unrecorded:0,percentage:100},weeks:[{label:'1–7',scheduled:0,completed:1,canceled:0}],upcoming_count:0,upcoming:[],assessments:{count:0,average:null},announcements:{active:0,latest:[]}}
export async function runCoachPortalChecks(browser,origin){
 for(const width of [320,390,1440])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce',isMobile:width<500,hasTouch:width<500})
  try{
   await context.addInitScript(({key,user,theme})=>{localStorage.setItem(key,JSON.stringify({token:'fixture.test.token',role:'pelatih',user}));localStorage.setItem('bnr_academy_theme',theme)},{key:sessionKey,user,theme})
   let writes=0,release
   const gate=new Promise(r=>{release=r})
   await context.route(api+'/**',async route=>{
    const req=route.request(),p=new URL(req.url()).pathname
    const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,OPTIONS','access-control-allow-headers':'authorization,content-type'}
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
    if(req.method()!=='GET'){writes++;return route.fulfill({status:405,headers,json:{ok:false}})}
    if(p.endsWith('/auth/coach/status'))await gate
    const responses={'/api/v1/auth/coach/status':{user},'/api/v1/auth/me':{user},'/api/v1/me/profile':{profile},'/api/v1/me/dashboard':{dashboard},'/api/v1/me/classes':{items:[klass]},'/api/v1/me/sessions':{items:[session]},'/api/v1/me/attendance':{items:[]},'/api/v1/me/assessments':{items:[]},'/api/v1/me/announcements':{items:[]},'/api/v1/coach/sessions/session-1/attendance':{items:[{player_id:'p1',full_name:'Pemain Uji',status:'hadir',notes:''}]}}
    return route.fulfill({status:200,headers,json:{ok:true,...(responses[p]||{items:[]})}})
   })
   const page=await context.newPage(),errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(origin+'/pelatih/beranda')
   const entry=page.locator('.bnr-coach-entry-card')
   try{await entry.waitFor();assert.ok((await entry.boundingBox()).width<=340);assert.equal(await page.locator('.bnr-skeleton-grid').count(),0)}finally{release()}
   await page.locator('.coach-quick-actions').waitFor()
   for(const [route,selector] of [['beranda','.coach-overview .op-kpis'],['jadwal','.coach-session-row'],['absensi','.coach-attendance-report'],['penilaian','.coach-assessment'],['pengumuman','.coach-announcements'],['profil','.coach-profile-page']]){
    await page.goto(origin+'/pelatih/'+route)
    await page.locator(selector).first().waitFor()
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1),false,route+' overflow')
    if(route==='beranda'){assert.ok((await page.locator('.op-agenda').boundingBox()).y<(await page.locator('.op-toolbar').boundingBox()).y,'coach agenda before aggregate metrics')}
    if(route==='jadwal'){
     await page.getByRole('button',{name:'Tambah jadwal',exact:true}).click()
     const dialog=page.getByRole('dialog',{name:'Tambah jadwal'})
     await dialog.waitFor();await dialog.getByRole('button',{name:'Batal',exact:true}).click();await page.getByRole('alertdialog').getByRole('button',{name:'Ya',exact:true}).click();await dialog.waitFor({state:'hidden'})
    }
    if(route==='absensi'){
     await page.locator('.coach-step select option[value="session-1"]').waitFor({state:'attached'})
     await page.locator('.coach-step select').selectOption('session-1')
     await page.getByText('Absensi sudah lengkap',{exact:true}).waitFor()
     assert.equal(await page.getByRole('heading',{name:'Daftar hadir'}).count(),0)
     assert.equal(await page.getByRole('button',{name:'Simpan Absensi'}).count(),0)
    }
    if(route==='penilaian'){
     const search=page.getByRole('searchbox',{name:'Cari pemain',exact:true})
     await search.fill('Uji')
     await page.getByRole('button',{name:'Hapus pencarian'}).click()
     assert.equal(await search.inputValue(),'')
    }
    if(route==='profil'){
     await page.getByRole('button',{name:'Ubah data pribadi'}).click();await page.getByRole('heading',{name:'Ubah data pribadi'}).waitFor();await page.getByRole('button',{name:'Batal',exact:true}).click();await page.getByRole('alertdialog').getByRole('button',{name:'Ya',exact:true}).click()
    }
    if(route==='pengumuman'){
     await page.getByRole('button',{name:'Buat pengumuman'}).click()
     const dialog=page.getByRole('dialog',{name:'Buat pengumuman'})
     await dialog.waitFor()
     await dialog.locator('label').filter({hasText:'Kelas tujuan'}).locator('select').selectOption(klass.id)
     await dialog.getByLabel('Judul',{exact:true}).fill('   ')
     await dialog.getByLabel('Isi',{exact:true}).fill('Informasi uji')
     await dialog.getByRole('button',{name:'Terbitkan pengumuman',exact:true}).click()
     await dialog.getByText('Judul harus 1–150 karakter.',{exact:true}).waitFor()
     assert.equal(writes,0,'invalid coach announcement must not reach API')
     await dialog.getByLabel('Judul',{exact:true}).fill('Draf pelatih')
     assert.equal(await dialog.locator('.bnr-form-validation').count(),0)
     const cancel=dialog.getByRole('button',{name:'Batal',exact:true})
     assert.equal(await cancel.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(194, 56, 67)')
     assert.equal(await cancel.evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)')
     await cancel.click()
     const confirmation=page.getByRole('alertdialog')
     await confirmation.waitFor()
     assert.equal(await confirmation.getByRole('button',{name:'Tidak',exact:true}).evaluate(el=>el===document.activeElement),true)
     await confirmation.getByRole('button',{name:'Tidak',exact:true}).click()
     await dialog.waitFor()
     await cancel.click()
     await confirmation.getByRole('button',{name:'Ya',exact:true}).click()
     await dialog.waitFor({state:'hidden'})
     assert.equal(await page.getByRole('button',{name:'Buat pengumuman'}).evaluate(el=>el===document.activeElement),true)
    }
    if(width===390||width===1440)await page.screenshot({path:'artifacts/login-mobile/coach-'+route+'-'+width+'-'+theme+'.png'})
   }
   assert.equal(writes,0);assert.deepEqual(errors,[])
   console.log('PASS coach workspace',width,theme)
  }finally{await context.close()}
 }
}

export async function runOwnerAnnouncementChecks(browser,origin){
 for(const width of [390,1440])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce',isMobile:width<500,hasTouch:width<500})
  try{
   const owner={id:'owner-fixture',role:'owner',nama:'Owner Uji',email:'owner@example.test',status:'aktif'}
   await context.addInitScript(({key,owner,theme})=>{localStorage.setItem(key,JSON.stringify({token:'fixture.test.token',role:'owner',user:owner}));localStorage.setItem('bnr_academy_theme',theme)},{key:sessionKey,owner,theme})
   let writes=0,deleted=false
   const fixtureAnnouncement={id:'announcement-fixture',title:'Pengumuman uji',body:'Informasi uji',category:'Info',audience:'semua',is_active:true,is_scheduled:false,can_delete:true,created_at:'2026-12-15T07:00:00Z'}
   await context.route(api+'/**',async route=>{
    const req=route.request(),p=new URL(req.url()).pathname,headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,DELETE,OPTIONS','access-control-allow-headers':'authorization,content-type'}
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
    if(req.method()==='DELETE'&&p.endsWith('/announcements/announcement-fixture')){writes++;deleted=true;return route.fulfill({status:200,headers,json:{ok:true}})}
    if(req.method()!=='GET'){writes++;return route.fulfill({status:405,headers,json:{ok:false}})}
    const responses={'/api/v1/auth/me':{user:owner},'/api/v1/me/profile':{profile:{...owner,foto:''}},'/api/v1/me/dashboard':{dashboard:{...dashboard,accounts:{}}},'/api/v1/me/classes':{items:[klass]},'/api/v1/me/announcements':{items:deleted?[]:[fixtureAnnouncement]}}
    return route.fulfill({status:200,headers,json:{ok:true,...(responses[p]||{items:[]})}})
   })
   const page=await context.newPage()
   await page.goto(origin+'/owner/pengumuman')
   const trigger=page.getByRole('button',{name:'Buat pengumuman'})
   await trigger.click()
   const dialog=page.getByRole('dialog',{name:'Buat pengumuman'})
   await dialog.waitFor()
   assert.ok(await dialog.getByRole('radio',{name:/Jadwalkan/}).count())
   await dialog.getByLabel('Judul',{exact:true}).fill('   ')
   await dialog.getByLabel('Isi',{exact:true}).fill('Isi uji')
   await dialog.getByRole('button',{name:'Terbitkan pengumuman',exact:true}).click()
   await dialog.getByText('Judul harus 1–150 karakter.',{exact:true}).waitFor()
   assert.equal(writes,0,'invalid owner announcement must not reach API')
   await dialog.getByLabel('Judul',{exact:true}).fill('Draf pengumuman')
   assert.equal(await dialog.locator('.bnr-form-validation').count(),0)
   const cancel=dialog.getByRole('button',{name:'Batal',exact:true})
   assert.equal(await cancel.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(194, 56, 67)')
   await cancel.click()
     const confirmation=page.getByRole('alertdialog')
     await confirmation.waitFor()
     assert.equal(await confirmation.getByRole('button',{name:'Tidak',exact:true}).evaluate(el=>el===document.activeElement),true)
     await confirmation.getByRole('button',{name:'Tidak',exact:true}).click()
     await dialog.waitFor()
     await cancel.click()
     await confirmation.getByRole('button',{name:'Ya',exact:true}).click()
   await dialog.waitFor({state:'hidden'})
   await trigger.click()
   await dialog.waitFor()
   assert.equal(await dialog.getByLabel('Judul',{exact:true}).inputValue(),'Draf pengumuman')
   assert.equal(await dialog.evaluate(el=>el.scrollWidth>el.clientWidth+1),false)
   await page.keyboard.press('Escape')
   await dialog.waitFor({state:'hidden'})
   assert.equal(writes,0)
   const remove=page.getByRole('button',{name:'Hapus',exact:true})
   await remove.click()
   await page.getByRole('alertdialog').getByRole('button',{name:'Tidak',exact:true}).click()
   assert.equal(writes,0)
   await remove.click()
   await page.getByRole('alertdialog').getByRole('button',{name:'Ya',exact:true}).click()
   await page.getByRole('heading',{name:'Pengumuman uji',exact:true}).waitFor({state:'hidden'})
   assert.equal(writes,1)
  }finally{await context.close()}
 }
}
