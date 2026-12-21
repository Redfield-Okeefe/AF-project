import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const api='https://api.example.test'
export async function runPeoplePaginationChecks(browser,origin){
 await mkdir('artifacts/login-mobile',{recursive:true})
 for(const [width,theme,legacy] of [[320,'light',false],[390,'dark',false],[1440,'light',false],[390,'light',true]]){
  const context=await browser.newContext({viewport:{width,height:800},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'})
  try{
   const owner={id:'owner-fixture',role:'owner',nama:'Owner Uji',email:'owner@example.test',status:'aktif'}
   await context.addInitScript(({owner,theme})=>{localStorage.setItem('af_session_v2:'+encodeURIComponent('https://api.example.test'),JSON.stringify({token:'fixture.test.token',role:'owner',user:owner}));localStorage.setItem('bnr_academy_theme',theme)},{owner,theme})
   const people=Array.from({length:57},(_,i)=>({id:'p'+i,full_name:'Pemain '+String(i+1).padStart(2,'0'),student_code:'BNR-'+i,contact_email:'user'+i+'@example.test',status:i%2?'aktif':'calon',registration_number:'REG-'+i,program_name:'Junior',player_status:'calon'}))
   let writes=0,requests=[],rejected=new Set()
   await context.route(api+'/**',async route=>{
    const req=route.request(),url=new URL(req.url()),p=url.pathname,headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'authorization,content-type'}
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
    if(req.method()==='POST'&&p.endsWith('/reject')){
     writes++;assert.equal(req.postDataJSON().review_note,'Alasan uji');rejected.add(p.split('/').at(-2));return route.fulfill({status:200,headers,json:{ok:true}})
    }
    if(req.method()!=='GET'){writes++;return route.fulfill({status:405,headers,json:{ok:false}})}
    let data={'/api/v1/auth/me':{user:owner},'/api/v1/me/profile':{profile:owner},'/api/v1/me/dashboard':{dashboard:{accounts:{}}}}[p]||{items:[]}
    if(['/api/v1/owner/players','/api/v1/owner/registrations'].includes(p)){
     const q=url.searchParams.get('q')||'',status=url.searchParams.get('status')||'',sort=url.searchParams.get('sort'),limit=Number(url.searchParams.get('limit')||25),offset=Number(url.searchParams.get('offset')||0)
     requests.push({p,q,status,sort,limit,offset})
     let rows=people.map(x=>p.endsWith('/registrations')?{...x,status:rejected.has(x.id)?'ditolak':x.status==='aktif'?'diterima':'menunggu'}:x).filter(x=>(!status||x.status===status)&&(legacy||!q||x.full_name.toLowerCase().includes(q.toLowerCase())))
     if(!legacy&&sort==='name_desc')rows.reverse()
     data=legacy?{items:rows.slice(offset,offset+limit)}:{items:rows.slice(offset,offset+limit),total:rows.length,limit,offset}
    }
    return route.fulfill({status:200,headers,json:{ok:true,...data}})
   })
   const page=await context.newPage();await page.goto(origin+'/owner/pemain')
   const size=page.getByLabel('Jumlah data per halaman');await size.waitFor({timeout:8000})
   await size.selectOption('10');await page.getByText('Pemain 01',{exact:true}).waitFor()
   await page.getByRole('button',{name:'Berikutnya',exact:true}).click();await page.getByText('Pemain 11',{exact:true}).waitFor()
   if(!legacy){
    await page.getByText('11–20 dari 57 data',{exact:true}).waitFor()
    const current=page.getByRole('button',{name:'Halaman 2',exact:true})
    assert.equal(await current.getAttribute('aria-current'),'page')
    if(width<500){
     const prev=await page.getByRole('button',{name:'Sebelumnya',exact:true}).boundingBox(),next=await page.getByRole('button',{name:'Berikutnya',exact:true}).boundingBox()
     assert.ok(Math.abs(prev.y-next.y)<2,'navigation controls share one row on mobile')
     assert.ok((await current.boundingBox()).y<prev.y,'page numbers have their own row')
     const icon=await page.locator('.owner-filter-card .bnr-search-icon').boundingBox(),input=await page.getByRole('searchbox',{name:'Cari pemain',exact:true}).boundingBox()
     assert.ok(Math.abs(icon.y+icon.height/2-input.y-input.height/2)<4,'search icon and field are aligned')
     assert.notEqual(await current.evaluate(el=>getComputedStyle(el).backgroundColor),await page.getByRole('button',{name:'Halaman 1',exact:true}).evaluate(el=>getComputedStyle(el).backgroundColor),'current page is visually distinct')
    }
    await page.locator('.bnr-page-nav').scrollIntoViewIfNeeded();await page.screenshot({path:'artifacts/login-mobile/people-pagination-'+width+'-'+theme+'.png'})
    await page.locator('.owner-filter-card').scrollIntoViewIfNeeded();await page.screenshot({path:'artifacts/login-mobile/people-controls-'+width+'-'+theme+'.png'})
    await page.getByRole('searchbox',{name:'Cari pemain',exact:true}).fill('Pemain 57');await page.getByText('Pemain 57',{exact:true}).waitFor()
    assert.ok(requests.some(r=>r.q==='Pemain 57'&&r.offset===0));assert.equal(await page.getByRole('button',{name:'Berikutnya',exact:true}).isDisabled(),true)
    await page.getByRole('button',{name:'Hapus pencarian'}).click();await page.getByLabel('Urutan data').selectOption('name_desc');await page.getByText('Pemain 57',{exact:true}).waitFor()
    await page.getByRole('button',{name:'Pendaftaran & undangan'}).click();await page.getByLabel('Status pendaftaran').selectOption('menunggu');await page.getByText('Pemain 01',{exact:true}).waitFor()
    assert.ok(requests.some(r=>r.p.endsWith('/registrations')&&r.status==='menunggu'&&r.offset===0))
    await page.getByRole('button',{name:'Tolak',exact:true}).first().click()
    const dialog=page.getByRole('dialog',{name:'Tolak pendaftaran'})
    await dialog.waitFor({timeout:8000});await dialog.getByLabel('Alasan penolakan').fill('ab')
    await dialog.getByRole('button',{name:'Tolak pendaftaran',exact:true}).click()
    await dialog.getByText('Alasan minimal 3 karakter.').waitFor();assert.equal(writes,0)
    await page.screenshot({path:'artifacts/login-mobile/people-reject-'+width+'-'+theme+'.png'})
    await dialog.getByLabel('Alasan penolakan').fill(' Alasan uji ')
    await dialog.getByRole('button',{name:'Tolak pendaftaran',exact:true}).click()
    await page.getByRole('alertdialog').getByRole('button',{name:'Tidak',exact:true}).click();assert.equal(writes,0)
    await dialog.getByRole('button',{name:'Tolak pendaftaran',exact:true}).click()
    await page.getByRole('alertdialog').getByRole('button',{name:'Ya',exact:true}).click()
    await dialog.waitFor({state:'hidden'});await page.getByText('Pemain 01',{exact:true}).waitFor({state:'hidden'})
    await page.getByText('Pendaftaran ditolak.',{exact:true}).waitFor()

   }else await page.getByText(/Pencarian dan urutan hanya berlaku pada halaman ini/).waitFor()
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1),false)
   assert.equal(writes,legacy?0:1);console.log('PASS people pagination',width,theme,legacy?'legacy':'server')
  }finally{await context.close()}
 }
}
