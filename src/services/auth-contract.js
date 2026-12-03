// main is a real backend client. Never infer demo mode from missing configuration.
export function normalizeBackendOrigin(value){
 const raw=String(value??'').trim();
 if(!raw)return '';
 try{
  const u=new URL(raw);
  if(u.username||u.password||u.search||u.hash||u.pathname!=='/')return '';
  const local=['localhost','127.0.0.1','[::1]'].includes(u.hostname);
  return u.protocol==='https:'||(local&&u.protocol==='http:')?u.origin:'';
 }catch{return ''}
}
export function uiRole(role){
 return role==='pemain'||role==='player'?'player':role==='owner'||role==='pelatih'?role:null;
}
export const serverRole=role=>uiRole(role)==='player'?'pemain':uiRole(role);
export const isJwtShape=token=>typeof token==='string'&&token.length<=4096&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token);
const normalizeEmail=value=>String(value??'').trim().toLowerCase();
export function validateLoginResponse(result,requestedRole,email){
 const role=uiRole(result?.role);
 if(result?.ok!==true||result.demo||!role||role!==uiRole(requestedRole)||!isJwtShape(result.token)||
    uiRole(result.user?.role)!==role||normalizeEmail(result.user?.email)!==normalizeEmail(email)||
    !result.user?.id||(result.restricted&&role!=='pelatih'))throw new Error('Identitas atau sesi login dari backend tidak sesuai.');
 return {...result,role,user:{...result.user,role}};
}
// Browser validation is only a sanity check; backend verifies signatures and authorization.
export function createSessionStore(storage,origin){
 const key=origin?'af_session_v2:'+encodeURIComponent(origin):null;
 const read=()=>{
  if(!key)return null;
  try{
   const s=JSON.parse(storage.getItem(key));
   return s&&isJwtShape(s.token)&&uiRole(s.role)===s.role&&s.user&&uiRole(s.user.role)===s.role?s:null;
  }catch{return null}
 };
 const clear=()=>{if(key)storage.removeItem(key)};
 const set=(token,role,user)=>{
  const mapped=uiRole(role);
  if(!key||!isJwtShape(token)||!mapped||!user?.id||!user?.email||uiRole(user.role)!==mapped)throw new Error('Sesi backend tidak valid.');
  storage.setItem(key,JSON.stringify({token,role:mapped,user:{id:user.id,email:user.email,nama:user.nama||user.full_name||'',role:mapped}}));
 };
 const update=patch=>{const s=read();if(s)set(s.token,s.role,{...s.user,nama:patch?.nama??s.user.nama,email:s.user.email,id:s.user.id,role:s.role});};
 return {read,set,clear,update};
}
