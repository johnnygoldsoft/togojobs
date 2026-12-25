import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import type { ArticleCategory } from '../../lib/types'

export function AdminCategories() {
  const [categories, setCategories] = useState<ArticleCategory[]>([])
  const [editingId, setEditingId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [sortOrder, setSortOrder] = useState('0')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = () => {
    api<{ categories: ArticleCategory[] }>('/api/article-categories')
      .then((res) => setCategories(res.categories ?? []))
      .catch(() => setError('Impossible de charger les catégories.'))
  }

  useEffect(load, [])

  const reset = () => {
    setEditingId(null)
    setName('')
    setSlug('')
    setDescription('')
    setSortOrder('0')
  }

  const startEdit = (cat: ArticleCategory) => {
    setEditingId(cat.id)
    setName(cat.name)
    setSlug(cat.slug)
    setDescription(cat.description ?? '')
    setSortOrder(String(cat.sort_order ?? 0))
    setMessage(null)
    setError(null)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    setError(null)
    const payload = {
      name,
      slug: slug.trim() || null,
      description: description || null,
      sort_order: Number(sortOrder) || 0,
    }
    try {
      if (editingId) {
        await api(`/api/admin/article-categories/${editingId}`, { method: 'PUT', body: payload })
        setMessage('Catégorie mise à jour.')
      } else {
        await api('/api/admin/article-categories', { method: 'POST', body: payload })
        setMessage('Catégorie créée.')
      }
      reset()
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’enregistrement.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (cat: ArticleCategory) => {
    if (!window.confirm(`Supprimer la catégorie « ${cat.name} » ? Les articles associés seront conservés sans catégorie.`)) return
    try {
      await api(`/api/admin/article-categories/${cat.id}`, { method: 'DELETE' })
      if (editingId === cat.id) reset()
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la suppression.')
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">Catégories</h1>
      <p className="mt-2 text-sm text-muted">
        Organisez les conseils par thématique. Les catégories alimentent le blog et les filtres publics.
      </p>

      {message && <p className="mt-5 rounded-lg bg-accent-soft p-3 text-sm text-accent">{message}</p>}
      {error && <p className="mt-5 rounded-lg bg-danger/5 p-3 text-sm text-danger">{error}</p>}

      <form onSubmit={submit} className="card mt-6 grid grid-cols-1 gap-4 p-6 sm:grid-cols-12">
        <div className="sm:col-span-4">
          <label htmlFor="cat-name" className="label">
            Nom
          </label>
          <input
            id="cat-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
            placeholder="Conseils CV"
          />
        </div>
        <div className="sm:col-span-3">
          <label htmlFor="cat-slug" className="label">
            Slug (optionnel)
          </label>
          <input
            id="cat-slug"
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="input"
            placeholder="conseils-cv"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="cat-order" className="label">
            Ordre
          </label>
          <input
            id="cat-order"
            type="number"
            min={0}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="input"
          />
        </div>
        <div className="sm:col-span-12">
          <label htmlFor="cat-desc" className="label">
            Description
          </label>
          <input
            id="cat-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input"
            placeholder="Rédiger et adapter un CV qui retient l’attention."
          />
        </div>
        <div className="flex flex-wrap gap-3 sm:col-span-12">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Enregistrement…' : editingId ? 'Mettre à jour' : 'Créer la catégorie'}
          </button>
          {editingId && (
            <button type="button" onClick={reset} className="btn-secondary">
              Annuler
            </button>
          )}
        </div>
      </form>

      <div className="card mt-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Nom</th>
                <th className="px-3 py-3 font-semibold">Slug</th>
                <th className="px-3 py-3 font-semibold">Description</th>
                <th className="px-3 py-3 font-semibold">Articles</th>
                <th className="px-3 py-3 font-semibold">Ordre</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td className="px-5 py-3 font-semibold text-ink">{cat.name}</td>
                  <td className="px-3 py-3 font-mono text-xs text-muted">{cat.slug}</td>
                  <td className="max-w-sm px-3 py-3 text-ink-soft">{cat.description || '—'}</td>
                  <td className="px-3 py-3 text-ink-soft">{cat.articles_count ?? 0}</td>
                  <td className="px-3 py-3 text-ink-soft">{cat.sort_order ?? 0}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        className="btn-secondary !px-2.5 !py-1.5 text-xs"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(cat)}
                        className="btn-ghost !px-2 !py-1.5 text-xs text-danger hover:bg-danger/5 hover:text-danger"
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {categories.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-sm text-muted">
                    Aucune catégorie pour le moment.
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
