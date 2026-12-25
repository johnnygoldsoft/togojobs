export type VerificationStatus = 'unverified' | 'verified' | 'suspect'

export type JobListing = {
  id: number
  title: string
  company: string | null
  location: string | null
  job_type: string
  category: string | null
  summary: string | null
  source_url: string
  published_at: string | null
  deadline_at: string | null
  status?: string
  verification_status?: VerificationStatus
  verified_at?: string | null
  last_seen_at?: string | null
  reports_count?: number
  source?: { id: number; name: string }
}

export type JobReportStatus = 'pending' | 'confirmed' | 'dismissed'

export type JobReport = {
  id: number
  job_listing_id: number
  user_id: number | null
  reason: string
  details: string | null
  status: JobReportStatus
  admin_note: string | null
  reviewed_at: string | null
  created_at: string
  job?: (JobListing & { source?: { id: number; name: string } }) | null
  user?: { id: number; name: string; email?: string } | null
  reviewer?: { id: number; name: string } | null
}

export type Pagination<T> = {
  data: T[]
  current_page: number
  last_page: number
  total: number
  per_page?: number
}

export type JobsResponse = {
  jobs: Pagination<JobListing>
  locations: string[]
  categories: string[]
}

export type ArticleCategory = {
  id: number
  name: string
  slug: string
  description: string | null
  sort_order?: number
  articles_count?: number
}

export type Article = {
  id: number
  title: string
  slug: string
  category: string
  category_id: number | null
  category_name?: string
  category_relation?: { id: number; name: string; slug: string } | null
  excerpt: string | null
  content: string
  cover_image: string | null
  status: 'draft' | 'scheduled' | 'published'
  is_published: boolean
  published_at: string | null
  updated_at?: string
  views_count: number
  shares_count: number
  meta_title: string | null
  meta_description: string | null
  og_image: string | null
  author?: { id: number; name: string } | null
}

export type AuthUser = {
  id: number
  name: string
  email: string
  role: 'user' | 'admin'
  cv_path: string | null
  cv_keywords: string[] | null
  preferred_category: string | null
  preferred_location: string | null
}

export type PublicSettings = Record<string, string | null>

export type AnalyticsTotals = {
  events: number
  page_views: number
  job_views: number
  job_clicks: number
  job_searches: number
  article_views: number
  article_shares: number
  unique_visitors: number
}

export type AnalyticsOverview = {
  range_days: number
  totals: AnalyticsTotals
  daily: {
    date: string
    page_views: number
    job_clicks: number
    article_views: number
    article_shares: number
  }[]
  top_jobs: { id: number; title: string; company: string | null; clicks: number }[]
  top_articles: {
    id: number
    title: string
    slug: string
    views_count: number
    shares_count: number
    status: string
  }[]
}

export type ScrapeLog = {
  id: number
  status: string
  items_found: number
  items_created: number
  error_message: string | null
  executed_at: string
  source?: { id: number; name: string }
}

export type Source = {
  id: number
  name: string
  base_url: string
  scraper_type: string
  is_active: boolean
  last_scraped_at: string | null
  job_listings_count?: number
}

export type AdminStats = {
  users_count: number
  active_jobs_count: number
  verified_jobs_count?: number
  sources_count: number
  articles_count: number
  published_articles_count: number
  categories_count: number
  pending_reports_count?: number
  sources: Source[]
  logs: ScrapeLog[]
  reports?: JobReport[]
}
