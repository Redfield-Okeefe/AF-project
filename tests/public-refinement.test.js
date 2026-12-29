import test from 'node:test'
import assert from 'node:assert/strict'
import {resolveGallery,heroPhotos,programDetails,publicTitle,officialContacts,heroColumns,publicArticles,isPublicArticle} from '../src/utils/public-content.js'
test('owner photos replace illustrations; invalid photos never become tiles',()=>{
 const actual=[{id:1,img:'https://example.com/a.jpg',title:'A'}, {id:2,img:''}]
 const result=resolveGallery(actual,[])
 assert.equal(result.items.length,1); assert.equal(result.illustrative,false)
 assert.equal(resolveGallery([],[]).illustrative,true)
 assert.equal(resolveGallery([],[]).items.length,0)
})
test('gallery fallback uses known examples and wall is limited to unique photos',()=>{
 const sample=Array.from({length:18},(_,i)=>({id:i,img:'https://example.com/'+i+'.jpg'}))
 const result=resolveGallery([],sample)
 assert.equal(result.items.length,18); assert.equal(result.illustrative,true)
 assert.equal(heroPhotos([...sample,sample[0]],12).length,12)
 assert.equal(heroPhotos([sample[0],sample[0]],12).length,1)
})
test('only approved contact config renders and page titles are branded',()=>{
 assert.deepEqual(officialContacts({waNumber:'6281234567890',instagramUrl:'https://instagram.com/username_anda'}),[])
 assert.equal(officialContacts({waNumber:'628111222333',waMessage:'Halo',instagramUrl:'https://instagram.com/bnr.official',instagramHandle:'@bnr.official'}).length,2)
 assert.match(publicTitle('/berita/halo'),/B\.N\.R Futsal Academy/)
 assert.match(publicTitle('/'),/^Beranda/)
})
test('program derives age and sessions from the backend without inventing data',()=>{
 assert.deepEqual(programDetails({min_age_years:6,max_age_years:9,weekly_sessions:2}),['6–9 tahun','2x / minggu'])
 assert.deepEqual(programDetails({}),[])
})
test('thumbnail URL uses small illustration and preserves actual media source',()=>{
 const sample={id:'a',img:'https://images.pexels.com/photo.jpg?w=1050',pexelsId:5}
 assert.equal(heroPhotos([sample])[0].img,'https://images.pexels.com/photo.jpg?w=480')
 const original={id:'b',img:'https://example.com/media/a.jpg?w=1050'}
 assert.equal(heroPhotos([original])[0].img,original.img)
})

test('public news excludes announcements without mutating internal news',()=>{
 const source=[{id:1,kategori:' Pengumuman '},{id:2,kategori:'Prestasi'},{id:3,kategori:'PENGUMUMAN'}]
 assert.deepEqual(publicArticles(source).map(x=>x.id),[2])
 assert.equal(source.length,3)
 assert.equal(isPublicArticle(null),false)
})
test('continuous wall uses only gallery photos, all columns filled even with one photo',()=>{
 const sample=Array.from({length:12},(_,i)=>({id:i,img:'https://example.com/'+i+'.jpg'}))
 const columns=heroColumns(sample)
 assert.equal(columns.length,4);assert.ok(columns.every(c=>c.length===8))
 assert.equal(new Set(columns.flat().map(x=>x.id)).size,12)
 assert.ok(heroColumns(sample.slice(0,1)).every(c=>c.every(x=>x.id===0)))
 assert.deepEqual(heroColumns([]),[])
})
