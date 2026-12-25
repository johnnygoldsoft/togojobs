import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ShareButtons } from '../components/ShareButtons'
import { api } from '../lib/api'
import { applySeo, getSiteName } from '../lib/seo'
import { formatDate, formatDateShort, readingTime } from '../lib/format'
import { renderMarkdown } from '../lib/markdown'
import type { Article } from '../lib/types'

export function ArticleDetail() {
  const { slug } = useParams()
  const [article, setArticle] = useState<Article | null>(null)
  const [related, setRelated] = useState<Article[]>([])
  const [shares, setShares] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    api<{ article: Article; related: Article[] }>(`/api/articles/${slug}`)
      .then((res) => {
        if (!active) return
        setArticle(res.article)
        setRelated(res.related ?? [])
        setShares(res.article.shares_count ?? 0)
        applySeo({
          title: `${res.article.meta_title || res.article.title} | ${getSiteName()}`,
          description: res.article.meta_description || res.article.excerpt,
          url: window.location.href,
          image: res.article.og_image || res.article.cover_image,
          type: 'article',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: res.article.title,
            description: res.article.excerpt || res.article.meta_description || undefined,
            datePublished: res.article.published_at || undefined,
            dateModified: res.article.updated_at || res.article.published_at || undefined,
            author: res.article.author ? { '@type': 'Person', name: res.article.author.name } : undefined,
            image: res.article.og_image || res.article.cover_image || undefined,
          },
        })
      })
      .catch(() => {
        if (active) setError('Cet article est introuvable ou n’a pas encore été publié.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [slug])

  const handleShare = async () => {
    if (!article) return
    try {
      const res = await api<{ shares_count: number }>(`/api/articles/${article.slug}/share`, {
        method: 'POST',
      })
      setShares(res.shares_count)
    } catch {
      // sharing still works even if counter fails
    }
  }

  if (loading) {
    return (
      <div className="container-page py-14">
        <div className="card h-96 animate-pulse bg-black/[0.02]" />
      </div>
    )
  }

  if (error || !article) {
    return (
      <div className="container-page py-20 text-center">
        <p className="font-display text-xl font-bold text-ink">{error || 'Article introuvable.'}</p>
        <Link to="/conseils" className="btn-primary mt-5">
          Retour aux conseils
        </Link>
      </div>
    )
  }

  const shareUrl = `${window.location.origin}/conseils/${article.slug}`

  return (
    <div className="container-page py-10 sm:py-14">
      <Link to="/conseils" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Tous les conseils
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <article className="lg:col-span-8">
          <div className="card p-6 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              {article.category_name || article.category}
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
              {article.title}
            </h1>
            {article.excerpt && (
              <p className="mt-4 text-base leading-7 text-muted">{article.excerpt}</p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line pb-5 text-sm text-muted">
              {article.author?.name && <span>Par {article.author.name}</span>}
              <span>{formatDate(article.published_at)}</span>
              <span>{readingTime(article.content)} min de lecture</span>
              <span>{article.views_count} vue{article.views_count > 1 ? 's' : ''}</span>
            </div>

            {article.cover_image && (
              <img
                src={article.cover_image}
                alt={article.title}
                className="mt-6 aspect-[16/8] w-full rounded-lg object-cover"
                loading="lazy"
              />
            )}

            <div
              className="prose-article mt-8"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(article.content) }}
            />

            <div className="mt-10 border-t border-line pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-ink">Partager cet article</h2>
                <span className="text-xs text-muted">
                  {shares} partage{shares > 1 ? 's' : ''}
                </span>
              </div>
              <div className="mt-3">
                <ShareButtons url={shareUrl} title={article.title} onShare={handleShare} />
              </div>
            </div>
          </div>
        </article>

        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-6">
            {related.length > 0 && (
              <div className="card p-5">
                <p className="label">À lire aussi</p>
                <ul className="divide-y divide-line">
                  {related.map((item) => (
                    <li key={item.id} className="py-3 first:pt-1 last:pb-0">
                      <Link
                        to={`/conseils/${item.slug}`}
                        className="font-display text-sm font-bold leading-snug text-ink hover:text-accent"
                      >
                        {item.title}
                      </Link>
                      <p className="mt-1 text-xs text-muted">
                        {item.category_name || item.category} · {formatDateShort(item.published_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-xl bg-ink p-6 text-white">
              <p className="font-display text-lg font-bold">Prêt à postuler ?</p>
              <p className="mt-2 text-sm leading-6 text-white/70">
                Consultez les offres d’emploi et de stages actuellement ouvertes au Togo.
              </p>
              <Link
                to="/offres"
                className="mt-4 inline-flex items-center justify-center rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-white/90"
              >
                Voir les offres
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
