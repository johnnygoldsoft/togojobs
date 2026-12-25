import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AuthProvider } from './context/AuthContext'
import { Home } from './pages/Home'
import { Jobs } from './pages/Jobs'
import { JobDetail } from './pages/JobDetail'
import { Articles } from './pages/Articles'
import { ArticleDetail } from './pages/ArticleDetail'
import { Login } from './pages/Login'
import { Profile } from './pages/Profile'
import { Applications } from './pages/Applications'
import { Alerts } from './pages/Alerts'
import { Unsubscribe } from './pages/Unsubscribe'
import { Preparation } from './pages/Preparation'
import { Observatory } from './pages/Observatory'
import { NotFound } from './pages/NotFound'
import { AdminLayout } from './pages/admin/AdminLayout'
import { AdminOverview } from './pages/admin/Overview'
import { AdminSources } from './pages/admin/Sources'
import { AdminJobs } from './pages/admin/AdminJobs'
import { AdminReports } from './pages/admin/AdminReports'
import { AdminArticles } from './pages/admin/AdminArticles'
import { AdminCategories } from './pages/admin/AdminCategories'
import { AdminAnalytics } from './pages/admin/AdminAnalytics'
import { AdminSeoSettings } from './pages/admin/AdminSeoSettings'
import { AdminEmail } from './pages/admin/AdminEmail'

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/offres" element={<Jobs />} />
            <Route path="/offres/:id" element={<JobDetail />} />
            <Route path="/observatoire" element={<Observatory />} />
            <Route path="/conseils" element={<Articles />} />
            <Route path="/conseils/:slug" element={<ArticleDetail />} />
            <Route path="/connexion" element={<Login />} />
            <Route path="/profil" element={<Profile />} />
            <Route path="/mon-espace/candidatures" element={<Applications />} />
            <Route path="/mon-espace/alertes" element={<Alerts />} />
            <Route path="/mon-espace/preparation" element={<Preparation />} />
            <Route path="/desinscription-alertes/:token" element={<Unsubscribe />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="sources" element={<AdminSources />} />
            <Route path="offres" element={<AdminJobs />} />
            <Route path="signalements" element={<AdminReports />} />
            <Route path="articles" element={<AdminArticles />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="seo" element={<AdminSeoSettings />} />
            <Route path="email" element={<AdminEmail />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
