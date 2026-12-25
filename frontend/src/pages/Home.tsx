import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  Bell,
  Briefcase,
  Check,
  FileText,
  Flag,
  Layers,
  ListChecks,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { JobCard } from '../components/JobCard'
import { Counter, Reveal, Stagger, StaggerItem } from '../components/motion'
import { api, trackEvent } from '../lib/api'
import { applySeo, getSiteName } from '../lib/seo'
import { formatDateShort, readingTime } from '../lib/format'
import type {
  Article,
  ArticleCategory,
  JobsResponse,
  ObservatoryOverview,
  ObservatoryRankRow,
  Pagination,
} from '../lib/types'

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

const steps = [
  {
    icon: Search,
    title: 'Trouvez l’offre',
    text: 'Recherchez parmi les offres d’emploi et de stages collectées au Togo, par métier, contrat, ville ou domaine.',
    link: '/offres',
    linkLabel: 'Explorer les offres',
    iconBg: 'bg-gradient-to-br from-accent to-teal',
  },
  {
    icon: ListChecks,
    title: 'Postulez et suivez',
    text: 'Ajoutez une candidature en un clic depuis une offre, ou manuellement. Suivez chaque étape et vos relances.',
    link: '/profil?tab=suivi',
    linkLabel: 'Ouvrir mon suivi',
    iconBg: 'bg-gradient-to-br from-teal to-lime',
  },
  {
    icon: Bell,
    title: 'Recevez vos alertes',
    text: 'Enregistrez vos recherches pour recevoir par e-mail les nouvelles offres qui vous correspondent.',
    link: '/offres',
    linkLabel: 'Créer une alerte',
    iconBg: 'bg-gradient-to-br from-gold to-gold-bright',
  },
  {
    icon: FileText,
    title: 'Préparez l’entretien',
    text: 'Comparez votre CV aux mots-clés de l’offre, cochez votre checklist et adaptez un modèle de lettre.',
    link: '/profil?tab=preparation',
    linkLabel: 'Préparer ma candidature',
    iconBg: 'bg-gradient-to-br from-ink to-teal',
  },
]

const pipeline = [
  { label: 'Offre trouvée', meta: 'Aujourd’hui', done: true },
  { label: 'Candidature envoyée', meta: 'Hier', done: true },
  { label: 'Relance programmée', meta: 'Dans 3 jours', done: true },
  { label: 'Entretien', meta: 'À préparer', done: false },
]

const trustPoints = [
  {
    icon: ShieldCheck,
    title: 'Annonces vérifiées',
    text: 'Statut de vérification lisible sur chaque fiche et signalement en un clic.',
  },
  {
    icon: Flag,
    title: 'Offres douteuses signalées',
    text: 'Frais de dossier, faux recruteur ? L’équipe examine chaque signalement.',
  },
]

