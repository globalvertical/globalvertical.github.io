import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { Spinner } from './components/ui'
import { useApp } from './state/AppContext'
import AdminPage from './pages/Admin'
import CompanyProfilePage from './pages/CompanyProfile'
import Dashboard from './pages/Dashboard'
import QuoteEditor from './pages/QuoteEditor'
import QuoteList from './pages/QuoteList'
import QuoteVersionPage from './pages/QuoteVersion'

const App = () => {
  const { ready, bootError, t, company } = useApp()

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper">
        <img
          src={company?.logo || `${import.meta.env.BASE_URL}logo-placeholder.png`}
          alt="logo"
          className="h-12 w-auto max-w-[180px] object-contain"
        />
        <div className="flex items-center gap-2 text-xs text-ink-mute">
          <Spinner />
          {t.common.loading}
        </div>
      </div>
    )
  }

  if (bootError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-6">
        <div className="max-w-md rounded-xl border border-bad/25 bg-white p-6 text-center shadow-card">
          <div className="font-serif text-lg font-semibold text-ink">Storage unavailable</div>
          <p className="mt-2 text-xs leading-relaxed text-ink-mute">
            IndexedDB 未能初始化。请使用现代浏览器（Chrome / Edge / Safari）并关闭无痕模式后重试。
          </p>
          <pre className="mt-3 overflow-auto rounded-md bg-paper p-2 text-left text-[10px] text-ink-mute">
            {bootError}
          </pre>
        </div>
      </div>
    )
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/quotes" element={<QuoteList />} />
        <Route path="/quotes/new" element={<QuoteEditor />} />
        <Route path="/quotes/:id" element={<QuoteEditor />} />
        <Route path="/quotes/:id/versions/:version" element={<QuoteVersionPage />} />
        <Route path="/company" element={<CompanyProfilePage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}

export default App
