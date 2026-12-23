import {test} from 'node:test'
import assert from 'node:assert/strict'
import {thumbnailUrl,thumbnailSrcSet} from '../src/utils/responsive-image.js'
test('gallery thumbnails preserve originals and transform only known unsigned CDN URLs',()=>{
 const pexels='https://images.pexels.com/photos/123/photo.jpeg?auto=compress&w=1050'
 assert.equal(new URL(thumbnailUrl(pexels,360)).searchParams.get('w'),'360')
 assert.match(thumbnailSrcSet(pexels),/360w.*640w/)
 const cloud='https://res.cloudinary.com/bnr/image/upload/bnr-academy/gallery/a123.jpg'
 assert.equal(thumbnailUrl(cloud,640),'https://res.cloudinary.com/bnr/image/upload/f_auto,q_auto,c_limit,w_640/bnr-academy/gallery/a123.jpg')
 for(const path of ['/media/files/a.jpg','https://site.example/image.jpg','data:image/png;base64,AA','https://res.cloudinary.com/bnr/image/upload/s--x--/a.jpg','https://res.cloudinary.com/bnr/image/upload/bnr/a.jpg?token=test']){
  assert.equal(thumbnailUrl(path,360),path);assert.equal(thumbnailSrcSet(path),undefined)
 }
})
