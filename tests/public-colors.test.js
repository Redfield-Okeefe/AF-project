import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const css=readFileSync(new URL('../src/styles/public-tokens.css',import.meta.url),'utf8')
const luminance=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)
const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05)
for(const theme of ['light','dark']){
 test('public '+theme+' color tokens meet text and input contrast targets',()=>{
  const block=css.match(new RegExp(":root\\[data-theme='"+theme+"'\\]\\{([^}]+)\\}"))[1]
  const t=Object.fromEntries([...block.matchAll(/--pub-([\w-]+):(#(?:[0-9a-f]{6}|[0-9a-f]{3}));?/gi)].map(([,k,v])=>[k,v.length===4?'#'+v.slice(1).split('').map(x=>x+x).join(''):v]))
  const pairs=[['text','bg',4.5],['muted','bg',4.5],['muted','surface',4.5],['muted','subtle',4.5],['accent','surface',4.5],['accent','bg',4.5],['accent','accent-soft',4.5],['display-accent','bg',3],['on-action','action',4.5],['on-action','action-hover',4.5],['control','bg',3],['control','surface',3],['control','subtle',3],['focus','bg',3],['success','success-soft',4.5],['danger','danger-soft',4.5],['warning','warning-soft',4.5],['info','info-soft',4.5],['footer-text','footer-bg',4.5],['footer-muted','footer-bg',4.5],['footer-accent','footer-bg',4.5],['footer-stripe','footer-bg',3]]
  for(const [a,b,min] of pairs)assert.ok(contrast(t[a],t[b])>=min,theme+' '+a+'/'+b+' '+contrast(t[a],t[b]).toFixed(2)+' < '+min)
 })
}
