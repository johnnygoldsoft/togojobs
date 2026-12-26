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

export type ApplicationStatus =
  | 'to_apply'
  | 'applied'
  | 'follow_up'
  | 'interview'
  | 'offer'
  | 'rejected'
  | 'no_response'

export const APPLICATION_STATUSES: { value: ApplicationStatus; label: string }[] = [
  { value: 'to_apply', label: 'À postuler' },
  { value: 'applied', label: 'Candidature envoyée' },
  { value: 'follow_up', label: 'Relance prévue' },
  { value: 'interview', label: 'Entretien' },
  { value: 'offer', label: 'Offre reçue' },
  { value: 'rejected', label: 'Refus' },
  { value: 'no_response', label: 'Sans réponse' },
]

export type JobApplication = {
  id: number
  user_id?: number
  job_listing_id: number | null
  title: string
  company: string | null
  location: string | null
  source_name: string | null
  source_url: string | null
  status: ApplicationStatus
  applied_at: string | null
  next_follow_up_at: string | null
  notes: string | null
  created_at?: string
  updated_at?: string
  job?: (JobListing & { source?: { id: number; name: string } }) | null
}

export type ApplicationSummary = {
  total: number
  by_status: Record<ApplicationStatus, number>
  due_count: number
  upcoming_count: number
}

export type SavedSearchFrequency = 'daily' | 'weekly'

export type SavedSearch = {
  id: number
  label: string
  q: string | null
  job_type: string | null
  location: string | null
  category: string | null
  frequency: SavedSearchFrequency
  is_active: boolean
  last_alerted_at: string | null
  criteria_summary?: string
  matches_count?: number
  created_at?: string
}

export type MailSettings = {
  provider: 'custom' | 'gmail' | 'brevo' | 'mailgun' | 'log'
  host: string
  port: number
  username: string
  password: string
  password_set: boolean
  encryption: 'tls' | 'ssl' | 'none'
  from_address: string
  from_name: string
  presets?: Record<string, { label: string; host: string; port: number; encryption: 'tls' | 'ssl' | 'none' }>
  providers?: string[]
}

export type PreparationChecklistItem = {
  key: string
  label: string
  hint: string
}

export type CvProfile = {
  years_experience: number | null
  education: string | null
  languages: string[]
}

export type MatchDetail = {
  score: number
  matched: string[]
  matched_count: number
  keywords_count: number
}

export type PreparationDiagnostic = {
  keywords_count: number
  score: number
  matched: string[]
  missing: string[]
  matched_count: number
  missing_count: number
  cv_keywords_count: number
}

export type PreparationResponse = {
  has_cv: boolean
  diagnostic: PreparationDiagnostic
  checklist: PreparationChecklistItem[]
  letter: string
  job: {
    id: number
    title: string
    company: string | null
    location: string | null
    job_type: string
    source_url: string
    source?: { id: number; name: string } | null
  }
}

export type ObservatoryRankRow = {
  label: string
  count: number
  share: number
}

export type ObservatoryOverview = {
  generated_at: string
  thresholds: { lists: number; contracts: number }
  totals: {
    active_jobs: number
    verified_jobs: number
    companies: number
    cities: number
    sectors: number
    new_this_week: number
  }
  sectors: ObservatoryRankRow[]
  cities: ObservatoryRankRow[]
  contracts: ObservatoryRankRow[]
  top_recruiters: ObservatoryRankRow[]
  monthly: { month: string; label: string; count: number }[]
  trend: { current_month: number; previous_month: number }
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
  cv_profile?: CvProfile | null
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
  report_submitted?: number
  application_created?: number
  application_status_changed?: number
  saved_search_created?: number
  alert_email_sent?: number
  preparation_viewed?: number
  observatory_view?: number
}

export type AnalyticsFunnel = {
  job_views: number
  job_clicks: number
  applications: number
  interviews_or_offers: number
  interview_events: number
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
    applications?: number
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
  funnel?: AnalyticsFunnel
  application_statuses?: {
    period: Record<ApplicationStatus, number>
    all_time: Record<ApplicationStatus, number>
  }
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
