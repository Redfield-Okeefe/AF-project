import {galleryPageNumbers} from '../utils/gallery-pagination.js'

export default function GalleryPagination({view,onPageChange}) {
  return (
    <nav className="bnr-gallery-pagination" aria-label="Navigasi halaman galeri">
      <p className="bnr-gallery-range" role="status" aria-live="polite">
        {view.start}–{view.end} dari {view.total} foto
      </p>
      <div className="bnr-gallery-page-buttons">
        <button type="button" className="bnr-gallery-prev" disabled={!view.hasPrevious} onClick={()=>onPageChange(view.page-1)}>Sebelumnya</button>
        <div className="bnr-gallery-page-numbers">
          {galleryPageNumbers(view.page,view.maxPage).map(n=>typeof n==='number'
            ? <button key={n} type="button" className="bnr-gallery-page-number" aria-label={'Halaman '+n} aria-current={n===view.page?'page':undefined} onClick={()=>onPageChange(n)}>{n}</button>
            : <span key={n} aria-hidden="true" className="bnr-gallery-ellipsis">…</span>)}
        </div>
        <button type="button" className="bnr-gallery-next" disabled={!view.hasNext} onClick={()=>onPageChange(view.page+1)}>Berikutnya</button>
      </div>
    </nav>
  )
}
