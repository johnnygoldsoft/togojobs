export function formatDate(value: string | null | undefined, withTime = false): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

export function formatDateShort(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/[#>*_`\-\[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function readingTime(markdown: string): number {
  const words = stripMarkdown(markdown).split(' ').filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

export function toDateTimeLocal(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function daysLeft(deadline: string | null | undefined): number | null {
  if (!deadline) return null
  const diff = new Date(deadline).getTime() - Date.now()
  if (Number.isNaN(diff)) return null
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}
