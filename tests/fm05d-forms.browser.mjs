import assert from 'node:assert/strict'
const api='https://api.example.test'
export async function runFormValidationChecks(browser,origin){
 for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:850},reducedMotion:'reduce',isMobile:width<500,hasTouch:width<500})
  const writes=[],errors=[]
  try{
   const owner={id:'owner-fixture',role:'owner',nama:'Owner Uji',email:'owner@example.test',status:'aktif'}
   const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'authorization,content-type'}
   await context.route(api+'/**',async route=>{
    const req=route.request(),path=new URL(req.url()).pathname
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
    if(req.method()!=='GET'){
     writes.push({path,body:req.postDataJSON()})
     return route.fulfill({status:path.endsWith('/auth/login')?401:400,headers,json:{ok:false,message:'Respons fixture FM-05D.'}})
    }
    const responses={'/api/v1/auth/me':{user:owner},'/api/v1/me/profile':{profile:{...owner,foto:''}},'/api/v1/owner/programs':{items:[]},'/api/v1/me/classes':{items:[]},'/api/v1/owner/classes/options':{players:[],coaches:[]}}
    return route.fulfill({status:200,headers,json:{ok:true,...(responses[path]||{items:[]})}})
   })
   const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message))
   await page.goto(origin+'/login/owner')
   await page.getByRole('heading',{name:'Masuk sebagai Owner'}).waitFor()
   // DOM-only autofill simulates a password manager not emitting React change.
   await page.locator('#auth-email').evaluate(el=>{el.value='owner@example.test'})
   await page.locator('#auth-password').evaluate(el=>{el.value='old-password'})
   await page.getByRole('button',{name:'Masuk ke Portal'}).click()
   await page.getByText('Email atau password tidak sesuai.',{exact:true}).waitFor()
   assert.deepEqual(writes[0],{path:'/api/v1/auth/login',body:{email:'owner@example.test',password:'old-password',role:'owner'}})
   await page.goto(origin+'/daftar-akun?peran=pelatih')
   await page.getByRole('heading',{name:'Daftar Pelatih'}).waitFor()
   await page.getByLabel('Nama lengkap').fill('Nama Pelatih')
   await page.getByLabel('Gmail',{exact:true}).fill('coach@gmail.com')
   await page.getByLabel('Password',{exact:true}).fill('Password123')
   await page.getByLabel('Ulangi password',{exact:true}).fill('Wrong123')
   await page.getByLabel('No WhatsApp').fill('081234567890')
   await page.getByRole('button',{name:'Kirim Kode OTP'}).click()
   await page.getByText('Konfirmasi password tidak sama.',{exact:true}).waitFor()
   assert.equal(writes.length,1)
   await page.getByLabel('Ulangi password',{exact:true}).fill('Password123')
   await page.getByRole('button',{name:'Kirim Kode OTP'}).click()
   await page.getByText('Respons fixture FM-05D.',{exact:true}).waitFor()
   assert.deepEqual(writes[1],{path:'/api/v1/auth/coach/otp/request',body:{email:'coach@gmail.com'}})
   await page.evaluate(({key,owner})=>localStorage.setItem(key,JSON.stringify({token:'fixture.test.token',role:'owner',user:owner})),{key:'af_session_v2:'+encodeURIComponent(api),owner})
   await page.goto(origin+'/owner/akademi')
   await page.locator('.academy-nav button').filter({hasText:'Program'}).click()
   await page.getByRole('button',{name:'Tambah program'}).click()
   const dialog=page.getByRole('dialog',{name:'Program baru'})
   await dialog.getByLabel('Nama program').fill('Program uji')
   await dialog.getByLabel('Usia minimum').fill('15')
   await dialog.getByLabel('Usia maksimum').fill('10')
   await dialog.getByRole('button',{name:'Simpan',exact:true}).click()
   await dialog.getByText('Usia maksimum tidak boleh lebih kecil dari usia minimum.').waitFor()
   assert.equal(writes.length,2)
   await dialog.getByLabel('Usia maksimum').fill('17')
   await dialog.getByRole('button',{name:'Simpan',exact:true}).click()
   await dialog.getByText('Respons fixture FM-05D.',{exact:true}).waitFor()
   assert.deepEqual(writes[2],{path:'/api/v1/owner/programs',body:{name:'Program uji',description:'',min_age_years:15,max_age_years:17,weekly_sessions:null,display_fee:null}})
   assert.equal(writes.length,3)
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1),false)
   assert.deepEqual(errors,[])
   console.log('PASS FM-05D forms',width)
  }finally{await context.close()}
 }
}
