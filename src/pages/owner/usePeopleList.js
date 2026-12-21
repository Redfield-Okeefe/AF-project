import {useEffect,useState} from 'react'
import {useQuery,useQueryClient} from '@tanstack/react-query'

export const PEOPLE_PAGE_SIZES=[10,20,30,40,50,100]
const fields={players:['full_name','student_code','contact_email'],registrations:['full_name','registration_number','program_name']}

// Page-local fallback is explicit during a rolling backend upgrade.
function legacyRows(items,kind,q,sort){
 const needle=q.toLowerCase(),rows=items.filter(item=>fields[kind].some(key=>String(item[key]??'').toLowerCase().includes(needle)))
 if(sort==='name_asc'||sort==='name_desc')rows.sort((a,b)=>String(a.full_name).localeCompare(String(b.full_name),'id')*(sort==='name_asc'?1:-1))
 if(sort==='oldest')rows.reverse()
 return rows
}

export function usePeopleList(kind,load){
 const client=useQueryClient()
 const [page,setPage]=useState(1),[size,setSize]=useState(10),[q,setQ]=useState(''),[term,setTerm]=useState(''),[status,setStatus]=useState(''),[sort,setSort]=useState('newest')
 useEffect(()=>{const timer=setTimeout(()=>setTerm(q.trim()),300);return()=>clearTimeout(timer)},[q])
 const waiting=term!==q.trim(),offset=(page-1)*size
 const query=useQuery({queryKey:['owner-people',kind,size,offset,term,status,sort],enabled:!waiting,queryFn:({signal})=>load({limit:size,offset,q:term,status,sort},signal)})
 const data=query.data,raw=Array.isArray(data?.items)?data.items:[],total=Number.isSafeInteger(data?.total)&&data.total>=0?data.total:null
 const legacy=Boolean(data)&&total===null
 const maxPage=total===null?null:Math.max(1,Math.min(Math.ceil(total/size),Math.floor(100000/size)+1))
 useEffect(()=>{if(maxPage!==null&&page>maxPage)setPage(maxPage)},[maxPage,page])
 const loading=waiting||query.isFetching||query.isPending
 const rows=waiting||query.isError||page> (maxPage??Infinity)?[]:legacy?legacyRows(raw,kind,term,sort):raw
 const reset=(setter,value)=>{setter(value);setPage(1)}
 return {rows,total,legacy,page,size,q,status,sort,maxPage,loading,error:query.isError?query.error.message:'',
  canNext:!loading&&!query.isError&&offset+size<=100000&&(maxPage===null?raw.length===size:page<maxPage),
  setPage:n=>setPage(Math.max(1,Math.min(n,maxPage??Infinity))),setSize:v=>reset(setSize,v),setQ:v=>reset(setQ,v),setStatus:v=>reset(setStatus,v),setSort:v=>reset(setSort,v),
  reload:()=>client.invalidateQueries({queryKey:['owner-people']})}
}
