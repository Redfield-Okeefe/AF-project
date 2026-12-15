import test from 'node:test'
import assert from 'node:assert/strict'
import {confirmationPresentation} from '../src/components/confirmation-model.js'

test('destructive and cancel actions are negative',()=>{
 for(const message of ['Tarik berita dari publikasi?','Batalkan perubahan?','Hapus kelas?','Nonaktifkan akun?','Tolak pendaftaran?']){
  assert.equal(confirmationPresentation(message).positive,false)
 }
})
test('approval and publishing actions are positive',()=>{
 for(const message of ['Terima pendaftaran?','Setujui pelatih?','Aktifkan kembali pemain?','Terbitkan tagihan?','Verifikasi pembayaran?']){
  assert.equal(confirmationPresentation(message).positive,true)
 }
})
test('explicit cash confirmation and caller options override inference',()=>{
 assert.deepEqual(confirmationPresentation('Pastikan uang tunai diterima.',{title:'Konfirmasi pembayaran tunai?',positive:true}),{message:'Pastikan uang tunai diterima.',title:'Konfirmasi pembayaran tunai?',positive:true})
 assert.equal(confirmationPresentation('Aktifkan akun?',{positive:false}).positive,false)
})
test('withdrawal receives a specific title',()=>assert.equal(confirmationPresentation('Tarik berita dari publikasi?').title,'Tarik publikasi?'))
