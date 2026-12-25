import { useEffect, useState } from 'react'
import { Share2, X } from 'lucide-react'

type Article = {
  id: number
  title: string
  slug: string
  category: string
  excerpt: string | null
  content: string
  published_at: string | null
}

export function ArticlesSection({ apiBaseUrl }: { apiBaseUrl: string }) {
  const [articles, setArticles] = useState<Article[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [category, setCategory] = useState('')
  const [selected, setSelected] = useState<Article | null>(null)

  useEffect(() => {
    const params = new URLSearchParams()
    if (category) params.set('category', category)
    fetch(`${apiBaseUrl}/api/articles?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return
        setArticles(d.articles?.data ?? [])
        setCategories(d.categories ?? [])
      })
  }, [category, apiBaseUrl])

  return (
    <section className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Conseils & Carrière
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Guides pratiques pour réussir vos candidatures et entretiens au Togo.
          </p>
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {articles.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Aucun article publié pour le moment.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {articles.map((article) => (
            <article
              key={article.id}
              onClick={() => setSelected(article)}
              className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-slate-400 transition cursor-pointer flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-indigo-600 mb-2">{article.category}</p>
                <h2 className="text-base font-bold text-slate-900 mb-2">{article.title}</h2>
                {article.excerpt && (
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed mb-4">
                    {article.excerpt}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-100">
                <span>
                  {article.published_at
                    ? new Date(article.published_at).toLocaleDateString('fr-FR')
                    : ''}
                </span>
                <span className="text-slate-900 font-semibold">Lire →</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div
          onClick={() => setSelected(null)}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-indigo-600">{selected.category}</span>
              <button type="button" onClick={() => setSelected(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">{selected.title}</h2>
            <div className="text-sm text-slate-700 whitespace-pre-line leading-relaxed mb-6">
              {selected.content}
            </div>
            <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
              <Share2 className="w-4 h-4 text-slate-400" />
              <a
                href={`https://wa.me/?text=${encodeURIComponent(selected.title + ' - ' + window.location.href)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Partager sur WhatsApp
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-sky-700 hover:underline"
              >
                LinkedIn
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
