import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { formatDateShort, toDateTimeLocal } from '../../lib/format'
import { getSiteName } from '../../lib/seo'
import type { Article, ArticleCategory } from '../../lib/types'

type ArticleForm = {
  title: string
  slug: string
  category_id: string
  status: 'draft' | 'scheduled' | 'published'
  published_at: string
  excerpt: string
  content: string
  cover_image: string
  meta_title: string
  meta_description: string
  og_image: string
}

const emptyForm: ArticleForm = {
  title: '',
  slug: '',
  category_id: '',
  status: 'draft',
  published_at: '',
  excerpt: '',
  content: '',
  cover_image: '',
  meta_title: '',
  meta_description: '',
  og_image: '',
}

const statusLabels: Record<string, string> = {
  draft: 'Brouillon',
  scheduled: 'Programmé',
  published: 'Publié',
}

export function AdminArticles() {
  const [articles, setArticles] = useState<Article[]>([])
  const [categories, setCategories] = useState<ArticleCategory[]>([])
  const [form, setForm] = useState<ArticleForm>(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const load = () => {
    api<{ articles: Article[]; categories: ArticleCategory[] }>('/api/admin/articles')
      .then((res) => {
        setArticles(res.articles ?? [])
        setCategories(res.categories ?? [])
      })
      .catch(() => setError('Impossible de charger les articles.'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const startEdit = (article: Article) => {
    setEditingId(article.id)
    setForm({
      title: article.title,
      slug: article.slug,
      category_id: String(article.category_id ?? article.category_relation?.id ?? ''),
      status: article.status,
      published_at: toDateTimeLocal(article.published_at),
      excerpt: article.excerpt ?? '',
      content: article.content,
      cover_image: article.cover_image ?? '',
      meta_title: article.meta_title ?? '',
      meta_description: article.meta_description ?? '',
      og_image: article.og_image ?? '',
    })
    setMessage(null)
    setError(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setMessage(null)

    const payload = {
      title: form.title,
      slug: form.slug.trim() || null,
      category_id: form.category_id ? Number(form.category_id) : null,
      status: form.status,
      published_at: form.published_at || null,
      excerpt: form.excerpt || null,
      content: form.content,
      cover_image: form.cover_image.trim() || null,
      meta_title: form.meta_title || null,
      meta_description: form.meta_description || null,
      og_image: form.og_image.trim() || null,
    }

    try {
      if (editingId) {
        await api(`/api/admin/articles/${editingId}`, { method: 'PUT', body: payload })
        setMessage('Article mis à jour.')
      } else {
        await api('/api/admin/articles', { method: 'POST', body: payload })
        setMessage('Article créé.')
      }
      resetForm()
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’enregistrement.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (article: Article) => {
    if (!window.confirm(`Supprimer l’article « ${article.title} » ?`)) return
    try {
      await api(`/api/admin/articles/${article.id}`, { method: 'DELETE' })
      if (editingId === article.id) resetForm()
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la suppression.')
    }
  }

  const setField = <K extends keyof ArticleForm>(key: K, value: ArticleForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <div>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">Articles</h1>
          <p className="mt-2 text-sm text-muted">
            Rédigez, programmez et suivez les performances de vos contenus.
          </p>
        </div>
        {editingId && (
          <button type="button" onClick={resetForm} className="btn-secondary !py-2 text-sm">
            Annuler la modification
          </button>
        )}
      </div>

      {message && <p className="mt-5 rounded-lg bg-accent-soft p-3 text-sm text-accent">{message}</p>}
      {error && <p className="mt-5 rounded-lg bg-danger/5 p-3 text-sm text-danger">{error}</p>}

      <form onSubmit={submit} className="card mt-6 p-6">
        <h2 className="font-display text-lg font-bold text-ink">
          {editingId ? 'Modifier l’article' : 'Nouvel article'}
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <label htmlFor="art-title" className="label">
              Titre
            </label>
            <input
              id="art-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              className="input"
              placeholder="Comment réussir son entretien d’embauche"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="art-slug" className="label">
              Slug (optionnel)
            </label>
            <input
              id="art-slug"
              type="text"
              value={form.slug}
              onChange={(e) => setField('slug', e.target.value)}
              className="input"
              placeholder="genere automatiquement"
            />
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="art-category" className="label">
              Catégorie
            </label>
            <select
              id="art-category"
              value={form.category_id}
              onChange={(e) => setField('category_id', e.target.value)}
              className="input"
            >
              <option value="">Sans catégorie</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="art-status" className="label">
              Statut
            </label>
            <select
              id="art-status"
              value={form.status}
              onChange={(e) => setField('status', e.target.value as ArticleForm['status'])}
              className="input"
            >
              <option value="draft">Brouillon</option>
              <option value="scheduled">Programmé</option>
              <option value="published">Publié</option>
            </select>
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="art-date" className="label">
              Date de publication
            </label>
            <input
              id="art-date"
              type="datetime-local"
              value={form.published_at}
              onChange={(e) => setField('published_at', e.target.value)}
              className="input"
            />
          </div>

          <div className="sm:col-span-12">
            <label htmlFor="art-excerpt" className="label">
              Extrait
            </label>
            <textarea
              id="art-excerpt"
              rows={2}
              value={form.excerpt}
              onChange={(e) => setField('excerpt', e.target.value)}
              className="input resize-y"
              placeholder="Résumé affiché dans les listes et les réseaux sociaux."
            />
          </div>

          <div className="sm:col-span-12">
            <label htmlFor="art-content" className="label">
              Contenu (Markdown)
            </label>
            <textarea
              id="art-content"
              required
              rows={12}
              value={form.content}
              onChange={(e) => setField('content', e.target.value)}
              className="input resize-y font-mono text-[13px] leading-6"
              placeholder={'## Un titre\n\nUn paragraphe avec du **texte en gras**.\n\n- Un point\n- Un autre point'}
            />
          </div>

          <div className="sm:col-span-12">
            <label htmlFor="art-cover" className="label">
              Image de couverture (URL)
            </label>
            <input
              id="art-cover"
              type="url"
              value={form.cover_image}
              onChange={(e) => setField('cover_image', e.target.value)}
              className="input"
              placeholder="https://…"
            />
          </div>
        </div>

        <div className="mt-8 border-t border-line pt-5">
          <h3 className="font-display text-base font-bold text-ink">SEO de l’article</h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="art-meta-title" className="label">
                Meta title
              </label>
              <input
                id="art-meta-title"
                type="text"
                value={form.meta_title}
                onChange={(e) => setField('meta_title', e.target.value)}
                className="input"
                placeholder={form.title || 'Titre pour les moteurs de recherche'}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="art-meta-desc" className="label">
                Meta description
              </label>
              <textarea
                id="art-meta-desc"
                rows={2}
                value={form.meta_description}
                onChange={(e) => setField('meta_description', e.target.value)}
                className="input resize-y"
                placeholder="Description affichée dans les résultats Google (160 caractères conseillés)."
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="art-og" className="label">
                Image de partage (Open Graph, URL)
              </label>
              <input
                id="art-og"
                type="url"
                value={form.og_image}
                onChange={(e) => setField('og_image', e.target.value)}
                className="input"
                placeholder="https://…"
              />
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-line bg-paper p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Aperçu Google</p>
            <p className="mt-2 truncate text-sm text-accent">
              {form.meta_title || `${form.title || 'Titre de l’article'} | ${getSiteName()}`}
            </p>
            <p className="mt-0.5 truncate text-xs text-success">
              kekeliemploi.tg/conseils/{form.slug || 'slug-de-larticle'}
            </p>
            <p className="mt-1 line-clamp-2 text-sm text-ink-soft">
              {form.meta_description || form.excerpt || 'La description de votre article apparaîtra ici.'}
            </p>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Enregistrement…' : editingId ? 'Mettre à jour l’article' : 'Créer l’article'}
          </button>
          <button type="button" onClick={resetForm} className="btn-secondary">
            Réinitialiser
          </button>
        </div>
      </form>

      <div className="card mt-6 overflow-hidden">
        <div className="border-b border-line p-5">
          <h2 className="font-display text-lg font-bold text-ink">Tous les articles</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Titre</th>
                <th className="px-3 py-3 font-semibold">Catégorie</th>
                <th className="px-3 py-3 font-semibold">Statut</th>
                <th className="px-3 py-3 font-semibold">Vues</th>
                <th className="px-3 py-3 font-semibold">Partages</th>
                <th className="px-3 py-3 font-semibold">Date</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!loading && articles.map((article) => (
                <tr key={article.id}>
                  <td className="max-w-xs px-5 py-3">
                    <p className="truncate font-semibold text-ink">{article.title}</p>
                    <p className="truncate text-xs text-muted">/conseils/{article.slug}</p>
                  </td>
                  <td className="px-3 py-3 text-ink-soft">{article.category_name || article.category}</td>
                  <td className={`px-3 py-3 text-xs font-semibold ${
                    article.status === 'published' ? 'text-success' : 'text-muted'
                  }`}>
                    {statusLabels[article.status] || article.status}
                  </td>
                  <td className="px-3 py-3 text-ink-soft">{article.views_count}</td>
                  <td className="px-3 py-3 text-ink-soft">{article.shares_count}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs text-muted">
                    {formatDateShort(article.published_at)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(article)}
                        className="btn-secondary !px-2.5 !py-1.5 text-xs"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(article)}
                        className="btn-ghost !px-2 !py-1.5 text-xs text-danger hover:bg-danger/5 hover:text-danger"
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && articles.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-muted">
                    Aucun article pour le moment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
