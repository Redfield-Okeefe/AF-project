import {normalizeBackendOrigin,createSessionStore,uiRole} from '../services/auth-contract.js'
const store=createSessionStore(localStorage,normalizeBackendOrigin(import.meta.env.VITE_API_URL))
export const getToken=()=>store.read()?.token||null
export const getRole=()=>store.read()?.role||null
export const getUser=()=>store.read()?.user||null
export const isLoggedIn=()=>Boolean(getToken())
export const isOwner=()=>isLoggedIn()&&getRole()==='owner'
export const isAdmin=isOwner
export const homeFor=role=>uiRole(role)==='owner'?'/owner':uiRole(role)==='pelatih'?'/pelatih':'/dashboard'
export const setSession=(token,role,user)=>store.set(token,role,user)
export const updateUser=patch=>store.update(patch)
export const clearSession=()=>store.clear()