export function Home() {
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const [jobsData, setJobsData] = useState<JobsResponse | null>(null)
  const [articles, setArticles] = useState<Article[]>([])
  const [articleCategories, setArticleCategories] = useState<ArticleCategory[]>([])
  const [observatory, setObservatory] = useState<ObservatoryOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    const siteName = getSiteName()
    applySeo({
      title: `${siteName} — Offres d’emploi et de stages au Togo`,
      description:
        'Trouvez votre prochain emploi ou stage au Togo, suivez vos candidatures, recevez des alertes e-mail et préparez vos entretiens.',
      url: window.location.origin,
    })

    Promise.all([
      api<JobsResponse>('/api/jobs?page=1'),
      api<{ articles: Pagination<Article>; categories: ArticleCategory[] }>('/api/articles?page=1'),
      api<ObservatoryOverview>('/api/observatory').catch(() => null),
    ])
      .then(([jobsRes, articlesRes, obsRes]) => {
        setJobsData(jobsRes)
        setArticles(articlesRes.articles.data ?? [])
        setArticleCategories(articlesRes.categories ?? [])
        setObservatory(obsRes)
      })
      .catch(() => setError('Impossible de charger les données pour le moment.'))
      .finally(() => setLoading(false))
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (q) trackEvent('job_search', { metadata: { q } })
    navigate(q ? `/offres?q=${encodeURIComponent(q)}` : '/offres')
  }

  const jobCategories = jobsData?.categories ?? []
  const locations = jobsData?.locations ?? []
  const totalJobs = jobsData?.jobs.total ?? 0
  const siteName = getSiteName()
  const latestJob = jobsData?.jobs.data[0] ?? null

  const obsPanels: {
    title: string
    icon: typeof BarChart3
    rows: ObservatoryRankRow[]
    bar: string
  }[] = [
    {
      title: 'Secteurs',
      icon: BarChart3,
      rows: observatory?.sectors ?? [],
      bar: 'bg-gradient-to-r from-teal to-lime',
    },
    {
      title: 'Villes',
      icon: MapPin,
      rows: observatory?.cities ?? [],
      bar: 'bg-gradient-to-r from-gold-bright to-gold',
    },
    {
      title: 'Contrats',
      icon: TrendingUp,
      rows: observatory?.contracts ?? [],
      bar: 'bg-gradient-to-r from-white/80 to-white/35',
    },
  ]

  const hasObsData = obsPanels.some((panel) => panel.rows.length > 0)

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-night-mesh text-white">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="aurora-blob -left-24 top-8 h-80 w-80"
            style={{ background: 'radial-gradient(circle, rgba(14,156,138,0.8), transparent 65%)' }}
          />
          <div
            className="aurora-blob -right-10 top-0 h-96 w-96"
            style={{
              background: 'radial-gradient(circle, rgba(196,134,15,0.48), transparent 65%)',
              animationDelay: '-5s',
            }}
          />
          <div
            className="aurora-blob bottom-0 left-1/3 h-72 w-72"
            style={{
              background: 'radial-gradient(circle, rgba(134,207,104,0.4), transparent 65%)',
              animationDelay: '-9s',
            }}
          />
          <div className="absolute inset-0 bg-grid" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-night/20 to-night" />
        </div>

        <div className="container-page relative pb-28 pt-14 sm:pb-32 sm:pt-20 lg:pt-24">
          <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: EASE }}
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-semibold text-lime backdrop-blur">
                  <Sparkles className="h-3.5 w-3.5" />
                  Emplois & stages au Togo · De la recherche à l’entretien
                </span>
              </motion.div>

              <motion.h1
                initial={reduceMotion ? false : { opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.08, ease: EASE }}
                className="mt-6 font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.55rem]"
              >
                Votre prochain poste,
                <br />
                du premier clic{' '}
                <span className="font-serif text-[1.08em] font-normal italic text-gradient-light">
                  à l’entretien.
                </span>
              </motion.h1>

              <motion.p
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.16, ease: EASE }}
                className="mt-5 max-w-2xl text-base leading-7 text-white/70 sm:text-lg"
              >
                {siteName} rassemble les offres d’emploi et de stages collectées au Togo, puis vous
                accompagne pour postuler : suivi de candidatures, alertes e-mail, préparation du CV et
                de l’entretien.
              </motion.p>

              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.24, ease: EASE }}
              >
                <form onSubmit={handleSearch} className="mt-8 flex flex-col gap-3 sm:flex-row" role="search">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Poste, entreprise ou compétence…"
                      className="input !h-[52px] !rounded-2xl !border-transparent !bg-white/95 !pl-11 !text-[15px] shadow-[0_18px_44px_-20px_rgba(0,0,0,0.7)] focus:!border-teal"
                      aria-label="Rechercher une offre"
                    />
                  </div>
                  <button type="submit" className="btn-gold !h-[52px] !rounded-2xl !px-6 !text-[15px]">
                    Rechercher <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-white/55">
                  <span className="mr-1 text-xs uppercase tracking-wide text-white/40">
                    Recherches fréquentes :
                  </span>
                  {[
                    { to: '/offres?job_type=Stage', label: 'Stages' },
                    { to: '/offres?job_type=CDI', label: 'CDI' },
                    { to: '/offres?location=Lom%C3%A9', label: 'Lomé' },
                  ].map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      className="rounded-full border border-white/12 bg-white/5 px-3 py-1 text-xs font-medium text-white/75 transition hover:border-lime/50 hover:text-lime"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>

                <ul className="mt-8 grid grid-cols-1 gap-x-6 gap-y-3 text-sm text-white/70 sm:grid-cols-2">
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                    Annonces vérifiées et signalement des offres douteuses
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ListChecks className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                    Suivi de candidatures et rappels de relance
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Bell className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                    Alertes e-mail sur vos recherches sauvegardées
                  </li>
                  <li className="flex items-start gap-2.5">
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                    Diagnostic CV, checklist et modèle de lettre
                  </li>
                </ul>
              </motion.div>
            </div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 26, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.2, ease: EASE }}
              className="relative lg:col-span-5"
            >
              <div className="relative mx-auto w-full max-w-sm pb-8 pt-6 lg:max-w-none">
                <div
                  className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-teal/30 via-transparent to-gold/20 blur-2xl"
                  aria-hidden="true"
                />

                <div className="card relative overflow-hidden !rounded-3xl !border-white/15 !bg-white/[0.97] !p-6 shadow-[0_34px_80px_-34px_rgba(0,0,0,0.8)] backdrop-blur">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
                      Mon parcours candidat
                    </p>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-accent">
                      <span className="h-1.5 w-1.5 rounded-full bg-teal" /> Suivi en direct
                    </span>
                  </div>
                  <p className="mt-3 font-display text-xl font-extrabold tracking-tight text-ink">
                    Du clic à l’entretien, tout est suivi.
                  </p>

                  <ol className="relative mt-5 space-y-3.5 border-l border-dashed border-line-strong/80 pl-5">
                    {pipeline.map((step) => (
                      <li key={step.label} className="relative">
                        <span
                          className={`absolute -left-[27px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-surface ${
                            step.done ? '' : 'border border-line-strong bg-surface'
                          }`}
                          style={step.done ? { backgroundImage: 'var(--grad-brand)' } : undefined}
                        >
                          {step.done && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />}
                        </span>
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={`text-sm ${step.done ? 'font-medium text-ink' : 'text-muted'}`}
                          >
                            {step.label}
                          </span>
                          <span className="text-[11px] text-muted">{step.meta}</span>
                        </div>
                      </li>
                    ))}
                  </ol>

                  {latestJob ? (
                    <Link
                      to={`/offres/${latestJob.id}`}
                      className="group mt-5 block rounded-2xl border border-line bg-paper p-4 transition hover:border-accent/35"
                    >
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                        Dernière offre collectée
                      </p>
                      <p className="mt-1 line-clamp-1 text-sm font-semibold text-ink group-hover:text-accent">
                        {latestJob.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {latestJob.company || 'Entreprise confidentielle'} ·{' '}
                        {latestJob.location || 'Togo'}
                      </p>
                    </Link>
                  ) : (
                    <div className="mt-5 rounded-2xl border border-line bg-paper p-4 text-xs text-muted">
                      Les offres collectées apparaissent ici en temps réel.
                    </div>
                  )}
                </div>

                <div className="animate-float-delayed absolute -right-3 -top-2 hidden w-44 sm:block lg:-right-5">
                  <div className="glass rounded-2xl p-3.5 shadow-[0_22px_44px_-22px_rgba(0,0,0,0.6)]">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold-soft text-gold">
                        <Bell className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[11px] font-semibold text-ink">Alerte e-mail</p>
                        <p className="text-[10px] text-muted">Nouvelles offres</p>
                      </div>
                    </div>
                    <p className="mt-2 font-display text-lg font-extrabold text-ink">
                      +{observatory?.totals.new_this_week ?? 0}{' '}
                      <span className="text-[11px] font-medium text-muted">cette semaine</span>
                    </p>
                  </div>
                </div>

                <div className="animate-float absolute -bottom-1 -left-4 hidden w-44 sm:block lg:-left-6">
                  <div className="glass rounded-2xl p-3.5 shadow-[0_22px_44px_-22px_rgba(0,0,0,0.6)]">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-soft text-accent">
                        <BarChart3 className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[11px] font-semibold text-ink">Observatoire</p>
                        <p className="text-[10px] text-muted">Offres actives</p>
                      </div>
                    </div>
                    <p className="mt-2 font-display text-lg font-extrabold text-ink">
                      <Counter value={totalJobs} />{' '}
                      <span className="text-[11px] font-medium text-muted">au Togo</span>
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="container-page relative z-10 -mt-16 sm:-mt-20">
        <Reveal className="overflow-hidden rounded-2xl border border-line bg-line shadow-[var(--shadow-md)]">
          <div className="grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
            <div className="bg-surface p-5 sm:p-6">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                <Briefcase className="h-3.5 w-3.5 text-accent" /> Offres actives
              </p>
              <p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                <Counter value={totalJobs} />
              </p>
              <p className="mt-1 text-xs text-muted">mises à jour en continu</p>
            </div>
            <div className="bg-surface p-5 sm:p-6">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                <Sparkles className="h-3.5 w-3.5 text-gold" /> Nouvelles (7 jours)
              </p>
              <p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                <Counter value={observatory?.totals.new_this_week ?? 0} />
              </p>
              <p className="mt-1 text-xs text-muted">fraîcheur des annonces</p>
            </div>
            <div className="bg-surface p-5 sm:p-6">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                <MapPin className="h-3.5 w-3.5 text-teal" /> Villes couvertes
              </p>
              <p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                <Counter value={observatory?.totals.cities ?? locations.length} />
              </p>
              <p className="mt-1 text-xs text-muted">Lomé et au-delà</p>
            </div>
            <div className="bg-surface p-5 sm:p-6">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                <Layers className="h-3.5 w-3.5 text-accent" /> Domaines d’emploi
              </p>
              <p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                <Counter value={observatory?.totals.sectors ?? jobCategories.length} />
              </p>
              <p className="mt-1 text-xs text-muted">secteurs qui recrutent</p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Domains marquee */}
      {jobCategories.length > 0 && (
        <section className="mt-12 border-y border-line bg-surface py-5">
          <div className="container-page flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
            <p className="eyebrow shrink-0">
              <Layers className="h-3.5 w-3.5" /> Domaines couverts
            </p>
            <div className="marquee relative min-w-0 flex-1">
              <div className="marquee-track">
                {[0, 1].map((copy) => (
                  <div key={copy} className="flex shrink-0 gap-3 pr-3" aria-hidden={copy === 1}>
                    {jobCategories.map((category) =>
                      copy === 0 ? (
                        <Link
                          key={`${copy}-${category}`}
                          to={`/offres?category=${encodeURIComponent(category)}`}
                          className="whitespace-nowrap rounded-full border border-line bg-paper px-4 py-1.5 text-sm font-medium text-ink-soft transition hover:border-accent/40 hover:text-accent"
                        >
                          {category}
                        </Link>
                      ) : (
                        <span
                          key={`${copy}-${category}`}
                          className="whitespace-nowrap rounded-full border border-line bg-paper px-4 py-1.5 text-sm font-medium text-ink-soft"
                        >
                          {category}
                        </span>
                      )
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Journey */}
      <section className="container-page py-16 sm:py-20">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">
            <Sparkles className="h-3.5 w-3.5" /> Comment ça marche
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Un <span className="font-serif text-[1.1em] font-normal italic text-gradient">accompagnement</span>,
            pas seulement une liste d’annonces
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted sm:text-base">
            De la première recherche jusqu’à l’entretien, chaque étape est pensée pour vous faire gagner
            du temps et ne rien oublier.
          </p>
        </Reveal>

        <Stagger className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <StaggerItem key={step.title} className="h-full">
              <article className="card card-hover group relative flex h-full flex-col overflow-hidden p-6">
                <span className="absolute right-5 top-3 font-display text-4xl font-extrabold tracking-tight text-ink/[0.06] transition-colors group-hover:text-accent/15">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-[var(--shadow-sm)] ${step.iconBg}`}
                >
                  <step.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-lg font-bold leading-snug text-ink">
                  {step.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-muted">{step.text}</p>
                <Link
                  to={step.link}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                >
                  {step.linkLabel}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </article>
            </StaggerItem>
          ))}
        </Stagger>

        <Reveal className="mt-6" delay={0.05}>
          <div className="grid grid-cols-1 gap-5 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-3 sm:p-6">
            {trustPoints.map((point) => (
              <div key={point.title} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <point.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{point.title}</p>
                  <p className="mt-0.5 text-xs leading-5 text-muted">{point.text}</p>
                </div>
              </div>
            ))}
            <Link
              to="/conseils/reperer-une-fausse-offre-emploi-togo"
              className="group flex items-start gap-3 rounded-xl border border-dashed border-line-strong/80 p-3 transition hover:border-gold/50 hover:bg-gold-soft/50"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">Guide anti-arnaque</p>
                <p className="mt-0.5 text-xs leading-5 text-muted">
                  Les signaux à repérer avant de postuler.
                </p>
                <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                  Lire le guide <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          </div>
        </Reveal>
      </section>

      {/* Observatory preview */}
      <section className="container-page pb-16 sm:pb-20">
        <Reveal className="relative overflow-hidden rounded-3xl bg-night-mesh p-6 text-white sm:p-10">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div
              className="aurora-blob -right-16 -top-20 h-72 w-72"
              style={{ background: 'radial-gradient(circle, rgba(240,183,63,0.4), transparent 65%)' }}
            />
            <div
              className="aurora-blob -bottom-24 left-0 h-72 w-72"
              style={{
                background: 'radial-gradient(circle, rgba(14,156,138,0.55), transparent 65%)',
                animationDelay: '-6s',
              }}
            />
            <div className="absolute inset-0 bg-grid" />
          </div>

          <div className="relative">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="eyebrow-light">
                  <BarChart3 className="h-3.5 w-3.5" /> Observatoire
                </p>
                <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                  Ce mois-ci sur le{' '}
                  <span className="font-serif text-[1.1em] font-normal italic text-gradient-light">
                    marché
                  </span>
                </h2>
                <p className="mt-2 text-sm leading-6 text-white/65">
                  Les secteurs, villes et contrats qui publient le plus d’offres actives, calculés à
                  partir des annonces collectées.
                </p>
              </div>
              <Link
                to="/observatoire"
                className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-lime transition hover:text-white"
              >
                Tout l’observatoire <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {!observatory ? (
              <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-48 animate-pulse rounded-2xl border border-white/10 bg-white/[0.05]" />
                ))}
              </div>
            ) : !hasObsData ? (
              <p className="mt-8 rounded-2xl border border-white/10 bg-white/[0.05] p-6 text-sm text-white/65">
                L’observatoire se remplit au fil des offres collectées. Revenez bientôt pour découvrir les
                premières tendances.
              </p>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
                {obsPanels.map((panel) => {
                  const max = Math.max(1, ...panel.rows.map((row) => row.count))
                  return (
                    <div
                      key={panel.title}
                      className="rounded-2xl border border-white/10 bg-white/[0.05] p-5 backdrop-blur"
                    >
                      <p className="flex items-center gap-2 text-sm font-semibold text-white">
                        <panel.icon className="h-4 w-4 text-lime" /> {panel.title}
                      </p>
                      {panel.rows.length === 0 ? (
                        <p className="mt-4 text-xs leading-5 text-white/50">
                          Seuil minimal non atteint pour ce classement.
                        </p>
                      ) : (
                        <ul className="mt-4 space-y-3">
                          {panel.rows.slice(0, 5).map((row, index) => (
                            <li key={row.label}>
                              <div className="flex items-baseline justify-between gap-3 text-sm">
                                <span className="min-w-0 truncate text-white/75">{row.label}</span>
                                <span className="shrink-0 font-semibold text-white">{row.count}</span>
                              </div>
                              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                                {reduceMotion ? (
                                  <div
                                    className={`h-full rounded-full ${panel.bar}`}
                                    style={{ width: `${Math.max(5, Math.round((row.count / max) * 100))}%` }}
                                  />
                                ) : (
                                  <motion.div
                                    className={`h-full rounded-full ${panel.bar}`}
                                    initial={{ width: 0 }}
                                    whileInView={{
                                      width: `${Math.max(5, Math.round((row.count / max) * 100))}%`,
                                    }}
                                    viewport={{ once: true, amount: 0.4 }}
                                    transition={{ duration: 0.8, delay: index * 0.06, ease: EASE }}
                                  />
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </Reveal>
      </section>

      {/* Latest jobs */}
      <section className="container-page pb-16 sm:pb-20">
        <Reveal className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">
              <Briefcase className="h-3.5 w-3.5" /> Offres
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Dernières offres publiées
            </h2>
            <p className="mt-2 text-sm text-muted">
              Mises à jour automatiquement depuis nos sources partenaires.
            </p>
          </div>
          <Link
            to="/offres"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink transition hover:text-accent"
          >
            Toutes les offres <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>

        {error && <p className="card p-5 text-sm text-danger">{error}</p>}

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton h-48" />
            ))}
          </div>
        ) : (jobsData?.jobs.data.length ?? 0) === 0 ? (
          <div className="card p-10 text-center text-sm text-muted">
            Aucune offre active pour le moment. Revenez bientôt.
          </div>
        ) : (
          <Stagger className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {jobsData!.jobs.data.slice(0, 6).map((job) => (
              <StaggerItem key={job.id} className="h-full">
                <JobCard job={job} />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </section>

      {/* Job categories */}
      {jobCategories.length > 0 && (
        <section className="border-y border-line bg-surface py-16 sm:py-20">
          <div className="container-page">
            <Reveal>
              <p className="eyebrow">
                <Layers className="h-3.5 w-3.5" /> Domaines
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Parcourir par domaine
              </h2>
            </Reveal>
            <Stagger className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {jobCategories.map((category) => (
                <StaggerItem key={category}>
                  <Link
                    to={`/offres?category=${encodeURIComponent(category)}`}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-line bg-paper/60 px-4 py-3.5 text-sm font-medium text-ink-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/35 hover:bg-accent-soft/60 hover:text-ink"
                  >
                    <span>{category}</span>
                    <ArrowRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent" />
                  </Link>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>
      )}

      {/* Articles */}
      <section className="container-page py-16 sm:py-20">
        <Reveal className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">
              <FileText className="h-3.5 w-3.5" /> Conseils
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Guides pour votre{' '}
              <span className="font-serif text-[1.1em] font-normal italic text-gradient">carrière</span>
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              CV, entretiens, stages, sécurité et baromètre du mois : des conseils concrets pour le
              marché togolais.
            </p>
          </div>
          <Link
            to="/conseils"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink transition hover:text-accent"
          >
            Tous les articles <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>

        {articles.length === 0 ? (
          <div className="card p-10 text-center text-sm text-muted">
            Les premiers articles arrivent bientôt.
          </div>
        ) : (
          <Stagger className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {articles.slice(0, 3).map((article) => (
              <StaggerItem key={article.id} className="h-full">
                <article className="card card-hover group flex h-full flex-col overflow-hidden p-5">
                  <span className="h-1 w-10 rounded-full" style={{ backgroundImage: 'var(--grad-brand)' }} />
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-accent">
                    {article.category_name || article.category}
                  </p>
                  <h3 className="mt-2 font-display text-lg font-bold leading-snug text-ink">
                    <Link to={`/conseils/${article.slug}`} className="transition hover:text-accent">
                      {article.title}
                    </Link>
                  </h3>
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
              </StaggerItem>
            ))}
          </Stagger>
        )}
        {articleCategories.length > 0 && (
          <div className="mt-7 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span className="mr-1 text-xs uppercase tracking-wide text-muted">Catégories :</span>
            {articleCategories.map((cat) => (
              <Link key={cat.id} to={`/conseils?category=${cat.slug}`} className="chip">
                {cat.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="container-page pb-16 sm:pb-20">
        <Reveal className="relative overflow-hidden rounded-3xl bg-night-mesh px-6 py-12 text-white sm:px-10 lg:px-14">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div
              className="aurora-blob -right-12 top-0 h-72 w-72"
              style={{ background: 'radial-gradient(circle, rgba(240,183,63,0.45), transparent 65%)' }}
            />
            <div
              className="aurora-blob -bottom-20 left-1/4 h-72 w-72"
              style={{
                background: 'radial-gradient(circle, rgba(14,156,138,0.55), transparent 65%)',
                animationDelay: '-7s',
              }}
            />
            <div className="absolute inset-0 bg-grid" />
          </div>
          <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <p className="eyebrow-light">
                <Sparkles className="h-3.5 w-3.5" /> {siteName}
              </p>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                Ne manquez plus{' '}
                <span className="font-serif text-[1.08em] font-normal italic text-gradient-light">
                  aucune offre.
                </span>
              </h2>
              <p className="mt-3 text-sm leading-6 text-white/65">
                Créez un compte pour suivre vos candidatures, enregistrer vos alertes e-mail et préparer
                vos entretiens. Ou suivez le flux RSS de {siteName} dans votre lecteur préféré.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link to="/offres" className="btn-gold !px-5 !py-3">
                Voir les offres <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/profil"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/10"
              >
                Ouvrir mon espace
              </Link>
              <a
                href="/feed"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/10"
              >
                Flux RSS
              </a>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
