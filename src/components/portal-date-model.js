export const months=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember']
export const localWibDate=()=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const get=k=>parts.find(p=>p.type===k).value;return get('year')+'-'+get('month')+'-'+get('day')}
export const daysInMonth=(y,m)=>new Date(Date.UTC(y,m+1,0)).getUTCDate()
export const firstWeekday=(y,m)=>(new Date(Date.UTC(y,m,1)).getUTCDay()+6)%7
export const isoDay=(y,m,d)=>String(y).padStart(4,'0')+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0')
export function validChoice(v,min,max,type){
 const pattern=type==='month'?/^\d{4}-\d{2}$/:type==='datetime-local'?/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/:/^\d{4}-\d{2}-\d{2}$/
 if(!pattern.test(v))return false
 const y=Number(v.slice(0,4)),m=Number(v.slice(5,7))-1,d=type==='month'?1:Number(v.slice(8,10))
 return y>=1000&&m>=0&&m<12&&d>=1&&d<=daysInMonth(y,m)&&(type!=='datetime-local'||Number(v.slice(11,13))<24&&Number(v.slice(14,16))<60)&&(!min||v>=min)&&(!max||v<=max)
}
export function monthAllowed(y,m,min,max){const first=isoDay(y,m,1).slice(0,7);return (!min||first>=min.slice(0,7))&&(!max||first<=max.slice(0,7))}
export function yearBounds(min,max,year,today){const current=Number(today.slice(0,4));return [min?Number(min.slice(0,4)):Math.min(1900,year,current),max?Number(max.slice(0,4)):Math.max(current+100,year)]}
export function initialDate(value,min,max,type,today){let v=value||(type==='month'?today.slice(0,7):type==='datetime-local'?today+'T08:00':today);if(min&&v<min)v=min;if(max&&v>max)v=max;return v}
