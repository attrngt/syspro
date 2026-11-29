import { Icon } from './Icon'

export function Pagination({
  page,
  pageCount,
  total,
  pageSize,
  onPageChange,
}: {
  page: number
  pageCount: number
  total: number
  pageSize: number
  onPageChange: (page: number) => void
}) {
  if (total === 0) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-neutral-600">
      <span>
        Menampilkan <span className="font-semibold text-neutral-900">{from}</span>–
        <span className="font-semibold text-neutral-900">{to}</span> dari{' '}
        <span className="font-semibold text-neutral-900">{total}</span>
      </span>
      {pageCount > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="grid h-10 w-10 place-items-center rounded-lg border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 disabled:opacity-40"
            aria-label="Halaman sebelumnya"
          >
            <Icon name="chevronLeft" className="h-4 w-4" />
          </button>
          <span className="min-w-16 text-center text-xs font-medium">
            {page} / {pageCount}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pageCount}
            className="grid h-10 w-10 place-items-center rounded-lg border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 disabled:opacity-40"
            aria-label="Halaman berikutnya"
          >
            <Icon name="chevronRight" className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}
