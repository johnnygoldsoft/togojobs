import { useState } from 'react'
import { Check, Link2, Share2 } from 'lucide-react'

type Props = {
  url: string
  title: string
  onShare?: () => void
  compact?: boolean
}

export function ShareButtons({ url, title, onShare, compact = false }: Props) {
  const [copied, setCopied] = useState(false)
  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      onShare?.()
    } catch {
      // ignore clipboard failures
    }
  }

  const handleNative = async () => {
    if (!navigator.share) {
      await handleCopy()
      return
    }
    try {
      await navigator.share({ title, url })
      onShare?.()
    } catch {
      // user cancelled
    }
  }

  const baseClass = 'inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-soft transition hover:border-ink/30 hover:text-ink'

  if (compact) {
    return (
      <button type="button" onClick={handleNative} className={baseClass} aria-label="Partager">
        {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
        <span>{copied ? 'Lien copié' : 'Partager'}</span>
      </button>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onShare?.()}
        className={baseClass}
      >
        WhatsApp
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onShare?.()}
        className={baseClass}
      >
        LinkedIn
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onShare?.()}
        className={baseClass}
      >
        X
      </a>
      <button type="button" onClick={handleCopy} className={baseClass}>
        {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
        {copied ? 'Lien copié' : 'Copier le lien'}
      </button>
      {typeof navigator !== 'undefined' && 'share' in navigator && (
        <button type="button" onClick={handleNative} className={baseClass}>
          <Share2 className="h-3.5 w-3.5" />
          Partager
        </button>
      )}
    </div>
  )
}
