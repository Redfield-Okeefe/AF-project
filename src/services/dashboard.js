import { apiRequest } from './otp-contract.js'
import { getToken } from '../utils/auth.js'
import { localDay } from './academy.js'

// Match the current-month request in Owner layout and dashboard. apiRequest
// coalesces identical in-flight GETs per token; no persistent private cache.
export const readDashboard = (month=localDay().slice(0,7)) =>
  apiRequest(import.meta.env.VITE_API_URL,'/api/v1/me/dashboard?month='+encodeURIComponent(month),{method:'GET',token:getToken()}).then(r=>{
    if(!r.dashboard)throw new Error('Ringkasan dashboard tidak tersedia.')
    return r.dashboard
  })
