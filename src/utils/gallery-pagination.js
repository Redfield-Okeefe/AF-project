// The public media API already provides a bounded, newest-first collection.
export const GALLERY_PAGE_SIZES = Object.freeze([12, 24, 48])

export function galleryPage(items, requestedPage, requestedSize) {
  const size = GALLERY_PAGE_SIZES.includes(requestedSize) ? requestedSize : GALLERY_PAGE_SIZES[0]
  const total = items.length
  const maxPage = Math.max(1, Math.ceil(total / size))
  const page = Math.max(1, Math.min(maxPage, Number.isFinite(requestedPage) ? Math.trunc(requestedPage) : 1))
  const offset = (page - 1) * size
  const visible = items.slice(offset, offset + size)
  return {
    items: visible, page, size, total, maxPage,
    start: visible.length ? offset + 1 : 0,
    end: offset + visible.length,
    hasPrevious: page > 1,
    hasNext: page < maxPage
  }
}

export function galleryPageNumbers(page, maxPage) {
  if (maxPage <= 5) return Array.from({ length: maxPage }, (_,i) => i+1)
  const first = Math.max(1, Math.min(page-1, maxPage-2))
  const numbers = Array.from({length:3}, (_,i)=>first+i)
  if (numbers[0] > 1) numbers.unshift(1, ...(numbers[0] > 2 ? ['start-gap'] : []))
  if (numbers.at(-1) < maxPage) numbers.push(...(numbers.at(-1) < maxPage-1 ? ['end-gap'] : []), maxPage)
  return numbers
}
