import assert from 'node:assert/strict'
const originApi='https://api.example.test'
const sessionKey='af_session_v2:'+encodeURIComponent(originApi)
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
const month=day.slice(0,7)
const klass={id:'class-1',name:'Junior 1',status:'aktif'}
const session={id:'session-1',class_id:klass.id,class_name:klass.name,session_type:'latihan',title:'Latihan teknik',session_date:day,start_time:'10:00',end_time:'11:30',venue:'Lapangan Akademi',notes:'Bawa sepatu futsal.',status:'selesai'}
const attendance=[{session_id:session.id,player_id:'player-1',full_name:'Pemain Uji',class_name:klass.name,title:session.title,session_date:day,status:'hadir'},{session_id:'session-2',player_id:'player-1',full_name:'Pemain Uji',class_name:klass.name,title:'Latihan kedua',session_date:day,status:null}]
const assessment={id:'assessment-1',month,class_name:klass.name,technique:7,physical:8,tactical:6,discipline:9,notes:'Latihan kontrol bola.'}
const user={id:'fixture-player',role:'player',nama:'Pemain Uji Nama Panjang',email:'fixture@bnr.test',status:'aktif'}
const profile={id:'BNR-001',nama:user.nama,email:user.email,jk:'Laki-laki',tglLahir:'2018-01-01',tempatLahir:'Jakarta',sekolah:'Sekolah Uji',jersey:'M',wa:'081234567890',ortu:'Wali Uji',alamat:'Jakarta',foto:''}
const invoice={id:'inv-paid',title:'Iuran latihan lunas',full_name:user.nama,invoice_number:'BNR-UJI-001',invoice_type:'bulanan',month,due_on:day,issued_on:day,status:'lunas',total_amount:'15000',verified_amount:'15000',notes:'Simulasi',items:[{id:'item-1',description:'Iuran',quantity:1,line_total:'15000'}],payments:[{id:'paid-1',amount:'15000',payment_method:'qris',status:'terverifikasi',submitted_at:day+'T01:00:00Z',paid_at:day+'T01:01:00Z',payment_reference:'MIDTRANS-UJI'}]}
const unpaid={...invoice,id:'inv-unpaid',title:'Iuran belum lunas',invoice_number:'BNR-UJI-002',status:'diterbitkan',verified_amount:'0',payments:[]}
const partial={...unpaid,id:'inv-partial',title:'Iuran lama sebagian',status:'sebagian',verified_amount:'5000'},waiting={...unpaid,id:'inv-waiting',title:'Iuran menunggu',payments:[{id:'pending-1',amount:'15000',payment_method:'transfer_bank',status:'menunggu'}]},cancelled={...unpaid,id:'inv-cancelled',title:'Iuran dibatalkan',status:'dibatalkan'}
const dashboard={period:month,classes:[klass],sessions:{total:1,scheduled:0,completed:1,canceled:0},attendance:{hadir:1,izin:0,sakit:0,alpa:0,recorded:1,unrecorded:1,percentage:100},weeks:[{label:'1–7',recorded:1,hadir:1},{label:'8–14',recorded:0,hadir:0}],upcoming_count:0,upcoming:[],assessments:{count:1,average:7.5},announcements:{active:0,latest:[]}}
export async function runPlayerPortalChecks(browser,origin){
 for(const width of [320,360,390,430,768,1440])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce',isMobile:width<500,hasTouch:width<500})
  try{
   await context.addInitScript(({key,user,theme})=>{localStorage.setItem(key,JSON.stringify({token:'fixture.test.token',role:'player',user}));localStorage.setItem('bnr_academy_theme',theme)},{key:sessionKey,user,theme})
   let writes=0
   await context.route(originApi+'/**',async route=>{
    const req=route.request(),path=new URL(req.url()).pathname
    const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,OPTIONS','access-control-allow-headers':'authorization,content-type'}
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
    if(req.method()!=='GET'){writes++;return route.fulfill({status:405,headers,json:{ok:false}})}
    const responses={'/api/v1/auth/me':{user:{...user,role:'pemain'}},'/api/v1/me/profile':{profile},'/api/v1/me/dashboard':{dashboard},'/api/v1/me/classes':{items:[klass]},'/api/v1/me/sessions':{items:[session]},'/api/v1/me/attendance':{items:attendance},'/api/v1/me/assessments':{items:[assessment]},'/api/v1/me/finance':{finance:{summary:{billed:'30000',verified:'15000',outstanding:'15000',pending:0},invoices:[invoice,unpaid,partial,waiting,cancelled],accounts:[]}},'/api/v1/me/announcements':{items:[]}}
    return route.fulfill({status:200,headers,json:{ok:true,...(responses[path]||{items:[]})}})
   })
   const page=await context.newPage(),errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   for(const [path,selector] of [['ringkasan','.player-home-stats'],['jadwal','.player-agenda-row'],['kehadiran','.player-attendance-summary'],['penilaian','.player-assessment'],['bayar','.finance-invoice'],['biodata','.bnr-player-bio .profile']]){
    await page.goto(origin+'/dashboard/'+path)
    await page.locator(selector).first().waitFor()
    await page.locator('html[data-theme="'+theme+'"]').waitFor()
    await page.evaluate(()=>document.fonts.ready)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1),false,path+' overflow '+width+'/'+theme)
    const heading=await page.locator('.portal-topbar-heading').boundingBox(),actions=await page.locator('.portal-header-actions').boundingBox()
    if(width<=900){assert.ok(heading.x+heading.width<=actions.x+1,path+' mobile header overlap');assert.equal(await page.locator('.bnr-mobile-quick').count(),0,'no player bottom navigation');assert.ok(parseFloat(await page.locator('.portal-main-content').evaluate(el=>getComputedStyle(el).paddingBottom))<50,'no bottom navigation spacer')}
    if(path==='ringkasan'&&width<=900){await page.getByRole('button',{name:'Buka menu portal'}).click();await page.getByRole('navigation',{name:'Menu Pemain'}).getByRole('link',{name:'Jadwal',exact:true}).click();await page.waitForURL('**/dashboard/jadwal');await page.locator('.player-agenda-row').first().waitFor();await page.goto(origin+'/dashboard/ringkasan');await page.locator('.player-home-stats').waitFor()}
    const reload=page.locator('button.bnr-reload').first()
    if(await reload.count()){assert.match(await reload.evaluate(el=>getComputedStyle(el).backgroundColor),/\/ 0\.13\)|rgba\([^)]*, 0\.13\)$/,'reload uses translucent orange');if(path==='ringkasan'&&width>360){const monthBox=await page.getByLabel('Bulan ringkasan').boundingBox(),reloadBox=await reload.boundingBox();assert.ok(Math.abs(monthBox.y+monthBox.height-reloadBox.y-reloadBox.height)<=2,'aligned month and refresh')}}
    if(path==='ringkasan'){
     const trigger=page.getByRole('button',{name:'Pilih bulan dan tahun',exact:true})
     await trigger.click()
     const picker=page.getByRole('dialog',{name:'Pilih bulan dan tahun'})
     await picker.waitFor()
     assert.equal(await picker.locator('.bnr-month-grid button').count(),12)
     assert.equal(await picker.getByLabel('Tahun kalender').inputValue(),month.slice(0,4))
     const nav=picker.locator('.bnr-date-navigation')
     const yearArrow=await picker.getByLabel('Tahun kalender').evaluate(el=>CSS.supports('appearance','base-select')?{bg:getComputedStyle(el).backgroundImage,icon:getComputedStyle(el,'::picker-icon').content}:null)
     if(yearArrow){assert.equal(yearArrow.bg,'none');assert.match(yearArrow.icon,/data:image\/svg/)}
     const controls=await nav.locator('button,select').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}}))
     assert.ok(controls.every(b=>Math.abs(b.y-controls[0].y)<1&&Math.abs(b.h-controls[0].h)<1),'calendar controls align')
     assert.ok(Math.abs(controls[0].w-controls.at(-1).w)<1,'symmetric calendar arrows')
     assert.equal(await nav.locator('button svg').count(),2)
     const footer=await picker.locator('.bnr-date-footer').boundingBox()
     const modalBox=await picker.boundingBox()
     assert.ok(footer.y+footer.height<=modalBox.y+modalBox.height+1,'footer stays inside calendar')
     assert.equal(await picker.locator('.bnr-date-body').evaluate(el=>getComputedStyle(el).overflowY),'auto')
     const bounds=await picker.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1)
     await picker.getByRole('button',{name:'Batal',exact:true}).click()
     await picker.waitFor({state:'hidden'})
     assert.equal(await page.getByLabel('Bulan ringkasan').inputValue(),month)
     await trigger.click()
     await picker.getByRole('button',{name:'Terapkan',exact:true}).click()
     await picker.waitFor({state:'hidden'})
    }
    if(path==='jadwal'){
     const date=await page.locator('.player-date-tile').first().boundingBox(),copy=await page.locator('.player-row-copy').first().boundingBox()
     assert.ok(copy.x-date.x-date.width>=0&&copy.x-date.x-date.width<=20,'schedule date gap')
     await page.getByLabel('Status',{exact:true}).selectOption('terjadwal')
     assert.equal(await page.locator('.player-agenda-row').count(),0)
     await page.getByLabel('Status',{exact:true}).selectOption('selesai')
     assert.equal(await page.locator('.player-agenda-row').count(),1)
    }
    if(path==='kehadiran'){assert.match(await page.locator('.player-attendance-main').innerText(),/100%/);await page.getByLabel('Periode',{exact:true}).selectOption(month);assert.equal(await page.locator('.player-agenda-row').count(),2)}
    if(path==='penilaian'){assert.match(await page.locator('.player-score').innerText(),/7.5/);assert.equal(await page.locator('.player-skills progress').count(),4)}
    if(path==='bayar'){
     const filter=page.getByLabel('Status',{exact:true})
     const pickerStyle=await filter.evaluate(el=>{
       const supported=CSS.supports('appearance','base-select')&&CSS.supports('selector(::picker(select))')
       const style=getComputedStyle(el),picker=supported?getComputedStyle(el,'::picker(select)'):null
       return {supported,appearance:style.appearance,height:el.getBoundingClientRect().height,scheme:style.colorScheme,pickerAppearance:picker?.appearance,radius:picker?.borderTopLeftRadius,pickerBackground:picker?.backgroundColor,pickerColor:picker?.color,pickerScheme:picker?.colorScheme,reduced:getComputedStyle(el).transitionDuration}
     })
     assert.ok(pickerStyle.height>=44,'select touch target')
     assert.equal(pickerStyle.scheme,theme)
     assert.equal(pickerStyle.reduced,'0s','reduced motion respected')
     if(pickerStyle.supported){
       assert.equal(pickerStyle.appearance,'base-select')
       assert.equal(pickerStyle.pickerAppearance,'base-select')
       assert.equal(pickerStyle.radius,'10px')
       assert.equal(pickerStyle.pickerScheme,theme)
       const triggerColor=await filter.evaluate(el=>({color:getComputedStyle(el).color,card:getComputedStyle(el).getPropertyValue('--card').trim()}));assert.equal(pickerStyle.pickerColor,triggerColor.color)
       const checkArrow=()=>filter.evaluate(el=>{const s=getComputedStyle(el),i=getComputedStyle(el,'::picker-icon');return {background:s.backgroundImage,content:i.content,border:i.borderRightWidth,width:i.width,height:i.height,transform:i.transform}})
       const closed=await checkArrow();assert.equal(closed.background,'none','no legacy arrow');assert.match(closed.content,/data:image\/svg/);assert.equal(closed.border,'0px');assert.equal(closed.width,'18px');assert.equal(closed.height,'18px');assert.equal(closed.transform,'matrix(1, 0, 0, 1, 0, 0)')
       await filter.click()
       assert.equal(await filter.evaluate(el=>el.matches(':open')),true)
       const picked=await filter.locator('option:checked').evaluate(el=>({background:getComputedStyle(el).backgroundColor,color:getComputedStyle(el).color,check:getComputedStyle(el,'::checkmark').color}));assert.equal(picked.background,'rgb(198, 83, 23)');assert.equal(picked.color,'rgb(255, 255, 255)');assert.equal(picked.check,picked.color)
       const regular=await filter.locator('option:not(:checked)').first().evaluate(el=>({bg:getComputedStyle(el).backgroundColor,fg:getComputedStyle(el).color}));assert.equal(regular.bg,pickerStyle.pickerBackground);assert.equal(regular.fg,pickerStyle.pickerColor)
       const opened=await checkArrow();assert.equal(opened.background,'none');assert.equal(opened.transform,'matrix(-1, 0, 0, -1, 0, 0)','arrow rotates without overlapping')
       if(width===390||width===1440)await page.screenshot({path:'artifacts/login-mobile/player-select-'+width+'-'+theme+'.png'})
       await page.keyboard.press('Escape')
       assert.equal(await filter.evaluate(el=>el.matches(':open')),false)
       assert.equal(await filter.inputValue(),'semua')
     }
     assert.deepEqual(await filter.locator('option').allTextContents(),['Semua','Lunas','Belum lunas','Dibatalkan','Menunggu verifikasi'])
     for(const [value,count] of [['lunas',1],['diterbitkan',2],['dibatalkan',1],['menunggu',1],['semua',5]]){await filter.selectOption(value);assert.equal(await page.locator('.finance-invoice').count(),count)}
     const metric=page.locator('.player-finance-summary .finance-kpi')
     assert.equal(await metric.count(),4)
     assert.ok(await metric.evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).borderLeftWidth==='0px'&&getComputedStyle(n).borderTopWidth==='0px')))
     const paid=page.locator('.finance-invoice').filter({hasText:'Iuran latihan lunas'})
     const trigger=paid.getByRole('button',{name:'Lihat rincian',exact:true})
     await trigger.click()
     const modal=page.getByRole('dialog',{name:'Iuran latihan lunas',exact:true})
     await modal.waitFor()
     assert.equal(await modal.locator('.bnr-qris-method').count(),0)
     assert.match(await modal.locator('.finance-payment').innerText(),/Terverifikasi/)
     assert.equal(await modal.getByRole('heading',{name:'Rincian tagihan',exact:true}).count(),1)
     assert.equal(await modal.getByRole('heading',{name:'Riwayat pembayaran',exact:true}).count(),1)
     assert.equal(await modal.locator('.player-payment-reference').count(),1)
     assert.equal(await modal.locator('.player-invoice-details').evaluate(el=>getComputedStyle(el).borderTopWidth),'0px')
     const bounds=await modal.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1&&bounds.y>=0&&bounds.y+bounds.height<=801)
     if(width===390||width===1440)await page.screenshot({path:'artifacts/login-mobile/player-receipt-'+width+'-'+theme+'.png'})
     await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'})
     assert.equal(await trigger.evaluate(el=>el===document.activeElement),true)
     const due=page.locator('.finance-invoice').filter({hasText:'Iuran belum lunas'})
     await due.getByRole('button',{name:'Bayar / rincian',exact:true}).click()
     const payModal=page.getByRole('dialog',{name:'Iuran belum lunas',exact:true})
     await payModal.waitFor()
     assert.equal(await payModal.locator('.bnr-qris-method').count(),1)
     assert.equal(await payModal.getByRole('heading',{name:'Kirim bukti pembayaran'}).count(),1)
     await payModal.getByRole('button',{name:'Tutup',exact:true}).click()
     await payModal.waitFor({state:'hidden'})
    }
    if(path==='biodata'){await page.getByRole('button',{name:'Ubah data pribadi',exact:true}).click();await page.getByLabel('Nama lengkap').waitFor();assert.equal(await page.getByLabel('Tanggal lahir').isDisabled(),true);const cancel=page.getByRole('button',{name:'Batal',exact:true});assert.equal(await cancel.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(194, 56, 67)');await cancel.click();await page.getByRole('alertdialog').getByRole('button',{name:'Ya',exact:true}).click()}
    if(width===390||width===1440)await page.screenshot({path:'artifacts/login-mobile/player-'+width+'-'+theme+'-'+path+'.png',fullPage:true})
    console.log('PASS player',width,theme,path)
   }
   assert.equal(writes,0,'Fixture must not write')
   assert.deepEqual(errors,[])
  }finally{await context.close()}
 }
}
