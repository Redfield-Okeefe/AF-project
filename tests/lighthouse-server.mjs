import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import {gzipSync} from 'node:zlib'
const root=resolve(process.env.BNR_LH_DIST||'dist')
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1:4177')
 const json=value=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value))}
 if(url.pathname==='/api/v1/programs')return json({ok:true,items:[{id:'fixture-1',name:'Junior (fixture)',description:'Program latihan uji.',min_age_years:6,max_age_years:9,weekly_sessions:2}]})
 if(url.pathname==='/media/home')return json({item:null})
 if(url.pathname.startsWith('/api/')||url.pathname.startsWith('/media/')){res.statusCode=404;return json({ok:false,message:'Fixture only'})}
 try{
  const file=resolve(root,'.'+decodeURIComponent(url.pathname))
  if(!file.startsWith(root+sep)&&file!==root){res.statusCode=403;return res.end()}
  const asset=extname(file)?file:resolve(root,'index.html')
  const body=await readFile(asset)
  res.setHeader('Content-Type',mime[extname(asset)]||'application/octet-stream')
  // Match typical CDN compression for text assets; not a production network test.
  if(/\.(html|js|css|svg)$/.test(asset)&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){res.setHeader('Content-Encoding','gzip');res.setHeader('Vary','Accept-Encoding');res.end(gzipSync(body))}else res.end(body)
 }catch{res.statusCode=404;res.end('Not found')}
})
server.listen(4177,'127.0.0.1',()=>console.log('Lighthouse fixture ready'))
