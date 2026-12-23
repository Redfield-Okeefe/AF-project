import test from 'node:test'
import assert from 'node:assert/strict'
import {galleryPage, galleryPageNumbers, GALLERY_PAGE_SIZES} from '../src/utils/gallery-pagination.js'

const photos=Array.from({length:80},(_,i)=>({id:'photo-'+(i+1)}))
test('gallery defaults to 12 photos, keeping the server order and exact range',()=>{
  assert.deepEqual(GALLERY_PAGE_SIZES,[12,24,48])
  const page=galleryPage(photos,1,12)
  assert.deepEqual(page.items,photos.slice(0,12))
  assert.deepEqual([page.start,page.end,page.total,page.page,page.maxPage],[1,12,80,1,7])
  assert.equal(page.hasPrevious,false);assert.equal(page.hasNext,true)
})
test('last page shows only the remaining photos and clamps out-of-range page',()=>{
  const page=galleryPage(photos,10,12)
  assert.deepEqual(page.items,photos.slice(72))
  assert.deepEqual([page.start,page.end,page.page,page.maxPage],[73,80,7,7])
  assert.equal(page.hasPrevious,true);assert.equal(page.hasNext,false)
  const shrunk=galleryPage(photos.slice(0,15),page.page,12)
  assert.deepEqual([shrunk.page,shrunk.start,shrunk.end],[2,13,15])
  assert.equal(galleryPage(photos,-5,12).page,1)
})
test('page size options and an empty collection have safe bounds',()=>{
  assert.deepEqual(galleryPage(photos,2,24).items,photos.slice(24,48))
  assert.deepEqual(galleryPage(photos,2,48).items,photos.slice(48,80))
  assert.equal(galleryPage(photos,1,99).size,12)
  const empty=galleryPage([],9,12)
  assert.deepEqual([empty.items.length,empty.start,empty.end,empty.total,empty.page,empty.maxPage],[0,0,0,0,1,1])
  assert.equal(empty.hasNext,false);assert.equal(empty.hasPrevious,false)
})
test('page numbers include first/last and the current page without a long row',()=>{
  assert.deepEqual(galleryPageNumbers(1,1),[1])
  assert.deepEqual(galleryPageNumbers(1,3),[1,2,3])
  assert.deepEqual(galleryPageNumbers(1,7),[1,2,3,'end-gap',7])
  assert.deepEqual(galleryPageNumbers(4,7),[1,'start-gap',3,4,5,'end-gap',7])
  assert.deepEqual(galleryPageNumbers(7,7),[1,'start-gap',5,6,7])
})
