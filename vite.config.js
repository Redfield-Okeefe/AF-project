import {defineConfig,loadEnv} from 'vite'
import react from '@vitejs/plugin-react'
import {normalizeBackendOrigin} from './src/services/auth-contract.js'
export default defineConfig(({command,mode})=>{
 const env=loadEnv(mode,process.cwd(),'VITE_');
 const raw=command==='serve'&&mode==='local-api'?'http://127.0.0.1:3001':process.env.VITE_API_URL??env.VITE_API_URL;
 const origin=normalizeBackendOrigin(raw);
 if(!origin)console.warn('[BNR main] VITE_API_URL belum valid. Aplikasi akan menampilkan konfigurasi backend, bukan mode demo.');
 return {plugins:[react()],base:process.env.GITHUB_PAGES==='true'?'/AF-project/':'/',
  define:{'import.meta.env.VITE_API_URL':JSON.stringify(origin),'import.meta.env.VITE_DESIGN_PREVIEW':JSON.stringify('false'),'import.meta.env.VITE_MEDIA_API_URL':JSON.stringify(origin)}};
})
