import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Pagination } from '../components/Pagination'
import { api } from '../lib/api'
import { applySeo, getSiteName } from '../lib/seo'
import { formatDateShort, readingTime } from '../lib/format'
import type { Article, ArticleCategory, Pagination as PaginationType } from '../lib/types'

export function Articles() {
  const [searchParams, setSearchParams] = useSearchParams()
  const category = searchParams.get('category') ?? ''
  const q = searchParams.get('q') ?? ''
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const [qInput, setQInput] = useState(q)
  const [articles, setArticles] = useState<Article[]>([])
  const [meta, setMeta] = useState({ currentPage: 1, lastPage: 1, total: 0 })
  const [categories, setCategories] = useState<ArticleCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => setQInput(q), [q])

  useEffect(() => {
    applySeo({
      title: `Conseils carrière et emploi au Togo — ${getSiteName()}`,
      description:
        'Guides pratiques pour rédiger votre CV, réussir vos entretiens et décrocher un stage ou un emploi au Togo.',
      url: window.location.href,
    })
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    const params = new URLSearchParams()
    if (category) params.set('category', category)
    if (q) params.set('q', q)
    params.set('page', String(page))

    api<{ articles: PaginationType<Article>; categories: ArticleCategory[] }>(
      `/api/articles?${params.toString()}`
    )
      .then((res) => {
        if (!active) return
        setArticles(res.articles.data ?? [])
        setCategories(res.categories ?? [])
        setMeta({
          currentPage: res.articles.current_page,
          lastPage: res.articles.last_page,
          total: res.articles.total,
        })
      })
      .catch(() => {
        if (active) setError('Impossible de charger les articles pour le moment.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [category, q, page])

  const updateParams = (updates: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === '') next.delete(key)
      else next.set(key, value)
    })
    if (resetPage) next.delete('page')
    setSearchParams(next)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    updateParams({ q: qInput.trim() || null })
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Ressources</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Conseils & carrière
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            Des guides concrets pour réussir vos candidatures, vos entretiens et votre évolution
            professionnelle au Togo.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder="Rechercher un article…"
              className="input !pl-10"
              aria-label="Rechercher un article"
            />
          </div>
          <button type="submit" className="btn-primary">
            OK
          </button>
        </form>
      </div>

      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-1 border-b border-line">
        <button
          type="button"
          onClick={() => updateParams({ category: null })}
          className={`border-b-2 pb-2 text-sm font-medium transition ${
            !category ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          Tous les articles
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => updateParams({ category: cat.slug })}
            className={`border-b-2 pb-2 text-sm font-medium transition ${
              category === cat.slug ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {cat.name}
            {typeof cat.articles_count === 'number' && (
              <span className="ml-1.5 text-xs text-muted">({cat.articles_count})</span>
            )}
          </button>
        ))}
      </div>

      {error && <p className="card mt-6 p-5 text-sm text-danger">{error}</p>}

      <div className="mt-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="card h-52 animate-pulse bg-black/[0.02]" />
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="font-medium text-ink">Aucun article trouvé.</p>
            <button
              type="button"
              onClick={() => setSearchParams(new URLSearchParams())}
              className="mt-3 text-sm font-semibold text-accent hover:underline"
            >
              Réinitialiser la recherche
            </button>
          </div>
        ) : (
          <>
            <p className="mb-5 text-sm text-muted">
              {meta.total} article{meta.total > 1 ? 's' : ''}
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {articles.map((article) => (
                <article key={article.id} className="card flex flex-col p-5 transition hover:border-line-strong">
                  <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                    {article.category_name || article.category}
                  </p>
                  <h2 className="mt-2 font-display text-lg font-bold leading-snug text-ink">
                    <Link to={`/conseils/${article.slug}`} className="hover:text-accent">
                      {article.title}
                    </Link>
                  </h2>
                  {article.excerpt && (
                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-ink-soft">
                      {article.excerpt}
                    </p>
                  )}
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
                    <span>{formatDateShort(article.published_at)}</span>
                    <span>{readingTime(article.content)} min de lecture</span>
                  </div>
                </article>
              ))}
            </div>
            <Pagination
              page={meta.currentPage}
              lastPage={meta.lastPage}
              onChange={(p) => updateParams({ page: String(p) }, false)}
            />
          </>
        )}
      </div>
    </div>
  )
}
