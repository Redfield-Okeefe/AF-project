// Only global, active Owner broadcasts to both audiences qualify.
export function nextBroadcast(items,seen,now=Date.now()){
 return (Array.isArray(items)?items:[]).filter(a=>a&&typeof a.id==='string'&&a.author_role==='owner'&&a.target_class_id===null&&a.audience==='semua'&&a.is_active===true&&(!a.expires_at||Date.parse(a.expires_at)>now)&&!seen.has(a.id)).sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at))[0]||null
}
