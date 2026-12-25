let siteName = 'Kekeli Emploi'

export function getSiteName(): string {
  return siteName
}

type SeoInput = {
  title: string
  description?: string | null
  url?: string
  image?: string | null
  type?: 'website' | 'article'
  jsonLd?: Record<string, unknown> | null
}

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    document.head.appendChild(el)
  }
  Object.entries(attrs).forEach(([key, value]) => el!.setAttribute(key, value))
}

export function applySeo({ title, description, url, image, type = 'website', jsonLd }: SeoInput) {
  document.title = title

  if (description) {
    upsertMeta('meta[name="description"]', { name: 'description', content: description })
  }

  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title })
  upsertMeta('meta[property="og:type"]', { property: 'og:type', content: type })
  if (description) {
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: description,
    })
  }
  if (url) {
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: url })
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: siteName })
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = url
  }
  if (image) {
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: image })
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image })
  }
  upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title })
  if (description) {
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description })
  }

  const existingLd = document.getElementById('seo-jsonld')
  if (existingLd) existingLd.remove()
  if (jsonLd) {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.id = 'seo-jsonld'
    script.textContent = JSON.stringify(jsonLd)
    document.head.appendChild(script)
  }
}

export function applyPublicSettings(settings: Record<string, string | null>) {
  siteName = (settings.site_name || '').trim() || 'Kekeli Emploi'
  document.title = settings.meta_title || `${siteName} — Emplois et stages au Togo`
  if (settings.meta_description) {
    upsertMeta('meta[name="description"]', {
      name: 'description',
      content: settings.meta_description,
    })
  }
  if (settings.og_image) {
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: settings.og_image })
  }
  if (settings.google_site_verification) {
    upsertMeta('meta[name="google-site-verification"]', {
      name: 'google-site-verification',
      content: settings.google_site_verification,
    })
  }

  // Meta Pixel (initialised once)
  if (settings.meta_pixel_id && !document.getElementById('meta-pixel-init')) {
    const script = document.createElement('script')
    script.id = 'meta-pixel-init'
    script.textContent = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${settings.meta_pixel_id}');fbq('track','PageView');`
    document.head.appendChild(script)
  }

  // Google Analytics 4 (initialised once)
  if (settings.google_analytics_id && !document.getElementById('ga4-init')) {
    const loader = document.createElement('script')
    loader.id = 'ga4-init'
    loader.async = true
    loader.src = `https://www.googletagmanager.com/gtag/js?id=${settings.google_analytics_id}`
    document.head.appendChild(loader)

    const inline = document.createElement('script')
    inline.id = 'ga4-config'
    inline.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${settings.google_analytics_id}');`
    document.head.appendChild(inline)
  }
}
