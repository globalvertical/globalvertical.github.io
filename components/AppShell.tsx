import { Link, NavLink } from 'react-router-dom'
import { useApp } from '@/state/AppContext'
import { cn } from '@lib/utils'
import { IconBuilding, IconDoc, IconGlobe, IconGrid, IconPlus } from './icons'
import { Button } from './ui'
import type { ReactNode } from 'react'

export const LanguageToggle = ({ compact }: { compact?: boolean }) => {
  const { lang, setLang, t } = useApp()
  return (
    <div
      className="inline-flex items-center rounded-full border border-line bg-white p-0.5 shadow-sm"
      role="group"
      aria-label={t.lang.label}
    >
      {(['zh', 'en'] as const).map((code) => (
        <button
          key={code}
          type="button"
          data-testid={`lang-${code}`}
          onClick={() => setLang(code)}
          className={cn(
            'rounded-full px-2.5 py-1 text-[11px] font-medium transition',
            lang === code ? 'bg-ink text-cream' : 'text-ink-mute hover:text-ink',
          )}
        >
          {code === 'zh' ? '中文' : 'EN'}
        </button>
      ))}
      {compact ? null : <IconGlobe size={13} className="mx-1.5 text-ink-mute/70" />}
    </div>
  )
}

const Brand = () => {
  const { company, t } = useApp()
  const logo = company?.logo || `${import.meta.env.BASE_URL}logo-placeholder.png`
  return (
    <Link to="/admin" title={t.admin.loginTitle} aria-label={t.admin.loginTitle} className="flex items-center gap-2.5">
      <img src={logo} alt="logo" className="h-9 w-auto max-w-[118px] object-contain" />
      <div className="leading-tight">
        <div className="font-serif text-[15px] font-semibold tracking-tight text-ink">USFCL</div>
        <div className="text-[9px] font-medium uppercase tracking-[0.2em] text-ink-mute">Quotation Harness</div>
      </div>
    </Link>
  )
}

const useNavItems = () => {
  const { t } = useApp()
  return [
    { to: '/', label: t.nav.dashboard, icon: IconGrid, end: true },
    { to: '/quotes', label: t.nav.quotes, icon: IconDoc, end: false },
    { to: '/company', label: t.nav.company, icon: IconBuilding, end: false },
  ]
}

export const AppShell = ({ children }: { children: ReactNode }) => {
  const { t } = useApp()
  const navItems = useNavItems()

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[250px] flex-col border-r border-line bg-white/85 backdrop-blur lg:flex">
        <div className="px-5 pb-5 pt-6">
          <Brand />
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition',
                  isActive
                    ? 'bg-ink text-cream shadow-sm'
                    : 'text-ink-soft hover:bg-cream hover:text-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon size={16} className={isActive ? 'text-copper-soft' : 'text-ink-mute'} />
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-3 border-t border-line p-4">
          <Link to="/quotes/new" className="block">
            <Button className="w-full justify-center">
              <IconPlus size={15} />
              {t.nav.newQuote}
            </Button>
          </Link>
          <LanguageToggle />
          <p className="text-[10.5px] leading-relaxed text-ink-mute">{t.footer.note}</p>
          <p className="text-[10px] text-ink-mute/70">{t.footer.version}</p>
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <Brand />
          <div className="flex items-center gap-2">
            <LanguageToggle compact />
            <Link to="/quotes/new">
              <Button size="sm">
                <IconPlus size={14} />
                {t.nav.newQuote}
              </Button>
            </Link>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t border-line/70 px-3 py-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium transition',
                  isActive ? 'bg-ink text-cream' : 'text-ink-soft hover:bg-cream',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="lg:pl-[250px]">
        <div className="mx-auto w-full max-w-[1420px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>
    </div>
  )
}
