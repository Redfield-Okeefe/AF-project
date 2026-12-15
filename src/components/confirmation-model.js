// Keep intent explicit when a caller provides it; infer only familiar action verbs.
export function confirmationPresentation(message, options={}){
 const text=String(message);
 const positive=options.positive??/^(Aktifkan|Terbitkan|Verifikasi|Setujui|Terima|Catat|Konfirmasi pembayaran|Pindahkan|Tugaskan)/i.test(text.trim());
 const titles=[
 [/^Tarik/i,'Tarik publikasi?'],[/^Batalkan/i,'Batalkan tindakan?'],[/^Tutup formulir/i,'Batalkan perubahan?'],
 [/^Hapus/i,'Hapus data?'],[/^Nonaktifkan/i,'Nonaktifkan akun?'],[/^Aktifkan/i,'Aktifkan kembali?'],
 [/^Tolak/i,'Tolak tindakan?'],[/^Terbitkan/i,'Terbitkan data?'],[/^Setujui|^Terima/i,'Setujui pendaftaran?']
 ];
 return {message:text,title:options.title||titles.find(([pattern])=>pattern.test(text.trim()))?.[1]||'Konfirmasi tindakan',positive};
}
