import { ChevronLeft, ChevronRight } from 'lucide-react'

type Props = {
  page: number
  lastPage: number
  onChange: (page: number) => void
}

export function Pagination({ page, lastPage, onChange }: Props) {
  if (lastPage <= 1) return null

  const pages: number[] = []
  const start = Math.max(1, page - 2)
  const end = Math.min(lastPage, page + 2)
  for (let i = start; i <= end; i++) pages.push(i)

  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="btn-secondary !px-3 !py-2"
        aria-label="Page précédente"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {start > 1 && (
        <>
          <button type="button" onClick={() => onChange(1)} className="btn-ghost !px-3 !py-2">
            1
          </button>
          {start > 2 && <span className="px-1 text-sm text-muted">…</span>}
        </>
      )}
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          aria-current={p === page ? 'page' : undefined}
          className={
            p === page
              ? 'inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-3 text-sm font-semibold text-white shadow-[0_10px_22px_-12px_rgba(11,97,83,0.9)]'
              : 'btn-ghost !px-3 !py-2'
          }
          style={p === page ? { backgroundImage: 'var(--grad-brand)' } : undefined}
        >
          {p}
        </button>
      ))}
      {end < lastPage && (
        <>
          {end < lastPage - 1 && <span className="px-1 text-sm text-muted">…</span>}
          <button type="button" onClick={() => onChange(lastPage)} className="btn-ghost !px-3 !py-2">
            {lastPage}
          </button>
        </>
      )}
      <button
        type="button"
        disabled={page >= lastPage}
        onClick={() => onChange(page + 1)}
        className="btn-secondary !px-3 !py-2"
        aria-label="Page suivante"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  )
}
